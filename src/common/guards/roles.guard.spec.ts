import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';

import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let reflector: Reflector;
  let guard: RolesGuard;

  const contextWith = (user?: { role?: Role }) =>
    ({
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
      getHandler: () => undefined,
      getClass: () => undefined,
    }) as unknown as ExecutionContext;

  const requireRoles = (roles: Role[] | undefined) => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(roles);
  };

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  it('meloloskan rute tanpa @Roles, apa pun perannya', () => {
    requireRoles(undefined);
    expect(guard.canActivate(contextWith({ role: Role.EDITOR }))).toBe(true);
  });

  it('meloloskan rute dengan @Roles kosong', () => {
    requireRoles([]);
    expect(guard.canActivate(contextWith({ role: Role.EDITOR }))).toBe(true);
  });

  it('meloloskan peran yang cocok', () => {
    requireRoles([Role.ADMIN]);
    expect(guard.canActivate(contextWith({ role: Role.ADMIN }))).toBe(true);
  });

  it('menolak EDITOR pada rute khusus ADMIN', () => {
    requireRoles([Role.ADMIN]);
    expect(() => guard.canActivate(contextWith({ role: Role.EDITOR }))).toThrow(
      ForbiddenException,
    );
  });

  it('menyebut peran yang dibutuhkan dan peran pemanggil di pesan galat', () => {
    requireRoles([Role.ADMIN]);
    expect(() => guard.canActivate(contextWith({ role: Role.EDITOR }))).toThrow(
      /ADMIN.*EDITOR/s,
    );
  });

  // Kalau @Roles dipasang tapi JwtAuthGuard lupa dipasang, req.user kosong.
  // Yang benar adalah menolak, bukan meloloskan karena "tidak ada peran yang
  // bertentangan".
  it('menolak saat req.user belum terisi', () => {
    requireRoles([Role.ADMIN]);
    expect(() => guard.canActivate(contextWith(undefined))).toThrow(
      ForbiddenException,
    );
  });
});
