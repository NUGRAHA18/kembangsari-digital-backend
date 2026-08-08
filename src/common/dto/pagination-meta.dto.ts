import { ApiProperty } from '@nestjs/swagger';

/**
 * Bentuk `meta` yang menyertai setiap respons list. Kelas ini tidak dipakai
 * untuk validasi — keberadaannya semata supaya bentuknya ikut terbit di
 * `openapi.json`, sehingga frontend tidak perlu menebaknya dari respons.
 */
export class PaginationMetaDto {
  @ApiProperty({
    description: 'Jumlah seluruh data yang cocok dengan saringan',
    example: 42,
  })
  total: number;

  @ApiProperty({ description: 'Halaman yang sedang ditampilkan', example: 1 })
  page: number;

  @ApiProperty({ description: 'Jumlah data per halaman', example: 10 })
  limit: number;

  @ApiProperty({
    description: 'Nomor halaman terakhir (minimal 1, walau data kosong)',
    example: 5,
  })
  lastPage: number;

  @ApiProperty({ description: 'Masih ada halaman sesudah ini', example: true })
  hasNextPage: boolean;

  @ApiProperty({
    description: 'Masih ada halaman sebelum ini',
    example: false,
  })
  hasPrevPage: boolean;
}
