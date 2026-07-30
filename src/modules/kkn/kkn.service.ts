import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { KKNSubProgram } from '@prisma/client';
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

  async findAllPrograms() {
    return this.prisma.kKNProgram.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { activities: true } } },
    });
  }

  async findActivePrograms() {
    return this.prisma.kKNProgram.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { activities: true } } },
    });
  }

  async findProgramsBySubProgram(subProgram: KKNSubProgram) {
    return this.prisma.kKNProgram.findMany({
      where: { subProgram },
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { activities: true } } },
    });
  }

  async findProgramBySlug(slug: string) {
    const program = await this.prisma.kKNProgram.findUnique({
      where: { slug },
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

  async findActivitiesByProgram(programId: string) {
    return this.prisma.kKNActivity.findMany({
      where: { programId },
      orderBy: { date: 'desc' },
      include: { program: true },
    });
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
