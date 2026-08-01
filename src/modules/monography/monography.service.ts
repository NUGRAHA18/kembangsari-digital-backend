import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import {
  paginate,
  resolvePagination,
} from '../../common/utils/pagination.util';
import { CreatePopulationStatDto } from './dto/create-population-stat.dto';
import { UpdatePopulationStatDto } from './dto/update-population-stat.dto';

@Injectable()
export class MonographyService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreatePopulationStatDto) {
    return this.prisma.populationStat.create({ data: dto });
  }

  // Statistik tidak punya field teks, jadi ?search diabaikan di sini —
  // hanya ?page & ?limit yang berlaku.
  async findAll(query?: PaginationQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);

    const [data, total] = await this.prisma.$transaction([
      this.prisma.populationStat.findMany({
        skip,
        take,
        orderBy: { year: 'desc' },
      }),
      this.prisma.populationStat.count(),
    ]);

    return paginate(data, total, page, limit);
  }

  async findPublished(query?: PaginationQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = { isPublished: true };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.populationStat.findMany({
        where,
        skip,
        take,
        orderBy: { year: 'desc' },
      }),
      this.prisma.populationStat.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  async findById(id: string) {
    const stat = await this.prisma.populationStat.findUnique({ where: { id } });
    if (!stat) throw new NotFoundException('Data statistik tidak ditemukan');
    return stat;
  }

  async findByYear(year: number) {
    const stat = await this.prisma.populationStat.findUnique({
      where: { year },
    });
    if (!stat)
      throw new NotFoundException(
        'Data statistik tahun tersebut tidak ditemukan',
      );
    return stat;
  }

  async update(id: string, dto: UpdatePopulationStatDto) {
    await this.findById(id);
    return this.prisma.populationStat.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findById(id);
    return this.prisma.populationStat.delete({ where: { id } });
  }
}
