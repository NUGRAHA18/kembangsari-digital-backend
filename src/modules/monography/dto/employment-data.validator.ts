import { EmploymentStatus } from '@prisma/client';
import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

/**
 * Kunci yang sah untuk `employmentData`, diambil langsung dari enum
 * `EmploymentStatus` di schema Prisma. Sengaja diturunkan dari enum dan
 * tidak ditulis ulang, supaya menambah kategori pekerjaan cukup dilakukan
 * di satu tempat.
 */
export const EMPLOYMENT_KEYS = Object.values(EmploymentStatus) as string[];

/**
 * Bentuk yang disepakati untuk kolom JSON `employmentData`:
 *
 *   { "PETANI": 180, "BURUH": 95, "PEDAGANG": 40 }
 *
 * Seluruh kunci opsional — kategori yang tidak dikirim berarti tidak
 * didata, bukan bernilai nol. Halaman monografi adalah tempat yang paling
 * tidak boleh salah angka, jadi kunci asing dan nilai non-bilangan ditolak
 * di gerbang, bukan diam-diam disimpan.
 */
export type EmploymentData = Partial<Record<EmploymentStatus, number>>;

export function IsEmploymentData(options?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isEmploymentData',
      target: object.constructor,
      propertyName,
      options,
      validator: {
        validate(value: unknown) {
          if (value === null || value === undefined) return true;
          if (typeof value !== 'object' || Array.isArray(value)) return false;

          return Object.entries(value as Record<string, unknown>).every(
            ([key, count]) =>
              EMPLOYMENT_KEYS.includes(key) &&
              typeof count === 'number' &&
              Number.isInteger(count) &&
              count >= 0,
          );
        },
        defaultMessage(args: ValidationArguments) {
          const value = args.value as unknown;

          if (
            typeof value !== 'object' ||
            value === null ||
            Array.isArray(value)
          ) {
            return 'employmentData harus berupa objek, misalnya { "PETANI": 180 }';
          }

          const unknownKeys = Object.keys(value).filter(
            (key) => !EMPLOYMENT_KEYS.includes(key),
          );

          if (unknownKeys.length) {
            return `kategori pekerjaan tidak dikenal: ${unknownKeys.join(', ')}. Pilihan yang tersedia: ${EMPLOYMENT_KEYS.join(', ')}`;
          }

          return 'jumlah pada employmentData harus berupa bilangan bulat minimal 0';
        },
      },
    });
  };
}
