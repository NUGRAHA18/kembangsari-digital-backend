import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAlbumDto } from './dto/create-album.dto';
import { UpdateAlbumDto } from './dto/update-album.dto';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';

@Injectable()
export class GalleryService {
  constructor(private prisma: PrismaService) {}

  // ==================== ALBUM ====================

  async createAlbum(dto: CreateAlbumDto) {
    return this.prisma.galleryAlbum.create({ data: dto });
  }

  async findAllAlbums() {
    return this.prisma.galleryAlbum.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { items: true } } },
    });
  }

  async findAlbumBySlug(slug: string) {
    const album = await this.prisma.galleryAlbum.findUnique({
      where: { slug },
      include: { items: { orderBy: { createdAt: 'desc' } } },
    });
    if (!album) throw new NotFoundException('Album tidak ditemukan');
    return album;
  }

  async findAlbumById(id: string) {
    const album = await this.prisma.galleryAlbum.findUnique({
      where: { id },
      include: { items: { orderBy: { createdAt: 'desc' } } },
    });
    if (!album) throw new NotFoundException('Album tidak ditemukan');
    return album;
  }

  async updateAlbum(id: string, dto: UpdateAlbumDto) {
    await this.findAlbumById(id);
    return this.prisma.galleryAlbum.update({
      where: { id },
      data: dto,
      include: { _count: { select: { items: true } } },
    });
  }

  async removeAlbum(id: string) {
    await this.findAlbumById(id);
    // Hapus semua item di dalam album terlebih dahulu (cascade manual)
    return this.prisma.$transaction([
      this.prisma.galleryItem.deleteMany({ where: { albumId: id } }),
      this.prisma.galleryAlbum.delete({ where: { id } }),
    ]);
  }

  // ==================== ITEM ====================

  async createItem(dto: CreateItemDto) {
    return this.prisma.galleryItem.create({
      data: dto,
      include: { album: true },
    });
  }

  async findItemsByAlbum(albumId: string) {
    return this.prisma.galleryItem.findMany({
      where: { albumId },
      orderBy: { createdAt: 'desc' },
      include: { album: true },
    });
  }

  async findFeaturedItems() {
    return this.prisma.galleryItem.findMany({
      where: { isFeatured: true },
      orderBy: { createdAt: 'desc' },
      include: { album: true },
    });
  }

  async findItemById(id: string) {
    const item = await this.prisma.galleryItem.findUnique({
      where: { id },
      include: { album: true },
    });
    if (!item) throw new NotFoundException('Item galeri tidak ditemukan');
    return item;
  }

  async updateItem(id: string, dto: UpdateItemDto) {
    await this.findItemById(id);
    return this.prisma.galleryItem.update({
      where: { id },
      data: dto,
      include: { album: true },
    });
  }

  async removeItem(id: string) {
    await this.findItemById(id);
    return this.prisma.galleryItem.delete({ where: { id } });
  }
}
