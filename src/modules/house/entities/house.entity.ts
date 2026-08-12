import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FamilyRelation, Gender } from '@prisma/client';

export class ResidentEntity {
  @ApiProperty({ example: 'clx8f2k9a000jqw3h9i0j1k2l' })
  id: string;

  @ApiProperty({ example: 'Antonius' })
  name: string;

  @ApiPropertyOptional({
    description:
      'TAHUN lahir, bukan umur. Umur ditampilkan frontend dengan menghitung selisihnya terhadap tahun berjalan.',
    nullable: true,
    example: 1982,
  })
  birthYear: number | null;

  @ApiPropertyOptional({ enum: Gender, nullable: true })
  gender: Gender | null;

  @ApiProperty({
    description:
      'Penghuni ber-KEPALA_KELUARGA adalah yang ditebalkan di kartu rumah. Tepat satu per KK.',
    enum: FamilyRelation,
    example: FamilyRelation.KEPALA_KELUARGA,
  })
  relation: FamilyRelation;

  @ApiProperty({ description: 'Urutan tampil di dalam KK', example: 0 })
  order: number;

  @ApiProperty({ example: 'clx8f2k9a000iqw3h5f6g7h8i' })
  familyId: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}

export class FamilyEntity {
  @ApiProperty({ example: 'clx8f2k9a000iqw3h5f6g7h8i' })
  id: string;

  @ApiPropertyOptional({ nullable: true, example: '3403011234560001' })
  kkNumber: string | null;

  @ApiProperty({ description: 'Urutan tampil di kartu rumah', example: 0 })
  order: number;

  @ApiProperty({ example: 'clx8f2k9a000hqw3h2b3c4d5e' })
  houseId: string;

  @ApiPropertyOptional({
    description:
      'Terurut menaik menurut `order`, lalu `createdAt`. Ikut terkirim pada GET /house/:idOrSlug dan pada respons create/update KK.',
    type: [ResidentEntity],
  })
  residents?: ResidentEntity[];

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}

export class HouseCountEntity {
  @ApiProperty({ description: 'Jumlah KK di rumah ini', example: 2 })
  families: number;

  @ApiProperty({
    description: 'Jumlah jiwa di rumah ini, dijumlahkan dari seluruh KK-nya',
    example: 5,
  })
  residents: number;
}

export class HouseEntity {
  @ApiProperty({ example: 'clx8f2k9a000hqw3h2b3c4d5e' })
  id: string;

  @ApiProperty({
    description: 'Dibuat backend dari `label`, bernomor bila berulang',
    example: 'rumah-agung-melia',
  })
  slug: string;

  @ApiProperty({ example: 'Rumah Agung & Melia' })
  label: string;

  @ApiProperty({ description: 'Teks, bukan angka', example: '06' })
  rt: string;

  @ApiProperty({ description: 'Teks, bukan angka', example: '03' })
  rw: string;

  @ApiProperty({ example: -7.690025 })
  latitude: number;

  @ApiProperty({ example: 110.228583 })
  longitude: number;

  @ApiPropertyOptional({ nullable: true, example: 'Kembangsari RT 06 / RW 03' })
  address: string | null;

  @ApiPropertyOptional({
    nullable: true,
    description: 'URL publik foto rumah di bucket penyimpanan',
  })
  photo: string | null;

  @ApiPropertyOptional({ nullable: true })
  note: string | null;

  @ApiPropertyOptional({
    description:
      'Kapan datanya terakhir dicek pendata. Inilah yang dimaksud "Data diverifikasi 3 Agustus 2026" — bukan `updatedAt`.',
    type: String,
    format: 'date-time',
    nullable: true,
  })
  dataVerifiedAt: Date | null;

  @ApiProperty({
    description: 'false berarti rumah tidak digambar di peta publik',
    example: true,
  })
  isActive: boolean;

  @ApiPropertyOptional({
    description:
      'Ikut terkirim pada GET /house, GET /house/active, dan GET /house/:idOrSlug — cukup untuk menulis "2 KK · 5 jiwa" tanpa mengunduh penghuninya.',
    type: HouseCountEntity,
  })
  _count?: HouseCountEntity;

  @ApiPropertyOptional({
    description:
      'Hanya pada GET /house/:idOrSlug. Terurut menaik menurut `order`, lalu `createdAt`.',
    type: [FamilyEntity],
  })
  families?: FamilyEntity[];

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}

export class HouseSummaryEntity {
  @ApiProperty({ example: '03' })
  rw: string;

  @ApiProperty({ example: '06' })
  rt: string;

  @ApiProperty({ description: 'Jumlah rumah aktif di RT ini', example: 17 })
  houses: number;

  @ApiProperty({ example: 19 })
  families: number;

  @ApiProperty({ example: 61 })
  residents: number;
}
