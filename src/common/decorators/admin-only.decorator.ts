import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiForbiddenResponse } from '@nestjs/swagger';
import { Role } from '@prisma/client';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { ApiErrorEntity } from '../dto/api-error.dto';
import { Roles } from './roles.decorator';

/**
 * Gabungan dekorator untuk aksi yang hanya boleh dilakukan ADMIN:
 * penghapusan record dan pengubahan pengaturan situs. EDITOR tetap bisa
 * membuat dan mengubah konten, tapi tidak bisa menghilangkannya.
 *
 * Urutan guard penting: JwtAuthGuard dulu supaya req.user terisi, baru
 * RolesGuard membaca perannya.
 */
export function AdminOnly() {
  return applyDecorators(
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles(Role.ADMIN),
    ApiBearerAuth(),
    ApiForbiddenResponse({
      description: 'Token sah tapi perannya EDITOR, bukan ADMIN.',
      type: ApiErrorEntity,
    }),
  );
}
