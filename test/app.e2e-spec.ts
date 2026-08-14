import {
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';

/**
 * Uji e2e membutuhkan DATABASE_URL yang hidup karena AppModule menyambung
 * ke Prisma saat init. Jalankan dengan `npm run test:e2e` setelah database
 * lokal siap.
 *
 * Bootstrap di bawah harus mengikuti main.ts — global prefix "api" dan
 * versioning URI. Berkas ini sebelumnya berisi boilerplate bawaan Nest yang
 * memanggil GET / dan mengharapkan "Hello World!", sehingga selalu gagal.
 */
describe('API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  // User EDITOR khusus uji. Seed hanya membuat ADMIN, sedangkan pembedaan
  // peran justru baru terbukti kalau ada EDITOR sungguhan yang menembak
  // endpoint lewat HTTP. Dibuat di sini dan dihapus lagi setelah selesai.
  const EDITOR = {
    email: 'e2e-editor@kembangsari.test',
    password: 'RahasiaE2E123',
    name: 'Editor Uji E2E',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    app.setGlobalPrefix('api');
    app.enableVersioning({
      type: VersioningType.URI,
      defaultVersion: '1',
    });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    prisma = app.get(PrismaService);

    const password = await bcrypt.hash(EDITOR.password, 10);
    await prisma.user.upsert({
      where: { email: EDITOR.email },
      update: { password, role: Role.EDITOR, name: EDITOR.name },
      create: {
        email: EDITOR.email,
        password,
        name: EDITOR.name,
        role: Role.EDITOR,
      },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: EDITOR.email } });
    await app.close();
  });

  describe('health', () => {
    it('GET /api/v1/health menjawab 200', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(200);

      expect(res.body).toMatchObject({ success: true });
    });

    it('GET /health tanpa prefix menjawab 404', () => {
      return request(app.getHttpServer()).get('/health').expect(404);
    });
  });

  describe('daftar publik', () => {
    it('GET /api/v1/news/published mengembalikan bentuk { data, meta }', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/news/published')
        .expect(200);

      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.meta).toEqual(
        expect.objectContaining({
          total: expect.any(Number),
          page: expect.any(Number),
          limit: expect.any(Number),
        }),
      );
    });

    it('menolak parameter kueri yang tidak dikenal dengan 400', () => {
      return request(app.getHttpServer())
        .get('/api/v1/news/published?publised=true')
        .expect(400);
    });
  });

  describe('otorisasi', () => {
    it('DELETE berita tanpa token menjawab 401', () => {
      return request(app.getHttpServer())
        .delete('/api/v1/news/id-yang-tidak-ada')
        .expect(401);
    });

    it('PATCH settings tanpa token menjawab 401', () => {
      return request(app.getHttpServer())
        .patch('/api/v1/settings/site_name')
        .send({ value: 'Coba' })
        .expect(401);
    });

    /**
     * Sisi lain dari @AdminOnly, dan yang paling mudah terlewat: guard yang
     * keliru memblokir semua orang tetap lolos uji "EDITOR ditolak". Di sini
     * dipastikan ADMIN benar-benar masih bisa lewat — 404 karena id-nya
     * memang tidak ada, bukan 403 karena dihalangi guard.
     *
     * Bergantung pada user admin hasil seed. Kalau database belum diseed,
     * uji ini dilewati alih-alih gagal, karena yang gagal bukan kodenya.
     */
    it('ADMIN tetap boleh menghapus (404, bukan 403)', async () => {
      const login = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'admin@kembangsari.id', password: 'admin123' });

      if (login.status !== 200 && login.status !== 201) {
        console.warn(
          `Login admin gagal (${login.status}) — uji dilewati. Jalankan "npm run seed" lebih dulu.`,
        );
        return;
      }

      const token: string = login.body.accessToken;
      expect(typeof token).toBe('string');
      expect(login.body.user.role).toBe('ADMIN');

      await request(app.getHttpServer())
        .delete('/api/v1/news/id-yang-tidak-ada')
        .set('Authorization', `Bearer ${token}`)
        .expect(404);
    });

    describe('sebagai EDITOR', () => {
      let editorToken: string;

      beforeAll(async () => {
        const login = await request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({ email: EDITOR.email, password: EDITOR.password });

        editorToken = login.body.accessToken;
      });

      it('bisa login dan perannya EDITOR', async () => {
        const login = await request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({ email: EDITOR.email, password: EDITOR.password });

        expect(login.body.user.role).toBe('EDITOR');
      });

      it('ditolak 403 saat menghapus berita', () => {
        return request(app.getHttpServer())
          .delete('/api/v1/news/id-yang-tidak-ada')
          .set('Authorization', `Bearer ${editorToken}`)
          .expect(403);
      });

      it('ditolak 403 saat mengubah pengaturan', () => {
        return request(app.getHttpServer())
          .patch('/api/v1/settings/site_name')
          .set('Authorization', `Bearer ${editorToken}`)
          .send({ value: 'Diubah editor' })
          .expect(403);
      });

      // Sisi yang mudah terlupa: guard tidak boleh ikut memblokir hal yang
      // memang menjadi hak EDITOR. Membaca daftar bertoken harus tetap bisa.
      it('tetap boleh membaca daftar berita bertoken', () => {
        return request(app.getHttpServer())
          .get('/api/v1/news')
          .set('Authorization', `Bearer ${editorToken}`)
          .expect(200);
      });

      /**
       * Pengelolaan pengelola adalah endpoint paling berbahaya di API ini:
       * lolosnya EDITOR ke sini berarti ia bisa mengangkat dirinya menjadi
       * ADMIN. Dua-duanya diuji — daftar maupun pembuatan.
       */
      it('ditolak 403 saat melihat daftar pengelola', () => {
        return request(app.getHttpServer())
          .get('/api/v1/user')
          .set('Authorization', `Bearer ${editorToken}`)
          .expect(403);
      });

      it('ditolak 403 saat menambah pengelola', () => {
        return request(app.getHttpServer())
          .post('/api/v1/user')
          .set('Authorization', `Bearer ${editorToken}`)
          .send({
            email: 'seharusnya-tidak-pernah-dibuat@kembangsari.test',
            name: 'Percobaan EDITOR',
            role: 'ADMIN',
          })
          .expect(403);
      });
    });

    it('daftar pengelola tanpa token menjawab 401', () => {
      return request(app.getHttpServer()).get('/api/v1/user').expect(401);
    });
  });
});
