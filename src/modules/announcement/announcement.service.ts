import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import {
  buildSearchFilter,
  paginate,
  resolvePagination,
} from '../../common/utils/pagination.util';
import { AdminAnnouncementQueryDto } from './dto/announcement-query.dto';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto';

@Injectable()
export class AnnouncementService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateAnnouncementDto) {
    return this.prisma.announcement.create({ data: dto });
  }

  async findAll(query?: AdminAnnouncementQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
      ...(query?.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...buildSearchFilter(query?.search, ['title', 'content']),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.announcement.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.announcement.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  async findActive(query?: PaginationQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
      isActive: true,
      ...buildSearchFilter(query?.search, ['title', 'content']),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.announcement.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.announcement.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  /**
   * Pengumuman nonaktif hanya boleh dibaca pemanggil yang membawa token.
   * Untuk publik ia harus terasa seperti tidak ada — 404, bukan 403.
   */
  async findById(id: string, includeInactive = false) {
    const announcement = await this.prisma.announcement.findFirst({
      where: {
        id,
        ...(includeInactive ? {} : { isActive: true }),
      },
    });
    if (!announcement)
      throw new NotFoundException('Pengumuman tidak ditemukan');
    return announcement;
  }

  async update(id: string, dto: UpdateAnnouncementDto) {
    await this.findById(id, true);
    return this.prisma.announcement.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findById(id, true);
    return this.prisma.announcement.delete({ where: { id } });
  }
}
