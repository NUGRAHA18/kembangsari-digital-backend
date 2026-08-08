import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UploadService } from '../upload/upload.service';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class ProfileService {
  constructor(
    private prisma: PrismaService,
    private upload: UploadService,
  ) {}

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

  /**
   * Profil dibaca dengan slug tetapi dulu hanya bisa ditulis dengan id —
   * satu-satunya modul dengan dua jenis penanda. Sekarang keduanya
   * diterima pada URL yang sama, seperti pada Agenda.
   */
  async findByIdOrSlug(idOrSlug: string) {
    const profile = await this.prisma.profile.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
    });
    if (!profile) throw new NotFoundException('Profil tidak ditemukan');
    return profile;
  }

  async update(idOrSlug: string, dto: UpdateProfileDto) {
    const existing = await this.findByIdOrSlug(idOrSlug);

    const updated = await this.prisma.profile.update({
      where: { id: existing.id },
      data: dto,
    });

    if ('thumbnail' in dto && existing.thumbnail !== updated.thumbnail) {
      await this.upload.removeMany([existing.thumbnail]);
    }

    return updated;
  }

  async remove(idOrSlug: string) {
    const existing = await this.findByIdOrSlug(idOrSlug);
    const deleted = await this.prisma.profile.delete({
      where: { id: existing.id },
    });

    await this.upload.removeMany([existing.thumbnail]);

    return deleted;
  }
}
