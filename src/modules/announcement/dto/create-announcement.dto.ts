import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateAnnouncementDto {
  @ApiProperty({
    description: 'Judul pengumuman',
    example: 'Jadwal Pembagian Bantuan Pangan',
  })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({
    description: 'Isi pengumuman, boleh mengandung HTML',
    example: '<p>Pembagian dimulai pukul 08.00 di balai padukuhan.</p>',
  })
  @IsString()
  @IsNotEmpty()
  content!: string;

  @ApiPropertyOptional({
    description:
      'false menyembunyikan pengumuman dari halaman publik. Bawaan: true.',
    default: true,
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
