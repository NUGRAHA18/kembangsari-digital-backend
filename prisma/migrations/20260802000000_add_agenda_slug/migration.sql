-- Menambahkan kolom `slug` pada Agenda.
--
-- Dipecah menjadi tiga langkah karena tabel sudah berisi data: kolom NOT NULL
-- + UNIQUE tidak bisa dipasang sekaligus pada baris yang belum punya nilai.

-- 1. Kolom dulu, untuk sementara boleh NULL.
ALTER TABLE "Agenda" ADD COLUMN "slug" TEXT;

-- 2. Isi dari judul. ROW_NUMBER dipakai supaya dua agenda berjudul sama
--    persis (mis. "Posyandu Balita" yang berulang tiap bulan) tidak
--    bertabrakan: yang pertama "posyandu-balita", berikutnya
--    "posyandu-balita-2", dan seterusnya. Baris terlama mendapat slug bersih.
UPDATE "Agenda" AS a
SET "slug" = s."candidate"
FROM (
  SELECT
    "id",
    "base" || CASE WHEN "rn" = 1 THEN '' ELSE '-' || "rn"::text END AS "candidate"
  FROM (
    SELECT
      "id",
      "base",
      ROW_NUMBER() OVER (PARTITION BY "base" ORDER BY "createdAt", "id") AS "rn"
    FROM (
      SELECT
        "id",
        "createdAt",
        COALESCE(
          NULLIF(
            trim(BOTH '-' FROM regexp_replace(lower("title"), '[^a-z0-9]+', '-', 'g')),
            ''
          ),
          'agenda'
        ) AS "base"
      FROM "Agenda"
    ) AS normalized
  ) AS numbered
) AS s
WHERE a."id" = s."id";

-- 3. Baru dikunci.
ALTER TABLE "Agenda" ALTER COLUMN "slug" SET NOT NULL;

CREATE UNIQUE INDEX "Agenda_slug_key" ON "Agenda"("slug");
