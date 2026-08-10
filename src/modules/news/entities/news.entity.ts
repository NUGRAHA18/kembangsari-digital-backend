import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Penulis berita: hanya bagian yang aman ditampilkan ke publik. */
export class NewsAuthorEntity {
  @ApiProperty({ example: 'clx8f2k9a0000qw3h5t1r2v8p' })
  id: string;

  @ApiProperty({ example: 'Admin Kembangsari' })
  name: string;

  @ApiPropertyOptional({
    description: 'Hanya ikut terkirim pada endpoint detail berita',
    example: 'admin@kembangsari.id',
  })
  email?: string;
}

export class CategoryCountEntity {
  @ApiProperty({
    description: 'Jumlah berita yang memakai kategori ini',
    example: 7,
  })
  news: number;
}

export class CategoryEntity {
  @ApiProperty({ example: 'clx8f2k9a0001qw3h9z4c1m2n' })
  id: string;

  @ApiProperty({ example: 'Kegiatan Warga' })
  name: string;

  @ApiProperty({ example: 'kegiatan-warga' })
  slug: string;

  @ApiPropertyOptional({
    description:
      'Jumlah anak. Ikut terkirim pada GET /news/category/all dan GET /news/category/:id, tidak pada respons create/update.',
    type: CategoryCountEntity,
  })
  _count?: CategoryCountEntity;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}

export class NewsEntity {
  @ApiProperty({ example: 'clx8f2k9a0002qw3h7b6d3f4g' })
  id: string;

  @ApiProperty({ example: 'Kerja Bakti Membersihkan Saluran Air' })
  title: string;

  @ApiProperty({ example: 'kerja-bakti-membersihkan-saluran-air' })
  slug: string;

  @ApiProperty({
    description: 'Isi berita, boleh mengandung HTML',
    example: '<p>Warga padukuhan berkumpul sejak pukul enam pagi...</p>',
  })
  content: string;

  @ApiPropertyOptional({
    description: 'URL publik gambar sampul di bucket penyimpanan',
    nullable: true,
    example:
      'https://xyz.supabase.co/storage/v1/object/public/kembangsari-media/berita/6f1c2f4e.webp',
  })
  thumbnail: string | null;

  @ApiProperty({
    description: 'false berarti masih draf dan tidak tampil di halaman publik',
    example: true,
  })
  published: boolean;

  @ApiProperty({ example: 'clx8f2k9a0001qw3h9z4c1m2n' })
  categoryId: string;

  @ApiPropertyOptional({ type: CategoryEntity })
  category?: CategoryEntity;

  @ApiProperty({ example: 'clx8f2k9a0000qw3h5t1r2v8p' })
  createdById: string;

  @ApiPropertyOptional({ type: NewsAuthorEntity })
  createdBy?: NewsAuthorEntity;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}
