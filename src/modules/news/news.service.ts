import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import {
  buildSearchFilter,
  paginate,
  resolvePagination,
} from '../../common/utils/pagination.util';
import { CreateNewsDto } from './dto/create-news.dto';
import { UpdateNewsDto } from './dto/update-news.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class NewsService {
  constructor(private prisma: PrismaService) {}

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

  async findAllNews(query?: PaginationQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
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

  async findNewsBySlug(slug: string) {
    const news = await this.prisma.news.findUnique({
      where: { slug },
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
    await this.findNewsById(id);
    return this.prisma.news.update({
      where: { id },
      data: dto,
      include: { category: true },
    });
  }

  async removeNews(id: string) {
    await this.findNewsById(id);
    return this.prisma.news.delete({ where: { id } });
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
