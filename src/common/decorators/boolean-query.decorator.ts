import { applyDecorators } from '@nestjs/common';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';

/**
 * Saringan boolean untuk query string. Nilai yang datang lewat URL selalu
 * berupa teks, jadi "true"/"false" (dan "1"/"0") diterjemahkan lebih dulu
 * sebelum @IsBoolean menilainya.
 *
 * Parameter yang tidak dikirim tetap `undefined`, dan di service artinya
 * "semua" — bukan `false`. Itu yang membuat perilaku lama tidak berubah
 * bagi pemanggil yang belum memakai saringan ini.
 */
export function BooleanQuery(description: string) {
  return applyDecorators(
    ApiPropertyOptional({
      description,
      type: Boolean,
      example: true,
    }),
    IsOptional(),
    Transform(({ value }): unknown => {
      const raw: unknown = value;
      if (typeof raw === 'boolean') return raw;
      if (raw === 'true' || raw === '1') return true;
      if (raw === 'false' || raw === '0') return false;
      // Nilai lain dibiarkan apa adanya supaya @IsBoolean yang menolaknya
      // dengan pesan yang jelas, bukan diam-diam menjadi false.
      return raw;
    }),
    // $property, bukan `description`: pesan galat harus menyebut nama
    // parameternya, bukan mengulang satu paragraf keterangan.
    IsBoolean({ message: '$property harus bernilai true atau false' }),
  );
}
