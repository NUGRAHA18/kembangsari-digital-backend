import { ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';

import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import { buildOpenApiDocument } from './swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(
    helmet({
      // Swagger UI menyuntikkan skrip inline untuk mem-bootstrap halamannya,
      // jadi CSP bawaan helmet akan membuat /docs kosong. Sisanya tetap
      // memakai nilai bawaan helmet.
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          'script-src': ["'self'", "'unsafe-inline'"],
          'img-src': ["'self'", 'data:', 'https:'],
        },
      },
    }),
  );

  // Daftar origin yang boleh memanggil API. Isi CORS_ORIGINS di environment
  // production dengan domain frontend; pisahkan dengan koma bila lebih dari
  // satu, misalnya domain utama dan domain preview Vercel.
  const allowedOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:3001')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
  });

  app.setGlobalPrefix('api');

  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      // Parameter yang tidak dikenal menjadi 400, bukan dibuang diam-diam.
      // Filter yang salah nama jadi ketahuan saat dipanggil, bukan setelah
      // sampai production.
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Urutannya penting dan terbalik dari yang terlihat: Nest memeriksa
  // filter global dari yang terakhir didaftarkan. PrismaExceptionFilter
  // karena itu didaftarkan belakangan supaya tetap mendapat giliran
  // sebelum jaring @Catch() kosong milik AllExceptionsFilter.
  app.useGlobalFilters(new AllExceptionsFilter(), new PrismaExceptionFilter());

  SwaggerModule.setup('docs', app, buildOpenApiDocument(app));

  const port = process.env.PORT ? Number(process.env.PORT) : 3000;
  await app.listen(port, '0.0.0.0');

  console.log(`🚀 API Running on port ${port}`);
  console.log(`   CORS origin: ${allowedOrigins.join(', ')}`);
}
bootstrap();
