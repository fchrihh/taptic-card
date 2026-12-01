# TapTic — Web Kartu Pintar Google Review, Wi-Fi, Sosmed & Katalog

Aplikasi full-stack (Next.js App Router + TypeScript + Tailwind CSS + Prisma + MySQL) untuk mengelola kartu NFC/QR pintar bisnis dengan alur **Aktivasi Kartu via PIN**, **Panel Super Admin**, **Dashboard Owner**, **Pengaturan Profil**, dan **Halaman Kartu Publik**.

## Fitur Utama

1. **Panel Super Admin (`/admin`)**
   - Generate kartu baru secara massal (1–50 kartu sekaligus) atau custom slug.
   - Otomatis membuat URL unik (`/c/<slug>`) dan **PIN Aktivasi** rahasia.
   - Modal QR Code siap unduh (PNG) untuk dicetak di fisik kartu.
   - Pantau status kartu (`Belum Aktif`, `Aktif`, `Nonaktif`), nonaktifkan sementara, atau **Reset Aktivasi**.

2. **Halaman Aktivasi Kartu (`/c/<slug>` saat belum aktif & `/activate`)**
   - Ketika kartu baru pertama kali di-tap/scan, sistem otomatis menampilkan halaman aktivasi.
   - Owner memasukkan PIN Aktivasi + Nama Usaha + membuat akun Owner (atau menautkan ke akun yang sudah login).

3. **Dashboard Owner (`/dashboard`)**
   - Dirancang *mobile-first* agar mudah dikelola orang awam langsung dari HP.
   - Pengaturan **Profil & Tampilan** (upload logo, pilih tema Clean/Warm/Dark, warna aksen).
   - Pengaturan **Google Review**, **Wi-Fi Toko/Kafe**, **Kontak WhatsApp & Maps**, **Sosial Media**, dan **Katalog Produk/Menu**.
   - Statistik sederhana (total tap & jumlah klik Google Review).

4. **Pengaturan Profil (`/profile`)**
   - Semua user (Admin & Owner) dapat mengubah **username**, nama lengkap, email, nomor WhatsApp, dan **password**.
   - Login mendukung **Email atau Username**.

5. **Halaman Kartu Publik (`/c/<slug>` saat aktif)**
   - Tombol CTA Google Review, Kartu Wi-Fi (1-klik salin password + QR Wi-Fi otomatis), WhatsApp & Maps, Sosmed, dan Katalog Produk/Menu.

## Setup Produksi (Ubuntu + aaPanel + MySQL)

1. Buat database **MySQL** baru di menu **Databases** aaPanel (catat nama DB, username, dan password).
2. Salin `.env.example` menjadi `.env` dan sesuaikan isinya:
   ```env
   DATABASE_URL="mysql://USER_DB:PASSWORD_DB@127.0.0.1:3306/NAMA_DB"
   JWT_SECRET="ganti-dengan-string-acak-yang-panjang-dan-aman"
   NEXT_PUBLIC_APP_URL="https://domain-anda.com"
   ADMIN_EMAIL="admin@domain-anda.com"
   ADMIN_USERNAME="admin"
   ADMIN_PASSWORD="password-kuat-anda"
   ```
3. Jalankan migrasi & inisialisasi Super Admin:
   ```bash
   npm install
   npx prisma db push
   npm run db:seed
   npm run build
   npm start
   ```
4. Setelah login pertama sebagai Super Admin, pastikan untuk mengubah password dari menu `/profile`.
