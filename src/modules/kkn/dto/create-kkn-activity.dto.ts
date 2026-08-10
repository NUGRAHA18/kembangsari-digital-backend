import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateKknActivityDto {
  @ApiProperty({
    description: 'Nama kegiatan',
    example: 'Pelatihan membaca kelompok kecil',
  })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiPropertyOptional({
    description: 'Keterangan kegiatan',
    nullable: true,
    example: 'Diikuti 18 anak dari RT 01 sampai RT 04.',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'Tanggal pelaksanaan dalam format ISO 8601',
    nullable: true,
    example: '2026-08-16T09:00:00.000Z',
  })
  @IsDateString()
  @IsOptional()
  date?: string;

  @ApiPropertyOptional({
    description:
      'URL publik foto dokumentasi, diambil dari respons POST /upload',
    nullable: true,
  })
  @IsString()
  @IsOptional()
  image?: string;

  @ApiProperty({
    description: 'id program induk, harus sudah ada',
    example: 'clx8f2k9a000fqw3h9o0p1a2s',
  })
  @IsString()
  @IsNotEmpty()
  programId!: string;
}
