import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAgendaDto } from './dto/create-agenda.dto';
import { UpdateAgendaDto } from './dto/update-agenda.dto';

@Injectable()
export class AgendaService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateAgendaDto) {
    return this.prisma.agenda.create({ data: dto });
  }

  async findAll() {
    return this.prisma.agenda.findMany({ orderBy: { startDate: 'desc' } });
  }

  async findUpcoming() {
    return this.prisma.agenda.findMany({
      where: { startDate: { gte: new Date() } },
      orderBy: { startDate: 'asc' },
    });
  }

  async findById(id: string) {
    const agenda = await this.prisma.agenda.findUnique({ where: { id } });
    if (!agenda) throw new NotFoundException('Agenda tidak ditemukan');
    return agenda;
  }

  async update(id: string, dto: UpdateAgendaDto) {
    await this.findById(id);
    return this.prisma.agenda.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findById(id);
    return this.prisma.agenda.delete({ where: { id } });
  }
}
