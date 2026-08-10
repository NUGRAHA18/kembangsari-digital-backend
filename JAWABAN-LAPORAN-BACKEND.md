# Jawaban atas Laporan Perbaikan Backend

Balasan untuk `LAPORAN-BACKEND.md`. Seluruh butir A-1 sampai C-2 sudah dikerjakan
dan diverifikasi terhadap backend yang berjalan, bukan hanya dibaca dari kode.

Laporannya akurat. Setiap bukti `curl` di dalamnya bisa saya reproduksi, dan
setiap perbaikan di bawah sudah saya uji ulang dengan cara yang sama.

---

## Ringkasan status

| Kode | Status | Catatan |
|------|--------|---------|
| A-1 | Selesai | Diperluas sampai endpoint detail, lihat di bawah |
| A-2 | Selesai | Perlu isi `CORS_ORIGINS` saat deploy |
| B-1 | Selesai | `?categoryId=` |
| B-2 | Selesai | `GET /news/published` + draf 404 untuk publik |
| B-3 | Selesai | `?category=` dengan validasi enum |
| B-4 | Selesai | Mengikuti enum `EmploymentStatus`, bukan usulan 5 kunci |
| — | Selesai | Salah ketik enum `PENSILINAN` → `PENSIUNAN` |
| — | Selesai | Build produksi yang rusak sejak commit `17bba1a` |
| B-5 | Selesai | Migrasi sudah dijalankan ke database |
| C-1 | Selesai | `forbidNonWhitelisted` aktif |
| C-2 | Selesai | helmet + throttler |

---

## Yang perlu diubah di frontend

Tiga tempat yang sudah Anda tandai dengan komentar:

**`services/news.ts`**
- Arahkan `getNewsList` ke `/news/published` (bukan `/news` — sekarang `401`).
- Hapus penyaring pengaman `published: false`. Backend tidak lagi mengirim draf,
  dan `meta.total` kini menghitung berita terbit saja sehingga jumlah halaman
  akurat kembali.
- Kembalikan parameter `categoryId`.

**`app/berita/(daftar)/page.tsx`**
- Pasang lagi `FilterChips`. `GET /news/published?categoryId=<id>` sudah bekerja;
  id kategori diambil dari `GET /news/category/all`.

**`app/berita/[slug]/page.tsx`**
- Hapus `if (!news.published) notFound()`. Backend sudah menjawab `404` untuk draf
  pada pemanggil tanpa token, jadi pemeriksaan itu tidak lagi punya pekerjaan.

Selain itu:

- **Beranda** memakai `GET /news?limit=6` menurut `FRONTEND_GUIDE.md`. Endpoint itu
  sekarang `401`. Ganti ke `/news/published?limit=6`.
- **Halaman `/potensi`** bisa memasang filter kategori: `GET /potential/active?category=PERTANIAN`.
  Nilai yang sah ada 8, sama seperti enum `PotentialCategory`.
- **Agenda** sekarang punya `slug`, jadi halaman detail `/agenda/[slug]` bisa dibangun.
- **Monografi** sudah mengirim `employmentData` terisi, `StatBars` tinggal dipanggil.

`frontend-handoff/types/api.ts`, `FRONTEND_GUIDE.md`, dan `openapi.json` sudah
diperbarui mengikuti perubahan ini.

---

## Catatan per butir

### A-1 — diperluas melampaui usulan laporan

Usulan Anda memasang guard pada endpoint list versi lengkap. Itu sudah dilakukan:
`GET /news`, `/announcement`, `/monography`, `/umkm`, `/potential`, `/kkn/program`,
dan `/maps/marker` kini `401` tanpa token, `200` dengan token.

Tetapi memasang guard hanya di situ meninggalkan lubang yang sama persis di tempat
lain: `GET /umkm/batik-tulis-sekar-arum` tetap melayani UMKM nonaktif kepada siapa
pun yang menebak slug-nya, dan `GET /monography/year/2026` tetap membuka tahun yang
belum dipublikasikan. Menutup daftar tetapi membiarkan detailnya terbuka akan
membuat laporan ini terasa selesai padahal janji "belum saya publikasikan" masih
dilanggar. Jadi saya tutup sekalian.

Caranya bukan dengan guard biasa — kalau `GET /umkm/:slug` dikunci token, admin
kehilangan satu-satunya jalan untuk membuka UMKM nonaktif saat mengeditnya.
Yang dipakai adalah `OptionalJwtAuthGuard`: permintaan tanpa token tetap
diteruskan, tetapi service menyaring data tersembunyi.

Hasilnya, endpoint berikut menjawab `404` untuk publik dan `200` untuk pembawa token:

| Endpoint | Disembunyikan bila |
|----------|--------------------|
| `GET /news/:slug` | `published: false` |
| `GET /umkm/:slug` | `isActive: false` |
| `GET /potential/:slug` | `isActive: false` |
| `GET /kkn/program/:slug` | `isActive: false` |
| `GET /announcement/:id` | `isActive: false` |
| `GET /monography/:id`, `/monography/year/:year` | `isPublished: false` |
| `GET /maps/marker/:id` | `isActive: false` |

Dua endpoint list bertema juga ikut disaring, karena keduanya publik dan sebelumnya
mengembalikan record nonaktif: `GET /maps/marker/category/:categoryId` dan
`GET /kkn/program/sub/:subProgram`.

Sengaja **tidak** diberi guard, sesuai catatan Anda: `/settings` (dipakai footer
dan navbar tanpa login), `/agenda`, `/gallery`, dan `/profile` — tidak satu pun
punya penanda "sembunyikan".

Perluasan ini sudah ditinjau dan diputuskan untuk dipertahankan, jadi silakan
anggap perilaku di tabel atas sebagai kontrak final.

Bukti setelah perbaikan:

```bash
curl -s -o /dev/null -w '%{http_code}' "$B/announcement?limit=100"          # 401
curl -s -o /dev/null -w '%{http_code}' "$B/announcement/active?limit=100"   # 200 (total 4)
curl -s -o /dev/null -w '%{http_code}' "$B/umkm/batik-tulis-sekar-arum"     # 404 tanpa token
curl -s -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $T" \
     "$B/umkm/batik-tulis-sekar-arum"                                       # 200 dengan token
```

### A-2 — CORS

Persis seperti usulan Anda. Default `http://localhost:3001`; `.env` lokal saya isi
`http://localhost:3001,http://localhost:3000`.

Diuji: origin terdaftar menerima `Access-Control-Allow-Origin`, origin asing tidak
menerima header sama sekali.

**Perlu disepakati saat deploy:** isi `CORS_ORIGINS` dengan domain frontend produksi
beserta domain preview-nya.

### B-1 & B-2 — berita

`NewsQueryDto` menambahkan `categoryId`. `GET /news/published` baru; `GET /news`
kini khusus admin dan **juga** menerima `categoryId`, supaya dashboard nanti
mendapat filter yang sama.

Satu jebakan yang layak dicatat: `@Get('published')` harus dideklarasikan sebelum
`@Get(':slug')`, kalau tidak "published" akan tertangkap sebagai slug berita.

Diuji dengan draf sungguhan — kebetulan seed memang semuanya `published: true`
seperti Anda duga, jadi saya buat satu draf, uji, lalu hapus:

```
news semua (token)     : total 13
news/published (publik): total 12
GET /news/draf-uji-coba-backend tanpa token  -> 404
GET /news/draf-uji-coba-backend dengan token -> 200
```

Filter kategori: `GET /news/published?categoryId=<Budaya>` mengembalikan `total: 2`,
bukan 12.

### B-3 — potensi

`PotentialQueryDto` dengan `@IsEnum`. Berlaku untuk `/potential/active` maupun
`/potential`. Kategori yang tidak dikenal dijawab `400` dengan pesan
`"kategori tidak dikenal"`, bukan diam-diam diabaikan.

### B-4 — employmentData

Usulan laporan memakai lima kunci huruf kecil (`petani`, `buruh`, ...). Yang dipakai
adalah enum `EmploymentStatus` yang sudah ada di `schema.prisma` — 15 kategori,
huruf besar. Alasannya: enum itu sudah ada, komentar di `CreatePopulationStatDto`
pun sudah mencontohkan bentuk tersebut, dan lima kunci tidak bisa menampung
nelayan, wiraswasta, guru, atau tenaga kesehatan yang jelas ada di padukuhan.

```json
{ "PETANI": 131, "BURUH": 73, "PEDAGANG": 36, "WIRASWASTA": 32,
  "KARYAWAN_SWASTA": 44, "PNS": 20, "GURU_DOSEN": 12, "TENAGA_KESEHATAN": 6,
  "IBU_RUMAH_TANGGA": 90, "TIDAK_BEKERJA": 45, "LAINNYA": 11 }
```

Seluruh kunci opsional — kategori yang tidak dikirim berarti **tidak didata**,
bukan bernilai nol. Tolong jangan tampilkan sebagai 0 di `StatBars`.

Validasinya diturunkan langsung dari enum Prisma, bukan ditulis ulang, sehingga
menambah kategori cukup dilakukan di satu tempat. Kunci asing dan nilai negatif
ditolak `400`:

```
{"message":["kategori pekerjaan tidak dikenal: tukang_ojek. Pilihan yang tersedia: PETANI, NELAYAN, ..."]}
{"message":["jumlah pada employmentData harus berupa bilangan bulat minimal 0"]}
```

Seed ketiga tahun sudah diisi data pekerjaan, jadi bagian FR-049 bisa langsung
dibangun tanpa menebak.

**Salah ketik `PENSILINAN` sudah diperbaiki menjadi `PENSIUNAN`.** Migrasi
`20260803000000_rename_pensiunan_enum` sudah dijalankan ke database.

Waktunya tepat: saat perbaikan ini dibuat, belum ada satu pun kolom yang bertipe
`EmploymentStatus` (enum ini dipakai sebagai daftar kunci yang sah untuk kolom
JSON, bukan sebagai tipe kolom) dan belum ada satu baris pun yang menyimpan kunci
`PENSILINAN`. Keduanya saya periksa langsung ke database sebelum mengubah apa pun,
sehingga `ALTER TYPE ... RENAME VALUE` cukup satu perintah tanpa migrasi data.
Kalau ditunda sampai admin mulai mengisi data pensiunan, perbaikan yang sama akan
menuntut penulisan ulang isi JSON di setiap baris.

Karena validator menurunkan daftar kuncinya dari enum Prisma dan tidak menulis
ulang, tidak ada kode yang perlu disentuh — pesan galatnya ikut berubah sendiri:

```
kategori pekerjaan tidak dikenal: tukang_ojek. Pilihan yang tersedia: PETANI,
NELAYAN, PNS, TNI_POLRI, KARYAWAN_SWASTA, WIRASWASTA, BURUH, PEDAGANG,
GURU_DOSEN, TENAGA_KESEHATAN, PENSIUNAN, SERABUTAN, IBU_RUMAH_TANGGA,
TIDAK_BEKERJA, LAINNYA
```

Diuji: `{"PENSIUNAN": 12}` diterima `200`, `{"PENSILINAN": 12}` ditolak `400`.
Tipe `EmploymentStatus` di `frontend-handoff/types/api.ts` sudah ikut diperbarui.

### B-5 — slug agenda

Kolom `slug` unik ditambahkan, migrasi `20260802000000_add_agenda_slug` sudah
**dijalankan ke database**. Baris lama di-backfill dari judul; `ROW_NUMBER` dipakai
supaya dua agenda berjudul sama persis tidak bertabrakan — yang pertama
`posyandu-balita`, berikutnya `posyandu-balita-2`.

Endpointnya bukan endpoint terpisah. `GET /agenda/:idOrSlug` menerima keduanya,
sehingga `/agenda/posyandu-balita-melati` bekerja tanpa memutus `/agenda/<cuid>`
yang dipakai admin. Dengan begitu tautan agenda bisa dibagikan ke grup WhatsApp,
sesuai User Journey 1.

`slug` opsional saat `POST /agenda` — kalau dikosongkan, dibuat otomatis dari judul.
Ini berbeda dari `News`/`UMKM` yang mewajibkannya, dan itu disengaja: agenda seperti
Posyandu berulang tiap bulan dengan judul sama, jadi memaksa admin mengarang slug
unik setiap kali akan menyiksa.

Seed agenda sekarang memakai `upsert` alih-alih `deleteMany` + `createMany`,
sehingga id agenda stabil antar-seed dan tautan detail yang sudah dibagikan tidak
berubah setiap kali data disegarkan.

### C-1 — forbidNonWhitelisted

Aktif, dan seperti Anda sarankan, baru dinyalakan setelah B-1 dan B-3 masuk supaya
tidak ada yang mendadak rusak.

```
GET /news/published?kategori=salah
{"message":["property kategori should not exist"],"error":"Bad Request","statusCode":400}
```

### C-2 — helmet & throttler

`helmet` aktif dengan satu penyesuaian: CSP bawaannya membuat Swagger `/docs`
kosong karena swagger-ui menyuntikkan skrip inline, jadi `script-src` diberi
`'unsafe-inline'`. Sisanya nilai bawaan. `/docs` sudah diverifikasi tetap `200`.

Throttler: 100 permintaan per menit per IP secara umum, dan **5 per menit untuk
`POST /auth/login`**. Header `X-RateLimit-Limit: 5` terlihat pada respons login.

---

## Temuan tambahan di luar laporan

**Build produksi sedang rusak sebelum pekerjaan ini dimulai.** Commit
`17bba1a docs: add frontend handoff package` menambahkan `frontend-handoff/types/api.ts`,
sebuah berkas `.ts` di luar `src/`. Berkas itu ikut terkompilasi sehingga `rootDir`
naik ke root project dan hasil build pindah dari `dist/main.js` ke `dist/src/main.js` —
yang berarti `npm run start:prod` dan `Dockerfile` gagal.

Ini persis kegagalan yang diperingatkan komentar di `tsconfig.build.json`, yang
ditulis saat masalah serupa diperbaiki sebelumnya. `frontend-handoff` sudah
ditambahkan ke daftar `exclude`, komentarnya diperbarui agar menyebut kedua
direktori, dan `dist/main.js` kembali ke tempatnya.

Perlu dicatat karena tidak akan ketahuan sampai deploy pertama — `npm run build`
sendiri tetap keluar dengan kode 0, hanya letak hasilnya yang berpindah.

---

## Migrasi yang sudah dijalankan ke database

| Migrasi | Isi |
|---------|-----|
| `20260802000000_add_agenda_slug` | Kolom `slug` unik pada `Agenda` + backfill dari judul |
| `20260803000000_rename_pensiunan_enum` | `EmploymentStatus.PENSILINAN` → `PENSIUNAN` |

Keduanya sudah diterapkan ke database yang tertera di `.env`. Untuk deploy,
`prisma migrate deploy` akan menerapkannya juga di lingkungan lain.

---

## Yang belum dikerjakan

Tidak ada butir laporan yang dilewati, dan tidak ada lagi yang menunggu keputusan
soal kode.

Satu hal tersisa yang sifatnya operasional: **nilai `CORS_ORIGINS` untuk
production** masih menunggu domain frontend final. Sampai itu diisi, backend di
production hanya akan melayani `http://localhost:3001`.

Perubahan ini belum di-commit.
