import { ApiPropertyOptional } from '@nestjs/swagger';
import { KKNSubProgram } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';
import { BooleanQuery } from '../../../common/decorators/boolean-query.decorator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class KknProgramQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description:
      'Saring berdasarkan sub-program. Menggantikan GET /kkn/program/sub/:subProgram untuk kebutuhan dashboard.',
    enum: KKNSubProgram,
    example: KKNSubProgram.RUMAH_BELAJAR,
  })
  @IsOptional()
  @IsEnum(KKNSubProgram, { message: 'sub-program tidak dikenal' })
  subProgram?: KKNSubProgram;
}

export class AdminKknProgramQueryDto extends KknProgramQueryDto {
  @BooleanQuery(
    'Saring berdasarkan status tampil: true hanya yang aktif, false hanya yang disembunyikan. Tidak dikirim berarti semua.',
  )
  isActive?: boolean;
}
