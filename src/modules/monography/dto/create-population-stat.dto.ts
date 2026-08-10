import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, Min } from 'class-validator';
import { EMPLOYMENT_KEYS, IsEmploymentData } from './employment-data.validator';
import type { EmploymentData } from './employment-data.validator';

/**
 * Monografi hampir seluruhnya terdiri dari cacahan orang yang aturannya
 * sama persis: opsional, bilangan bulat, minimal nol. Dijadikan satu
 * dekorator supaya yang terbaca di daftar kolom adalah artinya, bukan
 * empat baris dekorator yang berulang dua puluh kali.
 *
 * Kolom yang tidak dikirim berarti *tidak didata* — berbeda dari nol.
 */
function CountField(description: string, example: number) {
  return applyDecorators(
    ApiPropertyOptional({
      description,
      type: Number,
      nullable: true,
      minimum: 0,
      example,
    }),
    IsOptional(),
    IsInt(),
    Min(0),
  );
}

export class CreatePopulationStatDto {
  @ApiProperty({
    description:
      'Tahun pendataan. Unik — satu tahun hanya boleh punya satu baris, mengirim tahun yang sudah ada dijawab 409.',
    example: 2025,
  })
  @IsInt()
  @IsNotEmpty()
  year!: number;

  @ApiProperty({ description: 'Jumlah seluruh penduduk', example: 1284 })
  @IsInt()
  @Min(0)
  totalPopulation!: number;

  @ApiProperty({ description: 'Jumlah penduduk laki-laki', example: 648 })
  @IsInt()
  @Min(0)
  maleCount!: number;

  @ApiProperty({ description: 'Jumlah penduduk perempuan', example: 636 })
  @IsInt()
  @Min(0)
  femaleCount!: number;

  // ---------- Pendidikan ----------

  @CountField('Tamatan SD', 210)
  educationSD?: number;

  @CountField('Tamatan SLTP', 188)
  educationSLTP?: number;

  @CountField('Tamatan SLTA', 342)
  educationSLTA?: number;

  @CountField('Tamatan D1 sampai D3', 64)
  educationD1_D3?: number;

  @CountField('Tamatan S1', 97)
  educationS1?: number;

  @CountField('Tamatan S2', 12)
  educationS2?: number;

  @CountField('Tamatan S3', 1)
  educationS3?: number;

  @CountField('Tidak bersekolah', 43)
  educationNoSchool?: number;

  // ---------- Pekerjaan ----------

  @ApiPropertyOptional({
    description: `Objek dengan kunci dari enum EmploymentStatus dan nilai bilangan bulat minimal 0. Kunci yang tidak dikirim berarti tidak didata, bukan nol. Kirim null bila tidak ada data pekerjaan sama sekali. Kunci yang tersedia: ${EMPLOYMENT_KEYS.join(', ')}.`,
    type: 'object',
    nullable: true,
    additionalProperties: { type: 'integer', minimum: 0 },
    example: { PETANI: 180, BURUH: 95, PEDAGANG: 40 },
  })
  @IsOptional()
  @IsEmploymentData()
  employmentData?: EmploymentData | null;

  // ---------- Agama ----------

  @CountField('Pemeluk Islam', 1201)
  religionIslam?: number;

  @CountField('Pemeluk Kristen Protestan', 48)
  religionProtestant?: number;

  @CountField('Pemeluk Kristen Katolik', 31)
  religionCatholic?: number;

  @CountField('Pemeluk Hindu', 2)
  religionHindu?: number;

  @CountField('Pemeluk Budha', 2)
  religionBuddha?: number;

  @CountField('Pemeluk Konghucu', 0)
  religionKonghucu?: number;

  @CountField('Pemeluk agama atau kepercayaan lain', 0)
  religionOther?: number;

  // ---------- Keluarga ----------

  @CountField('Jumlah kepala keluarga', 372)
  familyHeadCount?: number;

  @CountField('Jumlah keluarga', 381)
  familyCount?: number;

  // ---------- Wilayah ----------

  @CountField('Jumlah RT', 8)
  rtCount?: number;

  @CountField('Jumlah RW', 2)
  rwCount?: number;

  @ApiPropertyOptional({
    description:
      'false berarti belum terbit dan hanya terlihat oleh pemanggil bertoken. Bawaan: false.',
    default: false,
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;
}
