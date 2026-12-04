# Hosting online: Railway, Cloudflare R2, dan Cloudflare Pages

GitHub menyimpan kode aplikasi. Data katalog, stok, harga, akun, dan foto
disimpan di layanan online terpisah; menambah produk tidak membuat commit baru.
Semua perangkat harus membuka URL Cloudflare Pages yang sama, bukan
`localhost:5173`.

## Akun dan layanan

1. Buat akun [Railway](https://railway.com/) dan [Cloudflare](https://dash.cloudflare.com/sign-up).
2. Di Railway, buat MySQL untuk Product Service. Untuk seluruh fitur toko, deploy
   juga Cart Service beserta PostgreSQL, Order Service beserta MySQL, Review
   Service beserta MongoDB, dan API Gateway. Deploy setiap folder service dari
   repository sebagai service Docker terpisah.
3. Di Cloudflare R2, buat bucket untuk foto produk. Aktifkan domain publik
   melalui **Custom Domains** agar browser dapat membuka foto. Buat R2 API token
   yang hanya memiliki akses baca/tulis pada bucket itu.
4. Di Cloudflare Pages, hubungkan repository GitHub. Set root directory ke
   `ecommerce-ui`, build command `npm ci && npm run build`, dan output directory
   `dist`. Setelah API Gateway memiliki domain publik, isi variable build
   `VITE_API_URL` dengan URL tersebut (contoh `https://api.example.com`, tanpa
   garis miring di akhir).

Perubahan kode di GitHub dapat memicu deploy baru. Produk yang ditambahkan dari
admin hanya masuk ke MySQL online dan foto ke R2, bukan ke GitHub.

## Variable Product Service di Railway

Gunakan **Reference** Railway untuk mengambil variable dari MySQL Product
Service; jangan menyalin kredensial ke source code. Konfigurasi aplikasi:

| Variable | Nilai |
| --- | --- |
| `PORT` | `3000` |
| `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD`, `MYSQLDATABASE` | Variable referensi dari MySQL Product |
| `DB_SSL` | `false` untuk private network Railway; jika memakai public proxy, ikuti pengaturan TLS Railway |
| `R2_ACCOUNT_ID` | Account ID Cloudflare |
| `R2_BUCKET` | Nama bucket R2 |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Credentials R2; simpan hanya di Railway Variables |
| `R2_PUBLIC_BASE_URL` | URL HTTPS custom domain bucket, tanpa slash akhir |
| `JWT_SECRET` | Secret acak minimal 32 byte; samakan dengan Gateway |
| `JWT_ISSUER` | Sama dengan Gateway |
| `JWT_AUDIENCE` | Sama dengan Gateway |

Tambahkan Gateway sebagai service dengan domain publik. Set `PRODUCT_URL`,
`CART_URL`, `ORDER_URL`, dan `REVIEW_URL` ke private URL masing-masing service.
Tambahkan `CORS_ORIGINS` berisi origin Cloudflare Pages (tanpa path), dan set
JWT variables agar sama dengan Product Service. Pasang Railway Volume pada
Gateway di `/app/data` agar file akun hasil registrasi bertahan saat deploy
ulang.

Setiap service harus menggunakan database miliknya sendiri dan variable
environment yang diperlukan; lihat tabel Environment variables di [README](./README.md).
Jangan publikasikan database password, JWT secret, atau R2 secret di GitHub.

## Memindahkan katalog dan foto lokal yang sudah ada

1. Pastikan bucket R2, custom domain publik, dan database MySQL Railway sudah
   dibuat. Database Product online harus masih kosong.
2. Buat file `.env` di root repository (file ini diabaikan Git) dengan
   `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`,
   `R2_PUBLIC_BASE_URL`, `PRODUCT_CLOUD_DATABASE_URL` (koneksi MySQL publik
   Railway), serta `PRODUCT_CLOUD_DB_SSL` sesuai pengaturan TLS.
3. Jalankan perintah berikut dari root repository. Perintah pertama
   mengunggah foto lokal ke R2 dan memperbarui URL gambar di database lokal;
   perintah kedua menyalin produk beserta stok, harga, dan URL foto ke database
   online. Migrasi akan berhenti jika target sudah berisi produk.

   ```sh
   docker compose up --build -d product-service
   docker compose exec product-service npm run migrate:images:r2
   docker compose exec product-service npm run migrate:products:cloud
   ```

4. Arahkan Product Service Railway ke MySQL online dan deploy ulang. Deploy
   seluruh service serta UI, lalu gunakan URL Cloudflare Pages dari komputer
   maupun ponsel.

Produk dari perangkat lain langsung dibaca dari database yang sama. Halaman
katalog yang sedang terbuka menyegarkan data otomatis setiap 15 detik dan saat
kembali difokuskan.

## Pengembangan lokal

Biarkan `VITE_API_URL` kosong untuk menggunakan Vite proxy lokal. File foto
disimpan di Docker volume lokal saat variable R2 tidak diatur. Jangan jalankan
`docker compose down -v` jika ingin mempertahankan database lokal.
