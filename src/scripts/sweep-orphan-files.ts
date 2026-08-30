/**
 * Menyapu berkas yatim di bucket penyimpanan.
 *
 * Berkas yatim muncul dari dua sumber: unggahan sebelum Phase 4, ketika
 * penghapusan record belum ikut menghapus berkasnya, dan dari kegagalan
 * penghapusan yang oleh UploadService.removeMany hanya dicatat sebagai
 * `warn` supaya permintaan pengelola tidak ikut gagal.
 *
 * Cara pakai:
 *   npx tsx src/scripts/sweep-orphan-files.ts              # hanya melaporkan
 *   npx tsx src/scripts/sweep-orphan-files.ts --delete     # benar-benar menghapus
 *   npx tsx src/scripts/sweep-orphan-files.ts --delete --min-age-hours=1
 *
 * Bawaannya adalah laporan tanpa menghapus apa pun. Jalankan tanpa --delete
 * lebih dulu, baca daftarnya, baru ulangi dengan --delete.
 */
// Script ini dijalankan langsung lewat tsx, di luar Nest, jadi ConfigModule
// tidak ikut memuat .env — dimuat sendiri di sini.
import 'dotenv/config';

import { PrismaClient } from '@prisma/client';

import {
  createStorageClient,
  normalizeSupabaseUrl,
  readEnvValue,
} from '../common/utils/supabase-storage.util';

const prisma = new PrismaClient();

const BUCKET = process.env.SUPABASE_STORAGE_BUCKET ?? 'kembangsari-media';

/**
 * Berkas yang baru diunggah belum tentu yatim — bisa jadi pengelola sedang
 * mengisi formulir dan belum menekan simpan. Tanpa jeda ini, penyapuan bisa
 * menghapus gambar yang beberapa detik lagi dipakai.
 */
const DEFAULT_MIN_AGE_HOURS = 24;

interface Args {
  doDelete: boolean;
  minAgeHours: number;
}

function parseArgs(argv: string[]): Args {
  const ageFlag = argv.find((a) => a.startsWith('--min-age-hours='));
  const parsed = ageFlag
    ? Number(ageFlag.split('=')[1])
    : DEFAULT_MIN_AGE_HOURS;

  if (Number.isNaN(parsed) || parsed < 0) {
    throw new Error(`--min-age-hours harus angka >= 0, diterima "${ageFlag}"`);
  }

  return { doDelete: argv.includes('--delete'), minAgeHours: parsed };
}

/**
 * Sama seperti di PrismaService: pooler Supabase kerap menolak koneksi
 * pertama lalu menerima yang berikutnya. Script sekali jalan tidak punya
 * kesempatan kedua, jadi percobaan ulangnya dilakukan di sini.
 */
async function connectWithRetry(attempts = 5, delayMs = 2000) {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      await prisma.$connect();
      return;
    } catch (error) {
      if (attempt === attempts) throw error;
      console.log(
        `Koneksi database gagal (percobaan ${attempt}/${attempts}), mencoba lagi...`,
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

function getSupabase() {
  const url = readEnvValue(process.env.SUPABASE_URL);
  const key = readEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY);

  if (!url || !key) {
    throw new Error(
      'SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY harus terisi untuk menjalankan penyapuan.',
    );
  }

  return createStorageClient(normalizeSupabaseUrl(url), key);
}

/** Mengubah URL publik menjadi path objek; null bila bukan milik bucket ini. */
function toObjectPath(value: string | null | undefined): string | null {
  if (!value?.trim()) return null;

  const marker = `/storage/v1/object/public/${BUCKET}/`;
  const index = value.indexOf(marker);
  // Tautan YouTube di GalleryItem.url dan nilai Setting yang bukan berkas
  // jatuh ke cabang ini, dan memang seharusnya diabaikan.
  if (index === -1) return null;

  return decodeURIComponent(value.slice(index + marker.length));
}

/**
 * Seluruh kolom yang pernah menyimpan URL berkas. Kalau nanti ada model baru
 * yang menyimpan gambar, tambahkan di sini — kalau terlewat, berkasnya akan
 * dianggap yatim dan ikut terhapus.
 *
 * Dua folder sudah tidak punya perujuk sama sekali: `rumah/` sejak model
 * House dihapus (migrasi 20260819000000) dan `kkn/` sejak KKNProgram dan
 * KKNActivity dihapus (migrasi 20260829000000). Penyapuan inilah yang
 * membuang isinya dari bucket — jalankan `npm run sweep:orphans -- --delete`
 * setelah kedua migrasi itu dijalankan; tanpa itu fotonya tetap tinggal di
 * bucket meski barisnya sudah lenyap.
 */
async function collectReferencedPaths(): Promise<Set<string>> {
  // Sengaja dijalankan berurutan, bukan lewat Promise.all. Menembakkan
  // sembilan kueri sekaligus membuat Prisma membuka lebih banyak koneksi
  // daripada jatah connection pooler Supabase pada paket gratis, dan
  // sebagiannya ditolak dengan "Can't reach database server" — kegagalan
  // yang terlihat seperti database mati padahal hanya kehabisan koneksi.
  // Script pemeliharaan tidak dikejar waktu, jadi menunggu itu murah.
  const sources: Array<() => Promise<(string | null)[]>> = [
    async () =>
      (await prisma.news.findMany({ select: { thumbnail: true } })).map(
        (r) => r.thumbnail,
      ),
    async () =>
      (await prisma.profile.findMany({ select: { thumbnail: true } })).map(
        (r) => r.thumbnail,
      ),
    async () =>
      (await prisma.mapMarker.findMany({ select: { image: true } })).map(
        (r) => r.image,
      ),
    async () =>
      (await prisma.galleryAlbum.findMany({ select: { thumbnail: true } })).map(
        (r) => r.thumbnail,
      ),
    async () =>
      (await prisma.galleryItem.findMany({ select: { url: true } })).map(
        (r) => r.url,
      ),
    async () =>
      (await prisma.uMKMImage.findMany({ select: { url: true } })).map(
        (r) => r.url,
      ),
    async () =>
      (await prisma.potential.findMany({ select: { thumbnail: true } })).map(
        (r) => r.thumbnail,
      ),
    async () =>
      (await prisma.potentialImage.findMany({ select: { url: true } })).map(
        (r) => r.url,
      ),
    // Setting.value bisa berisi URL logo, favicon, atau banner.
    async () =>
      (await prisma.setting.findMany({ select: { value: true } })).map(
        (r) => r.value,
      ),
  ];

  const referenced = new Set<string>();

  for (const load of sources) {
    for (const value of await load()) {
      const path = toObjectPath(value);
      if (path) referenced.add(path);
    }
  }

  return referenced;
}

interface StoredObject {
  path: string;
  createdAt: Date | null;
  size: number | null;
}

/**
 * Menelusuri isi bucket secara rekursif. Supabase memaginasi hasil `list`,
 * jadi setiap prefix dibaca berulang sampai halamannya habis — kalau tidak,
 * folder dengan lebih dari satu halaman akan tampak setengah kosong dan
 * sisanya salah dianggap yatim.
 */
async function listAllObjects(
  supabase: ReturnType<typeof getSupabase>,
  prefix = '',
): Promise<StoredObject[]> {
  const PAGE_SIZE = 100;
  const found: StoredObject[] = [];
  let offset = 0;

  for (;;) {
    const { data, error } = await supabase
      .from(BUCKET)
      .list(prefix, { limit: PAGE_SIZE, offset });

    if (error) {
      throw new Error(`Gagal membaca isi bucket "${prefix}": ${error.message}`);
    }
    if (!data || data.length === 0) break;

    for (const entry of data) {
      const fullPath = prefix ? `${prefix}/${entry.name}` : entry.name;

      // Folder dikenali dari tidak adanya metadata objek.
      if (!entry.id) {
        found.push(...(await listAllObjects(supabase, fullPath)));
        continue;
      }

      found.push({
        path: fullPath,
        createdAt: entry.created_at ? new Date(entry.created_at) : null,
        size:
          typeof entry.metadata?.size === 'number' ? entry.metadata.size : null,
      });
    }

    if (data.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }

  return found;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

async function main() {
  const { doDelete, minAgeHours } = parseArgs(process.argv.slice(2));
  const supabase = getSupabase();

  console.log(`Bucket        : ${BUCKET}`);
  console.log(`Mode          : ${doDelete ? 'HAPUS' : 'laporan saja'}`);
  console.log(`Usia minimum  : ${minAgeHours} jam\n`);

  await connectWithRetry();

  const referenced = await collectReferencedPaths();
  console.log(`Berkas dirujuk database : ${referenced.size}`);

  const stored = await listAllObjects(supabase);
  console.log(`Objek di bucket         : ${stored.length}`);

  const cutoff = new Date(Date.now() - minAgeHours * 60 * 60 * 1000);

  const orphans: StoredObject[] = [];
  let tooYoung = 0;

  for (const object of stored) {
    if (referenced.has(object.path)) continue;

    // Tanpa createdAt, usianya tidak bisa dipastikan. Diperlakukan sebagai
    // masih muda supaya tidak terhapus atas dasar tebakan.
    if (!object.createdAt || object.createdAt > cutoff) {
      tooYoung++;
      continue;
    }

    orphans.push(object);
  }

  const totalSize = orphans.reduce((sum, o) => sum + (o.size ?? 0), 0);

  console.log(`Yatim tapi masih baru   : ${tooYoung} (dilewati)`);
  console.log(
    `Yatim & layak disapu    : ${orphans.length} (${formatSize(totalSize)})\n`,
  );

  if (orphans.length === 0) {
    console.log('Tidak ada yang perlu disapu.');
    return;
  }

  for (const orphan of orphans) {
    const size = orphan.size !== null ? formatSize(orphan.size) : '?';
    const when = orphan.createdAt?.toISOString().slice(0, 10) ?? '?';
    console.log(`  - ${orphan.path}  (${size}, ${when})`);
  }

  if (!doDelete) {
    console.log(
      '\nTidak ada yang dihapus. Ulangi dengan --delete bila daftar di atas sudah benar.',
    );
    return;
  }

  // Supabase membatasi jumlah path per panggilan remove, jadi dipotong.
  const BATCH = 100;
  let removed = 0;

  for (let i = 0; i < orphans.length; i += BATCH) {
    const batch = orphans.slice(i, i + BATCH).map((o) => o.path);
    const { error } = await supabase.from(BUCKET).remove(batch);

    if (error) {
      console.error(`\nGagal menghapus sebagian berkas: ${error.message}`);
      continue;
    }

    removed += batch.length;
  }

  console.log(`\nSelesai. ${removed} dari ${orphans.length} berkas dihapus.`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
