import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';

import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Tanpa @Roles, guard ini tidak berpendapat — otorisasi diserahkan
    // sepenuhnya ke JwtAuthGuard.
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<{ user?: { role?: Role } }>();
    const user = request.user;

    // Kalau sampai di sini tanpa user, berarti @Roles dipasang di rute yang
    // lupa memakai JwtAuthGuard. Ditolak, bukan diloloskan diam-diam.
    if (!user?.role) {
      throw new ForbiddenException('Rute ini membutuhkan autentikasi');
    }

    if (!requiredRoles.includes(user.role)) {
      throw new ForbiddenException(
        `Aksi ini hanya untuk peran ${requiredRoles.join(', ')}. Peran Anda: ${user.role}.`,
      );
    }

    return true;
  }
}
