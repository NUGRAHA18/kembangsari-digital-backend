import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { KKNSubProgram } from '@prisma/client';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import {
  buildSearchFilter,
  paginate,
  resolvePagination,
} from '../../common/utils/pagination.util';
import { UploadService } from '../upload/upload.service';
import {
  AdminKknProgramQueryDto,
  KknProgramQueryDto,
} from './dto/kkn-program-query.dto';
import { CreateKknProgramDto } from './dto/create-kkn-program.dto';
import { UpdateKknProgramDto } from './dto/update-kkn-program.dto';
import { CreateKknActivityDto } from './dto/create-kkn-activity.dto';
import { UpdateKknActivityDto } from './dto/update-kkn-activity.dto';

@Injectable()
export class KknService {
  constructor(
    private prisma: PrismaService,
    private upload: UploadService,
  ) {}

  // ==================== PROGRAM ====================

  async createProgram(dto: CreateKknProgramDto) {
    return this.prisma.kKNProgram.create({ data: dto });
  }

  private buildProgramWhere(query: KknProgramQueryDto | undefined) {
    return {
      ...(query?.subProgram ? { subProgram: query.subProgram } : {}),
      ...buildSearchFilter(query?.search, ['title', 'description', 'content']),
    };
  }

  private async listPrograms(
    query: AdminKknProgramQueryDto | undefined,
    where: Record<string, unknown>,
  ) {
    const { page, limit, skip, take } = resolvePagination(query);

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

  /** Admin: seluruh program, termasuk yang dinonaktifkan. */
  async findAllPrograms(query?: AdminKknProgramQueryDto) {
    return this.listPrograms(query, {
      ...(query?.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...this.buildProgramWhere(query),
    });
  }

  /** Publik: hanya program yang aktif. */
  async findActivePrograms(query?: KknProgramQueryDto) {
    return this.listPrograms(query, {
      isActive: true,
      ...this.buildProgramWhere(query),
    });
  }

  async findProgramsBySubProgram(
    subProgram: KKNSubProgram,
    query?: PaginationQueryDto,
    includeInactive = false,
  ) {
    return this.listPrograms(query, {
      subProgram,
      ...(includeInactive ? {} : { isActive: true }),
      ...buildSearchFilter(query?.search, ['title', 'description', 'content']),
    });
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
    const existing = await this.findProgramById(id);

    const updated = await this.prisma.kKNProgram.update({
      where: { id },
      data: dto,
      include: { _count: { select: { activities: true } } },
    });

    if ('thumbnail' in dto && existing.thumbnail !== updated.thumbnail) {
      await this.upload.removeMany([existing.thumbnail]);
    }

    return updated;
  }

  async removeProgram(id: string) {
    const program = await this.findProgramById(id);

    // Hapus semua aktivitas program terlebih dahulu (cascade manual)
    const [, deleted] = await this.prisma.$transaction([
      this.prisma.kKNActivity.deleteMany({ where: { programId: id } }),
      this.prisma.kKNProgram.delete({ where: { id } }),
    ]);

    await this.upload.removeMany([
      program.thumbnail,
      ...program.activities.map((activity) => activity.image),
    ]);

    return deleted;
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
    const existing = await this.findActivityById(id);

    const updated = await this.prisma.kKNActivity.update({
      where: { id },
      data: dto,
      include: { program: true },
    });

    if ('image' in dto && existing.image !== updated.image) {
      await this.upload.removeMany([existing.image]);
    }

    return updated;
  }

  async removeActivity(id: string) {
    const activity = await this.findActivityById(id);
    const deleted = await this.prisma.kKNActivity.delete({ where: { id } });

    await this.upload.removeMany([activity.image]);

    return deleted;
  }
}
