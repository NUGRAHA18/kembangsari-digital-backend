import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateAlbumDto {
  @ApiProperty({
    description: 'Nama album',
    example: 'Kerja Bakti Agustus 2026',
  })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({
    description: 'Penanda album untuk URL, harus unik',
    example: 'kerja-bakti-agustus-2026',
  })
  @IsString()
  @IsNotEmpty()
  slug!: string;

  @ApiPropertyOptional({
    description: 'Keterangan album',
    nullable: true,
    example: 'Dokumentasi kerja bakti membersihkan saluran air.',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'URL publik gambar sampul, diambil dari respons POST /upload',
    nullable: true,
  })
  @IsString()
  @IsOptional()
  thumbnail?: string;
}
