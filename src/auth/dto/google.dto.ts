import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class GoogleAuthQueryDto {
  @ApiPropertyOptional({
    description:
      'URL frontend yang dituju setelah alur selesai. Divalidasi terhadap daftar putih origin; tidak dikirim berarti memakai FRONTEND_URL + /admin/login/google.',
    example:
      'https://kembangsari-digital-frontend.vercel.app/admin/login/google',
  })
  @IsOptional()
  @IsString()
  redirect?: string;
}

// Callback Google sengaja tidak punya DTO — query string-nya disusun Google
// dan berisi parameter di luar code/state/error. Lihat AuthController.

export class ExchangeTicketDto {
  @ApiProperty({
    description: 'Tiket sekali pakai dari query string pengalihan',
    example: 'a3f1c9…',
  })
  @IsString()
  @IsNotEmpty()
  ticket!: string;
}
