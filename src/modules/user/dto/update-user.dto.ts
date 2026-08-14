import { ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { MIN_PASSWORD_LENGTH } from './create-user.dto';

/**
 * Email sengaja tidak bisa diubah.
 *
 * Email adalah satu-satunya penghubung ke akun Google, dan mengubahnya
 * berarti memindahkan seluruh akses satu akun ke alamat lain dalam satu
 * permintaan. Kalau alamatnya memang salah, hapus lalu buat baru — lebih
 * lambat, tapi tidak bisa terjadi tanpa disadari.
 */
export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'Sri Lestari' })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'name minimal 2 karakter' })
  @MaxLength(100, { message: 'name maksimal 100 karakter' })
  name?: string;

  @ApiPropertyOptional({ enum: Role })
  @IsOptional()
  @IsEnum(Role, { message: 'role harus ADMIN atau EDITOR' })
  role?: Role;

  @ApiPropertyOptional({
    description:
      'Kata sandi baru. Yang lama tidak perlu disertakan — hanya ADMIN yang bisa memanggil endpoint ini.',
    minLength: MIN_PASSWORD_LENGTH,
  })
  @IsOptional()
  @IsString()
  @MinLength(MIN_PASSWORD_LENGTH, {
    message: `password minimal ${MIN_PASSWORD_LENGTH} karakter`,
  })
  password?: string;
}
