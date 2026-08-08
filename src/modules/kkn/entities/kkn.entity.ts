import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { KKNSubProgram } from '@prisma/client';

export class KknProgramCountEntity {
  @ApiProperty({
    description: 'Jumlah kegiatan di bawah program ini',
    example: 6,
  })
  activities: number;
}

export class KknProgramEntity {
  @ApiProperty({ example: 'clx8f2k9a000fqw3h9o0p1a2s' })
  id: string;

  @ApiProperty({
    enum: KKNSubProgram,
    example: KKNSubProgram.RUMAH_BELAJAR,
  })
  subProgram: KKNSubProgram;

  @ApiProperty({ example: 'Rumah Belajar Kembangsari' })
  title: string;

  @ApiProperty({ example: 'rumah-belajar-kembangsari' })
  slug: string;

  @ApiProperty({ example: 'Bimbingan belajar gratis untuk anak SD dan SMP.' })
  description: string;

  @ApiPropertyOptional({
    nullable: true,
    description: 'URL publik gambar sampul',
  })
  thumbnail: string | null;

  @ApiProperty({
    description: 'Uraian panjang program, boleh mengandung HTML',
    example: '<p>Program ini berjalan setiap Sabtu sore...</p>',
  })
  content: string;

  @ApiProperty({
    description: 'false berarti disembunyikan dari halaman publik',
    example: true,
  })
  isActive: boolean;

  @ApiPropertyOptional({
    description: 'Jumlah anak. Ikut terkirim pada endpoint list program.',
    type: KknProgramCountEntity,
  })
  _count?: KknProgramCountEntity;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}

export class KknActivityEntity {
  @ApiProperty({ example: 'clx8f2k9a000gqw3h3d4f5g6h' })
  id: string;

  @ApiProperty({ example: 'Pelatihan membaca kelompok kecil' })
  title: string;

  @ApiPropertyOptional({
    nullable: true,
    example: 'Diikuti 18 anak dari RT 01 sampai RT 04.',
  })
  description: string | null;

  @ApiPropertyOptional({ nullable: true, type: String, format: 'date-time' })
  date: Date | null;

  @ApiPropertyOptional({
    nullable: true,
    description: 'URL publik foto dokumentasi kegiatan',
  })
  image: string | null;

  @ApiProperty({ example: 'clx8f2k9a000fqw3h9o0p1a2s' })
  programId: string;

  @ApiPropertyOptional({ type: KknProgramEntity })
  program?: KknProgramEntity;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}

/** Program beserta kegiatannya, dikirim oleh GET /kkn/program/:slug. */
export class KknProgramDetailEntity extends KknProgramEntity {
  @ApiProperty({ type: [KknActivityEntity] })
  activities: KknActivityEntity[];
}
