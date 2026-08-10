import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateProfileDto {
  @ApiProperty({
    description: 'Judul halaman profil',
    example: 'Sejarah Padukuhan Kembangsari',
  })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({
    description: 'Penanda halaman untuk URL, harus unik',
    example: 'sejarah-padukuhan',
  })
  @IsString()
  @IsNotEmpty()
  slug!: string;

  @ApiProperty({
    description: 'Isi halaman, boleh mengandung HTML',
    example: '<p>Padukuhan Kembangsari berdiri sejak...</p>',
  })
  @IsString()
  @IsNotEmpty()
  content!: string;

  @ApiPropertyOptional({
    description: 'URL publik gambar sampul, diambil dari respons POST /upload',
    nullable: true,
  })
  @IsString()
  @IsOptional()
  thumbnail?: string;

  @ApiPropertyOptional({
    description: 'Judul untuk hasil pencarian; kosong berarti memakai title',
    nullable: true,
    example: 'Sejarah Padukuhan Kembangsari',
  })
  @IsString()
  @IsOptional()
  metaTitle?: string;

  @ApiPropertyOptional({
    description: 'Ringkasan untuk hasil pencarian',
    nullable: true,
    example: 'Riwayat berdirinya Padukuhan Kembangsari sejak 1923.',
  })
  @IsString()
  @IsOptional()
  metaDescription?: string;
}
