# Fitur Program KKN Dihapus — Yang Berubah di Frontend

Backend menghapus seluruh fitur **Program KKN**. Endpoint `/kkn/*` sudah tidak
ada (404), tabel `KKNProgram`/`KKNActivity` di-drop beserta isinya, dan folder
unggahan `kkn` tidak lagi diterima `/upload`.

Dokumen ini adalah daftar kerja untuk frontend yang sudah terlanjur membangun
halamannya — bukan panduan membangun dari nol. Disusun dari pembacaan langsung
isi repo frontend per commit `0ac9a05`.

Ditulis 29 Agustus 2026. Sepola dengan `PERUBAHAN-PETA-FRONTEND.md`; kerjakan
berkas itu lebih dulu kalau belum selesai.

---

## Kenapa dihapus

Isinya dokumentasi kegiatan mahasiswa yang selesai bersama masa KKN-nya,
sementara pengelola portal harus terus merawat menu, form, dan fotonya seumur
hidup situs. Dokumentasi semacam itu tetap bisa tayang lewat **Berita** dan
**Galeri**, yang memang dirancang untuk kegiatan yang datang dan pergi.

Empat program lama (Rumah Belajar, Pekarangan Produktif, Pengelolaan Sampah,
Penerangan Jalan) beserta seluruh kegiatannya **ikut terhapus dari database** —
bukan disembunyikan. Kalau isinya masih ingin tayang, salin dulu teksnya
menjadi berita sebelum backend versi baru dinaikkan.

---

## 1. Hapus — 16 berkas

Seluruhnya menembak `/kkn/*` yang sudah 404:

```
app/(publik)/program-kkn/                     ← seluruh isi folder (3 berkas)
app/admin/(dasbor)/program-kkn/               ← seluruh isi folder (8 berkas)
features/kkn/                                 ← kkn-card.tsx, sub-programs.ts
features/admin/kkn-program-form.tsx
features/admin/kkn-activity-form.tsx
services/kkn.ts
```

Setelah folder `app/(publik)/program-kkn/` hilang, rute `/program-kkn` dan
`/program-kkn/[slug]` menjadi 404. Itu memang yang diinginkan — jangan
memasang `redirects` di `next.config.ts` ke halaman lain, karena tidak ada
halaman pengganti yang isinya sepadan.

## 2. Lepas jejaknya — 13 berkas

Yang benar-benar mengubah tampilan:

| Berkas | Yang dilepas |
|--------|--------------|
| `features/admin/admin-nav.tsx` | baris 49 (`{ label: "Program KKN", href: "/admin/program-kkn", Icon: GraduationCap }`) dan import `GraduationCap` di baris 9 |
| `lib/navigation.ts` | baris 46, menu publik `Program KKN` |
| `app/(publik)/page.tsx` | import `KknCard` & `getActiveKknPrograms`, entri `kknPrograms` di `Promise.all`, prop `kknProgramCount`, dan seluruh `<Section>` "Program KKN" (baris 131–151) |
| `features/home/stats.tsx` | prop `kknProgramCount`, item `{ label: "Program KKN", … }`, import `Sprout` — **lalu ganti `lg:grid-cols-4` menjadi `lg:grid-cols-3`**, kalau tidak kartunya menyisakan satu kolom kosong |
| `app/sitemap.ts` | import `getActiveKknPrograms`, rute statis `/program-kkn`, entri `programs` di `Promise.all`, dan blok pemetaan `/program-kkn/${item.slug}` |
| `types/api.ts` | `KKNProgram`, `KKNActivity`, `KKNSubProgram`, `KKNProgramQuery`, `AdminKKNProgramQuery`, `KKNProgramListResponse`, `KKNActivityListResponse`, dan `'kkn'` di `UploadFolder` |

Salin ulang `types/api.ts` dan `openapi.json` dari paket handoff ini —
keduanya sudah bersih, jadi tidak perlu disunting tangan.

Sisanya hanya komentar yang jadi menyesatkan kalau dibiarkan:

| Berkas | Baris | Isi |
|--------|-------|-----|
| `features/admin/roles.ts` | 8 | merujuk `features/kkn/sub-programs.ts` sebagai contoh pola — ganti ke `features/potential/categories.ts` yang disebut di baris sebelumnya |
| `features/admin/status-filter.ts` | 8 | daftar modul ber-`isActive`, buang "program KKN" |
| `components/ui/markdown.tsx` | 6 | "Profil dan Program KKN" → "Profil" |
| `app/globals.css` | 203 | "(profil, program KKN)" → "(profil)" |
| `README.md` | 55, 65 | baris tabel `/program-kkn` dan sebutan di rute `/` |
| `CLAUDE.md` | 106, 112, 125, 133, 135, 199, 205–206, 588–590, 593, 615, 635, 786 | seluruh sebutan `/kkn/program` dan Program KKN |

`CLAUDE.md` di repo frontend (794 baris) **bukan** salinan `CLAUDE.md` di paket
handoff ini (176 baris) — ia sudah dikembangkan sendiri dan berisi banyak
catatan khas frontend. Jangan ditimpa; sunting ketiga belas barisnya satu per
satu. `FRONTEND_GUIDE.md` sebaliknya memang salinan, dan yang di paket ini
lebih baru — timpa saja.

### `lib/format.ts` menjadi punya dua fungsi mati

`toDateInput` (baris 155) dan `fromDateInput` (baris 169) hanya dipakai
`features/admin/kkn-activity-form.tsx` dan
`app/admin/(dasbor)/program-kkn/actions.ts` — keduanya dihapus di langkah 1,
jadi sesudahnya tidak ada satu pun pemanggil.

Hapus keduanya beserta komentar di baris 146–154. Jangan tertukar dengan
`toDateTimeLocal`/`fromDateTimeLocal` tepat di atasnya, yang dipakai form
Agenda dan tetap diperlukan. Kalau lebih suka menyimpannya untuk nanti, beri
komentar bahwa ia memang belum dipakai — fungsi tanpa pemanggil dan tanpa
keterangan akan dibaca orang berikutnya sebagai sisa yang terlupa.

## 3. Unggahan: folder `kkn` ditolak

`POST /upload` dan `/upload/multiple` sekarang hanya menerima `folder` berikut:

```
berita  galeri  umkm  potensi  peta  profil  pengaturan  umum
```

Mengirim `kkn` dijawab `400`. Setelah langkah 1 selesai tidak ada lagi
pemanggil yang mengirimkannya, tapi periksa sekali lagi kalau ada helper
unggah yang menyimpan nama folder sebagai konstanta.

Foto program dan kegiatan yang telanjur diunggah menjadi berkas yatim di
bucket. Backend membersihkannya sendiri lewat `npm run sweep:orphans --
--delete`; frontend tidak perlu melakukan apa pun.

## 4. Yang **tidak** berubah

- Seluruh modul lain — berita, agenda, pengumuman, monografi, galeri, UMKM,
  potensi, peta, profil, pengaturan, pengelola — tidak tersentuh sama sekali.
- Bentuk respons, pagination, saringan status, dan aturan `401`/`404` tetap
  seperti yang tertulis di `FRONTEND_GUIDE.md`.
- `components/ui/markdown.tsx` tetap dipakai: isi `content` pada **Profil**
  masih berupa Markdown. Yang berubah hanya komentarnya.
- `lib/format.ts` — `toDateTimeLocal`/`fromDateTimeLocal` tetap dipakai form
  Agenda dan tidak tersentuh.

---

## Urutan pengerjaan yang disarankan

1. Salin ulang `types/api.ts`, `openapi.json`, dan `FRONTEND_GUIDE.md` dari
   paket handoff — **tapi bukan `CLAUDE.md`**, lihat catatan di langkah 2
2. Hapus 16 berkas di langkah 1
3. `npm run build` — biarkan TypeScript menunjukkan sisa referensi yang
   terlewat, lebih cepat daripada mencarinya sendiri
4. Perbaiki `admin-nav.tsx`, `navigation.ts`, `page.tsx`, `stats.tsx`,
   `sitemap.ts` (langkah 2)
5. `grep -ri kkn .` sekali lagi untuk menyisir komentar yang tertinggal

Seluruhnya penghapusan; tidak ada satu pun fitur baru yang perlu ditulis.
Sekali duduk cukup.
