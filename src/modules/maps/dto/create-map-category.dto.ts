import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateMapCategoryDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  slug!: string;

  @IsString()
  @IsOptional()
  icon?: string;
}
