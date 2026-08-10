/**
 * Membuat atau memperbarui user dashboard.
 *
 * Backend hanya punya `POST /auth/login` — tidak ada endpoint untuk
 * mendaftarkan user, mengganti password, atau mengubah peran. Itu disengaja
 * (pengelolanya sedikit dan tetap), tapi berarti dua hal harus bisa
 * dikerjakan dari luar aplikasi: mengganti password admin bawaan
 * (`admin123`) setelah deploy, dan membuat user EDITOR — tanpa itu,
 * pembedaan ADMIN/EDITOR tidak pernah benar-benar terpakai.
 *
 * Cara pakai:
 *   npm run user:set -- --email=admin@kembangsari.id --password=RahasiaBaru123
 *   npm run user:set -- --email=editor@kembangsari.id --password=Rahasia123 \
 *                       --name="Editor Padukuhan" --role=EDITOR
 *
 * Email yang sudah ada akan diperbarui, yang belum ada akan dibuat.
 * Untuk menyasar database production, jalankan dengan DATABASE_URL yang
 * mengarah ke sana, misalnya:
 *   DATABASE_URL="postgresql://..." npm run user:set -- --email=... --password=...
 */
import 'dotenv/config';

import { Prisma, PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

/** Sama dengan yang dipakai prisma/seed.ts dan AuthService. */
const BCRYPT_ROUNDS = 10;

const MIN_PASSWORD_LENGTH = 8;

interface Args {
  email: string;
  password?: string;
  name?: string;
  role?: Role;
}

function readFlag(argv: string[], name: string): string | undefined {
  const prefix = `--${name}=`;
  const hit = argv.find((arg) => arg.startsWith(prefix));
  return hit?.slice(prefix.length);
}

function parseArgs(argv: string[]): Args {
  const email = readFlag(argv, 'email');
  const password = readFlag(argv, 'password');
  const name = readFlag(argv, 'name');
  const roleRaw = readFlag(argv, 'role');

  if (!email) {
    throw new Error(
      '--email wajib diisi. Contoh:\n' +
        '  npm run user:set -- --email=admin@kembangsari.id --password=RahasiaBaru123',
    );
  }

  if (password !== undefined && password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `--password minimal ${MIN_PASSWORD_LENGTH} karakter, diterima ${password.length}.`,
    );
  }

  let role: Role | undefined;
  if (roleRaw !== undefined) {
    const normalized = roleRaw.toUpperCase();
    if (normalized !== Role.ADMIN && normalized !== Role.EDITOR) {
      throw new Error(`--role harus ADMIN atau EDITOR, diterima "${roleRaw}".`);
    }
    role = normalized;
  }

  return { email, password, name, role };
}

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

async function main() {
  const { email, password, name, role } = parseArgs(process.argv.slice(2));

  await connectWithRetry();

  const existing = await prisma.user.findUnique({ where: { email } });

  if (!existing && !password) {
    throw new Error(
      `User "${email}" belum ada, jadi --password wajib diisi untuk membuatnya.`,
    );
  }

  const hashed = password
    ? await bcrypt.hash(password, BCRYPT_ROUNDS)
    : undefined;

  // Hanya field yang benar-benar dikirim yang ikut diperbarui, supaya
  // mengganti password tidak diam-diam menimpa nama atau peran.
  const update: Prisma.UserUpdateInput = {};
  if (hashed) update.password = hashed;
  if (name !== undefined) update.name = name;
  if (role !== undefined) update.role = role;

  const user = await prisma.user.upsert({
    where: { email },
    update,
    create: {
      email,
      // hashed pasti ada di cabang ini: sudah dijaga pemeriksaan di atas.
      password: hashed!,
      name: name ?? email.split('@')[0],
      role: role ?? Role.ADMIN,
    },
    select: { id: true, email: true, name: true, role: true },
  });

  console.log(existing ? 'User diperbarui:' : 'User dibuat:');
  console.log(`  email : ${user.email}`);
  console.log(`  nama  : ${user.name}`);
  console.log(`  peran : ${user.role}`);
  if (hashed) console.log('  password: diperbarui');
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
