# FlipPlay API Documentation

Base URL lokal: `http://127.0.0.1:8000/api`

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| POST | `/auth/register` | No | Guest | Register akun baru; role otomatis `user` |
| POST | `/auth/login` | No | Guest | Login dan menerima JWT |
| GET | `/media` | No | All | Katalog media (mendukung `search`, `type`, `page`) |
| GET | `/media/{id}` | No | All | Detail media |
| GET | `/me` | Bearer | User/Creator | Profil akun aktif |
| POST | `/auth/logout` | Bearer | User/Creator | Invalidate JWT |
| GET | `/users/{user}/collection` | Bearer | User/Creator (pemilik) | Lihat koleksi pribadi |
| POST | `/users/{user}/collection/{media}` | Bearer | User/Creator (pemilik) | Tambah media ke koleksi |
| DELETE | `/users/{user}/collection/{media}` | Bearer | User/Creator (pemilik) | Hapus media dari koleksi |
| GET | `/creator/media` | Bearer | Creator | Daftar konten Creator Studio |
| POST | `/creator/media` | Bearer | Creator | Buat konten; multipart/form-data |
| GET | `/creator/media/{id}` | Bearer | Creator | Detail konten |
| PUT/PATCH | `/creator/media/{id}` | Bearer | Creator | Perbarui konten; untuk file gunakan POST + `_method=PATCH` |
| DELETE | `/creator/media/{id}` | Bearer | Creator | Hapus konten |

## Authentication
Kirim header `Authorization: Bearer <access_token>` pada semua endpoint terlindungi. Login/register mengembalikan `access_token`, `token_type`, dan objek `user` yang berisi `role`.

## Upload cover
Kirim `multipart/form-data` dengan field `cover` (image JPG/JPEG/PNG/WEBP, maksimum 2048 KB), `title`, `type`, dan metadata lain. Jangan menetapkan `Content-Type` secara manual di fetch. Response media menyediakan `cover_url`. Pastikan `php artisan storage:link` telah dijalankan.

## Role
Endpoint register menetapkan role `user`; role creator disiapkan melalui seeder/administrator. Backend Creator Studio dilindungi middleware `auth:api` dan `role:creator`. Menyembunyikan menu di frontend bukan pengganti otorisasi backend.
