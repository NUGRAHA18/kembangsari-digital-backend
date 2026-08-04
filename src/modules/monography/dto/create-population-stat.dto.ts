import { IsBoolean, IsInt, IsNotEmpty, IsOptional, Min } from 'class-validator';
import { IsEmploymentData } from './employment-data.validator';
import type { EmploymentData } from './employment-data.validator';

export class CreatePopulationStatDto {
  @IsInt()
  @IsNotEmpty()
  year!: number;

  @IsInt()
  @Min(0)
  totalPopulation!: number;

  @IsInt()
  @Min(0)
  maleCount!: number;

  @IsInt()
  @Min(0)
  femaleCount!: number;

  // Pendidikan
  @IsInt()
  @IsOptional()
  @Min(0)
  educationSD?: number;

  @IsInt()
  @IsOptional()
  @Min(0)
  educationSLTP?: number;

  @IsInt()
  @IsOptional()
  @Min(0)
  educationSLTA?: number;

  @IsInt()
  @IsOptional()
  @Min(0)
  educationD1_D3?: number;

  @IsInt()
  @IsOptional()
  @Min(0)
  educationS1?: number;

  @IsInt()
  @IsOptional()
  @Min(0)
  educationS2?: number;

  @IsInt()
  @IsOptional()
  @Min(0)
  educationS3?: number;

  @IsInt()
  @IsOptional()
  @Min(0)
  educationNoSchool?: number;

  // Pekerjaan. Kunci mengikuti enum EmploymentStatus, seluruhnya opsional,
  // mis. { "PETANI": 180, "BURUH": 95, "PNS": 22 }
  @IsOptional()
  @IsEmploymentData()
  employmentData?: EmploymentData;

  // Agama
  @IsInt()
  @IsOptional()
  @Min(0)
  religionIslam?: number;

  @IsInt()
  @IsOptional()
  @Min(0)
  religionProtestant?: number;

  @IsInt()
  @IsOptional()
  @Min(0)
  religionCatholic?: number;

  @IsInt()
  @IsOptional()
  @Min(0)
  religionHindu?: number;

  @IsInt()
  @IsOptional()
  @Min(0)
  religionBuddha?: number;

  @IsInt()
  @IsOptional()
  @Min(0)
  religionKonghucu?: number;

  @IsInt()
  @IsOptional()
  @Min(0)
  religionOther?: number;

  // Keluarga
  @IsInt()
  @IsOptional()
  @Min(0)
  familyHeadCount?: number;

  @IsInt()
  @IsOptional()
  @Min(0)
  familyCount?: number;

  // Wilayah
  @IsInt()
  @IsOptional()
  @Min(0)
  rtCount?: number;

  @IsInt()
  @IsOptional()
  @Min(0)
  rwCount?: number;

  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;
}
