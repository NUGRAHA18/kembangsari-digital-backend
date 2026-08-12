-- CreateEnum
CREATE TYPE "public"."FamilyRelation" AS ENUM ('KEPALA_KELUARGA', 'ISTRI', 'SUAMI', 'ANAK', 'MENANTU', 'CUCU', 'ORANG_TUA', 'FAMILI_LAIN', 'LAINNYA');

-- CreateTable
CREATE TABLE "public"."AuthTicket" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuthTicket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."House" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "rt" TEXT NOT NULL,
    "rw" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "address" TEXT,
    "photo" TEXT,
    "note" TEXT,
    "dataVerifiedAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "House_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Family" (
    "id" TEXT NOT NULL,
    "kkNumber" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "houseId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Family_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Resident" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "birthYear" INTEGER,
    "gender" "public"."Gender",
    "relation" "public"."FamilyRelation" NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "familyId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Resident_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AuthTicket_tokenHash_key" ON "public"."AuthTicket"("tokenHash");

-- CreateIndex
CREATE INDEX "AuthTicket_expiresAt_idx" ON "public"."AuthTicket"("expiresAt");

-- CreateIndex
CREATE INDEX "AuthTicket_userId_idx" ON "public"."AuthTicket"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "House_slug_key" ON "public"."House"("slug");

-- CreateIndex
CREATE INDEX "House_rw_rt_idx" ON "public"."House"("rw", "rt");

-- CreateIndex
CREATE INDEX "House_isActive_idx" ON "public"."House"("isActive");

-- CreateIndex
CREATE INDEX "Family_houseId_idx" ON "public"."Family"("houseId");

-- CreateIndex
CREATE INDEX "Resident_familyId_idx" ON "public"."Resident"("familyId");

-- AddForeignKey
ALTER TABLE "public"."AuthTicket" ADD CONSTRAINT "AuthTicket_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Family" ADD CONSTRAINT "Family_houseId_fkey" FOREIGN KEY ("houseId") REFERENCES "public"."House"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Resident" ADD CONSTRAINT "Resident_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "public"."Family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

