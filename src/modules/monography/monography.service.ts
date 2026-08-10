import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  paginate,
  resolvePagination,
} from '../../common/utils/pagination.util';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { AdminMonographyQueryDto } from './dto/monography-query.dto';
import { CreatePopulationStatDto } from './dto/create-population-stat.dto';
import { UpdatePopulationStatDto } from './dto/update-population-stat.dto';

@Injectable()
export class MonographyService {
  constructor(private prisma: PrismaService) {}

  /**
   * Untuk kolom Json opsional, Prisma menolak `null` polos: ia tidak bisa
   * membedakan "kolomnya NULL" dari "isinya JSON null". Frontend mengirim
   * `employmentData: null` untuk "tidak ada data pekerjaan sama sekali",
   * dan itu berarti kolomnya NULL — jadi diterjemahkan di sini, sekali,
   * alih-alih memaksa setiap pemanggil tahu soal Prisma.DbNull.
   *
   * Kunci yang tidak dikirim tetap tidak tersentuh, sesuai kesepakatan
   * bahwa kunci hilang berarti "tidak didata", bukan nol.
   */
  private toPrismaData(
    dto: CreatePopulationStatDto | UpdatePopulationStatDto,
  ): Prisma.PopulationStatUncheckedCreateInput {
    const { employmentData, ...rest } = dto;

    if (employmentData === undefined) {
      return rest as Prisma.PopulationStatUncheckedCreateInput;
    }

    return {
      ...rest,
      employmentData: employmentData === null ? Prisma.DbNull : employmentData,
    } as Prisma.PopulationStatUncheckedCreateInput;
  }

  async create(dto: CreatePopulationStatDto) {
    return this.prisma.populationStat.create({ data: this.toPrismaData(dto) });
  }

  // Statistik tidak punya field teks, jadi ?search diabaikan di sini —
  // yang berlaku hanya ?page, ?limit, dan ?published.
  async findAll(query?: AdminMonographyQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where =
      query?.published !== undefined ? { isPublished: query.published } : {};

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

  /**
   * Tahun yang belum dipublikasikan hanya boleh dibaca pemanggil yang
   * membawa token. Untuk publik ia harus terasa seperti tidak ada.
   */
  async findById(id: string, includeUnpublished = false) {
    const stat = await this.prisma.populationStat.findFirst({
      where: {
        id,
        ...(includeUnpublished ? {} : { isPublished: true }),
      },
    });
    if (!stat) throw new NotFoundException('Data statistik tidak ditemukan');
    return stat;
  }

  async findByYear(year: number, includeUnpublished = false) {
    const stat = await this.prisma.populationStat.findFirst({
      where: {
        year,
        ...(includeUnpublished ? {} : { isPublished: true }),
      },
    });
    if (!stat)
      throw new NotFoundException(
        'Data statistik tahun tersebut tidak ditemukan',
      );
    return stat;
  }

  async update(id: string, dto: UpdatePopulationStatDto) {
    await this.findById(id, true);
    return this.prisma.populationStat.update({
      where: { id },
      data: this.toPrismaData(dto),
    });
  }

  async remove(id: string) {
    await this.findById(id, true);
    return this.prisma.populationStat.delete({ where: { id } });
  }
}
