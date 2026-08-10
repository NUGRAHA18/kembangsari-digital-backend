import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateUmkmDto {
  @ApiProperty({
    description: 'Nama usaha',
    example: 'Keripik Tempe Bu Yatmi',
  })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({
    description: 'Penanda usaha untuk URL, harus unik',
    example: 'keripik-tempe-bu-yatmi',
  })
  @IsString()
  @IsNotEmpty()
  slug!: string;

  @ApiProperty({
    description: 'Uraian usaha',
    example: 'Keripik tempe renyah produksi rumahan sejak 2011.',
  })
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiPropertyOptional({
    description: 'Alamat usaha',
    nullable: true,
    example: 'RT 02 / RW 01',
  })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional({ nullable: true, example: '0274-123456' })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({
    description: 'Nomor WhatsApp dengan kode negara, tanpa tanda plus',
    nullable: true,
    example: '6281234567890',
  })
  @IsString()
  @IsOptional()
  whatsapp?: string;

  @ApiPropertyOptional({ nullable: true, example: 'yatmi@example.com' })
  @IsString()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({
    description: 'Nama pengguna Instagram, tanpa tanda at',
    nullable: true,
    example: 'keripik.buyatmi',
  })
  @IsString()
  @IsOptional()
  instagram?: string;

  @ApiPropertyOptional({
    description: 'Nama halaman Facebook',
    nullable: true,
    example: 'keripik.buyatmi',
  })
  @IsString()
  @IsOptional()
  facebook?: string;

  @ApiPropertyOptional({
    nullable: true,
    example: 'https://buyatmi.example.com',
  })
  @IsString()
  @IsOptional()
  website?: string;

  @ApiPropertyOptional({
    description: 'Lintang dalam derajat desimal',
    nullable: true,
    example: -7.79558,
  })
  @IsNumber()
  @IsOptional()
  latitude?: number;

  @ApiPropertyOptional({
    description: 'Bujur dalam derajat desimal',
    nullable: true,
    example: 110.16349,
  })
  @IsNumber()
  @IsOptional()
  longitude?: number;

  @ApiPropertyOptional({
    description: 'false menyembunyikan UMKM dari halaman publik. Bawaan: true.',
    default: true,
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
