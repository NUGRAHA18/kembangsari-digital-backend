import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import {
  buildSearchFilter,
  paginate,
  resolvePagination,
} from '../../common/utils/pagination.util';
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

  async findAllAlbums(query?: PaginationQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
      ...buildSearchFilter(query?.search, ['name', 'description']),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.galleryAlbum.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { items: true } } },
      }),
      this.prisma.galleryAlbum.count({ where }),
    ]);

    return paginate(data, total, page, limit);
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

  async findItemsByAlbum(albumId: string, query?: PaginationQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
      albumId,
      ...buildSearchFilter(query?.search, ['caption']),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.galleryItem.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: { album: true },
      }),
      this.prisma.galleryItem.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  async findFeaturedItems(query?: PaginationQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
      isFeatured: true,
      ...buildSearchFilter(query?.search, ['caption']),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.galleryItem.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: { album: true },
      }),
      this.prisma.galleryItem.count({ where }),
    ]);

    return paginate(data, total, page, limit);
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
