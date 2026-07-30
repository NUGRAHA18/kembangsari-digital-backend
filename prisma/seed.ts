import { PrismaClient, PotentialCategory, KKNSubProgram } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('admin123', 10);

  // ==================== USER ====================
  const adminEmail = 'admin@kembangsari.id';

  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  let admin: any;
  if (existingAdmin) {
    admin = existingAdmin;
    console.log('Admin already exists');
  } else {
    admin = await prisma.user.create({
      data: {
        name: 'Administrator',
        email: adminEmail,
        password: hashedPassword,
        role: 'ADMIN',
      },
    });
    console.log('Admin created');
  }

  // ==================== SETTINGS ====================
  const settingsData = [
    { key: 'site_name', value: 'Padukuhan Kembangsari' },
    { key: 'site_description', value: 'Portal Informasi Resmi Padukuhan Kembangsari' },
    { key: 'site_logo', value: '' },
    { key: 'site_favicon', value: '' },
    { key: 'site_banner', value: '' },
    { key: 'address', value: 'Padukuhan Kembangsari, Kalurahan [Nama Kalurahan], Kapanewon [Nama Kapanewon], Kabupaten Kulon Progo, Daerah Istimewa Yogyakarta' },
    { key: 'phone', value: '08xxxxxxxxxx' },
    { key: 'email', value: 'info@kembangsari.id' },
    { key: 'instagram', value: '' },
    { key: 'facebook', value: '' },
    { key: 'youtube', value: '' },
    { key: 'footer_text', value: '\u00a9 2024 Padukuhan Kembangsari. All rights reserved.' },
    { key: 'about_us', value: 'Padukuhan Kembangsari adalah salah satu padukuhan di Kalurahan ...' },
    { key: 'map_latitude', value: '-7.795580' },
    { key: 'map_longitude', value: '110.163490' },
    { key: 'map_zoom', value: '15' },
  ];

  for (const setting of settingsData) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: { value: setting.value },
      create: setting,
    });
  }
  console.log('Settings seeded');

  // ==================== CATEGORIES (News) ====================
  const categoriesData = [
    { name: 'Kegiatan', slug: 'kegiatan' },
    { name: 'Pengumuman', slug: 'pengumuman' },
    { name: 'Pemerintahan', slug: 'pemerintahan' },
    { name: 'Pembangunan', slug: 'pembangunan' },
    { name: 'Sosial', slug: 'sosial' },
    { name: 'Budaya', slug: 'budaya' },
  ];

  const categories: any[] = [];
  for (const cat of categoriesData) {
    const created = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name },
      create: cat,
    });
    categories.push(created);
  }
  console.log('Categories seeded');

  // ==================== PROFILE ====================
  await prisma.profile.upsert({
    where: { slug: 'sejarah-padukuhan-kembangsari' },
    update: {
      title: 'Sejarah Padukuhan Kembangsari',
      content: '# Sejarah Padukuhan Kembangsari\n\nPadukuhan Kembangsari memiliki sejarah yang panjang...\n\n## Letak Geografis\n\nPadukuhan Kembangsari terletak di...\n\n## Struktur Organisasi\n\n...',
    },
    create: {
      slug: 'sejarah-padukuhan-kembangsari',
      title: 'Sejarah Padukuhan Kembangsari',
      content: '# Sejarah Padukuhan Kembangsari\n\nPadukuhan Kembangsari memiliki sejarah yang panjang...\n\n## Letak Geografis\n\nPadukuhan Kembangsari terletak di...\n\n## Struktur Organisasi\n\n...',
      metaTitle: 'Sejarah Padukuhan Kembangsari',
      metaDescription: 'Sejarah dan profil lengkap Padukuhan Kembangsari',
    },
  });
  console.log('Profile seeded');

  // ==================== NEWS ====================
  const newsData = [
    {
      title: 'Selamat Datang di Portal Informasi Padukuhan Kembangsari',
      slug: 'selamat-datang-di-portal-informasi-padukuhan-kembangsari',
      content: 'Portal informasi resmi Padukuhan Kembangsari telah hadir. Website ini menyediakan berbagai informasi seputar kegiatan, agenda, dan potensi Padukuhan Kembangsari.',
      published: true,
      categoryId: categories[0].id,
    },
    {
      title: 'Gotong Royong Bersih Desa',
      slug: 'gotong-royong-bersih-desa',
      content: 'Kegiatan gotong royong bersih desa akan dilaksanakan pada hari Minggu, melibatkan seluruh warga Padukuhan Kembangsari.',
      published: true,
      categoryId: categories[4].id,
    },
  ];

  for (const news of newsData) {
    await prisma.news.upsert({
      where: { slug: news.slug },
      update: { title: news.title, content: news.content, published: news.published, categoryId: news.categoryId },
      create: { ...news, createdById: admin.id },
    });
  }
  console.log('News seeded');

  // ==================== AGENDA ====================
  const agendaData = [
    {
      title: 'Kerja Bakti Mingguan',
      description: 'Kerja bakti rutin mingguan warga Padukuhan Kembangsari',
      location: 'Balai Padukuhan Kembangsari',
      startDate: new Date('2026-08-15T08:00:00Z'),
      endDate: new Date('2026-08-15T12:00:00Z'),
    },
    {
      title: 'Rapat RT',
      description: 'Rapat rutin RT se-Padukuhan Kembangsari',
      location: 'Rumah Ketua RT',
      startDate: new Date('2026-08-20T19:00:00Z'),
    },
  ];

  for (const agenda of agendaData) {
    await prisma.agenda.create({ data: agenda });
  }
  console.log('Agenda seeded');

  // ==================== ANNOUNCEMENT ====================
  const announcementData = [
    {
      title: 'Pembayaran Iuran Kas RT',
      content: 'Diberitahukan kepada seluruh warga, pembayaran iuran kas RT dapat dilakukan setiap hari Minggu di rumah Ketua RT masing-masing.',
      isActive: true,
    },
    {
      title: 'Jadwal Posyandu',
      content: 'Posyandu Padukuhan Kembangsari buka setiap hari Kamis pukul 09.00 - 12.00 WIB.',
      isActive: true,
    },
  ];

  for (const announcement of announcementData) {
    await prisma.announcement.create({ data: announcement });
  }
  console.log('Announcement seeded');

  // ==================== MAP CATEGORIES ====================
  const mapCategoriesData = [
    { name: 'Rumah Dukuh', slug: 'rumah-dukuh', icon: 'home' },
    { name: 'Rumah RT', slug: 'rumah-rt', icon: 'people' },
    { name: 'Rumah RW', slug: 'rumah-rw', icon: 'group' },
    { name: 'Posyandu', slug: 'posyandu', icon: 'local_hospital' },
    { name: 'Masjid / Mushola', slug: 'masjid-mushola', icon: 'mosque' },
    { name: 'Balai Padukuhan', slug: 'balai-padukuhan', icon: 'meeting_room' },
    { name: 'Lapangan', slug: 'lapangan', icon: 'sports_soccer' },
  ];

  const mapCategories: any[] = [];
  for (const mc of mapCategoriesData) {
    const created = await prisma.mapCategory.upsert({
      where: { slug: mc.slug },
      update: { name: mc.name, icon: mc.icon },
      create: mc,
    });
    mapCategories.push(created);
  }
  console.log('Map categories seeded');

  // ==================== MAP MARKERS ====================
  const markersData = [
    { name: 'Balai Padukuhan Kembangsari', latitude: -7.795580, longitude: 110.163490, address: 'Padukuhan Kembangsari', isActive: true, categoryId: mapCategories[5].id },
    { name: 'Masjid Al-Barakah', latitude: -7.795800, longitude: 110.163700, address: 'Padukuhan Kembangsari', isActive: true, categoryId: mapCategories[4].id },
    { name: 'Lapangan Kembangsari', latitude: -7.795300, longitude: 110.163200, address: 'Padukuhan Kembangsari', isActive: true, categoryId: mapCategories[6].id },
  ];

  for (const marker of markersData) {
    await prisma.mapMarker.create({ data: marker });
  }
  console.log('Map markers seeded');

  // ==================== POPULATION STATS ====================
  await prisma.populationStat.upsert({
    where: { year: 2025 },
    update: {
      totalPopulation: 500,
      maleCount: 250,
      femaleCount: 250,
      educationSD: 100,
      educationSLTP: 80,
      educationSLTA: 120,
      educationS1: 50,
      familyHeadCount: 150,
      familyCount: 150,
      rtCount: 4,
      rwCount: 2,
      religionIslam: 490,
      religionProtestant: 5,
      religionCatholic: 5,
      isPublished: true,
    },
    create: {
      year: 2025,
      totalPopulation: 500,
      maleCount: 250,
      femaleCount: 250,
      educationSD: 100,
      educationSLTP: 80,
      educationSLTA: 120,
      educationS1: 50,
      familyHeadCount: 150,
      familyCount: 150,
      rtCount: 4,
      rwCount: 2,
      religionIslam: 490,
      religionProtestant: 5,
      religionCatholic: 5,
      isPublished: true,
    },
  });
  console.log('Population stats seeded');

  // ==================== GALLERY ALBUM ====================
  const albumData = [
    { name: 'Kegiatan Desa', slug: 'kegiatan-desa', description: 'Dokumentasi kegiatan desa' },
    { name: 'Potensi Desa', slug: 'potensi-desa', description: 'Foto potensi desa' },
  ];

  const albums: any[] = [];
  for (const album of albumData) {
    const created = await prisma.galleryAlbum.upsert({
      where: { slug: album.slug },
      update: { name: album.name, description: album.description },
      create: album,
    });
    albums.push(created);
  }
  console.log('Gallery albums seeded');

  // ==================== UMKM ====================
  const umkmData = [
    {
      name: 'Kripik Pisang Kembar',
      slug: 'kripik-pisang-kembar',
      description: 'Kripik pisang aneka rasa produksi rumahan Padukuhan Kembangsari',
      address: 'Padukuhan Kembangsari',
      phone: '08xxxxxxxxxx',
      isActive: true,
    },
    {
      name: 'Tempe Bu Sari',
      slug: 'tempe-bu-sari',
      description: 'Tempe homemade berkualitas tinggi',
      address: 'Padukuhan Kembangsari',
      phone: '08xxxxxxxxxx',
      isActive: true,
    },
  ];

  for (const umkm of umkmData) {
    await prisma.uMKM.upsert({
      where: { slug: umkm.slug },
      update: { name: umkm.name, description: umkm.description, address: umkm.address, phone: umkm.phone, isActive: umkm.isActive },
      create: umkm,
    });
  }
  console.log('UMKM seeded');

  // ==================== POTENTIAL ====================
  const potentialData = [
    {
      name: 'Pertanian Sayur Mayur',
      slug: 'pertanian-sayur-mayur',
      category: PotentialCategory.PERTANIAN,
      description: 'Lahan pertanian sayur mayur yang dikelola oleh kelompok tani Padukuhan Kembangsari',
      address: 'Padukuhan Kembangsari',
      isActive: true,
    },
    {
      name: 'Peternakan Lele',
      slug: 'peternakan-lele',
      category: PotentialCategory.PETERNAKAN,
      description: 'Budidaya ikan lele sistem bioflok',
      address: 'Padukuhan Kembangsari',
      isActive: true,
    },
  ];

  for (const pot of potentialData) {
    await prisma.potential.upsert({
      where: { slug: pot.slug },
      update: { name: pot.name, category: pot.category, description: pot.description, address: pot.address, isActive: pot.isActive },
      create: pot,
    });
  }
  console.log('Potential seeded');

  // ==================== KKN PROGRAM ====================
  const kknProgramsData = [
    {
      subProgram: KKNSubProgram.RUMAH_BELAJAR,
      title: 'Rumah Belajar Kembangsari',
      slug: 'rumah-belajar-kembangsari',
      description: 'Program bimbingan belajar gratis untuk anak-anak Padukuhan Kembangsari',
      content: '# Rumah Belajar Kembangsari\n\nProgram Rumah Belajar merupakan program KKN yang bertujuan memberikan bimbingan belajar gratis...',
      isActive: true,
    },
    {
      subProgram: KKNSubProgram.PEKARANGAN_PRODUKTIF,
      title: 'Pekarangan Produktif',
      slug: 'pekarangan-produktif',
      description: 'Program pemanfaatan pekarangan rumah untuk ketahanan pangan',
      content: 'Program Pekarangan Produktif bertujuan memanfaatkan lahan pekarangan...',
      isActive: true,
    },
    {
      subProgram: KKNSubProgram.PENGELOLAAN_SAMPAH,
      title: 'Pengelolaan Sampah Mandiri',
      slug: 'pengelolaan-sampah-mandiri',
      description: 'Program pengelolaan sampah dari rumah tangga',
      content: '# Pengelolaan Sampah Mandiri\n\nProgram ini mengajak masyarakat mengelola sampah secara mandiri...',
      isActive: true,
    },
    {
      subProgram: KKNSubProgram.PENERANGAN_JALAN,
      title: 'Penerangan Jalan Utama',
      slug: 'penerangan-jalan-utama',
      description: 'Program pengadaan penerangan jalan di titik strategis',
      content: '# Penerangan Jalan\n\nProgram ini bertujuan memasang lampu penerangan jalan di titik-titik yang gelap...',
      isActive: true,
    },
  ];

  for (const prog of kknProgramsData) {
    await prisma.kKNProgram.upsert({
      where: { slug: prog.slug },
      update: { title: prog.title, subProgram: prog.subProgram, description: prog.description, content: prog.content, isActive: prog.isActive },
      create: prog,
    });
  }
  console.log('KKN programs seeded');

  console.log('========== SEEDING COMPLETE ==========');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
