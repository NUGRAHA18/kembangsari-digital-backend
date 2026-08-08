import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

/**
 * Dipakai dua kali: oleh `main.ts` untuk menyajikan /docs, dan oleh
 * `scripts/generate-openapi.ts` untuk menuliskan berkas kontrak ke repo.
 * Disatukan supaya kontrak yang dibaca frontend tidak pernah berbeda dari
 * yang tampil di Swagger.
 */
export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Kembangsari Digital API')
    .setDescription(
      [
        'REST API Padukuhan Kembangsari.',
        '',
        'Beberapa hal yang berlaku di seluruh endpoint:',
        '',
        '- Semua path berawalan `/api/v1`.',
        '- Endpoint list menjawab `{ data, meta }`; `meta` berisi total, page, limit, lastPage, hasNextPage, hasPrevPage.',
        '- Parameter query yang tidak dikenal ditolak `400`, bukan diabaikan diam-diam.',
        '- Endpoint bertanda gembok butuh header `Authorization: Bearer <token>` dari `POST /auth/login`.',
        '- Kolom opsional yang ingin dikosongkan dikirim `null`, bukan dihilangkan dari badan permintaan.',
        '- Data yang belum terbit atau dinonaktifkan dijawab `404` untuk pemanggil tanpa token, bukan `403`.',
      ].join('\n'),
    )
    .setVersion('1.1')
    .addBearerAuth()
    .build();

  return SwaggerModule.createDocument(app, config);
}
