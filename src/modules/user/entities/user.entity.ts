import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@prisma/client';

/**
 * Bentuk user yang boleh keluar dari API.
 *
 * Tidak ada `password` di sini, dan itu bukan kelalaian: seluruh kueri di
 * UserService memakai `select` eksplisit, sehingga hash-nya tidak pernah
 * ikut terbaca dari database sejak awal — bukan dibaca lalu dibuang.
 */
export class UserEntity {
  @ApiProperty({ example: 'clx8f2k9a0004qw3h5g6h7j8k' })
  id: string;

  @ApiProperty({ example: 'Sri Lestari' })
  name: string;

  @ApiProperty({ example: 'editor@kembangsari.id' })
  email: string;

  @ApiProperty({ enum: Role, example: Role.EDITOR })
  role: Role;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}
