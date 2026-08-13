/**
 * Membereskan koordinat contoh yang terlanjur tersimpan di database.
 *
 * Seed lama menempatkan seluruh titiknya di sekitar `-7.79558, 110.16349` —
 * ~13,8 km di barat daya Padukuhan Kembangsari. Seed-nya sendiri sudah
 * dibetulkan, tetapi baris yang sudah masuk database tidak ikut berubah,
 * dan produksi tidak boleh di-seed ulang (lihat DEPLOY.md).
 *
 * Cara pakai, dari mesin lokal dengan DATABASE_URL yang menunjuk database
 * yang ingin dibereskan:
 *
 *   npm run map:fix                    # laporan saja, tidak mengubah apa pun
 *   npm run map:fix -- --apply         # geser ke lokasi yang benar
 *   npm run map:fix -- --delete        # hapus penandanya, jangan digeser
 *   npm run map:fix -- --apply --radius-km=1
 *
 * Bawaannya laporan. Jalankan tanpa flag lebih dulu, baca daftarnya, baru
 * ulangi dengan --apply atau --delete.
 *
 * --apply menggeser dengan selisih yang tetap, bukan menaruh semua titik di
 * satu tempat: tata letak relatif antar-penanda dipertahankan, sehingga
 * hasilnya sama persis dengan seed yang sudah dibetulkan. Yang perlu
 * digeser hanyalah titik dari klaster lama; titik yang sudah dipasang
 * pengelola lewat dashboard berada di dalam radius dan tidak disentuh.
 *
 * --delete hanya berlaku untuk MapMarker. UMKM dan Potensi punya isi yang
 * ditulis pengelola selain koordinat, jadi menghapusnya berdasarkan letak
 * bukan keputusan yang boleh diambil script ini.
 */
// Dijalankan langsung lewat tsx, di luar Nest, jadi ConfigModule tidak ikut
// memuat .env — dimuat sendiri di sini.
import 'dotenv/config';

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/** Titik tengah Padukuhan Kembangsari, sama dengan yang dipakai prisma/seed.ts. */
const PUSAT = { latitude: -7.690025, longitude: 110.228583 };

/** Titik tengah klaster contoh yang lama, asal seluruh koordinat keliru. */
const KLASTER_LAMA = { latitude: -7.79558, longitude: 110.16349 };

const GESER = {
  latitude: PUSAT.latitude - KLASTER_LAMA.latitude,
  longitude: PUSAT.longitude - KLASTER_LAMA.longitude,
};

/**
 * Padukuhan seluas ini paling jauh berjarak ratusan meter dari titik
 * tengahnya. Dua kilometer memberi kelonggaran untuk titik di pinggir
 * wilayah, sekaligus masih jauh dari klaster lama yang 13,8 km.
 */
const DEFAULT_RADIUS_KM = 2;

interface Args {
  apply: boolean;
  remove: boolean;
  radiusKm: number;
}

function parseArgs(argv: string[]): Args {
  const radiusFlag = argv.find((a) => a.startsWith('--radius-km='));
  const radiusKm = radiusFlag
    ? Number(radiusFlag.split('=')[1])
    : DEFAULT_RADIUS_KM;

  if (Number.isNaN(radiusKm) || radiusKm <= 0) {
    throw new Error(`--radius-km harus angka > 0, diterima "${radiusFlag}"`);
  }

  const apply = argv.includes('--apply');
  const remove = argv.includes('--delete');

  if (apply && remove) {
    throw new Error(
      '--apply dan --delete tidak bisa dipakai bersamaan. Pilih salah satu.',
    );
  }

  return { apply, remove, radiusKm };
}

/**
 * Sama seperti di PrismaService: pooler Supabase kerap menolak koneksi
 * pertama lalu menerima yang berikutnya.
 */
async function connectWithRetry(attempts = 5, delayMs = 2000) {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      await prisma.$connect();
      return;
    } catch (error) {
      if (attempt === attempts) throw error;
      console.log(
        `Koneksi database gagal (percobaan ${attempt}/${attempts}), mencoba lagi...`,
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

/** Jarak haversine dalam kilometer. */
function distanceKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) *
      Math.cos(toRad(b.latitude)) *
      Math.sin(dLng / 2) ** 2;

  return 2 * R * Math.asin(Math.sqrt(h));
}

const round6 = (value: number) => Number(value.toFixed(6));

interface Titik {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  jarakKm: number;
}

/** Baris yang punya koordinat dan letaknya di luar radius. */
async function collectStray(radiusKm: number) {
  const [markers, houses, umkm, potentials] = [
    await prisma.mapMarker.findMany({
      select: { id: true, name: true, latitude: true, longitude: true },
    }),
    await prisma.house.findMany({
      select: { id: true, label: true, latitude: true, longitude: true },
    }),
    await prisma.uMKM.findMany({
      select: { id: true, name: true, latitude: true, longitude: true },
    }),
    await prisma.potential.findMany({
      select: { id: true, name: true, latitude: true, longitude: true },
    }),
  ];

  const jauh = (row: {
    latitude: number | null;
    longitude: number | null;
  }): row is { latitude: number; longitude: number } =>
    row.latitude !== null &&
    row.longitude !== null &&
    distanceKm(PUSAT, { latitude: row.latitude, longitude: row.longitude }) >
      radiusKm;

  const bungkus = <T extends { id: string }>(
    rows: T[],
    label: (row: T) => string,
    lat: (row: T) => number | null,
    lng: (row: T) => number | null,
  ): Titik[] =>
    rows
      .filter((row) => jauh({ latitude: lat(row), longitude: lng(row) }))
      .map((row) => {
        const latitude = lat(row) as number;
        const longitude = lng(row) as number;
        return {
          id: row.id,
          label: label(row),
          latitude,
          longitude,
          jarakKm: distanceKm(PUSAT, { latitude, longitude }),
        };
      });

  return {
    mapMarker: bungkus(
      markers,
      (r) => r.name,
      (r) => r.latitude,
      (r) => r.longitude,
    ),
    house: bungkus(
      houses,
      (r) => r.label,
      (r) => r.latitude,
      (r) => r.longitude,
    ),
    umkm: bungkus(
      umkm,
      (r) => r.name,
      (r) => r.latitude,
      (r) => r.longitude,
    ),
    potential: bungkus(
      potentials,
      (r) => r.name,
      (r) => r.latitude,
      (r) => r.longitude,
    ),
  };
}

/** Titik tengah peta yang dipakai frontend, tersimpan di tabel Setting. */
async function readMapCenter() {
  const rows = await prisma.setting.findMany({
    where: { key: { in: ['map_latitude', 'map_longitude'] } },
  });

  const value = (key: string) => rows.find((r) => r.key === key)?.value;
  const latitude = Number(value('map_latitude'));
  const longitude = Number(value('map_longitude'));

  if (Number.isNaN(latitude) || Number.isNaN(longitude)) return null;

  return {
    latitude,
    longitude,
    jarakKm: distanceKm(PUSAT, { latitude, longitude }),
  };
}

function printGroup(nama: string, titik: Titik[]) {
  if (titik.length === 0) {
    console.log(`${nama.padEnd(12)}: bersih`);
    return;
  }

  console.log(`${nama.padEnd(12)}: ${titik.length} di luar radius`);
  for (const t of titik) {
    console.log(
      `  - ${t.label} (${t.latitude}, ${t.longitude}) — ${t.jarakKm.toFixed(1)} km`,
    );
  }
}

async function main() {
  const { apply, remove, radiusKm } = parseArgs(process.argv.slice(2));

  const mode = apply ? 'GESER' : remove ? 'HAPUS penanda' : 'laporan saja';
  console.log(`Titik tengah : ${PUSAT.latitude}, ${PUSAT.longitude}`);
  console.log(`Radius wajar : ${radiusKm} km`);
  console.log(`Mode         : ${mode}\n`);

  await connectWithRetry();

  const center = await readMapCenter();
  if (!center) {
    console.log('Titik tengah peta   : belum diisi di tabel Setting');
  } else if (center.jarakKm > radiusKm) {
    console.log(
      `Titik tengah peta   : ${center.latitude}, ${center.longitude} — ${center.jarakKm.toFixed(1)} km MELESET`,
    );
  } else {
    console.log(
      `Titik tengah peta   : ${center.latitude}, ${center.longitude} — sudah benar`,
    );
  }
  console.log();

  const stray = await collectStray(radiusKm);
  printGroup('Penanda peta', stray.mapMarker);
  printGroup('Rumah warga', stray.house);
  printGroup('UMKM', stray.umkm);
  printGroup('Potensi', stray.potential);

  const total =
    stray.mapMarker.length +
    stray.house.length +
    stray.umkm.length +
    stray.potential.length;

  const centerSalah = center !== null && center.jarakKm > radiusKm;

  if (total === 0 && !centerSalah) {
    console.log('\nTidak ada yang perlu dibereskan.');
    return;
  }

  if (!apply && !remove) {
    console.log(
      '\nTidak ada yang diubah. Ulangi dengan --apply untuk menggeser, atau --delete untuk menghapus penandanya.',
    );
    return;
  }

  if (remove) {
    const ids = stray.mapMarker.map((t) => t.id);
    const { count } = await prisma.mapMarker.deleteMany({
      where: { id: { in: ids } },
    });
    console.log(`\n${count} penanda peta dihapus.`);
    console.log(
      'Rumah, UMKM, dan potensi tidak disentuh — jalankan dengan --apply bila koordinatnya juga ingin dibereskan.',
    );
    return;
  }

  let digeser = 0;

  for (const t of stray.mapMarker) {
    await prisma.mapMarker.update({
      where: { id: t.id },
      data: {
        latitude: round6(t.latitude + GESER.latitude),
        longitude: round6(t.longitude + GESER.longitude),
      },
    });
    digeser++;
  }

  for (const t of stray.house) {
    await prisma.house.update({
      where: { id: t.id },
      data: {
        latitude: round6(t.latitude + GESER.latitude),
        longitude: round6(t.longitude + GESER.longitude),
      },
    });
    digeser++;
  }

  for (const t of stray.umkm) {
    await prisma.uMKM.update({
      where: { id: t.id },
      data: {
        latitude: round6(t.latitude + GESER.latitude),
        longitude: round6(t.longitude + GESER.longitude),
      },
    });
    digeser++;
  }

  for (const t of stray.potential) {
    await prisma.potential.update({
      where: { id: t.id },
      data: {
        latitude: round6(t.latitude + GESER.latitude),
        longitude: round6(t.longitude + GESER.longitude),
      },
    });
    digeser++;
  }

  if (centerSalah) {
    await prisma.setting.update({
      where: { key: 'map_latitude' },
      data: { value: PUSAT.latitude.toFixed(6) },
    });
    await prisma.setting.update({
      where: { key: 'map_longitude' },
      data: { value: PUSAT.longitude.toFixed(6) },
    });
    console.log('\nTitik tengah peta disetel ulang ke pusat padukuhan.');
  }

  console.log(`${digeser} baris koordinat digeser.`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
