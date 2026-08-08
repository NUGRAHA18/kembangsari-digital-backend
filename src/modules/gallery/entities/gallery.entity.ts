import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { GalleryType } from '@prisma/client';

export class GalleryAlbumCountEntity {
  @ApiProperty({ description: 'Jumlah item di dalam album', example: 24 })
  items: number;
}

export class GalleryAlbumEntity {
  @ApiProperty({ example: 'clx8f2k9a0009qw3h4r5t6y7u' })
  id: string;

  @ApiProperty({ example: 'Kerja Bakti Agustus 2026' })
  name: string;

  @ApiProperty({ example: 'kerja-bakti-agustus-2026' })
  slug: string;

  @ApiPropertyOptional({ nullable: true, example: 'Dokumentasi kerja bakti.' })
  description: string | null;

  @ApiPropertyOptional({
    nullable: true,
    description: 'URL publik gambar sampul album',
  })
  thumbnail: string | null;

  @ApiPropertyOptional({
    description:
      'Jumlah anak. Ikut terkirim pada GET /gallery/album, tidak pada endpoint detail (yang justru mengirim items).',
    type: GalleryAlbumCountEntity,
  })
  _count?: GalleryAlbumCountEntity;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}

export class GalleryItemEntity {
  @ApiProperty({ example: 'clx8f2k9a000aqw3h8i9o0p1a' })
  id: string;

  @ApiProperty({ enum: GalleryType, example: GalleryType.FOTO })
  type: GalleryType;

  @ApiProperty({
    description:
      'URL publik berkas. Untuk type FOTO berasal dari bucket; untuk VIDEO boleh tautan luar (misalnya YouTube).',
    example:
      'https://xyz.supabase.co/storage/v1/object/public/kembangsari-media/galeri/6f1c2f4e.webp',
  })
  url: string;

  @ApiPropertyOptional({
    nullable: true,
    example: 'Warga membersihkan selokan',
  })
  caption: string | null;

  @ApiProperty({
    description: 'true berarti ikut tampil di sorotan galeri halaman depan',
    example: false,
  })
  isFeatured: boolean;

  @ApiProperty({ example: 'clx8f2k9a0009qw3h4r5t6y7u' })
  albumId: string;

  @ApiPropertyOptional({ type: GalleryAlbumEntity })
  album?: GalleryAlbumEntity;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}

/** Album beserta seluruh isinya, dikirim oleh GET /gallery/album/:slug. */
export class GalleryAlbumDetailEntity extends GalleryAlbumEntity {
  @ApiProperty({ type: [GalleryItemEntity] })
  items: GalleryItemEntity[];
}
