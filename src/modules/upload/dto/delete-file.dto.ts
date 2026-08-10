import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class DeleteFileDto {
  @ApiProperty({
    description:
      'Path objek di dalam bucket, atau URL publik lengkap yang dikembalikan saat upload',
    example: 'berita/6f1c2f4e-1f0a-4c33-9c2f-2f1c2f4e1f0a.webp',
  })
  @IsString()
  @IsNotEmpty({ message: 'path tidak boleh kosong' })
  path: string;
}
