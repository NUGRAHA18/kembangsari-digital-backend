# 🎨 Pedoman Pengembangan Frontend

Panduan untuk membangun frontend Portal Padukuhan Kembangsari yang mengonsumsi backend ini.

> **Prinsip utama dokumen ini: kerjakan tampilan mobile lebih dulu, baru naikkan ke desktop.** Alasannya ada di [bagian 5](#5-pedoman-styling-mobile-first).

---

## Daftar Isi

1. [Arsitektur Dua Repository](#1-arsitektur-dua-repository)
2. [Menjalankan Backend & Frontend Berdampingan](#2-menjalankan-backend--frontend-berdampingan)
3. [Kontrak API](#3-kontrak-api)
4. [Peta Halaman ke Endpoint](#4-peta-halaman-ke-endpoint)
5. [Pedoman Styling Mobile-First](#5-pedoman-styling-mobile-first)
6. [Resep Komponen per Halaman](#6-resep-komponen-per-halaman)
7. [Checklist Sebelum Dianggap Selesai](#7-checklist-sebelum-dianggap-selesai)

---

## 1. Arsitektur Dua Repository

```
kembangsari-digital-backend/     ← repo ini (NestJS + Prisma + Supabase)
kembangsari-digital-frontend/    ← repo terpisah
```

Keduanya **tidak saling tahu di level Git**. Komunikasi hanya lewat HTTP. Backend tidak menyajikan halaman apa pun — ia murni penyedia data JSON.

Database (Supabase Postgres) dan penyimpanan gambar (Supabase Storage) sudah berada di cloud, jadi tidak perlu memasang Postgres di laptop.

---

## 2. Menjalankan Backend & Frontend Berdampingan

Dua terminal, dua folder:

```bash
# Terminal 1 — backend
cd kembangsari-digital-backend
npm run start:dev          # http://localhost:3000

# Terminal 2 — frontend
cd kembangsari-digital-frontend
npm run dev                # port lain, lihat catatan di bawah
```

### ⚠️ Bentrok port dengan Next.js

Backend memakai **port 3000**. Next.js juga default ke 3000. Kalau memakai Next.js, geser frontend-nya:

```bash
next dev -p 3001
```

Atau permanen di `package.json` frontend:

```json
{ "scripts": { "dev": "next dev -p 3001" } }
```

Vite (React/Vue/Svelte) default ke **5173**, jadi aman tanpa pengaturan apa pun.

### Variabel lingkungan frontend

Simpan base URL di env, jangan ditulis langsung di kode — nanti saat backend naik ke Render/Railway cukup ganti satu baris.

```bash
# .env.local (Next.js)
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1

# .env (Vite)
VITE_API_URL=http://localhost:3000/api/v1
```

Jangan lupa masukkan `.env.local` / `.env` ke `.gitignore` frontend.

### CORS

Backend hanya mengizinkan origin yang terdaftar di variabel `CORS_ORIGINS`. Nilai bawaan `http://localhost:3001`; isi `.env` backend bila frontend Anda jalan di port lain, contohnya:

```env
CORS_ORIGINS="http://localhost:3001,http://localhost:5173"
```

Untuk production, daftarkan domain frontend beserta domain preview-nya, dipisahkan koma. Origin yang tidak terdaftar tidak akan menerima header `Access-Control-Allow-Origin` sehingga ditolak browser.

---

## 3. Kontrak API

### Base URL & versi

```
http://localhost:3000/api/v1
```

Semua endpoint memakai prefix `/api` dan versi `/v1`. Dokumentasi interaktif tersedia di **http://localhost:3000/docs** (Swagger) — buka ini saat butuh detail field.

### Tiga bentuk respons

Penting dipahami sejak awal, karena tidak seragam **dengan sengaja**:

**A. Endpoint list → objek `{ data, meta }`**

```json
{
  "data": [ { "id": "...", "title": "..." } ],
  "meta": {
    "total": 12,
    "page": 2,
    "limit": 5,
    "lastPage": 3,
    "hasNextPage": true,
    "hasPrevPage": true
  }
}
```

**B. Endpoint detail → objek tunggal**

```json
{ "id": "cms3f4...", "title": "Gotong Royong Bersih Padukuhan", "content": "..." }
```

**C. Beberapa endpoint tetap array polos** — ini bukan kelalaian:

| Endpoint | Alasan tetap array |
|----------|--------------------|
| `GET /maps/marker/active` | Peta harus menggambar **semua** pin sekaligus, bukan 10 per halaman |
| `GET /news/category/all` | Daftar kategori pendek dan dipakai untuk mengisi dropdown |
| `GET /maps/category` | Sama seperti di atas |
| `GET /profile` | Halaman profil jumlahnya tetap sedikit (sejarah, visi-misi, struktur) |
| `GET /settings` | Pasangan key-value pengaturan situs |
| `GET /umkm/image/umkm/:id` | Gambar milik satu UMKM, jumlahnya sedikit |
| `GET /potential/image/potential/:id` | Sama seperti di atas |

Saran: bungkus pemanggilan API dalam satu modul (`lib/api.ts`) supaya perbedaan ini ditangani di satu tempat, bukan tersebar di komponen.

### Pagination & pencarian

Berlaku untuk semua endpoint bentuk **A**:

| Parameter | Default | Batas | Keterangan |
|-----------|---------|-------|------------|
| `page` | `1` | min 1 | Halaman yang diminta |
| `limit` | `10` | maks 100 | Data per halaman |
| `search` | – | – | Pencarian bebas, tidak peka huruf besar/kecil |

```
GET /api/v1/news?page=2&limit=6&search=sampah
GET /api/v1/umkm?search=bambu
```

Melebihi batas akan ditolak: `?limit=999` → **400** dengan pesan `limit maksimal 100`.

Field yang dicari berbeda per modul — News mencari di `title` & `content`, UMKM di `name`, `description`, & `address`. Monography menerima `page` & `limit` tapi mengabaikan `search` karena tidak punya kolom teks.

### Autentikasi

Hanya dashboard admin yang butuh login. Halaman publik tidak perlu token sama sekali.

```js
// 1. Login
const res = await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
const { accessToken, user } = await res.json();

// 2. Sertakan di request berikutnya
await fetch(`${API}/news`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  },
  body: JSON.stringify(payload),
});
```

Token berlaku **7 hari** (`JWT_EXPIRES_IN=7d`). Akun seed: `admin@kembangsari.id` / `admin123`.

> **Catatan keamanan:** menyimpan token di `localStorage` membuatnya terbaca oleh skrip mana pun yang berhasil masuk ke halaman (XSS). Untuk portal desa dengan satu-dua admin ini umumnya diterima, tapi kalau ingin lebih aman gunakan cookie `httpOnly` — itu memerlukan penyesuaian di backend, diskusikan dulu sebelum memilih.

### Upload gambar

Semua field gambar di API (`thumbnail`, `image`, `url`) berisi **string URL**, bukan berkas. Alurnya dua langkah:

```js
// Langkah 1 — unggah, dapatkan URL
const form = new FormData();
form.append('file', fileDariInput);

const res = await fetch(`${API}/upload?folder=berita`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}` },  // JANGAN set Content-Type
  body: form,
});
const { url } = await res.json();

// Langkah 2 — simpan URL-nya ke record
await fetch(`${API}/news`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify({ title, content, thumbnail: url, categoryId }),
});
```

> Jangan menyetel header `Content-Type` saat mengirim `FormData`. Browser perlu menuliskannya sendiri lengkap dengan `boundary`; kalau ditimpa manual, request akan gagal.

**Batasan yang perlu divalidasi juga di sisi frontend** (biar pengguna dapat pesan cepat, tidak menunggu round-trip):

- Format: `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/avif`
- Ukuran maksimal **5 MB** per berkas
- Maksimal **10 berkas** pada `/upload/multiple` (field bernama `files`)
- `folder` harus salah satu dari: `berita`, `galeri`, `umkm`, `potensi`, `kkn`, `peta`, `profil`, `pengaturan`, `umum`

Gambar di-cache CDN selama 1 tahun. Karena nama berkasnya UUID, satu URL selalu memetakan ke isi yang sama — aman untuk di-cache agresif. Konsekuensinya, gambar yang dihapus masih bisa diakses lewat URL persisnya selama beberapa waktu.

### Kode status

| Kode | Arti | Yang perlu ditampilkan |
|------|------|------------------------|
| `200` / `201` | Sukses | – |
| `400` | Validasi gagal | Tampilkan `message` dari respons (bisa berupa array string) |
| `401` | Token tidak ada/kedaluwarsa | Arahkan ke halaman login |
| `404` | Data tidak ditemukan | Halaman "tidak ditemukan" |
| `409` | Duplikat (slug/nama unik) | "Nama tersebut sudah dipakai" |
| `413` | Berkas > 5 MB | "Ukuran gambar melebihi 5 MB" |
| `503` | Storage belum dikonfigurasi | Pesan teknis, tampilkan apa adanya ke admin |

Bentuk error konsisten:

```json
{ "message": "Berita tidak ditemukan", "error": "Not Found", "statusCode": 404 }
```

Untuk error validasi, `message` berupa **array**:

```json
{ "message": ["limit maksimal 100"], "error": "Bad Request", "statusCode": 400 }
```

Tangani kedua bentuk itu di satu helper.

---

## 4. Peta Halaman ke Endpoint

### Halaman publik

| Halaman | Endpoint |
|---------|----------|
| Beranda | `GET /announcement/active?limit=3`, `GET /news/published?limit=6`, `GET /agenda/upcoming?limit=4`, `GET /gallery/item/featured?limit=8`, `GET /settings` |
| Daftar berita | `GET /news/published?page=1&limit=9`, `GET /news/category/all` |
| Filter kategori berita | `GET /news/published?categoryId=<id kategori>` |
| Detail berita | `GET /news/:slug` |
| Profil padukuhan | `GET /profile`, `GET /profile/:slug` |
| Agenda | `GET /agenda?page=1`, `GET /agenda/upcoming` |
| Detail agenda | `GET /agenda/:slug` (menerima cuid juga) |
| Pengumuman | `GET /announcement/active` |
| Monografi | `GET /monography/published`, `GET /monography/year/:year` |
| Peta digital | `GET /maps/marker/active` (array polos), `GET /maps/category` |
| Galeri | `GET /gallery/album`, `GET /gallery/album/:slug` |
| UMKM | `GET /umkm/active?page=1`, `GET /umkm/:slug` |
| Potensi | `GET /potential/active?page=1`, `GET /potential/:slug` |
| Filter kategori potensi | `GET /potential/active?category=PERTANIAN` |
| Program KKN | `GET /kkn/program/active`, `GET /kkn/program/:slug`, `GET /kkn/activity/program/:programId` |

### Dashboard admin (perlu token)

Pola seragam untuk setiap modul: `POST` untuk membuat, `PATCH /:id` untuk mengubah, `DELETE /:id` untuk menghapus.

Untuk daftar di admin gunakan endpoint yang **tanpa** akhiran `active`/`published` agar draf ikut terlihat — misalnya `GET /umkm` alih-alih `GET /umkm/active`. Endpoint versi lengkap ini **wajib membawa token**; tanpa token jawabannya `401`:

`GET /news`, `/announcement`, `/monography`, `/umkm`, `/potential`, `/kkn/program`, `/maps/marker`.

### Data tersembunyi tidak lagi bocor ke publik

Endpoint detail menyesuaikan diri dengan ada tidaknya token. Tanpa token, record yang `isActive: false` / `isPublished: false` / `published: false` dijawab `404` seolah tidak ada — termasuk lewat tebakan slug. Dengan token, record yang sama terbaca `200` sehingga admin tetap bisa mengeditnya.

Berlaku untuk `GET /news/:slug`, `/umkm/:slug`, `/potential/:slug`, `/kkn/program/:slug`, `/announcement/:id`, `/monography/:id`, `/monography/year/:year`, `/maps/marker/:id`, `/maps/marker/category/:categoryId`, dan `/kkn/program/sub/:subProgram`.

### Parameter query yang salah kini ditolak

`ValidationPipe` memakai `forbidNonWhitelisted`, jadi parameter di luar kontrak dijawab `400` (`"property kategori should not exist"`) alih-alih diabaikan diam-diam. Kalau sebuah filter terasa tidak berfungsi, sekarang backend akan bilang — periksa nama parameternya.

### Rate limit

Batas umum 100 permintaan per menit per IP; `POST /auth/login` dibatasi 5 per menit. Melewati batas menghasilkan `429`.

---

## 5. Pedoman Styling Mobile-First

### Kenapa mobile lebih dulu

Portal padukuhan diakses warga **hampir seluruhnya dari ponsel**, sering dengan sinyal seadanya. Kalau desain dikerjakan dari desktop lalu "dikecilkan", hasil di ponsel hampir selalu jadi kompromi: teks kekecilan, tombol terlalu rapat, gambar kebesaran.

Ada alasan teknis juga: media query `min-width` bersifat **menambah**. Gaya dasar ditulis untuk layar sempit, lalu ditambahkan hanya saat layar melebar. Ponsel tidak pernah mengunduh dan mengevaluasi aturan khusus desktop.

### Aturan inti

> **Gaya dasar (tanpa media query) = tampilan mobile. Semua media query memakai `min-width`, tidak pernah `max-width`.**

```css
/* ✅ BENAR — mobile-first */
.kartu-berita {
  display: grid;
  grid-template-columns: 1fr;   /* mobile: satu kolom */
  gap: 1rem;
}

@media (min-width: 768px) {
  .kartu-berita { grid-template-columns: repeat(2, 1fr); }
}

@media (min-width: 1024px) {
  .kartu-berita { grid-template-columns: repeat(3, 1fr); }
}
```

```css
/* ❌ SALAH — desktop-first, hindari */
.kartu-berita { grid-template-columns: repeat(3, 1fr); }

@media (max-width: 1023px) { .kartu-berita { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 767px)  { .kartu-berita { grid-template-columns: 1fr; } }
```

Kalau memakai **Tailwind**, aturan ini sudah jadi bawaan: kelas tanpa prefix berlaku untuk semua ukuran, prefix `md:` / `lg:` adalah `min-width`.

```html
<!-- ✅ Mobile 1 kolom → tablet 2 → desktop 3 -->
<div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
```

Anggap `sm:`, `md:`, `lg:` sebagai "mulai dari lebar ini". Kalau menemukan diri menulis `max-md:`, hampir pasti urutan berpikirnya terbalik.

### Breakpoint

Ikuti default Tailwind agar tidak perlu menghafal dua sistem:

| Nama | Lebar minimum | Perangkat |
|------|---------------|-----------|
| *(dasar)* | 0 | **Ponsel — tulis di sini lebih dulu** |
| `sm` | 640px | Ponsel besar / ponsel lanskap |
| `md` | 768px | Tablet |
| `lg` | 1024px | Laptop |
| `xl` | 1280px | Desktop |

Untuk portal ini, **`md` dan `lg` yang paling banyak dipakai**. Jangan memaksakan penyesuaian di setiap breakpoint kalau memang tidak berubah.

### Lebar uji minimum

Uji di **320px** (iPhone SE). Kalau tampilan aman di 320px, hampir semua ponsel aman. Di Chrome DevTools, aktifkan device toolbar dan setel lebar ke 320.

Tidak boleh ada **scroll horizontal** di lebar berapa pun. Penyebab paling sering: gambar tanpa `max-width`, tabel lebar, dan teks panjang tanpa spasi (URL).

```css
img, video { max-width: 100%; height: auto; }
```

### Target sentuh

Elemen yang bisa diketuk minimal **44×44px**. Jari bukan kursor.

```css
.tombol, .nav a {
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  padding: 0.75rem 1rem;
}
```

Beri jarak minimal 8px antar tautan yang berdekatan agar tidak salah ketuk.

### Tipografi

Ukuran dasar **16px** — jangan lebih kecil untuk teks isi. Di iOS, input dengan `font-size` di bawah 16px memicu zoom otomatis saat difokuskan, dan itu mengganggu.

```css
:root {
  --teks-dasar: 1rem;      /* 16px */
  --teks-kecil: 0.875rem;  /* 14px — hanya untuk keterangan/metadata */
  --judul-h1: 1.75rem;     /* mobile */
  --judul-h2: 1.375rem;
}

@media (min-width: 1024px) {
  :root {
    --judul-h1: 2.5rem;    /* desktop boleh lebih besar */
    --judul-h2: 1.875rem;
  }
}
```

Batasi lebar baris teks isi ke **65–75 karakter** supaya nyaman dibaca:

```css
.isi-artikel { max-width: 68ch; }
```

Di mobile lebar layar sudah membatasi sendiri, jadi aturan ini praktis hanya berpengaruh di desktop — dan di situlah ia penting.

### Gambar

Backend mengembalikan URL apa adanya tanpa varian ukuran. Supaya ponsel tidak mengunduh gambar 1200px untuk ditampilkan selebar 360px:

- Kompres gambar **sebelum** diunggah lewat dashboard admin (idealnya WebP, lebar maksimal 1600px)
- Pakai `loading="lazy"` untuk semua gambar di bawah lipatan layar
- Sediakan `width` dan `height` (atau `aspect-ratio`) agar layout tidak melompat saat gambar selesai dimuat

```html
<img
  src={berita.thumbnail}
  alt={berita.title}
  loading="lazy"
  class="aspect-[3/2] w-full rounded-lg object-cover"
/>
```

`object-cover` penting: rasio gambar dari admin tidak akan seragam, dan tanpa ini kartu akan berantakan.

Selalu isi `alt` yang bermakna — ini soal aksesibilitas sekaligus SEO.

### Navigasi

Ini komponen yang paling berbeda antara mobile dan desktop:

- **Mobile:** tombol hamburger yang membuka menu (drawer atau overlay penuh). Sembunyikan menu horizontal.
- **Desktop (`lg` ke atas):** menu horizontal, sembunyikan hamburger.

```html
<!-- Tailwind -->
<button class="lg:hidden" aria-label="Buka menu" aria-expanded="false">☰</button>
<nav class="hidden lg:flex lg:gap-6">
  <a href="/berita">Berita</a>
  <a href="/agenda">Agenda</a>
</nav>
```

Pastikan menu bisa ditutup dengan tombol Esc dan fokus keyboard tidak "bocor" ke belakang overlay.

### Tabel — masalah khusus mobile

Data monografi berbentuk tabel dan **tabel adalah musuh layar sempit**. Dua pendekatan yang bisa dipakai:

**Opsi A — bungkus dengan scroll horizontal** (cepat, cocok untuk tabel angka):

```html
<div class="overflow-x-auto">
  <table class="min-w-[600px] w-full">...</table>
</div>
```

Yang menggulir adalah pembungkusnya, **bukan halaman**. Beri petunjuk visual (bayangan tepi) agar pengguna sadar tabelnya bisa digeser.

**Opsi B — ubah jadi kartu di mobile** (lebih ramah, cocok untuk data sedikit kolom):

```html
<!-- mobile: daftar kartu key-value -->
<div class="lg:hidden">
  <div class="rounded border p-4">
    <div class="flex justify-between"><span>Total Penduduk</span><b>514</b></div>
    <div class="flex justify-between"><span>Laki-laki</span><b>259</b></div>
  </div>
</div>

<!-- desktop: tabel biasa -->
<table class="hidden lg:table w-full">...</table>
```

Untuk monografi, **Opsi B lebih baik** karena datanya dibaca warga awam, bukan dianalisis berdampingan.

### Peta

Peta butuh perlakuan khusus karena tingginya tidak bisa mengikuti isi:

- **Mobile:** peta selebar layar dengan tinggi tetap (sekitar `60vh`), daftar lokasi ditempatkan **di bawah** peta
- **Desktop:** peta dan daftar berdampingan (misalnya peta 2/3, daftar 1/3 yang bisa digulir sendiri)

Ingat `GET /maps/marker/active` mengembalikan **array polos** — jangan cari `.data` di situ.

Hati-hati dengan gestur: peta yang menangkap scroll akan menjebak pengguna saat menggulir halaman di ponsel. Sebagian besar pustaka peta punya opsi untuk hanya mengaktifkan zoom setelah peta diketuk.

---

## 6. Resep Komponen per Halaman

### Daftar berita

```
Mobile   : 1 kolom, kartu bertumpuk, gambar di atas judul
Tablet   : 2 kolom
Desktop  : 3 kolom
```

Untuk pagination: di mobile tombol **"Muat lebih banyak"** lebih nyaman daripada nomor halaman (target sentuh kecil dan berdempetan). Di desktop, nomor halaman membantu orientasi. Keduanya memakai `meta` yang sama:

```js
const bisaLanjut = data.meta.hasNextPage;
const halamanTerakhir = data.meta.lastPage;
```

### Galeri

```
Mobile   : 2 kolom rapat (gap kecil), rasio 1:1
Tablet   : 3 kolom
Desktop  : 4 kolom
```

Galeri adalah tempat foto paling banyak — `loading="lazy"` wajib di sini. Kalau memakai lightbox, pastikan bisa ditutup dengan swipe ke bawah di mobile, bukan hanya tombol × kecil di pojok.

### Kartu UMKM / Potensi

```
Mobile   : 1 kolom, gambar utama + nama + deskripsi singkat
Tablet   : 2 kolom
Desktop  : 3 kolom
```

Gambar utama ada di `images` dengan `isPrimary: true`. Endpoint `/umkm/active` sudah menyaring hanya gambar primer, jadi `images[0]` aman dipakai.

Tombol WhatsApp sangat berguna di mobile:

```js
const waLink = `https://wa.me/${umkm.whatsapp}`;  // format: 6281234567890
```

### Detail berita / potensi

```
Mobile   : satu kolom penuh, padding samping 16px
Desktop  : isi max-width 68ch di tengah, sidebar opsional
```

Jangan biarkan teks menempel ke tepi layar di mobile — beri `padding` horizontal minimal `1rem`.

### Status kosong dan memuat

Data seed saat ini sudah terisi, tapi di produksi bisa saja kosong. Setiap daftar perlu tiga keadaan:

```jsx
if (memuat)  return <Skeleton />;
if (galat)   return <PesanGalat pesan={galat} />;
if (!data.data.length) return <p>Belum ada berita untuk saat ini.</p>;
```

Skeleton lebih baik daripada spinner untuk daftar — pengguna melihat bentuk halaman lebih dulu, terasa lebih cepat.

---

## 7. Checklist Sebelum Dianggap Selesai

**Mobile-first**
- [ ] Tidak ada media query `max-width` sebagai mekanisme utama
- [ ] Diuji pada lebar **320px** tanpa scroll horizontal
- [ ] Semua target sentuh ≥ 44×44px
- [ ] Teks isi ≥ 16px, input ≥ 16px (mencegah zoom otomatis iOS)
- [ ] Navigasi punya bentuk berbeda untuk mobile (hamburger) dan desktop (horizontal)
- [ ] Tabel monografi tidak memaksa halaman menggulir ke samping

**Integrasi API**
- [ ] Base URL diambil dari environment variable, bukan ditulis di kode
- [ ] Endpoint list membaca `response.data`, bukan `response` langsung
- [ ] Endpoint array polos (`/maps/marker/active`, `/settings`, dll.) **tidak** dibaca sebagai `.data`
- [ ] Error 400 menangani `message` berbentuk array maupun string
- [ ] 401 mengarahkan ke login
- [ ] Upload memvalidasi format & ukuran sebelum mengirim
- [ ] `Content-Type` **tidak** diset manual saat mengirim `FormData`

**Kualitas**
- [ ] Semua `<img>` punya `alt` yang bermakna
- [ ] Gambar di bawah lipatan memakai `loading="lazy"`
- [ ] Setiap daftar punya keadaan memuat, galat, dan kosong
- [ ] Kontras teks memadai (rasio minimal 4.5:1 untuk teks normal)
- [ ] Bisa dinavigasi dengan keyboard (Tab, Enter, Esc)

---

## Referensi Cepat

| Kebutuhan | Tempat |
|-----------|--------|
| Detail field setiap endpoint | http://localhost:3000/docs (Swagger) |
| Contoh request lengkap | `API_TESTING.md` di repo ini |
| Skema database | `prisma/schema.prisma` |
| Pekerjaan backend yang tersisa | `TODO.md` |
