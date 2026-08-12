import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FamilyRelation, Gender } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

/**
 * Batas bawah tahun lahir. Bukan angka keramat — hanya penyaring salah
 * ketik: "191" dan "20255" jauh lebih sering terjadi daripada warga
 * berusia 150 tahun.
 */
export const MIN_BIRTH_YEAR = 1900;

export class CreateResidentDto {
  @ApiProperty({
    description: 'id KK induk, harus sudah ada',
    example: 'clx8f2k9a000iqw3h5f6g7h8i',
  })
  @IsString()
  @IsNotEmpty()
  familyId!: string;

  @ApiProperty({ description: 'Nama penghuni', example: 'Antonius' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({
    description:
      'TAHUN lahir, bukan umur dan bukan tanggal. Umur dihitung frontend saat menggambar, sehingga datanya tidak basi tahun depan.',
    nullable: true,
    minimum: MIN_BIRTH_YEAR,
    example: 1982,
  })
  @Type(() => Number)
  @IsInt({ message: 'birthYear harus berupa tahun, misalnya 1982' })
  @Min(MIN_BIRTH_YEAR)
  @Max(new Date().getFullYear())
  @IsOptional()
  birthYear?: number;

  @ApiPropertyOptional({
    enum: Gender,
    nullable: true,
    example: Gender.LAKI_LAKI,
  })
  @IsEnum(Gender)
  @IsOptional()
  gender?: Gender;

  @ApiProperty({
    description:
      'Hubungan dengan kepala keluarga. Tepat satu penghuni per KK boleh ber-KEPALA_KELUARGA; backend yang menjaganya.',
    enum: FamilyRelation,
    example: FamilyRelation.KEPALA_KELUARGA,
  })
  @IsEnum(FamilyRelation)
  @IsNotEmpty()
  relation!: FamilyRelation;

  @ApiPropertyOptional({
    description:
      'Urutan tampil di dalam KK. Tidak dikirim berarti diletakkan di urutan terakhir.',
    minimum: 0,
    example: 0,
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  order?: number;
}
