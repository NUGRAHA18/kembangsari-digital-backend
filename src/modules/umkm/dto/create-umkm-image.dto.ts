import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateUmkmImageDto {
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
  umkmId!: string;
}
