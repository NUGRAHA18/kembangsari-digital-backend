import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateMapCategoryDto {
  @ApiProperty({
    description: 'Nama kategori peta, harus unik',
    example: 'Tempat Ibadah',
  })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({
    description: 'Penanda kategori untuk URL, harus unik',
    example: 'tempat-ibadah',
  })
  @IsString()
  @IsNotEmpty()
  slug!: string;

  @ApiPropertyOptional({
    description: 'Nama ikon yang dipakai frontend untuk menggambar pin',
    nullable: true,
    example: 'masjid',
  })
  @IsString()
  @IsOptional()
  icon?: string;
}
