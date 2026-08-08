import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateUmkmImageDto {
  @ApiProperty({
    description: 'URL publik gambar, diambil dari respons POST /upload',
    example:
      'https://xyz.supabase.co/storage/v1/object/public/kembangsari-media/umkm/6f1c2f4e.webp',
  })
  @IsString()
  @IsNotEmpty()
  url!: string;

  @ApiPropertyOptional({
    description: 'Keterangan gambar',
    nullable: true,
    example: 'Etalase depan',
  })
  @IsString()
  @IsOptional()
  caption?: string;

  @ApiPropertyOptional({
    description:
      'true menjadikan gambar ini yang utama dan melepas penanda gambar lain milik UMKM yang sama, dalam satu transaksi. Gambar pertama sebuah UMKM otomatis menjadi utama walau tidak dikirim.',
    default: false,
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  isPrimary?: boolean;

  @ApiProperty({
    description: 'id UMKM induk, harus sudah ada',
    example: 'clx8f2k9a000cqw3h6h7j8k9l',
  })
  @IsString()
  @IsNotEmpty()
  umkmId!: string;
}
