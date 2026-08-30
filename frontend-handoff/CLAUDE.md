# Kembangsari Digital — Frontend

Portal informasi publik Padukuhan Kembangsari, Kalurahan Banjararum, Kapanewon Kalibawang, Kulon Progo, DIY.

Repo ini **hanya frontend**. Backend (NestJS + Prisma + Supabase) berada di repository terpisah dan sudah selesai — jangan mengubahnya dari sini, dan jangan berasumsi bisa menambah endpoint baru.

## Stack

- **Next.js (App Router)** + TypeScript
- **Tailwind CSS** untuk styling
- Konsumsi REST API, tanpa database sendiri

Next.js dipilih karena portal ini butuh SEO yang baik untuk halaman berita dan profil. Gunakan Server Component untuk halaman publik yang membaca data, dan Client Component hanya bila memang butuh interaksi (peta, form, menu mobile).

## Menjalankan

```bash
npm run dev      # WAJIB di port 3001, lihat di bawah
```

⚠️ **Backend memakai port 3000.** Next.js juga default 3000, jadi harus digeser:

```json
{ "scripts": { "dev": "next dev -p 3001" } }
```

Backend dijalankan terpisah dari foldernya sendiri (`npm run start:dev`). Kalau backend mati, semua request gagal — itu normal, bukan bug frontend.

## Konfigurasi

```bash
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
```

Jangan pernah menulis base URL langsung di kode. Backend akan pindah ke Render/Railway nanti, dan saat itu hanya baris ini yang berubah.

Frontend **tidak boleh** menyimpan kredensial Supabase apa pun. Semua akses data lewat backend.

## Aturan yang tidak bisa ditawar

### 1. Mobile-first, selalu

Warga mengakses portal ini hampir seluruhnya dari ponsel.

- Gaya dasar (tanpa prefix breakpoint) **adalah** tampilan mobile
- Naikkan dengan `md:` / `lg:` yang bersifat `min-width`
- **Jangan** memakai `max-*:` sebagai mekanisme utama — kalau menulis itu, urutan berpikirnya terbalik
- Uji di lebar **320px**, tidak boleh ada scroll horizontal
- Target sentuh minimal **44×44px**
- Teks isi dan input minimal **16px** (di bawah itu iOS zoom otomatis saat input difokuskan)

```tsx
// Benar: 1 kolom di ponsel, naik bertahap
<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
```

### 2. Tiga bentuk respons API — jangan disamaratakan

**Endpoint list** mengembalikan `{ data, meta }`:

```ts
const res = await fetch(`${API}/news?page=1&limit=9`);
const { data, meta } = await res.json();   // data adalah array
```

**Endpoint detail** mengembalikan objek tunggal.

**Sebagian endpoint mengembalikan array polos** — membaca `.data` di sini menghasilkan `undefined`:

```
GET /maps/marker/active            GET /profile
GET /maps/category                 GET /settings
GET /maps/icon                     GET /umkm/image/umkm/:id
GET /news/category/all             GET /potential/image/potential/:id
```

`/maps/marker/active` sengaja tidak dipaginasi karena peta harus menggambar semua pin sekaligus.

### 3. Gambar adalah URL, bukan berkas

Field `thumbnail`, `image`, dan `url` berisi string URL. Untuk mengunggah, prosesnya dua langkah: `POST /upload` → dapat `url` → simpan `url` itu ke record.

Saat mengirim `FormData`, **jangan** menyetel header `Content-Type` — browser perlu menuliskannya sendiri lengkap dengan boundary.

Penghapusan berkas **bukan tugas frontend**. Backend membuang objek di bucket bersamaan dengan record-nya, dan juga saat sebuah gambar diganti. `DELETE /upload` hanya untuk berkas yang terlanjur terunggah lalu batal dipakai.

### 4. Semua tanggal adalah string ISO

`createdAt`, `startDate`, `date`, dan sejenisnya bertipe `string`, bukan `Date`. Bungkus sendiri kalau perlu diolah.

### 5. Saringan status ada di daftar bertoken

Endpoint list bertoken menerima saringan status: `?published=` untuk `/news` dan `/monography`, `?isActive=` untuk `/announcement`, `/umkm`, `/potential`, dan `/maps/marker`. Tidak dikirim berarti "semua".

Untuk angka semacam "berapa berita yang masih draf", kirim saringannya lalu baca `meta.total` — jangan mengunduh seluruh data untuk menghitung sendiri:

```ts
const res = await fetch(`${API}/news?published=false&limit=1`, { headers });
const { meta } = await res.json();
const jumlahDraf = meta.total;
```

`/maps/marker` juga menerima `?categoryId=`, sehingga saringan kategori bisa digabung dengan saringan status. Endpoint terpisah `/maps/marker/category/:id` masih ada, tapi tidak lagi dibutuhkan dashboard.

Saringan status **hanya** ada di daftar bertoken. Mengirimnya ke endpoint publik pasangannya (`/news/published`, `/umkm/active`, …) dijawab `400`.

### 6. Gambar utama dijaga backend

Untuk gambar UMKM dan potensi, `isPrimary` diurus backend dalam satu transaksi: gambar pertama otomatis menjadi utama, menandai yang baru melepas yang lama, dan menghapus gambar utama mengangkat gambar berikutnya. Selama sebuah record punya gambar, tepat satu di antaranya utama.

Jangan menambal ini dari frontend dengan rentetan permintaan berurutan — cukup satu permintaan.

### 7. Program KKN sudah tidak ada

Endpoint `/kkn/*` dihapus (404), tabel `KKNProgram`/`KKNActivity` di-drop beserta isinya, dan `kkn` bukan lagi folder unggahan yang sah. Dokumentasi kegiatan mahasiswa tayang lewat **Berita** dan **Galeri** — jangan membuat halaman atau tipe yang mengandaikan modul KKN, dan jangan meminta backend menghidupkannya kembali.

### 8. Peta adalah peta titik penting, bukan peta rumah warga

Peta digital menampilkan **titik yang layak jadi informasi publik**: rumah dukuh, rumah RT/RW (sebagai alamat layanan), UMKM, gang/jalan, poskamling, sekolah, tempat ibadah, makam pahlawan, fasilitas umum.

Rumah warga per rumah beserta penghuninya **tidak ada** di API ini. Endpoint `/house` dan tabel House/Family/Resident sudah dihapus atas pertimbangan privasi — backend tidak menyimpan nama, tahun lahir, jenis kelamin, hubungan keluarga, maupun nomor Kartu Keluarga siapa pun. Jangan membuat halaman atau tipe yang mengandaikannya, dan jangan meminta backend menambahkannya kembali.

Dua hal yang mudah salah:

**Ikon.** `GET /maps/icon` adalah katalog ikon yang sah (nama Material Symbols, sudah dikelompokkan untuk pemilih ikon). Nilai `icon` di luar katalog dijawab `400`. Saat menggambar pin:

```ts
const ikon = marker.icon ?? marker.category?.icon ?? 'place';
```

**Detail titik dibuka di dalam jendela peta**, bukan di halaman terpisah — popup di desktop, bottom sheet di ponsel. `GET /maps/marker/active` sudah membawa deskripsi, alamat, telepon, foto, ikon, dan `category` lengkap untuk setiap titik, jadi klik pin **tidak** boleh memicu `GET /maps/marker/:id`.

### 9. Ada dua peran, dan EDITOR tidak boleh menghapus

Respons login mengembalikan `user.role`, bernilai `'ADMIN'` atau `'EDITOR'`.

| Aksi | ADMIN | EDITOR |
|---|:---:|:---:|
| Membuat & mengubah konten | ✅ | ✅ |
| Upload & hapus berkas (`/upload`) | ✅ | ✅ |
| `DELETE` record apa pun | ✅ | ❌ |
| `PATCH /settings/:key` | ✅ | ❌ |

EDITOR yang menembak endpoint khusus ADMIN mendapat **`403`**, bukan `401`.
Bedanya penting: `401` berarti token kedaluwarsa dan harus diarahkan ke
login, sedangkan `403` berarti tokennya masih sah — mengarahkan ke login
justru membingungkan karena login ulang tidak mengubah apa pun.

Simpan `role` saat login, lalu sembunyikan atau matikan tombol hapus untuk
EDITOR. Perlakukan itu sebagai kenyamanan, bukan pengaman: backend tetap
menolak sendiri kalau tombolnya ditembus.

## Referensi di repo ini

| Berkas | Isi |
|--------|-----|
| `PERUBAHAN-PETA-FRONTEND.md` | **Baca lebih dulu.** Daftar kerja penyesuaian peta digital: 18 berkas rumah warga yang harus dihapus, layer rumah di komponen peta, pemilih ikon baru |
| `PERUBAHAN-HAPUS-KKN-FRONTEND.md` | **Baca sesudahnya.** Daftar kerja penghapusan Program KKN: 16 berkas yang dihapus, 13 berkas yang perlu disunting |
| `FRONTEND_GUIDE.md` | Panduan lengkap: kontrak API, resep komponen per halaman, detail pedoman mobile-first |
| `types/api.ts` | Tipe TypeScript semua model — **pakai ini, jangan tulis ulang atau menebak nama field** |
| `openapi.json` | Kontrak API lengkap, bisa dibaca tanpa menjalankan backend |

`openapi.json` memuat skema badan permintaan **dan** skema respons untuk setiap endpoint, lengkap dengan keterangan dan contoh per properti. Ia dihasilkan langsung dari kode backend, jadi kalau isinya berbeda dari `types/api.ts` yang disusun manual, yang benar adalah `openapi.json`.

Kalau butuh tahu bentuk data suatu endpoint, baca `types/api.ts` lebih dulu sebelum menebak. Kalau backend sedang jalan, Swagger tersedia di http://localhost:3000/docs.

## Konvensi

- Bahasa antarmuka: **Indonesia**. Nama variabel dan fungsi: Inggris.
- Setiap daftar wajib punya tiga keadaan: memuat, galat, dan kosong.
- Semua `<img>` wajib punya `alt` bermakna; gambar di bawah lipatan pakai `loading="lazy"`.
- Error `400` bisa mengirim `message` berupa **string atau array string** — tangani keduanya.
- `401` berarti token kedaluwarsa → arahkan ke login.
- `403` berarti token sah tapi perannya kurang → tampilkan pesan dari
  `message`, **jangan** arahkan ke login.

## Yang belum diputuskan

- **Identitas visual** (warna, font, logo) belum ditentukan. Tanya dulu sebelum memilih palet sendiri.
- Struktur halaman admin belum dirancang; fokuskan halaman publik lebih dulu.
