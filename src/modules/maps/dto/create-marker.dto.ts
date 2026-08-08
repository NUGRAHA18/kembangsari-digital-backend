import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateMarkerDto {
  @ApiProperty({ description: 'Nama lokasi', example: 'Masjid Al-Ikhlas' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({
    description: 'Keterangan lokasi',
    nullable: true,
    example: 'Masjid utama padukuhan, kapasitas 300 jamaah.',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'Lintang dalam derajat desimal',
    example: -7.79558,
  })
  @IsNumber()
  @IsNotEmpty()
  latitude!: number;

  @ApiProperty({
    description: 'Bujur dalam derajat desimal',
    example: 110.16349,
  })
  @IsNumber()
  @IsNotEmpty()
  longitude!: number;

  @ApiPropertyOptional({
    description: 'Alamat lokasi',
    nullable: true,
    example: 'RT 03 / RW 01',
  })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional({
    description: 'Nomor telepon pengelola lokasi',
    nullable: true,
    example: '0812-3456-7890',
  })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({
    description: 'URL publik foto lokasi, diambil dari respons POST /upload',
    nullable: true,
  })
  @IsString()
  @IsOptional()
  image?: string;

  @ApiPropertyOptional({
    description: 'false menyembunyikan pin dari peta publik. Bawaan: true.',
    default: true,
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({
    description: 'id kategori peta, harus sudah ada',
    example: 'clx8f2k9a0007qw3h6b5n4m3l',
  })
  @IsString()
  @IsNotEmpty()
  categoryId!: string;
}
