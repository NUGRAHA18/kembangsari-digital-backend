# Laporan Backend — Putaran Ketiga

Disusun dari sisi frontend setelah portal dan dashboard berjalan di produksi
(`https://kembangsari-digital-frontend.vercel.app` → `https://kembangsari-backend.onrender.com`).

Tiga bagian, dan urutannya sengaja:

- **A** — satu bug yang sedang menghentikan pekerjaan pengelola.
- **B–C** — dua kebutuhan baru yang tidak bisa dikerjakan frontend sendiri.
- **D** — hal-hal yang **tidak** perlu backend kerjakan, ditulis supaya tidak
  ada yang dikerjakan dua kali.

Semua yang tertulis di sini sudah diperiksa terhadap backend produksi yang
sedang berjalan, bukan terhadap `openapi.json` saja.

---

## A. Bug

### A-1. `POST /upload?folder=peta` menjawab 500

**Gejala.** Menambah titik lokasi di dashboard **dengan gambar** selalu gagal:

```
Galat: Gagal mengunggah gambar. Internal server error.
```

Menambah titik lokasi **tanpa gambar** berhasil ("Titik lokasi berhasil ditambahkan").

**Yang sudah dipastikan dari sisi frontend.**

- Pesan `"Internal server error."` itu isi field `message` pada respons **500**
  dari backend. Frontend hanya meneruskannya apa adanya lewat `ApiRequestError`.
  Jadi permintaannya **sampai** ke backend dan backend yang gagal, bukan
  permintaannya yang tidak pernah terkirim.
- Permintaannya `POST /upload?folder=peta`, `multipart/form-data`, nama field
  `file` (tunggal), dengan `Authorization: Bearer <token>` yang sah — token yang
  sama baru saja dipakai memvalidasi kategori lewat `GET /maps/category`.
- `Content-Type` sengaja tidak disetel manual, sesuai kontrak.
- Folder `pengaturan` **terbukti pernah berhasil**: nilai `site_banner` di
  produksi sekarang berisi
  `…/storage/v1/object/public/kembangsari-media/pengaturan/0b490cc1-….png`,
  tersimpan 7 Agustus 2026.

**Dugaan.** Karena folder lain berhasil dan folder `peta` gagal, kemungkinan
besar persoalannya ada pada folder `peta` di bucket `kembangsari-media` —
belum ada, atau tidak masuk daftar folder yang diizinkan di sisi Supabase.

**Yang diminta.**

1. Perbaiki penyebabnya.
2. Kalau memang ada daftar folder yang sah, **jawab dengan `400` beserta pesan
   yang menyebut folder mana yang salah**, bukan `500`. `UploadFolder` di
   `types/api.ts` memuat sembilan folder (`berita`, `galeri`, `umkm`,
   `potensi`, `kkn`, `peta`, `profil`, `pengaturan`, `umum`) — mohon
   dipastikan kesembilannya benar-benar bisa dipakai, karena dashboard sudah
   memakai semuanya.

---

## B. Model baru — rumah warga di peta digital

Ini kebutuhan terbesar di putaran ini, dan tidak ada satu pun endpoint yang
sekarang bisa menampungnya.

**Yang ingin dicapai.** Sekitar **70 rumah warga** dipetakan sebagai titik di
peta digital, dengan ikon berbeda per RT. Mengetuk sebuah rumah menampilkan
penghuninya, lalu halamannya bisa dibagikan lewat tautan. Bentuk tampilannya
kira-kira begini:

```
Rumah warga RT 06 (Agung, Melia)
Data diverifikasi 3 Agustus 2026

KK 1 — Antonius (44 th)          ← kepala keluarga, ditebalkan
   Yusti (41 th) — istri
   Bagas (12 th) — anak

KK 2 — Melia (25 th)             ← kepala keluarga, ditebalkan
   Arif (27 th) — suami

2 KK · 5 jiwa
```

### B-1. Kenapa `MapMarker` tidak cukup

Secara teknis 70 rumah **bisa** dimasukkan sebagai marker biasa dengan
kategori "Rumah RT 06", dan isinya diketik ke kolom `description`. Tetapi:

- Jumlah KK dan jiwa tidak bisa dihitung — padahal angka itulah yang dipakai
  ringkasan monografi.
- Satu warga yang pindah atau meninggal harus dicari di dalam paragraf teks,
  bukan disunting sebagai satu baris data.
- Tidak ada cara mencari "rumah yang penghuninya bernama X".
- Menghitung "berapa jiwa di RT 06" berarti mengunduh semua marker lalu
  membaca teksnya — yang persis kebalikan dari alasan `_count` ditambahkan
  di putaran kedua.

### B-2. Usulan model

Mengikuti gaya model yang sudah ada (id `cuid`, tanggal string ISO,
`createdAt`/`updatedAt`, `_count` pada list, relasi berantai dalam satu
transaksi seperti `KKNProgram` → `KKNActivity`).

```prisma
model House {
  id              String   @id @default(cuid())
  slug            String   @unique          // dibuat backend dari `label`, bernomor kalau berulang
  label           String                    // "Rumah Agung & Melia" — yang tampil sebagai judul
  rt              String                    // "06" — teks, bukan angka: ada RT "6A" di beberapa padukuhan
  rw              String                    // "03"
  latitude        Float
  longitude       Float
  address         String?
  photo           String?                   // URL, hasil POST /upload?folder=rumah
  note            String?
  /// Kapan datanya terakhir dicek pendata, BUKAN kapan barisnya tersentuh.
  /// `updatedAt` ikut berubah saat salah ketik dibetulkan, dan itu bukan
  /// yang dimaksud "data diverifikasi 3 Agustus 2026".
  dataVerifiedAt  DateTime?
  isActive        Boolean  @default(true)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  families        Family[]
}

model Family {
  id          String     @id @default(cuid())
  houseId     String
  house       House      @relation(fields: [houseId], references: [id], onDelete: Cascade)
  kkNumber    String?                       // nomor Kartu Keluarga, boleh kosong
  order       Int        @default(0)        // urutan tampil: "KK 1", "KK 2"
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt
  residents   Resident[]
}

model Resident {
  id         String   @id @default(cuid())
  familyId   String
  family     Family   @relation(fields: [familyId], references: [id], onDelete: Cascade)
  name       String
  /// TAHUN lahir, bukan tanggal, dan bukan umur.
  /// Pendata di lapangan hampir selalu tahu "44 tahun", jarang tahu tanggal
  /// persisnya. Menyimpan umur sebagai angka membuat seluruh data salah
  /// setahun kemudian; tahun lahir tidak pernah basi.
  birthYear  Int?
  gender     Gender?
  relation   FamilyRelation
  order      Int      @default(0)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
}

enum Gender { LAKI_LAKI PEREMPUAN }

enum FamilyRelation {
  KEPALA_KELUARGA
  ISTRI
  SUAMI
  ANAK
  MENANTU
  CUCU
  ORANG_TUA
  FAMILI_LAIN
  LAINNYA
}
```

Catatan tentang `KEPALA_KELUARGA`: yang ditebalkan di tampilan adalah penghuni
ber-`relation: KEPALA_KELUARGA`. Mohon dijaga di backend seperti `isPrimary`
pada gambar UMKM — **satu KK tepat satu kepala keluarga**, dan menyetel yang
baru melepas penanda yang lama dalam satu transaksi. Frontend sengaja tidak
akan menjaganya sendiri, sama seperti kesepakatan di putaran kedua.

### B-3. Endpoint yang dibutuhkan

Mengikuti pola yang sudah berlaku: daftar penuh bertoken, versi tersaring
terbuka, detail terbuka tetapi record tersembunyi dijawab `404`.

| Metode & jalur | Token | Bentuk respons | Keterangan |
| --- | :---: | --- | --- |
| `GET /house` | ya | `{ data, meta }` | Daftar dashboard. Menerima `?rt=`, `?rw=`, `?isActive=`, `?search=` |
| `GET /house/active` | tidak | **array polos** | Untuk peta. **Tidak dipaginasi** — sama alasannya dengan `/maps/marker/active`: peta harus menggambar semua titik sekaligus |
| `GET /house/:idOrSlug` | tidak | objek tunggal | Menyertakan `families` beserta `residents`-nya, terurut `order` |
| `POST /house` | ya | objek | |
| `PATCH /house/:id` | ya | objek | |
| `DELETE /house/:id` | ya | 204 | Berantai ke `families` dan `residents` dalam satu transaksi |
| `POST /house/family` | ya | objek | Body: `{ houseId, kkNumber?, order? }` |
| `PATCH /house/family/:id` | ya | objek | |
| `DELETE /house/family/:id` | ya | 204 | Berantai ke `residents` |
| `POST /house/resident` | ya | objek | Body: `{ familyId, name, birthYear?, gender?, relation, order? }` |
| `PATCH /house/resident/:id` | ya | objek | |
| `DELETE /house/resident/:id` | ya | 204 | |
| `GET /house/summary` | tidak | **array polos** | Ringkasan per RT — lihat B-4 |

Tambahan yang membuat dashboard tidak perlu menghitung sendiri:

- `GET /house` dan `GET /house/active` menyertakan
  `_count: { families, residents }` per rumah. Kartu di peta menampilkan
  "2 KK · 5 jiwa" tanpa harus mengunduh seluruh penghuninya.
- `GET /house/:idOrSlug` menyertakan `families[].residents[]` lengkap.

### B-4. `GET /house/summary`

```json
[
  { "rw": "03", "rt": "05", "houses": 18, "families": 21, "residents": 67 },
  { "rw": "03", "rt": "06", "houses": 17, "families": 19, "residents": 61 }
]
```

Dipakai halaman monografi dan legenda peta. Tanpa ini, satu-satunya cara
mendapat angkanya adalah mengunduh ketujuh puluh rumah beserta seluruh
penghuninya hanya untuk dijumlahkan di browser warga.

### B-5. Dua hal yang perlu tim backend ketahui sebelum mengerjakan

1. **`GET /house/active` dan `GET /house/:slug` terbuka tanpa token**, dan
   isinya termasuk nama serta umur warga. Ini keputusan pengelola portal, dan
   sudah disampaikan bahwa isinya akan terbaca siapa pun di internet. Ditulis
   di sini supaya tidak dikira kelalaian saat backend melihat endpoint publik
   berisi data perorangan. Kalau suatu saat perlu dipersempit, yang perlu
   diubah hanya satu hal: `residents` dibuang dari respons publik dan hanya
   ikut pada versi bertoken — bentuk endpoint lainnya tidak berubah.

2. **Folder unggahan baru: `rumah`.** Foto rumah butuh
   `POST /upload?folder=rumah`. Mohon sekalian dipastikan bersama A-1.

---

## C. Login pengelola lewat akun Google

Sekarang login memakai `POST /auth/login` dengan email dan kata sandi. Yang
diminta: masuk memakai akun Google yang sudah dipunyai pengelola, supaya tidak
ada kata sandi lagi yang harus diingat atau dititipkan antar-pengurus.

### C-1. Alur yang cocok dengan cara frontend menyimpan token

Frontend menyimpan token di **cookie `httpOnly` yang diset Next.js**, bukan di
`localStorage` — token tidak pernah tersentuh JavaScript browser. Alur OAuth
karena itu harus berakhir di server frontend, bukan di browser:

```
1. Pengelola menekan "Masuk dengan Google" di /admin/login
      → browser diarahkan ke  GET /auth/google
2. Backend mengalihkan ke layar persetujuan Google
3. Google kembali ke        GET /auth/google/callback?code=...
4. Backend menukar code, mencocokkan emailnya ke tabel Admin, lalu
   MENGALIHKAN BALIK ke frontend:
      <FRONTEND_URL>/admin/login/google?ticket=<sekali-pakai>
5. Route Handler frontend menukar tiket itu:
      POST /auth/ticket  { ticket }   →   { token, user }
6. Frontend menyetel cookie httpOnly, lalu mengalihkan ke /admin
```

**Kenapa memakai tiket sekali pakai, bukan langsung mengirim JWT di langkah 4:**
apa pun yang ada di URL ikut tercatat di riwayat peramban, di log server, dan
di header `Referer`. Tiket yang hangus setelah sekali tukar dan kedaluwarsa
dalam satu-dua menit tidak berguna bagi siapa pun yang menemukannya belakangan.

### C-2. Yang dibutuhkan dari backend

| Endpoint | Keterangan |
| --- | --- |
| `GET /auth/google` | Memulai alur. Menerima `?redirect=` berisi URL frontend yang boleh dituju — **divalidasi terhadap daftar putih**, jangan dipercaya apa adanya |
| `GET /auth/google/callback` | Dipanggil Google. Berakhir dengan `302` ke frontend beserta `?ticket=` |
| `POST /auth/ticket` | Body `{ ticket }` → `{ token, user }`. Sekali pakai, kedaluwarsa ≤ 2 menit |

Environment yang perlu disiapkan: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
`GOOGLE_CALLBACK_URL`, dan daftar putih URL frontend.

### C-3. Satu hal yang menentukan aman atau tidaknya

**Hanya email yang sudah terdaftar di tabel `Admin` yang boleh masuk.** Tanpa
aturan ini, siapa pun yang punya akun Google — yaitu hampir semua orang —
menjadi pengelola portal. Email yang tidak dikenal dijawab `403` dengan pesan
yang bisa dibaca pengelola, misalnya:

> Akun Google ini belum terdaftar sebagai pengelola portal.

Jadi menambah pengelola tetap lewat menambah barisnya di tabel `Admin`;
Google hanya menggantikan kata sandinya.

### C-4. Tentang Facebook

Diminta bersamaan dengan Google, tetapi **kami sarankan Google dulu, Facebook
belakangan atau tidak sama sekali.** Alasannya bukan teknis: mengambil email
dari Facebook Login mensyaratkan aplikasi melewati App Review milik Meta,
lengkap dengan kebijakan privasi terbit, video peragaan, dan verifikasi
usaha. Untuk portal padukuhan dengan segelintir pengelola, biayanya jauh lebih
besar daripada manfaatnya. Bentuk endpointnya sendiri identik dengan Google
(`/auth/facebook`, `/auth/facebook/callback`) kalau nanti tetap diinginkan.

---

## D. Yang **tidak** perlu dikerjakan backend

Ditulis supaya tidak ada yang mengerjakan hal yang sudah selesai.

### D-1. Kategori peta baru (jalan, gang, wilayah, dan lainnya)

Pengelola meminta kategori titik lokasi tambahan. **Ini tidak butuh backend
sama sekali** — `POST /maps/category` sudah ada dan dashboard sudah punya
halamannya di `/admin/peta/kategori`. Kategori baru cukup ditambahkan sendiri
oleh pengelola, persis seperti sepuluh kategori yang sekarang ada. Tidak perlu
seed baru.

### D-2. Batas wilayah RT/RW di peta

Digambar sebagai berkas GeoJSON statis di repo frontend
(`public/data/batas-wilayah.geojson`), bukan sebagai data backend. Batas
wilayah berubah sekali dalam sepuluh tahun, sedangkan menyediakan penyunting
polygon di dashboard adalah pekerjaan tersendiri yang besar. **Tidak perlu
model `Boundary`.**

### D-3. Batas ukuran unggahan

Vercel menolak badan permintaan di atas 4,5 MB di lapisan platformnya, dan
seluruh unggahan dashboard menumpang Server Action. Frontend karena itu
memberlakukan batas ~3,75 MB per unggahan — **lebih ketat** dari batas 5 MB
milik backend. Ini murni batasan sisi frontend; `UPLOAD_MAX_SIZE_BYTES` di
backend tidak perlu diubah.

Yang berubah kalau nanti backend menerima unggahan langsung dari browser
(mem-bypass Server Action): batas ini bisa dilepas. Itu bukan permintaan,
hanya catatan kalau topiknya muncul.

### D-4. Data seed peta yang perlu dibereskan pengelola, bukan backend

Kesepuluh marker di produksi masih data seed, semuanya di sekitar
`-7.79558, 110.16349` — sekitar **13,8 km** dari koordinat Padukuhan
Kembangsari yang sebenarnya (`-7.690025, 110.228583`). Pengelola akan
menghapus atau membetulkannya sendiri lewat dashboard. Yang mungkin perlu tim
backend pertimbangkan: **apakah seed itu masih layak dijalankan di
produksi**, atau sebaiknya hanya untuk lingkungan pengembangan.

---

## Ringkasan permintaan

| Kode | Isi | Tanpa ini frontend… |
| --- | --- | --- |
| A-1 | Perbaiki `500` pada `POST /upload?folder=peta` | tidak bisa memasang foto pada titik lokasi |
| B | Model `House` / `Family` / `Resident` + endpoint-nya + folder unggahan `rumah` | tidak bisa memetakan rumah warga sama sekali |
| C | `GET /auth/google`, callback, dan `POST /auth/ticket` + pembatasan ke email terdaftar | tetap memakai email dan kata sandi seperti sekarang |

D-1 sampai D-4 tidak memerlukan pekerjaan apa pun dari tim backend.
