import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsLatitude,
  IsLongitude,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateHouseDto {
  @ApiProperty({
    description:
      'Judul yang tampil di kartu peta. Slug dibuat backend dari nilai ini.',
    example: 'Rumah Agung & Melia',
  })
  @IsString()
  @IsNotEmpty()
  label!: string;

  @ApiProperty({
    description:
      'Nomor RT sebagai teks, bukan angka — ada RT "6A" di beberapa padukuhan.',
    example: '06',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  rt!: string;

  @ApiProperty({ description: 'Nomor RW sebagai teks', example: '03' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  rw!: string;

  @ApiProperty({
    description: 'Lintang dalam derajat desimal',
    example: -7.690025,
  })
  @IsLatitude({ message: 'latitude harus antara -90 dan 90' })
  @IsNotEmpty()
  latitude!: number;

  @ApiProperty({
    description: 'Bujur dalam derajat desimal',
    example: 110.228583,
  })
  @IsLongitude({ message: 'longitude harus antara -180 dan 180' })
  @IsNotEmpty()
  longitude!: number;

  @ApiPropertyOptional({
    description: 'Alamat rumah',
    nullable: true,
    example: 'Kembangsari RT 06 / RW 03',
  })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional({
    description:
      'URL publik foto rumah, diambil dari respons POST /upload?folder=rumah',
    nullable: true,
  })
  @IsString()
  @IsOptional()
  photo?: string;

  @ApiPropertyOptional({
    description: 'Catatan pendata',
    nullable: true,
    example: 'Rumah paling ujung, sebelah pohon sawo.',
  })
  @IsString()
  @IsOptional()
  note?: string;

  @ApiPropertyOptional({
    description:
      'Kapan datanya terakhir dicek pendata, format ISO 8601. Berbeda dari updatedAt, yang ikut berubah setiap kali salah ketik dibetulkan.',
    nullable: true,
    example: '2026-08-03T00:00:00.000Z',
  })
  @IsDateString()
  @IsOptional()
  dataVerifiedAt?: string;

  @ApiPropertyOptional({
    description: 'false menyembunyikan rumah dari peta publik. Bawaan: true.',
    default: true,
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
