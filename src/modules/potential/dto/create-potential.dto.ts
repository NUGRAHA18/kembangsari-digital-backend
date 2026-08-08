import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { PotentialCategory } from '@prisma/client';

export class CreatePotentialDto {
  @ApiProperty({
    description: 'Nama potensi',
    example: 'Sawah Terasering Kembangsari',
  })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({
    description: 'Penanda potensi untuk URL, harus unik',
    example: 'sawah-terasering-kembangsari',
  })
  @IsString()
  @IsNotEmpty()
  slug!: string;

  @ApiPropertyOptional({
    description: 'Kategori potensi. Bawaan: LAINNYA.',
    enum: PotentialCategory,
    default: PotentialCategory.LAINNYA,
    example: PotentialCategory.PERTANIAN,
  })
  @IsEnum(PotentialCategory)
  @IsOptional()
  category?: PotentialCategory;

  @ApiProperty({
    description: 'Uraian potensi',
    example: 'Lahan sawah seluas 12 hektar dengan sistem terasering.',
  })
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiPropertyOptional({
    description: 'URL publik gambar sampul, diambil dari respons POST /upload',
    nullable: true,
  })
  @IsString()
  @IsOptional()
  thumbnail?: string;

  @ApiPropertyOptional({
    description: 'Letak potensi',
    nullable: true,
    example: 'Sebelah utara balai padukuhan',
  })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional({
    description: 'Lintang dalam derajat desimal',
    nullable: true,
    example: -7.79558,
  })
  @IsNumber()
  @IsOptional()
  latitude?: number;

  @ApiPropertyOptional({
    description: 'Bujur dalam derajat desimal',
    nullable: true,
    example: 110.16349,
  })
  @IsNumber()
  @IsOptional()
  longitude?: number;

  @ApiPropertyOptional({
    description: 'Nama orang yang bisa dihubungi',
    nullable: true,
    example: 'Pak Sukirman',
  })
  @IsString()
  @IsOptional()
  contactPerson?: string;

  @ApiPropertyOptional({ nullable: true, example: '0812-3456-7890' })
  @IsString()
  @IsOptional()
  contactPhone?: string;

  @ApiPropertyOptional({
    description:
      'false menyembunyikan potensi dari halaman publik. Bawaan: true.',
    default: true,
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
