import { ApiProperty } from '@nestjs/swagger';

export class AnnouncementEntity {
  @ApiProperty({ example: 'clx8f2k9a0004qw3h5g6h7j8k' })
  id: string;

  @ApiProperty({ example: 'Jadwal Pembagian Bantuan Pangan' })
  title: string;

  @ApiProperty({
    description: 'Isi pengumuman, boleh mengandung HTML',
    example: '<p>Pembagian dimulai pukul 08.00 di balai padukuhan.</p>',
  })
  content: string;

  @ApiProperty({
    description: 'false berarti disembunyikan dari halaman publik',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}
