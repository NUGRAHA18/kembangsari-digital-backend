# Penyesuaian Peta Digital — Yang Berubah di Frontend

Backend menghapus seluruh fitur **rumah warga** dan mengubah peta menjadi
**peta titik penting**. Dokumen ini adalah daftar kerja untuk frontend yang
sudah terlanjur membangun halaman rumah — bukan panduan membangun dari nol
(itu ada di `FRONTEND_GUIDE.md` §3).

Ditulis 19 Agustus 2026, berdasarkan pembacaan langsung isi repo frontend
per commit `0ac9a05`.

---

## Ringkasan satu paragraf

Endpoint `/house/*` sudah tidak ada (404) dan tabelnya sudah di-drop dari
database beserta isinya — 25 rumah, 1 KK, 1 warga. Sebagai gantinya ada
`GET /maps/icon`, katalog ikon yang kini **divalidasi** backend, dan field
baru `MapMarker.icon`. Peta publik tidak akan meledak karena `safeFetch`
menelan galatnya, tapi seluruh dashboard rumah akan rusak, dan pemilih ikon
teks bebas di form kategori sekarang bisa dijawab `400`.

---

## 1. Hapus — 18 berkas

Seluruhnya menembak `/house/*` yang sudah 404:

```
app/(publik)/peta/rumah/[slug]/page.tsx
app/admin/(dasbor)/rumah/                     ← seluruh isi folder (7 berkas)
features/admin/house-families.tsx
features/admin/house-form.tsx
features/house/                               ← house.ts, relations.ts
services/house.ts
```

Lalu lepas jejaknya:

| Berkas | Yang dilepas |
|--------|--------------|
| `features/admin/admin-nav.tsx:52` | Menu `{ label: "Rumah Warga", href: "/admin/rumah" }` |
| `app/(publik)/peta/page.tsx` | Import & pemanggilan `getActiveHouses()`, `getHouseSummary()`, prop `houses`/`summary`, dan cabang `houses.data.length > 0` pada syarat render |
| `types/api.ts` | `House`, `HouseCount`, `HouseSummary`, `Family`, `Resident`, `FamilyRelation`, `HouseListResponse`, `Gender`, dan `'rumah'` di `UploadFolder` |

Salin ulang `types/api.ts` dan `openapi.json` dari paket handoff ini —
keduanya sudah bersih, jadi tidak perlu disunting tangan.

## 2. Bersihkan layer rumah dari komponen peta

**`features/maps/digital-map.tsx`** (565 baris) — buang:

- state `showHouses`, `focusedHouse`, `rtOrder`
- komponen `HouseLegend` dan `HouseDetail` beserta pemanggilannya
- prop `houses` dan `summary` pada `DigitalMap`

**`features/maps/map-view.tsx`** (298 baris) — buang:

- `createHouseIcon`, `drawableHouses`, prop `houses` / `rtOrder` /
  `focusedHouseId` / `onHouseSelect`
- import `colorForRt`, `houseTally` dari `@/features/house/house`
- `points` kembali menjadi `drawable` saja

Komentar di `map-view.tsx:218` yang berbunyi "peta yang hanya berisi rumah —
belum ada satu pun fasilitas umum terdata" sudah tidak berlaku dan sebaiknya
ikut dihapus, bukan dibiarkan menyesatkan pembaca berikutnya.

## 3. Pemilih ikon — ini yang benar-benar baru

`icon` sekarang **divalidasi backend**. Nama di luar katalog dijawab `400`,
baik pada kategori maupun pada titik.

**`features/admin/map-category-form.tsx:79`** memakai input teks bebas
(`defaultValue={initial.icon ?? ""}`). Itu harus menjadi pemilih yang diisi
dari `GET /maps/icon` — kalau dibiarkan, pengelola yang mengetik nama ikon
karangan sendiri baru tahu salahnya setelah menekan simpan.

Nilai ikon yang sudah ada di database aman: migrasi memetakan ulang
`people`→`holiday_village`, `group`→`groups`, `water`→`water_drop`, jadi
seluruh 17 kategori sekarang memegang nama yang sah.

**`features/admin/marker-form.tsx`** perlu field `icon` **baru** yang
opsional, dengan pilihan "Ikut ikon kategori" sebagai bawaan (`null`).

Bentuk responsnya array polos berisi kelompok, siap jadi `<optgroup>`:

```ts
type MapIconGroup = { group: string; icons: { name: string; label: string }[] };
const groups: MapIconGroup[] = await fetch(`${API}/maps/icon`).then((r) => r.json());
```

Tambahkan `getMapIcons()` di `services/maps.ts`. Isinya statis — ambil sekali
per sesi, tidak perlu di-fetch ulang tiap form dibuka.

## 4. Gambar ikonnya di pin

Ini bagian yang membuat "pilihan ikon lebih beragam" ada gunanya bagi warga.

Sekarang `features/maps/pin-colors.ts` membedakan pin **hanya lewat warna**
menurut urutan kategori, dan field `icon` tidak pernah dibaca sama sekali.
Dengan 17 kategori dan hanya 7 warna, dua kategori berbeda sudah pasti
berwarna kembar — makam pahlawan dan warung bisa tampil sebagai bulatan hijau
yang sama.

Gambar ikonnya di dalam pin, dengan urutan:

```ts
const ikon = marker.icon ?? marker.category?.icon ?? "place";
```

Nilainya nama ikon **Material Symbols**. Tulis apa adanya ke komponen ikon
yang dipakai; jangan membuat tabel terjemahan sendiri di frontend — katalognya
memang sengaja ditaruh di backend supaya satu daftar saja yang perlu dijaga.
Warna tetap berguna sebagai pembeda kedua, jadi `pin-colors.ts` tidak perlu
dibuang.

## 5. Yang **tidak** perlu diubah

Detail titik sudah dibuka di dalam jendela peta: `digital-map.tsx` punya
`MarkerDetail` di panel samping, `map-view.tsx` punya `<Popup>` Leaflet, dan
titik terpilih sudah tercermin di alamat lewat `?lokasi=<id>`. Permintaan
"klik titik → detail muncul di dalam peta, tanpa pindah halaman" **sudah
terpenuhi** untuk marker — yang berpindah halaman hanya rumah warga
(`/peta/rumah/[slug]`), dan halaman itu ikut dihapus di langkah 1.

`GET /maps/marker/active` sudah membawa deskripsi, alamat, telepon, foto,
ikon, dan `category` lengkap per titik, jadi jangan menambahkan
`GET /maps/marker/:id` saat pin diklik.

## 6. Isi petanya

Database sekarang berisi **6 titik** dan **17 kategori**. Lima kategori baru —
Gang / Jalan, Makam Pahlawan, Poskamling, Fasilitas Kesehatan, Fasilitas Umum —
sudah dipasang tapi belum ada isinya.

`batas_padukuhan.json` dan `jalan.json` di repo frontend tidak terpengaruh
perubahan ini: keduanya batas wilayah dan ruas jalan, bukan titik rumah warga.

---

## Urutan pengerjaan yang disarankan

1. Salin ulang `types/api.ts` + `openapi.json` dari paket handoff
2. Hapus 18 berkas di langkah 1, perbaiki `admin-nav.tsx` dan `peta/page.tsx`
3. `npm run build` — biarkan TypeScript menunjukkan sisa referensi yang
   terlewat, lebih cepat daripada mencarinya sendiri
4. Bersihkan layer rumah di dua komponen peta (langkah 2)
5. Baru kerjakan pemilih ikon dan penggambaran ikon (langkah 3 & 4)

Langkah 1–4 hanya penghapusan dan bisa selesai dalam sekali duduk. Langkah 5
adalah satu-satunya yang benar-benar menulis fitur baru.
