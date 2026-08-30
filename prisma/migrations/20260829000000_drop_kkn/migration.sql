-- Fitur Program KKN dihapus. Padukuhan Kembangsari tidak menjalankan program
-- KKN sebagai layanan yang perlu dipelihara di situs desa: isinya dokumentasi
-- kegiatan mahasiswa yang selesai bersama masa KKN-nya, sementara pengelola
-- portal harus terus merawat menu, form, dan fotonya. Dokumentasi semacam itu
-- tetap bisa tayang lewat Berita dan Galeri.
--
-- Tabel KKNProgram/KKNActivity dibuang beserta isinya. Penghapusan ini TIDAK
-- bisa dibatalkan dengan migrasi balik: barisnya ikut hilang, bukan hanya
-- strukturnya. Itu memang yang diminta.
--
-- Foto program dan kegiatan yang telanjur diunggah menjadi berkas yatim di
-- bucket penyimpanan. Jalankan `npm run sweep:orphans` setelah migrasi ini
-- untuk membersihkannya.

-- DropTable
DROP TABLE IF EXISTS "public"."KKNActivity";

-- DropTable
DROP TABLE IF EXISTS "public"."KKNProgram";

-- DropEnum
DROP TYPE IF EXISTS "public"."KKNSubProgram";
