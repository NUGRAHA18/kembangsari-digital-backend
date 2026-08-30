import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { MAP_ICON_NAMES } from '../map-icons';

export class CreateMapCategoryDto {
  @ApiProperty({
    description: 'Nama kategori peta, harus unik',
    example: 'Tempat Ibadah',
  })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({
    description: 'Penanda kategori untuk URL, harus unik',
    example: 'tempat-ibadah',
  })
  @IsString()
  @IsNotEmpty()
  slug!: string;

  @ApiPropertyOptional({
    description:
      'Ikon bawaan untuk seluruh titik di kategori ini. Harus salah satu nama dari GET /maps/icon — nama di luar katalog dijawab 400 supaya tidak ada pin yang tergambar kosong.',
    nullable: true,
    enum: MAP_ICON_NAMES,
    example: 'mosque',
  })
  @IsString()
  @IsIn(MAP_ICON_NAMES, {
    message: 'icon tidak dikenal. Ambil daftarnya dari GET /maps/icon.',
  })
  @IsOptional()
  icon?: string;
}
