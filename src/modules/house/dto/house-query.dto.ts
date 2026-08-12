import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { BooleanQuery } from '../../../common/decorators/boolean-query.decorator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class HouseQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Saring berdasarkan RT', example: '06' })
  @IsOptional()
  @IsString()
  rt?: string;

  @ApiPropertyOptional({ description: 'Saring berdasarkan RW', example: '03' })
  @IsOptional()
  @IsString()
  rw?: string;
}

export class AdminHouseQueryDto extends HouseQueryDto {
  @BooleanQuery(
    'Saring berdasarkan status tampil: true hanya yang aktif, false hanya yang disembunyikan. Tidak dikirim berarti semua.',
  )
  isActive?: boolean;
}
