import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Bentuk badan respons untuk setiap galat, baik yang dilempar Nest sendiri
 * maupun yang diterjemahkan PrismaExceptionFilter. Didokumentasikan supaya
 * frontend punya satu bentuk untuk diurai, bukan menebak per endpoint.
 */
export class ApiErrorEntity {
  @ApiProperty({ description: 'Sama dengan status HTTP', example: 400 })
  statusCode: number;

  @ApiProperty({
    description:
      'Satu kalimat, atau daftar kalimat bila yang gagal adalah validasi badan permintaan.',
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: ['slug hanya boleh berisi huruf kecil, angka, dan tanda hubung'],
  })
  message: string | string[];

  @ApiPropertyOptional({
    description:
      'Nama galat menurut Nest (misalnya "Bad Request"), atau kode Prisma (misalnya "P2002") bila galatnya berasal dari database.',
    example: 'Bad Request',
  })
  error?: string;
}
