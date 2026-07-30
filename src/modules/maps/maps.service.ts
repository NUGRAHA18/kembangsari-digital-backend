import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateMapCategoryDto } from './dto/create-map-category.dto';
import { UpdateMapCategoryDto } from './dto/update-map-category.dto';
import { CreateMarkerDto } from './dto/create-marker.dto';
import { UpdateMarkerDto } from './dto/update-marker.dto';

@Injectable()
export class MapsService {
  constructor(private prisma: PrismaService) {}

  // ==================== CATEGORY ====================

  async createCategory(dto: CreateMapCategoryDto) {
    return this.prisma.mapCategory.create({ data: dto });
  }

  async findAllCategories() {
    return this.prisma.mapCategory.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { markers: true } } },
    });
  }

  async findCategoryById(id: string) {
    const category = await this.prisma.mapCategory.findUnique({
      where: { id },
      include: { _count: { select: { markers: true } } },
    });
    if (!category) throw new NotFoundException('Kategori peta tidak ditemukan');
    return category;
  }

  async updateCategory(id: string, dto: UpdateMapCategoryDto) {
    await this.findCategoryById(id);
    return this.prisma.mapCategory.update({ where: { id }, data: dto });
  }

  async removeCategory(id: string) {
    await this.findCategoryById(id);
    // Hapus semua marker di kategori ini terlebih dahulu (cascade manual)
    return this.prisma.$transaction([
      this.prisma.mapMarker.deleteMany({ where: { categoryId: id } }),
      this.prisma.mapCategory.delete({ where: { id } }),
    ]);
  }

  // ==================== MARKER ====================

  async createMarker(dto: CreateMarkerDto) {
    return this.prisma.mapMarker.create({
      data: dto,
      include: { category: true },
    });
  }

  async findAllMarkers() {
    return this.prisma.mapMarker.findMany({
      orderBy: { name: 'asc' },
      include: { category: true },
    });
  }

  async findMarkersByCategory(categoryId: string) {
    return this.prisma.mapMarker.findMany({
      where: { categoryId },
      include: { category: true },
    });
  }

  async findActiveMarkers() {
    return this.prisma.mapMarker.findMany({
      where: { isActive: true },
      include: { category: true },
    });
  }

  async findMarkerById(id: string) {
    const marker = await this.prisma.mapMarker.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!marker) throw new NotFoundException('Marker tidak ditemukan');
    return marker;
  }

  async updateMarker(id: string, dto: UpdateMarkerDto) {
    await this.findMarkerById(id);
    return this.prisma.mapMarker.update({
      where: { id },
      data: dto,
      include: { category: true },
    });
  }

  async removeMarker(id: string) {
    await this.findMarkerById(id);
    return this.prisma.mapMarker.delete({ where: { id } });
  }
}
