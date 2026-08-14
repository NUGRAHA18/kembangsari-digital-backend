import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

import { PrismaService } from '../prisma/prisma.service';

/**
 * Umur tiket sekali pakai. Dua menit cukup untuk satu pengalihan browser
 * dan satu permintaan dari server frontend, dan terlalu pendek untuk
 * berguna bagi siapa pun yang menemukannya di log belakangan.
 */
const TICKET_TTL_MS = 2 * 60 * 1000;

/** Umur `state` OAuth: sepanjang layar persetujuan Google wajar dibuka. */
const OAUTH_STATE_TTL = '10m';

/** Penanda jenis di dalam payload `state`, lihat readOAuthState. */
const OAUTH_STATE_TYPE = 'oauth_state';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}

  /** Bentuk token yang sama dipakai login biasa maupun login Google. */
  private issueToken(user: User) {
    const token = this.jwt.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    // Jangan pernah kembalikan hash password ke client
    const { password: _password, ...safeUser } = user;

    return { accessToken: token, user: safeUser };
  }

  async login(email: string, password: string) {
    // Dinormalkan sama seperti alur Google, yang sejak awal mencari dengan
    // `email.toLowerCase()`. Tanpa ini, pengelola yang mengetik "Admin@..."
    // ditolak "Email atau Password salah" padahal keduanya benar — dan
    // akun yang sama tetap bisa masuk lewat Google, yang membuat gejalanya
    // terlihat seperti kerusakan pada login biasa.
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    if (!user) throw new UnauthorizedException('Email atau Password salah');

    const match = await bcrypt.compare(password, user.password);

    if (!match) throw new UnauthorizedException('Email atau Password salah');

    return this.issueToken(user);
  }

  // ==================== MASUK DENGAN GOOGLE ====================

  private readEnv(key: string): string | undefined {
    const raw = this.config.get<string>(key)?.trim();
    if (!raw) return undefined;

    const unquoted = raw.replace(/^['"]|['"]$/g, '').trim();
    return unquoted || undefined;
  }

  /**
   * Origin frontend yang boleh dituju setelah alur Google selesai.
   *
   * Jatuh ke CORS_ORIGINS bila GOOGLE_REDIRECT_ORIGINS tidak diisi: daftar
   * itu sudah berisi persis domain frontend yang sah, dan menyalinnya ke
   * variabel kedua hanya menambah satu tempat lagi yang bisa lupa diurus
   * saat domainnya berganti.
   */
  private allowedRedirectOrigins(): string[] {
    const raw =
      this.readEnv('GOOGLE_REDIRECT_ORIGINS') ?? this.readEnv('CORS_ORIGINS');

    return (raw ?? '')
      .split(',')
      .map((origin) => origin.trim().replace(/\/+$/, ''))
      .filter(Boolean);
  }

  /**
   * Pastikan tujuan pengalihan memang milik frontend kita.
   *
   * Tanpa pemeriksaan ini, `?redirect=` menjadi open redirect yang membawa
   * tiket yang bisa ditukar menjadi token pengelola — kelemahan yang jauh
   * lebih berat daripada open redirect biasa.
   */
  resolveRedirectTarget(redirect?: string): URL {
    const allowed = this.allowedRedirectOrigins();

    const fallback = this.readEnv('FRONTEND_URL') ?? allowed[0];
    const candidate =
      redirect?.trim() ||
      (fallback
        ? `${fallback.replace(/\/+$/, '')}/admin/login/google`
        : undefined);

    if (!candidate) {
      throw new BadRequestException(
        'Tujuan pengalihan tidak diketahui. Isi FRONTEND_URL atau CORS_ORIGINS di environment, atau kirim ?redirect= yang sah.',
      );
    }

    let url: URL;
    try {
      url = new URL(candidate);
    } catch {
      throw new BadRequestException(
        `Tujuan pengalihan "${candidate}" bukan URL yang sah.`,
      );
    }

    if (!allowed.includes(url.origin)) {
      throw new BadRequestException(
        `Tujuan pengalihan "${url.origin}" tidak ada di daftar putih. Tambahkan ke GOOGLE_REDIRECT_ORIGINS (atau CORS_ORIGINS) bila memang domain frontend.`,
      );
    }

    return url;
  }

  /**
   * `state` OAuth: JWT berumur pendek yang memuat tujuan pengalihan dan
   * sebuah nonce. Tujuannya ikut ditandatangani supaya tidak bisa ditukar
   * di tengah jalan, dan nonce-nya dicocokkan dengan cookie supaya alur
   * yang tidak pernah dimulai di peramban ini tidak bisa diselesaikan.
   */
  buildOAuthState(redirectTo: string): { state: string; nonce: string } {
    const nonce = randomBytes(16).toString('hex');
    const state = this.jwt.sign(
      { typ: OAUTH_STATE_TYPE, redirectTo, nonce },
      { expiresIn: OAUTH_STATE_TTL },
    );

    return { state, nonce };
  }

  readOAuthState(state: string, cookieNonce?: string): URL {
    let payload: { typ?: string; redirectTo?: string; nonce?: string };

    try {
      payload = this.jwt.verify(state);
    } catch {
      throw new BadRequestException(
        'Permintaan masuk sudah kedaluwarsa. Silakan ulangi dari halaman masuk.',
      );
    }

    // `state` ditandatangani dengan rahasia yang sama seperti token akses,
    // jadi jenisnya harus dinyatakan dan diperiksa. Tanpa `typ`, token
    // milik satu alur bisa disodorkan ke alur yang lain.
    if (payload.typ !== OAUTH_STATE_TYPE) {
      throw new BadRequestException('Permintaan masuk tidak sah.');
    }

    if (
      !payload.nonce ||
      !cookieNonce ||
      !this.sameString(payload.nonce, cookieNonce)
    ) {
      throw new BadRequestException(
        'Permintaan masuk tidak cocok dengan peramban ini. Silakan ulangi dari halaman masuk.',
      );
    }

    // Divalidasi ulang terhadap daftar putih, bukan dipercaya karena sudah
    // ditandatangani: daftar putihnya bisa saja menyusut sejak state dibuat.
    return this.resolveRedirectTarget(payload.redirectTo);
  }

  private sameString(a: string, b: string): boolean {
    const left = Buffer.from(a);
    const right = Buffer.from(b);
    return left.length === right.length && timingSafeEqual(left, right);
  }

  private hashTicket(ticket: string): string {
    return createHash('sha256').update(ticket).digest('hex');
  }

  /**
   * Satu-satunya aturan yang menentukan aman atau tidaknya seluruh alur
   * ini: hanya email yang sudah terdaftar di tabel User yang boleh masuk.
   * Tanpa itu, siapa pun yang punya akun Google — yaitu hampir semua orang
   * — menjadi pengelola portal.
   */
  async issueGoogleTicket(email: string): Promise<string> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      this.logger.warn(`Akun Google tidak terdaftar ditolak: ${email}`);
      throw new ForbiddenException(
        'Akun Google ini belum terdaftar sebagai pengelola portal.',
      );
    }

    const ticket = randomBytes(32).toString('hex');

    await this.prisma.authTicket.create({
      data: {
        tokenHash: this.hashTicket(ticket),
        userId: user.id,
        expiresAt: new Date(Date.now() + TICKET_TTL_MS),
      },
    });

    // Sapu tiket lama sekalian. Tabelnya hanya bertambah beberapa baris per
    // hari, jadi tidak perlu penjadwal tersendiri untuk membersihkannya.
    await this.prisma.authTicket.deleteMany({
      where: { expiresAt: { lt: new Date(Date.now() - TICKET_TTL_MS) } },
    });

    return ticket;
  }

  /** Tukar tiket menjadi JWT. Tiket yang sama tidak bisa ditukar dua kali. */
  async exchangeTicket(ticket: string) {
    const record = await this.prisma.authTicket.findUnique({
      where: { tokenHash: this.hashTicket(ticket) },
      include: { user: true },
    });

    if (!record) {
      throw new UnauthorizedException('Tiket tidak dikenal.');
    }

    if (record.usedAt) {
      throw new UnauthorizedException('Tiket sudah pernah dipakai.');
    }

    if (record.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Tiket sudah kedaluwarsa.');
    }

    // updateMany dengan syarat `usedAt: null`, bukan update biasa: dua
    // permintaan yang tiba bersamaan hanya boleh menghasilkan satu token.
    const claimed = await this.prisma.authTicket.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: new Date() },
    });

    if (claimed.count === 0) {
      throw new UnauthorizedException('Tiket sudah pernah dipakai.');
    }

    return this.issueToken(record.user);
  }
}
