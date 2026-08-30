# Cara Memakai Paket Ini

Salin **seluruh isi folder ini** ke root repository frontend:

```
kembangsari-digital-frontend/
├── CLAUDE.md                     ← dimuat otomatis oleh Claude Code tiap sesi
├── FRONTEND_GUIDE.md             ← panduan lengkap, dirujuk dari CLAUDE.md
├── FITUR-KELOLA-PENGELOLA.md     ← lima endpoint /user, halaman kelola admin
├── PERUBAHAN-PETA-FRONTEND.md    ← daftar kerja peta digital, KERJAKAN DULU
├── PERUBAHAN-HAPUS-KKN-FRONTEND.md ← daftar kerja penghapusan Program KKN
├── openapi.json                  ← kontrak API, tidak perlu backend hidup
└── types/
    └── api.ts                    ← tipe TypeScript semua model
```

⚠️ **Mulai dari `PERUBAHAN-PETA-FRONTEND.md`, lalu
`PERUBAHAN-HAPUS-KKN-FRONTEND.md`.** Fitur rumah warga dan Program KKN
dihapus dari backend, dan frontend sudah terlanjur membangun halaman
keduanya — kedua berkas itu berisi daftar berkas yang harus dihapus dan
diubah, disusun dari pembacaan langsung isi repo frontend.

Jangan salin berkas `BACA-DULU.md` ini.

## Kenapa CLAUDE.md penting

Claude Code memuat `CLAUDE.md` di root project **secara otomatis setiap sesi**.
Berkas lain baru terbaca kalau diminta. Itu sebabnya konteks paling penting
ditaruh di `CLAUDE.md`, dan detail panjang dipisah ke `FRONTEND_GUIDE.md`.

## Sebelum mulai

1. Backend harus jalan di port 3000: `npm run start:dev` dari repo backend
2. Frontend digeser ke port 3001 agar tidak bentrok
3. Buat `.env.local` berisi `NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1`

## Kalau skema backend berubah

`types/api.ts` dan `openapi.json` mencerminkan kondisi backend per
29 Agustus 2026: penyesuaian peta digital (endpoint `/house` dihapus, katalog
ikon `GET /maps/icon` ditambahkan) pada 19 Agustus, lalu penghapusan seluruh
endpoint `/kkn/*` pada 29 Agustus.

`openapi.json` dihasilkan dari kode backend dengan `npm run openapi` di repo
backend — tanpa perlu database, Supabase, atau server yang menyala. Jalankan
itu setiap kali skema berubah, lalu salin berkasnya ke sini. Alternatifnya,
saat backend hidup, ambil dari `http://localhost:3000/docs-json`.

`types/api.ts` masih disusun manual, jadi ia yang paling mungkin tertinggal.
Kalau keduanya berbeda, percayai `openapi.json`.
