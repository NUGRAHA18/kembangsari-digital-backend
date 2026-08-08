# Panduan Deploy ke Render.com (Gratis)

## Prasyarat
1. Akun GitHub (untuk menyimpan kode)
2. Akun Render.com (daftar gratis di https://render.com)
3. Project Supabase yang sudah punya bucket publik `kembangsari-media`
   (dipakai untuk upload gambar)

## Langkah Deployment

### 1. Push ke GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/USERNAME/kembangsari-backend.git
git push -u origin main
```

### 2. Deploy ke Render (Auto via Blueprint)

#### Opsi A: Deploy dengan render.yaml (Rekomendasi)
1. Login ke [Render Dashboard](https://dashboard.render.com)
2. Klik **"New +"** → **"Blueprint"**
3. Connect GitHub repository
4. Render akan otomatis membaca `render.yaml` dan membuat:
   - Web Service (backend)
   - PostgreSQL Database
5. Render akan meminta nilai untuk variabel bertanda `sync: false`.
   Isi sesuai [tabel di bawah](#3-environment-variables).
6. Klik **"Apply"**

#### Opsi B: Deploy Manual
1. Login ke [Render Dashboard](https://dashboard.render.com)
2. Klik **"New +"** → **"Web Service"**
3. Connect GitHub repository
4. Isi konfigurasi:
   - **Name**: `kembangsari-backend`
   - **Environment**: `Docker`
   - **Plan**: `Free`
   - **Health Check Path**: `/api/v1/health`
5. Klik **"Advanced"** → **"Add Environment Variable"**
6. Tambahkan seluruh variabel di tabel berikut
7. Klik **"Create Web Service"**

### 3. Environment Variables

| Variabel | Wajib | Keterangan |
|---|---|---|
| `DATABASE_URL` | ya | Connection string PostgreSQL yang dipakai aplikasi |
| `DIRECT_URL` | ya | Koneksi langsung untuk migrasi (bukan lewat pooler) |
| `JWT_SECRET` | ya | String acak panjang. Blueprint membuatkannya otomatis |
| `JWT_EXPIRES_IN` | — | Bawaan `1d` |
| `CORS_ORIGINS` | ya | Domain frontend, pisahkan dengan koma. **Tanpa ini aplikasi jatuh ke `http://localhost:3001` dan frontend production akan diblokir CORS** |
| `SUPABASE_URL` | ya | `https://<project-ref>.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | ya | Rahasia. Tanpa ini seluruh endpoint `/upload` menolak permintaan |
| `SUPABASE_STORAGE_BUCKET` | — | Bawaan `kembangsari-media` |
| `RUN_SEED` | — | Set `true` **hanya pada deploy pertama**, lihat langkah 4 |
| `NODE_ENV` | — | `production` |
| `PORT` | — | Bawaan `3000` |

### 4. Migration & Seed

Migrasi berjalan otomatis. `docker-entrypoint.sh` menjalankan
`prisma migrate deploy` setiap kali container start, sebelum aplikasi menyala.

Seed **tidak** berjalan otomatis. Tanpa seed, tabel `User` kosong dan tidak
ada yang bisa login. Render free tier tidak menyediakan Shell, jadi seed
dikendalikan lewat environment variable:

1. Set `RUN_SEED=true` di Dashboard Render
2. Deploy / restart service
3. Periksa log — akan muncul `🌱 RUN_SEED=true — menjalankan seed data...`
4. Setelah berhasil, **kembalikan `RUN_SEED=false`** agar boot berikutnya
   tidak menjalankan seed lagi

Seed bersifat idempoten (semuanya `upsert`), jadi tidak akan menghasilkan
data ganda kalau terlanjur berjalan dua kali.

Alternatif dari mesin lokal, dengan `DATABASE_URL` diarahkan ke database
production:
```bash
npx prisma migrate deploy
npm run seed
```

### 5. Akses API
- **Base URL**: `https://kembangsari-backend.onrender.com`
- **Swagger Docs**: `https://kembangsari-backend.onrender.com/docs`
- **Health Check**: `https://kembangsari-backend.onrender.com/api/v1/health`

Seluruh endpoint memakai prefix `/api` dan versioning URI, sehingga bentuk
lengkapnya adalah `/api/v1/<resource>`. Swagger UI di `/docs` adalah
pengecualian — ia tidak memakai prefix.

### 6. Login Admin
- **Email**: `admin@kembangsari.id`
- **Password**: `admin123`

Ganti password ini segera setelah deploy pertama.

## Hak Akses

Ada dua peran, dibedakan oleh kolom `role` di tabel `User`:

| Aksi | ADMIN | EDITOR |
|---|:---:|:---:|
| Membaca endpoint publik | ✅ | ✅ |
| Membuat & mengubah konten | ✅ | ✅ |
| Upload & hapus berkas (`/upload`) | ✅ | ✅ |
| **Menghapus record** (`DELETE`) | ✅ | ❌ |
| **Mengubah pengaturan situs** (`PATCH /settings/:key`) | ✅ | ❌ |

EDITOR yang mencoba aksi khusus ADMIN mendapat `403` dengan pesan yang
menyebutkan peran yang dibutuhkan.

## Pemeliharaan

### Menyapu berkas yatim
Berkas yang tertinggal di bucket karena kegagalan penghapusan (tercatat
sebagai `warn` di log) bisa disapu berkala:

```bash
npm run sweep:orphans                          # laporan saja, tidak menghapus
npm run sweep:orphans -- --delete              # benar-benar menghapus
npm run sweep:orphans -- --delete --min-age-hours=1
```

Bawaannya hanya melaporkan. Berkas yang lebih muda dari 24 jam dilewati,
karena bisa jadi sedang menunggu formulir yang belum disimpan.

## Catatan Penting
- **Free tier Render** akan "sleep" setelah 15 menit tidak ada request
- Untuk menjaga tetap aktif, bisa setup cron job ping setiap 10 menit
  (gunakan [cron-job.org](https://cron-job.org) gratis) ke
  `/api/v1/health`
- Connection pooler Supabase kadang menolak koneksi pertama setelah idle.
  `PrismaService` sudah mencoba ulang sampai 5 kali sebelum menyerah, jadi
  container tidak mati hanya karena kebetulan menjadi pembuka koneksi
- Database free tier maksimal 1GB storage
- Untuk production, upgrade ke paid plan ($7/bulan)

## Struktur File Deployment
```
kembangsari-backend/
├── Dockerfile              # Docker build configuration
├── docker-entrypoint.sh    # Migrasi (+ seed opsional) lalu start
├── render.yaml             # Render Blueprint (auto-deploy)
├── .env.example            # Contoh environment variables
├── DEPLOY.md               # Panduan deploy (file ini)
├── prisma/
│   ├── schema.prisma       # Database schema
│   ├── migrations/         # Riwayat migrasi
│   └── seed.ts             # Seed data
└── src/
    └── scripts/
        └── sweep-orphan-files.ts   # Pemeliharaan berkas storage
```
