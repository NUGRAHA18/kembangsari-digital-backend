import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { PrismaService } from '../../prisma/prisma.service';
import { UploadService } from '../upload/upload.service';
import { UmkmService } from './umkm.service';

/**
 * Invarian yang diuji di berkas ini: sebuah UMKM yang punya gambar harus
 * selalu punya tepat satu gambar utama. Aturan itu dijaga oleh clearPrimary
 * dan ensurePrimary di dalam transaksi, dan pernah lolos pembacaan kode
 * tetapi gagal saat benar-benar dijalankan — karena itu diuji lewat
 * penyimpanan tiruan yang benar-benar menyimpan keadaan, bukan lewat mock
 * yang hanya merekam panggilan.
 */

interface FakeImage {
  id: string;
  umkmId: string;
  url: string;
  caption: string | null;
  isPrimary: boolean;
  createdAt: Date;
}

type WhereValue = string | boolean | { not?: string | boolean };
type Where = Record<string, WhereValue | undefined>;

function matches(row: FakeImage, where: Where = {}): boolean {
  return Object.entries(where).every(([field, condition]) => {
    if (condition === undefined) return true;
    const value = (row as unknown as Record<string, unknown>)[field];
    if (condition !== null && typeof condition === 'object') {
      if ('not' in condition) return value !== condition.not;
      return true;
    }
    return value === condition;
  });
}

/**
 * Tiruan delegate Prisma untuk tabel UMKMImage. Hanya mendukung bentuk
 * kueri yang benar-benar dipakai UmkmService — cukup untuk menegakkan
 * invarian, tanpa berpura-pura menjadi Prisma yang utuh.
 */
class FakeImageTable {
  rows: FakeImage[] = [];
  private seq = 0;

  seed(rows: Array<Partial<FakeImage> & { id: string; umkmId: string }>) {
    for (const row of rows) {
      this.rows.push({
        url: `https://cdn.test/${row.id}.webp`,
        caption: null,
        isPrimary: false,
        // Selisih waktu dibuat eksplisit dan menaik supaya urutan
        // createdAt desc bersifat pasti, bukan bergantung kecepatan mesin.
        createdAt: new Date(1_700_000_000_000 + this.seq++ * 1000),
        ...row,
      });
    }
  }

  private sortedDesc(rows: FakeImage[]) {
    return [...rows].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
  }

  /**
   * Prisma mengembalikan objek baru hasil deserialisasi, bukan penunjuk ke
   * baris yang tersimpan. Tiruan ini harus meniru itu: kalau tidak, kode
   * yang membandingkan keadaan sebelum dan sesudah pembaruan (misalnya
   * "apakah url berganti?") akan membandingkan objek dengan dirinya sendiri
   * dan selalu menyimpulkan tidak ada perubahan.
   */
  private detach<T extends FakeImage | null | undefined>(row: T): T {
    return row ? { ...row } : row;
  }

  count({ where }: { where?: Where } = {}) {
    return Promise.resolve(this.rows.filter((r) => matches(r, where)).length);
  }

  findFirst({ where }: { where?: Where } = {}) {
    const hit = this.sortedDesc(this.rows.filter((r) => matches(r, where)))[0];
    return Promise.resolve(this.detach(hit) ?? null);
  }

  findMany({ where }: { where?: Where } = {}) {
    return Promise.resolve(
      this.sortedDesc(this.rows.filter((r) => matches(r, where))).map((r) =>
        this.detach(r),
      ),
    );
  }

  findUnique({ where }: { where: { id: string } }) {
    return Promise.resolve(
      this.detach(this.rows.find((r) => r.id === where.id)) ?? null,
    );
  }

  findUniqueOrThrow({ where }: { where: { id: string } }) {
    const hit = this.rows.find((r) => r.id === where.id);
    if (!hit) throw new Error(`Baris ${where.id} tidak ada`);
    return Promise.resolve(this.detach(hit));
  }

  create({ data }: { data: Partial<FakeImage> & { umkmId: string } }) {
    const row: FakeImage = {
      id: data.id ?? `img-${this.seq}`,
      umkmId: data.umkmId,
      url: data.url ?? `https://cdn.test/new-${this.seq}.webp`,
      caption: data.caption ?? null,
      isPrimary: data.isPrimary ?? false,
      createdAt: new Date(1_700_000_000_000 + this.seq++ * 1000),
    };
    this.rows.push(row);
    return Promise.resolve(this.detach(row));
  }

  update({ where, data }: { where: { id: string }; data: Partial<FakeImage> }) {
    const row = this.rows.find((r) => r.id === where.id);
    if (!row) throw new Error(`Baris ${where.id} tidak ada`);
    Object.assign(row, data);
    return Promise.resolve(this.detach(row));
  }

  updateMany({ where, data }: { where?: Where; data: Partial<FakeImage> }) {
    const hits = this.rows.filter((r) => matches(r, where));
    hits.forEach((r) => Object.assign(r, data));
    return Promise.resolve({ count: hits.length });
  }

  delete({ where }: { where: { id: string } }) {
    const index = this.rows.findIndex((r) => r.id === where.id);
    if (index === -1) throw new Error(`Baris ${where.id} tidak ada`);
    return Promise.resolve(this.rows.splice(index, 1)[0]);
  }
}

describe('UmkmService — invarian gambar utama', () => {
  let service: UmkmService;
  let images: FakeImageTable;
  let removeMany: jest.Mock;

  const UMKM_ID = 'umkm-1';

  /** Semua gambar milik satu UMKM, terbaru dulu. */
  const imagesOf = (umkmId = UMKM_ID) =>
    images.rows
      .filter((r) => r.umkmId === umkmId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const primaryIds = (umkmId = UMKM_ID) =>
    imagesOf(umkmId)
      .filter((r) => r.isPrimary)
      .map((r) => r.id);

  beforeEach(async () => {
    images = new FakeImageTable();
    removeMany = jest.fn().mockResolvedValue(undefined);

    const prismaMock = {
      uMKMImage: images,
      // Transaksi tiruan yang benar-benar membatalkan perubahan saat callback
      // melempar galat. Tanpa ini, uji penolakan tidak bisa membedakan
      // "ditolak lalu dibatalkan" dari "ditolak tapi sudah terlanjur menulis".
      $transaction: async (cb: (tx: unknown) => Promise<unknown>) => {
        const snapshot = images.rows.map((r) => ({ ...r }));
        try {
          return await cb(prismaMock);
        } catch (error) {
          images.rows = snapshot;
          throw error;
        }
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UmkmService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: UploadService, useValue: { removeMany } },
      ],
    }).compile();

    service = module.get<UmkmService>(UmkmService);
  });

  describe('createImage', () => {
    it('menjadikan gambar pertama sebagai utama walau tidak diminta', async () => {
      const created = await service.createImage({
        umkmId: UMKM_ID,
        url: 'https://cdn.test/pertama.webp',
      });

      expect(created.isPrimary).toBe(true);
      expect(primaryIds()).toEqual([created.id]);
    });

    it('tidak mengangkat gambar kedua menjadi utama bila tidak diminta', async () => {
      images.seed([{ id: 'lama', umkmId: UMKM_ID, isPrimary: true }]);

      const created = await service.createImage({
        umkmId: UMKM_ID,
        url: 'https://cdn.test/kedua.webp',
      });

      expect(created.isPrimary).toBe(false);
      expect(primaryIds()).toEqual(['lama']);
    });

    it('memindahkan penanda utama saat gambar baru diminta jadi utama', async () => {
      images.seed([{ id: 'lama', umkmId: UMKM_ID, isPrimary: true }]);

      const created = await service.createImage({
        umkmId: UMKM_ID,
        url: 'https://cdn.test/baru.webp',
        isPrimary: true,
      });

      expect(primaryIds()).toEqual([created.id]);
    });

    it('tidak menyentuh gambar utama milik UMKM lain', async () => {
      images.seed([
        { id: 'milik-lain', umkmId: 'umkm-2', isPrimary: true },
        { id: 'lama', umkmId: UMKM_ID, isPrimary: true },
      ]);

      await service.createImage({
        umkmId: UMKM_ID,
        url: 'https://cdn.test/baru.webp',
        isPrimary: true,
      });

      expect(primaryIds('umkm-2')).toEqual(['milik-lain']);
    });
  });

  describe('updateImage', () => {
    it('menyisakan tepat satu utama saat gambar lain ditandai', async () => {
      images.seed([
        { id: 'a', umkmId: UMKM_ID, isPrimary: true },
        { id: 'b', umkmId: UMKM_ID },
        { id: 'c', umkmId: UMKM_ID },
      ]);

      await service.updateImage('b', { isPrimary: true });

      expect(primaryIds()).toEqual(['b']);
    });

    it('menolak melepas penanda dari satu-satunya gambar', async () => {
      images.seed([{ id: 'tunggal', umkmId: UMKM_ID, isPrimary: true }]);

      await expect(
        service.updateImage('tunggal', { isPrimary: false }),
      ).rejects.toBeInstanceOf(BadRequestException);

      // Penolakan tidak boleh menyisakan jejak: gambarnya tetap utama.
      expect(primaryIds()).toEqual(['tunggal']);
    });

    it('memindahkan penanda ke gambar lain, bukan mengembalikannya ke diri sendiri', async () => {
      images.seed([
        { id: 'lawas', umkmId: UMKM_ID },
        { id: 'terbaru', umkmId: UMKM_ID, isPrimary: true },
      ]);

      await service.updateImage('terbaru', { isPrimary: false });

      expect(primaryIds()).toEqual(['lawas']);
    });

    it('menghapus berkas lama dari storage saat url diganti', async () => {
      images.seed([
        {
          id: 'a',
          umkmId: UMKM_ID,
          isPrimary: true,
          url: 'https://cdn.test/lama.webp',
        },
      ]);

      await service.updateImage('a', { url: 'https://cdn.test/baru.webp' });

      expect(removeMany).toHaveBeenCalledWith(['https://cdn.test/lama.webp']);
    });

    it('tidak menghapus apa pun saat url tidak berubah', async () => {
      images.seed([{ id: 'a', umkmId: UMKM_ID, isPrimary: true }]);

      await service.updateImage('a', { caption: 'Etalase depan' });

      expect(removeMany).not.toHaveBeenCalled();
    });
  });

  describe('removeImage', () => {
    it('mengangkat gambar berikutnya saat yang utama dihapus', async () => {
      images.seed([
        { id: 'lawas', umkmId: UMKM_ID },
        { id: 'terbaru', umkmId: UMKM_ID, isPrimary: true },
      ]);

      await service.removeImage('terbaru');

      expect(primaryIds()).toEqual(['lawas']);
      expect(removeMany).toHaveBeenCalledWith([
        'https://cdn.test/terbaru.webp',
      ]);
    });

    it('membiarkan gambar utama saat yang dihapus bukan yang utama', async () => {
      images.seed([
        { id: 'a', umkmId: UMKM_ID, isPrimary: true },
        { id: 'b', umkmId: UMKM_ID },
      ]);

      await service.removeImage('b');

      expect(primaryIds()).toEqual(['a']);
    });

    it('menghapus gambar terakhir tanpa menyisakan gambar utama', async () => {
      images.seed([{ id: 'tunggal', umkmId: UMKM_ID, isPrimary: true }]);

      await service.removeImage('tunggal');

      expect(imagesOf()).toHaveLength(0);
      expect(primaryIds()).toEqual([]);
    });
  });
});
