-- Memperbaiki salah ketik pada enum EmploymentStatus: PENSILINAN -> PENSIUNAN.
--
-- Aman dijalankan tanpa migrasi data: saat perubahan ini dibuat, tidak ada
-- satu pun kolom yang bertipe EmploymentStatus (enum ini dipakai sebagai
-- daftar kunci yang sah untuk kolom JSON `PopulationStat.employmentData`,
-- bukan sebagai tipe kolom), dan tidak ada baris employmentData yang memuat
-- kunci "PENSILINAN". RENAME VALUE juga mempertahankan urutan enum.

ALTER TYPE "public"."EmploymentStatus" RENAME VALUE 'PENSILINAN' TO 'PENSIUNAN';
