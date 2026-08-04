import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import {
  buildSearchFilter,
  paginate,
  resolvePagination,
} from '../../common/utils/pagination.util';
import { CreateUmkmDto } from './dto/create-umkm.dto';
import { UpdateUmkmDto } from './dto/update-umkm.dto';
import { CreateUmkmImageDto } from './dto/create-umkm-image.dto';
import { UpdateUmkmImageDto } from './dto/update-umkm-image.dto';

@Injectable()
export class UmkmService {
  constructor(private prisma: PrismaService) {}

  // ==================== UMKM ====================

  async create(dto: CreateUmkmDto) {
    return this.prisma.uMKM.create({ data: dto });
  }

  async findAll(query?: PaginationQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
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
      include: { images: { orderBy: { createdAt: 'desc' } } },
    });
    if (!umkm) throw new NotFoundException('UMKM tidak ditemukan');
    return umkm;
  }

  async findById(id: string) {
    const umkm = await this.prisma.uMKM.findUnique({
      where: { id },
      include: { images: { orderBy: { createdAt: 'desc' } } },
    });
    if (!umkm) throw new NotFoundException('UMKM tidak ditemukan');
    return umkm;
  }

  async update(id: string, dto: UpdateUmkmDto) {
    await this.findById(id);
    return this.prisma.uMKM.update({
      where: { id },
      data: dto,
      include: { images: { orderBy: { createdAt: 'desc' } } },
    });
  }

  async remove(id: string) {
    await this.findById(id);
    // Hapus semua gambar UMKM terlebih dahulu (cascade manual)
    return this.prisma.$transaction([
      this.prisma.uMKMImage.deleteMany({ where: { umkmId: id } }),
      this.prisma.uMKM.delete({ where: { id } }),
    ]);
  }

  // ==================== IMAGE ====================

  async createImage(dto: CreateUmkmImageDto) {
    return this.prisma.uMKMImage.create({
      data: dto,
      include: { umkm: true },
    });
  }

  async findImagesByUmkm(umkmId: string) {
    return this.prisma.uMKMImage.findMany({
      where: { umkmId },
      orderBy: { createdAt: 'desc' },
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
    await this.findImageById(id);
    return this.prisma.uMKMImage.update({
      where: { id },
      data: dto,
      include: { umkm: true },
    });
  }

  async removeImage(id: string) {
    await this.findImageById(id);
    return this.prisma.uMKMImage.delete({ where: { id } });
  }
}
