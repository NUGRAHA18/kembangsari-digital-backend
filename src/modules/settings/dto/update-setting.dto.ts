import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

/**
 * Hanya `value`. `key` sudah ada di URL, jadi mengirimnya lagi di badan
 * permintaan akan ditolak `forbidNonWhitelisted` dengan 400.
 */
export class UpdateSettingDto {
  @ApiProperty({
    description:
      'Nilai pengaturan. Selalu teks — angka dan koordinat pun dikirim sebagai teks, misalnya "15" atau "-7.795580".',
    example: 'Kembangsari Digital',
  })
  @IsString()
  @IsNotEmpty({ message: 'value tidak boleh kosong' })
  value!: string;
}
