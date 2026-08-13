import {
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { GoogleOAuthService } from './google-oauth.service';

/**
 * Menjaga satu hal saja: callback Google tidak boleh tumbang karena
 * parameter tambahan.
 *
 * Query string di rute itu disusun Google, bukan frontend kita. Selain
 * code dan state, ia juga mengirim scope, authuser, prompt, dan iss —
 * dan `forbidNonWhitelisted` di main.ts sempat menjawab semuanya dengan
 * 400 "property scope should not exist", sehingga login dengan akun
 * Google mati total di production tanpa satu baris log pun dari
 * AuthService.
 *
 * AuthService dan GoogleOAuthService dipalsukan supaya uji ini tidak
 * menyentuh database maupun jaringan, dan ikut jalan pada `npm test`.
 */
describe('AuthController — callback Google', () => {
  const FRONTEND = 'https://frontend.test/admin/login/google';

  let app: INestApplication;

  const authService = {
    readOAuthState: jest.fn(() => new URL(FRONTEND)),
    issueGoogleTicket: jest.fn().mockResolvedValue('tiket-sekali-pakai'),
  };

  const googleService = {
    fetchProfile: jest.fn().mockResolvedValue({ email: 'admin@contoh.test' }),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: GoogleOAuthService, useValue: googleService },
      ],
    }).compile();

    app = moduleRef.createNestApplication();

    // Harus sama persis dengan main.ts — justru pipe inilah yang dulu
    // menolak permintaannya.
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
  });

  afterAll(async () => {
    await app.close();
  });

  it('menerima parameter tambahan bawaan Google dan mengalihkan dengan tiket', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/auth/google/callback')
      .query({
        code: 'kode-dari-google',
        state: 'state-dari-google',
        scope: 'openid email profile',
        authuser: '0',
        prompt: 'none',
        iss: 'https://accounts.google.com',
      })
      .expect(302);

    expect(res.headers.location).toBe(`${FRONTEND}?ticket=tiket-sekali-pakai`);
    expect(googleService.fetchProfile).toHaveBeenCalledWith('kode-dari-google');
  });

  it('mengembalikan pengelola ke halaman masuk saat persetujuan dibatalkan', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/auth/google/callback')
      .query({
        error: 'access_denied',
        state: 'state-dari-google',
        authuser: '0',
      })
      .expect(302);

    expect(res.headers.location).toBe(`${FRONTEND}?error=access_denied`);
  });
});
