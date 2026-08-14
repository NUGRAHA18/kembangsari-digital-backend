import { BadRequestException, ConflictException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '../../prisma/prisma.service';
import { Actor, UserService } from './user.service';

/**
 * Yang diuji di sini bukan CRUD-nya, melainkan pagar-pagarnya: seluruh
 * aturan yang mencegah dashboard mengunci pengelolanya sendiri di luar.
 * Prisma dipalsukan supaya berkas ini ikut jalan pada `npm test` tanpa
 * database.
 */
describe('UserService', () => {
  const ADMIN: Actor = {
    id: 'admin-1',
    email: 'admin@kembangsari.id',
    role: Role.ADMIN,
  };

  const user = (over: Partial<Record<string, unknown>> = {}) => ({
    id: 'user-2',
    name: 'Sri Lestari',
    email: 'sri@kembangsari.id',
    role: Role.EDITOR,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...over,
  });

  let service: UserService;
  let prisma: {
    user: Record<string, jest.Mock>;
    news: Record<string, jest.Mock>;
    $transaction: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      news: { count: jest.fn().mockResolvedValue(0) },
      $transaction: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [UserService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = moduleRef.get(UserService);
  });

  describe('create', () => {
    it('menyimpan email dalam huruf kecil', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockImplementation(
        (args: { data: { email: string } }) => user({ email: args.data.email }),
      );

      await service.create({
        email: '  Sri.Lestari@Kembangsari.ID ',
        name: 'Sri Lestari',
        role: Role.EDITOR,
      });

      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: 'sri.lestari@kembangsari.id',
          }),
        }),
      );
    });

    it('menyimpan kata sandi sebagai hash, bukan apa adanya', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue(user());

      await service.create({
        email: 'sri@kembangsari.id',
        name: 'Sri Lestari',
        role: Role.EDITOR,
        password: 'RahasiaEditor123',
      });

      const { data } = prisma.user.create.mock.calls[0][0] as {
        data: { password: string };
      };

      expect(data.password).not.toBe('RahasiaEditor123');
      expect(await bcrypt.compare('RahasiaEditor123', data.password)).toBe(
        true,
      );
    });

    it('tanpa kata sandi, yang tersimpan tidak bisa ditebak siapa pun', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue(user());

      await service.create({
        email: 'sri@kembangsari.id',
        name: 'Sri Lestari',
        role: Role.EDITOR,
      });

      const { data } = prisma.user.create.mock.calls[0][0] as {
        data: { password: string };
      };

      expect(data.password).toMatch(/^\$2[aby]\$/);
      expect(await bcrypt.compare('', data.password)).toBe(false);
    });

    it('menolak email yang sudah dipakai', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'user-9' });

      await expect(
        service.create({
          email: 'sri@kembangsari.id',
          name: 'Sri Lestari',
          role: Role.EDITOR,
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('update', () => {
    it('menolak ADMIN mengubah perannya sendiri', async () => {
      prisma.user.findUnique.mockResolvedValue(
        user({ id: ADMIN.id, role: Role.ADMIN }),
      );

      await expect(
        service.update(ADMIN.id, { role: Role.EDITOR }, ADMIN),
      ).rejects.toThrow(/Peran sendiri tidak bisa diubah/);
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('menolak menurunkan peran ADMIN terakhir', async () => {
      prisma.user.findUnique.mockResolvedValue(
        user({ id: 'admin-2', role: Role.ADMIN }),
      );
      prisma.user.count.mockResolvedValue(1);

      await expect(
        service.update('admin-2', { role: Role.EDITOR }, ADMIN),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('mengizinkan penurunan peran bila masih ada ADMIN lain', async () => {
      prisma.user.findUnique.mockResolvedValue(
        user({ id: 'admin-2', role: Role.ADMIN }),
      );
      prisma.user.count.mockResolvedValue(2);
      prisma.user.update.mockResolvedValue(user({ id: 'admin-2' }));

      await service.update('admin-2', { role: Role.EDITOR }, ADMIN);

      expect(prisma.user.update).toHaveBeenCalled();
    });

    it('tidak menyentuh kolom yang tidak dikirim', async () => {
      prisma.user.findUnique.mockResolvedValue(user());
      prisma.user.update.mockResolvedValue(user());

      await service.update('user-2', { name: 'Nama Baru' }, ADMIN);

      const { data } = prisma.user.update.mock.calls[0][0] as {
        data: Record<string, unknown>;
      };

      expect(data).toEqual({ name: 'Nama Baru' });
    });
  });

  describe('remove', () => {
    it('menolak menghapus akun sendiri', async () => {
      prisma.user.findUnique.mockResolvedValue(
        user({ id: ADMIN.id, role: Role.ADMIN }),
      );

      await expect(service.remove(ADMIN.id, ADMIN)).rejects.toThrow(
        /Akun sendiri tidak bisa dihapus/,
      );
      expect(prisma.user.delete).not.toHaveBeenCalled();
    });

    it('menolak menghapus ADMIN terakhir', async () => {
      prisma.user.findUnique.mockResolvedValue(
        user({ id: 'admin-2', role: Role.ADMIN }),
      );
      prisma.user.count.mockResolvedValue(1);

      await expect(service.remove('admin-2', ADMIN)).rejects.toThrow(
        /ADMIN terakhir tidak bisa dihapus/,
      );
    });

    it('menolak menghapus penulis berita, dan menyebut jumlahnya', async () => {
      prisma.user.findUnique.mockResolvedValue(user());
      prisma.news.count.mockResolvedValue(7);

      await expect(service.remove('user-2', ADMIN)).rejects.toThrow(/7 berita/);
      expect(prisma.user.delete).not.toHaveBeenCalled();
    });

    it('menghapus pengelola biasa tanpa berita', async () => {
      prisma.user.findUnique.mockResolvedValue(user());
      prisma.news.count.mockResolvedValue(0);
      prisma.user.delete.mockResolvedValue(user());

      await service.remove('user-2', ADMIN);

      expect(prisma.user.delete).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'user-2' } }),
      );
    });
  });

  describe('findAll', () => {
    it('tidak pernah meminta kolom password ke database', async () => {
      prisma.$transaction.mockResolvedValue([[user()], 1]);

      await service.findAll({ page: 1, limit: 10 });

      const [findManyArgs] = prisma.user.findMany.mock.calls[0] as [
        { select: Record<string, boolean> },
      ];

      expect(findManyArgs.select).not.toHaveProperty('password');
      expect(findManyArgs.select).toMatchObject({ id: true, email: true });
    });
  });
});
