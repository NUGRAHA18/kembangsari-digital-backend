import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import {
  buildSearchFilter,
  paginate,
  resolvePagination,
} from '../../common/utils/pagination.util';
import { UploadService } from '../upload/upload.service';
import { CreateAlbumDto } from './dto/create-album.dto';
import { UpdateAlbumDto } from './dto/update-album.dto';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';

@Injectable()
export class GalleryService {
  constructor(
    private prisma: PrismaService,
    private upload: UploadService,
  ) {}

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
    const existing = await this.findAlbumById(id);

    const updated = await this.prisma.galleryAlbum.update({
      where: { id },
      data: dto,
      include: { _count: { select: { items: true } } },
    });

    if ('thumbnail' in dto && existing.thumbnail !== updated.thumbnail) {
      await this.upload.removeMany([existing.thumbnail]);
    }

    return updated;
  }

  async removeAlbum(id: string) {
    const album = await this.findAlbumById(id);

    // Hapus semua item di dalam album terlebih dahulu (cascade manual)
    const [, deleted] = await this.prisma.$transaction([
      this.prisma.galleryItem.deleteMany({ where: { albumId: id } }),
      this.prisma.galleryAlbum.delete({ where: { id } }),
    ]);

    // Item bertipe VIDEO boleh berisi tautan luar; removeMany melewatinya.
    await this.upload.removeMany([
      album.thumbnail,
      ...album.items.map((item) => item.url),
    ]);

    return deleted;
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
    const existing = await this.findItemById(id);

    const updated = await this.prisma.galleryItem.update({
      where: { id },
      data: dto,
      include: { album: true },
    });

    if ('url' in dto && existing.url !== updated.url) {
      await this.upload.removeMany([existing.url]);
    }

    return updated;
  }

  async removeItem(id: string) {
    const item = await this.findItemById(id);
    const deleted = await this.prisma.galleryItem.delete({ where: { id } });

    await this.upload.removeMany([item.url]);

    return deleted;
  }
}
