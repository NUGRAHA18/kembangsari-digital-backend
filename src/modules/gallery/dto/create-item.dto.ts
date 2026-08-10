import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { GalleryType } from '@prisma/client';

export class CreateItemDto {
  @ApiPropertyOptional({
    description: 'Jenis item. Bawaan: FOTO.',
    enum: GalleryType,
    default: GalleryType.FOTO,
    example: GalleryType.FOTO,
  })
  @IsEnum(GalleryType)
  @IsOptional()
  type?: GalleryType;

  @ApiProperty({
    description:
      'URL publik berkas. Untuk FOTO diambil dari respons POST /upload; untuk VIDEO boleh tautan luar.',
    example:
      'https://xyz.supabase.co/storage/v1/object/public/kembangsari-media/galeri/6f1c2f4e.webp',
  })
  @IsString()
  @IsNotEmpty()
  url!: string;

  @ApiPropertyOptional({
    description: 'Keterangan gambar',
    nullable: true,
    example: 'Warga membersihkan selokan',
  })
  @IsString()
  @IsOptional()
  caption?: string;

  @ApiPropertyOptional({
    description:
      'true menaikkan item ke sorotan galeri di halaman depan. Bawaan: false.',
    default: false,
    example: false,
  })
  @IsBoolean()
  @IsOptional()
  isFeatured?: boolean;

  @ApiProperty({
    description: 'id album induk, harus sudah ada',
    example: 'clx8f2k9a0009qw3h4r5t6y7u',
  })
  @IsString()
  @IsNotEmpty()
  albumId!: string;
}
