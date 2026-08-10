import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreatePotentialImageDto {
  @ApiProperty({
    description: 'URL publik gambar, diambil dari respons POST /upload',
    example:
      'https://xyz.supabase.co/storage/v1/object/public/kembangsari-media/potensi/6f1c2f4e.webp',
  })
  @IsString()
  @IsNotEmpty()
  url!: string;

  @ApiPropertyOptional({
    description: 'Keterangan gambar',
    nullable: true,
    example: 'Hamparan sawah di musim tanam',
  })
  @IsString()
  @IsOptional()
  caption?: string;

  @ApiPropertyOptional({
    description:
      'true menjadikan gambar ini yang utama dan melepas penanda gambar lain milik potensi yang sama, dalam satu transaksi. Gambar pertama sebuah potensi otomatis menjadi utama walau tidak dikirim.',
    default: false,
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  isPrimary?: boolean;

  @ApiProperty({
    description: 'id potensi induk, harus sudah ada',
    example: 'clx8f2k9a000eqw3h5t6y7u8i',
  })
  @IsString()
  @IsNotEmpty()
  potentialId!: string;
}
