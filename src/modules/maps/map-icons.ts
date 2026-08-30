/**
 * Katalog ikon peta digital.
 *
 * Nilainya adalah nama ikon **Material Symbols** — sama seperti yang sudah
 * dipakai kategori peta sejak seed pertama ('home', 'mosque', 'storefront').
 * Frontend cukup menuliskannya apa adanya ke dalam ikon Material Symbols,
 * tanpa peta terjemahan tersendiri di sisinya.
 *
 * Katalognya ditaruh di backend, bukan di frontend, karena backend yang
 * memvalidasi: `icon` yang tidak ada di daftar ini ditolak 400. Dengan begitu
 * dashboard tidak pernah menyimpan nama ikon salah ketik yang baru ketahuan
 * saat pinnya digambar sebagai kotak kosong.
 *
 * Menambah ikon cukup menambah satu baris di sini — tidak ada migrasi, karena
 * kolomnya TEXT biasa. Menghapus baris di sini TIDAK menghapus nilai yang
 * terlanjur tersimpan; titik lama tetap menyimpan nama ikonnya sampai
 * pengelola menyuntingnya.
 */

export interface MapIconOption {
  /** Nama ikon Material Symbols, nilai yang disimpan di kolom `icon`. */
  name: string;
  /** Nama yang dibaca pengelola di dashboard. */
  label: string;
}

export interface MapIconGroup {
  /** Judul kelompok di pemilih ikon. */
  group: string;
  icons: MapIconOption[];
}

/**
 * Dikelompokkan supaya pemilih ikon di dashboard bisa langsung memakainya
 * sebagai daftar bersekat, bukan seratus ikon dalam satu kisi tanpa judul.
 */
export const MAP_ICON_GROUPS: MapIconGroup[] = [
  {
    group: 'Pemerintahan & Warga',
    icons: [
      { name: 'home', label: 'Rumah Dukuh' },
      { name: 'holiday_village', label: 'Rumah RT' },
      { name: 'groups', label: 'Rumah RW' },
      { name: 'meeting_room', label: 'Balai Padukuhan' },
      { name: 'account_balance', label: 'Kantor Pemerintahan' },
      { name: 'gavel', label: 'Pos Musyawarah' },
      { name: 'campaign', label: 'Pos Pengumuman' },
    ],
  },
  {
    group: 'Ibadah',
    icons: [
      { name: 'mosque', label: 'Masjid / Mushola' },
      { name: 'church', label: 'Gereja' },
      { name: 'temple_hindu', label: 'Pura' },
      { name: 'temple_buddhist', label: 'Vihara' },
      { name: 'synagogue', label: 'Rumah Ibadah Lain' },
    ],
  },
  {
    group: 'Kesehatan',
    icons: [
      { name: 'local_hospital', label: 'Puskesmas / Pustu' },
      { name: 'vaccines', label: 'Posyandu' },
      { name: 'pregnant_woman', label: 'Bidan' },
      { name: 'medical_services', label: 'Klinik' },
      { name: 'local_pharmacy', label: 'Apotek' },
      { name: 'emergency', label: 'Titik Gawat Darurat' },
    ],
  },
  {
    group: 'Pendidikan',
    icons: [
      { name: 'school', label: 'Sekolah' },
      { name: 'child_care', label: 'PAUD / TK' },
      { name: 'menu_book', label: 'Rumah Belajar' },
      { name: 'local_library', label: 'Perpustakaan' },
    ],
  },
  {
    group: 'Ekonomi & UMKM',
    icons: [
      { name: 'storefront', label: 'UMKM / Toko' },
      { name: 'restaurant', label: 'Warung Makan' },
      { name: 'local_cafe', label: 'Kedai / Angkringan' },
      { name: 'bakery_dining', label: 'Produsen Makanan' },
      { name: 'handyman', label: 'Kerajinan / Bengkel' },
      { name: 'shopping_basket', label: 'Pasar' },
      { name: 'savings', label: 'Koperasi / Simpan Pinjam' },
      { name: 'local_gas_station', label: 'Pengisian BBM' },
    ],
  },
  {
    group: 'Pertanian & Peternakan',
    icons: [
      { name: 'agriculture', label: 'Lahan Pertanian' },
      { name: 'grass', label: 'Sawah / Tegalan' },
      { name: 'forest', label: 'Kebun / Hutan Rakyat' },
      { name: 'pets', label: 'Kandang Ternak' },
      { name: 'water_drop', label: 'Sumber Air / Irigasi' },
    ],
  },
  {
    group: 'Jalan & Wilayah',
    icons: [
      { name: 'signpost', label: 'Gang / Jalan' },
      { name: 'fork_right', label: 'Persimpangan' },
      { name: 'add_road', label: 'Ruas Jalan Baru' },
      { name: 'directions_walk', label: 'Jalan Setapak' },
      { name: 'bridge', label: 'Jembatan' },
      { name: 'my_location', label: 'Batas Wilayah' },
      { name: 'lightbulb', label: 'Penerangan Jalan' },
    ],
  },
  {
    group: 'Umum & Sosial',
    icons: [
      { name: 'security', label: 'Poskamling' },
      { name: 'sports_soccer', label: 'Lapangan' },
      { name: 'park', label: 'Taman / Ruang Terbuka' },
      { name: 'water_full', label: 'Sumur / Tandon Air' },
      { name: 'delete', label: 'Bank Sampah / TPS' },
      { name: 'wc', label: 'MCK Umum' },
      { name: 'wifi', label: 'Titik Internet Warga' },
      { name: 'local_police', label: 'Pos Keamanan' },
      { name: 'fire_truck', label: 'Titik Pemadam' },
    ],
  },
  {
    group: 'Budaya & Wisata',
    icons: [
      { name: 'military_tech', label: 'Makam Pahlawan' },
      { name: 'landscape', label: 'Makam Umum' },
      { name: 'monument', label: 'Tugu / Monumen' },
      { name: 'museum', label: 'Cagar Budaya' },
      { name: 'theater_comedy', label: 'Sanggar Seni' },
      { name: 'photo_camera', label: 'Spot Wisata' },
      { name: 'hiking', label: 'Jalur Wisata' },
    ],
  },
  {
    group: 'Lainnya',
    icons: [
      { name: 'place', label: 'Titik Umum' },
      { name: 'star', label: 'Titik Penting' },
      { name: 'info', label: 'Titik Informasi' },
      { name: 'flag', label: 'Penanda Bebas' },
    ],
  },
];

/** Seluruh nama ikon yang sah, datar, untuk validasi DTO. */
export const MAP_ICON_NAMES: string[] = MAP_ICON_GROUPS.flatMap((g) =>
  g.icons.map((i) => i.name),
);

/** Ikon yang dipakai bila kategori maupun titiknya tidak memilih apa pun. */
export const DEFAULT_MAP_ICON = 'place';
