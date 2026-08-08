import { VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import { AppModule } from '../app.module';
import { buildOpenApiDocument } from '../swagger';

/**
 * Menuliskan kontrak API ke `frontend-handoff/openapi.json`.
 *
 * Aplikasinya sengaja tidak pernah di-`init()` dan tidak pernah
 * `listen()`: yang dibutuhkan hanya peta rute dan metadata dekorator.
 * Dengan begitu skrip ini jalan tanpa database dan tanpa Supabase.
 *
 * Tinggal di dalam `src/` supaya ikut dikompilasi `nest build` — tsx
 * memakai esbuild yang tidak menghasilkan `emitDecoratorMetadata`,
 * sehingga dependency injection Nest tidak bisa jalan di bawahnya.
 *
 * Prefiks dan versi dipasang ulang di sini karena keduanya diatur lewat
 * `app.setGlobalPrefix` / `app.enableVersioning` di `main.ts`, dan tanpa
 * itu path di dokumen tidak akan berawalan `/api/v1`.
 */
const OUTPUT = resolve(process.cwd(), 'frontend-handoff/openapi.json');

async function generate() {
  // abortOnError: false — tanpa ini Nest menelan galat bootstrap lalu
  // mematikan proses sendiri, sehingga skrip gagal tanpa pesan apa pun.
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn'],
    abortOnError: false,
  });

  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  const document = buildOpenApiDocument(app);

  await mkdir(dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, `${JSON.stringify(document, null, 2)}\n`, 'utf8');

  await app.close();

  const paths = Object.keys(document.paths).length;
  const schemas = Object.keys(document.components?.schemas ?? {}).length;
  console.log(`openapi.json ditulis: ${paths} path, ${schemas} skema`);
}

generate().catch((error) => {
  console.error(error);
  process.exit(1);
});
