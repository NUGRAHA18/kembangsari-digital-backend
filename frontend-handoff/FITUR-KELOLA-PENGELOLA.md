# Fitur Baru: Kelola Pengelola dari Dashboard

Ditulis untuk tim frontend, 14 Agustus 2026.

Sampai sekarang, menambah pengelola portal hanya bisa dilakukan tim backend
lewat skrip dari mesin yang punya kredensial database produksi. Artinya
setiap permintaan akun baru harus menunggu orang lain. Lima endpoint baru
memindahkan pekerjaan itu ke dashboard.

Tidak ada perubahan pada endpoint lama. Yang ada di dokumen ini seluruhnya
tambahan.

---

## Ringkasan

| Method | Path | Guna |
|---|---|---|
| `POST` | `/api/v1/user` | Tambah pengelola |
| `GET` | `/api/v1/user` | Daftar pengelola (berpaginasi) |
| `GET` | `/api/v1/user/:id` | Detail satu pengelola |
| `PATCH` | `/api/v1/user/:id` | Ubah nama, peran, atau kata sandi |
| `DELETE` | `/api/v1/user/:id` | Hapus pengelola |

**Kelimanya khusus ADMIN.** EDITOR yang memanggilnya mendapat `403` dengan
pesan yang menyebut peran yang dibutuhkan — sama seperti perilaku
`DELETE` dan `PATCH /settings/:key` yang sudah ada. Tanpa token: `401`.

Bentuk responsnya memakai tipe `User` yang sudah ada di `types/api.ts`
(`id`, `name`, `email`, `role`, `createdAt`, `updatedAt`). Tidak ada
`password` di dalamnya, dan itu bukan hasil penyaringan di ujung: seluruh
kueri memakai `select` eksplisit, jadi hash-nya memang tidak pernah dibaca
dari database.

---

## Dua hal yang paling menentukan bentuk UI-nya

### 1. `role` wajib dipilih, tidak ada nilai bawaan

`POST /user` menolak permintaan tanpa `role`. Ini disengaja: nilai bawaan
apa pun akan salah untuk sebagian kasus, dan yang paling berbahaya adalah
seseorang menjadi ADMIN karena satu field terlewat di formulir.

Jadi formulirnya butuh pilihan peran yang eksplisit — dropdown atau radio,
tanpa opsi terpilih otomatis. Bedanya perlu dijelaskan di UI, karena
pengelola padukuhan tidak bisa diharapkan menebaknya:

| | ADMIN | EDITOR |
|---|:---:|:---:|
| Membuat & mengubah konten | ✅ | ✅ |
| Upload & hapus berkas | ✅ | ✅ |
| **Menghapus** berita, agenda, dll. | ✅ | ❌ |
| **Mengubah pengaturan situs** | ✅ | ❌ |
| **Mengelola pengelola** (halaman ini) | ✅ | ❌ |

### 2. `password` boleh dikosongkan

Kalau dikosongkan, akun itu **hanya bisa masuk lewat "Masuk dengan
Google"** dengan alamat email yang sama. Yang tersimpan di database adalah
hash dari nilai acak yang langsung dibuang, jadi tidak ada seorang pun —
termasuk ADMIN yang membuat akunnya — yang tahu kata sandinya.

Ini jalur yang kami sarankan sebagai pilihan utama di UI, karena
menghilangkan urusan "kata sandi awal harus dikirim ke orang itu lewat
apa". Kata sandi selalu bisa ditambahkan belakangan lewat `PATCH`.

Saran tampilan: satu checkbox **"Biarkan masuk lewat akun Google saja"**
yang tercentang secara bawaan, dan kolom kata sandi baru muncul kalau
checkbox itu dilepas.

---

## `POST /api/v1/user`

```ts
// types/api.ts
export interface CreateUserRequest {
  email: string;
  name: string;
  role: Role;          // 'ADMIN' | 'EDITOR' — wajib
  password?: string;   // minimal 8 karakter bila diisi
}
```

```ts
const res = await fetch(`${API_URL}/user`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  },
  body: JSON.stringify({
    email: 'sri.lestari@gmail.com',
    name: 'Sri Lestari',
    role: 'EDITOR',
  }),
});
// 201 -> User
```

**Email disimpan huruf kecil semua**, apa pun yang diketik. Frontend tidak
perlu menormalkannya sendiri, tapi perlu tahu bahwa nilai yang kembali bisa
berbeda dari yang dikirim — tampilkan yang dari respons, jangan yang dari
formulir.

Alasannya penting: alur "Masuk dengan Google" mencocokkan email dalam
huruf kecil. Akun yang tersimpan dengan huruf besar akan ditolak `403`
"belum terdaftar sebagai pengelola portal" — pesan yang sama sekali tidak
menyebut huruf besar sebagai sebabnya. Sekarang kondisi itu tidak bisa
terjadi lagi.

### Galat yang perlu ditangani

| Status | Kapan | Yang sebaiknya ditampilkan |
|---|---|---|
| `409` | Email sudah dipakai pengelola lain | Tempelkan di kolom email, bukan sebagai toast |
| `400` | Validasi gagal (email tidak sah, nama < 2 karakter, sandi < 8 karakter, `role` bukan ADMIN/EDITOR) | `message` berupa **array string**, satu per pelanggaran |
| `403` | Yang memanggil EDITOR | Halaman ini seharusnya tidak muncul untuk EDITOR sejak awal |

---

## `GET /api/v1/user`

```
GET /api/v1/user?page=1&limit=20&search=sri&role=ADMIN
```

Bentuk respons `{ data, meta }` yang sama dengan seluruh endpoint list
lain, jadi komponen tabel yang sudah ada bisa dipakai ulang.

- `search` mencocokkan nama (tidak peka huruf besar) **atau** email
- `role` menyaring satu peran; tanpa itu keduanya ikut
- Urutannya: ADMIN lebih dulu, lalu dari yang paling lama bergabung

---

## `PATCH /api/v1/user/:id`

```ts
export interface UpdateUserRequest {
  name?: string;
  role?: Role;
  password?: string;
}
```

Field yang tidak dikirim tidak berubah. Mengganti kata sandi tidak menimpa
nama atau peran, dan sebaliknya.

**`email` tidak bisa diubah, dan tidak akan pernah bisa.** Email adalah
satu-satunya penghubung ke akun Google; mengubahnya berarti memindahkan
seluruh akses satu akun ke alamat lain dalam satu permintaan. Kalau
alamatnya memang salah, hapus lalu buat baru. Di UI, tampilkan email
sebagai teks biasa di formulir sunting — bukan input yang dinonaktifkan,
karena input abu-abu selalu mengundang orang mencari cara mengaktifkannya.

Kata sandi lama tidak perlu disertakan. Yang memanggil sudah pasti ADMIN.

---

## `DELETE /api/v1/user/:id`

Menjawab `200` beserta data pengelola yang baru saja dihapus, sama seperti
endpoint `DELETE` lain di API ini.

---

## Empat penolakan yang disengaja

Semuanya `400` dengan `message` berupa **satu string** yang sudah layak
ditampilkan apa adanya ke pengelola. Tidak perlu diterjemahkan ulang di
frontend.

| Yang dicoba | Kenapa ditolak |
|---|---|
| Mengubah **peran sendiri** | Menurunkan diri sendiri menjadi EDITOR berarti kehilangan akses ke halaman ini juga — tidak bisa dibatalkan sendiri |
| Menghapus **akun sendiri** | Sama, dan lebih permanen |
| Menghapus atau menurunkan **ADMIN terakhir** | Portal harus selalu punya minimal satu ADMIN. Tanpa ini, satu klik bisa membuat tidak ada seorang pun yang bisa mengelola portal lagi |
| Menghapus pengelola yang **masih penulis berita** | Relasi penulis pada berita wajib terisi. Pesannya menyebut jumlah beritanya, dan menyarankan menurunkan peran menjadi EDITOR bila yang diinginkan hanya mencabut akses |

Saran UI: **jangan** tampilkan tombol "Hapus" dan "Ubah peran" pada baris
milik diri sendiri — bandingkan `user.id` baris dengan `id` dari sesi yang
sedang masuk. Aturan di atas tetap dijaga backend apa pun yang terjadi,
tapi tombol yang selalu gagal saat diklik bukan pengalaman yang baik.

Dua penolakan lain (ADMIN terakhir, masih penulis berita) tidak selalu bisa
diketahui frontend lebih dulu, jadi keduanya cukup ditangani sebagai galat
saat muncul.

---

## Yang tidak dibuat, dan alasannya

**Tidak ada endpoint pendaftaran mandiri.** Akun tetap hanya bisa dibuat
oleh ADMIN yang sudah ada. Daftar email di tabel inilah satu-satunya yang
menentukan siapa yang boleh masuk lewat Google — begitu ada pendaftaran
terbuka, siapa pun yang punya akun Google bisa menjadi pengelola portal.

Kalau nanti dibutuhkan alur "ajukan diri jadi pengelola", bentuk yang benar
adalah tabel permintaan terpisah yang harus disetujui ADMIN, bukan
pembuatan langsung ke tabel `User`. Bilang saja kalau memang diperlukan.

**Tidak ada endpoint ganti kata sandi sendiri** (`PATCH /auth/password`
atau semacamnya). ADMIN bisa mengganti kata sandi siapa pun lewat `PATCH
/user/:id`, termasuk miliknya sendiri. Yang belum ada adalah jalur untuk
EDITOR mengganti kata sandinya sendiri. Kalau halaman "Profil Saya" masuk
rencana, sebutkan — endpointnya kecil dan bisa menyusul.

---

## Yang perlu dikerjakan frontend

1. Halaman `/admin/pengelola` (atau nama yang kalian pilih), tampil hanya
   untuk `user.role === 'ADMIN'`
2. Tabel dari `GET /user` dengan pencarian dan saringan peran
3. Formulir tambah — ingat: peran wajib dipilih, kata sandi opsional
4. Formulir sunting — email sebagai teks, bukan input
5. Konfirmasi sebelum hapus, dan sembunyikan aksi pada baris sendiri

`openapi.json` di folder ini sudah dibangun ulang dan memuat kelima
endpoint beserta seluruh bentuk galatnya (76 path, 83 skema).
`types/api.ts` sudah berisi `CreateUserRequest`, `UpdateUserRequest`, dan
`UserListQuery`.

Endpoint-nya baru hidup di produksi setelah deploy berikutnya. Sebelum itu,
bisa dicoba dari backend lokal.
