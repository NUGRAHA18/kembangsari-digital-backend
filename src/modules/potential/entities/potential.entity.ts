import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PotentialCategory } from '@prisma/client';

export class PotentialCountEntity {
  @ApiProperty({ description: 'Jumlah gambar milik potensi ini', example: 3 })
  images: number;
}

export class PotentialImageEntity {
  @ApiProperty({ example: 'clx8f2k9a000dqw3h1q2w3e4r' })
  id: string;

  @ApiProperty({
    description: 'URL publik gambar di bucket penyimpanan',
    example:
      'https://xyz.supabase.co/storage/v1/object/public/kembangsari-media/potensi/6f1c2f4e.webp',
  })
  url: string;

  @ApiPropertyOptional({
    nullable: true,
    example: 'Hamparan sawah di musim tanam',
  })
  caption: string | null;

  @ApiProperty({
    description:
      'Gambar utama yang dipakai di kartu daftar. Backend menjamin hanya satu gambar bertanda utama per potensi.',
    example: true,
  })
  isPrimary: boolean;

  @ApiProperty({ example: 'clx8f2k9a000eqw3h5t6y7u8i' })
  potentialId: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}

export class PotentialEntity {
  @ApiProperty({ example: 'clx8f2k9a000eqw3h5t6y7u8i' })
  id: string;

  @ApiProperty({ example: 'Sawah Terasering Kembangsari' })
  name: string;

  @ApiProperty({ example: 'sawah-terasering-kembangsari' })
  slug: string;

  @ApiProperty({
    enum: PotentialCategory,
    example: PotentialCategory.PERTANIAN,
  })
  category: PotentialCategory;

  @ApiProperty({
    example: 'Lahan sawah seluas 12 hektar dengan sistem terasering.',
  })
  description: string;

  @ApiPropertyOptional({
    nullable: true,
    description: 'URL publik gambar sampul',
  })
  thumbnail: string | null;

  @ApiPropertyOptional({
    nullable: true,
    example: 'Sebelah utara balai padukuhan',
  })
  address: string | null;

  @ApiPropertyOptional({ nullable: true, example: -7.79558 })
  latitude: number | null;

  @ApiPropertyOptional({ nullable: true, example: 110.16349 })
  longitude: number | null;

  @ApiPropertyOptional({ nullable: true, example: 'Pak Sukirman' })
  contactPerson: string | null;

  @ApiPropertyOptional({ nullable: true, example: '0812-3456-7890' })
  contactPhone: string | null;

  @ApiProperty({
    description: 'false berarti disembunyikan dari halaman publik',
    example: true,
  })
  isActive: boolean;

  @ApiPropertyOptional({
    description:
      'Ikut terkirim pada endpoint detail (seluruh gambar) dan pada GET /potential/active (hanya gambar utama).',
    type: [PotentialImageEntity],
  })
  images?: PotentialImageEntity[];

  @ApiPropertyOptional({
    description: 'Jumlah anak. Ikut terkirim pada GET /potential.',
    type: PotentialCountEntity,
  })
  _count?: PotentialCountEntity;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}
