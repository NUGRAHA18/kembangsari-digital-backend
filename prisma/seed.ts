import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const email = 'admin@kembangsari.id';

  const existing = await prisma.user.findUnique({
    where: {
      email,
    },
  });

  if (existing) {
    console.log('Admin already exists');
    return;
  }

  const hashedPassword = await bcrypt.hash('admin123', 10);

  await prisma.user.create({
    data: {
      name: 'Administrator',
      email,
      password: hashedPassword,
      role: 'ADMIN',
    },
  });

  console.log('Admin created');
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  });