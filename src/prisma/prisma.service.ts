import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * Jumlah percobaan menyambung saat aplikasi dinyalakan.
 *
 * Connection pooler Supabase kerap menolak koneksi pertama setelah idle
 * ("Can't reach database server") dan langsung menerima percobaan
 * berikutnya. Tanpa percobaan ulang, container yang baru dinyalakan bisa
 * mati saat boot hanya karena kebetulan menjadi pembuka koneksi — persis
 * keadaan yang terjadi di Render setelah free tier tertidur.
 */
const MAX_CONNECT_ATTEMPTS = 5;
const RETRY_DELAY_MS = 2000;

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    for (let attempt = 1; attempt <= MAX_CONNECT_ATTEMPTS; attempt++) {
      try {
        await this.$connect();
        if (attempt > 1) {
          this.logger.log(
            `Tersambung ke database pada percobaan ke-${attempt}.`,
          );
        }
        return;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);

        // Percobaan terakhir dibiarkan melempar: kalau database benar-benar
        // tidak bisa dijangkau, aplikasi harus gagal dengan berisik, bukan
        // menyala dengan setiap permintaan berujung galat.
        if (attempt === MAX_CONNECT_ATTEMPTS) {
          this.logger.error(
            `Gagal menyambung ke database setelah ${MAX_CONNECT_ATTEMPTS} percobaan.`,
          );
          throw error;
        }

        this.logger.warn(
          `Percobaan ${attempt}/${MAX_CONNECT_ATTEMPTS} menyambung ke database gagal, mencoba lagi dalam ${RETRY_DELAY_MS} ms: ${message.split('\n')[0]}`,
        );

        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      }
    }
  }
}
