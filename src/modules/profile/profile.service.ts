import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class ProfileService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateProfileDto) {
    return this.prisma.profile.create({ data: dto });
  }

  async findAll() {
    return this.prisma.profile.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findBySlug(slug: string) {
    const profile = await this.prisma.profile.findUnique({ where: { slug } });
    if (!profile) throw new NotFoundException('Profil tidak ditemukan');
    return profile;
  }

  async findById(id: string) {
    const profile = await this.prisma.profile.findUnique({ where: { id } });
    if (!profile) throw new NotFoundException('Profil tidak ditemukan');
    return profile;
  }

  async update(id: string, dto: UpdateProfileDto) {
    await this.findById(id);
    return this.prisma.profile.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findById(id);
    return this.prisma.profile.delete({ where: { id } });
  }
}
