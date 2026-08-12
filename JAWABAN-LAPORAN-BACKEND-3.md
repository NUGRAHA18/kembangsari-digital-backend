# Jawaban atas Laporan Backend — Putaran Ketiga

Balasan untuk `LAPORAN-BACKEND-3.md`. A-1, B, dan C selesai. D-4 juga
dikerjakan, karena pertanyaan yang Anda titipkan di situ ternyata menutupi
sesuatu yang lebih serius daripada koordinat yang meleset.

Sebelum masuk ke rinciannya, satu hal yang mengubah cara membaca seluruh
bagian A: **dugaan Anda tentang folder `peta` tidak benar, dan itu bukan
kesalahan Anda** — dari sisi frontend memang tidak ada cara membedakannya.
Yang rusak bukan folder `peta`, melainkan seluruh endpoint unggahan di
produksi. Uraiannya di A-1.

---

## Ringkasan status

| Kode | Status | Catatan |
|------|--------|---------|
| A-1 | Selesai | Sebabnya bukan folder `peta`. Diperbaiki di kode, tanpa perlu menyentuh Render |
| B | Selesai | 13 endpoint, 3 tabel, migrasi sudah diterapkan ke database |
| C | Selesai | Perlu tiga variabel environment sebelum bisa dipakai — lihat C-5 |
| D-1 s.d. D-3 | Tidak dikerjakan | Sesuai keterangan Anda |
| D-4 | Selesai | Seed penanda peta ternyata **menghapus**, bukan sekadar meleset |

Satu penyimpangan dari laporan yang perlu Anda ketahui sekarang, bukan saat
integrasi: **`POST /auth/ticket` menjawab `{ accessToken, user }`, bukan
`{ token, user }`.** Alasannya di C-4.

---

# A. Bug

## A-1. Penyebabnya bukan folder `peta`, melainkan `SUPABASE_URL` di Render

### Yang saya temukan

Saya mulai dari dugaan Anda dan mengujinya langsung ke bucket
`kembangsari-media`, satu berkas per folder:

```
berita       OK      peta         OK
galeri       OK      profil       OK
umkm         OK      pengaturan   OK
potensi      OK      umum         OK
kkn          OK      rumah        OK
```

Kesepuluh folder menerima unggahan. Supabase Storage tidak mengenal konsep
"folder yang diizinkan" — nama folder hanyalah awalan pada nama objek, jadi
tidak ada yang perlu dibuat lebih dulu.

Lalu saya panggil produksi langsung, dengan token yang sah:

```
POST /api/v1/upload?folder=peta        -> 500 {"statusCode":500,"message":"Internal server error"}
POST /api/v1/upload?folder=pengaturan  -> 500 {"statusCode":500,"message":"Internal server error"}
```

**`pengaturan` gagal juga.** Yang berhasil pada 7 Agustus itu berjalan
sebelum backend pindah ke Render pada 10 Agustus; sejak pindah, tidak ada
satu pun unggahan yang berhasil. Anda kebetulan mencoba `peta` lebih dulu,
jadi yang terlihat adalah "peta gagal, pengaturan pernah berhasil".

Untuk memastikan letaknya, saya panggil `DELETE /upload` — jalur yang
memakai klien Supabase yang sama tetapi tidak menyentuh berkas apa pun:

```
DELETE /upload {"path":"https://example.com/nope.png"}   -> 400  (tervalidasi, belum menyentuh Supabase)
DELETE /upload {"path":"peta/tidak-ada-berkas-ini.png"}  -> 500  (gagal saat membangun klien)
```

Jadi yang gagal adalah pembuatan klien Supabase-nya, sebelum ada permintaan
apa pun terkirim. `createClient()` melempar `Error` biasa — bukan
`HttpException` — dan Nest menerjemahkan itu menjadi 500 tanpa keterangan.
Inilah kalimat `"Internal server error"` yang Anda terima. Tidak ada satu
baris pun di log Render, karena tidak ada yang mencatatnya.

Penyebab `createClient()` menolak, saya uji satu per satu:

```
https://abc.supabase.co        OK
"https://abc.supabase.co"      THROW: Invalid supabaseUrl: Must be a valid HTTP or HTTPS URL.
abc.supabase.co                THROW: Invalid supabaseUrl: Must be a valid HTTP or HTTPS URL.
(kosong)                       THROW: supabaseUrl is required.
```

Nilai kosong akan menghasilkan 503, bukan 500 — jadi `SUPABASE_URL` di
Render **terisi tetapi salah bentuk**. Yang paling mungkin: nilainya
disalin dari `.env.example`, yang menulis

```
SUPABASE_URL="https://your-project-ref.supabase.co"
```

`dotenv` membuang tanda kutip itu saat membaca `.env`, tetapi panel
environment Render menyimpan apa adanya. Satu karakter `"` sudah cukup.

### Yang saya ubah

Empat hal, dan yang pertama membuat unggahan langsung pulih tanpa Anda
perlu menyentuh Dashboard Render sama sekali:

1. **`SUPABASE_URL` dibersihkan sendiri** — tanda kutip dan spasi di kedua
   ujungnya dibuang, dan `https://` ditambahkan bila skemanya hilang.
   Perlakuan yang sama berlaku untuk `SUPABASE_SERVICE_ROLE_KEY` dan
   `SUPABASE_STORAGE_BUCKET`.

2. **Kegagalan `createClient()` ditangkap** dan menjadi 503 dengan kalimat
   yang menyebutkan variabel mana yang salah, bukan 500 tanpa keterangan.

3. **Jaring pengaman galat baru** (`AllExceptionsFilter`). Apa pun yang
   dilempar di luar dugaan kini tercatat di log Render lengkap dengan
   method, path, dan stack trace. Untuk Anda yang berubah hanya isi respons
   500-nya, dari

   ```json
   {"statusCode":500,"message":"Internal server error"}
   ```

   menjadi

   ```json
   {"statusCode":500,"message":"Terjadi kesalahan pada server",
    "error":"Internal Server Error","path":"/api/v1/upload","method":"POST"}
   ```

   `path` dan `method` sengaja ikut supaya laporan berikutnya bisa langsung
   dicocokkan dengan barisnya di log.

4. **Urutan pemeriksaan dibalik**: folder divalidasi sebelum klien dibangun,
   jadi folder yang salah dijawab 400 walau penyimpanannya sedang bermasalah.

### Bukti

Saya jalankan backend dengan `SUPABASE_URL` yang persis seperti dugaan di
Render — bertanda kutip:

```
SUPABASE_URL='"https://ayaxcswxrchhjheamzaz.supabase.co"'
POST /upload?folder=peta  ->  201
```

Lalu dengan nilai yang benar-benar rusak dan tak tertolong:

```
SUPABASE_URL='ini bukan url sama sekali'
POST /upload?folder=peta    -> 503 "Konfigurasi penyimpanan tidak sah: Invalid supabaseUrl…
                                    Periksa SUPABASE_URL di environment…"
POST /upload?folder=ngawur  -> 400 "Folder "ngawur" tidak dikenal…"
```

dan di log Render akan muncul:

```
ERROR [UploadService] SUPABASE_URL ditolak oleh klien Supabase:
Invalid supabaseUrl: Provided URL is malformed. (nilai yang terbaca: "https://ini bukan url sama sekali")
```

### Permintaan A-1.2 — sudah terpenuhi sejak awal

Folder di luar daftar memang sudah dijawab 400, bukan 500. Yang Anda temui
kemarin memang bukan itu:

```
POST /upload?folder=salah -> 400
{"message":"Folder \"salah\" tidak dikenal. Pilihan yang tersedia:
  berita, galeri, umkm, potensi, kkn, peta, profil, pengaturan, rumah, umum.",
 "error":"Bad Request","statusCode":400}
```

Kesembilan folder di `UploadFolder` berlaku, dan **`rumah` sudah ditambahkan**
sebagai yang kesepuluh (permintaan B-5.2).

### Satu hal yang tetap perlu Anda atau pengelola lakukan

Kodenya sudah menambal, tetapi nilai di Render sebaiknya tetap dibetulkan
supaya tidak ada yang bingung membacanya nanti:

> Dashboard Render → kembangsari-backend → Environment → `SUPABASE_URL`
> → pastikan isinya `https://ayaxcswxrchhjheamzaz.supabase.co` **tanpa
> tanda kutip**.

`.env.example` dan `render.yaml` sudah saya ubah agar tidak menuntun ke
kesalahan yang sama lagi.

---

# B. Rumah warga di peta digital

Selesai seluruhnya. Modelnya saya ambil apa adanya dari usulan Anda —
termasuk `birthYear` alih-alih umur dan `dataVerifiedAt` yang terpisah dari
`updatedAt`. Dua alasan yang Anda tulis di komentar schema itu tepat, dan
saya salin ke `schema.prisma` supaya tidak hilang.

## B-1. Yang sudah berjalan

Migrasi `20260812000000_add_house_family_resident_and_auth_ticket` **sudah
diterapkan ke database Supabase**, jadi ketiga belas endpoint sudah hidup
begitu deploy berikutnya selesai. Ketiganya memakai `onDelete: Cascade` di
tingkat basis data, bukan penghapusan berantai manual — satu pernyataan
`DELETE`, sehingga tidak mungkin tertinggal KK yatim kalau koneksinya putus
di tengah jalan.

| Metode & jalur | Token | Bentuk respons |
| --- | :---: | --- |
| `GET /house` | ya | `{ data, meta }` |
| `GET /house/active` | tidak | **array polos** |
| `GET /house/summary` | tidak | **array polos** |
| `GET /house/:idOrSlug` | opsional | objek tunggal |
| `POST /house` | ya | objek |
| `PATCH /house/:id` | ya | objek |
| `DELETE /house/:id` | ADMIN | **204** |
| `POST /house/family` | ya | objek |
| `PATCH /house/family/:id` | ya | objek |
| `DELETE /house/family/:id` | ADMIN | **204** |
| `POST /house/resident` | ya | objek |
| `PATCH /house/resident/:id` | ya | objek |
| `DELETE /house/resident/:id` | ADMIN | **204** |

Tiga catatan atas tabel itu:

- **`DELETE` butuh peran ADMIN**, bukan sekadar token. Sama seperti seluruh
  `DELETE` yang sudah ada sejak putaran kedua — EDITOR boleh menambah dan
  mengubah, tidak boleh menghilangkan.
- **`GET /house/:idOrSlug` menerima id maupun slug**, seperti agenda dan
  profil. Tanpa token, rumah yang disembunyikan dijawab 404.
- `GET /house/summary` diletakkan di atas `GET /house/:idOrSlug` di dalam
  controller. Kalau tidak, "summary" akan terbaca sebagai slug rumah.

## B-2. `_count` — dan satu hal yang perlu Anda tahu tentangnya

`_count: { families, residents }` ikut pada `GET /house`,
`GET /house/active`, **dan** `GET /house/:idOrSlug`. Yang terakhir itu
tambahan dari saya: halaman detail sudah membawa seluruh penghuninya dan
bisa menghitung sendiri, tetapi kalau kartu peta dan halaman detail memakai
sumber angka yang sama, "2 KK · 5 jiwa" tidak akan pernah berbeda di antara
keduanya.

Perlu Anda ketahui karena memengaruhi umur permintaan: `residents` **tidak**
berasal dari `_count` milik Prisma. `House` tidak punya relasi langsung ke
`Resident`, jadi yang diambil adalah jumlah jiwa per KK lalu dijumlahkan di
backend. Hasilnya sama persis, tetapi ini bukan operasi gratis — untuk 70
rumah masih jauh di bawah ambang yang terasa, dan saya sebutkan supaya tidak
mengejutkan kalau suatu saat angkanya menjadi ribuan.

## B-3. Pencarian juga menjangkau nama penghuni

B-1 laporan Anda menyebut "tidak ada cara mencari rumah yang penghuninya
bernama X" sebagai salah satu alasan warga perlu dipisah menjadi barisnya
sendiri. Karena itu `?search=` pada `GET /house` **dan** `GET /house/active`
dicocokkan ke `label`, `address`, `note`, dan nama penghuni sekaligus:

```
GET /house?search=Yusti
-> total: 1
   Rumah Agung & Melia {"families":2,"residents":5}
```

Yusti tidak disebut di mana pun pada baris rumahnya. Satu permintaan, tanpa
mengunduh apa pun lebih dulu.

`?rt=`, `?rw=`, dan `?isActive=` berlaku seperti yang Anda minta. `?rt=` dan
`?rw=` juga berlaku pada `/house/active`, kalau peta ingin menggambar satu
RT saja.

## B-4. Kepala keluarga — dijaga persis seperti `isPrimary` pada UMKM

Anda minta "satu KK tepat satu kepala keluarga" dan menyebut `isPrimary`
sebagai acuannya. Saya ikuti sampai ke perilaku pinggirannya, jadi ada tiga
hal yang terjadi otomatis. Semuanya sudah diuji:

**1. Warga pertama sebuah KK selalu menjadi kepala keluarga**, seperti
gambar pertama sebuah UMKM selalu menjadi utama:

```
POST /house/resident {"name":"Bagas","relation":"ANAK", …}
-> {"name":"Bagas", "relation":"KEPALA_KELUARGA", …}
```

**2. Menyetel kepala keluarga baru melepas yang lama, dalam satu transaksi.**
Yang lama menjadi `LAINNYA` — bukan ditebak menjadi `ISTRI` atau `SUAMI`,
karena backend tidak tahu hubungan sebenarnya dan menebaknya berarti menaruh
data karangan di baris warga sungguhan. `LAINNYA` terbaca sebagai "perlu
dibetulkan pendata", dan itu memang keadaannya. **Ini yang paling perlu
ditampilkan jelas di dashboard**, supaya pengelola tahu ada satu baris yang
menunggu dibetulkan.

**3. Menghapus atau menurunkan kepala keluarga mengangkat penghuni teratas**
(menurut `order`, lalu `createdAt`) sebagai penggantinya — supaya KK tidak
pernah tertinggal tanpa nama untuk ditebalkan. Perlu Anda ketahui bahwa
"teratas" berarti teratas, bukan tertua:

```
KK1 sebelum: Bagas(order 0, LAINNYA) · Antonius(order 1, KEPALA_KELUARGA) · Yusti(order 2, ISTRI)
PATCH resident/<antonius> {"relation":"SUAMI"}
KK1 sesudah: Bagas KEPALA_KELUARGA · Antonius SUAMI · Yusti ISTRI
```

Bagas berumur 12 tahun. Backend tidak punya dasar untuk memilih yang lain —
`order` adalah satu-satunya urutan yang pernah dinyatakan pengelola. Kalau
dashboard ingin hasil yang lebih masuk akal, kirim `relation` penggantinya
secara eksplisit alih-alih membiarkan aturan ini yang memilih.

Satu keadaan ditolak, bukan diterima lalu diam-diam dibatalkan:

```
PATCH /house/resident/<satu-satunya-penghuni> {"relation":"ANAK"}
-> 400 "Warga ini satu-satunya penghuni KK, jadi penanda kepala keluarganya
        tidak bisa dilepas. Tambahkan penghuni lain lebih dulu, atau hapus
        warga ini."
```

## B-5. `GET /house/summary`

Bentuknya persis seperti yang Anda tulis:

```json
[{"rw":"03","rt":"05","houses":1,"families":0,"residents":0},
 {"rw":"03","rt":"06","houses":1,"families":2,"residents":5}]
```

Dua hal yang tidak ada di laporan tetapi ada di jawabannya:

- **Hanya rumah aktif yang dihitung.** Angkanya dipakai halaman publik, dan
  rumah yang sengaja disembunyikan tidak seharusnya ikut menambah jumlah
  jiwa yang terbaca warga. Sudah diuji: menyembunyikan satu rumah membuat
  RT-nya hilang dari ringkasan.
- **Urutannya numerik, bukan alfabetis.** RT/RW berupa teks, jadi tanpa
  penanganan khusus "10" akan mendahului "6" dan legenda peta terbaca kacau.

## B-6. Hal kecil yang berbeda dari usulan Anda

- **`slug` tidak berubah walau `label` diperbaiki.** Tautan rumah dibagikan
  lewat WhatsApp, dan membetulkan salah ketik pada judul seharusnya tidak
  mematikan tautan yang sudah beredar. Penomorannya berjalan seperti Anda
  minta: `rumah-agung-melia`, lalu `rumah-agung-melia-2`.
- **`PATCH /house/family/:id` tidak menerima `houseId`, dan
  `PATCH /house/resident/:id` tidak menerima `familyId`.** Memindahkan satu
  KK atau satu warga lewat PATCH akan mengubah `_count` dua induk sekaligus
  tanpa terlihat di mana pun. Kalau memang perlu dipindah: hapus lalu buat
  ulang.
- **`order` boleh tidak dikirim** — artinya "letakkan di urutan terakhir".
- **`latitude`/`longitude` divalidasi jangkauannya**, dan `birthYear`
  ditolak bila di bawah 1900 atau melebihi tahun berjalan. Bukan angka
  keramat, hanya penyaring salah ketik:

  ```
  POST /house {"latitude":999, …}          -> 400 "latitude harus antara -90 dan 90"
  POST /house/resident {"birthYear":20255} -> 400 "birthYear must not be greater than 2026"
  ```

## B-7. Tentang catatan privasi Anda (B-5.1)

Tercatat, dan tidak saya ubah. `GET /house/active` dan
`GET /house/:idOrSlug` terbuka tanpa token, berisi nama dan tahun lahir
warga. Keputusan pengelola, sudah disampaikan konsekuensinya.

Yang Anda tulis tentang jalan keluarnya juga benar dan sudah saya siapkan:
kalau suatu saat perlu dipersempit, yang perlu diubah hanya `residents`
dibuang dari respons publik. `_count` sudah terpisah dari `families`, jadi
"2 KK · 5 jiwa" tetap bisa ditampilkan tanpa satu nama pun ikut terkirim.
Bentuk endpoint lainnya tidak berubah, persis seperti dugaan Anda.

---

# C. Login pengelola lewat akun Google

Selesai, dengan alur persis seperti yang Anda rancang di C-1 — termasuk
tiket sekali pakai, dan dengan alasan yang sama. Tidak ada JWT yang pernah
lewat URL.

## C-1. Tiga endpoint

| Endpoint | Keterangan |
| --- | --- |
| `GET /auth/google` | 302 ke layar persetujuan Google. `?redirect=` divalidasi terhadap daftar putih origin |
| `GET /auth/google/callback` | Dipanggil Google. 302 ke frontend beserta `?ticket=` |
| `POST /auth/ticket` | `{ ticket }` → `{ accessToken, user }`. Sekali pakai, kedaluwarsa 2 menit |

## C-2. Yang menjaga alurnya

- **Hanya email yang terdaftar di tabel `User` yang boleh masuk.** Ini yang
  Anda sebut di C-3, dan memang satu-satunya hal yang menentukan aman atau
  tidaknya. Email tak dikenal dijawab **403 "Akun Google ini belum terdaftar
  sebagai pengelola portal."** — kalimat yang Anda tulis, apa adanya, dan
  ikut tercatat di log.

  Menambah pengelola tetap lewat menambah barisnya di tabel `User`. Google
  hanya menggantikan kata sandinya.

- **Tiket disimpan sebagai SHA-256, bukan apa adanya.** Bocornya isi tabel
  `AuthTicket` tidak memberi siapa pun tiket yang bisa ditukar.

- **Penukaran ganda mustahil**, bukan sekadar tidak mungkin. Penandaan
  "sudah dipakai" memakai `updateMany` bersyarat, jadi dua permintaan yang
  tiba bersamaan tetap hanya menghasilkan satu token.

- **`?redirect=` divalidasi terhadap daftar putih origin.** Tanpa ini,
  parameter itu menjadi open redirect yang membawa tiket yang bisa ditukar
  menjadi token pengelola — jauh lebih berat daripada open redirect biasa:

  ```
  GET /auth/google?redirect=https://jahat.example.com/curi
  -> 400 "Tujuan pengalihan "https://jahat.example.com" tidak ada di daftar putih…"
  ```

- **`state` OAuth ditandatangani dan diikat ke peramban.** Tujuan
  pengalihannya ikut ditandatangani (tidak bisa ditukar di tengah jalan) dan
  membawa nonce yang dicocokkan dengan cookie `httpOnly` — alur yang tidak
  pernah dimulai di peramban itu tidak bisa diselesaikan. Berlaku 10 menit.
  Tujuannya divalidasi **ulang** saat callback, bukan dipercaya karena sudah
  ditandatangani: daftar putihnya bisa saja menyusut sejak state dibuat.

- Pengelola yang menekan "Batal" di layar Google dikembalikan ke halaman
  masuk dengan `?error=akses_ditolak`, bukan disodori halaman galat.

## C-3. Tidak ada dependensi baru

Alurnya ditulis langsung di atas `fetch` bawaan Node, bukan lewat
`passport-google-oauth20`. Bagian yang menentukan keamanan di sini adalah
penanganan `state` dan daftar putih — keduanya lebih baik terbaca eksplisit
daripada tersembunyi di balik konfigurasi strategi. `package.json` tidak
berubah.

## C-4. Penyimpangan yang perlu Anda catat

**`POST /auth/ticket` menjawab `{ accessToken, user }`, bukan
`{ token, user }` seperti di laporan.**

Alasannya: `POST /auth/login` sudah memakai `accessToken` sejak awal.
Kalau kedua alur masuk mengembalikan bentuk yang berbeda, penyimpan cookie
di frontend harus tahu dari alur mana tokennya datang — padahal tidak ada
bedanya. Bentuknya sekarang sama persis, dan `ExchangeTicketResponse` di
`types/api.ts` hanyalah alias dari `LoginResponse`.

Kalau Anda lebih suka `token`, itu satu baris di backend dan saya ubah
tanpa perdebatan. Saya sebutkan sekarang supaya ketahuan hari ini, bukan
saat integrasi.

## C-5. Yang perlu disiapkan sebelum bisa dipakai

**Ketiganya sudah diisi di Render**, jadi alur Google hidup begitu deploy
berikutnya selesai. Dicatat di sini untuk lingkungan lain dan untuk siapa
pun yang membaca ini nanti.

Tanpa ketiga variabel ini, `GET /auth/google` menjawab **503** dengan
kalimat yang menyebutkan apa yang kurang, dan login email + kata sandi tetap
berjalan seperti biasa. Jadi menaikkan versi ini aman walau Google belum
disiapkan.

```
GOOGLE_CLIENT_ID       dari Google Cloud Console > Credentials > OAuth client ID (Web)
GOOGLE_CLIENT_SECRET   idem
GOOGLE_CALLBACK_URL    https://kembangsari-backend.onrender.com/api/v1/auth/google/callback
```

`GOOGLE_CALLBACK_URL` harus **sama persis** dengan "Authorized redirect URI"
di Google Cloud Console — beda satu garis miring pun ditolak Google.

Dua variabel opsional:

```
FRONTEND_URL              tujuan saat /auth/google dipanggil tanpa ?redirect=
                          (menjadi <FRONTEND_URL>/admin/login/google)
GOOGLE_REDIRECT_ORIGINS   daftar putih origin; kosong berarti memakai CORS_ORIGINS
```

`GOOGLE_REDIRECT_ORIGINS` sengaja bisa dikosongkan: `CORS_ORIGINS` sudah
berisi persis domain frontend yang sah, dan menyalinnya ke variabel kedua
hanya menambah satu tempat lagi yang bisa lupa diurus saat domainnya
berganti.

## C-6. Facebook

Saran Anda saya terima. Tidak dikerjakan.

---

# D. Yang tidak dikerjakan — kecuali satu

D-1, D-2, dan D-3 tidak disentuh sama sekali, sesuai keterangan Anda.
`UPLOAD_MAX_SIZE_BYTES` tetap 5 MB.

## D-4. Pertanyaan Anda menutupi sesuatu yang lebih serius

Anda bertanya apakah seed penanda peta masih layak dijalankan di produksi.
Setelah dibaca, jawabannya tidak — tetapi bukan terutama karena koordinatnya.

Blok penanda peta di `prisma/seed.ts` diawali:

```ts
await prisma.mapMarker.deleteMany();
```

Itu satu-satunya bagian seed yang **menghapus**. Seluruh bagian lain memakai
`upsert` dan memang idempoten. Artinya: kalau `RUN_SEED=true` pernah
tertinggal menyala pada satu deploy saja, seluruh titik lokasi yang sudah
dipasang pengelola lewat dashboard akan hilang dan digantikan delapan
penanda contoh — yang koordinatnya, seperti Anda hitung, meleset 13,8 km.

Blok itu kini hanya berjalan di luar produksi. `SEED_DEMO_MARKERS=true`
tersedia untuk memaksanya bila memang sedang menyiapkan lingkungan
peragaan. Bagian seed yang lain tidak berubah — termasuk kategori peta,
yang memang `upsert` dan tetap dibutuhkan pada deploy pertama.

Kesepuluh penanda yang sekarang ada di produksi tetap di tempatnya; sesuai
keterangan Anda, pengelola yang akan membetulkannya lewat dashboard.

---

# Berkas yang berubah

| Berkas | Isi |
| --- | --- |
| `src/modules/upload/upload.service.ts` | Pembersihan nilai environment, penangkapan `createClient()` |
| `src/modules/upload/upload.constants.ts` | Folder `rumah` |
| `src/common/filters/all-exceptions.filter.ts` | **Baru** — jaring pengaman galat |
| `src/main.ts` | Pendaftaran filter di atas |
| `prisma/schema.prisma` | `House`, `Family`, `Resident`, `FamilyRelation`, `AuthTicket` |
| `prisma/migrations/20260812000000_…/` | **Baru** — sudah diterapkan ke database |
| `src/modules/house/**` | **Baru** — 13 endpoint |
| `src/auth/google-oauth.service.ts` | **Baru** — percakapan dengan Google |
| `src/auth/auth.service.ts` | Tiket sekali pakai, `state`, daftar putih |
| `src/auth/auth.controller.ts` | Tiga endpoint Google |
| `src/auth/strategies/jwt.strategy.ts` | Token tanpa `sub` ditolak 401 |
| `prisma/seed.ts` | Penanda peta contoh tidak jalan di produksi |
| `.env.example`, `render.yaml` | Variabel baru; peringatan tanda kutip |
| `frontend-handoff/openapi.json` | Dibangun ulang — 74 path, 80 skema |
| `frontend-handoff/types/api.ts` | `House`, `Family`, `Resident`, `HouseSummary`, `Gender`, `FamilyRelation`, folder `rumah` |

---

# Yang perlu dikerjakan frontend

Bagian ini yang paling praktis dibaca lebih dulu. Diurutkan dari yang tidak
butuh pekerjaan apa pun sampai yang butuh halaman baru.

## 1. A-1 — tidak ada yang perlu diubah

Kode unggahan Anda sudah benar, termasuk tidak menyetel `Content-Type`
manual. Yang rusak ada di sisi kami. Cukup **coba lagi** setelah deploy
berikutnya; `POST /upload?folder=peta` akan menjawab 201.

Satu hal kecil: `'rumah'` sudah ditambahkan ke `UploadFolder` di
`types/api.ts`, jadi salin ulang berkas itu kalau Anda memakainya.

## 2. C — login Google

Kredensial Google sudah diisi di Render, jadi endpoint-nya hidup begitu
deploy selesai. Tiga hal yang perlu dibuat:

**a. Tombol "Masuk dengan Google" di `/admin/login`.** Ini harus **navigasi
biasa, bukan `fetch`** — jawabannya 302 ke Google, dan `fetch` tidak bisa
mengikutinya sambil membawa cookie:

```tsx
<a href={`${API_URL}/auth/google?redirect=${encodeURIComponent(
  'https://kembangsari-digital-frontend.vercel.app/admin/login/google',
)}`}>
  Masuk dengan Google
</a>
```

`?redirect=` boleh dihilangkan — tanpa itu backend memakai
`<FRONTEND_URL>/admin/login/google`, yang sudah menunjuk ke tempat yang sama.
Mengirimnya eksplisit berguna kalau nanti ada domain preview.

**b. Halaman `/admin/login/google` yang menukar tiket.** Inilah tempat
cookie `httpOnly` disetel — sama seperti yang sudah Anda lakukan pada login
biasa. Yang datang di query string:

- `?ticket=<sekali-pakai>` — alur berhasil
- `?error=akses_ditolak` — pengelola menekan "Batal" di layar Google

```ts
const res = await fetch(`${API_URL}/auth/ticket`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ ticket }),
});
const { accessToken, user } = await res.json();
```

**Perhatikan `accessToken`, bukan `token`** — lihat C-4. Bentuknya sama
persis dengan `POST /auth/login`, jadi penyimpan cookie yang sudah ada bisa
dipakai ulang apa adanya.

Tukar tiketnya **segera**: berlaku 2 menit dan hangus setelah sekali pakai.
Kalau Route Handler-nya sampai terpanggil dua kali (misalnya karena React
Strict Mode di dev), yang kedua dijawab 401 "Tiket sudah pernah dipakai" —
itu perilaku yang benar, bukan bug.

**c. Pesan untuk 403.** Email Google yang tidak terdaftar di tabel `User`
dijawab 403 `"Akun Google ini belum terdaftar sebagai pengelola portal."`
Ini muncul di langkah callback, jadi yang terlihat pengelola adalah halaman
galat backend. Kalau Anda lebih suka ini juga dikembalikan sebagai
pengalihan ber-`?error=`, katakan saja — itu perubahan kecil di sisi kami,
dan sebenarnya lebih ramah. Kami mengikuti C-3 laporan Anda apa adanya
karena di situ tertulis 403.

## 3. B — rumah warga

Ini pekerjaan terbesarnya, dan seluruhnya baru. Yang perlu diingat saat
memakainya:

- **`GET /house/active` dan `GET /house/summary` mengembalikan array polos**,
  bukan `{ data, meta }`. Jangan membaca `.data`. Sudah ditambahkan ke daftar
  pengecualian di bagian bawah `types/api.ts`.
- **Ketiga `DELETE` menjawab `204` tanpa isi.** Jangan `res.json()` —
  bedanya dengan `DELETE /maps/marker/:id` yang mengembalikan objek.
- **Ketiga `DELETE` butuh peran ADMIN**, bukan sekadar token. Matikan
  tombolnya untuk EDITOR, seperti yang sudah Anda lakukan pada modul lain.
- **`_count.residents` adalah jumlah jiwa seluruh rumah**, bukan per KK.
  Untuk "2 KK · 5 jiwa" cukup `_count.families` dan `_count.residents`.
- **Umur dihitung di frontend** dari `birthYear`. Backend sengaja tidak
  mengirim umur — alasannya ada di laporan Anda sendiri, dan kami setuju.
- **`dataVerifiedAt`, bukan `updatedAt`**, untuk "Data diverifikasi 3 Agustus
  2026". Boleh `null` selama pendata belum mengisinya.
- **Yang ditebalkan adalah `relation === 'KEPALA_KELUARGA'`.** Tepat satu per
  KK, dijaga backend — tidak perlu ditambal di frontend.
- **Tampilkan `LAINNYA` dengan jelas.** Saat pengelola menyetel kepala
  keluarga baru, yang lama otomatis menjadi `LAINNYA` — itu penanda "hubungan
  aslinya belum dibetulkan", bukan data yang sudah benar. Lihat B-4.
- **`?search=` juga mencari nama penghuni**, jadi satu kotak pencarian sudah
  cukup untuk "cari rumah yang penghuninya bernama X".
- **`slug` tidak berubah walau `label` disunting**, jadi tautan yang sudah
  dibagikan tetap hidup.

Tipe `House`, `Family`, `Resident`, `HouseSummary`, `FamilyRelation`, dan
`Gender` sudah ada di `frontend-handoff/types/api.ts`, dan seluruh
endpoint-nya berskema penuh di `openapi.json`.

## 4. Yang tidak perlu Anda lakukan

- Membersihkan bucket sendiri — backend tetap menghapus foto rumah bersama
  record-nya dan saat fotonya diganti, sama seperti modul lain.
- Menjaga "satu kepala keluarga per KK".
- Menghitung jumlah KK, jiwa, atau ringkasan per RT.
- Menghapus KK/warga satu per satu sebelum menghapus rumah — cascade.

---

# Cara memeriksa dari sisi Anda

Setelah deploy berikutnya selesai:

```bash
BASE=https://kembangsari-backend.onrender.com/api/v1

# A-1 — yang kemarin 500
TOKEN=$(curl -s -X POST $BASE/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"…","password":"…"}' | jq -r .accessToken)
curl -s -w '\n%{http_code}\n' -X POST "$BASE/upload?folder=peta" \
  -H "Authorization: Bearer $TOKEN" -F "file=@foto.png"      # harus 201
curl -s -w '\n%{http_code}\n' -X POST "$BASE/upload?folder=rumah" \
  -H "Authorization: Bearer $TOKEN" -F "file=@foto.png"      # harus 201

# B — tanpa token
curl -s "$BASE/house/active"    # array polos, [] selama belum ada data
curl -s "$BASE/house/summary"   # array polos

# C — sebelum kredensial Google diisi
curl -s -w '\n%{http_code}\n' "$BASE/auth/google"            # 503 + keterangan
```

Yang saya jalankan sendiri sebelum menyerahkan ini: `npm run build`,
`npx eslint` (0 galat), `npx jest` (18 lulus), dan 18 pemeriksaan endpoint
terhadap database sungguhan — pembuatan rumah, penomoran slug, penjagaan
kepala keluarga di keempat keadaannya, `_count`, ringkasan, pencarian lewat
nama penghuni, penyembunyian rumah, dan penghapusan berantai. Seluruh data
uji sudah dihapus kembali, termasuk berkas ujinya di bucket.

---

# Satu permintaan untuk putaran berikutnya

Kalau ada 500 lagi, sertakan **jamnya** (dan zona waktunya) saat mencobanya.
Sejak putaran ini setiap galat tak terduga tercatat di log Render lengkap
dengan path dan stack trace — dengan jamnya, sebabnya bisa ditemukan dalam
hitungan menit alih-alih ditebak dari luar seperti A-1.
