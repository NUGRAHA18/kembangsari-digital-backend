import { ApiPropertyOptional } from '@nestjs/swagger';
import { PotentialCategory } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class PotentialQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Saring berdasarkan kategori potensi',
    enum: PotentialCategory,
  })
  @IsOptional()
  @IsEnum(PotentialCategory, { message: 'kategori tidak dikenal' })
  category?: PotentialCategory;
}
