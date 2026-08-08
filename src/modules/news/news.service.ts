import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  buildSearchFilter,
  paginate,
  resolvePagination,
} from '../../common/utils/pagination.util';
import { UploadService } from '../upload/upload.service';
import { AdminNewsQueryDto, NewsQueryDto } from './dto/news-query.dto';
import { CreateNewsDto } from './dto/create-news.dto';
import { UpdateNewsDto } from './dto/update-news.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class NewsService {
  constructor(
    private prisma: PrismaService,
    private upload: UploadService,
  ) {}

  // ==================== NEWS ====================

  async createNews(dto: CreateNewsDto, userId: string) {
    return this.prisma.news.create({
      data: { ...dto, createdById: userId },
      include: {
        category: true,
        createdBy: { select: { id: true, name: true, email: true } },
      },
    });
  }

  private async listNews(
    query: AdminNewsQueryDto | undefined,
    publishedOnly: boolean,
  ) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
      // Endpoint publik memaksa published: true. Saringan ?published= hanya
      // berlaku di daftar bertoken, dan DTO-nya memang cuma dipasang di sana.
      ...(publishedOnly
        ? { published: true }
        : query?.published !== undefined
          ? { published: query.published }
          : {}),
      ...(query?.categoryId ? { categoryId: query.categoryId } : {}),
      ...buildSearchFilter(query?.search, ['title', 'content']),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.news.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          category: true,
          createdBy: { select: { id: true, name: true } },
        },
      }),
      this.prisma.news.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  /** Admin: seluruh berita, termasuk yang masih berstatus draf. */
  async findAllNews(query?: AdminNewsQueryDto) {
    return this.listNews(query, false);
  }

  /** Publik: hanya berita yang sudah terbit. */
  async findAllPublished(query?: NewsQueryDto) {
    return this.listNews(query, true);
  }

  /**
   * Draf hanya boleh dibaca pemanggil yang membawa token. Tanpa itu, berita
   * yang belum terbit harus terasa seperti tidak ada — 404, bukan 403 —
   * supaya keberadaannya pun tidak bocor lewat tebakan slug.
   */
  async findNewsBySlug(slug: string, includeUnpublished = false) {
    const news = await this.prisma.news.findFirst({
      where: {
        slug,
        ...(includeUnpublished ? {} : { published: true }),
      },
      include: {
        category: true,
        createdBy: { select: { id: true, name: true } },
      },
    });
    if (!news) throw new NotFoundException('Berita tidak ditemukan');
    return news;
  }

  async findNewsById(id: string) {
    const news = await this.prisma.news.findUnique({
      where: { id },
      include: {
        category: true,
        createdBy: { select: { id: true, name: true } },
      },
    });
    if (!news) throw new NotFoundException('Berita tidak ditemukan');
    return news;
  }

  async updateNews(id: string, dto: UpdateNewsDto) {
    const existing = await this.findNewsById(id);

    const updated = await this.prisma.news.update({
      where: { id },
      data: dto,
      include: { category: true },
    });

    // Sampul yang tergeser tidak lagi dirujuk siapa pun. Dibersihkan setelah
    // baris tersimpan, supaya berkas lama tetap utuh bila update gagal.
    if ('thumbnail' in dto && existing.thumbnail !== updated.thumbnail) {
      await this.upload.removeMany([existing.thumbnail]);
    }

    return updated;
  }

  async removeNews(id: string) {
    const news = await this.findNewsById(id);
    const deleted = await this.prisma.news.delete({ where: { id } });

    await this.upload.removeMany([news.thumbnail]);

    return deleted;
  }

  // ==================== CATEGORY ====================

  async createCategory(dto: CreateCategoryDto) {
    return this.prisma.category.create({ data: dto });
  }

  async findAllCategories() {
    return this.prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { news: true } } },
    });
  }

  async findCategoryById(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { news: true } } },
    });
    if (!category) throw new NotFoundException('Kategori tidak ditemukan');
    return category;
  }

  async updateCategory(id: string, dto: UpdateCategoryDto) {
    await this.findCategoryById(id);
    return this.prisma.category.update({ where: { id }, data: dto });
  }

  async removeCategory(id: string) {
    await this.findCategoryById(id);
    return this.prisma.category.delete({ where: { id } });
  }
}
