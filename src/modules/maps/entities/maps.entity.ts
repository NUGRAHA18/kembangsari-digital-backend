import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MAP_ICON_NAMES } from '../map-icons';

export class MapIconEntity {
  @ApiProperty({
    description: 'Nama ikon Material Symbols, nilai yang dikirim balik ke API',
    example: 'mosque',
  })
  name: string;

  @ApiProperty({
    description: 'Nama yang ditampilkan di pemilih ikon dashboard',
    example: 'Masjid / Mushola',
  })
  label: string;
}

export class MapIconGroupEntity {
  @ApiProperty({
    description: 'Judul kelompok, dipakai sebagai sekat di pemilih ikon',
    example: 'Ibadah',
  })
  group: string;

  @ApiProperty({ type: [MapIconEntity] })
  icons: MapIconEntity[];
}

export class MapCategoryCountEntity {
  @ApiProperty({
    description: 'Jumlah marker yang memakai kategori ini',
    example: 12,
  })
  markers: number;
}

export class MapCategoryEntity {
  @ApiProperty({ example: 'clx8f2k9a0007qw3h6b5n4m3l' })
  id: string;

  @ApiProperty({ example: 'Tempat Ibadah' })
  name: string;

  @ApiProperty({ example: 'tempat-ibadah' })
  slug: string;

  @ApiPropertyOptional({
    description:
      'Ikon bawaan seluruh titik di kategori ini, salah satu nama dari GET /maps/icon',
    nullable: true,
    enum: MAP_ICON_NAMES,
    example: 'mosque',
  })
  icon: string | null;

  @ApiPropertyOptional({
    description:
      'Jumlah anak. Ikut terkirim pada GET /maps/category dan GET /maps/category/:id, tidak pada respons create/update.',
    type: MapCategoryCountEntity,
  })
  _count?: MapCategoryCountEntity;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}

export class MapMarkerEntity {
  @ApiProperty({ example: 'clx8f2k9a0008qw3h0p9o8i7u' })
  id: string;

  @ApiProperty({ example: 'Masjid Al-Ikhlas' })
  name: string;

  @ApiPropertyOptional({
    nullable: true,
    example: 'Masjid utama padukuhan, kapasitas 300 jamaah.',
  })
  description: string | null;

  @ApiProperty({ example: -7.79558 })
  latitude: number;

  @ApiProperty({ example: 110.16349 })
  longitude: number;

  @ApiPropertyOptional({ nullable: true, example: 'RT 03 / RW 01' })
  address: string | null;

  @ApiPropertyOptional({ nullable: true, example: '0812-3456-7890' })
  phone: string | null;

  @ApiPropertyOptional({
    nullable: true,
    description: 'URL publik foto lokasi di bucket penyimpanan',
  })
  image: string | null;

  @ApiPropertyOptional({
    description:
      'Ikon khusus titik ini. null berarti titik memakai `category.icon`; bila keduanya null, gambarkan ikon "place".',
    nullable: true,
    enum: MAP_ICON_NAMES,
    example: 'signpost',
  })
  icon: string | null;

  @ApiProperty({
    description: 'false berarti pin tidak digambar di peta publik',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({ example: 'clx8f2k9a0007qw3h6b5n4m3l' })
  categoryId: string;

  @ApiPropertyOptional({ type: MapCategoryEntity })
  category?: MapCategoryEntity;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}
