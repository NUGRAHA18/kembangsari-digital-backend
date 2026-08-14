import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';

import { PrismaService } from '../../prisma/prisma.service';
import {
  paginate,
  resolvePagination,
} from '../../common/utils/pagination.util';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserQueryDto } from './dto/user-query.dto';

/** Sama dengan prisma/seed.ts, AuthService, dan skrip user:set. */
const BCRYPT_ROUNDS = 10;

/** Kolom yang boleh keluar. `password` sengaja tidak pernah ikut dibaca. */
const SAFE_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

/** Pemanggil endpoint, hasil JwtStrategy.validate. */
export interface Actor {
  id: string;
  email: string;
  role: Role;
}

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Email disimpan huruf kecil semua, tanpa kecuali.
   *
   * `AuthService.issueGoogleTicket` mencari dengan `email.toLowerCase()`,
   * jadi akun yang tersimpan dengan huruf besar akan ditolak 403 saat masuk
   * lewat Google — dengan pesan "belum terdaftar" yang sama sekali tidak
   * menyebut huruf besar sebagai sebabnya. Menormalkan di satu pintu masuk
   * ini jauh lebih murah daripada menelusurinya nanti.
   */
  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  /**
   * Kata sandi untuk akun yang dibuat tanpa kata sandi.
   *
   * Kolomnya wajib terisi di database, jadi yang disimpan adalah hash dari
   * nilai acak yang langsung dibuang — tidak ada seorang pun, termasuk yang
   * membuat akunnya, yang tahu kata sandi itu. Efeknya akun tersebut hanya
   * bisa masuk lewat Google sampai ADMIN menyetel kata sandi lewat PATCH.
   */
  private async unusablePassword(): Promise<string> {
    return bcrypt.hash(randomBytes(32).toString('hex'), BCRYPT_ROUNDS);
  }

  private async countAdmins(): Promise<number> {
    return this.prisma.user.count({ where: { role: Role.ADMIN } });
  }

  async create(dto: CreateUserDto) {
    const email = this.normalizeEmail(dto.email);

    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(
        `Email "${email}" sudah dipakai pengelola lain.`,
      );
    }

    const user = await this.prisma.user.create({
      data: {
        email,
        name: dto.name.trim(),
        role: dto.role,
        password: dto.password
          ? await bcrypt.hash(dto.password, BCRYPT_ROUNDS)
          : await this.unusablePassword(),
      },
      select: SAFE_SELECT,
    });

    this.logger.log(`Pengelola baru dibuat: ${user.email} (${user.role})`);

    return user;
  }

  async findAll(query?: UserQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);

    // Pencariannya ditulis di sini, bukan lewat buildSearchFilter, karena
    // pencocokan email harus apa adanya: seluruh email tersimpan huruf
    // kecil, dan `mode: 'insensitive'` untuk kolom itu hanya menambah kerja
    // database tanpa menambah satu pun hasil.
    const search = query?.search?.trim();
    const where: Prisma.UserWhereInput = {
      ...(query?.role ? { role: query.role } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { email: { contains: search.toLowerCase() } },
            ],
          }
        : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
        select: SAFE_SELECT,
      }),
      this.prisma.user.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: SAFE_SELECT,
    });

    if (!user) throw new NotFoundException('Pengelola tidak ditemukan');

    return user;
  }

  async update(id: string, dto: UpdateUserDto, actor: Actor) {
    const target = await this.findById(id);

    if (dto.role !== undefined && dto.role !== target.role) {
      // Menurunkan peran diri sendiri berarti kehilangan akses ke halaman
      // ini juga — perubahan yang tidak bisa dibatalkan sendiri.
      if (target.id === actor.id) {
        throw new BadRequestException(
          'Peran sendiri tidak bisa diubah. Minta pengelola ADMIN lain yang melakukannya.',
        );
      }

      await this.assertNotLastAdmin(
        target,
        'Peran pengelola ADMIN terakhir tidak bisa diturunkan. Angkat pengelola lain menjadi ADMIN terlebih dahulu.',
      );
    }

    const user = await this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.role !== undefined ? { role: dto.role } : {}),
        ...(dto.password !== undefined
          ? { password: await bcrypt.hash(dto.password, BCRYPT_ROUNDS) }
          : {}),
      },
      select: SAFE_SELECT,
    });

    if (dto.password !== undefined) {
      this.logger.log(`Kata sandi ${user.email} diganti oleh ${actor.email}`);
    }

    return user;
  }

  async remove(id: string, actor: Actor) {
    const target = await this.findById(id);

    if (target.id === actor.id) {
      throw new BadRequestException(
        'Akun sendiri tidak bisa dihapus. Minta pengelola ADMIN lain yang melakukannya.',
      );
    }

    await this.assertNotLastAdmin(
      target,
      'Pengelola ADMIN terakhir tidak bisa dihapus. Portal harus selalu punya minimal satu ADMIN.',
    );

    // Relasi News.createdBy wajib dan tidak ber-cascade, jadi penghapusan
    // akan ditolak database dengan P2003 — 400 yang tidak menyebutkan
    // berapa berita yang menahannya, atau bahwa berita penyebabnya.
    const newsCount = await this.prisma.news.count({
      where: { createdById: id },
    });

    if (newsCount > 0) {
      throw new BadRequestException(
        `Pengelola ini masih tercatat sebagai penulis ${newsCount} berita, jadi tidak bisa dihapus. Turunkan perannya menjadi EDITOR bila hanya ingin mencabut akses, atau pindahkan/hapus beritanya terlebih dahulu.`,
      );
    }

    const user = await this.prisma.user.delete({
      where: { id },
      select: SAFE_SELECT,
    });

    this.logger.warn(`Pengelola dihapus: ${user.email} oleh ${actor.email}`);

    return user;
  }

  /** Tolak perubahan yang menyisakan portal tanpa satu pun ADMIN. */
  private async assertNotLastAdmin(
    target: { role: Role },
    message: string,
  ): Promise<void> {
    if (target.role !== Role.ADMIN) return;

    if ((await this.countAdmins()) <= 1) {
      throw new BadRequestException(message);
    }
  }
}
