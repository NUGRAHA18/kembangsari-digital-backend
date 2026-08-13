import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';

import { AuthService } from './auth.service';

import { ApiErrorEntity } from '../common/dto/api-error.dto';
import { LoginDto } from './dto/login.dto';
import { ExchangeTicketDto, GoogleAuthQueryDto } from './dto/google.dto';
import { LoginResponseEntity } from './entities/auth.entity';
import { GoogleOAuthService } from './google-oauth.service';

/** Nama cookie penampung nonce `state`, hidup selama alur berlangsung saja. */
const OAUTH_NONCE_COOKIE = 'kbs_oauth_nonce';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly google: GoogleOAuthService,
  ) {}

  // Jauh lebih ketat daripada batas umum: menebak kata sandi admin
  // seharusnya tidak bisa dilakukan ratusan kali per menit.
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  @ApiOperation({
    summary: 'Masuk sebagai pengelola',
    description:
      'Menjawab 201, bukan 200 — perilaku bawaan Nest untuk POST, dibiarkan apa adanya supaya kontrak yang sudah dipakai tidak berubah. Dibatasi 5 percobaan per menit per IP. Token yang dikembalikan dipakai sebagai header Authorization: Bearer <token>.',
  })
  @ApiCreatedResponse({ type: LoginResponseEntity })
  @ApiUnauthorizedResponse({
    description: 'Email atau Password salah',
    type: ApiErrorEntity,
  })
  @ApiTooManyRequestsResponse({
    description: 'Lebih dari 5 percobaan dalam satu menit',
    type: ApiErrorEntity,
  })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto.email, dto.password);
  }

  // ==================== MASUK DENGAN GOOGLE ====================

  @Get('google')
  @ApiOperation({
    summary: 'Mulai alur masuk dengan akun Google',
    description:
      'Dibuka lewat pengalihan browser, bukan lewat fetch — jawabannya 302 ke layar persetujuan Google. `?redirect=` divalidasi terhadap daftar putih origin (GOOGLE_REDIRECT_ORIGINS, jatuh ke CORS_ORIGINS bila kosong).',
  })
  @ApiFoundResponse({ description: 'Pengalihan ke layar persetujuan Google.' })
  startGoogle(@Query() query: GoogleAuthQueryDto, @Res() res: Response): void {
    const target = this.authService.resolveRedirectTarget(query.redirect);
    const { state, nonce } = this.authService.buildOAuthState(
      target.toString(),
    );

    // httpOnly + SameSite=Lax: cookie ini tetap ikut terkirim saat Google
    // mengembalikan browser ke /auth/google/callback (navigasi tingkat
    // atas), tetapi tidak pernah terbaca JavaScript mana pun.
    res.cookie(OAUTH_NONCE_COOKIE, nonce, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 10 * 60 * 1000,
      path: '/',
    });

    res.redirect(this.google.buildAuthUrl(state));
  }

  @Get('google/callback')
  @ApiOperation({
    summary: 'Titik kembali dari Google',
    description:
      'Dipanggil Google, bukan frontend. Berakhir dengan 302 ke URL frontend beserta ?ticket=. Email yang tidak terdaftar di tabel User dijawab 403 — Google hanya menggantikan kata sandi, bukan menggantikan pendaftaran pengelola.',
  })
  @ApiFoundResponse({
    description: 'Pengalihan ke frontend beserta ?ticket= sekali pakai.',
  })
  @ApiForbiddenResponse({
    description: 'Akun Google ini belum terdaftar sebagai pengelola portal.',
    type: ApiErrorEntity,
  })
  @ApiQuery({
    name: 'code',
    required: false,
    description: 'Kode otorisasi dari Google',
  })
  @ApiQuery({
    name: 'state',
    required: false,
    description: '`state` yang dikirim balik Google',
  })
  @ApiQuery({
    name: 'error',
    required: false,
    description: 'Terisi bila pengelola menekan "Batal" di layar Google',
  })
  // Ketiganya diambil satu per satu, bukan lewat DTO. Query string di sini
  // disusun Google, bukan frontend kita: selain code/state/error ia juga
  // mengirim scope, authuser, prompt, dan iss — dan `forbidNonWhitelisted`
  // di main.ts menjawab semua itu dengan 400 sebelum callback sempat
  // berjalan. Mendaftarkan nama-nama tambahan itu ke DTO hanya bertahan
  // sampai Google menambah satu parameter lagi, jadi rute ini saja yang
  // dibebaskan; parameter tak dikenal cukup diabaikan.
  async googleCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') error: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    // Cookie dibaca dari header mentah: satu-satunya cookie yang dipakai
    // aplikasi ini, jadi menambah cookie-parser hanya untuk itu tidak
    // sepadan.
    const nonce = readCookie(req.headers.cookie, OAUTH_NONCE_COOKIE);
    res.clearCookie(OAUTH_NONCE_COOKIE, { path: '/' });

    const target = this.authService.readOAuthState(state ?? '', nonce);

    // Pengelola menekan "Batal" di layar Google. Bukan galat, jadi
    // dikembalikan ke halaman masuk dengan keterangan, bukan halaman error.
    if (error || !code) {
      target.searchParams.set('error', error ?? 'akses_ditolak');
      res.redirect(target.toString());
      return;
    }

    const profile = await this.google.fetchProfile(code);
    const ticket = await this.authService.issueGoogleTicket(profile.email);

    target.searchParams.set('ticket', ticket);
    res.redirect(target.toString());
  }

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('ticket')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Tukar tiket sekali pakai menjadi token',
    description:
      'Dipanggil Route Handler frontend, bukan browser. Tiket hangus setelah sekali tukar dan kedaluwarsa dalam 2 menit. Bentuk responsnya sama persis dengan POST /auth/login — kuncinya `accessToken`, bukan `token`.',
  })
  @ApiOkResponse({ type: LoginResponseEntity })
  @ApiUnauthorizedResponse({
    description: 'Tiket tidak dikenal, sudah dipakai, atau kedaluwarsa',
    type: ApiErrorEntity,
  })
  exchangeTicket(@Body() dto: ExchangeTicketDto) {
    return this.authService.exchangeTicket(dto.ticket);
  }
}

/** Ambil satu nilai cookie dari header `Cookie` mentah. */
function readCookie(header: string | undefined, name: string) {
  if (!header) return undefined;

  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;

    if (part.slice(0, separator).trim() === name) {
      return decodeURIComponent(part.slice(separator + 1).trim());
    }
  }

  return undefined;
}
