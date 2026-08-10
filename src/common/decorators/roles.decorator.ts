import { SetMetadata } from '@nestjs/common';
import { Role } from '@prisma/client';

export const ROLES_KEY = 'roles';

/**
 * Menandai sebuah handler hanya boleh diakses peran tertentu.
 * Harus dipasang bersama RolesGuard, dan RolesGuard harus berada
 * SESUDAH JwtAuthGuard di daftar @UseGuards agar req.user sudah terisi.
 */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
