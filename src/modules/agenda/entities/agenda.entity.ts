import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AgendaEntity {
  @ApiProperty({ example: 'clx8f2k9a0003qw3h1a2s3d4f' })
  id: string;

  @ApiProperty({ example: 'Posyandu Balita Melati' })
  title: string;

  @ApiProperty({ example: 'posyandu-balita-melati' })
  slug: string;

  @ApiPropertyOptional({
    nullable: true,
    example: 'Penimbangan rutin bulanan.',
  })
  description: string | null;

  @ApiPropertyOptional({
    nullable: true,
    example: 'Balai Padukuhan Kembangsari',
  })
  location: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  startDate: Date;

  @ApiPropertyOptional({
    description: 'Kosong berarti kegiatan satu hari',
    nullable: true,
    type: String,
    format: 'date-time',
  })
  endDate: Date | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}
