import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';

import {
  ALLOWED_FOLDERS,
  ALLOWED_MIME_TYPES,
  DEFAULT_FOLDER,
  MAX_FILE_SIZE,
} from './upload.constants';

export interface UploadedFileResult {
  path: string;
  url: string;
  size: number;
  mimeType: string;
  originalName: string;
}

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);
  private client: SupabaseClient | null = null;

  constructor(private readonly config: ConfigService) {}

  /**
   * Klien dibuat saat pertama dipakai, bukan saat modul dimuat.
   * Dengan begitu API tetap bisa jalan walau Supabase Storage belum
   * dikonfigurasi — hanya endpoint upload yang menolak permintaan.
   */
  private getClient(): SupabaseClient {
    if (this.client) return this.client;

    const url = this.config.get<string>('SUPABASE_URL');
    const serviceKey = this.config.get<string>('SUPABASE_SERVICE_ROLE_KEY');

    if (!url || !serviceKey) {
      throw new ServiceUnavailableException(
        'Upload belum aktif. Isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di file .env terlebih dahulu.',
      );
    }

    this.client = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    return this.client;
  }

  private getBucket(): string {
    return (
      this.config.get<string>('SUPABASE_STORAGE_BUCKET') ?? 'kembangsari-media'
    );
  }

  private resolveFolder(folder?: string): string {
    if (!folder) return DEFAULT_FOLDER;

    const normalized = folder.trim().toLowerCase();
    if (!(ALLOWED_FOLDERS as readonly string[]).includes(normalized)) {
      throw new BadRequestException(
        `Folder "${folder}" tidak dikenal. Pilihan yang tersedia: ${ALLOWED_FOLDERS.join(', ')}.`,
      );
    }

    return normalized;
  }

  private assertValidFile(file?: Express.Multer.File): asserts file {
    if (!file) {
      throw new BadRequestException('Tidak ada berkas yang dikirim.');
    }

    if (!(ALLOWED_MIME_TYPES as readonly string[]).includes(file.mimetype)) {
      throw new BadRequestException(
        `Format ${file.mimetype} tidak didukung. Gunakan: ${ALLOWED_MIME_TYPES.join(', ')}.`,
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException(
        `Ukuran berkas ${(file.size / 1024 / 1024).toFixed(2)} MB melebihi batas ${MAX_FILE_SIZE / 1024 / 1024} MB.`,
      );
    }
  }

  /**
   * Nama berkas asli tidak dipakai sebagai nama objek: nama dari pengguna
   * bisa mengandung karakter aneh dan berpotensi saling menimpa.
   */
  private buildObjectPath(folder: string, originalName: string): string {
    const rawExt = extname(originalName).toLowerCase();
    const ext = /^\.[a-z0-9]{1,5}$/.test(rawExt) ? rawExt : '';

    return `${folder}/${randomUUID()}${ext}`;
  }

  async uploadOne(
    file: Express.Multer.File,
    folder?: string,
  ): Promise<UploadedFileResult> {
    this.assertValidFile(file);

    const client = this.getClient();
    const bucket = this.getBucket();
    const targetFolder = this.resolveFolder(folder);
    const objectPath = this.buildObjectPath(targetFolder, file.originalname);

    const { error } = await client.storage
      .from(bucket)
      .upload(objectPath, file.buffer, {
        contentType: file.mimetype,
        cacheControl: '31536000',
        upsert: false,
      });

    if (error) {
      this.logger.error(
        `Gagal mengunggah ${objectPath} ke bucket ${bucket}: ${error.message}`,
      );
      throw new InternalServerErrorException(
        `Gagal mengunggah berkas: ${error.message}`,
      );
    }

    const {
      data: { publicUrl },
    } = client.storage.from(bucket).getPublicUrl(objectPath);

    return {
      path: objectPath,
      url: publicUrl,
      size: file.size,
      mimeType: file.mimetype,
      originalName: file.originalname,
    };
  }

  async uploadMany(
    files: Express.Multer.File[],
    folder?: string,
  ): Promise<UploadedFileResult[]> {
    if (!files?.length) {
      throw new BadRequestException('Tidak ada berkas yang dikirim.');
    }

    // Validasi seluruh berkas dulu, supaya tidak ada yang terlanjur
    // terunggah lalu permintaan gagal di tengah jalan.
    files.forEach((file) => this.assertValidFile(file));

    return Promise.all(files.map((file) => this.uploadOne(file, folder)));
  }

  /**
   * Menerima path objek ("berita/uuid.webp") maupun URL publik penuh,
   * karena yang tersimpan di database adalah URL-nya.
   */
  private toObjectPath(pathOrUrl: string): string {
    const value = pathOrUrl.trim();
    if (!value) {
      throw new BadRequestException('Path berkas tidak boleh kosong.');
    }

    if (!value.startsWith('http')) {
      return value.replace(/^\/+/, '');
    }

    const marker = `/storage/v1/object/public/${this.getBucket()}/`;
    const index = value.indexOf(marker);

    if (index === -1) {
      throw new BadRequestException(
        'URL tidak berasal dari bucket penyimpanan aplikasi ini.',
      );
    }

    return decodeURIComponent(value.slice(index + marker.length));
  }

  async remove(pathOrUrl: string): Promise<{ path: string; deleted: true }> {
    const objectPath = this.toObjectPath(pathOrUrl);
    const client = this.getClient();
    const bucket = this.getBucket();

    const { error } = await client.storage.from(bucket).remove([objectPath]);

    if (error) {
      this.logger.error(
        `Gagal menghapus ${objectPath} dari bucket ${bucket}: ${error.message}`,
      );
      throw new InternalServerErrorException(
        `Gagal menghapus berkas: ${error.message}`,
      );
    }

    return { path: objectPath, deleted: true };
  }
}
