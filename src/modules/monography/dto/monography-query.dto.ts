import { BooleanQuery } from '../../../common/decorators/boolean-query.decorator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

/**
 * `search` yang diwarisi dari PaginationQueryDto tetap diterima demi
 * kecocokan dengan pemanggil lama, tetapi tidak berpengaruh: monografi
 * tidak punya kolom teks untuk dicari. Yang berlaku hanya page & limit.
 */
export class AdminMonographyQueryDto extends PaginationQueryDto {
  @BooleanQuery(
    'Saring berdasarkan status terbit: true hanya tahun yang sudah terbit, false hanya yang belum. Tidak dikirim berarti semua.',
  )
  published?: boolean;
}
