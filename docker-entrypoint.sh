#!/bin/sh
set -e

echo "🔄 Menjalankan database migration (prisma migrate deploy)..."
npx prisma migrate deploy

echo "✅ Migration selesai. Menjalankan aplikasi..."
exec node dist/main.js
