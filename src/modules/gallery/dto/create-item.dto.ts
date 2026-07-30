import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { GalleryType } from '@prisma/client';

export class CreateItemDto {
  @IsEnum(GalleryType)
  @IsOptional()
  type?: GalleryType;

  @IsString()
  @IsNotEmpty()
  url!: string;

  @IsString()
  @IsOptional()
  caption?: string;

  @IsBoolean()
  @IsOptional()
  isFeatured?: boolean;

  @IsString()
  @IsNotEmpty()
  albumId!: string;
}
