# 🏡 Kembangsari Digital — Backend

REST API untuk Portal Informasi Padukuhan Kembangsari, Kalurahan Banjararum, Kapanewon Kalibawang, Kabupaten Kulon Progo.

Dibangun dengan **NestJS 11**, **Prisma 6**, dan **PostgreSQL** (Supabase).

---

## Dokumentasi

| Dokumen | Untuk siapa |
|---------|-------------|
| **[FRONTEND_GUIDE.md](FRONTEND_GUIDE.md)** | Developer frontend — kontrak API, alur upload, dan pedoman styling mobile-first |
| **[API_TESTING.md](API_TESTING.md)** | Siapa pun yang menguji API lewat Postman |
| **[DEPLOY.md](DEPLOY.md)** | Panduan deploy ke Render |
| **[TODO.md](TODO.md)** | Status pekerjaan dan yang masih tersisa |
| **http://localhost:3000/docs** | Swagger — referensi endpoint interaktif (server harus jalan) |

---

## Menjalankan di Lokal

### 1. Prasyarat

- Node.js 20 atau lebih baru
- Akun Supabase (gratis) untuk database dan penyimpanan gambar

### 2. Pasang dependensi

```bash
npm install
```

### 3. Siapkan environment

```bash
cp .env.example .env
```

Isi `.env` dengan nilai milikmu:

| Variabel | Keterangan |
|----------|------------|
| `DATABASE_URL` | Connection string Supabase (pooler, port 6543) |
| `DIRECT_URL` | Connection string langsung (port 5432), dipakai saat migrasi |
| `JWT_SECRET` | String acak panjang untuk menandatangani token |
| `JWT_EXPIRES_IN` | Masa berlaku token, misalnya `7d` |
| `SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key — **rahasia**, jangan pernah dipakai di frontend |
| `SUPABASE_STORAGE_BUCKET` | Nama bucket, default `kembangsari-media` |

> `.env` sudah masuk `.gitignore`. Jangan pernah meng-commit berkas ini.

Untuk fitur upload, buat bucket di **Supabase Dashboard → Storage** dengan opsi **Public bucket** aktif. Selama `SUPABASE_SERVICE_ROLE_KEY` kosong, seluruh API tetap berjalan normal — hanya endpoint upload yang membalas `503`.

### 4. Siapkan database

```bash
npx prisma migrate deploy   # jalankan migrasi
npm run seed                # isi data contoh
```

Seed bersifat **idempoten** — aman dijalankan berulang tanpa menghasilkan duplikat.

### 5. Jalankan

```bash
npm run start:dev           # mode pengembangan, auto-reload
```

API tersedia di **http://localhost:3000/api/v1**, Swagger di **http://localhost:3000/docs**.

Akun admin dari seed: `admin@kembangsari.id` / `admin123`

---

## Perintah yang Tersedia

```bash
npm run start:dev      # jalankan dengan auto-reload
npm run build          # kompilasi ke dist/
npm run start:prod     # jalankan hasil build
npm run seed           # isi data contoh
npm run lint           # periksa dan perbaiki gaya kode
npm test               # jalankan unit test
```

---

## Struktur Proyek

```
src/
├── auth/              # login JWT dan guard
├── common/
│   ├── dto/           # PaginationQueryDto (dipakai bersama)
│   ├── filters/       # penerjemah error Prisma ke kode HTTP
│   └── utils/         # helper pagination
├── modules/
│   ├── health/        # cek status
│   ├── profile/       # profil padukuhan
│   ├── news/          # berita + kategori
│   ├── agenda/        # agenda kegiatan
│   ├── announcement/  # pengumuman
│   ├── monography/    # statistik penduduk
│   ├── maps/          # peta digital: kategori + penanda
│   ├── gallery/       # album + item galeri
│   ├── umkm/          # UMKM + gambar
│   ├── potential/     # potensi padukuhan + gambar
│   ├── kkn/           # program KKN + kegiatan
│   ├── settings/      # pengaturan situs (key-value)
│   └── upload/        # unggah gambar ke Supabase Storage
├── prisma/            # koneksi database
└── main.ts            # titik masuk aplikasi

prisma/
├── schema.prisma      # skema database
├── migrations/        # riwayat migrasi
└── seed.ts            # data contoh
```

---

## Catatan Penting

**Bentuk respons endpoint list.** Endpoint daftar mengembalikan `{ data, meta }`, bukan array polos. Beberapa endpoint sengaja dikecualikan — misalnya `/maps/marker/active` yang harus mengirim semua pin sekaligus. Rinciannya ada di [FRONTEND_GUIDE.md](FRONTEND_GUIDE.md#3-kontrak-api).

**CORS masih terbuka.** `app.enableCors()` di `src/main.ts` mengizinkan semua origin agar praktis saat pengembangan lokal. Ini **harus** dipersempit ke domain frontend sebelum production.

**`prisma/` dikecualikan dari kompilasi.** Lihat `tsconfig.build.json`. Kalau `prisma/seed.ts` ikut dikompilasi, hasil build bergeser dari `dist/main.js` ke `dist/src/main.js` dan membuat `start:prod` serta Docker gagal — meskipun `nest build` tetap berhasil.
