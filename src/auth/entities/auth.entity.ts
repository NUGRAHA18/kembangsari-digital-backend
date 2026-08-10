import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@prisma/client';

export class AuthUserEntity {
  @ApiProperty({ example: 'clx8f2k9a0000qw3h5t1r2v8p' })
  id: string;

  @ApiProperty({ example: 'Admin Kembangsari' })
  name: string;

  @ApiProperty({ example: 'admin@kembangsari.id' })
  email: string;

  @ApiProperty({ enum: Role, example: Role.ADMIN })
  role: Role;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}

export class LoginResponseEntity {
  @ApiProperty({
    description:
      'JWT yang dikirim sebagai header Authorization: Bearer <token>',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  accessToken: string;

  @ApiProperty({
    description: 'Data pengguna tanpa hash kata sandi',
    type: AuthUserEntity,
  })
  user: AuthUserEntity;
}
