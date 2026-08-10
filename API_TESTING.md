# 📮 Panduan Testing API via Postman

Dokumentasi lengkap untuk menguji seluruh endpoint **Kembangsari Digital Backend** menggunakan Postman.

---

## 1. Informasi Umum

| Item | Nilai |
|------|-------|
| **Base URL (lokal)** | `http://localhost:3000/api/v1` |
| **Base URL (produksi)** | `https://kembangsari-backend.onrender.com/api/v1` |
| **Swagger / OpenAPI** | `http://localhost:3000/docs` |
| **Format request** | `application/json` |
| **Autentikasi** | JWT Bearer Token (header `Authorization: Bearer <token>`) |

> ⚠️ **Semua endpoint diawali `/api/v1`** karena API menggunakan URI versioning (`defaultVersion: '1'`).

### Akun Admin default (hasil seed)
| Field | Nilai |
|-------|-------|
| Email | `admin@kembangsari.id` |
| Password | `admin123` |

---

## 2. Setup Postman

### 2.1 Buat Environment
Buat **Environment** baru (mis. `Kembangsari - Local`) dengan variabel:

| Variable | Initial Value |
|----------|---------------|
| `base_url` | `http://localhost:3000/api/v1` |
| `token` | *(kosong, terisi otomatis setelah login)* |

Semua request memakai `{{base_url}}` sebagai prefix URL.

### 2.2 Auto-simpan token setelah login
Pada request **Login**, buka tab **Scripts → Post-response** (Postman v11) / **Tests** (versi lama), tempel:

```javascript
const res = pm.response.json();
if (res.accessToken) {
  pm.environment.set("token", res.accessToken);
  console.log("Token tersimpan ✔");
}
```

### 2.3 Kirim token otomatis di setiap request
Pada level **Collection → Authorization**, pilih:
- **Type**: `Bearer Token`
- **Token**: `{{token}}`

Dengan begitu setiap request yang butuh auth otomatis membawa token. Endpoint publik (GET) tetap bisa diakses tanpa token.

---

## 3. Konvensi Hak Akses

| Metode | Akses | Keterangan |
|--------|-------|------------|
| `GET` | 🌐 **Publik** | Tidak perlu token (data untuk halaman publik) |
| `POST` / `PATCH` / `DELETE` | 🔒 **Admin** | Wajib token JWT valid (dashboard admin) |

Jika mengakses endpoint 🔒 tanpa token → **401 Unauthorized**.

---

## 3b. Pagination & Pencarian

Seluruh endpoint list utama mengembalikan objek `{ data, meta }`, **bukan array polos**.

**Query yang tersedia:**

| Parameter | Tipe | Default | Keterangan |
|-----------|------|---------|------------|
| `page` | angka | `1` | Halaman yang diminta, minimal 1 |
| `limit` | angka | `10` | Data per halaman, maksimal 100 |
| `search` | teks | – | Pencarian bebas, tidak membedakan huruf besar/kecil |

**Contoh:** `GET /api/v1/news?page=2&limit=5&search=sampah`

```json
{
  "data": [ { "id": "...", "title": "...", "...": "..." } ],
  "meta": {
    "total": 12,
    "page": 2,
    "limit": 5,
    "lastPage": 3,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

Field yang dicari `search` berbeda per modul — misalnya News mencari di `title` & `content`, UMKM di `name`, `description`, & `address`.

**Pengecualian yang sengaja dibuat:**

- `GET /maps/marker/active` **tidak** dipaginasi dan tetap mengembalikan array polos, karena peta harus menggambar seluruh pin sekaligus.
- Daftar referensi berukuran kecil (kategori berita, kategori peta, settings, daftar gambar milik satu UMKM/Potensi) juga tetap array polos.
- Monography menerima `page` & `limit`, tetapi `search` diabaikan karena tidak punya kolom teks.

---

## 4. Urutan Testing yang Disarankan

Beberapa data saling bergantung (foreign key). Uji dengan urutan ini:

1. **Auth → Login** (dapatkan token)
2. **News → Create Category** (butuh `categoryId` untuk News)
3. **News → Create News**
4. **Maps → Create Category** → **Create Marker**
5. **Gallery → Create Album** → **Create Item**
6. **UMKM → Create UMKM** → **Create Image**
7. **Potential → Create Potential** → **Create Image**
8. **KKN → Create Program** → **Create Activity**
9. Modul mandiri: **Profile, Agenda, Announcement, Monography, Settings**

---

## 5. Daftar Endpoint & Contoh Request

Legenda: 🌐 = publik, 🔒 = perlu token admin.

### 5.1 🔑 Auth

| # | Method | Endpoint | Akses |
|---|--------|----------|-------|
| 1 | POST | `/auth/login` | 🌐 |

**POST** `{{base_url}}/auth/login`
```json
{
  "email": "admin@kembangsari.id",
  "password": "admin123"
}
```
Response:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiІ...",
  "user": { "id": "clx...", "name": "Administrator", "email": "admin@kembangsari.id", "role": "ADMIN" }
}
```

---

### 5.2 ❤️ Health

| Method | Endpoint | Akses |
|--------|----------|-------|
| GET | `/health` | 🌐 |

---

### 5.3 📄 Profile

| Method | Endpoint | Akses |
|--------|----------|-------|
| POST | `/profile` | 🔒 |
| GET | `/profile` | 🌐 |
| GET | `/profile/:slug` | 🌐 |
| PATCH | `/profile/:id` | 🔒 |
| DELETE | `/profile/:id` | 🔒 |

**POST** `{{base_url}}/profile`
```json
{
  "slug": "visi-misi",
  "title": "Visi & Misi Padukuhan Kembangsari",
  "content": "# Visi\n\nMewujudkan padukuhan yang maju...",
  "metaTitle": "Visi Misi Kembangsari",
  "metaDescription": "Visi dan misi resmi Padukuhan Kembangsari"
}
```

---

### 5.4 📰 News + Category

| Method | Endpoint | Akses |
|--------|----------|-------|
| POST | `/news/category` | 🔒 |
| GET | `/news/category/all` | 🌐 |
| GET | `/news/category/:id` | 🌐 |
| PATCH | `/news/category/:id` | 🔒 |
| DELETE | `/news/category/:id` | 🔒 |
| POST | `/news` | 🔒 |
| GET | `/news` | 🌐 |
| GET | `/news/:slug` | 🌐 |
| PATCH | `/news/:id` | 🔒 |
| DELETE | `/news/:id` | 🔒 |

**POST** `{{base_url}}/news/category`
```json
{ "name": "Olahraga", "slug": "olahraga" }
```

**POST** `{{base_url}}/news` (`createdById` diambil otomatis dari token)
```json
{
  "title": "Turnamen Voli Antar RT",
  "slug": "turnamen-voli-antar-rt",
  "content": "Turnamen voli tahunan akan digelar...",
  "thumbnail": "https://example.com/voli.jpg",
  "published": true,
  "categoryId": "<ID_KATEGORI>"
}
```

---

### 5.5 📅 Agenda

| Method | Endpoint | Akses |
|--------|----------|-------|
| POST | `/agenda` | 🔒 |
| GET | `/agenda` | 🌐 |
| GET | `/agenda/upcoming` | 🌐 |
| GET | `/agenda/:id` | 🌐 |
| PATCH | `/agenda/:id` | 🔒 |
| DELETE | `/agenda/:id` | 🔒 |

**POST** `{{base_url}}/agenda`
```json
{
  "title": "Rapat Koordinasi RW",
  "description": "Rapat bulanan pengurus RW",
  "location": "Balai Padukuhan",
  "startDate": "2026-09-01T19:00:00Z",
  "endDate": "2026-09-01T21:00:00Z"
}
```

---

### 5.6 📢 Announcement

| Method | Endpoint | Akses |
|--------|----------|-------|
| POST | `/announcement` | 🔒 |
| GET | `/announcement` | 🌐 |
| GET | `/announcement/active` | 🌐 |
| GET | `/announcement/:id` | 🌐 |
| PATCH | `/announcement/:id` | 🔒 |
| DELETE | `/announcement/:id` | 🔒 |

**POST** `{{base_url}}/announcement`
```json
{
  "title": "Jadwal Ronda Malam",
  "content": "Jadwal ronda diperbarui mulai minggu depan.",
  "isActive": true
}
```

---

### 5.7 📊 Monography (Statistik Penduduk)

| Method | Endpoint | Akses |
|--------|----------|-------|
| POST | `/monography` | 🔒 |
| GET | `/monography` | 🌐 |
| GET | `/monography/published` | 🌐 |
| GET | `/monography/year/:year` | 🌐 |
| GET | `/monography/:id` | 🌐 |
| PATCH | `/monography/:id` | 🔒 |
| DELETE | `/monography/:id` | 🔒 |

**POST** `{{base_url}}/monography`
```json
{
  "year": 2026,
  "totalPopulation": 520,
  "maleCount": 260,
  "femaleCount": 260,
  "educationSD": 100,
  "educationSLTP": 85,
  "educationSLTA": 130,
  "educationS1": 55,
  "employmentData": { "PETANI": 120, "WIRASWASTA": 40, "PNS": 15 },
  "religionIslam": 500,
  "religionProtestant": 10,
  "familyHeadCount": 155,
  "familyCount": 155,
  "rtCount": 4,
  "rwCount": 2,
  "isPublished": true
}
```
> Catatan: `year` bersifat **unik**. Membuat data dengan tahun yang sudah ada → **409 Conflict**.

---

### 5.8 🗺️ Maps (Category + Marker)

| Method | Endpoint | Akses |
|--------|----------|-------|
| POST | `/maps/category` | 🔒 |
| GET | `/maps/category` | 🌐 |
| GET | `/maps/category/:id` | 🌐 |
| PATCH | `/maps/category/:id` | 🔒 |
| DELETE | `/maps/category/:id` | 🔒 |
| POST | `/maps/marker` | 🔒 |
| GET | `/maps/marker` | 🌐 |
| GET | `/maps/marker/active` | 🌐 |
| GET | `/maps/marker/category/:categoryId` | 🌐 |
| GET | `/maps/marker/:id` | 🌐 |
| PATCH | `/maps/marker/:id` | 🔒 |
| DELETE | `/maps/marker/:id` | 🔒 |

**POST** `{{base_url}}/maps/category`
```json
{ "name": "Posyandu", "slug": "posyandu", "icon": "local_hospital" }
```

**POST** `{{base_url}}/maps/marker`
```json
{
  "name": "Posyandu Melati",
  "description": "Posyandu balita RW 01",
  "latitude": -7.795600,
  "longitude": 110.163500,
  "address": "Padukuhan Kembangsari RT 02",
  "phone": "081234567890",
  "isActive": true,
  "categoryId": "<ID_KATEGORI_PETA>"
}
```
> 🗑️ Menghapus kategori peta akan **otomatis menghapus semua marker** di dalamnya (cascade).

---

### 5.9 🖼️ Gallery (Album + Item)

| Method | Endpoint | Akses |
|--------|----------|-------|
| POST | `/gallery/album` | 🔒 |
| GET | `/gallery/album` | 🌐 |
| GET | `/gallery/album/:slug` | 🌐 |
| PATCH | `/gallery/album/:id` | 🔒 |
| DELETE | `/gallery/album/:id` | 🔒 |
| POST | `/gallery/item` | 🔒 |
| GET | `/gallery/item/featured` | 🌐 |
| GET | `/gallery/item/album/:albumId` | 🌐 |
| GET | `/gallery/item/:id` | 🌐 |
| PATCH | `/gallery/item/:id` | 🔒 |
| DELETE | `/gallery/item/:id` | 🔒 |

**POST** `{{base_url}}/gallery/album`
```json
{ "name": "HUT RI ke-81", "slug": "hut-ri-ke-81", "description": "Dokumentasi peringatan HUT RI" }
```

**POST** `{{base_url}}/gallery/item` (`type`: `FOTO` atau `VIDEO`)
```json
{
  "type": "FOTO",
  "url": "https://example.com/lomba.jpg",
  "caption": "Lomba balap karung",
  "isFeatured": true,
  "albumId": "<ID_ALBUM>"
}
```
> 🗑️ Menghapus album akan **otomatis menghapus semua item** di dalamnya (cascade).

---

### 5.10 🏪 UMKM (UMKM + Image)

| Method | Endpoint | Akses |
|--------|----------|-------|
| POST | `/umkm` | 🔒 |
| GET | `/umkm` | 🌐 |
| GET | `/umkm/active` | 🌐 |
| GET | `/umkm/:slug` | 🌐 |
| PATCH | `/umkm/:id` | 🔒 |
| DELETE | `/umkm/:id` | 🔒 |
| POST | `/umkm/image` | 🔒 |
| GET | `/umkm/image/umkm/:umkmId` | 🌐 |
| GET | `/umkm/image/:id` | 🌐 |
| PATCH | `/umkm/image/:id` | 🔒 |
| DELETE | `/umkm/image/:id` | 🔒 |

**POST** `{{base_url}}/umkm`
```json
{
  "name": "Batik Kembangsari",
  "slug": "batik-kembangsari",
  "description": "Batik tulis khas Kembangsari",
  "address": "Padukuhan Kembangsari",
  "phone": "081234567890",
  "whatsapp": "6281234567890",
  "instagram": "@batikkembangsari",
  "latitude": -7.795500,
  "longitude": 110.163400,
  "isActive": true
}
```

**POST** `{{base_url}}/umkm/image`
```json
{ "url": "https://example.com/batik.jpg", "caption": "Motif parang", "isPrimary": true, "umkmId": "<ID_UMKM>" }
```

---

### 5.11 🌾 Potential (Potensi + Image)

| Method | Endpoint | Akses |
|--------|----------|-------|
| POST | `/potential` | 🔒 |
| GET | `/potential` | 🌐 |
| GET | `/potential/active` | 🌐 |
| GET | `/potential/:slug` | 🌐 |
| PATCH | `/potential/:id` | 🔒 |
| DELETE | `/potential/:id` | 🔒 |
| POST | `/potential/image` | 🔒 |
| GET | `/potential/image/potential/:potentialId` | 🌐 |
| GET | `/potential/image/:id` | 🌐 |
| PATCH | `/potential/image/:id` | 🔒 |
| DELETE | `/potential/image/:id` | 🔒 |

**POST** `{{base_url}}/potential` (`category`: `PERTANIAN`, `PETERNAKAN`, `PERKEBUNAN`, `PERIKANAN`, `KERAJINAN`, `WISATA`, `KULINER`, `LAINNYA`)
```json
{
  "name": "Kebun Kopi Kembangsari",
  "slug": "kebun-kopi-kembangsari",
  "category": "PERKEBUNAN",
  "description": "Perkebunan kopi robusta lereng bukit",
  "address": "Padukuhan Kembangsari",
  "contactPerson": "Pak Tani",
  "contactPhone": "081234567890",
  "isActive": true
}
```

---

### 5.12 🎓 KKN (Program + Activity)

| Method | Endpoint | Akses |
|--------|----------|-------|
| POST | `/kkn/program` | 🔒 |
| GET | `/kkn/program` | 🌐 |
| GET | `/kkn/program/active` | 🌐 |
| GET | `/kkn/program/sub/:subProgram` | 🌐 |
| GET | `/kkn/program/:slug` | 🌐 |
| PATCH | `/kkn/program/:id` | 🔒 |
| DELETE | `/kkn/program/:id` | 🔒 |
| POST | `/kkn/activity` | 🔒 |
| GET | `/kkn/activity/program/:programId` | 🌐 |
| GET | `/kkn/activity/:id` | 🌐 |
| PATCH | `/kkn/activity/:id` | 🔒 |
| DELETE | `/kkn/activity/:id` | 🔒 |

`subProgram` (enum): `RUMAH_BELAJAR`, `PEKARANGAN_PRODUKTIF`, `PENGELOLAAN_SAMPAH`, `PENERANGAN_JALAN`.

**POST** `{{base_url}}/kkn/program`
```json
{
  "subProgram": "PENGELOLAAN_SAMPAH",
  "title": "Bank Sampah Kembangsari",
  "slug": "bank-sampah-kembangsari",
  "description": "Program bank sampah tingkat padukuhan",
  "content": "# Bank Sampah\n\nProgram ini...",
  "isActive": true
}
```

**POST** `{{base_url}}/kkn/activity`
```json
{
  "title": "Sosialisasi pemilahan sampah",
  "description": "Sosialisasi ke ibu-ibu PKK",
  "date": "2026-08-10T09:00:00Z",
  "programId": "<ID_PROGRAM>"
}
```

---

### 5.13 ⚙️ Settings

| Method | Endpoint | Akses |
|--------|----------|-------|
| GET | `/settings` | 🌐 |
| GET | `/settings/:key` | 🌐 |
| PATCH | `/settings/:key` | 🔒 |

**PATCH** `{{base_url}}/settings/site_name` (bersifat **upsert** — dibuat jika key belum ada)
```json
{ "value": "Portal Padukuhan Kembangsari" }
```
Key yang tersedia dari seed: `site_name`, `site_description`, `site_logo`, `site_favicon`, `site_banner`, `address`, `phone`, `email`, `instagram`, `facebook`, `youtube`, `footer_text`, `about_us`, `map_latitude`, `map_longitude`, `map_zoom`.

---

### 5.14 📤 Upload Gambar

Semua endpoint upload **wajib token admin**. Berkas disimpan di Supabase Storage.

| Method | Endpoint | Akses |
|--------|----------|-------|
| POST | `/upload?folder=berita` | 🔒 |
| POST | `/upload/multiple?folder=galeri` | 🔒 |
| DELETE | `/upload` | 🔒 |

**Prasyarat:** isi `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, dan `SUPABASE_STORAGE_BUCKET` di `.env`, lalu buat bucket dengan opsi **Public bucket** aktif di Supabase Dashboard → Storage. Selama belum diisi, endpoint membalas **503** dengan pesan yang menjelaskan langkahnya.

**Batasan:**

- Format: `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/avif`
- Ukuran maksimal **5 MB** per berkas → jika lewat, **413 Payload Too Large**
- Maksimal **10 berkas** per permintaan pada `/upload/multiple`
- `folder` harus salah satu dari: `berita`, `galeri`, `umkm`, `potensi`, `kkn`, `peta`, `profil`, `pengaturan`, `umum` (default `umum`)

**POST** `{{base_url}}/upload?folder=berita` — di Postman pilih tab **Body → form-data**, key `file` bertipe **File**.

Respons 201:
```json
{
  "path": "berita/6f1c2f4e-1f0a-4c33-9c2f-2f1c2f4e1f0a.webp",
  "url": "https://<project-ref>.supabase.co/storage/v1/object/public/kembangsari-media/berita/6f1c2f4e-....webp",
  "size": 184320,
  "mimeType": "image/webp",
  "originalName": "foto-kegiatan.webp"
}
```

Nilai `url` itulah yang disimpan ke field gambar milik modul lain — misalnya `thumbnail` pada News, atau `url` pada GalleryItem.

**POST** `{{base_url}}/upload/multiple?folder=galeri` — key `files` bertipe **File**, boleh dipilih beberapa sekaligus. Membalas array berisi objek yang sama seperti di atas.

**DELETE** `{{base_url}}/upload` — menerima path objek maupun URL publik lengkap:
```json
{ "path": "berita/6f1c2f4e-1f0a-4c33-9c2f-2f1c2f4e1f0a.webp" }
```

---

## 6. Skenario Uji Cepat (Smoke Test)

| Langkah | Request | Ekspektasi |
|---------|---------|------------|
| 1 | `POST /auth/login` dengan kredensial admin | 200 + `accessToken` |
| 2 | `GET /news` tanpa token | 200 + `{ data, meta }` |
| 3 | `POST /news` **tanpa** token | 401 Unauthorized |
| 4 | `POST /news` dengan token + `categoryId` valid | 201 data berita baru |
| 5 | `POST /news` dengan `categoryId` ngawur | 400 Bad Request (FK invalid) |
| 6 | `POST /news/category` dengan slug duplikat | 409 Conflict |
| 7 | `GET /news/xxx-tidak-ada` | 404 Not Found |
| 8 | `DELETE /gallery/album/:id` (album berisi item) | 200, item ikut terhapus |
| 9 | `GET /news?page=2&limit=5` | 200, `meta.page` = 2, `data` berisi 5 item |
| 10 | `GET /news?limit=999` | 400, pesan `limit maksimal 100` |
| 11 | `GET /news?search=sampah` | 200, hanya berita yang cocok |
| 12 | `GET /maps/marker/active` | 200 + **array polos** (bukan `{ data, meta }`) |
| 13 | `POST /upload` tanpa token | 401 Unauthorized |
| 14 | `POST /upload` dengan berkas > 5 MB | 413 Payload Too Large |
| 15 | `POST /upload` dengan berkas PDF | 400, format tidak didukung |

---

## 7. Kode Status yang Umum

| Kode | Arti |
|------|------|
| `200 / 201` | Sukses |
| `400` | Validasi gagal / relasi (FK) tidak valid |
| `401` | Token tidak ada / tidak valid |
| `404` | Data tidak ditemukan |
| `409` | Duplikat (slug / nama / tahun yang unik) |
| `500` | Kesalahan server |

---

## 8. Import Cepat ke Postman

Cara termudah: buka **Postman → Import → Link**, lalu masukkan URL Swagger JSON:
```
http://localhost:3000/docs-json
```
Postman akan otomatis membuat collection dari seluruh endpoint (lengkap dengan skema request). Setelah itu set Authorization collection ke `Bearer {{token}}` seperti pada langkah 2.3.
