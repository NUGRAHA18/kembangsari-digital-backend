# Laporan Perbaikan Backend — Putaran Kedua

Disusun setelah **seluruh modul dashboard admin** selesai dibangun (8 Agustus 2026):
berita, kategori, agenda, pengumuman, galeri, UMKM, potensi, program KKN, peta,
monografi, profil, pengaturan, dan halaman QR Code.

Laporan pertama (`LAPORAN-BACKEND.md`) disusun setelah halaman publik selesai dan
seluruh butirnya sudah dikerjakan — terima kasih, jawabannya ada di
`JAWABAN-LAPORAN-BACKEND.md`. Putaran ini menemukan hal-hal yang memang baru terlihat
setelah ada yang **menulis** data, bukan sekadar membacanya.

> **Perbedaan penting dari laporan pertama.** Laporan pertama seluruhnya diverifikasi
> terhadap backend yang berjalan. Putaran ini **tidak**: dashboard dibangun dengan
> backend mati, jadi butir-butirnya dipisah tegas menjadi **Temuan** (terbukti dari
> `openapi.json` atau `prisma/schema.prisma`, bisa Anda periksa sendiri tanpa
> menjalankan apa pun) dan **Pertanyaan** (asumsi yang kami pakai di kode dan perlu
> Anda konfirmasi). Mohon jangan membaca bagian Pertanyaan sebagai tuduhan bug.

---

## Ringkasan

| Kode | Butir | Jenis | Tingkat |
|------|-------|-------|---------|
| A-1 | `openapi.json` tidak memuat satu pun skema respons, dan 32 dari 35 DTO permintaan kosong | Temuan | **Wajib** |
| B-1 | `GET /maps/category` tidak menyertakan `_count`, satu-satunya kategori yang tidak | Temuan | Perlu |
| B-2 | Endpoint list admin tidak punya saringan status (draf/aktif) | Temuan | Perlu |
| B-3 | `isPrimary` gambar tidak dijaga backend | Temuan | Perlu |
| B-4 | Menghapus record meninggalkan berkasnya di bucket | Temuan | Sebaiknya |
| B-5 | `/maps/marker/category/:id` dan `/kkn/program/sub/:sub` tidak bisa dipakai dashboard | Temuan | Sebaiknya |
| C-1 | Bentuk body `PATCH /settings/:key` | Pertanyaan | **Perlu jawaban** |
| C-2 | Key pengaturan baru tidak bisa dibuat dari API | Pertanyaan | Perlu jawaban |
| C-3 | `employmentData: null` diterima? | Pertanyaan | Perlu jawaban |
| C-4 | `year` monografi unik? | Pertanyaan | Perlu jawaban |
| C-5 | Menghapus `KKNProgram` berantai ke kegiatannya? | Pertanyaan | Perlu jawaban |
| C-6 | `Profile` dibaca dengan slug tetapi ditulis dengan id | Pertanyaan | Sebaiknya |

---

# A. Wajib diperbaiki

## A-1. `openapi.json` nyaris tidak memuat kontrak apa pun

**Masalah.** Berkas `openapi.json` ada di repo frontend justru supaya kontrak API bisa
dibaca tanpa menjalankan backend — itu kesepakatan yang tertulis di `CLAUDE.md` kami.
Tetapi isinya hampir kosong pada bagian yang paling dibutuhkan.

**Bukti** (dijalankan atas `openapi.json` yang ada di repo, tanpa backend):

```bash
node -e "
const o=require('./openapi.json');
let ada=0, tidak=0;
for(const v of Object.values(o.paths)) for(const op of Object.values(v))
  for(const r of Object.values(op.responses||{})) r.content ? ada++ : tidak++;
console.log('respons dengan skema:', ada, '| tanpa skema:', tidak);
"
# respons dengan skema: 0 | tanpa skema: 100
```

Seluruh **100** respons tidak punya skema. Untuk badan permintaan, dari 35 DTO yang
dirujuk `paths`, **32 di antaranya berisi `{"type":"object","properties":{}}`** —
termasuk `CreateNewsDto`, `UpdateMarkerDto`, `CreatePopulationStatDto`, dan
`UpdateSettingDto`. Hanya `DeleteFileDto` yang benar-benar lengkap; `CreateAgendaDto`
dan `UpdateAgendaDto` pun cuma mendokumentasikan satu properti (`slug`).

**Dampak.** Seluruh dashboard ditulis dengan menebak bentuk badan permintaan dari
`prisma/schema.prisma` dan dari `types/api.ts` yang kami pelihara manual. Kalau ada satu
kolom yang namanya berbeda atau satu validasi yang tidak kami duga, kesalahannya baru
ketahuan saat pengelola menekan tombol simpan — bukan saat kode ditulis. Butir C-1
sampai C-5 di bawah ini seluruhnya adalah akibat langsung dari kekosongan ini.

**Usulan.** Tambahkan `@ApiProperty()` pada setiap properti DTO, dan `@ApiOkResponse({
type: ... })` pada controller. `DeleteFileDto` sudah menjadi contoh yang bagus —
lengkap dengan `description` dan `example`:

```json
{"path":{"type":"string",
 "description":"Path objek di dalam bucket, atau URL publik lengkap yang dikembalikan saat upload",
 "example":"berita/6f1c2f4e-1f0a-4c33-9c2f-2f1c2f4e1f0a.webp"}}
```

Kalau menambahkan dekorator ke semua DTO terlalu banyak sekaligus, urutan yang paling
menolong kami: `Setting` → `PopulationStat` → `Marker`/`MapCategory` → sisanya.

---

# B. Diperlukan agar dashboard bekerja wajar

## B-1. `GET /maps/category` tidak menyertakan `_count`

**Masalah.** Setiap model lain yang punya anak menyertakan `_count`, dan frontend
memakainya untuk mematikan tombol hapus sebelum pengelola menekannya. `MapCategory`
satu-satunya yang tidak — padahal `MapMarker.categoryId` relasi wajib, persis seperti
`News.categoryId`.

Yang sudah menyertakan `_count` (dari `types/api.ts` kami, hasil pengamatan respons):

| Model | Isi |
|-------|-----|
| `Category` (berita) | `_count.news` |
| `GalleryAlbum` | `_count.items` |
| `UMKM` | `_count.images` |
| `Potential` | `_count.images` |
| `KKNProgram` | `_count.activities` |
| **`MapCategory`** | **tidak ada** |

**Dampak.** Untuk mengetahui apakah sebuah kategori peta masih dipakai, dashboard
terpaksa mengunduh **seluruh** marker lintas halaman (`getEveryMarker` di
`services/maps.ts`) hanya untuk menghitungnya. Padahal informasi itu sudah ada di sisi
Anda dan tinggal ikut dikirim. Tanpa itu, satu-satunya alternatif adalah membiarkan
pengelola menekan hapus lalu menerima pesan "Referensi data tidak valid" dari database —
kalimat yang tidak menjelaskan apa pun kepada perangkat padukuhan.

**Usulan.** Sertakan `_count: { markers: number }` pada `GET /maps/category` dan
`GET /maps/category/:id`, sama seperti kategori berita.

## B-2. Endpoint list admin tidak punya saringan status

**Masalah.** Tidak satu pun endpoint list menerima parameter status. Dari
`openapi.json`:

```
/api/v1/news        | page, limit, search, categoryId
/api/v1/monography  | page, limit, search
/api/v1/umkm        | page, limit, search
/api/v1/maps/marker | page, limit, search
/api/v1/kkn/program | page, limit, search
```

**Dampak.** Halaman ringkasan dashboard ingin menampilkan "berapa berita yang masih
draf". Satu-satunya cara mendapatkannya sekarang adalah mengunduh seluruh berita lalu
menghitungnya di frontend — untuk satu angka. Kami memilih tidak melakukannya, dan
angka yang tampil sekarang dibatasi pada lima baris terakhir saja, dengan keterangan
apa adanya kepada pengelola. Hal yang sama berlaku untuk "berapa UMKM yang
disembunyikan" dan "berapa tahun monografi yang belum terbit".

**Usulan.** Tambahkan parameter opsional pada endpoint list bertoken:
`published` untuk `/news` dan `/monography` (`isPublished`), `isActive` untuk
`/announcement`, `/umkm`, `/potential`, `/kkn/program`, dan `/maps/marker`. Nilai yang
tidak dikirim berarti "semua", seperti sekarang.

## B-3. `isPrimary` gambar tidak dijaga backend

**Masalah.** `POST`/`PATCH` gambar UMKM dan potensi menyimpan `isPrimary` apa adanya.
Tidak ada yang melepas penanda lama, sehingga dua gambar bisa sama-sama bertanda utama.

**Dampak.** Kartu daftar akan menampilkan salah satunya secara acak. Yang menjaganya
sekarang frontend: gambar pertama otomatis jadi utama, menandai yang baru melepas yang
lama **satu per satu**, dan menghapus gambar utama mengangkat sisa yang pertama sebagai
gantinya. Untuk album berisi delapan foto, mengganti gambar utama berarti sampai
sembilan permintaan berurutan — di jaringan padukuhan itu terasa. Lebih buruk lagi,
penjagaan ini tidak atomik: kalau pengelola menutup tab di tengah jalan, datanya
tertinggal dalam keadaan tanpa gambar utama sama sekali.

**Usulan.** Saat sebuah gambar disimpan dengan `isPrimary: true`, lepas penanda itu
dari gambar lain milik record yang sama dalam satu transaksi. Kalau ini masuk, kami
hapus penjagaan di frontend.

## B-4. Menghapus record meninggalkan berkasnya di bucket

**Masalah.** Menghapus berita, UMKM, potensi, atau album hanya membuang barisnya di
database. Berkas gambarnya tetap tinggal di bucket tanpa ada lagi yang merujuknya.

**Dampak.** Bucket akan terus tumbuh oleh berkas yatim yang tidak pernah bisa dilihat
siapa pun. Untuk portal padukuhan yang isinya foto kegiatan, ini persoalan biaya
penyimpanan yang menumpuk pelan-pelan.

**Catatan.** `DELETE /upload` sudah menerima **URL publik lengkap**, bukan hanya path
di dalam bucket — itu terbaca jelas di `DeleteFileDto`. Artinya frontend sebenarnya
bisa membersihkannya sendiri dari kolom `thumbnail`/`image`/`url` yang tersimpan.
Kami sengaja belum melakukannya karena penghapusan berkas yang gagal di tengah jalan
akan menyisakan record yang sudah hilang tetapi berkasnya masih ada, atau sebaliknya —
dan yang bisa membungkus keduanya dalam satu transaksi hanya backend.

**Usulan.** Hapus berkasnya berbarengan dengan record-nya di sisi backend. Kalau
diputuskan tetap menjadi tugas frontend, beri tahu kami — kami akan mengerjakannya,
dengan konsekuensi di atas.

## B-5. Endpoint saringan yang tidak bisa dipakai dashboard

**Masalah.** `GET /maps/marker/category/:categoryId` dan
`GET /kkn/program/sub/:subProgram` adalah satu-satunya cara menyaring per kategori,
tetapi keduanya tidak terdokumentasi apakah ikut menyembunyikan record nonaktif.
Untuk `/kkn/program/sub/:subProgram`, jawaban laporan pertama menyebut ia menyaring
yang aktif saja.

**Dampak.** Justru record yang disembunyikan yang paling perlu dicari pengelola —
itulah yang sedang ia siapkan. Karena tidak bisa dipastikan, daftar peta dan daftar
program KKN di dashboard **dibiarkan tanpa saringan kategori sama sekali**.

**Usulan.** Selesai dengan sendirinya kalau B-2 dikerjakan: saringan kategori cukup
menjadi parameter query pada endpoint list utama (`?categoryId=`, `?subProgram=`),
sehingga endpoint terpisah itu tidak lagi dibutuhkan dashboard.

---

# C. Pertanyaan — asumsi yang kami pakai di kode

Setiap butir di bawah ini **sudah tertulis di kode frontend** dengan asumsi tertentu.
Kalau asumsinya salah, sebutkan saja yang benar; perubahannya di sisi kami kecil.

## C-1. Bentuk body `PATCH /settings/:key`

Kami mengirim:

```json
{ "value": "Kembangsari Digital" }
```

`UpdateSettingDto` kosong di `openapi.json` (lihat A-1), jadi ini murni tebakan dari
kolom `value` pada model `Setting`. **Benar begitu?** Kalau yang diminta
`{ key, value }` atau bentuk lain, tolong sebutkan.

## C-2. Key pengaturan baru tidak bisa dibuat dari API

Yang tersedia hanya `PATCH /settings/:key` — tidak ada `POST` maupun `DELETE`. Kami
menyimpulkan daftar key bersifat tetap dan berasal dari seed, lalu menyusun form
pengaturan mengikuti 17 key di `SettingKey`.

**Dua pertanyaan:**
1. `PATCH` pada key yang belum ada — apakah dibuatkan (upsert) atau dijawab `404`?
   Kami mengasumsikan `404` dan menerjemahkannya menjadi pesan "mintakan penambahannya
   ke tim backend" kepada pengelola.
2. Kalau nanti perangkat padukuhan ingin menambah key sendiri (misalnya
   `tiktok`), apakah rencananya lewat seed baru?

## C-3. `employmentData: null` diterima?

Saat pengelola mengosongkan **semua** kolom mata pencaharian, kami mengirim
`employmentData: null` — mengikuti pola "kolom opsional yang dikosongkan dikirim
`null`, bukan dihilangkan" yang Anda konfirmasi di laporan pertama. Untuk kolom JSON
ini kami berasumsi `@IsOptional()` melewatkan `null` dengan cara yang sama seperti pada
kolom string. **Benar?** Kalau `null` ditolak, sebutkan bentuk yang diterima untuk
"tidak ada data pekerjaan sama sekali" — objek kosong `{}` juga tidak sama artinya bagi
kami, karena kunci yang hilang berarti *tidak didata*, bukan nol.

## C-4. `year` monografi unik?

Kami mengasumsikan satu tahun hanya boleh punya satu baris, dan menerjemahkan `409`
menjadi "Data tahun itu sudah ada. Ubah data tahun tersebut, atau pakai tahun lain."
Kalau sebenarnya tidak unik, tolong beri tahu — halaman publik memilih data dengan
`years.find(...)` dan akan diam-diam menampilkan salah satu saja.

## C-5. Menghapus `KKNProgram` berantai ke kegiatannya?

`KKNActivity.programId` relasi wajib, tetapi tidak ada catatan apakah penghapusan
program menghapus kegiatannya seperti yang terjadi pada gambar UMKM.

Karena dua kemungkinannya sama-sama buruk kalau ditebak — galat "Referensi data tidak
valid" yang tidak menjelaskan apa pun, atau seluruh dokumentasi kegiatan lenyap tanpa
diminta — frontend **memblokir penghapusan program selama masih punya kegiatan**.
Kalau ternyata backend memang cascade, kami longgarkan menjadi peringatan berisi jumlah
kegiatannya, seperti halaman hapus UMKM.

## C-6. `Profile` dibaca dengan slug tetapi ditulis dengan id

`GET /profile/:slug`, sedangkan `PATCH /profile/:id` dan `DELETE /profile/:id`. Ini
satu-satunya modul dengan dua jenis penanda; modul lain konsisten. Bukan masalah besar —
form profil kami membawa `id` sebagai input tersembunyi — tetapi kalau `PATCH` dan
`DELETE` bisa ikut menerima slug, satu sumber kebingungan hilang.

---

# Catatan yang bukan permintaan

- **CORS tidak menghalangi kami.** Seluruh permintaan ke backend berasal dari server
  Next.js (Server Component dan Server Action), bukan dari browser warga — jadi
  `CORS_ORIGINS` hanya berpengaruh pada Swagger dan pengujian manual di browser. Tetap
  perlu diisi domain produksi nanti, tetapi tidak memblokir pengujian kami sekarang.
- **Rate limit `5/menit` untuk `POST /auth/login` sudah ditangani** sebagai pesan
  tersendiri di form masuk, bukan galat mentah.
- **Token disimpan di cookie `httpOnly`** yang diset Next.js. Tidak ada perubahan yang
  kami minta di sisi Anda untuk ini; disebutkan hanya supaya Anda tahu token tidak
  pernah tersentuh JavaScript browser.
- **Terima kasih untuk `forbidNonWhitelisted`.** Parameter query yang salah ketik
  sekarang dijawab `400`, dan itu beberapa kali menyelamatkan kami dari saringan yang
  diam-diam tidak berfungsi.

---

# Urutan yang kami usulkan

1. **A-1** — dokumentasi DTO dan respons. Ini yang paling menolong, dan sekaligus
   menjawab sendiri sebagian besar butir C.
2. **C-1 sampai C-5** — cukup dijawab lewat pesan, tidak perlu perubahan kode.
   Kami menyesuaikan frontend setelahnya.
3. **B-1** dan **B-2** — keduanya perubahan kecil dengan dampak langsung ke kenyamanan
   pengelola.
4. **B-3** dan **B-4** — perlu transaksi, jadi wajar dikerjakan belakangan.

Kami belum menguji satu pun alur tulis dashboard terhadap backend yang berjalan. Begitu
jadwalnya cocok, kami ingin melakukannya bersama-sama supaya temuan yang muncul bisa
langsung dipilah: mana bug backend, mana asumsi frontend yang keliru.
