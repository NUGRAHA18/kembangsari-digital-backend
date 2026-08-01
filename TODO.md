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

## Phase 4: Belum Dikerjakan

- [x] Isi `SUPABASE_SERVICE_ROLE_KEY` di `.env` + bucket publik `kembangsari-media`
      — sudah aktif dan teruji (upload, upload ganda, hapus, akses publik)
- [ ] Hapus berkas lama di storage saat record dihapus atau gambar diganti
      (saat ini menghapus record tidak menghapus objek di bucket)
- [ ] Batasi CORS ke domain frontend sebelum production
      (`app.enableCors()` di `src/main.ts` masih terbuka untuk semua origin)
- [ ] Unit test & e2e test (baru ada scaffold `test/app.e2e-spec.ts`)
- [ ] Role guard: bedakan hak akses ADMIN vs EDITOR
      (enum `Role` sudah ada di schema tapi belum dipakai untuk otorisasi)
- [ ] Tentukan target deploy (Render / Railway) setelah kartu kredit siap
