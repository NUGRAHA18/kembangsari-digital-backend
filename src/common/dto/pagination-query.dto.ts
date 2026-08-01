import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Halaman yang diminta, dimulai dari 1',
    default: 1,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page harus berupa angka' })
  @Min(1, { message: 'page minimal 1' })
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Jumlah data per halaman (maksimal 100)',
    default: 10,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit harus berupa angka' })
  @Min(1, { message: 'limit minimal 1' })
  @Max(100, { message: 'limit maksimal 100' })
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Kata kunci pencarian (tidak membedakan huruf besar/kecil)',
  })
  @IsOptional()
  @IsString()
  search?: string;
}
