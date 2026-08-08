import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateNewsDto {
  @ApiProperty({
    description: 'Judul berita',
    example: 'Kerja Bakti Membersihkan Saluran Air',
  })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({
    description: 'Penanda untuk URL halaman detail, harus unik',
    example: 'kerja-bakti-membersihkan-saluran-air',
  })
  @IsString()
  @IsNotEmpty()
  slug!: string;

  @ApiProperty({
    description: 'Isi berita, boleh mengandung HTML',
    example: '<p>Warga padukuhan berkumpul sejak pukul enam pagi...</p>',
  })
  @IsString()
  @IsNotEmpty()
  content!: string;

  @ApiPropertyOptional({
    description:
      'URL publik gambar sampul, diambil dari respons POST /upload. Kirim null untuk mengosongkan.',
    nullable: true,
    example:
      'https://xyz.supabase.co/storage/v1/object/public/kembangsari-media/berita/6f1c2f4e.webp',
  })
  @IsString()
  @IsOptional()
  thumbnail?: string;

  @ApiPropertyOptional({
    description:
      'false berarti draf dan tidak tampil di halaman publik. Bawaan: false.',
    default: false,
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  published?: boolean;

  @ApiProperty({
    description: 'id kategori berita, harus sudah ada',
    example: 'clx8f2k9a0001qw3h9z4c1m2n',
  })
  @IsString()
  @IsNotEmpty()
  categoryId!: string;
}
