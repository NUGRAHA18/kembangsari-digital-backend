import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  buildSearchFilter,
  paginate,
  resolvePagination,
} from '../../common/utils/pagination.util';
import { UploadService } from '../upload/upload.service';
import {
  AdminPotentialQueryDto,
  PotentialQueryDto,
} from './dto/potential-query.dto';
import { CreatePotentialDto } from './dto/create-potential.dto';
import { UpdatePotentialDto } from './dto/update-potential.dto';
import { CreatePotentialImageDto } from './dto/create-potential-image.dto';
import { UpdatePotentialImageDto } from './dto/update-potential-image.dto';

/** Sama seperti di modul UMKM: urutan daftar sekaligus urutan pewarisan. */
const IMAGE_ORDER = { createdAt: 'desc' } as const;

@Injectable()
export class PotentialService {
  constructor(
    private prisma: PrismaService,
    private upload: UploadService,
  ) {}

  // ==================== POTENTIAL ====================

  async create(dto: CreatePotentialDto) {
    return this.prisma.potential.create({ data: dto });
  }

  private buildPotentialWhere(query: PotentialQueryDto | undefined) {
    return {
      ...(query?.category ? { category: query.category } : {}),
      ...buildSearchFilter(query?.search, ['name', 'description', 'address']),
    };
  }

  /** Admin: seluruh potensi, termasuk yang dinonaktifkan. */
  async findAll(query?: AdminPotentialQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
      ...(query?.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...this.buildPotentialWhere(query),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.potential.findMany({
        where,
        skip,
        take,
        orderBy: { name: 'asc' },
        include: { _count: { select: { images: true } } },
      }),
      this.prisma.potential.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  /** Publik: hanya potensi yang aktif. */
  async findActive(query?: PotentialQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
      isActive: true,
      ...this.buildPotentialWhere(query),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.potential.findMany({
        where,
        skip,
        take,
        orderBy: { name: 'asc' },
        include: { images: { where: { isPrimary: true } } },
      }),
      this.prisma.potential.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  /**
   * Potensi nonaktif hanya boleh dibaca pemanggil yang membawa token,
   * supaya keberadaannya tidak bocor lewat tebakan slug.
   */
  async findBySlug(slug: string, includeInactive = false) {
    const potential = await this.prisma.potential.findFirst({
      where: {
        slug,
        ...(includeInactive ? {} : { isActive: true }),
      },
      include: { images: { orderBy: IMAGE_ORDER } },
    });
    if (!potential) throw new NotFoundException('Potensi tidak ditemukan');
    return potential;
  }

  async findById(id: string) {
    const potential = await this.prisma.potential.findUnique({
      where: { id },
      include: { images: { orderBy: IMAGE_ORDER } },
    });
    if (!potential) throw new NotFoundException('Potensi tidak ditemukan');
    return potential;
  }

  async update(id: string, dto: UpdatePotentialDto) {
    const existing = await this.findById(id);

    const updated = await this.prisma.potential.update({
      where: { id },
      data: dto,
      include: { images: { orderBy: IMAGE_ORDER } },
    });

    if ('thumbnail' in dto && existing.thumbnail !== updated.thumbnail) {
      await this.upload.removeMany([existing.thumbnail]);
    }

    return updated;
  }

  async remove(id: string) {
    const potential = await this.findById(id);

    // Hapus semua gambar potensi terlebih dahulu (cascade manual)
    const [, deleted] = await this.prisma.$transaction([
      this.prisma.potentialImage.deleteMany({ where: { potentialId: id } }),
      this.prisma.potential.delete({ where: { id } }),
    ]);

    await this.upload.removeMany([
      potential.thumbnail,
      ...potential.images.map((image) => image.url),
    ]);

    return deleted;
  }

  // ==================== IMAGE ====================

  /** Melepas penanda utama dari gambar lain milik potensi yang sama. */
  private async clearPrimary(
    tx: Prisma.TransactionClient,
    potentialId: string,
    exceptId?: string,
  ) {
    await tx.potentialImage.updateMany({
      where: {
        potentialId,
        isPrimary: true,
        ...(exceptId ? { id: { not: exceptId } } : {}),
      },
      data: { isPrimary: false },
    });
  }

  /**
   * Mengangkat gambar teratas menjadi utama bila potensi masih punya gambar
   * tetapi tidak ada satu pun yang bertanda utama.
   *
   * `exceptId` dipakai saat gambar utama sedang dilepas penandanya, supaya
   * gambar yang sama tidak langsung terpilih kembali.
   */
  private async ensurePrimary(
    tx: Prisma.TransactionClient,
    potentialId: string,
    exceptId?: string,
  ) {
    const stillPrimary = await tx.potentialImage.count({
      where: { potentialId, isPrimary: true },
    });
    if (stillPrimary > 0) return;

    const replacement = await tx.potentialImage.findFirst({
      where: { potentialId, ...(exceptId ? { id: { not: exceptId } } : {}) },
      orderBy: IMAGE_ORDER,
    });
    if (!replacement) return;

    await tx.potentialImage.update({
      where: { id: replacement.id },
      data: { isPrimary: true },
    });
  }

  async createImage(dto: CreatePotentialImageDto) {
    return this.prisma.$transaction(async (tx) => {
      // Gambar pertama sebuah potensi selalu menjadi utama.
      const existing = await tx.potentialImage.count({
        where: { potentialId: dto.potentialId },
      });
      const isPrimary = dto.isPrimary ?? existing === 0;

      if (isPrimary) await this.clearPrimary(tx, dto.potentialId);

      const created = await tx.potentialImage.create({
        data: { ...dto, isPrimary },
      });

      await this.ensurePrimary(tx, dto.potentialId);

      // Dibaca ulang: ensurePrimary bisa baru saja mengubah isPrimary baris
      // ini, dan respons tidak boleh menyebut nilai yang sudah basi.
      return tx.potentialImage.findUniqueOrThrow({
        where: { id: created.id },
        include: { potential: true },
      });
    });
  }

  async findImagesByPotential(potentialId: string) {
    return this.prisma.potentialImage.findMany({
      where: { potentialId },
      orderBy: IMAGE_ORDER,
    });
  }

  async findImageById(id: string) {
    const image = await this.prisma.potentialImage.findUnique({
      where: { id },
      include: { potential: true },
    });
    if (!image) throw new NotFoundException('Gambar potensi tidak ditemukan');
    return image;
  }

  async updateImage(id: string, dto: UpdatePotentialImageDto) {
    const existing = await this.findImageById(id);

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.isPrimary === true) {
        await this.clearPrimary(tx, existing.potentialId, id);
      }

      const releasingPrimary = dto.isPrimary === false && existing.isPrimary;

      if (releasingPrimary) {
        const others = await tx.potentialImage.count({
          where: { potentialId: existing.potentialId, id: { not: id } },
        });
        if (others === 0) {
          throw new BadRequestException(
            'Gambar ini satu-satunya gambar potensi, jadi penanda utamanya tidak bisa dilepas. Tandai gambar lain sebagai utama, atau hapus gambar ini.',
          );
        }
      }

      await tx.potentialImage.update({ where: { id }, data: dto });

      await this.ensurePrimary(
        tx,
        existing.potentialId,
        releasingPrimary ? id : undefined,
      );

      return tx.potentialImage.findUniqueOrThrow({
        where: { id },
        include: { potential: true },
      });
    });

    if ('url' in dto && existing.url !== updated.url) {
      await this.upload.removeMany([existing.url]);
    }

    return updated;
  }

  async removeImage(id: string) {
    const image = await this.findImageById(id);

    const deleted = await this.prisma.$transaction(async (tx) => {
      const result = await tx.potentialImage.delete({ where: { id } });
      await this.ensurePrimary(tx, image.potentialId);
      return result;
    });

    await this.upload.removeMany([image.url]);

    return deleted;
  }
}
