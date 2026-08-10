import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { BooleanQuery } from '../../../common/decorators/boolean-query.decorator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class MarkerQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description:
      'Saring berdasarkan id kategori peta. Menggantikan GET /maps/marker/category/:categoryId untuk kebutuhan dashboard.',
    example: 'clx8f2k9a0007qw3h6b5n4m3l',
  })
  @IsOptional()
  @IsString()
  categoryId?: string;
}

export class AdminMarkerQueryDto extends MarkerQueryDto {
  @BooleanQuery(
    'Saring berdasarkan status tampil: true hanya yang aktif, false hanya yang disembunyikan. Tidak dikirim berarti semua.',
  )
  isActive?: boolean;
}
