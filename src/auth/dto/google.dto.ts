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

export class GoogleCallbackQueryDto {
  @ApiPropertyOptional({ description: 'Kode otorisasi dari Google' })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ description: '`state` yang dikirim balik Google' })
  @IsOptional()
  @IsString()
  state?: string;

  @ApiPropertyOptional({
    description: 'Terisi bila pengelola menekan "Batal" di layar Google',
  })
  @IsOptional()
  @IsString()
  error?: string;
}

export class ExchangeTicketDto {
  @ApiProperty({
    description: 'Tiket sekali pakai dari query string pengalihan',
    example: 'a3f1c9…',
  })
  @IsString()
  @IsNotEmpty()
  ticket!: string;
}
