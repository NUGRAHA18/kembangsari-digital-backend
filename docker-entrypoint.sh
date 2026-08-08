#!/bin/sh
set -e

echo "🔄 Menjalankan database migration (prisma migrate deploy)..."
npx prisma migrate deploy

# Render free tier tidak menyediakan Shell, jadi seed tidak bisa dijalankan
# manual setelah deploy. Tanpa seed, tabel User kosong dan tidak ada yang
# bisa login. Set RUN_SEED=true di environment untuk deploy pertama; seed
# idempoten (semuanya upsert) sehingga aman kalau terlanjur jalan dua kali.
if [ "$RUN_SEED" = "true" ]; then
  echo "🌱 RUN_SEED=true — menjalankan seed data..."
  npx tsx prisma/seed.ts
  echo "✅ Seed selesai. Setel RUN_SEED=false agar boot berikutnya lebih cepat."
else
  echo "⏭️  RUN_SEED bukan 'true' — seed dilewati."
fi

echo "✅ Migration selesai. Menjalankan aplikasi..."
exec node dist/main.js
