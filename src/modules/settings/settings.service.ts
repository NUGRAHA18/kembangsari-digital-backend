import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateSettingDto } from './dto/update-setting.dto';

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.setting.findMany({
      orderBy: { key: 'asc' },
    });
  }

  async findByKey(key: string) {
    const setting = await this.prisma.setting.findUnique({
      where: { key },
    });
    if (!setting)
      throw new NotFoundException(`Pengaturan "${key}" tidak ditemukan`);
    return setting;
  }

  async update(key: string, dto: UpdateSettingDto) {
    // Upsert: buat pengaturan baru jika key belum ada, atau perbarui nilainya.
    return this.prisma.setting.upsert({
      where: { key },
      update: { value: dto.value },
      create: { key, value: dto.value },
    });
  }
}
