# Jawaban atas Laporan Perbaikan Backend — Putaran Kedua

Balasan untuk `LAPORAN-BACKEND-2.md`. Seluruh butir A-1 sampai C-6 sudah selesai
dan **diverifikasi terhadap backend yang berjalan**, bukan hanya dibaca dari kode.

Pemisahan Temuan dan Pertanyaan sangat menolong, dan asumsinya jelas
disebutkan — itu yang membuat balasan ini bisa langsung menunjuk mana yang
perlu Anda ubah dan mana yang tidak.

Satu hal yang perlu saya sampaikan lebih dulu, karena memengaruhi cara membaca
sisa dokumen ini: **B-1, C-1, C-2, C-4, dan C-5 sudah benar sejak sebelum
laporan ini masuk.** Bukan karena laporannya keliru, tetapi karena `openapi.json`
yang Anda pegang memang tidak memuat satu pun skema respons — sehingga tidak ada
cara untuk mengetahuinya. Itu justru menegaskan A-1: kekosongan kontrak bukan
sekadar merepotkan, ia membuat hal yang sudah beres pun tampak belum.

---

## Ringkasan status

| Kode | Status | Catatan |
|------|--------|---------|
| A-1 | Selesai | 103 respons kini berskema; 0 DTO kosong; `npm run openapi` |
| B-1 | **Sudah ada sejak awal** | `_count.markers` sudah terkirim; kini terbaca di kontrak |
| B-2 | Selesai | `?published=` dan `?isActive=` di daftar bertoken |
| B-3 | Selesai | Dijaga dalam transaksi, plus satu perilaku yang Anda tidak minta |
| B-4 | Selesai | Termasuk saat gambar diganti, bukan hanya saat dihapus |
| B-5 | Selesai | Lewat `?categoryId=` dan `?subProgram=` di daftar utama |
| C-1 | **Asumsi Anda benar** | `{ value }` |
| C-2 | **Asumsi Anda keliru** | `PATCH` sudah upsert, bukan 404 |
| C-3 | **Asumsi Anda benar** | `null` diterima; kini eksplisit di kode dan kontrak |
| C-4 | **Asumsi Anda benar** | `year` unik, 409 |
| C-5 | **Asumsi Anda terlalu hati-hati** | Sudah cascade — blokirnya bisa dilonggarkan |
| C-6 | Selesai | `PATCH`/`DELETE /profile` menerima id maupun slug |

---

# A. Wajib

## A-1. `openapi.json` sekarang memuat kontrak penuh

Bukti Anda saya jalankan ulang atas berkas yang baru:

```bash
node -e "
const o=require('./openapi.json');
let ada=0, tidak=0;
for(const v of Object.values(o.paths)) for(const op of Object.values(v))
  for(const r of Object.values(op.responses||{})) r.content ? ada++ : tidak++;
console.log('respons dengan skema:', ada, '| tanpa skema:', tidak);
"
# respons dengan skema: 103 | tanpa skema: 0
```

Sebelumnya `0 | 100`. Untuk badan permintaan:

```bash
node -e "
const s=require('./openapi.json').components.schemas;
const kosong=Object.entries(s).filter(([,d])=>!d.properties||!Object.keys(d.properties).length);
console.log('skema total:', Object.keys(s).length, '| kosong:', kosong.length);
"
# skema total: 68 | kosong: 0
```

Sebelumnya 32 dari 35 kosong.

**Yang dikerjakan.** Setiap properti DTO diberi `@ApiProperty`/`@ApiPropertyOptional`
lengkap dengan `description` dan `example` — mengikuti `DeleteFileDto` yang Anda
sebut sebagai contoh yang bagus. Untuk sisi respons, dibuat kelas entity per
model (`NewsEntity`, `MapMarkerEntity`, dan seterusnya) yang dipasang lewat
`@ApiOkResponse({ type })`. Bentuk `{ data, meta }` milik endpoint list tidak bisa
ditulis dengan cara itu karena generic hilang saat kompilasi, jadi ada satu
dekorator `ApiPaginatedOkResponse(Model)` yang merangkainya, dipakai ulang di
seluruh endpoint list.

Urutan yang Anda usulkan (`Setting` → `PopulationStat` → `Marker`/`MapCategory` →
sisanya) tidak jadi dipakai karena seluruhnya selesai sekaligus.

Beberapa yang ikut terdokumentasi dan mungkin berguna:

- **Bentuk galat** (`ApiErrorEntity`) — `message` bisa string atau array string.
  Sebelumnya ini hanya disebut di prosa `FRONTEND_GUIDE.md`.
- **`meta`** (`PaginationMetaDto`) — keenam fieldnya, bukan hanya `total`.
- **Kapan `_count` hadir dan kapan tidak.** Ia ikut di endpoint list tetapi tidak
  di respons create/update; itu kini tertulis di keterangan propertinya.
- **`employmentData`** — sebagai `additionalProperties: { type: integer, minimum: 0 }`
  dengan daftar kunci yang sah ikut disebut di deskripsi.

**Yang lebih penting untuk seterusnya:** ada `npm run openapi` di repo backend.
Skrip itu merangkai dokumen langsung dari kode — tanpa database, tanpa Supabase,
tanpa server yang menyala — lalu menuliskannya ke `frontend-handoff/openapi.json`.
Jadi kontrak yang Anda terima tidak lagi bergantung pada seseorang yang ingat
menyalinnya dari `/docs-json`.

> Catatan teknis kalau Anda pernah mencoba hal serupa: skrip ini harus ikut
> dikompilasi `nest build`, tidak bisa dijalankan lewat `tsx`. esbuild tidak
> menghasilkan `emitDecoratorMetadata`, sehingga dependency injection Nest mati
> dan prosesnya gagal tanpa pesan apa pun.

---

# B. Diperlukan agar dashboard bekerja wajar

## B-1. `_count` pada kategori peta — ternyata sudah terkirim sejak awal

Ini yang saya maksud di pembuka. `GET /maps/category` dan `GET /maps/category/:id`
sudah menyertakan `_count.markers` sejak commit `2794b41`, jauh sebelum laporan
pertama. Yang tidak ada adalah **caranya Anda mengetahui itu** — `openapi.json`
tidak punya skema respons, dan `types/api.ts` yang Anda pelihara manual memang
tidak mencantumkannya.

```bash
curl -s http://localhost:3000/api/v1/maps/category | jq -r '.[] | "\(.name)  \(._count.markers)"'
# Balai Padukuhan   1
# Lapangan          1
# Makam             1
# Masjid / Mushola  1
# Posyandu          1
# Rumah Dukuh       1
# Rumah RT          0
# Rumah RW          0
# Sekolah           1
# UMKM              1
```

Sekarang ia terbaca di `openapi.json` dan sudah saya tambahkan ke `types/api.ts`.

**Satu koreksi penting soal cara memakainya.** Anda menyamakannya dengan kategori
berita — "untuk mematikan tombol hapus". Untuk kategori peta itu keliru:
`DELETE /maps/category/:id` **tidak ditolak**, ia menghapus seluruh marker di
dalamnya. Jadi `_count.markers` di sini bukan untuk mematikan tombol, melainkan
untuk memperingatkan: *"12 marker akan ikut terhapus."*

Perbedaan itu sekarang tertulis di keterangan properti dan di `FRONTEND_GUIDE.md`.
Dengan begitu `getEveryMarker` di `services/maps.ts` bisa Anda buang.

## B-2. Saringan status di endpoint list bertoken

Persis seperti usulan Anda: `published` untuk `/news` dan `/monography`, `isActive`
untuk `/announcement`, `/umkm`, `/potential`, `/kkn/program`, dan `/maps/marker`.
Nilai yang tidak dikirim berarti "semua", jadi pemanggil lama tidak berubah.

```bash
curl -s -H "$AUTH" "$API/news"                  # total=13
curl -s -H "$AUTH" "$API/news?published=true"   # total=13
curl -s -H "$AUTH" "$API/news?published=false"  # total=0
```

Halaman ringkasan cukup mengirim `limit=1` dan membaca `meta.total`:

```
GET /news?published=false&limit=1        -> berapa berita masih draf
GET /umkm?isActive=false&limit=1         -> berapa UMKM disembunyikan
GET /monography?published=false&limit=1  -> berapa tahun belum terbit
```

Dua keputusan yang perlu Anda tahu:

**Saringan status hanya ada di daftar bertoken.** Mengirim `?published=` ke
`/news/published` dijawab `400` (`"property published should not exist"`). Di sana
parameter itu tidak punya arti, dan mengingat Anda menghargai `forbidNonWhitelisted`
justru karena menolak saringan yang diam-diam tidak berfungsi, menerimanya lalu
mengabaikannya akan bertentangan dengan itu.

**Nilai selain `true`/`false` ditolak** dengan pesan yang menyebut nama
parameternya:

```bash
curl -s -H "$AUTH" "$API/news?published=iya"
# {"message":["published harus bernilai true atau false"],"error":"Bad Request","statusCode":400}
```

`"1"` dan `"0"` juga diterima, karena sebagian pustaka query-string menuliskannya
begitu.

**Satu yang tidak berubah:** `/monography` tetap menerima `?search=` dan tetap
mengabaikannya — monografi tidak punya kolom teks untuk dicari. Menolaknya `400`
akan lebih jujur, tetapi berisiko memutus halaman publik Anda yang sudah jalan.
Kalau ternyata tidak ada yang mengirimnya, beri tahu saya dan akan saya tolak.

## B-3. `isPrimary` kini dijaga backend

Dijaga di dalam satu transaksi, seperti usulan Anda — dan sedikit lebih jauh,
supaya penjagaan di frontend bisa dibuang seluruhnya, bukan sebagian:

1. **Gambar pertama sebuah record otomatis menjadi utama**, walau `isPrimary`
   tidak dikirim.
2. **`isPrimary: true` melepas penanda gambar lain** dalam satu transaksi. Untuk
   album delapan foto, mengganti gambar utama sekarang **satu** permintaan, bukan
   sembilan.
3. **Menghapus gambar utama mengangkat gambar teratas berikutnya.**
4. **`isPrimary: false` pada satu-satunya gambar dijawab `400`** dengan kalimat
   yang menyebut jalan keluarnya.

Hasilnya satu jaminan yang bisa Anda andalkan: *selama sebuah record punya gambar,
tepat satu di antaranya bertanda utama* — juga bila pengelola menutup tab di
tengah jalan.

Runtutan uji terhadap backend yang berjalan:

```
1. gambar pertama, isPrimary tidak dikirim -> true
2. lepas penanda saat baru satu gambar     -> 400 Gambar ini satu-satunya gambar UMKM,
                                              jadi penanda utamanya tidak bisa dilepas.
                                              Tandai gambar lain sebagai utama, atau
                                              hapus gambar ini.
3. setelah C dikirim isPrimary:true        -> c:true b:false a:false
4. gambar utama dihapus                    -> b:true a:false
5. lepas penanda, ada gambar lain          -> b:false a:true
```

Butir 4 dan 5 memakai urutan yang sama dengan daftar yang Anda tampilkan
(`createdAt` menurun), jadi yang terangkat adalah gambar teratas pada layar —
bukan gambar yang seolah dipilih acak.

> Butir 5 sempat salah pada percobaan pertama, dan hanya ketahuan karena diuji
> ke backend hidup: penanda yang baru dilepas langsung terpilih kembali oleh
> pemilihan pengganti, dan respons melaporkan `isPrimary` yang sudah basi.
> Keduanya sudah diperbaiki — pemilihan pengganti mengecualikan gambar yang
> sedang dilepas, dan baris yang dikirim balik dibaca ulang setelah transaksi
> selesai.

## B-4. Berkas ikut dibuang saat record dihapus

Dikerjakan di sisi backend, seperti usulan Anda — konsekuensi yang Anda
khawatirkan memang nyata, dan memang hanya backend yang bisa memikulnya.

Diuji langsung terhadap bucket, bukan disimpulkan dari kode:

```
sebelum unggah         : objek di folder berita: 1 -> 795e78c7
diunggah               : berita/d381c22a-68eb-4d6e-a936-f9b08b40b046.png
sesudah unggah         : objek di folder berita: 2 -> 795e78c7, d381c22a
sesudah record dihapus : objek di folder berita: 1 -> 795e78c7
```

Cakupannya:

| Yang dihapus | Berkas yang ikut dibuang |
|--------------|--------------------------|
| Berita, profil, marker, album, program KKN, kegiatan KKN | `thumbnail` / `image` miliknya |
| UMKM, potensi | seluruh gambar anaknya |
| Kategori peta | foto seluruh marker di dalamnya |
| Gambar UMKM/potensi, item galeri | `url` miliknya |

**Melebihi permintaan Anda:** mengganti gambar lewat `PATCH` juga membuang berkas
lamanya. Itu sumber berkas yatim yang sama, dan sudah tercatat di `TODO.md` kami
sendiri sejak lama.

Tiga keputusan rancangan:

- **Urutannya database dulu, bucket kemudian.** Keduanya tidak bisa masuk satu
  transaksi. Kalau harus ada yang gagal, lebih baik berkas tertinggal tanpa
  record daripada record hilang tetapi permintaannya dijawab galat.
- **Kegagalan menghapus berkas tidak menggagalkan permintaan.** Record-nya sudah
  hilang saat itu; menjawab `500` hanya akan membuat pengelola menekan hapus lagi
  untuk data yang sudah tiada. Yang tertinggal dicatat sebagai `warn` di log.
- **Nilai yang bukan milik bucket dilewati diam-diam.** Kolom `url` item galeri
  boleh berisi tautan YouTube, dan itu bukan galat.

Satu catatan yang mungkin membingungkan saat Anda mengujinya: URL publik berkas
yang sudah terhapus **masih menjawab `200`** untuk sementara. Itu cache CDN
Supabase (`cacheControl` satu tahun), bukan berkasnya yang masih ada. Yang
menentukan adalah daftar objek di bucket, seperti pada bukti di atas.

## B-5. Saringan kategori pindah ke endpoint list utama

Seperti Anda duga, ini selesai sendiri bersama B-2: `/maps/marker` menerima
`?categoryId=` dan `/kkn/program` menerima `?subProgram=`, sehingga saringan
kategori bisa digabung dengan saringan status — sesuatu yang endpoint terpisah
memang tidak bisa lakukan.

```bash
curl -s -H "$AUTH" "$API/maps/marker"                                  # total=8
curl -s -H "$AUTH" "$API/maps/marker?categoryId=$CAT"                  # total=1
curl -s -H "$AUTH" "$API/maps/marker?categoryId=$CAT&isActive=false"   # total=0

curl -s -H "$AUTH" "$API/kkn/program"                                  # total=4
curl -s -H "$AUTH" "$API/kkn/program?subProgram=RUMAH_BELAJAR"         # total=1
```

Daftar peta dan daftar program KKN di dashboard sekarang bisa punya saringan
kategori tanpa kehilangan record yang sedang disiapkan pengelola.

**Menjawab pertanyaan yang Anda ajukan di B-5:** `/maps/marker/category/:categoryId`
dan `/kkn/program/sub/:subProgram` **ikut menyembunyikan record nonaktif untuk
pemanggil tanpa token, dan menampilkannya untuk pemanggil bertoken.** Keduanya
memakai `OptionalJwtAuthGuard`, jadi jawaban laporan pertama soal
`/kkn/program/sub/` masih berlaku tetapi kurang lengkap. Keduanya tetap ada dan
tidak berubah — hanya tidak lagi dibutuhkan dashboard.

---

# C. Jawaban atas pertanyaan

## C-1. Bentuk body `PATCH /settings/:key` — asumsi Anda benar

`{ "value": "Kembangsari Digital" }`. Persis itu.

`key` sudah ada di URL, jadi mengirim `{ key, value }` justru dijawab `400` oleh
`forbidNonWhitelisted`. Bentuknya sekarang ada di `openapi.json` sebagai
`UpdateSettingDto`, tidak lagi kosong.

Satu hal yang belum tertulis di mana pun sebelumnya: **`value` selalu teks.**
Termasuk `map_zoom` (`"15"`) dan `map_latitude` (`"-7.795580"`). Frontend yang
mengubahnya bila perlu.

## C-2. Key baru — asumsi Anda keliru, dan ini kabar baik

`PATCH /settings/:key` bersifat **upsert**, bukan `404`. Key yang belum ada akan
dibuatkan.

**Jawaban untuk kedua pertanyaan Anda:**

1. `PATCH` pada key yang belum ada **dibuatkan**, bukan `404`. Jadi pesan
   *"mintakan penambahannya ke tim backend"* bisa Anda hapus — pengelola tidak
   perlu meminta apa pun.
2. Tidak perlu seed baru. Kalau perangkat padukuhan ingin menambah `tiktok`,
   cukup `PATCH /settings/tiktok` dengan nilainya.

Ini juga sudah begitu sejak commit `2794b41`, dan lagi-lagi tidak ada cara Anda
mengetahuinya dari `openapi.json` yang kosong.

Yang tetap `404` adalah `GET /settings/:key` untuk key yang belum ada. Itu
disengaja: membaca key yang tidak ada memang seharusnya gagal.

Tidak ada `DELETE /settings/:key`, dan sengaja tidak ditambahkan. Menghapus key
yang dipakai halaman publik akan membuatnya kehilangan nilainya tanpa jejak;
mengosongkan `value` lebih aman dan sudah bisa dilakukan.

## C-3. `employmentData: null` — asumsi Anda benar

Diterima, dan ketiga keadaan yang Anda bedakan memang dibedakan backend:

```
buat dengan data pekerjaan -> {"BURUH":3,"PETANI":7}
PATCH employmentData:null  -> null
PATCH employmentData:{}    -> {}
POST langsung dengan null  -> employmentData=null
kunci asing ditolak        -> 400 kategori pekerjaan tidak dikenal: TUKANG_OJEK...
```

`null` berarti tidak ada data pekerjaan sama sekali; `{}` berarti didata tetapi
tidak ada satu pun kategorinya; kunci yang dihilangkan berarti kolomnya tidak
disentuh. Persis pembedaan yang Anda maksud.

Perlu saya sebutkan supaya catatan ini akurat: ini **sudah bekerja sebelum
laporan Anda masuk** — saya sempat menduga Prisma akan menolak `null` polos pada
kolom JSON opsional dan memaksa `Prisma.DbNull`, tetapi pengujian langsung
menunjukkan Prisma 6 menerimanya. Kodenya tetap saya ubah agar menerjemahkan
`null` ke `Prisma.DbNull` secara eksplisit, supaya perilaku ini tidak bergantung
pada sesuatu yang implisit dan bisa berubah saat Prisma naik versi.

## C-4. `year` monografi — asumsi Anda benar

Unik. `@@unique([year])` di schema, dan `409` di jalur permintaan:

```bash
curl -s -X POST "$API/monography" -H "$AUTH" -d '{"year":1901,...}'
# {"statusCode":409,"message":"Data dengan year tersebut sudah ada","error":"P2002"}
```

Terjemahan Anda — *"Data tahun itu sudah ada. Ubah data tahun tersebut, atau pakai
tahun lain."* — tepat. Halaman publik aman memakai `years.find(...)`.

## C-5. Menghapus `KKNProgram` — cascade, blokirnya bisa dilonggarkan

`DELETE /kkn/program/:id` menghapus seluruh kegiatannya dalam satu transaksi,
persis seperti pada gambar UMKM. Jadi `400 Referensi data tidak valid` yang Anda
khawatirkan tidak akan pernah muncul di sini.

Silakan longgarkan blokirnya menjadi peringatan berisi `_count.activities`, sama
seperti halaman hapus UMKM.

Karena tebakan seperti ini memang mahal, berikut perilaku hapus **semua** model
berelasi — supaya tidak perlu ditebak lagi untuk yang lain:

| Model | `_count` | Perilaku hapus |
|-------|----------|----------------|
| `Category` (berita) | `news` | **Ditolak `400`** bila masih dipakai — matikan tombolnya |
| `MapCategory` | `markers` | Marker ikut terhapus — peringatkan |
| `GalleryAlbum` | `items` | Item ikut terhapus — peringatkan |
| `UMKM`, `Potential` | `images` | Gambar ikut terhapus — peringatkan |
| `KKNProgram` | `activities` | Kegiatan ikut terhapus — peringatkan |

Hanya kategori berita yang benar-benar menolak. Sisanya berantai.

## C-6. `Profile` kini menerima slug maupun id

`PATCH /profile/:idOrSlug` dan `DELETE /profile/:idOrSlug` menerima keduanya pada
URL yang sama, mengikuti pola yang sudah dipakai `/agenda/:idOrSlug`:

```bash
curl -s -X PATCH "$API/profile/uji-slug-c6" -H "$AUTH" -d '{"title":"..."}'   # 200
curl -s -X PATCH "$API/profile/$ID"         -H "$AUTH" -d '{"title":"..."}'   # 200
curl -s -X DELETE "$API/profile/uji-slug-c6" -H "$AUTH"                       # 200
curl -s -X DELETE "$API/profile/entah-apa"   -H "$AUTH"                       # 404
```

Input tersembunyi berisi `id` di form profil bisa Anda buang.

---

# Perubahan kontrak yang tidak Anda minta

Dua hal berubah di luar daftar laporan. Keduanya kecil, tetapi lebih baik Anda
dengar dari sini daripada menemukannya sendiri:

**1. `DELETE` yang berantai kini menjawab objek, bukan array.**
`DELETE /umkm/:id`, `/potential/:id`, `/gallery/album/:id`, `/kkn/program/:id`,
dan `/maps/category/:id` sebelumnya menjawab `[{ count: n }, record]` — akibat
`$transaction` yang hasilnya diteruskan apa adanya, dan tidak pernah
didokumentasikan. Sekarang seluruh `DELETE` menjawab record yang dihapus sebagai
objek tunggal. Kalau Anda membaca badan respons `DELETE`, ini perlu disesuaikan.

**2. `GET /monography/year/:year` menolak tahun yang bukan angka dengan `400`.**
Sebelumnya `parseInt` menghasilkan `NaN` dan galatnya muncul dari lapisan
database. Sekarang `ParseIntPipe` menolaknya di gerbang.

`POST /auth/login` tetap menjawab **`201`**, bukan `200`. Itu perilaku bawaan Nest
untuk `POST` dan sengaja tidak saya ubah supaya tidak memutus kode yang sudah
berjalan — tetapi sekarang tertulis di `openapi.json`, tidak lagi harus ditemukan
sendiri.

---

# Yang perlu diubah di frontend

Hal-hal yang sekarang bisa dibuang atau dilonggarkan:

- **`services/maps.ts`** — `getEveryMarker` bisa dihapus. Pakai `_count.markers`
  dari `GET /maps/category`. Ingat: untuk **peringatan**, bukan untuk mematikan
  tombol.
- **Penjagaan `isPrimary`** — hapus seluruhnya. Cukup satu `PATCH` dengan
  `isPrimary: true`.
- **Halaman ringkasan dashboard** — angka draf/tersembunyi bisa diambil dari
  `meta.total` dengan `?limit=1`; keterangan "hanya lima baris terakhir" bisa
  dicabut.
- **Daftar peta dan daftar program KKN** — saringan kategori bisa dipasang lewat
  `?categoryId=` dan `?subProgram=`.
- **Pengaturan** — pesan "mintakan penambahannya ke tim backend" bisa dihapus;
  `PATCH` sudah upsert.
- **Halaman hapus program KKN** — blokir bisa dilonggarkan menjadi peringatan
  berisi `_count.activities`.
- **Form profil** — input tersembunyi berisi `id` bisa dibuang.
- **Pembersihan berkas** — jangan dikerjakan dari frontend. `DELETE /upload`
  tinggal untuk berkas yang terlanjur terunggah lalu batal dipakai.

---

# Paket handoff yang diperbarui

Seluruh isi `frontend-handoff/` sudah disesuaikan dan siap disalin ulang:

| Berkas | Yang berubah |
|--------|--------------|
| `openapi.json` | Dihasilkan ulang: 103 respons berskema, 0 DTO kosong |
| `types/api.ts` | Tipe query saringan status, `_count.markers`, catatan `isPrimary`, upsert `Setting`, `UpdateSettingBody` |
| `CLAUDE.md` | Dua aturan baru: saringan status, dan gambar utama dijaga backend |
| `FRONTEND_GUIDE.md` | Tabel saringan, pembersihan bucket, perilaku hapus per model, monografi, pengaturan |
| `BACA-DULU.md` | Cara menghasilkan ulang `openapi.json` dengan `npm run openapi` |

---

# Soal pengujian bersama

Ajakan Anda untuk menguji alur tulis dashboard bersama-sama saya terima, dan
menurut saya itu memang langkah yang tepat berikutnya.

Sebagai bekal: seluruh bukti di dokumen ini berasal dari backend yang berjalan di
`localhost:3000` dengan data seed, memakai `admin@kembangsari.id` / `admin123`.
Data uji yang saya buat sudah dibersihkan kembali.

Satu hal yang saya pelajari dari putaran ini dan layak dibawa ke sesi itu: B-3
butir 5 lolos pembacaan kode tetapi gagal saat dijalankan. Butir yang bergantung
pada transaksi dan urutan operasi memang perlu ditekan tombolnya, bukan dibaca
saja.
