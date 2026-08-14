import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

/** Sama dengan yang dipakai skrip `user:set`, supaya batasnya satu angka. */
export const MIN_PASSWORD_LENGTH = 8;

export class CreateUserDto {
  @ApiProperty({
    description:
      'Alamat email pengelola. Disimpan dalam huruf kecil semua — pencocokan saat masuk, termasuk lewat akun Google, memakai bentuk itu.',
    example: 'editor@kembangsari.id',
  })
  @IsEmail({}, { message: 'email harus berupa alamat email yang sah' })
  email!: string;

  @ApiProperty({ example: 'Sri Lestari' })
  @IsString()
  @MinLength(2, { message: 'name minimal 2 karakter' })
  @MaxLength(100, { message: 'name maksimal 100 karakter' })
  name!: string;

  @ApiProperty({
    enum: Role,
    description:
      'Wajib dipilih, tidak ada nilai bawaan. ADMIN bisa menghapus record, mengubah pengaturan situs, dan mengelola pengelola lain; EDITOR hanya membuat dan mengubah konten.',
    example: Role.EDITOR,
  })
  @IsEnum(Role, { message: 'role harus ADMIN atau EDITOR' })
  role!: Role;

  @ApiPropertyOptional({
    description:
      'Kata sandi awal. Boleh dikosongkan: tanpa ini akun hanya bisa masuk lewat "Masuk dengan Google", dan kata sandi bisa ditambahkan kapan saja lewat PATCH.',
    minLength: MIN_PASSWORD_LENGTH,
    example: 'RahasiaEditor123',
  })
  @IsOptional()
  @IsString()
  @MinLength(MIN_PASSWORD_LENGTH, {
    message: `password minimal ${MIN_PASSWORD_LENGTH} karakter`,
  })
  password?: string;
}
