# Panduan Deploy ke Render.com

Backend ini dideploy sebagai **Docker web service** di Render, dengan
**database dan storage tetap di Supabase**. Render hanya menjalankan
aplikasinya; tidak ada database yang dibuat di Render.

Alasannya: data sudah ada di Supabase, Storage juga di project yang sama,
jadi hanya satu layanan data yang perlu diurus — dan Postgres gratis di
Render punya masa berlaku terbatas lalu dihapus.

## Prasyarat

1. Akun GitHub, repo ini sudah ter-push
2. Akun Render.com
3. Project Supabase yang sudah berisi:
   - database Postgres dengan migrasi terpasang
   - bucket publik `kembangsari-media`
4. Connection string Supabase, dua-duanya:
   - **pooler** (port `6543`, akhiri `?pgbouncer=true`) → untuk `DATABASE_URL`
   - **direct** (port `5432`) → untuk `DIRECT_URL`

   Ambil di Supabase Dashboard → **Connect** → **ORMs / Prisma**.

## 1. Push ke GitHub

```bash
git push origin main
```

Render membaca kode dari GitHub, bukan dari mesin lokal. Perubahan yang
belum di-push tidak akan ikut terdeploy.

## 2. Buat Web Service

### Opsi A: Blueprint (rekomendasi)

1. Login ke [Render Dashboard](https://dashboard.render.com)
2. **"New +"** → **"Blueprint"**
3. Connect repository ini
4. Render membaca `render.yaml` dan menyiapkan satu Web Service
5. Render meminta nilai untuk setiap variabel bertanda `sync: false` —
   isi sesuai [tabel di bawah](#3-environment-variables)
6. **"Apply"**

### Opsi B: Manual

1. **"New +"** → **"Web Service"**
2. Connect repository ini
3. Isi konfigurasi:
   - **Name**: `kembangsari-backend`
   - **Language / Runtime**: `Docker`
   - **Region**: `Singapore`
   - **Plan**: `Free`
   - **Health Check Path**: `/api/v1/health`
4. **"Advanced"** → tambahkan seluruh variabel di tabel berikut
5. **"Create Web Service"**

## 3. Environment Variables

| Variabel | Wajib | Nilai |
|---|---|---|
| `DATABASE_URL` | ya | Connection string **pooler** Supabase, port `6543`, diakhiri `?pgbouncer=true` |
| `DIRECT_URL` | ya | Connection string **direct** Supabase, port `5432`. Dipakai `prisma migrate deploy` |
| `JWT_SECRET` | ya | String acak panjang. Blueprint membuatkannya otomatis |
| `JWT_EXPIRES_IN` | — | Bawaan `1d` |
| `CORS_ORIGINS` | ya | Domain frontend, pisahkan koma. **Tanpa ini aplikasi jatuh ke `http://localhost:3001` dan frontend production diblokir CORS** |
| `SUPABASE_URL` | ya | `https://<project-ref>.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | ya | Rahasia — melewati semua Row Level Security. Tanpa ini seluruh `/upload` menolak permintaan |
| `SUPABASE_STORAGE_BUCKET` | — | Bawaan `kembangsari-media` |
| `RUN_SEED` | — | Biarkan `false`. Lihat catatan di bawah |
| `NODE_ENV` | — | `production` |
| `PORT` | — | Bawaan `3000` |

Kalau domain frontend belum ada saat deploy pertama, isi `CORS_ORIGINS`
sementara dengan `http://localhost:3001`, lalu perbarui begitu domainnya
final. Mengubahnya memicu redeploy otomatis.

## 4. Migration & Seed

**Migrasi berjalan otomatis.** `docker-entrypoint.sh` menjalankan
`prisma migrate deploy` setiap container start, sebelum aplikasi menyala.
Karena database Supabase sudah punya migrasi terpasang, langkah ini tidak
mengubah apa pun — ia hanya memastikan skema selaras.

⚠️ **Migrasi `20260819000000_drop_house_and_add_marker_icon` menghapus data,
bukan hanya struktur.** Ia men-drop tabel `House`, `Family`, dan `Resident`
beserta seluruh isinya — pendataan rumah warga per rumah dibatalkan atas
pertimbangan privasi. Tidak ada jalan kembali lewat migrasi balik; kalau isi
tabel itu masih ingin disimpan di luar sistem, ambil cadangannya dari
Supabase **sebelum** deploy yang membawa migrasi ini.

Foto rumah di bucket tidak ikut terhapus oleh migrasi. Setelah deploy,
jalankan penyapuan dari mesin lokal:

```bash
npm run sweep:orphans              # laporan dulu, baca daftarnya
npm run sweep:orphans -- --delete  # baru hapus
```

**Seed tidak perlu dijalankan.** Database Supabase sudah berisi data hasil
seed, termasuk user admin. Biarkan `RUN_SEED=false`.

`RUN_SEED=true` hanya dibutuhkan bila suatu saat menunjuk database baru yang
kosong. Caranya: set `true`, deploy, tunggu log `🌱 RUN_SEED=true`, lalu
kembalikan ke `false`. Seed idempoten, tapi menjalankannya tiap boot
memperlambat start.

## 5. Verifikasi setelah deploy

Ganti `<url>` dengan URL service dari Render.

```bash
curl <url>/api/v1/health
# {"success":true,"message":"Kembangsari Digital Backend is running",...}

curl <url>/api/v1/news/published
# {"data":[...],"meta":{"total":...}}
```

- **Swagger Docs**: `<url>/docs`
- **Health Check**: `<url>/api/v1/health`

Seluruh endpoint memakai prefix `/api` dan versioning URI, jadi bentuk
lengkapnya `/api/v1/<resource>`. Swagger UI di `/docs` adalah pengecualian —
ia tidak memakai prefix.

Uji CORS dari domain frontend, bukan dari terminal: `curl` tidak mengirim
header `Origin`, sehingga salah konfigurasi CORS tidak akan terlihat.

## 6. Amankan akun admin

Seed membuat `admin@kembangsari.id` / `admin123`. **Ganti segera setelah
deploy pertama.**

Backend sengaja tidak punya endpoint registrasi atau ganti password, jadi
pengelolaan user dilakukan lewat script, dijalankan dari mesin lokal dengan
`DATABASE_URL` yang mengarah ke database production:

```bash
# Ganti password admin
npm run user:set -- --email=admin@kembangsari.id --password=PasswordBaruYangPanjang

# Buat user EDITOR
npm run user:set -- --email=editor@kembangsari.id \
                    --password=RahasiaEditor123 \
                    --name="Editor Padukuhan" \
                    --role=EDITOR
```

Email yang sudah ada diperbarui, yang belum ada dibuat. Field yang tidak
dikirim tidak ikut berubah, sehingga mengganti password tidak menimpa nama
atau peran.

## Hak Akses

Dua peran, dibedakan oleh kolom `role` di tabel `User`:

| Aksi | ADMIN | EDITOR |
|---|:---:|:---:|
| Membaca endpoint publik | ✅ | ✅ |
| Membaca daftar bertoken (termasuk draf) | ✅ | ✅ |
| Membuat & mengubah konten | ✅ | ✅ |
| Upload & hapus berkas (`/upload`) | ✅ | ✅ |
| **Menghapus record** (`DELETE`) | ✅ | ❌ |
| **Mengubah pengaturan situs** (`PATCH /settings/:key`) | ✅ | ❌ |

EDITOR yang mencoba aksi khusus ADMIN mendapat `403` — bukan `401` — dengan
pesan yang menyebutkan peran yang dibutuhkan.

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

- **Free tier Render "sleep"** setelah 15 menit tanpa request. Permintaan
  pertama setelah tidur butuh puluhan detik. Untuk menjaga tetap hidup,
  setup cron ping tiap 10 menit ke `/api/v1/health`
  (misalnya [cron-job.org](https://cron-job.org), gratis)
- **Connection pooler Supabase kadang menolak koneksi pertama** setelah
  idle. Terukur di repo ini: 1 dari 6 percobaan gagal lalu percobaan
  berikutnya langsung berhasil. `PrismaService` mencoba ulang sampai 5 kali,
  jadi container tidak mati hanya karena kebetulan menjadi pembuka koneksi
- **Build pertama lama** (5–10 menit) karena Docker build dari nol. Deploy
  berikutnya lebih cepat berkat layer cache
- Kalau build gagal, baca **Logs** → tab **Build**; kalau container mati
  setelah build sukses, baca tab **Deploy** — biasanya environment variable
  yang belum diisi

## Struktur File Deployment

```
kembangsari-backend/
├── Dockerfile              # Build dua tahap: builder + production
├── .dockerignore           # Cegah node_modules lokal & .env masuk image
├── docker-entrypoint.sh    # Migrasi (+ seed opsional) lalu start
├── render.yaml             # Render Blueprint
├── .env.example            # Contoh environment variables
├── DEPLOY.md               # Panduan deploy (berkas ini)
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
└── src/
    └── scripts/
        ├── set-user.ts             # Kelola user & password
        └── sweep-orphan-files.ts   # Pemeliharaan berkas storage
```
