import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateFamilyDto {
  @ApiProperty({
    description: 'id rumah induk, harus sudah ada',
    example: 'clx8f2k9a000hqw3h2b3c4d5e',
  })
  @IsString()
  @IsNotEmpty()
  houseId!: string;

  @ApiPropertyOptional({
    description: 'Nomor Kartu Keluarga, boleh kosong',
    nullable: true,
    example: '3403011234560001',
  })
  @IsString()
  @IsOptional()
  @MaxLength(32)
  kkNumber?: string;

  @ApiPropertyOptional({
    description:
      'Urutan tampil di kartu rumah ("KK 1", "KK 2"). Tidak dikirim berarti diletakkan di urutan terakhir.',
    minimum: 0,
    example: 0,
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  order?: number;
}
