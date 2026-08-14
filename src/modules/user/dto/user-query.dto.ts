import { ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class UserQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: Role,
    description: 'Saring berdasarkan peran. Tanpa ini, keduanya ikut.',
  })
  @IsOptional()
  @IsEnum(Role, { message: 'role harus ADMIN atau EDITOR' })
  role?: Role;
}
