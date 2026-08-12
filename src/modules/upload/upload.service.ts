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
   * Nilai environment dibersihkan dulu sebelum dipakai.
   *
   * Panel environment milik Render (dan sebagian besar penyedia lain)
   * menyimpan apa adanya, termasuk tanda kutip. `.env.example` menulis
   * nilainya di dalam tanda kutip karena dotenv memang membuangnya, jadi
   * menyalin baris dari sana ke panel Render menghasilkan nilai yang
   * berisi `"` di kedua ujungnya — dan itu sudah cukup untuk membuat
   * createClient() menolak URL-nya. Spasi tersisa dari salin-tempel
   * diperlakukan sama.
   */
  private readEnv(key: string): string | undefined {
    const raw = this.config.get<string>(key)?.trim();
    if (!raw) return undefined;

    const unquoted = raw.replace(/^['"]|['"]$/g, '').trim();
    return unquoted || undefined;
  }

  /**
   * Klien dibuat saat pertama dipakai, bukan saat modul dimuat.
   * Dengan begitu API tetap bisa jalan walau Supabase Storage belum
   * dikonfigurasi — hanya endpoint upload yang menolak permintaan.
   */
  private getClient(): SupabaseClient {
    if (this.client) return this.client;

    const url = this.readEnv('SUPABASE_URL');
    const serviceKey = this.readEnv('SUPABASE_SERVICE_ROLE_KEY');

    if (!url || !serviceKey) {
      throw new ServiceUnavailableException(
        'Upload belum aktif. Isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di environment terlebih dahulu.',
      );
    }

    // Skema yang hilang ditambahkan sendiri. Yang disalin pengelola dari
    // dashboard Supabase kadang berupa "abcd.supabase.co" saja, dan
    // menolaknya karena itu tidak menolong siapa pun.
    const normalizedUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`;

    try {
      this.client = createClient(normalizedUrl, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
    } catch (error) {
      // Tanpa penangkapan ini, createClient() melempar Error biasa yang
      // sampai ke client sebagai 500 "Internal server error" tanpa
      // keterangan apa pun — galat yang mustahil ditelusuri dari sisi
      // frontend, dan itulah yang terjadi pada laporan A-1.
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `SUPABASE_URL ditolak oleh klien Supabase: ${message} (nilai yang terbaca: "${normalizedUrl}")`,
      );
      throw new ServiceUnavailableException(
        `Konfigurasi penyimpanan tidak sah: ${message} Periksa SUPABASE_URL di environment — nilainya harus berupa URL penuh seperti https://xxxx.supabase.co, tanpa tanda kutip.`,
      );
    }

    return this.client;
  }

  private getBucket(): string {
    return this.readEnv('SUPABASE_STORAGE_BUCKET') ?? 'kembangsari-media';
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

    // Berkas dan folder dinilai lebih dulu, baru klien dibangun: permintaan
    // yang memang salah bentuk harus dijawab 400 walau penyimpanannya
    // sedang tidak terkonfigurasi.
    const targetFolder = this.resolveFolder(folder);
    const client = this.getClient();
    const bucket = this.getBucket();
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

  /**
   * Versi `remove` untuk pembersihan setelah record dihapus.
   *
   * Bedanya dua hal, dan keduanya disengaja:
   *
   * 1. Nilai yang bukan milik bucket ini dilewati diam-diam. Kolom `url`
   *    galeri boleh berisi tautan YouTube, dan itu bukan kesalahan.
   * 2. Kegagalan tidak pernah dilempar. Record-nya sudah hilang dari
   *    database saat ini dipanggil; menggagalkan permintaan hanya akan
   *    membuat pengelola menekan hapus lagi untuk data yang sudah tiada.
   *    Berkas yang tertinggal dicatat di log supaya bisa disapu belakangan.
   */
  async removeMany(pathsOrUrls: (string | null | undefined)[]): Promise<void> {
    const objectPaths = pathsOrUrls
      .map((value) => this.tryToObjectPath(value))
      .filter((value): value is string => Boolean(value));

    if (!objectPaths.length) return;

    try {
      const client = this.getClient();
      const bucket = this.getBucket();

      const { error } = await client.storage.from(bucket).remove(objectPaths);

      if (error) {
        this.logger.warn(
          `Berkas yatim tertinggal di bucket ${bucket}: ${objectPaths.join(', ')} (${error.message})`,
        );
      }
    } catch (error) {
      // Termasuk kasus Supabase belum dikonfigurasi sama sekali.
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(
        `Berkas yatim tertinggal, penghapusan dilewati: ${objectPaths.join(', ')} (${message})`,
      );
    }
  }

  /** Seperti `toObjectPath`, tetapi menjawab null alih-alih melempar. */
  private tryToObjectPath(pathOrUrl: string | null | undefined): string | null {
    if (!pathOrUrl?.trim()) return null;

    try {
      return this.toObjectPath(pathOrUrl);
    } catch {
      return null;
    }
  }
}
