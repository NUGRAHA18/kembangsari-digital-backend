import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EmploymentStatus } from '@prisma/client';

export class PopulationStatEntity {
  @ApiProperty({ example: 'clx8f2k9a0006qw3h2z3x4c5v' })
  id: string;

  @ApiProperty({
    description: 'Tahun pendataan. Unik — satu tahun hanya boleh satu baris.',
    example: 2025,
  })
  year: number;

  @ApiProperty({ example: 1284 })
  totalPopulation: number;

  @ApiProperty({ example: 648 })
  maleCount: number;

  @ApiProperty({ example: 636 })
  femaleCount: number;

  @ApiPropertyOptional({ nullable: true, example: 210 })
  educationSD: number | null;

  @ApiPropertyOptional({ nullable: true, example: 188 })
  educationSLTP: number | null;

  @ApiPropertyOptional({ nullable: true, example: 342 })
  educationSLTA: number | null;

  @ApiPropertyOptional({ nullable: true, example: 64 })
  educationD1_D3: number | null;

  @ApiPropertyOptional({ nullable: true, example: 97 })
  educationS1: number | null;

  @ApiPropertyOptional({ nullable: true, example: 12 })
  educationS2: number | null;

  @ApiPropertyOptional({ nullable: true, example: 1 })
  educationS3: number | null;

  @ApiPropertyOptional({ nullable: true, example: 43 })
  educationNoSchool: number | null;

  @ApiPropertyOptional({
    description:
      'Objek dengan kunci dari enum EmploymentStatus. Kunci yang tidak ada berarti tidak didata, bukan bernilai nol. null berarti tidak ada data pekerjaan sama sekali.',
    nullable: true,
    type: 'object',
    additionalProperties: { type: 'integer', minimum: 0 },
    example: { PETANI: 180, BURUH: 95, PEDAGANG: 40 },
  })
  employmentData: Partial<Record<EmploymentStatus, number>> | null;

  @ApiPropertyOptional({ nullable: true, example: 1201 })
  religionIslam: number | null;

  @ApiPropertyOptional({ nullable: true, example: 48 })
  religionProtestant: number | null;

  @ApiPropertyOptional({ nullable: true, example: 31 })
  religionCatholic: number | null;

  @ApiPropertyOptional({ nullable: true, example: 2 })
  religionHindu: number | null;

  @ApiPropertyOptional({ nullable: true, example: 2 })
  religionBuddha: number | null;

  @ApiPropertyOptional({ nullable: true, example: 0 })
  religionKonghucu: number | null;

  @ApiPropertyOptional({ nullable: true, example: 0 })
  religionOther: number | null;

  @ApiPropertyOptional({ nullable: true, example: 372 })
  familyHeadCount: number | null;

  @ApiPropertyOptional({ nullable: true, example: 381 })
  familyCount: number | null;

  @ApiPropertyOptional({ nullable: true, example: 8 })
  rtCount: number | null;

  @ApiPropertyOptional({ nullable: true, example: 2 })
  rwCount: number | null;

  @ApiProperty({
    description: 'false berarti belum terbit dan hanya terlihat oleh admin',
    example: true,
  })
  isPublished: boolean;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}
