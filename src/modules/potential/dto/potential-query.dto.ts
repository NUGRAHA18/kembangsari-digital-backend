import { ApiPropertyOptional } from '@nestjs/swagger';
import { PotentialCategory } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';
import { BooleanQuery } from '../../../common/decorators/boolean-query.decorator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class PotentialQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Saring berdasarkan kategori potensi',
    enum: PotentialCategory,
    example: PotentialCategory.PERTANIAN,
  })
  @IsOptional()
  @IsEnum(PotentialCategory, { message: 'kategori tidak dikenal' })
  category?: PotentialCategory;
}

export class AdminPotentialQueryDto extends PotentialQueryDto {
  @BooleanQuery(
    'Saring berdasarkan status tampil: true hanya yang aktif, false hanya yang disembunyikan. Tidak dikirim berarti semua.',
  )
  isActive?: boolean;
}
