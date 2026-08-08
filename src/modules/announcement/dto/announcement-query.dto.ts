import { BooleanQuery } from '../../../common/decorators/boolean-query.decorator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class AdminAnnouncementQueryDto extends PaginationQueryDto {
  @BooleanQuery(
    'Saring berdasarkan status tampil: true hanya yang aktif, false hanya yang disembunyikan. Tidak dikirim berarti semua.',
  )
  isActive?: boolean;
}
