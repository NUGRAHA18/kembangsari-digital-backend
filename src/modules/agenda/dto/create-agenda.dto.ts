import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';

export class CreateAgendaDto {
  @ApiProperty({
    description: 'Nama kegiatan',
    example: 'Posyandu Balita Melati',
  })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiPropertyOptional({
    description:
      'Slug untuk URL halaman detail. Bila dikosongkan, dibuat otomatis dari judul.',
    example: 'posyandu-balita-melati',
  })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'slug hanya boleh berisi huruf kecil, angka, dan tanda hubung',
  })
  slug?: string;

  @ApiPropertyOptional({
    description: 'Keterangan kegiatan',
    nullable: true,
    example: 'Penimbangan rutin bulanan untuk balita RT 01 sampai RT 08.',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'Tempat kegiatan berlangsung',
    nullable: true,
    example: 'Balai Padukuhan Kembangsari',
  })
  @IsString()
  @IsOptional()
  location?: string;

  @ApiProperty({
    description: 'Waktu mulai dalam format ISO 8601',
    example: '2026-09-12T08:00:00.000Z',
  })
  @IsDateString()
  @IsNotEmpty()
  startDate!: string;

  @ApiPropertyOptional({
    description:
      'Waktu selesai dalam format ISO 8601. Kosongkan untuk kegiatan satu hari.',
    nullable: true,
    example: '2026-09-12T11:00:00.000Z',
  })
  @IsDateString()
  @IsOptional()
  endDate?: string;
}
