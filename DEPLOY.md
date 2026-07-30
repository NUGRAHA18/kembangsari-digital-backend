# Panduan Deploy ke Render.com (Gratis)

## Prasyarat
1. Akun GitHub (untuk menyimpan kode)
2. Akun Render.com (daftar gratis di https://render.com)

## Langkah Deployment

### 1. Push ke GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/USERNAME/kembangsari-backend.git
git push -u origin main
```

### 2. Deploy ke Render (Auto via Blueprint)

#### Opsi A: Deploy dengan render.yaml (Rekomendasi)
1. Login ke [Render Dashboard](https://dashboard.render.com)
2. Klik **"New +"** → **"Blueprint"**
3. Connect GitHub repository
4. Render akan otomatis membaca `render.yaml` dan membuat:
   - Web Service (backend)
   - PostgreSQL Database
5. Klik **"Apply"**

#### Opsi B: Deploy Manual
1. Login ke [Render Dashboard](https://dashboard.render.com)
2. Klik **"New +"** → **"Web Service"**
3. Connect GitHub repository
4. Isi konfigurasi:
   - **Name**: `kembangsari-backend`
   - **Environment**: `Docker`
   - **Plan**: `Free`
   - **Health Check Path**: `/api/health`
5. Klik **"Advanced"** → **"Add Environment Variable"**
6. Tambahkan environment variables:
   - `NODE_ENV` = `production`
   - `JWT_SECRET` = (generate random string)
   - `JWT_EXPIRES_IN` = `1d`
7. Klik **"Create Web Service"**

### 3. Setup Database
1. Di Render Dashboard, klik **"New +"** → **"PostgreSQL"**
2. Isi:
   - **Name**: `kembangsari-db`
   - **Plan**: `Free`
   - **Region**: `Singapore` (terdekat dengan Indonesia)
3. Klik **"Create Database"**
4. Copy **"Internal Database URL"** dan **"External Database URL"**
5. Paste ke Environment Variables Web Service:
   - `DATABASE_URL` = Internal Database URL
   - `DIRECT_URL` = External Database URL

### 4. Run Migration & Seed
Setelah service terdeploy, buka **Shell** di Render Dashboard:
```bash
npx prisma migrate deploy
npx prisma db seed
```

Atau jalankan via terminal lokal (setelah set DATABASE_URL):
```bash
npx prisma migrate deploy
npx tsx prisma/seed.ts
```

### 5. Akses API
- **Base URL**: `https://kembangsari-backend.onrender.com`
- **Swagger Docs**: `https://kembangsari-backend.onrender.com/docs`
- **Health Check**: `https://kembangsari-backend.onrender.com/api/health`

### 6. Login Admin
- **Email**: `admin@kembangsari.id`
- **Password**: `admin123`

## Catatan Penting
- **Free tier Render** akan "sleep" setelah 15 menit tidak ada request
- Untuk menjaga tetap aktif, bisa setup cron job ping setiap 10 menit (gunakan [cron-job.org](https://cron-job.org) gratis)
- Database free tier maksimal 1GB storage
- Untuk production, upgrade ke paid plan ($7/bulan)

## Struktur File Deployment
```
kembangsari-backend/
├── Dockerfile          # Docker build configuration
├── render.yaml         # Render Blueprint (auto-deploy)
├── .env.example        # Contoh environment variables
├── DEPLOY.md           # Panduan deploy (file ini)
├── prisma/
│   ├── schema.prisma   # Database schema
│   └── seed.ts         # Seed data
└── src/                # Source code
```

