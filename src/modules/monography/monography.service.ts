import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePopulationStatDto } from './dto/create-population-stat.dto';
import { UpdatePopulationStatDto } from './dto/update-population-stat.dto';

@Injectable()
export class MonographyService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreatePopulationStatDto) {
    return this.prisma.populationStat.create({ data: dto });
  }

  async findAll() {
    return this.prisma.populationStat.findMany({
      orderBy: { year: 'desc' },
    });
  }

  async findPublished() {
    return this.prisma.populationStat.findMany({
      where: { isPublished: true },
      orderBy: { year: 'desc' },
    });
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
