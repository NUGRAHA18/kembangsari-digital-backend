import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { BooleanQuery } from '../../../common/decorators/boolean-query.decorator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class NewsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Saring berdasarkan id kategori berita',
    example: 'clx8f2k9a0001qw3h9z4c1m2n',
  })
  @IsOptional()
  @IsString()
  categoryId?: string;
}

/**
 * Saringan tambahan yang hanya masuk akal di daftar bertoken. `published`
 * sengaja tidak diwariskan ke `NewsQueryDto`: di `/news/published` ia tidak
 * punya arti, dan lebih baik ditolak 400 daripada diterima lalu diabaikan.
 */
export class AdminNewsQueryDto extends NewsQueryDto {
  @BooleanQuery(
    'Saring berdasarkan status terbit: true hanya yang sudah terbit, false hanya draf. Tidak dikirim berarti semua.',
  )
  published?: boolean;
}
