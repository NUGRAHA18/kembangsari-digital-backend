import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { KKNSubProgram } from '@prisma/client';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import {
  buildSearchFilter,
  paginate,
  resolvePagination,
} from '../../common/utils/pagination.util';
import { CreateKknProgramDto } from './dto/create-kkn-program.dto';
import { UpdateKknProgramDto } from './dto/update-kkn-program.dto';
import { CreateKknActivityDto } from './dto/create-kkn-activity.dto';
import { UpdateKknActivityDto } from './dto/update-kkn-activity.dto';

@Injectable()
export class KknService {
  constructor(private prisma: PrismaService) {}

  // ==================== PROGRAM ====================

  async createProgram(dto: CreateKknProgramDto) {
    return this.prisma.kKNProgram.create({ data: dto });
  }

  async findAllPrograms(query?: PaginationQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
      ...buildSearchFilter(query?.search, ['title', 'description', 'content']),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.kKNProgram.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { activities: true } } },
      }),
      this.prisma.kKNProgram.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  async findActivePrograms(query?: PaginationQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
      isActive: true,
      ...buildSearchFilter(query?.search, ['title', 'description', 'content']),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.kKNProgram.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { activities: true } } },
      }),
      this.prisma.kKNProgram.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  async findProgramsBySubProgram(
    subProgram: KKNSubProgram,
    query?: PaginationQueryDto,
    includeInactive = false,
  ) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
      subProgram,
      ...(includeInactive ? {} : { isActive: true }),
      ...buildSearchFilter(query?.search, ['title', 'description', 'content']),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.kKNProgram.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { activities: true } } },
      }),
      this.prisma.kKNProgram.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  /**
   * Program nonaktif hanya boleh dibaca pemanggil yang membawa token,
   * supaya keberadaannya tidak bocor lewat tebakan slug.
   */
  async findProgramBySlug(slug: string, includeInactive = false) {
    const program = await this.prisma.kKNProgram.findFirst({
      where: {
        slug,
        ...(includeInactive ? {} : { isActive: true }),
      },
      include: { activities: { orderBy: { date: 'desc' } } },
    });
    if (!program) throw new NotFoundException('Program KKN tidak ditemukan');
    return program;
  }

  async findProgramById(id: string) {
    const program = await this.prisma.kKNProgram.findUnique({
      where: { id },
      include: { activities: { orderBy: { date: 'desc' } } },
    });
    if (!program) throw new NotFoundException('Program KKN tidak ditemukan');
    return program;
  }

  async updateProgram(id: string, dto: UpdateKknProgramDto) {
    await this.findProgramById(id);
    return this.prisma.kKNProgram.update({
      where: { id },
      data: dto,
      include: { _count: { select: { activities: true } } },
    });
  }

  async removeProgram(id: string) {
    await this.findProgramById(id);
    // Hapus semua aktivitas program terlebih dahulu (cascade manual)
    return this.prisma.$transaction([
      this.prisma.kKNActivity.deleteMany({ where: { programId: id } }),
      this.prisma.kKNProgram.delete({ where: { id } }),
    ]);
  }

  // ==================== ACTIVITY ====================

  async createActivity(dto: CreateKknActivityDto) {
    return this.prisma.kKNActivity.create({
      data: dto,
      include: { program: true },
    });
  }

  async findActivitiesByProgram(programId: string, query?: PaginationQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
      programId,
      ...buildSearchFilter(query?.search, ['title', 'description']),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.kKNActivity.findMany({
        where,
        skip,
        take,
        orderBy: { date: 'desc' },
        include: { program: true },
      }),
      this.prisma.kKNActivity.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  async findActivityById(id: string) {
    const activity = await this.prisma.kKNActivity.findUnique({
      where: { id },
      include: { program: true },
    });
    if (!activity) throw new NotFoundException('Aktivitas KKN tidak ditemukan');
    return activity;
  }

  async updateActivity(id: string, dto: UpdateKknActivityDto) {
    await this.findActivityById(id);
    return this.prisma.kKNActivity.update({
      where: { id },
      data: dto,
      include: { program: true },
    });
  }

  async removeActivity(id: string) {
    await this.findActivityById(id);
    return this.prisma.kKNActivity.delete({ where: { id } });
  }
}
