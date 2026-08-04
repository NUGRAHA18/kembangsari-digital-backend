import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class NewsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Saring berdasarkan id kategori berita',
  })
  @IsOptional()
  @IsString()
  categoryId?: string;
}
