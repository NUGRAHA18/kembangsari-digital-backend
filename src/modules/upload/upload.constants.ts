/** Ukuran maksimal satu berkas: 5 MB. */
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

/** Jumlah maksimal berkas untuk endpoint upload ganda. */
export const MAX_FILES_PER_REQUEST = 10;

/** Hanya format gambar yang bisa ditampilkan langsung oleh browser. */
export const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
] as const;

/**
 * Folder yang boleh dipakai di dalam bucket. Dibatasi agar nama folder
 * tidak dipakai untuk menaruh berkas di lokasi sembarang.
 */
export const ALLOWED_FOLDERS = [
  'berita',
  'galeri',
  'umkm',
  'potensi',
  'kkn',
  'peta',
  'profil',
  'pengaturan',
  'rumah',
  'umum',
] as const;

export const DEFAULT_FOLDER = 'umum';
