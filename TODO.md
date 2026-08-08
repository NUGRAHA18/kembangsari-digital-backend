# TODO

## Phase 2: Implementasi CRUD Modules (✅ Selesai)

### Batch 1: Modul Sederhana
- [x] Profile (Profil Padukuhan)
- [x] News (Berita) + Category
- [x] Agenda
- [x] Announcement (Pengumuman)

### Batch 2: Modul Data & Peta
- [x] Monography (PopulationStat)
- [x] Maps (MapCategory + MapMarker)

### Batch 3: Modul Galeri & Ekonomi
- [x] Gallery (GalleryAlbum + GalleryItem)
- [x] UMKM (UMKM + UMKMImage)
- [x] Potential (Potential + PotentialImage)

### Batch 4: Modul Program & Settings
- [x] KKN (KKNProgram + KKNActivity)
- [x] Settings

### Batch 5: Integrasi
- [x] Update app.module.ts
- [x] Update seed.ts
- [x] Build & Test

---

## Phase 3: Penyempurnaan API (✅ Selesai)

- [x] Pagination + pencarian (`?page`, `?limit`, `?search`) di semua endpoint list
  - Respons list berubah menjadi `{ data, meta }`
  - `/maps/marker/active` sengaja tetap array polos (peta butuh semua pin)
- [x] Modul upload gambar ke Supabase Storage
  - `POST /upload`, `POST /upload/multiple`, `DELETE /upload`
  - Validasi format & ukuran (maks 5 MB), terproteksi JWT
- [x] Seed data contoh realistis (12 berita, 6 UMKM, 5 potensi, 3 album, 4 program KKN)
  - Seed kini idempoten — dijalankan berulang tidak menghasilkan duplikat

---

## Phase 4: Perbaikan dari laporan frontend putaran kedua (✅ Selesai)

Jawaban lengkap ada di `JAWABAN-LAPORAN-BACKEND-2.md`.

- [x] A-1: dokumentasi kontrak lengkap — 103 respons berskema, 0 DTO kosong
  - `@ApiProperty` di seluruh DTO, kelas entity untuk setiap model
  - `ApiPaginatedOkResponse` untuk bentuk `{ data, meta }`
  - `npm run openapi` menghasilkan `frontend-handoff/openapi.json` tanpa DB
- [x] B-2/B-5: saringan status & kategori di daftar bertoken
  - `?published=` untuk `/news` & `/monography`
  - `?isActive=` untuk `/announcement`, `/umkm`, `/potential`, `/kkn/program`, `/maps/marker`
  - `?categoryId=` di `/maps/marker`, `?subProgram=` di `/kkn/program`
- [x] B-3: `isPrimary` gambar UMKM & potensi dijaga dalam transaksi
- [x] B-4: hapus berkas lama di storage saat record dihapus **atau gambar diganti**
- [x] C-3: `employmentData: null` diterjemahkan eksplisit ke `Prisma.DbNull`
- [x] C-6: `PATCH`/`DELETE /profile` menerima id maupun slug

---

## Phase 5: Persiapan Deployment (✅ Selesai kecuali yang menunggu keputusan)

- [x] Isi `SUPABASE_SERVICE_ROLE_KEY` di `.env` + bucket publik `kembangsari-media`
      — sudah aktif dan teruji (upload, upload ganda, hapus, akses publik)
- [x] Role guard: bedakan hak akses ADMIN vs EDITOR
      — `@AdminOnly()` di 16 endpoint `DELETE` + `PATCH /settings/:key`.
      EDITOR tetap bisa membuat & mengubah konten, tapi tidak menghapusnya.
      `DELETE /upload` sengaja tidak dibatasi: itu bagian dari alur unggah
      si editor sendiri, dan membatasinya justru menghasilkan berkas yatim.
- [x] Unit test & e2e test
      — 18 unit test (invarian `isPrimary` UMKM + `RolesGuard`), 6 e2e.
      `test/app.e2e-spec.ts` sebelumnya berisi boilerplate Nest yang memanggil
      `GET /` dan mengharapkan `"Hello World!"`, jadi selalu gagal.
- [x] Sapu berkas yatim — `npm run sweep:orphans` (lihat DEPLOY.md).
      Bawaannya laporan saja; berkas < 24 jam dilewati.
      Penyapuan pertama: 2 objek di bucket, keduanya masih dirujuk, 0 yatim.
- [x] Lengkapi env deploy di `render.yaml`
      — `CORS_ORIGINS`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`,
      `SUPABASE_STORAGE_BUCKET`, `RUN_SEED` sebelumnya tidak ada sama sekali,
      sehingga upload akan mati dan CORS memblokir frontend di production.
- [x] Perbaiki jalur seed di production
      — `npm ci` dengan `NODE_ENV=production` membuang devDependencies,
      jadi `prisma` & `tsx` dipindah ke dependencies. Entrypoint kini
      menjalankan seed bila `RUN_SEED=true`, karena Render free tier tidak
      punya Shell untuk menjalankannya manual.
- [x] Tahan terhadap penolakan koneksi pertama dari pooler Supabase
      — terukur: 1 dari 6 percobaan koneksi ditolak lalu langsung berhasil.
      `PrismaService` mencoba ulang sampai 5 kali agar container tidak mati
      saat boot hanya karena kebetulan menjadi pembuka koneksi.

### Menunggu keputusan / langkah manual

- [ ] Isi `CORS_ORIGINS` dengan domain frontend production
      (kodenya sudah siap di `main.ts`; tinggal diisi begitu domain final)
- [ ] Tentukan target deploy (Render / Railway) setelah kartu kredit siap
- [ ] Ganti password admin bawaan (`admin123`) setelah deploy pertama
