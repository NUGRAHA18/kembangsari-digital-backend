# ---- Build Stage ----
FROM node:20-alpine AS builder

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
FROM node:20-alpine AS production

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

