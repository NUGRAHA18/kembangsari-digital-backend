import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import {
  buildSearchFilter,
  paginate,
  resolvePagination,
} from '../../common/utils/pagination.util';
import { CreatePotentialDto } from './dto/create-potential.dto';
import { UpdatePotentialDto } from './dto/update-potential.dto';
import { CreatePotentialImageDto } from './dto/create-potential-image.dto';
import { UpdatePotentialImageDto } from './dto/update-potential-image.dto';

@Injectable()
export class PotentialService {
  constructor(private prisma: PrismaService) {}

  // ==================== POTENTIAL ====================

  async create(dto: CreatePotentialDto) {
    return this.prisma.potential.create({ data: dto });
  }

  async findAll(query?: PaginationQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
      ...buildSearchFilter(query?.search, ['name', 'description', 'address']),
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

  async findActive(query?: PaginationQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
      isActive: true,
      ...buildSearchFilter(query?.search, ['name', 'description', 'address']),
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

  async findBySlug(slug: string) {
    const potential = await this.prisma.potential.findUnique({
      where: { slug },
      include: { images: { orderBy: { createdAt: 'desc' } } },
    });
    if (!potential) throw new NotFoundException('Potensi tidak ditemukan');
    return potential;
  }

  async findById(id: string) {
    const potential = await this.prisma.potential.findUnique({
      where: { id },
      include: { images: { orderBy: { createdAt: 'desc' } } },
    });
    if (!potential) throw new NotFoundException('Potensi tidak ditemukan');
    return potential;
  }

  async update(id: string, dto: UpdatePotentialDto) {
    await this.findById(id);
    return this.prisma.potential.update({
      where: { id },
      data: dto,
      include: { images: { orderBy: { createdAt: 'desc' } } },
    });
  }

  async remove(id: string) {
    await this.findById(id);
    // Hapus semua gambar potensi terlebih dahulu (cascade manual)
    return this.prisma.$transaction([
      this.prisma.potentialImage.deleteMany({ where: { potentialId: id } }),
      this.prisma.potential.delete({ where: { id } }),
    ]);
  }

  // ==================== IMAGE ====================

  async createImage(dto: CreatePotentialImageDto) {
    return this.prisma.potentialImage.create({
      data: dto,
      include: { potential: true },
    });
  }

  async findImagesByPotential(potentialId: string) {
    return this.prisma.potentialImage.findMany({
      where: { potentialId },
      orderBy: { createdAt: 'desc' },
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
    await this.findImageById(id);
    return this.prisma.potentialImage.update({
      where: { id },
      data: dto,
      include: { potential: true },
    });
  }

  async removeImage(id: string) {
    await this.findImageById(id);
    return this.prisma.potentialImage.delete({ where: { id } });
  }
}
