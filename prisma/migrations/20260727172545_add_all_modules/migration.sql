-- CreateEnum
CREATE TYPE "public"."Gender" AS ENUM ('LAKI_LAKI', 'PEREMPUAN');

-- CreateEnum
CREATE TYPE "public"."EducationLevel" AS ENUM ('SD', 'SLTP', 'SLTA', 'D1_D3', 'S1', 'S2', 'S3', 'TIDAK_SEKOLAH');

-- CreateEnum
CREATE TYPE "public"."EmploymentStatus" AS ENUM ('PETANI', 'NELAYAN', 'PNS', 'TNI_POLRI', 'KARYAWAN_SWASTA', 'WIRASWASTA', 'BURUH', 'PEDAGANG', 'GURU_DOSEN', 'TENAGA_KESEHATAN', 'PENSILINAN', 'SERABUTAN', 'IBU_RUMAH_TANGGA', 'TIDAK_BEKERJA', 'LAINNYA');

-- CreateEnum
CREATE TYPE "public"."Religion" AS ENUM ('ISLAM', 'KRISTEN_PROTESTAN', 'KRISTEN_KATOLIK', 'HINDU', 'BUDHA', 'KONGHUCU', 'LAINNYA');

-- CreateEnum
CREATE TYPE "public"."MarkerCategory" AS ENUM ('RUMAH_DUKUH', 'RUMAH_RT', 'RUMAH_RW', 'POSYANDU', 'POSKAMLING', 'MASJID_MUSHOLA', 'GEREJA', 'PUSTU_PUSKESMAS', 'SEKOLAH', 'BALAI_PADUKUHAN', 'LAPANGAN', 'MAKAM', 'UMKM', 'FASILITAS_UMUM', 'LAINNYA');

-- CreateEnum
CREATE TYPE "public"."PotentialCategory" AS ENUM ('PERTANIAN', 'PETERNAKAN', 'PERKEBUNAN', 'PERIKANAN', 'KERAJINAN', 'WISATA', 'KULINER', 'LAINNYA');

-- CreateEnum
CREATE TYPE "public"."GalleryType" AS ENUM ('FOTO', 'VIDEO');

-- CreateEnum
CREATE TYPE "public"."KKNSubProgram" AS ENUM ('RUMAH_BELAJAR', 'PEKARANGAN_PRODUKTIF', 'PENGELOLAAN_SAMPAH', 'PENERANGAN_JALAN');

-- CreateTable
CREATE TABLE "public"."Profile" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "thumbnail" TEXT,
    "metaTitle" TEXT,
    "metaDescription" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PopulationStat" (
    "id" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "totalPopulation" INTEGER NOT NULL,
    "maleCount" INTEGER NOT NULL,
    "femaleCount" INTEGER NOT NULL,
    "educationSD" INTEGER,
    "educationSLTP" INTEGER,
    "educationSLTA" INTEGER,
    "educationD1_D3" INTEGER,
    "educationS1" INTEGER,
    "educationS2" INTEGER,
    "educationS3" INTEGER,
    "educationNoSchool" INTEGER,
    "employmentData" JSONB,
    "religionIslam" INTEGER,
    "religionProtestant" INTEGER,
    "religionCatholic" INTEGER,
    "religionHindu" INTEGER,
    "religionBuddha" INTEGER,
    "religionKonghucu" INTEGER,
    "religionOther" INTEGER,
    "familyHeadCount" INTEGER,
    "familyCount" INTEGER,
    "rtCount" INTEGER,
    "rwCount" INTEGER,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PopulationStat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."MapCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "icon" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MapCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."MapMarker" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "address" TEXT,
    "phone" TEXT,
    "image" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "categoryId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MapMarker_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."GalleryAlbum" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "thumbnail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GalleryAlbum_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."GalleryItem" (
    "id" TEXT NOT NULL,
    "type" "public"."GalleryType" NOT NULL DEFAULT 'FOTO',
    "url" TEXT NOT NULL,
    "caption" TEXT,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "albumId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GalleryItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."UMKM" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "address" TEXT,
    "phone" TEXT,
    "whatsapp" TEXT,
    "email" TEXT,
    "instagram" TEXT,
    "facebook" TEXT,
    "website" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UMKM_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."UMKMImage" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "caption" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "umkmId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UMKMImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Potential" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" "public"."PotentialCategory" NOT NULL DEFAULT 'LAINNYA',
    "description" TEXT NOT NULL,
    "thumbnail" TEXT,
    "address" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "contactPerson" TEXT,
    "contactPhone" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Potential_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PotentialImage" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "caption" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "potentialId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PotentialImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."KKNProgram" (
    "id" TEXT NOT NULL,
    "subProgram" "public"."KKNSubProgram" NOT NULL DEFAULT 'RUMAH_BELAJAR',
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "thumbnail" TEXT,
    "content" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KKNProgram_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."KKNActivity" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "date" TIMESTAMP(3),
    "image" TEXT,
    "programId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KKNActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Setting" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Setting_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Profile_slug_key" ON "public"."Profile"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "PopulationStat_year_key" ON "public"."PopulationStat"("year");

-- CreateIndex
CREATE UNIQUE INDEX "MapCategory_name_key" ON "public"."MapCategory"("name");

-- CreateIndex
CREATE UNIQUE INDEX "MapCategory_slug_key" ON "public"."MapCategory"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "GalleryAlbum_slug_key" ON "public"."GalleryAlbum"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "UMKM_slug_key" ON "public"."UMKM"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Potential_slug_key" ON "public"."Potential"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "KKNProgram_slug_key" ON "public"."KKNProgram"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Setting_key_key" ON "public"."Setting"("key");

-- AddForeignKey
ALTER TABLE "public"."MapMarker" ADD CONSTRAINT "MapMarker_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "public"."MapCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."GalleryItem" ADD CONSTRAINT "GalleryItem_albumId_fkey" FOREIGN KEY ("albumId") REFERENCES "public"."GalleryAlbum"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."UMKMImage" ADD CONSTRAINT "UMKMImage_umkmId_fkey" FOREIGN KEY ("umkmId") REFERENCES "public"."UMKM"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PotentialImage" ADD CONSTRAINT "PotentialImage_potentialId_fkey" FOREIGN KEY ("potentialId") REFERENCES "public"."Potential"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."KKNActivity" ADD CONSTRAINT "KKNActivity_programId_fkey" FOREIGN KEY ("programId") REFERENCES "public"."KKNProgram"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
