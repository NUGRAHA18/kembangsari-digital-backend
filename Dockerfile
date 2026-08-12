# Node 22, bukan 20, karena dua hal:
#
# 1. Node 20 sudah melewati akhir dukungannya, jadi tidak lagi menerima
#    tambalan keamanan.
# 2. WebSocket global baru ada sejak Node 22. Beberapa pustaka membangun
#    klien Realtime-nya di konstruktor dan menuntut global itu ada —
#    kegagalan yang hanya muncul di container dan tidak pernah terlihat di
#    komputer pengembang yang sudah memakai Node 22.
#
# Aplikasinya sendiri kini tidak bergantung pada WebSocket sama sekali
# (lihat src/common/utils/supabase-storage.util.ts), jadi butir kedua bukan
# lagi penyebab kegagalan — hanya alasan tambahan untuk tidak tertinggal.
#
# `bcrypt` aman ikut naik: versi 6 memakai prebuild N-API, yang stabil
# lintas versi Node dan dipilih berdasarkan platform serta libc, bukan
# berdasarkan ABI Node. Itu sebabnya `npm ci --ignore-scripts` di tahap
# produksi tetap menemukan binernya.

# ---- Build Stage ----
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build the application
RUN npm run build

# ---- Production Stage ----
FROM node:22-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

# Copy package files
COPY package*.json ./

# NODE_ENV=production membuat npm ci membuang devDependencies. Karena itu
# `prisma` (untuk migrate deploy) dan `tsx` (untuk menjalankan seed.ts)
# dipindah ke dependencies — keduanya dibutuhkan saat container start,
# bukan hanya saat build. --ignore-scripts melewati postinstall; client
# Prisma hasil generate disalin dari builder di bawah.
RUN npm ci --omit=dev --ignore-scripts

# Copy Prisma schema + generated client, lalu build hasil compile.
# prisma/ ikut disalin karena berisi migrations/ dan seed.ts yang dipakai
# entrypoint.
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma/client ./node_modules/@prisma/client
COPY --from=builder /app/dist ./dist

# Entrypoint menjalankan migrasi lalu start aplikasi
COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh

# Expose port
EXPOSE 3000

# Jalankan migrasi + start
ENTRYPOINT ["./docker-entrypoint.sh"]

