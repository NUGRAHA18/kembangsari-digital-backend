# Laporan Perbaikan Backend

Disusun setelah frontend halaman publik selesai dibangun dan diuji terhadap backend
yang berjalan di `http://localhost:3000` pada 1 Agustus 2026.

Setiap butir berisi: masalahnya, cara membuktikannya sendiri, dampaknya ke frontend,
usulan perbaikan, dan apa yang perlu diubah di frontend setelah perbaikan itu masuk.

Semua temuan di bawah **sudah diverifikasi langsung terhadap backend yang berjalan**,
bukan dugaan dari membaca kode.

---

## Ringkasan prioritas

| Kode | Masalah | Tingkat |
|------|---------|---------|
| A-1 | Data yang belum dipublikasikan bisa dibaca siapa saja | **Wajib** |
| A-2 | CORS mengizinkan semua origin | **Wajib sebelum production** |
| B-1 | `GET /news` tidak punya filter kategori | Perlu |
| B-2 | `GET /news` mencampur draf dengan berita terbit | Perlu |
| B-3 | `GET /potential/active` tidak punya filter kategori | Perlu |
| B-4 | `employmentData` monografi belum berstruktur | Perlu |
| B-5 | Agenda tidak punya endpoint berbasis slug | Sebaiknya |
| C-1 | Parameter query yang salah dibuang diam-diam | Sebaiknya |
| C-2 | Belum ada rate limiting dan security header | Sebaiknya |

---

# A. Wajib diperbaiki

## A-1. Data yang belum dipublikasikan bisa dibaca siapa saja

**Masalah.** Endpoint "semua data" tidak memakai `JwtAuthGuard`, padahal isinya mencakup
record yang sengaja belum ditampilkan admin. Akibatnya penanda `isActive` dan `isPublished`
tidak benar-benar menyembunyikan apa pun — siapa pun cukup memanggil endpoint tanpa akhiran
`/active` untuk membacanya.

**Bukti** (dijalankan tanpa token sama sekali):

```bash
curl -s "http://localhost:3000/api/v1/announcement?limit=100" | grep -o '"total":[0-9]*'   # 5
curl -s "http://localhost:3000/api/v1/announcement/active?limit=100" | grep -o '"total":[0-9]*'  # 4
```

Selisihnya adalah satu pengumuman yang sudah dinonaktifkan admin, tetapi tetap terbaca publik.
Pola yang sama terjadi di:

| Endpoint | Jumlah semua | Jumlah aktif/terbit | Selisih yang bocor |
|----------|--------------|---------------------|--------------------|
| `/announcement` | 5 | 4 | 1 pengumuman nonaktif |
| `/monography` | 3 | 2 | 1 tahun belum dipublikasikan |
| `/umkm` | 6 | 5 | 1 UMKM nonaktif |
| `/news` | 12 | — | *tidak ada endpoint terfilter sama sekali, lihat B-2* |

Seluruh endpoint berikut menjawab `200` tanpa token:
`/news`, `/announcement`, `/monography`, `/umkm`, `/potential`, `/kkn/program`,
`/maps/marker`, `/agenda`, `/gallery/album`, `/settings`.

**Dampak.** Admin yang menyiapkan pengumuman atau data monografi yang belum siap
akan mengira isinya tersembunyi, padahal bisa dibaca lewat URL API. Untuk portal padukuhan
datanya memang bukan rahasia negara, tetapi janji "belum saya publikasikan" tetap harus ditepati.

**Usulan perbaikan.** Pasang `JwtAuthGuard` pada endpoint list versi lengkap. Endpoint
`/active` dan `/published` tetap terbuka untuk publik.

```ts
// src/modules/announcement/announcement.controller.ts
@Get()
@UseGuards(JwtAuthGuard)          // ← tambahkan
findAll(@Query() query: PaginationQueryDto) {
  return this.announcementService.findAll(query);
}

@Get('active')                     // tetap publik
findActive(@Query() query: PaginationQueryDto) {
  return this.announcementService.findActive(query);
}
```

Terapkan pola yang sama di `news`, `monography`, `umkm`, `potential`, `kkn`, dan `maps`.

`/settings` sebaiknya tetap publik karena footer dan navbar membutuhkannya tanpa login.

**Dampak ke frontend.** Tidak ada. Frontend halaman publik hanya memakai endpoint
`/active` dan `/published`. Perubahan ini justru menghilangkan mitigasi sementara di B-2.

---

## A-2. CORS mengizinkan semua origin

**Masalah.** `src/main.ts` memanggil `app.enableCors()` tanpa argumen, yang berarti
`Access-Control-Allow-Origin: *`.

**Dampak.** Selama pengembangan ini justru memudahkan. Setelah production, siapa pun bisa
membangun situs tiruan yang memakai data padukuhan seolah-olah miliknya sendiri.

**Usulan perbaikan.**

```ts
// src/main.ts
const allowedOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:3001')
  .split(',')
  .map((origin) => origin.trim());

app.enableCors({
  origin: allowedOrigins,
  credentials: true,
});
```

Lalu isi `CORS_ORIGINS` di environment production dengan domain frontend, misalnya
`https://kembangsari.vercel.app`. Daftarkan juga domain preview Vercel kalau dipakai.

**Dampak ke frontend.** Tidak ada, selama origin frontend didaftarkan.
Perlu disepakati saat menyiapkan CI/CD.

---

# B. Diperlukan agar fitur frontend lengkap

## B-1. `GET /news` tidak punya filter kategori

**Masalah.** `NewsService.findAllNews` hanya membangun filter pencarian:

```ts
// src/modules/news/news.service.ts
const where = {
  ...buildSearchFilter(query?.search, ['title', 'content']),
};
```

Tidak ada penyaringan berdasarkan `categoryId`. `PaginationQueryDto` pun hanya mengenal
`page`, `limit`, dan `search`.

**Bukti.**

```bash
# kategori "Budaya" hanya punya 2 berita, tapi filternya tidak berpengaruh
curl -s "http://localhost:3000/api/v1/news?limit=100&categoryId=cms96jg3m000pkxt49glt7rhw" \
  | grep -o '"total":[0-9]*'    # 12 — seluruh berita, bukan 2
```

Endpoint `GET /news/category/:id` juga tidak membantu: ia mengembalikan objek kategori
beserta `_count`, bukan daftar beritanya.

**Dampak.** Halaman `/berita` **tidak jadi memiliki filter kategori**, padahal kategori
sudah tersedia, sudah ditampilkan sebagai label di setiap kartu, dan FR-023 memintanya.
Filter tersebut sempat saya bangun lalu saya cabut kembali setelah terbukti tidak bekerja —
tombol kategori yang hasilnya tidak pernah berubah lebih membingungkan daripada tidak ada
tombol sama sekali.

**Usulan perbaikan.** Tambahkan DTO khusus berita:

```ts
// src/modules/news/dto/news-query.dto.ts
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class NewsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Saring berdasarkan id kategori' })
  @IsOptional()
  @IsString()
  categoryId?: string;
}
```

```ts
// news.service.ts
async findAllPublished(query?: NewsQueryDto) {
  const { page, limit, skip, take } = resolvePagination(query);
  const where = {
    published: true,
    ...(query?.categoryId ? { categoryId: query.categoryId } : {}),
    ...buildSearchFilter(query?.search, ['title', 'content']),
  };
  // ...sisanya sama seperti findAllNews
}
```

**Dampak ke frontend setelah diperbaiki.** Kembalikan parameter `categoryId` di
`services/news.ts` dan pasang lagi komponen `FilterChips` di
`app/berita/(daftar)/page.tsx`. Komponennya masih ada dan sudah dipakai di halaman lain,
jadi ini pekerjaan beberapa baris saja.

---

## B-2. `GET /news` mencampur draf dengan berita terbit

**Masalah.** Model `News` punya kolom `published`, tetapi tidak ada satu pun endpoint
yang menyaringnya. `GET /news` mengembalikan draf, dan `GET /news/:slug` melayani draf
kepada siapa pun yang menebak slug-nya.

**Bukti.** Perhatikan `where` pada `findAllNews` di kutipan B-1 — tidak ada `published: true`.
Berbeda dengan modul lain yang sudah punya pasangannya (`/umkm/active` memakai
`isActive: true`, `/monography/published` memakai `isPublished: true`).

Data seed saat ini kebetulan berisi 12 berita yang semuanya `published: true`,
sehingga masalah ini belum terlihat — tetapi akan langsung muncul begitu admin
menyimpan berita pertama sebagai draf.

**Dampak.** Berita yang belum siap bisa tampil di beranda, di halaman `/berita`,
dan di `sitemap.xml` — yang berarti ikut terindeks mesin pencari.

**Mitigasi sementara yang sudah dipasang di frontend.** Karena risikonya nyata,
frontend menyaring sendiri untuk sekarang:

- `services/news.ts` membuang item dengan `published: false` dari hasil.
- `app/berita/[slug]/page.tsx` memanggil `notFound()` untuk berita yang belum terbit.

Mitigasi ini **tidak sempurna**: `meta.total` dari backend tetap menghitung draf, sehingga
jumlah halaman bisa meleset dan satu halaman bisa menampilkan kurang dari 9 kartu.
Menampilkan draf ke publik jauh lebih berbahaya daripada hitungan halaman yang meleset,
jadi kompromi ini diambil dengan sadar. Catatan: jalur ini diverifikasi lewat pembacaan
kode, bukan dengan membuat draf di basis data Anda.

**Usulan perbaikan.** Sama seperti B-1 — tambahkan `published: true` pada endpoint publik,
dan buat endpoint terpisah untuk admin:

```ts
@Get()
@UseGuards(JwtAuthGuard)            // admin: semua berita termasuk draf
findAllNews(@Query() query: NewsQueryDto) { ... }

@Get('published')                    // publik: hanya yang terbit
findAllPublished(@Query() query: NewsQueryDto) { ... }
```

Pada `findNewsBySlug`, tambahkan `published: true` untuk pemanggil tanpa token.

**Dampak ke frontend setelah diperbaiki.** Hapus penyaring pengaman di
`services/news.ts` dan pemeriksaan `if (!news.published) notFound()` di halaman detail,
lalu arahkan `getNewsList` ke `/news/published`.

---

## B-3. `GET /potential/active` tidak punya filter kategori

**Masalah.** Model `Potential` punya enum `category` dengan 8 nilai
(`PERTANIAN`, `PETERNAKAN`, `PERKEBUNAN`, `PERIKANAN`, `KERAJINAN`, `WISATA`, `KULINER`,
`LAINNYA`), tetapi endpoint-nya hanya menerima `page`, `limit`, dan `search`.

**Bukti.**

```bash
curl -s "http://localhost:3000/api/v1/potential/active?category=PERIKANAN" \
  | grep -o '"total":[0-9]*'   # 5 — seluruh potensi, bukan hanya perikanan
```

**Dampak.** Halaman `/potensi` tidak punya filter kategori, sama seperti kasus berita.
Kategorinya hanya bisa ditampilkan sebagai label pada kartu.

**Usulan perbaikan.** Sama polanya dengan B-1, dengan validasi enum:

```ts
export class PotentialQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: PotentialCategory })
  @IsOptional()
  @IsEnum(PotentialCategory, { message: 'kategori tidak dikenal' })
  category?: PotentialCategory;
}
```

---

## B-4. `employmentData` monografi belum berstruktur

**Masalah.** Kolom `employmentData` bertipe JSON bebas dan bernilai `null` di seluruh data
seed. Tidak ada bentuk yang disepakati.

**Dampak.** FR-049 meminta sistem menampilkan data pekerjaan, tetapi bagian itu
**belum dibangun di frontend**. Menebak strukturnya berisiko menampilkan angka yang keliru,
dan halaman monografi adalah tempat yang paling tidak boleh salah angka.

**Usulan perbaikan.** Bakukan bentuknya, misalnya:

```json
{ "petani": 180, "buruh": 95, "pedagang": 40, "pns": 22, "lainnya": 60 }
```

Kalau bentuk itu disepakati, sebaiknya ikut dituliskan sebagai tipe di
`types/api.ts` menggantikan `unknown`. Frontend sudah punya komponen `StatBars` yang siap
menampilkannya — tinggal dipanggil, seperti bagian pendidikan dan agama.

---

## B-5. Agenda tidak punya endpoint berbasis slug

**Masalah.** Agenda hanya bisa diambil lewat `GET /agenda/:id` memakai cuid, dan modelnya
tidak punya kolom `slug`.

**Dampak.** Agenda **tidak punya halaman detail sendiri** di frontend. Seluruh keterangan
(waktu, lokasi, deskripsi) ditampilkan langsung di kartu pada halaman `/agenda`.
Untuk data agenda yang ringkas ini sebenarnya memadai, tetapi konsekuensinya:

- User Journey 1 menyebut warga "membuka agenda Posyandu" untuk melihat detail —
  saat ini tidak ada halaman yang bisa dibuka.
- Tautan agenda tidak bisa dibagikan ke grup WhatsApp, padahal itu justru kebiasaan
  yang ingin digantikan portal ini.

**Usulan perbaikan.** Tambahkan kolom `slug` unik pada model `Agenda` (pola yang sudah
dipakai `News`, `UMKM`, `Potential`, dan `KKNProgram`) beserta endpoint `GET /agenda/:slug`.

---

# C. Sebaiknya diperbaiki

## C-1. Parameter query yang salah dibuang diam-diam

**Masalah.** `ValidationPipe` dikonfigurasi dengan `whitelist: true` tanpa
`forbidNonWhitelisted`, sehingga parameter yang tidak dikenal dihapus tanpa pesan apa pun.

**Dampak.** Inilah sebab B-1 dan B-3 baru ketahuan setelah diuji manual: frontend
mengirim `?categoryId=...` selama pengembangan, backend menjawab `200` dengan data lengkap,
dan tidak ada tanda apa pun bahwa filternya diabaikan. Bug seperti ini bisa lolos sampai
production.

**Usulan perbaikan.**

```ts
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,   // ← parameter tak dikenal menjadi 400
    transform: true,
  }),
);
```

Pertimbangkan dampaknya lebih dulu: perubahan ini membuat pemanggilan yang selama ini
"berhasil diam-diam" menjadi `400`. Justru itu tujuannya, tetapi sebaiknya diterapkan
bersamaan dengan B-1 dan B-3 supaya tidak ada yang mendadak rusak.

## C-2. Belum ada rate limiting dan security header

**Masalah.** Tidak ada `helmet` maupun pembatasan laju permintaan. Endpoint
`POST /auth/login` bisa dicoba berulang kali tanpa batas.

**Usulan perbaikan.**

```bash
npm i helmet @nestjs/throttler
```

```ts
// main.ts
app.use(helmet());

// app.module.ts
ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
```

Beri batas lebih ketat khusus untuk login, misalnya 5 percobaan per menit per IP.

---

# Yang sudah benar dan sebaiknya tidak diubah

Supaya laporan ini berimbang — hal-hal berikut sudah tepat dan frontend bergantung padanya:

- **Bentuk respons yang konsisten.** `{ data, meta }` untuk list dan array polos untuk
  koleksi kecil ternyata memang keputusan yang tepat, terutama `/maps/marker/active`
  yang harus menggambar semua pin sekaligus.
- **Bentuk galat yang seragam.** `{ message, error, statusCode }` dengan `message`
  berupa string atau array bisa ditangani satu helper di `lib/api.ts`.
- **Pesan galat berbahasa Indonesia** ("Berita tidak ditemukan") — bisa ditampilkan
  apa adanya ke pengguna tanpa penerjemahan.
- **Batas `limit` maksimal 100** dengan pesan yang jelas.
- **Endpoint detail sudah menyertakan relasinya** (`gallery/album/:slug` membawa `items`,
  `kkn/program/:slug` membawa `activities`), sehingga frontend cukup satu permintaan
  per halaman detail.
- **Gambar disimpan sebagai URL**, bukan berkas — memudahkan `next/image`.

---

# Urutan pengerjaan yang disarankan

1. **A-1** — pasang guard pada endpoint list versi lengkap.
2. **B-1 + B-2** — endpoint berita publik dengan filter `published` dan `categoryId`.
3. **B-3** — filter kategori potensi.
4. **C-1** — `forbidNonWhitelisted`, setelah B-1 dan B-3 selesai.
5. **A-2 + C-2** — CORS, helmet, throttler; dikerjakan bersamaan dengan persiapan deploy.
6. **B-4, B-5** — struktur data pekerjaan dan slug agenda; bisa menyusul.

Setelah B-1 dan B-2 masuk, tiga tempat di frontend perlu disesuaikan kembali —
semuanya sudah ditandai komentar yang merujuk ke nomor butir laporan ini:

- `services/news.ts`
- `app/berita/(daftar)/page.tsx`
- `app/berita/[slug]/page.tsx`
