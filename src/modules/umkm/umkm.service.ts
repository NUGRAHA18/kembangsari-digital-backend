import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import {
  buildSearchFilter,
  paginate,
  resolvePagination,
} from '../../common/utils/pagination.util';
import { UploadService } from '../upload/upload.service';
import { AdminUmkmQueryDto } from './dto/umkm-query.dto';
import { CreateUmkmDto } from './dto/create-umkm.dto';
import { UpdateUmkmDto } from './dto/update-umkm.dto';
import { CreateUmkmImageDto } from './dto/create-umkm-image.dto';
import { UpdateUmkmImageDto } from './dto/update-umkm-image.dto';

/**
 * Urutan yang dipakai di seluruh modul untuk daftar gambar. Dipakai juga
 * saat memilih pengganti gambar utama, supaya yang terangkat adalah gambar
 * teratas pada daftar yang dilihat pengelola — bukan gambar acak.
 */
const IMAGE_ORDER = { createdAt: 'desc' } as const;

@Injectable()
export class UmkmService {
  constructor(
    private prisma: PrismaService,
    private upload: UploadService,
  ) {}

  // ==================== UMKM ====================

  async create(dto: CreateUmkmDto) {
    return this.prisma.uMKM.create({ data: dto });
  }

  async findAll(query?: AdminUmkmQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
      ...(query?.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...buildSearchFilter(query?.search, ['name', 'description', 'address']),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.uMKM.findMany({
        where,
        skip,
        take,
        orderBy: { name: 'asc' },
        include: { _count: { select: { images: true } } },
      }),
      this.prisma.uMKM.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  async findActive(query?: PaginationQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
      isActive: true,
      ...buildSearchFilter(query?.search, ['name', 'description', 'address']),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.uMKM.findMany({
        where,
        skip,
        take,
        orderBy: { name: 'asc' },
        include: { images: { where: { isPrimary: true } } },
      }),
      this.prisma.uMKM.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  /**
   * UMKM nonaktif hanya boleh dibaca pemanggil yang membawa token,
   * supaya keberadaannya tidak bocor lewat tebakan slug.
   */
  async findBySlug(slug: string, includeInactive = false) {
    const umkm = await this.prisma.uMKM.findFirst({
      where: {
        slug,
        ...(includeInactive ? {} : { isActive: true }),
      },
      include: { images: { orderBy: IMAGE_ORDER } },
    });
    if (!umkm) throw new NotFoundException('UMKM tidak ditemukan');
    return umkm;
  }

  async findById(id: string) {
    const umkm = await this.prisma.uMKM.findUnique({
      where: { id },
      include: { images: { orderBy: IMAGE_ORDER } },
    });
    if (!umkm) throw new NotFoundException('UMKM tidak ditemukan');
    return umkm;
  }

  async update(id: string, dto: UpdateUmkmDto) {
    await this.findById(id);
    return this.prisma.uMKM.update({
      where: { id },
      data: dto,
      include: { images: { orderBy: IMAGE_ORDER } },
    });
  }

  async remove(id: string) {
    const umkm = await this.findById(id);

    // Hapus semua gambar UMKM terlebih dahulu (cascade manual)
    const [, deleted] = await this.prisma.$transaction([
      this.prisma.uMKMImage.deleteMany({ where: { umkmId: id } }),
      this.prisma.uMKM.delete({ where: { id } }),
    ]);

    await this.upload.removeMany(umkm.images.map((image) => image.url));

    return deleted;
  }

  // ==================== IMAGE ====================

  /**
   * Melepas penanda utama dari gambar lain milik UMKM yang sama.
   * Selalu dipanggil di dalam transaksi, supaya tidak pernah ada saat
   * dua gambar sama-sama bertanda utama.
   */
  private async clearPrimary(
    tx: Prisma.TransactionClient,
    umkmId: string,
    exceptId?: string,
  ) {
    await tx.uMKMImage.updateMany({
      where: {
        umkmId,
        isPrimary: true,
        ...(exceptId ? { id: { not: exceptId } } : {}),
      },
      data: { isPrimary: false },
    });
  }

  /**
   * Mengangkat gambar teratas menjadi utama bila UMKM masih punya gambar
   * tetapi tidak ada satu pun yang bertanda utama. Dengan ini kartu daftar
   * tidak pernah kehilangan gambarnya, dan frontend tidak perlu menambal
   * keadaan itu lewat rentetan permintaan susulan.
   *
   * `exceptId` dipakai saat gambar utama sedang dilepas penandanya: tanpa
   * itu, gambar yang sama akan langsung terpilih kembali dan permintaan
   * pengelola tidak berbuat apa-apa.
   */
  private async ensurePrimary(
    tx: Prisma.TransactionClient,
    umkmId: string,
    exceptId?: string,
  ) {
    const stillPrimary = await tx.uMKMImage.count({
      where: { umkmId, isPrimary: true },
    });
    if (stillPrimary > 0) return;

    const replacement = await tx.uMKMImage.findFirst({
      where: { umkmId, ...(exceptId ? { id: { not: exceptId } } : {}) },
      orderBy: IMAGE_ORDER,
    });
    if (!replacement) return;

    await tx.uMKMImage.update({
      where: { id: replacement.id },
      data: { isPrimary: true },
    });
  }

  async createImage(dto: CreateUmkmImageDto) {
    return this.prisma.$transaction(async (tx) => {
      // Gambar pertama sebuah UMKM selalu menjadi utama, diminta atau tidak.
      const existing = await tx.uMKMImage.count({
        where: { umkmId: dto.umkmId },
      });
      const isPrimary = dto.isPrimary ?? existing === 0;

      if (isPrimary) await this.clearPrimary(tx, dto.umkmId);

      const created = await tx.uMKMImage.create({
        data: { ...dto, isPrimary },
      });

      await this.ensurePrimary(tx, dto.umkmId);

      // Dibaca ulang, bukan mengembalikan hasil create: ensurePrimary bisa
      // baru saja mengubah isPrimary baris ini, dan respons tidak boleh
      // menyebut nilai yang sudah tidak berlaku.
      return tx.uMKMImage.findUniqueOrThrow({
        where: { id: created.id },
        include: { umkm: true },
      });
    });
  }

  async findImagesByUmkm(umkmId: string) {
    return this.prisma.uMKMImage.findMany({
      where: { umkmId },
      orderBy: IMAGE_ORDER,
    });
  }

  async findImageById(id: string) {
    const image = await this.prisma.uMKMImage.findUnique({
      where: { id },
      include: { umkm: true },
    });
    if (!image) throw new NotFoundException('Gambar UMKM tidak ditemukan');
    return image;
  }

  async updateImage(id: string, dto: UpdateUmkmImageDto) {
    const existing = await this.findImageById(id);

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.isPrimary === true) {
        await this.clearPrimary(tx, existing.umkmId, id);
      }

      // Melepas penanda dari satu-satunya gambar akan meninggalkan UMKM
      // dengan gambar tetapi tanpa gambar utama. Ditolak di gerbang dengan
      // kalimat yang menyebutkan jalan keluarnya, bukan diterima lalu
      // diam-diam dibatalkan.
      const releasingPrimary = dto.isPrimary === false && existing.isPrimary;

      if (releasingPrimary) {
        const others = await tx.uMKMImage.count({
          where: { umkmId: existing.umkmId, id: { not: id } },
        });
        if (others === 0) {
          throw new BadRequestException(
            'Gambar ini satu-satunya gambar UMKM, jadi penanda utamanya tidak bisa dilepas. Tandai gambar lain sebagai utama, atau hapus gambar ini.',
          );
        }
      }

      await tx.uMKMImage.update({ where: { id }, data: dto });

      await this.ensurePrimary(
        tx,
        existing.umkmId,
        releasingPrimary ? id : undefined,
      );

      return tx.uMKMImage.findUniqueOrThrow({
        where: { id },
        include: { umkm: true },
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
      const result = await tx.uMKMImage.delete({ where: { id } });
      // Menghapus gambar utama mengangkat gambar berikutnya sebagai gantinya.
      await this.ensurePrimary(tx, image.umkmId);
      return result;
    });

    await this.upload.removeMany([image.url]);

    return deleted;
  }
}
