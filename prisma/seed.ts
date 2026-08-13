import {
  PrismaClient,
  PotentialCategory,
  KKNSubProgram,
  GalleryType,
  type Category,
  type MapCategory,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

/**
 * Gambar contoh yang deterministik (seed sama -> gambar sama), supaya
 * tampilan frontend tidak berubah-ubah setiap kali seed dijalankan.
 * Ganti dengan URL hasil endpoint /api/v1/upload setelah Supabase Storage aktif.
 */
const photo = (seed: string, w = 1200, h = 800) =>
  `https://picsum.photos/seed/${seed}/${w}/${h}`;

/**
 * Titik tengah Padukuhan Kembangsari yang sebenarnya.
 *
 * Seluruh koordinat contoh di berkas ini disusun di sekitarnya. Sebelumnya
 * klasternya berpusat di `-7.79558, 110.16349` — ~13,8 km ke barat daya,
 * di luar padukuhan — dan itu terbawa ke produksi lewat penanda peta,
 * UMKM, potensi, dan titik tengah peta di tabel Setting.
 */
const PUSAT_PADUKUHAN = { latitude: -7.690025, longitude: 110.228583 };

/**
 * Penanda peta contoh berbeda dari isi seed yang lain: bloknya diawali
 * `mapMarker.deleteMany()`, satu-satunya penghapusan menyeluruh yang
 * tersisa di seed ini. Menjalankannya di produksi membuang seluruh titik
 * lokasi yang sudah dipasang pengelola lewat dashboard.
 *
 * Karena itu blok ini hanya berjalan di luar produksi. SEED_DEMO_MARKERS=true
 * tetap disediakan untuk memaksanya, misalnya saat menyiapkan lingkungan
 * peragaan.
 */
const seedDemoMarkers =
  process.env.SEED_DEMO_MARKERS === 'true' ||
  process.env.NODE_ENV !== 'production';

/** Tanggal relatif terhadap hari ini, agar agenda lampau & mendatang selalu masuk akal. */
const daysFromNow = (days: number, hour = 8) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
};

async function main() {
  console.log('Mulai seeding...\n');

  // ==================== USER ====================
  const adminEmail = 'admin@kembangsari.id';
  const hashedPassword = await bcrypt.hash('admin123', 10);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: 'Administrator',
      email: adminEmail,
      password: hashedPassword,
      role: 'ADMIN',
    },
  });
  console.log('✓ User admin');

  // ==================== SETTINGS ====================
  const settingsData = [
    { key: 'site_name', value: 'Padukuhan Kembangsari' },
    {
      key: 'site_description',
      value: 'Portal Informasi Resmi Padukuhan Kembangsari',
    },
    { key: 'site_logo', value: photo('logo-kembangsari', 512, 512) },
    { key: 'site_favicon', value: photo('favicon-kembangsari', 64, 64) },
    { key: 'site_banner', value: photo('banner-kembangsari', 1920, 640) },
    {
      key: 'address',
      value:
        'Padukuhan Kembangsari, Kalurahan Banjararum, Kapanewon Kalibawang, Kabupaten Kulon Progo, Daerah Istimewa Yogyakarta 55672',
    },
    { key: 'phone', value: '0274-123456' },
    { key: 'email', value: 'info@kembangsari.id' },
    { key: 'instagram', value: 'https://instagram.com/kembangsari.id' },
    { key: 'facebook', value: 'https://facebook.com/kembangsari.id' },
    { key: 'youtube', value: 'https://youtube.com/@kembangsari' },
    {
      key: 'footer_text',
      value: '© 2026 Padukuhan Kembangsari. Seluruh hak cipta dilindungi.',
    },
    {
      key: 'about_us',
      value:
        'Padukuhan Kembangsari adalah salah satu padukuhan di Kalurahan Banjararum, Kapanewon Kalibawang, Kabupaten Kulon Progo. Dikenal dengan potensi pertanian, kerajinan bambu, dan semangat gotong royong warganya.',
    },
    { key: 'map_latitude', value: PUSAT_PADUKUHAN.latitude.toFixed(6) },
    { key: 'map_longitude', value: PUSAT_PADUKUHAN.longitude.toFixed(6) },
    { key: 'map_zoom', value: '15' },
  ];

  // `update: {}`, bukan `update: { value }`. Seluruh isi tabel ini bisa
  // diubah pengelola lewat dashboard, jadi menimpanya saat seed diulang
  // berarti mengembalikan nama situs, banner, dan titik tengah peta ke
  // nilai contoh — persis pekerjaan yang baru saja selesai dibetulkan.
  // Seed di sini hanya bertugas mengisi yang belum ada, sama seperti
  // upsert user admin di atas.
  for (const setting of settingsData) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }
  console.log(`✓ ${settingsData.length} pengaturan situs`);

  // ==================== PROFILE ====================
  const profilesData = [
    {
      slug: 'sejarah',
      title: 'Sejarah Padukuhan Kembangsari',
      content: `# Sejarah Padukuhan Kembangsari

Nama Kembangsari berasal dari dua kata dalam bahasa Jawa: *kembang* yang berarti bunga, dan *sari* yang berarti inti atau pati. Konon, wilayah ini dahulu merupakan hamparan kebun bunga yang menjadi sumber penghidupan warga.

## Masa Awal

Padukuhan ini mulai dihuni sekitar awal abad ke-19 oleh beberapa keluarga petani yang membuka lahan di lereng perbukitan Menoreh.

## Perkembangan

Seiring waktu, Kembangsari berkembang menjadi padukuhan dengan empat Rukun Tetangga dan dua Rukun Warga, dengan mata pencaharian utama bertani dan berkebun.`,
      thumbnail: photo('sejarah-kembangsari'),
      metaTitle: 'Sejarah Padukuhan Kembangsari',
      metaDescription:
        'Asal usul nama dan perkembangan Padukuhan Kembangsari dari masa ke masa.',
    },
    {
      slug: 'visi-misi',
      title: 'Visi dan Misi',
      content: `# Visi

Mewujudkan Padukuhan Kembangsari yang mandiri, sejahtera, dan berbudaya.

# Misi

1. Meningkatkan kualitas pelayanan kepada warga
2. Mengembangkan potensi ekonomi lokal melalui UMKM
3. Melestarikan budaya dan kearifan lokal
4. Menjaga kelestarian lingkungan hidup
5. Memperkuat semangat gotong royong antarwarga`,
      thumbnail: photo('visi-misi-kembangsari'),
      metaTitle: 'Visi dan Misi Padukuhan Kembangsari',
      metaDescription: 'Visi dan misi pembangunan Padukuhan Kembangsari.',
    },
    {
      slug: 'struktur-organisasi',
      title: 'Struktur Organisasi',
      content: `# Struktur Organisasi Padukuhan Kembangsari

## Dukuh
Bapak Suparjo

## Ketua RW
- RW 01: Bapak Sutrisno
- RW 02: Bapak Wagiman

## Ketua RT
- RT 01: Bapak Slamet
- RT 02: Bapak Darmaji
- RT 03: Bapak Ngadiran
- RT 04: Bapak Sukirman`,
      thumbnail: photo('struktur-kembangsari'),
      metaTitle: 'Struktur Organisasi Padukuhan Kembangsari',
      metaDescription: 'Susunan perangkat dan pengurus Padukuhan Kembangsari.',
    },
  ];

  for (const profile of profilesData) {
    await prisma.profile.upsert({
      where: { slug: profile.slug },
      update: profile,
      create: profile,
    });
  }
  console.log(`✓ ${profilesData.length} halaman profil`);

  // ==================== CATEGORIES (News) ====================
  const categoriesData = [
    { name: 'Kegiatan', slug: 'kegiatan' },
    { name: 'Pengumuman', slug: 'pengumuman' },
    { name: 'Pemerintahan', slug: 'pemerintahan' },
    { name: 'Pembangunan', slug: 'pembangunan' },
    { name: 'Sosial', slug: 'sosial' },
    { name: 'Budaya', slug: 'budaya' },
  ];

  const categories: Category[] = [];
  for (const cat of categoriesData) {
    categories.push(
      await prisma.category.upsert({
        where: { slug: cat.slug },
        update: { name: cat.name },
        create: cat,
      }),
    );
  }
  console.log(`✓ ${categories.length} kategori berita`);

  // ==================== NEWS ====================
  // Sengaja 12 berita agar pagination (?page & ?limit) langsung terasa.
  const newsData = [
    {
      title: 'Selamat Datang di Portal Informasi Padukuhan Kembangsari',
      content:
        'Portal informasi resmi Padukuhan Kembangsari resmi diluncurkan. Melalui website ini, warga dapat mengakses berita terkini, agenda kegiatan, data monografi, peta fasilitas umum, hingga profil UMKM yang ada di padukuhan kami.',
      categoryIndex: 0,
    },
    {
      title: 'Gotong Royong Bersih Padukuhan Sambut Musim Hujan',
      content:
        'Warga Padukuhan Kembangsari menggelar kerja bakti membersihkan saluran air dan selokan sepanjang jalan utama. Kegiatan yang diikuti lebih dari 80 warga ini bertujuan mencegah genangan saat musim hujan tiba.',
      categoryIndex: 4,
    },
    {
      title: 'Posyandu Melati Raih Predikat Posyandu Mandiri',
      content:
        'Posyandu Melati Padukuhan Kembangsari berhasil meraih predikat Posyandu Mandiri dari Dinas Kesehatan Kabupaten Kulon Progo. Penilaian mencakup keaktifan kader, kelengkapan sarana, dan cakupan layanan balita.',
      categoryIndex: 4,
    },
    {
      title: 'Pembangunan Talud Jalan Dusun Rampung 100 Persen',
      content:
        'Pembangunan talud penahan tanah sepanjang 120 meter di ruas jalan RT 02 telah selesai dikerjakan. Proyek yang dibiayai dari Dana Desa ini diharapkan mencegah longsor di musim penghujan.',
      categoryIndex: 3,
    },
    {
      title: 'Musyawarah Padukuhan Bahas Rencana Kerja Tahun Depan',
      content:
        'Musyawarah Padukuhan Kembangsari digelar di Balai Padukuhan dengan agenda utama penyusunan rencana kerja tahunan. Warga mengusulkan prioritas pada perbaikan jalan lingkungan dan penambahan lampu penerangan jalan.',
      categoryIndex: 2,
    },
    {
      title: 'Festival Jathilan Meriahkan Peringatan Hari Kemerdekaan',
      content:
        'Kelompok kesenian Jathilan Turonggo Sari tampil memukau dalam rangkaian peringatan Hari Kemerdekaan. Pertunjukan yang digelar di lapangan padukuhan ini dihadiri ratusan penonton dari padukuhan sekitar.',
      categoryIndex: 5,
    },
    {
      title: 'Kelompok Tani Panen Raya Cabai Merah',
      content:
        'Kelompok Tani Sido Makmur Padukuhan Kembangsari melaksanakan panen raya cabai merah dengan hasil mencapai 2,5 ton. Harga jual yang stabil membuat petani optimistis melanjutkan tanam pada musim berikutnya.',
      categoryIndex: 0,
    },
    {
      title: 'Pelatihan Pengemasan Produk untuk Pelaku UMKM',
      content:
        'Sebanyak 15 pelaku UMKM Padukuhan Kembangsari mengikuti pelatihan desain kemasan dan pemasaran digital. Pelatihan ini merupakan hasil kerja sama dengan mahasiswa KKN dan Dinas Koperasi setempat.',
      categoryIndex: 0,
    },
    {
      title: 'Bank Sampah Kembangsari Mulai Beroperasi',
      content:
        'Bank Sampah Kembangsari resmi beroperasi setiap hari Sabtu di halaman Balai Padukuhan. Warga dapat menukar sampah anorganik terpilah dengan saldo tabungan yang dapat dicairkan setiap tiga bulan.',
      categoryIndex: 4,
    },
    {
      title: 'Perbaikan Jaringan Air Bersih Tahap Kedua Dimulai',
      content:
        'Pekerjaan perbaikan jaringan pipa air bersih tahap kedua mulai dilaksanakan. Sebanyak 60 kepala keluarga di wilayah RT 03 dan RT 04 akan mendapatkan sambungan baru.',
      categoryIndex: 3,
    },
    {
      title: 'Lomba Tumpeng Warnai Peringatan Hari Kartini',
      content:
        'Ibu-ibu PKK Padukuhan Kembangsari menggelar lomba menghias tumpeng dalam rangka peringatan Hari Kartini. Kegiatan ini diikuti oleh perwakilan dari empat RT dengan antusiasme tinggi.',
      categoryIndex: 5,
    },
    {
      title: 'Pendataan Ulang Penerima Bantuan Sosial',
      content:
        'Pemerintah padukuhan melakukan pendataan ulang calon penerima bantuan sosial. Warga yang merasa memenuhi syarat namun belum terdata diminta melapor ke Ketua RT masing-masing.',
      categoryIndex: 2,
    },
  ];

  const slugify = (text: string) =>
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');

  for (const [index, item] of newsData.entries()) {
    const slug = slugify(item.title);
    const payload = {
      title: item.title,
      content: item.content,
      thumbnail: photo(`berita-${index + 1}`),
      published: true,
      categoryId: categories[item.categoryIndex].id,
    };

    await prisma.news.upsert({
      where: { slug },
      update: payload,
      create: { ...payload, slug, createdById: admin.id },
    });
  }
  console.log(`✓ ${newsData.length} berita`);

  // ==================== AGENDA ====================
  // Sejak agenda punya kolom `slug` yang unik, seed cukup di-upsert seperti
  // modul lain. Id agenda jadi stabil antar-seed, sehingga tautan detail
  // yang sudah dibagikan tidak berubah setiap kali data disegarkan.
  const agendaData = [
    {
      title: 'Kerja Bakti Mingguan',
      slug: 'kerja-bakti-mingguan',
      description:
        'Kerja bakti rutin membersihkan lingkungan padukuhan. Warga diharapkan membawa peralatan masing-masing.',
      location: 'Balai Padukuhan Kembangsari',
      startDate: daysFromNow(3, 7),
      endDate: daysFromNow(3, 11),
    },
    {
      title: 'Rapat Koordinasi RT dan RW',
      slug: 'rapat-koordinasi-rt-dan-rw',
      description:
        'Rapat rutin membahas program kerja dan evaluasi kegiatan bulan berjalan.',
      location: 'Rumah Bapak Dukuh',
      startDate: daysFromNow(7, 19),
      endDate: daysFromNow(7, 21),
    },
    {
      title: 'Posyandu Balita Melati',
      slug: 'posyandu-balita-melati',
      description:
        'Penimbangan, imunisasi, dan pemberian makanan tambahan untuk balita.',
      location: 'Pos Posyandu Melati',
      startDate: daysFromNow(10, 9),
      endDate: daysFromNow(10, 12),
    },
    {
      title: 'Pengajian Rutin Malam Jumat',
      slug: 'pengajian-rutin-malam-jumat',
      description: 'Pengajian rutin bersama warga Padukuhan Kembangsari.',
      location: 'Masjid Al-Barakah',
      startDate: daysFromNow(14, 19),
    },
    {
      title: 'Pelatihan Pemasaran Digital UMKM',
      slug: 'pelatihan-pemasaran-digital-umkm',
      description:
        'Pelatihan pemanfaatan media sosial untuk memasarkan produk UMKM.',
      location: 'Balai Padukuhan Kembangsari',
      startDate: daysFromNow(21, 13),
      endDate: daysFromNow(21, 16),
    },
    {
      title: 'Musyawarah Perencanaan Pembangunan',
      slug: 'musyawarah-perencanaan-pembangunan',
      description:
        'Penyusunan usulan prioritas pembangunan padukuhan untuk tahun anggaran berikutnya.',
      location: 'Balai Padukuhan Kembangsari',
      startDate: daysFromNow(-14, 9),
      endDate: daysFromNow(-14, 12),
    },
    {
      title: 'Senam Sehat Bersama Lansia',
      slug: 'senam-sehat-bersama-lansia',
      description: 'Senam pagi bersama warga lanjut usia.',
      location: 'Lapangan Kembangsari',
      startDate: daysFromNow(-7, 6),
      endDate: daysFromNow(-7, 8),
    },
  ];

  for (const agenda of agendaData) {
    await prisma.agenda.upsert({
      where: { slug: agenda.slug },
      update: agenda,
      create: agenda,
    });
  }
  console.log(`✓ ${agendaData.length} agenda (3 lampau, 4 mendatang)`);

  // ==================== ANNOUNCEMENT ====================
  // Pengumuman tidak punya kolom unik untuk di-upsert, jadi seed hanya
  // mengisi tabel yang masih kosong. Sebelumnya blok ini diawali
  // `announcement.deleteMany()` tanpa syarat — kembaran persis dari
  // masalah penanda peta di putaran ketiga: satu kali seed tidak sengaja
  // jalan di produksi sudah cukup untuk menghapus seluruh pengumuman yang
  // ditulis pengelola.
  const announcementCount = await prisma.announcement.count();
  if (announcementCount > 0) {
    console.log(
      `⏭️  ${announcementCount} pengumuman sudah ada, seed pengumuman dilewati`,
    );
  } else {
    await prisma.announcement.createMany({
      data: [
        {
          title: 'Pembayaran Iuran Kas RT',
          content:
            'Diberitahukan kepada seluruh warga bahwa pembayaran iuran kas RT dapat dilakukan setiap hari Minggu pukul 08.00-12.00 WIB di rumah Ketua RT masing-masing.',
          isActive: true,
        },
        {
          title: 'Jadwal Layanan Posyandu',
          content:
            'Posyandu Melati melayani setiap hari Kamis minggu kedua, pukul 09.00-12.00 WIB di Pos Posyandu Melati. Mohon membawa buku KIA.',
          isActive: true,
        },
        {
          title: 'Pemadaman Listrik Terjadwal',
          content:
            'PLN akan melakukan pemeliharaan jaringan pada hari Selasa pukul 09.00-15.00 WIB. Warga diimbau mempersiapkan penerangan cadangan.',
          isActive: true,
        },
        {
          title: 'Pendaftaran Anggota Bank Sampah',
          content:
            'Pendaftaran anggota Bank Sampah Kembangsari dibuka setiap Sabtu di Balai Padukuhan. Tidak dipungut biaya pendaftaran.',
          isActive: true,
        },
        {
          title: 'Penutupan Sementara Jalan RT 02',
          content:
            'Sehubungan dengan pengecoran jalan, ruas jalan RT 02 ditutup sementara. Pengumuman ini sudah tidak berlaku.',
          isActive: false,
        },
      ],
    });
    console.log('✓ 5 pengumuman (4 aktif, 1 arsip)');
  }

  // ==================== MAP CATEGORIES ====================
  const mapCategoriesData = [
    { name: 'Rumah Dukuh', slug: 'rumah-dukuh', icon: 'home' },
    { name: 'Rumah RT', slug: 'rumah-rt', icon: 'people' },
    { name: 'Rumah RW', slug: 'rumah-rw', icon: 'group' },
    { name: 'Posyandu', slug: 'posyandu', icon: 'local_hospital' },
    { name: 'Masjid / Mushola', slug: 'masjid-mushola', icon: 'mosque' },
    { name: 'Balai Padukuhan', slug: 'balai-padukuhan', icon: 'meeting_room' },
    { name: 'Lapangan', slug: 'lapangan', icon: 'sports_soccer' },
    { name: 'Sekolah', slug: 'sekolah', icon: 'school' },
    { name: 'Makam', slug: 'makam', icon: 'landscape' },
    { name: 'UMKM', slug: 'umkm', icon: 'storefront' },
  ];

  const mapCategories: MapCategory[] = [];
  for (const mc of mapCategoriesData) {
    mapCategories.push(
      await prisma.mapCategory.upsert({
        where: { slug: mc.slug },
        update: { name: mc.name, icon: mc.icon },
        create: mc,
      }),
    );
  }
  console.log(`✓ ${mapCategories.length} kategori peta`);

  // ==================== MAP MARKERS ====================
  const categoryBySlug = (slug: string) =>
    mapCategories.find((c) => c.slug === slug)!.id;

  if (!seedDemoMarkers) {
    console.log(
      '⏭️  Penanda peta contoh dilewati (produksi). Setel SEED_DEMO_MARKERS=true bila memang diinginkan.',
    );
  } else {
    await prisma.mapMarker.deleteMany();
    await prisma.mapMarker.createMany({
      data: [
        {
          name: 'Balai Padukuhan Kembangsari',
          description: 'Pusat kegiatan warga dan tempat musyawarah padukuhan.',
          latitude: -7.690025,
          longitude: 110.228583,
          address: 'Jalan Kembangsari No. 1',
          isActive: true,
          image: photo('balai-padukuhan'),
          categoryId: categoryBySlug('balai-padukuhan'),
        },
        {
          name: 'Masjid Al-Barakah',
          description: 'Masjid utama Padukuhan Kembangsari.',
          latitude: -7.690245,
          longitude: 110.228793,
          address: 'Jalan Kembangsari RT 02',
          isActive: true,
          image: photo('masjid-albarakah'),
          categoryId: categoryBySlug('masjid-mushola'),
        },
        {
          name: 'Lapangan Kembangsari',
          description: 'Lapangan serbaguna untuk olahraga dan acara warga.',
          latitude: -7.689745,
          longitude: 110.228293,
          address: 'Jalan Kembangsari RT 01',
          isActive: true,
          image: photo('lapangan-kembangsari'),
          categoryId: categoryBySlug('lapangan'),
        },
        {
          name: 'Pos Posyandu Melati',
          description: 'Layanan kesehatan ibu dan balita.',
          latitude: -7.690465,
          longitude: 110.229103,
          address: 'Jalan Kembangsari RT 03',
          phone: '0274-123457',
          isActive: true,
          categoryId: categoryBySlug('posyandu'),
        },
        {
          name: 'Rumah Bapak Dukuh',
          description: 'Kediaman Kepala Padukuhan Kembangsari.',
          latitude: -7.689855,
          longitude: 110.228813,
          address: 'Jalan Kembangsari RT 01',
          isActive: true,
          categoryId: categoryBySlug('rumah-dukuh'),
        },
        {
          name: 'SD Negeri Kembangsari',
          description: 'Sekolah dasar negeri di wilayah padukuhan.',
          latitude: -7.689325,
          longitude: 110.228043,
          address: 'Jalan Raya Kalibawang KM 3',
          isActive: true,
          categoryId: categoryBySlug('sekolah'),
        },
        {
          name: 'Makam Umum Kembangsari',
          description: 'Tempat pemakaman umum warga padukuhan.',
          latitude: -7.691325,
          longitude: 110.230213,
          address: 'Jalan Kembangsari RT 04',
          isActive: true,
          categoryId: categoryBySlug('makam'),
        },
        {
          name: 'Rumah Produksi Kripik Pisang Kembar',
          description: 'Lokasi produksi dan penjualan kripik pisang.',
          latitude: -7.690695,
          longitude: 110.227973,
          address: 'Jalan Kembangsari RT 02',
          phone: '0812-3456-7890',
          isActive: true,
          categoryId: categoryBySlug('umkm'),
        },
      ],
    });
    console.log('✓ 8 penanda peta');
  }

  // ==================== POPULATION STATS ====================
  const statsData = [
    {
      year: 2024,
      totalPopulation: 482,
      maleCount: 241,
      femaleCount: 241,
      educationSD: 98,
      educationSLTP: 76,
      educationSLTA: 112,
      educationD1_D3: 18,
      educationS1: 44,
      educationS2: 3,
      educationNoSchool: 21,
      familyHeadCount: 146,
      familyCount: 146,
      rtCount: 4,
      rwCount: 2,
      religionIslam: 470,
      religionProtestant: 6,
      religionCatholic: 6,
      // Kunci mengikuti enum EmploymentStatus, lihat employment-data.validator.ts
      employmentData: {
        PETANI: 128,
        BURUH: 71,
        PEDAGANG: 34,
        WIRASWASTA: 29,
        KARYAWAN_SWASTA: 41,
        PNS: 19,
        GURU_DOSEN: 11,
        TENAGA_KESEHATAN: 5,
        IBU_RUMAH_TANGGA: 88,
        TIDAK_BEKERJA: 46,
        LAINNYA: 10,
      },
      isPublished: true,
    },
    {
      year: 2025,
      totalPopulation: 500,
      maleCount: 252,
      femaleCount: 248,
      educationSD: 100,
      educationSLTP: 80,
      educationSLTA: 120,
      educationD1_D3: 20,
      educationS1: 50,
      educationS2: 4,
      educationNoSchool: 18,
      familyHeadCount: 150,
      familyCount: 150,
      rtCount: 4,
      rwCount: 2,
      religionIslam: 488,
      religionProtestant: 6,
      religionCatholic: 6,
      employmentData: {
        PETANI: 131,
        BURUH: 73,
        PEDAGANG: 36,
        WIRASWASTA: 32,
        KARYAWAN_SWASTA: 44,
        PNS: 20,
        GURU_DOSEN: 12,
        TENAGA_KESEHATAN: 6,
        IBU_RUMAH_TANGGA: 90,
        TIDAK_BEKERJA: 45,
        LAINNYA: 11,
      },
      isPublished: true,
    },
    {
      year: 2026,
      totalPopulation: 514,
      maleCount: 259,
      femaleCount: 255,
      educationSD: 102,
      educationSLTP: 83,
      educationSLTA: 126,
      educationD1_D3: 22,
      educationS1: 55,
      educationS2: 5,
      educationNoSchool: 16,
      familyHeadCount: 154,
      familyCount: 154,
      rtCount: 4,
      rwCount: 2,
      religionIslam: 501,
      religionProtestant: 7,
      religionCatholic: 6,
      employmentData: {
        PETANI: 133,
        BURUH: 75,
        PEDAGANG: 38,
        WIRASWASTA: 35,
        KARYAWAN_SWASTA: 47,
        PNS: 21,
        GURU_DOSEN: 12,
        TENAGA_KESEHATAN: 6,
        IBU_RUMAH_TANGGA: 92,
        TIDAK_BEKERJA: 44,
        LAINNYA: 11,
      },
      isPublished: false,
    },
  ];

  for (const stat of statsData) {
    await prisma.populationStat.upsert({
      where: { year: stat.year },
      update: stat,
      create: stat,
    });
  }
  console.log(`✓ ${statsData.length} statistik penduduk (2 terbit, 1 draf)`);

  // ==================== GALLERY ====================
  const albumsData = [
    {
      name: 'Kegiatan Warga',
      slug: 'kegiatan-warga',
      description:
        'Dokumentasi kegiatan gotong royong, rapat, dan acara kemasyarakatan.',
      thumbnail: photo('album-kegiatan'),
      items: [
        { caption: 'Kerja bakti membersihkan saluran air', isFeatured: true },
        { caption: 'Musyawarah padukuhan di balai', isFeatured: false },
        { caption: 'Senam sehat bersama lansia', isFeatured: false },
        { caption: 'Posyandu balita bulanan', isFeatured: true },
        { caption: 'Pelatihan UMKM bersama mahasiswa KKN', isFeatured: false },
      ],
    },
    {
      name: 'Potensi dan Alam',
      slug: 'potensi-dan-alam',
      description: 'Lanskap persawahan, perkebunan, dan potensi wisata alam.',
      thumbnail: photo('album-potensi'),
      items: [
        { caption: 'Hamparan sawah menjelang panen', isFeatured: true },
        { caption: 'Kebun cabai kelompok tani', isFeatured: false },
        { caption: 'Kolam budidaya lele bioflok', isFeatured: false },
        { caption: 'Pemandangan perbukitan Menoreh', isFeatured: true },
      ],
    },
    {
      name: 'Seni dan Budaya',
      slug: 'seni-dan-budaya',
      description: 'Pertunjukan kesenian tradisional Padukuhan Kembangsari.',
      thumbnail: photo('album-budaya'),
      items: [
        { caption: 'Pertunjukan Jathilan Turonggo Sari', isFeatured: true },
        { caption: 'Latihan karawitan ibu-ibu PKK', isFeatured: false },
        { caption: 'Lomba tumpeng Hari Kartini', isFeatured: false },
      ],
    },
  ];

  let galleryItemCount = 0;
  for (const album of albumsData) {
    const { items, ...albumPayload } = album;

    const savedAlbum = await prisma.galleryAlbum.upsert({
      where: { slug: albumPayload.slug },
      update: albumPayload,
      create: albumPayload,
    });

    await prisma.galleryItem.deleteMany({ where: { albumId: savedAlbum.id } });
    await prisma.galleryItem.createMany({
      data: items.map((item, index) => ({
        type: GalleryType.FOTO,
        url: photo(`${albumPayload.slug}-${index + 1}`),
        caption: item.caption,
        isFeatured: item.isFeatured,
        albumId: savedAlbum.id,
      })),
    });

    galleryItemCount += items.length;
  }
  console.log(
    `✓ ${albumsData.length} album galeri berisi ${galleryItemCount} foto`,
  );

  // ==================== UMKM ====================
  const umkmData = [
    {
      name: 'Kripik Pisang Kembar',
      slug: 'kripik-pisang-kembar',
      description:
        'Kripik pisang aneka rasa (original, cokelat, balado) produksi rumahan dengan bahan pisang lokal Kembangsari. Tanpa pengawet dan digoreng dengan minyak berkualitas.',
      address: 'Jalan Kembangsari RT 02',
      phone: '0812-3456-7890',
      whatsapp: '6281234567890',
      instagram: 'https://instagram.com/kripikpisangkembar',
      latitude: -7.690695,
      longitude: 110.227973,
      isActive: true,
      imageCaptions: [
        'Kemasan kripik pisang rasa original',
        'Proses penggorengan',
        'Varian rasa cokelat',
      ],
    },
    {
      name: 'Tempe Bu Sari',
      slug: 'tempe-bu-sari',
      description:
        'Tempe kedelai homemade yang diproduksi setiap hari. Tersedia dalam kemasan daun pisang dan plastik, melayani pesanan untuk hajatan.',
      address: 'Jalan Kembangsari RT 01',
      phone: '0813-2345-6789',
      whatsapp: '6281323456789',
      latitude: -7.689565,
      longitude: 110.228433,
      isActive: true,
      imageCaptions: ['Tempe kemasan daun pisang', 'Proses peragian'],
    },
    {
      name: 'Kerajinan Bambu Lestari',
      slug: 'kerajinan-bambu-lestari',
      description:
        'Aneka kerajinan bambu: besek, tampah, kursi, dan hiasan dinding. Menerima pesanan khusus sesuai desain pelanggan.',
      address: 'Jalan Kembangsari RT 03',
      phone: '0857-1234-5678',
      whatsapp: '6285712345678',
      instagram: 'https://instagram.com/bambulestari',
      latitude: -7.691075,
      longitude: 110.229373,
      isActive: true,
      imageCaptions: [
        'Anyaman besek bambu',
        'Kursi bambu siap kirim',
        'Hiasan dinding motif tradisional',
        'Workshop pengrajin',
      ],
    },
    {
      name: 'Warung Makan Mbah Yem',
      slug: 'warung-makan-mbah-yem',
      description:
        'Warung makan rumahan dengan menu masakan Jawa: sayur lodeh, gudeg, dan ayam goreng kampung. Buka setiap hari pukul 06.00-14.00 WIB.',
      address: 'Jalan Raya Kalibawang KM 3',
      phone: '0878-9876-5432',
      whatsapp: '6287898765432',
      latitude: -7.689155,
      longitude: 110.227803,
      isActive: true,
      imageCaptions: ['Menu gudeg dan sayur lodeh', 'Suasana warung'],
    },
    {
      name: 'Gula Semut Menoreh',
      slug: 'gula-semut-menoreh',
      description:
        'Gula semut organik dari nira kelapa yang diolah secara tradisional. Sudah bersertifikat PIRT dan dipasarkan hingga luar daerah.',
      address: 'Jalan Kembangsari RT 04',
      phone: '0895-6789-1234',
      whatsapp: '6289567891234',
      website: 'https://gulasemutmenoreh.example.id',
      latitude: -7.691565,
      longitude: 110.229923,
      isActive: true,
      imageCaptions: [
        'Gula semut kemasan 250 gram',
        'Proses pengayakan',
        'Penyadapan nira kelapa',
      ],
    },
    {
      name: 'Batik Tulis Sekar Arum',
      slug: 'batik-tulis-sekar-arum',
      description:
        'Batik tulis motif khas Kulon Progo. Sedang tidak menerima pesanan karena pengrajin sedang cuti produksi.',
      address: 'Jalan Kembangsari RT 02',
      phone: '0856-4321-8765',
      latitude: -7.690335,
      longitude: 110.228203,
      isActive: false,
      imageCaptions: ['Kain batik motif gerabah'],
    },
  ];

  let umkmImageCount = 0;
  for (const umkm of umkmData) {
    const { imageCaptions, ...umkmPayload } = umkm;

    const savedUmkm = await prisma.uMKM.upsert({
      where: { slug: umkmPayload.slug },
      update: umkmPayload,
      create: umkmPayload,
    });

    await prisma.uMKMImage.deleteMany({ where: { umkmId: savedUmkm.id } });
    await prisma.uMKMImage.createMany({
      data: imageCaptions.map((caption, index) => ({
        url: photo(`${umkmPayload.slug}-${index + 1}`),
        caption,
        isPrimary: index === 0,
        umkmId: savedUmkm.id,
      })),
    });

    umkmImageCount += imageCaptions.length;
  }
  console.log(`✓ ${umkmData.length} UMKM berisi ${umkmImageCount} foto`);

  // ==================== POTENTIAL ====================
  const potentialData = [
    {
      name: 'Pertanian Sayur Mayur',
      slug: 'pertanian-sayur-mayur',
      category: PotentialCategory.PERTANIAN,
      description:
        'Lahan pertanian seluas 12 hektar yang dikelola Kelompok Tani Sido Makmur. Komoditas utama meliputi cabai merah, tomat, terong, dan kacang panjang dengan pola tanam bergilir.',
      address: 'Blok Sawah Utara, Padukuhan Kembangsari',
      contactPerson: 'Bapak Sutrisno',
      contactPhone: '0812-1111-2222',
      latitude: -7.688455,
      longitude: 110.227073,
      isActive: true,
      imageCaptions: [
        'Hamparan kebun cabai',
        'Panen tomat kelompok tani',
        'Penyiraman pagi hari',
      ],
    },
    {
      name: 'Budidaya Lele Bioflok',
      slug: 'budidaya-lele-bioflok',
      category: PotentialCategory.PERIKANAN,
      description:
        'Budidaya ikan lele dengan sistem bioflok yang hemat air dan lahan. Terdapat 14 kolam aktif dengan kapasitas panen mencapai 1,2 ton per siklus.',
      address: 'Blok Kolam, Padukuhan Kembangsari',
      contactPerson: 'Bapak Wagiman',
      contactPhone: '0813-3333-4444',
      latitude: -7.691785,
      longitude: 110.230313,
      isActive: true,
      imageCaptions: ['Kolam bioflok terpal', 'Proses panen lele'],
    },
    {
      name: 'Kerajinan Anyaman Bambu',
      slug: 'kerajinan-anyaman-bambu',
      category: PotentialCategory.KERAJINAN,
      description:
        'Sentra kerajinan bambu yang melibatkan 23 pengrajin. Produk dipasarkan ke pasar tradisional dan marketplace daring.',
      address: 'Padukuhan Kembangsari RT 03',
      contactPerson: 'Ibu Painem',
      contactPhone: '0857-5555-6666',
      latitude: -7.691075,
      longitude: 110.229373,
      isActive: true,
      imageCaptions: [
        'Pengrajin menganyam besek',
        'Bahan baku bambu apus',
        'Produk siap kirim',
      ],
    },
    {
      name: 'Wisata Bukit Sari',
      slug: 'wisata-bukit-sari',
      category: PotentialCategory.WISATA,
      description:
        'Titik pandang di lereng Menoreh dengan panorama persawahan dan matahari terbit. Sedang dikembangkan menjadi destinasi wisata desa dengan fasilitas gazebo dan area parkir.',
      address: 'Lereng Bukit, Padukuhan Kembangsari',
      contactPerson: 'Karang Taruna Kembangsari',
      contactPhone: '0895-7777-8888',
      latitude: -7.686755,
      longitude: 110.225963,
      isActive: true,
      imageCaptions: [
        'Panorama matahari terbit',
        'Jalur pendakian ringan',
        'Gazebo pengunjung',
        'Hamparan sawah dari puncak',
      ],
    },
    {
      name: 'Gula Semut Nira Kelapa',
      slug: 'gula-semut-nira-kelapa',
      category: PotentialCategory.PERKEBUNAN,
      description:
        'Potensi perkebunan kelapa dengan hasil olahan gula semut organik. Terdapat sekitar 400 pohon kelapa produktif yang disadap secara rutin.',
      address: 'Blok Kebun Selatan, Padukuhan Kembangsari',
      contactPerson: 'Bapak Ngadiran',
      contactPhone: '0895-6789-1234',
      latitude: -7.691565,
      longitude: 110.229923,
      isActive: true,
      imageCaptions: ['Penyadapan nira', 'Pengolahan gula semut'],
    },
  ];

  let potentialImageCount = 0;
  for (const potential of potentialData) {
    const { imageCaptions, ...potentialPayload } = potential;

    const savedPotential = await prisma.potential.upsert({
      where: { slug: potentialPayload.slug },
      update: {
        ...potentialPayload,
        thumbnail: photo(`${potentialPayload.slug}-1`),
      },
      create: {
        ...potentialPayload,
        thumbnail: photo(`${potentialPayload.slug}-1`),
      },
    });

    await prisma.potentialImage.deleteMany({
      where: { potentialId: savedPotential.id },
    });
    await prisma.potentialImage.createMany({
      data: imageCaptions.map((caption, index) => ({
        url: photo(`${potentialPayload.slug}-${index + 1}`),
        caption,
        isPrimary: index === 0,
        potentialId: savedPotential.id,
      })),
    });

    potentialImageCount += imageCaptions.length;
  }
  console.log(
    `✓ ${potentialData.length} potensi berisi ${potentialImageCount} foto`,
  );

  // ==================== KKN ====================
  const kknProgramsData = [
    {
      subProgram: KKNSubProgram.RUMAH_BELAJAR,
      title: 'Rumah Belajar Kembangsari',
      slug: 'rumah-belajar-kembangsari',
      description:
        'Bimbingan belajar gratis untuk anak SD dan SMP setiap Selasa dan Kamis sore.',
      content: `# Rumah Belajar Kembangsari

Program ini menyediakan pendampingan belajar gratis bagi anak-anak Padukuhan Kembangsari.

## Jadwal
- Selasa & Kamis, pukul 15.30-17.00 WIB
- Bertempat di Balai Padukuhan

## Mata Pelajaran
Matematika, Bahasa Indonesia, Bahasa Inggris, dan IPA.`,
      isActive: true,
      activities: [
        {
          title: 'Pembukaan Rumah Belajar',
          description:
            'Peresmian program bersama perangkat padukuhan dan orang tua siswa.',
          dayOffset: -45,
        },
        {
          title: 'Kelas Matematika Dasar',
          description:
            'Pendampingan materi perkalian dan pembagian untuk kelas 3-4 SD.',
          dayOffset: -38,
        },
        {
          title: 'Lomba Cerdas Cermat Antar-RT',
          description: 'Kompetisi ringan untuk mengukur perkembangan peserta.',
          dayOffset: -20,
        },
      ],
    },
    {
      subProgram: KKNSubProgram.PEKARANGAN_PRODUKTIF,
      title: 'Pekarangan Produktif',
      slug: 'pekarangan-produktif',
      description:
        'Pemanfaatan lahan pekarangan rumah untuk tanaman pangan dan obat keluarga.',
      content: `# Pekarangan Produktif

Program ini mendorong warga memanfaatkan pekarangan rumah untuk menanam sayuran dan tanaman obat.

## Kegiatan Utama
1. Pembagian bibit sayuran
2. Pelatihan pembuatan pupuk kompos
3. Pendampingan perawatan tanaman`,
      isActive: true,
      activities: [
        {
          title: 'Pembagian Bibit Sayuran',
          description:
            'Distribusi bibit cabai, terong, dan tomat kepada 60 keluarga.',
          dayOffset: -40,
        },
        {
          title: 'Pelatihan Pembuatan Kompos',
          description:
            'Praktik mengolah sampah organik rumah tangga menjadi kompos.',
          dayOffset: -25,
        },
      ],
    },
    {
      subProgram: KKNSubProgram.PENGELOLAAN_SAMPAH,
      title: 'Pengelolaan Sampah Mandiri',
      slug: 'pengelolaan-sampah-mandiri',
      description:
        'Pemilahan sampah dari rumah tangga dan pendirian Bank Sampah Kembangsari.',
      content: `# Pengelolaan Sampah Mandiri

Program ini mengajak warga memilah sampah sejak dari rumah dan mengelolanya melalui bank sampah.

## Tahapan
1. Sosialisasi pemilahan sampah
2. Pengadaan tempat sampah terpilah
3. Pendirian dan operasional bank sampah`,
      isActive: true,
      activities: [
        {
          title: 'Sosialisasi Pemilahan Sampah',
          description: 'Penyuluhan kepada warga di empat RT.',
          dayOffset: -35,
        },
        {
          title: 'Peresmian Bank Sampah',
          description: 'Bank Sampah Kembangsari mulai beroperasi setiap Sabtu.',
          dayOffset: -15,
        },
        {
          title: 'Pelatihan Kader Bank Sampah',
          description: 'Pembekalan pencatatan dan penimbangan untuk kader.',
          dayOffset: -8,
        },
      ],
    },
    {
      subProgram: KKNSubProgram.PENERANGAN_JALAN,
      title: 'Penerangan Jalan Utama',
      slug: 'penerangan-jalan-utama',
      description:
        'Pemasangan lampu penerangan jalan tenaga surya di titik-titik rawan gelap.',
      content: `# Penerangan Jalan Utama

Program pemasangan lampu penerangan jalan bertenaga surya untuk meningkatkan keamanan warga pada malam hari.

## Titik Pemasangan
- Simpang jalan RT 01
- Ruas jalan menuju makam
- Depan Balai Padukuhan`,
      isActive: true,
      activities: [
        {
          title: 'Survei Titik Rawan Gelap',
          description: 'Pemetaan lokasi bersama Karang Taruna.',
          dayOffset: -30,
        },
        {
          title: 'Pemasangan Lampu Tenaga Surya',
          description: 'Pemasangan 6 unit lampu di titik prioritas.',
          dayOffset: -12,
        },
      ],
    },
  ];

  let kknActivityCount = 0;
  for (const program of kknProgramsData) {
    const { activities, ...programPayload } = program;

    const savedProgram = await prisma.kKNProgram.upsert({
      where: { slug: programPayload.slug },
      update: {
        ...programPayload,
        thumbnail: photo(`kkn-${programPayload.slug}`),
      },
      create: {
        ...programPayload,
        thumbnail: photo(`kkn-${programPayload.slug}`),
      },
    });

    await prisma.kKNActivity.deleteMany({
      where: { programId: savedProgram.id },
    });
    await prisma.kKNActivity.createMany({
      data: activities.map((activity, index) => ({
        title: activity.title,
        description: activity.description,
        date: daysFromNow(activity.dayOffset, 9),
        image: photo(`kkn-${programPayload.slug}-${index + 1}`),
        programId: savedProgram.id,
      })),
    });

    kknActivityCount += activities.length;
  }
  console.log(
    `✓ ${kknProgramsData.length} program KKN berisi ${kknActivityCount} kegiatan`,
  );

  console.log('\n========== SEEDING SELESAI ==========');
  console.log('Login admin : admin@kembangsari.id / admin123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
