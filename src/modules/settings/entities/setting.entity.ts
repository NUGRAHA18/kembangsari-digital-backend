import { ApiProperty } from '@nestjs/swagger';

export class SettingEntity {
  @ApiProperty({ example: 'clx8f2k9a000hqw3h7j8k9l0z' })
  id: string;

  @ApiProperty({
    description: 'Penanda pengaturan, unik. Dipakai sebagai parameter URL.',
    example: 'site_name',
  })
  key: string;

  @ApiProperty({
    description:
      'Nilai selalu berupa teks. Angka dan koordinat pun disimpan sebagai teks, jadi frontend yang mengubahnya bila perlu.',
    example: 'Padukuhan Kembangsari',
  })
  value: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}
