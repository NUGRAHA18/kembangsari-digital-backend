import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProfileEntity {
  @ApiProperty({ example: 'clx8f2k9a0005qw3h9k8l7p6o' })
  id: string;

  @ApiProperty({
    description: 'Penanda halaman profil, dipakai di URL publik',
    example: 'sejarah-padukuhan',
  })
  slug: string;

  @ApiProperty({ example: 'Sejarah Padukuhan Kembangsari' })
  title: string;

  @ApiProperty({
    description: 'Isi halaman, boleh mengandung HTML',
    example: '<p>Padukuhan Kembangsari berdiri sejak...</p>',
  })
  content: string;

  @ApiPropertyOptional({
    nullable: true,
    description: 'URL publik gambar sampul',
  })
  thumbnail: string | null;

  @ApiPropertyOptional({
    nullable: true,
    description: 'Judul untuk hasil pencarian; kosong berarti pakai title',
    example: 'Sejarah Padukuhan Kembangsari',
  })
  metaTitle: string | null;

  @ApiPropertyOptional({
    nullable: true,
    description: 'Ringkasan untuk hasil pencarian',
    example: 'Riwayat berdirinya Padukuhan Kembangsari sejak 1923.',
  })
  metaDescription: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}
