import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { KKNSubProgram } from '@prisma/client';

export class CreateKknProgramDto {
  @ApiProperty({
    description: 'Sub-program KKN yang menaungi program ini',
    enum: KKNSubProgram,
    example: KKNSubProgram.RUMAH_BELAJAR,
  })
  @IsEnum(KKNSubProgram)
  @IsNotEmpty()
  subProgram!: KKNSubProgram;

  @ApiProperty({
    description: 'Nama program',
    example: 'Rumah Belajar Kembangsari',
  })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({
    description: 'Penanda program untuk URL, harus unik',
    example: 'rumah-belajar-kembangsari',
  })
  @IsString()
  @IsNotEmpty()
  slug!: string;

  @ApiProperty({
    description: 'Ringkasan singkat program',
    example: 'Bimbingan belajar gratis untuk anak SD dan SMP.',
  })
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiProperty({
    description: 'Uraian panjang program, boleh mengandung HTML',
    example: '<p>Program ini berjalan setiap Sabtu sore...</p>',
  })
  @IsString()
  @IsNotEmpty()
  content!: string;

  @ApiPropertyOptional({
    description: 'URL publik gambar sampul, diambil dari respons POST /upload',
    nullable: true,
  })
  @IsString()
  @IsOptional()
  thumbnail?: string;

  @ApiPropertyOptional({
    description:
      'false menyembunyikan program dari halaman publik. Bawaan: true.',
    default: true,
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
