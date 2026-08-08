import { ApiProperty } from '@nestjs/swagger';

export class UploadedFileEntity {
  @ApiProperty({
    description: 'Path objek di dalam bucket',
    example: 'berita/6f1c2f4e-1f0a-4c33-9c2f-2f1c2f4e1f0a.webp',
  })
  path: string;

  @ApiProperty({
    description:
      'URL publik yang disimpan di kolom thumbnail/image/url milik record',
    example:
      'https://xyz.supabase.co/storage/v1/object/public/kembangsari-media/berita/6f1c2f4e.webp',
  })
  url: string;

  @ApiProperty({ description: 'Ukuran berkas dalam byte', example: 184320 })
  size: number;

  @ApiProperty({ example: 'image/webp' })
  mimeType: string;

  @ApiProperty({
    description: 'Nama berkas asli dari pengunggah, hanya sebagai catatan',
    example: 'kerja-bakti.webp',
  })
  originalName: string;
}

export class DeletedFileEntity {
  @ApiProperty({
    description: 'Path objek yang dihapus',
    example: 'berita/6f1c2f4e-1f0a-4c33-9c2f-2f1c2f4e1f0a.webp',
  })
  path: string;

  @ApiProperty({ example: true })
  deleted: true;
}
