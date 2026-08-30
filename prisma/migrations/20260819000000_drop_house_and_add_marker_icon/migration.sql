-- Peta digital dikembalikan menjadi peta titik penting, bukan peta persebaran
-- rumah warga. Tabel House/Family/Resident menyimpan nama, tahun lahir, jenis
-- kelamin, hubungan keluarga, dan nomor Kartu Keluarga per rumah — data warga
-- yang tidak punya alasan untuk hidup di balik situs publik. Tabelnya dibuang
-- beserta isinya; titik yang memang layak tampil dipasang ulang lewat
-- MapMarker dari dashboard.
--
-- Penghapusan ini TIDAK bisa dibatalkan dengan migrasi balik: barisnya ikut
-- hilang, bukan hanya strukturnya. Itu memang yang diminta.

-- DropTable
DROP TABLE IF EXISTS "public"."Resident";

-- DropTable
DROP TABLE IF EXISTS "public"."Family";

-- DropTable
DROP TABLE IF EXISTS "public"."House";

-- DropEnum
DROP TYPE IF EXISTS "public"."FamilyRelation";

-- DropEnum: MarkerCategory tidak pernah dipakai kolom mana pun. Isinya daftar
-- kategori titik yang sekarang menjadi baris di tabel MapCategory.
DROP TYPE IF EXISTS "public"."MarkerCategory";

-- AlterTable: ikon per titik. Kosong berarti titik ikut ikon kategorinya.
ALTER TABLE "public"."MapMarker" ADD COLUMN "icon" TEXT;

-- CreateIndex
CREATE INDEX "MapMarker_isActive_idx" ON "public"."MapMarker"("isActive");

-- Penyelarasan sekali jalan dengan katalog ikon baru.
--
-- Sebelum ini `icon` adalah teks bebas, jadi ada baris yang menyimpan nama
-- ikon di luar katalog. Terhitung saat migrasi ini ditulis, database berisi
-- tiga di antaranya: 'people' (Rumah RT), 'group' (Rumah RW), dan 'water'
-- (Mata Air). Mulai sekarang API menolak nama di luar katalog, dan kategori
-- yang masih memegang nama lama akan ditolak 400 begitu pengelola menyunting
-- kategorinya tanpa mengganti ikonnya. Ketiganya dipetakan ke padanannya;
-- nama lain yang tak terduga dikosongkan supaya jatuh ke ikon bawaan 'place'.
UPDATE "public"."MapCategory" SET "icon" = 'holiday_village' WHERE "icon" = 'people';
UPDATE "public"."MapCategory" SET "icon" = 'groups' WHERE "icon" = 'group';
UPDATE "public"."MapCategory" SET "icon" = 'water_drop' WHERE "icon" = 'water';

UPDATE "public"."MapCategory" SET "icon" = NULL
WHERE "icon" IS NOT NULL AND "icon" NOT IN (
  'home', 'holiday_village', 'groups', 'meeting_room', 'account_balance', 'gavel',
  'campaign', 'mosque', 'church', 'temple_hindu', 'temple_buddhist', 'synagogue',
  'local_hospital', 'vaccines', 'pregnant_woman', 'medical_services', 'local_pharmacy', 'emergency',
  'school', 'child_care', 'menu_book', 'local_library', 'storefront', 'restaurant',
  'local_cafe', 'bakery_dining', 'handyman', 'shopping_basket', 'savings', 'local_gas_station',
  'agriculture', 'grass', 'forest', 'pets', 'water_drop', 'signpost',
  'fork_right', 'add_road', 'directions_walk', 'bridge', 'my_location', 'lightbulb',
  'security', 'sports_soccer', 'park', 'water_full', 'delete', 'wc',
  'wifi', 'local_police', 'fire_truck', 'military_tech', 'landscape', 'monument',
  'museum', 'theater_comedy', 'photo_camera', 'hiking', 'place', 'star',
  'info', 'flag'
);
