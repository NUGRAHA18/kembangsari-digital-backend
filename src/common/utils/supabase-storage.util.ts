import { StorageClient } from '@supabase/storage-js';

/**
 * Pembuat klien penyimpanan Supabase, dipakai bersama oleh UploadService dan
 * skrip penyapu berkas yatim.
 *
 * Sengaja memakai `StorageClient` dari `@supabase/storage-js`, BUKAN
 * `createClient` dari `@supabase/supabase-js`. Alasannya bukan soal ukuran
 * bundle:
 *
 * `createClient` membangun Auth, Realtime, PostgREST, dan Functions
 * sekaligus, dan konstruktor Realtime menuntut adanya `WebSocket` global.
 * Node 20 — yang dipakai container produksi — belum punya itu; Node 22 baru
 * punya. Akibatnya `createClient` melempar
 *
 *   "Node.js detected but native WebSocket not found."
 *
 * di produksi sementara di komputer pengembang (Node 22) tidak pernah
 * terjadi. Aplikasi ini tidak pernah memakai Realtime sama sekali, jadi
 * bergantung pada versi Node hanya untuk memuaskan subsistem yang tidak
 * dipakai adalah kerapuhan yang tidak perlu ditanggung.
 *
 * `StorageClient` hanya butuh `fetch`, dan itu ada di Node 18 ke atas.
 */
export function createStorageClient(
  url: string,
  serviceKey: string,
): StorageClient {
  return new StorageClient(`${stripTrailingSlash(url)}/storage/v1`, {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
  });
}

/**
 * Bersihkan nilai environment sebelum dipakai.
 *
 * Panel environment milik Render (dan sebagian besar penyedia lain)
 * menyimpan apa adanya, termasuk tanda kutip. `.env.example` dulu menulis
 * nilainya di dalam tanda kutip karena dotenv memang membuangnya, jadi
 * menyalin baris dari sana ke panel Render menghasilkan nilai yang berisi
 * `"` di kedua ujungnya. Spasi tersisa dari salin-tempel diperlakukan sama.
 */
export function readEnvValue(raw: string | undefined): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;

  const unquoted = trimmed.replace(/^['"]|['"]$/g, '').trim();
  return unquoted || undefined;
}

/**
 * Lengkapi skema yang hilang. Yang disalin pengelola dari dashboard Supabase
 * kadang berupa "abcd.supabase.co" saja, dan menolaknya karena itu tidak
 * menolong siapa pun.
 */
export function normalizeSupabaseUrl(url: string): string {
  const withScheme = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  return stripTrailingSlash(withScheme);
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}
