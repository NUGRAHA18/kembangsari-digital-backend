import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreatePotentialImageDto {
  @IsString()
  @IsNotEmpty()
  url!: string;

  @IsString()
  @IsOptional()
  caption?: string;

  @IsBoolean()
  @IsOptional()
  isPrimary?: boolean;

  @IsString()
  @IsNotEmpty()
  potentialId!: string;
}
