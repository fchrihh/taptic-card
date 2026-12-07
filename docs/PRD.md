# Product Requirements Document (PRD) — TapTic

> **Nama Produk:** TapTic (*"Satu Tap, Bisnis Lebih Pintar"*)
> **Domain Produksi:** `https://taptic.my.id` & Wildcard Subdomain `*.taptic.my.id`
> **Versi Dokumen:** 2.0 (3-Tier SaaS + Full POS, KDS, Queue TV, Shift Closing & Loyalty)
> **Tanggal:** 7 Desember 2026
> **Status:** Live / Production Ready

---

## 1. Ringkasan Eksekutif & Visi Produk

**TapTic** adalah platform SaaS *All-in-One* berbasis web (Next.js App Router) yang menghubungkan **kartu/stand fisik NFC & QR Code** dengan ekosistem digital bisnis UMKM Indonesia (kafe, restoran, toko retail, barbershop, klinik, hingga jasa/agency).

### Masalah yang Diselesaikan
1. **Sulitnya mengumpulkan Google Review:** Pelanggan jarang mencari nama toko di Google Maps secara manual untuk memberi ulasan.
2. **Transaksi meja kasir yang lambat:** Pelanggan harus menanyakan password Wi-Fi, meminta buku menu, dan menunggu kasir menghitung manual atau memasukkan nominal QRIS statis satu per satu.
3. **Biaya software terpisah yang mahal:** Pemilik UMKM biasanya harus membayar terpisah untuk link-in-bio, sistem Kasir POS, dan pembuatan website + hosting + domain.
4. **Ketergantungan pada aplikasi tambahan:** Pelanggan enggan mengunduh aplikasi hanya untuk melihat menu atau memesan makanan.

### Solusi TapTic
Dengan **satu kartu fisik NFC + QR** dan **satu dashboard dari HP**, pemilik usaha langsung mendapatkan:
- **Smart Business Card (`/c/[slug]`)** — Google Review 1-tap, Wi-Fi QR otomatis, kontak WA/Maps, sosial media, banner promo voucher, jam buka otomatis, dan katalog menu.
- **Self-Ordering + QRIS Dinamis + Live Order Tracking** — Pelanggan pilih *Makan di Tempat / Bawa Pulang*, bayar QRIS Dinamis dengan nominal otomatis + kode unik anti-bentrok, dan pantau status pesanan secara *real-time*.
- **Kasir POS Layar Penuh (`/pos/[cardId]`)** — Transaksi cepat, papan antrean dapur 4 kolom bersuara, cetak struk thermal 58/80mm, kirim struk via WhatsApp & Email resmi (`<subdomain>@taptic.my.id`), serta laporan omzet + ekspor CSV.
- **Visual Website Builder + Custom Subdomain SEO (`<usaha>.taptic.my.id`)** — Editor landing page visual bergaya blok (10 tipe blok, 3 starter template, 5 tema) yang teroptimasi SEO Google secara otomatis.

---

## 2. Target Pengguna & Persona

| Persona | Peran Utama | Kebutuhan Utama |
| :--- | :--- | :--- |
| **Super Admin (Operator TapTic)** | Memproduksi & mendistribusikan kartu fisik NFC/QR, mengelola langganan PRO, dan support akun. | Generate kartu massal + PIN aktivasi, kelola status kartu & paket PRO/BASIC, reset kartu/password owner, manajemen seluruh akun user. |
| **Owner Usaha (UMKM / Kafe / Toko)** | Pembeli kartu fisik TapTic yang mengelola profil usaha, menu, pesanan, kasir, dan website. | Aktivasi kartu mudah dengan PIN, edit isi kartu dari HP, terima pesanan QRIS tanpa salah nominal, operasional kasir POS, dan punya website profesional. |
| **Pelanggan (End-User)** | Pengunjung toko/kafe atau calon pembeli dari Google Search. | Akses instan via tap NFC / scan QR tanpa install aplikasi, beri ulasan Google, konek Wi-Fi, pesan & bayar QRIS cepat, serta memantau status pesanan. |

---

## 3. Model Bisnis & Monetisasi (3-Tier Freemium)

Setiap kartu fisik yang baru diaktivasi oleh owner secara otomatis mendapatkan **Gratis Trial BUSINESS 30 Hari**. Jika masa langganan berakhir, kartu **tidak mati** — otomatis turun ke paket **BASIC (Gratis Selamanya)** dan seluruh data tetap tersimpan aman.

| Fitur | BASIC (Gratis) | TAPTIC PRO (Rp 49rb/bln • Rp 499rb/thn) | TAPTIC BUSINESS (Rp 99rb/bln • Rp 999rb/thn) |
| :--- | :---: | :---: | :---: |
| Halaman Kartu Pintar (`/c/[slug]`) + Google Review + WA/Maps | ✅ | ✅ | ✅ |
| Batas Sosial Media & Katalog Menu | 2 Sosmed / 5 Menu | **Unlimited** | **Unlimited** |
| Tema Premium, Custom Favicon & Hapus Watermark | ❌ | ✅ | ✅ |
| Link Cantik (`/c/nama`), Direct Review, Wi-Fi QR, Promo & Jam Buka | ❌ | ✅ | ✅ |
| Analitik 5 Metrik + Auto Cari Link Google Review | Dasar | ✅ | ✅ |
| Visual Website Builder + Custom Subdomain SEO (`usaha.taptic.my.id`) | ❌ | ✅ | ✅ |
| Self-Ordering QRIS Dinamis + Kode Unik + QR No. Meja + Notif Bayar Live | ❌ | ❌ | ✅ |
| Varian/Topping Menu, Voucher Diskon Otomatis & Auto-Stok | ❌ | ❌ | ✅ |
| Kasir POS Fullscreen + Open Bill + Split Bill + PIN Karyawan | ❌ | ❌ | ✅ |
| Print Bluetooth Thermal + Email Struk Subdomain (`usaha@taptic.my.id`) | ❌ | ❌ | ✅ |
| Tutup Shift Kasir (*Cash Drawer Closing* + Auto-Email Owner) & Laba Bersih (HPP) | ❌ | ❌ | ✅ |
| Layar Dapur (`/kds/[cardId]`), Layar Antrean TV (`/queue/[cardId]`) & Kartu Stamp Loyalty | ❌ | ❌ | ✅ |

---

## 4. Arsitektur Sistem & Alur Routing

### Tech Stack
- **Framework:** Next.js 15 (App Router, TypeScript, React 19)
- **Styling & UI:** Tailwind CSS v4, Lucide React Icons
- **Database & ORM:** MariaDB / MySQL (`tapticcard`) + Prisma ORM v6
- **Autentikasi:** Custom JWT (`jose`, HS256) dalam HTTP-only Cookie (`taptic_session`, *sliding session* 90 hari) + `bcryptjs`
- **QR & QRIS:** `qrcode` (generator QR), `jsqr` (dekoder QRIS statis di browser), EMVCo TLV + CRC-16/CCITT-FALSE converter (`src/lib/qris.ts`)
- **Email Transaksional:** Dual-transport — **Resend API** (pengirim `<subdomain>@taptic.my.id`) & **Nodemailer SMTP** fallback
- **Validasi:** `zod`
- **Infrastruktur Produksi:** Ubuntu 24.04 LTS + aaPanel (Node.js v24, port `3050`) + Cloudflare DNS & Cloudflare Tunnel (`taptic.my.id` & `*.taptic.my.id`)

### Diagram Arsitektur & Routing
```mermaid
flowchart LR
    User["Pengunjung / Owner / Admin"] --> CF["Cloudflare CDN + Tunnel\n(taptic.my.id & *.taptic.my.id)"]
    CF --> MW["Next.js Middleware\n(src/middleware.ts)"]

    MW -->|"Host: sub.taptic.my.id\nPath: /"| Site["Rewrite -> /site/[sub]\nWebsite Subdomain SEO"]
    MW -->|"Host: sub.taptic.my.id\nPath: /login, /dashboard, /admin, /pos, /builder"| RootRedir["Redirect -> taptic.my.id\n(Satukan Cookie Sesi)"]
    MW -->|"Host: taptic.my.id\nPath: /c/[slug]"| Card["Halaman Kartu Pintar\n(PublicCardView)"]
    MW -->|"Path: /order/[code]"| Order["Live Order Tracking\n& QRIS Dinamis"]
    MW -->|"Path: /dashboard, /pos, /builder, /admin"| Panel["Panel Manajemen\n(Sliding Session 90 Hari)"]

    Site & Card & Order & Panel --> API["Next.js Route Handlers\n(/api/*)"]
    API --> DB[("MariaDB / MySQL\n(Prisma ORM)")]
    API --> Uploads[("Storage Lokal\n/public/uploads")]
    API --> Email["Resend API / SMTP\n(Struk sub@taptic.my.id)"]
```

> [!IMPORTANT]
> **Pemisahan Routing Wajib:** Path `/c/[slug]` **selalu** menampilkan halaman Kartu Pintar yang ringkas (`PublicCardView`), sedangkan domain `<subdomain>.taptic.my.id` (di-rewrite ke `/site/[subdomain]`) menampilkan halaman Website Builder lengkap (`WebsiteRenderer`).

---

## 5. Kebutuhan Fungsional (Functional Requirements)

### FR-1: Autentikasi, Keamanan Sesi & Manajemen Profil
- **Login Fleksibel (`/login`):** Mendukung login menggunakan **Email atau Username** + password (dilengkapi tombol lihat/sembunyikan password).
- **Auto-Redirect Jika Sudah Login:** Middleware otomatis mengarahkan user yang sudah memiliki sesi aktif dari `/login` langsung ke `/dashboard` (Owner) atau `/admin` (Admin). Navbar & footer Beranda (`/`) juga otomatis menyesuaikan tombol menjadi *Dashboard* / *Panel Admin*.
- **Sliding Session 90 Hari:** Cookie `taptic_session` (`httpOnly`, `sameSite: "lax"`, `secure` adaptif via `x-forwarded-proto` & `cf-visitor`) otomatis diperpanjang setiap kali user aktif setelah 24 jam agar tidak mudah logout.
- **Reset Password Mandiri (`/forgot-password`):** Owner dapat mereset password sendiri menggunakan kombinasi **Kode Kartu (`slug`) + PIN Aktivasi**, tanpa harus menghubungi Admin.
- **Pengaturan Profil (`/profile`):** Semua role (Admin & Owner) dapat mengubah nama, username, email, nomor HP, dan mengganti password.

### FR-2: Panel Super Admin (`/admin` & `/admin/users`)
- **Batch Generate Kartu:** Membuat 1–50 kartu sekaligus dengan `slug` acak 8 karakter, `activationCode` (`XXXX-XXXX`), label batch opsional, atau custom slug satuan.
- **Manajemen Kartu (`/admin`):**
  - Pencarian real-time (slug, bisnis, owner, label) & filter berdasarkan status (`UNACTIVATED`, `ACTIVE`, `DISABLED`) dan paket (`PRO`, `BASIC`).
  - Modal QR Code siap cetak per kartu.
  - Kontrol paket 1-klik: `+30 Hari`, `+1 Tahun`, `Lifetime`, atau turunkan ke `BASIC`.
  - Aksi manajemen: Nonaktifkan/Aktifkan kartu, Reset kartu ke `UNACTIVATED` (menghapus isi & membuat PIN baru), Reset Password Owner (membuat password sementara + tombol salin pesan WA), dan Hapus Permanen kartu.
- **Manajemen User (`/admin/users`):** CRUD penuh untuk seluruh akun (edit nama, username, email, HP, role `ADMIN`/`OWNER`, set password baru, dan hapus akun).
- **Responsif Mobile:** Tabel desktop otomatis beralih menjadi tampilan kartu (*card layout*) yang rapi pada layar mobile.

### FR-3: Aktivasi Kartu Fisik (`/activate` & `/c/[slug]`)
- Kartu berstatus `UNACTIVATED` yang di-tap/scan di `/c/[slug]` otomatis menampilkan form aktivasi.
- Validasi `slug` + `activationCode` (PIN), dilanjutkan pembuatan akun owner baru (atau menautkan ke akun yang sudah login).
- Aktivasi berhasil otomatis mengubah status menjadi `ACTIVE`, mengaktifkan **Trial PRO 30 Hari**, dan mengarahkan langsung ke `/dashboard`.

### FR-4: Dashboard Owner (`/dashboard`)
Organisasi tab modular dengan navigasi horizontal responsif dan tombol simpan lengket (*sticky save bar*):
1. **Profil & SEO:** Upload logo (validasi magic-bytes JPG/PNG/WebP maks. 3MB), nama usaha, tagline, deskripsi, warna aksen, tema (`clean`/`warm`/`dark`), toggle hapus watermark, custom URL (`/c/<customSlug>`), **Custom Subdomain (`<sub >.taptic.my.id`)**, serta pengaturan Meta Title, Description & Keywords SEO.
2. **Review:** Toggle tampilkan Google Review, URL Google Review, teks tombol custom, dan toggle **Direct Redirect Mode** (PRO).
3. **Promo & QRIS:** Banner promo + kode voucher, Jam Buka Otomatis (hari & jam operasional dengan status *Buka/Tutup* live), Upload foto QRIS statis dengan **ekstraksi payload EMVCo otomatis di browser (`jsqr`)**, serta info rekening bank.
4. **Wi-Fi:** SSID, password, tipe keamanan (`WPA`/`WEP`/`nopass`) dengan generator QR Wi-Fi otomatis.
5. **Sosmed & Kontak:** Nomor WA + pesan otomatis, alamat, link Google Maps, serta daftar sosial media berbasis template username (Instagram, TikTok, Facebook, YouTube, Threads, X, Shopee, Tokopedia, GoFood, GrabFood, Website, Lainnya) lengkap dengan ikon SVG resmi.
6. **Katalog:** Manajemen produk/menu (foto, nama, kategori, harga, deskripsi, toggle *Tersedia* & *Unggulan*), pengaturan **Pemesanan Online**, **Kode Unik QRIS (`+Rp 1–99`)**, dan **Nomor Meja** beserta generator QR khusus per meja (`?meja=N`).
7. **Pesanan:** Daftar pesanan masuk dengan filter status, notifikasi jumlah pesanan menunggu, dan tombol update status cepat.
8. **Akses Cepat:** Tombol pintasan langsung ke **Website Builder**, **Kasir POS**, **QR Kartu**, dan **Lihat Kartu Publik**.

### FR-5: Halaman Kartu Pintar Publik (`/c/[slug]`)
- Merender profil bisnis, badge status Buka/Tutup, banner promo, tombol Google Review, kartu Wi-Fi + modal QR, kartu Pembayaran QRIS/Bank, kontak WA/Maps, daftar sosmed, dan katalog menu dengan keranjang belanja (*cart*).
- **Tracking Analitik Otomatis:** Mencatat kunjungan (`view`) dan klik (`review`, `whatsapp`, `social`, `maps`) secara non-blocking.
- **Metadata Dinamis:** Judul tab (`Nama Usaha — Tagline`) dan favicon dinamis mengikuti logo usaha (PRO).

### FR-6: Pemesanan Online, QRIS Dinamis & Live Order Tracking (`/order/[code]`)
- **Form Checkout Lengkap (di `/c/[slug]` & Website Subdomain):**
  - Pilihan tipe pesanan: **Makan di Tempat (Dine In)** atau **Bawa Pulang (Take Away)**.
  - Dropdown **Nomor Meja** (tampil saat *Dine In* dan fitur meja aktif, otomatis terisi jika scan QR `?meja=N`).
  - Input Nama Pemesan (wajib), No. WhatsApp (opsional), **Email untuk Struk Digital (opsional)**, Catatan, dan Metode Pembayaran (`QRIS Dinamis` / `Bayar di Kasir`).
  - Perhitungan otomatis subtotal, service charge, pajak, dan pemberitahuan transparan mengenai **Kode Unik Verifikasi QRIS (+Rp 1–99)** anti-bentrok.
- **Konversi QRIS Dinamis EMVCo (`src/lib/qris.ts`):** Mengubah payload QRIS statis menjadi dinamis (`010212`), menyisipkan nominal pasti pada tag `54`, dan menghitung ulang checksum **CRC-16/CCITT-FALSE**.
- **Halaman Tracking Live (`/order/[code]`):**
  - Auto-refresh status setiap 5 detik (*Menunggu Konfirmasi → Dikonfirmasi → Diproses → Siap Disajikan → Selesai / Dibatalkan*).
  - Menampilkan QRIS Dinamis siap scan + tombol **Simpan Gambar QRIS** (untuk scan dari galeri m-Banking/e-Wallet), badge tipe pesanan/meja, dan rincian biaya.
- **Auto-Recover Pesanan Aktif (`RecentOrderBanner`):**
  - Kode pesanan aktif otomatis tersimpan di `localStorage` HP pelanggan selama 24 jam.
  - Jika pelanggan tidak sengaja menekan tombol **Back** atau menutup browser lalu tap ulang kartu/website, banner **"Pesanan Anda (TT-XXXXX)"** dengan status live otomatis muncul di bagian atas agar pelanggan bisa langsung kembali ke halaman `/order/[code]` dalam 1 klik.

### FR-7: Kasir POS Layar Penuh (`/pos/[cardId]`) & Struk Multi-Channel
Terdiri dari 4 modul utama dalam antarmuka responsif (*desktop split-view* & *mobile drawer*):
1. **Kasir (`PosCashier`):** Grid produk dengan filter kategori & pencarian, toggle ketersediaan stok cepat, item custom, diskon (% atau Rp), pajak & service charge otomatis, **Tahan Keranjang (*Hold Cart*)**, **Open Bill** (bayar belakangan), dan 4 metode bayar (*Tunai + kalkulator kembalian*, *QRIS Dinamis*, *Transfer*, *Kartu/EDC*).
2. **Papan Pesanan (`PosOrdersBoard`):** Kanban 4 kolom (*Menunggu Pembayaran*, *Antrean Dapur*, *Sedang Diproses*, *Siap Disajikan*) + tab riwayat, filter sumber (`Semua`, `Online`, `Kasir`), mode layar penuh (*fullscreen*), dan **notifikasi suara (Web Audio chime)** saat pesanan online baru masuk.
3. **Laporan (`PosReports`):** Ringkasan omzet, jumlah transaksi, rata-rata keranjang, breakdown metode pembayaran, grafik penjualan per jam/harian, produk terlaris, dan **Ekspor CSV**.
4. **Pengaturan POS (`PosSettings`):** Persentase pajak, service charge, teks footer struk, dan lebar kertas thermal (`58mm` / `80mm`).
5. **Struk Multi-Channel:**
   - **Cetak Struk Thermal 58/80mm** (layout bersih tanpa kotak stempel `[LUNAS]/[BELUM DIBAYAR]`).
   - **Kirim Struk via WhatsApp** (format teks rapi otomatis ke nomor pelanggan).
   - **Kirim Struk via Email (`<subdomain>@taptic.my.id`):** Template HTML responsif berisi logo usaha, rincian transaksi, dan tombol lacak pesanan. Pengirim otomatis memakai subdomain usaha dengan `Reply-To` ke email owner; dikirim dari POS (manual) atau otomatis saat checkout online **hanya jika** pelanggan mengisi kolom email.

### FR-8: Visual Website Builder (`/builder/[cardId]`) & Subdomain SEO (`/site/[subdomain]`)
- **Split-Screen Editor:** Panel pengaturan di kiri (Tab *Blok* & *Tema*), Live Preview di kanan dengan switch **Desktop / Mobile**.
- **3 Starter Template Instan:** *Kafe & Restoran*, *Toko & Retail*, dan *Jasa & Agency*.
- **Kustomisasi Tampilan:** 5 preset tema warna, warna primer/aksen custom, pilihan font (*Modern Sans*, *Editorial Serif*, *Minimalist*), gaya tombol (*Rounded*, *Pill*, *Sharp*), serta tombol CTA navbar.
- **10 Tipe Blok Modular (Tambah, Hapus, Reorder, Hide/Show):**
  `hero`, `about`, `features`, `catalog` (terhubung langsung ke produk & keranjang QRIS kartu), `gallery`, `testimonials`, `blog` (dengan modal baca artikel), `faq`, `cta`, dan `contact` (terintegrasi WA, Maps, Wi-Fi QR, QRIS, Sosmed).
- **Optimasi SEO Google Otomatis:**
  - `src/app/robots.ts` & `src/app/sitemap.ts` dinamis (otomatis mendaftarkan seluruh kartu aktif dan subdomain PRO yang dipublikasikan).
  - Canonical URL, OpenGraph, Twitter Card, favicon persegi 1:1 (`48×48`, `192×192`, `512×512`).
  - **JSON-LD Structured Data Graph:** `LocalBusiness`, `OfferCatalog`/`Product`, `FAQPage`, dan `BlogPosting`.

### FR-9: UX Safety — Pop-up Konfirmasi Global (`ConfirmModal`)
Seluruh tombol **Logout** dan aksi **destruktif/fatal** di seluruh aplikasi dilindungi modal konfirmasi custom responsif (bukan eksekusi langsung dan bukan `window.confirm` bawaan browser):
- Logout di Dashboard Owner, Super Admin, Kelola User, dan Pengaturan Profil.
- Admin: Hapus kartu, hapus user, reset kartu, reset password owner, nonaktifkan kartu, turunkan paket ke BASIC.
- Owner: Hapus produk, hapus sosmed, hapus logo, hapus QRIS, batalkan pesanan.
- POS: Kosongkan keranjang, hapus pesanan tertahan, batalkan pesanan.
- Website Builder: Hapus blok website, ganti template website.

### FR-10: Ekosistem Operasional BUSINESS (v2.0)
- **Tutup Shift Kasir (*Cash Drawer Closing*) & Laba Bersih (HPP):** Input Harga Modal (HPP) opsional per menu yang tersimpan sebagai snapshot pada `OrderItem.costPrice`, KPI Laba Bersih di Laporan POS & ekspor CSV, serta sistem Buka/Tutup Shift Kasir (`PosShift`) dengan hitung selisih kas fisik dan laporan otomatis via email ke Owner.
- **Open Bill & Split Bill di POS:** Simpan tagihan meja (`Bayar Nanti`), tambah menu susulan langsung ke Open Bill (`/api/owner/cards/[id]/orders/[orderId]/items`), serta `PosSplitBillModal` (Bagi Rata N Orang atau Pilih per Item lengkap dengan QRIS Dinamis per porsi).
- **Layar Dapur KDS (`/kds/[cardId]`) & Layar Antrean TV (`/queue/[cardId]`):** Tampilan dapur gelap kontras tinggi dengan timer & chime untuk koki/barista, serta layar antrean publik TV dengan panggilan suara otomatis Bahasa Indonesia (TTS).
- **Kartu Stamp & Member Digital (`LoyaltyMember`):** Auto-stamp per transaksi berdasarkan No. HP pelanggan, cek progres stamp visual di `/c/[slug]`, serta Tab Member di Kasir POS untuk tambah stamp & tukar hadiah.
- **Notifikasi Bayar Live ke Kasir & Auto Cari Google Review:** Tombol *"Saya Sudah Bayar — Konfirmasi ke Kasir"* di `/order/[code]` langsung memicu alarm & highlight di POS; pencarian bisnis Google Maps otomatis (Serper `/maps` & Google Places) di tab Review Owner Dashboard; serta Export Excel/CSV Mailing Canva di Panel Admin.

---

## 6. Model Data & Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    User ||--o{ Card : "owns"
    Card ||--o{ SocialLink : "has"
    Card ||--o{ ProductItem : "has"
    Card ||--o{ Order : "receives"
    Order ||--o{ OrderItem : "contains"

    User {
        string id PK
        string name
        string username UK
        string email UK
        string phone
        string passwordHash
        string role "ADMIN | OWNER"
    }

    Card {
        string id PK
        string slug UK
        string customSlug UK
        string subdomain UK
        string activationCode
        string status "UNACTIVATED | ACTIVE | DISABLED"
        string plan "BASIC | PRO"
        datetime planExpiresAt
        string ownerId FK
        string businessName
        string qrisPayload
        boolean enableOrdering
        boolean enableWebsite
        longtext websiteConfig
        int viewsCount
    }

    SocialLink {
        string id PK
        string cardId FK
        string platform
        string label
        string url
        int sortOrder
    }

    ProductItem {
        string id PK
        string cardId FK
        string name
        string category
        int price
        boolean isAvailable
        boolean isFeatured
    }

    Order {
        string id PK
        string orderCode UK
        string cardId FK
        string source "ONLINE | POS"
        string orderType "DINE_IN | TAKEAWAY"
        string customerName
        string customerPhone
        string customerEmail
        string tableNumber
        string paymentMethod "QRIS | CASH | TRANSFER | CARD"
        int uniqueCode
        int totalAmount
        string status
    }

    OrderItem {
        string id PK
        string orderId FK
        string productName
        int price
        int quantity
        int subtotal
    }
```

> [!NOTE]
> **Kompatibilitas MariaDB 10.11+:** Seluruh kolom bertipe `@db.LongText` (seperti `Card.websiteConfig`) bersifat nullable tanpa `@default("")`, sedangkan kolom dengan nilai default menggunakan `@db.VarChar(...)`.

---

## 7. Ringkasan Spesifikasi API

| Kelompok | Endpoint | Metode | Deskripsi |
| :--- | :--- | :---: | :--- |
| **Auth** | `/api/auth/login`, `/logout`, `/me`, `/reset-password` | POST / GET | Login email/username, logout, cek sesi, reset password via PIN kartu. |
| **Profil** | `/api/profile`, `/api/profile/password` | PATCH | Update profil akun & ganti password. |
| **Aktivasi** | `/api/activate` | POST | Klaim kartu `UNACTIVATED` dengan PIN + aktivasi Trial PRO 30 hari. |
| **Super Admin** | `/api/admin/cards`, `/api/admin/cards/[id]` | GET / POST / PATCH / DELETE | Generate batch kartu, ubah status/plan, reset kartu, hapus kartu. |
| **Admin Users** | `/api/admin/users`, `/api/admin/users/[id]`, `.../reset-password` | GET / PATCH / DELETE / POST | Kelola semua user & reset password sementara. |
| **Owner** | `/api/owner/cards`, `/api/owner/cards/[id]`, `.../website` | GET / PATCH | Update data kartu, sosmed, katalog, SEO, dan konfigurasi Website Builder. |
| **POS & Order** | `/api/owner/cards/[id]/orders`, `.../orders/[orderId]` | GET / PATCH | Daftar & update status pesanan. |
| **POS Khusus** | `/api/owner/cards/[id]/pos/orders`, `.../send-receipt`, `.../products`, `.../settings` | POST / PATCH | Buat pesanan kasir, kirim struk email, toggle stok menu, setting pajak/struk. |
| **Publik** | `/api/cards/[slug]/orders`, `.../track`, `/api/orders/[code]` | POST / GET | Checkout online, tracking analitik, dan polling status pesanan live. |
| **Uploads** | `/api/upload`, `/api/uploads/[filename]` | POST / GET | Upload gambar (validasi magic-bytes) & penyajian file runtime via rewrite `/uploads/:filename`. |

---

## 8. Kebutuhan Non-Fungsional (Non-Functional Requirements)

1. **Keamanan:**
   - Password di-hash menggunakan `bcryptjs`; sesi memakai JWT `HS256` dalam HTTP-only cookie.
   - Validasi *magic bytes* pada upload gambar untuk mencegah upload file berbahaya berkedok gambar.
   - HTTP Security Headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) aktif di `next.config.ts`.
   - Validasi input ketat menggunakan `zod` di seluruh route API.
2. **Responsivitas & Aksesibilitas:**
   - 100% responsif di smartphone, tablet, dan desktop (`100dvh`, `overflow-x-hidden`, mobile drawer pada POS, mobile card layout pada Admin, viewport meta resmi).
3. **Performa & Skalabilitas Infrastruktur:**
   - Di-host pada server Ubuntu 24.04 (Intel Core i5-14400 10C/16T, RAM 8 GB, Storage 9,2 TB) di belakang Cloudflare CDN & Tunnel.
   - Kapasitas estimasi aman tanpa upgrade: **1.000–3.000+ toko terdaftar**, **80–150 kasir POS aktif bersamaan**, dan **300–800 pengunjung serentak**.
4. **SEO & Discoverability:**
   - Title & meta description optimal (`TapTic — Satu Tap, Bisnis Lebih Pintar`), ikon persegi 1:1 kelipatan 48px (`48`, `192`, `512`), `robots.txt`, `sitemap.xml` dinamis, serta JSON-LD untuk platform utama maupun seluruh website subdomain owner.

---

## 9. Metrik Keberhasilan (KPI) & Roadmap Pengembangan

### KPI Utama
- **Activation Rate:** Persentase kartu fisik terjual yang berhasil diaktivasi oleh owner dalam 7 hari.
- **Trial-to-PRO Conversion Rate:** Persentase owner yang melanjutkan langganan PRO setelah masa Trial 30 hari berakhir.
- **Order Completion Rate:** Persentase pesanan online QRIS yang berhasil dibayar dan diselesaikan di Kasir POS.
- **SEO Indexation:** Jumlah website subdomain owner yang terindeks di Google Search.

### Roadmap Pengembangan (v2.0 — Opsional)
- **Payment Gateway Langsung (Midtrans / Xendit / Duitku):** Pembayaran langganan PRO otomatis tanpa konfirmasi manual via WA + mutasi QRIS otomatis *verified* tanpa kode unik.
- **Multi-Staff / Akun Kasir Terpisah:** Owner bisa membuat akun khusus pegawai kasir dengan akses terbatas hanya ke `/pos/[cardId]`.
- **Manajemen Stok Bahan / Inventori & Diskon Voucher Otomatis di Checkout:** Potong stok otomatis per penjualan dan input kode promo langsung di keranjang pelanggan.
- **Custom Domain Penuh (CNAME):** Mendukung domain milik usaha sendiri (contoh: `kopisenja.com`) selain `<usaha>.taptic.my.id`.
