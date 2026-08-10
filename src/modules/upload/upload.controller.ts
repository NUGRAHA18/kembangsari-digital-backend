import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Post,
  Query,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { DeleteFileDto } from './dto/delete-file.dto';
import {
  DeletedFileEntity,
  UploadedFileEntity,
} from './entities/upload.entity';
import {
  ALLOWED_FOLDERS,
  ALLOWED_MIME_TYPES,
  MAX_FILES_PER_REQUEST,
  MAX_FILE_SIZE,
} from './upload.constants';
import { UploadService } from './upload.service';

/**
 * Batas ukuran ditegakkan oleh multer supaya berkas raksasa ditolak
 * sebelum seluruh isinya masuk ke memori. Nest menerjemahkan
 * LIMIT_FILE_SIZE menjadi 413 Payload Too Large.
 */
const multerOptions: MulterOptions = {
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES_PER_REQUEST },
  fileFilter: (_req, file, cb) => {
    if (!(ALLOWED_MIME_TYPES as readonly string[]).includes(file.mimetype)) {
      return cb(
        new BadRequestException(
          `Format ${file.mimetype} tidak didukung. Gunakan: ${ALLOWED_MIME_TYPES.join(', ')}.`,
        ),
        false,
      );
    }
    cb(null, true);
  },
};

@ApiTags('Upload')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file', multerOptions))
  @ApiOperation({
    summary: 'Unggah satu berkas gambar',
    description:
      'Simpan `url` dari respons ke kolom thumbnail/image/url milik record. Backend yang akan membuang berkasnya kembali saat record dihapus atau gambarnya diganti.',
  })
  @ApiCreatedResponse({ type: UploadedFileEntity })
  @ApiConsumes('multipart/form-data')
  @ApiQuery({
    name: 'folder',
    required: false,
    enum: ALLOWED_FOLDERS as unknown as string[],
    description: 'Folder tujuan di dalam bucket (default: umum)',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: `Berkas gambar, maksimal ${MAX_FILE_SIZE / 1024 / 1024} MB`,
        },
      },
    },
  })
  uploadSingle(
    @UploadedFile() file: Express.Multer.File,
    @Query('folder') folder?: string,
  ) {
    return this.uploadService.uploadOne(file, folder);
  }

  @Post('multiple')
  @UseInterceptors(
    FilesInterceptor('files', MAX_FILES_PER_REQUEST, multerOptions),
  )
  @ApiOperation({ summary: 'Unggah beberapa berkas gambar sekaligus' })
  @ApiCreatedResponse({ type: [UploadedFileEntity] })
  @ApiConsumes('multipart/form-data')
  @ApiQuery({
    name: 'folder',
    required: false,
    enum: ALLOWED_FOLDERS as unknown as string[],
    description: 'Folder tujuan di dalam bucket (default: umum)',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['files'],
      properties: {
        files: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
          description: `Maksimal ${MAX_FILES_PER_REQUEST} berkas per permintaan`,
        },
      },
    },
  })
  uploadMultiple(
    @UploadedFiles() files: Express.Multer.File[],
    @Query('folder') folder?: string,
  ) {
    return this.uploadService.uploadMany(files, folder);
  }

  @Delete()
  @ApiOperation({
    summary: 'Hapus satu berkas dari bucket',
    description:
      'Untuk berkas yang terlanjur terunggah tetapi batal dipakai. Berkas milik record yang dihapus tidak perlu dibersihkan lewat sini — backend sudah melakukannya sendiri.',
  })
  @ApiOkResponse({ type: DeletedFileEntity })
  remove(@Body() dto: DeleteFileDto) {
    return this.uploadService.remove(dto.path);
  }
}
