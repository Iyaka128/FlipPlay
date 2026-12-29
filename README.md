# FlipPlay — The Vibe Grid (Module 2 Demo)

Implementasi Demo Modul 2 Pemrograman Web menggunakan JavaScript dasar, fitur ES6+, DOM manipulation, event handling, array methods, async/await, dan Fetch API.

## Menjalankan proyek
1. Ekstrak ZIP.
2. Buka folder proyek di VS Code.
3. Jalankan `src/index.html` menggunakan Live Server atau server lokal.
4. Pastikan koneksi internet aktif agar Jikan API dapat diakses.

## Fitur Demo
- Unified Search: pencarian judul anime secara real-time.
- Aura-Based Discovery: filter `High Energy`, `Melancholy`, dan `Binge Mode`.
- Fetch API GET ke Jikan API.
- Loading state dan pesan error.
- Kartu anime dengan poster, skor, jumlah episode, genre, dan tautan detail.
- Tombol muat lebih banyak.
- Navbar toggle untuk layar kecil.

## Catatan
Data diambil dari `https://api.jikan.moe/v4/top/anime?limit=24`. Kategori Aura merupakan filter sederhana berdasarkan genre dan jumlah episode dari data yang sudah diambil, bukan klasifikasi suasana hati resmi dari API.


## Demo Modul 3 — PHP OOP

Prototype backend PHP untuk Demo Modul 3 tersedia di folder `php-demo/`. Jalankan dari terminal dengan `php index.php`.


## Demo Modul 4 — Laravel REST API

Paket backend Laravel 12 dan panduan setup ada di folder `laravel-backend/`. Lihat `README-DEMO-MODUL-4.md` untuk instruksi instalasi dan pengujian Postman.


# FlipPlay — Demo Modul 6

Frontend HTML/CSS/JavaScript murni untuk melanjutkan backend Laravel FlipPlay Modul 5. Fitur: register/login, JWT persistence, Bearer token, logout, role-based navigation, catalog search/filter, personal collection, Creator Studio CRUD, cover upload dengan FormData, loading/error state, dan dokumentasi.

## Struktur
- `frontend/` — static frontend (jalankan `frontend/index.html` melalui VS Code Live Server)
- `routes/api.php` — API Laravel yang dilanjutkan dari Modul 5
- `API.md` — endpoint, Auth, Role, dan deskripsi
- `postman/FlipPlay-Modul-5-Demo.postman_collection.json` — Postman collection dari backend

## Menjalankan backend (Windows PowerShell)
1. Pastikan PHP, Composer, MySQL/MariaDB tersedia.
2. Dari folder project:
   ```powershell
   Copy-Item .env.example .env
   composer install
   php artisan key:generate
   php artisan jwt:secret
   ```
3. Buat database sesuai `DB_DATABASE` pada `.env`, lalu isi kredensialnya.
4. Jalankan:
   ```powershell
   php artisan migrate --seed
   php artisan storage:link
   php artisan serve
   ```
   Backend: `http://127.0.0.1:8000`.

Jika sudah memiliki `.env` dan database Modul 5 yang berfungsi, pertahankan konfigurasi lokal tersebut; jangan menyalin `.env.example` di atasnya dan jangan menghapus database yang ada. Jalankan `php artisan migrate --seed` hanya bila memang perlu; seeder demo menyiapkan akun demo dan sample media.

## Akun demo
- User: `demo@flipplay.test` / `password`
- Creator: `creator@flipplay.test` / `password123`

## Menjalankan frontend
1. Install extension VS Code **Live Server**.
2. Buka folder `frontend` di VS Code.
3. Klik kanan `index.html` → **Open with Live Server**.
4. Frontend default berjalan di `http://127.0.0.1:5500`.
5. Jika backend berbeda, ubah `API_BASE_URL` pada `frontend/config.js`.
6. `config/cors.php` mengizinkan Live Server port 5500/5501. Setelah mengubah konfigurasi, jalankan `php artisan config:clear`.

## Alur pengujian demo
1. Buka Explore; katalog publik dimuat dengan loading/error state.
2. Register akun baru. Backend menetapkan role `user`. User tidak melihat Creator Studio.
3. Login sebagai user; token disimpan di `localStorage` dan `/me` dipakai untuk memulihkan sesi.
4. User dapat menambahkan item ke My Collection. Endpoint memakai Bearer token.
5. Logout; endpoint `/auth/logout` dipanggil, lalu token dihapus.
6. Login creator dengan akun demo; Creator Studio muncul.
7. Buat konten baru dan unggah cover. Browser mengirim `FormData`; response `cover_url` dipakai untuk menampilkan gambar.
8. Konten baru tampil di Explore. Creator dapat edit/hapus konten.
9. Login kembali sebagai user atau logout lalu coba akses endpoint Creator Studio; backend menolak user/guest (401/403).

## Keamanan dan catatan
- Register publik tidak menerima pilihan role; akun baru selalu `user`.
- Frontend menyembunyikan Creator Studio untuk role selain creator, sementara backend tetap menjadi penjaga akses utama.
- Token disimpan di `localStorage` sesuai ruang lingkup modul. Hindari merender data buatan pengguna memakai `innerHTML`; frontend ini menggunakan `textContent` untuk teks konten.
- Jangan commit `.env`, token, password database, atau secret. `.env.example` hanya contoh tanpa secret.
- Untuk production, gunakan APP_DEBUG=false, secret production yang berbeda, database production, persistent storage/volume untuk upload, production CORS, dan API URL production.


## Visual identity
Frontend styling follows the FlipPlay Module 3 Demo visual language: midnight/dark surfaces, orange accent, purple secondary accent, rounded media cards, and high-contrast typography. Only `frontend/style.css` was changed for this visual refresh; API integration and application behavior remain as in Module 6.


## Collection response handling
The frontend reads the nested `data.collection` structure returned by `UserCollectionResource`; this avoids treating the resource envelope itself as an array.
