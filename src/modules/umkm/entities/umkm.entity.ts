import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UmkmCountEntity {
  @ApiProperty({ description: 'Jumlah gambar milik UMKM ini', example: 4 })
  images: number;
}

export class UmkmImageEntity {
  @ApiProperty({ example: 'clx8f2k9a000bqw3h2s3d4f5g' })
  id: string;

  @ApiProperty({
    description: 'URL publik gambar di bucket penyimpanan',
    example:
      'https://xyz.supabase.co/storage/v1/object/public/kembangsari-media/umkm/6f1c2f4e.webp',
  })
  url: string;

  @ApiPropertyOptional({ nullable: true, example: 'Etalase depan' })
  caption: string | null;

  @ApiProperty({
    description:
      'Gambar utama yang dipakai di kartu daftar. Backend menjamin hanya satu gambar bertanda utama per UMKM.',
    example: true,
  })
  isPrimary: boolean;

  @ApiProperty({ example: 'clx8f2k9a000cqw3h6h7j8k9l' })
  umkmId: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}

export class UmkmEntity {
  @ApiProperty({ example: 'clx8f2k9a000cqw3h6h7j8k9l' })
  id: string;

  @ApiProperty({ example: 'Keripik Tempe Bu Yatmi' })
  name: string;

  @ApiProperty({ example: 'keripik-tempe-bu-yatmi' })
  slug: string;

  @ApiProperty({ example: 'Keripik tempe renyah produksi rumahan sejak 2011.' })
  description: string;

  @ApiPropertyOptional({ nullable: true, example: 'RT 02 / RW 01' })
  address: string | null;

  @ApiPropertyOptional({ nullable: true, example: '0274-123456' })
  phone: string | null;

  @ApiPropertyOptional({ nullable: true, example: '6281234567890' })
  whatsapp: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'yatmi@example.com' })
  email: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'keripik.buyatmi' })
  instagram: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'keripik.buyatmi' })
  facebook: string | null;

  @ApiPropertyOptional({
    nullable: true,
    example: 'https://buyatmi.example.com',
  })
  website: string | null;

  @ApiPropertyOptional({ nullable: true, example: -7.79558 })
  latitude: number | null;

  @ApiPropertyOptional({ nullable: true, example: 110.16349 })
  longitude: number | null;

  @ApiProperty({
    description: 'false berarti disembunyikan dari halaman publik',
    example: true,
  })
  isActive: boolean;

  @ApiPropertyOptional({
    description:
      'Ikut terkirim pada endpoint detail (seluruh gambar) dan pada GET /umkm/active (hanya gambar utama).',
    type: [UmkmImageEntity],
  })
  images?: UmkmImageEntity[];

  @ApiPropertyOptional({
    description: 'Jumlah anak. Ikut terkirim pada GET /umkm.',
    type: UmkmCountEntity,
  })
  _count?: UmkmCountEntity;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}
