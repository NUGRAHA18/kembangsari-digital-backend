import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({
    description: 'Nama kategori berita, harus unik',
    example: 'Kegiatan Warga',
  })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({
    description: 'Penanda kategori untuk URL, harus unik',
    example: 'kegiatan-warga',
  })
  @IsString()
  @IsNotEmpty()
  slug!: string;
}
