export type WebsiteFont = "sans" | "serif" | "rounded";
export type WebsiteButtonStyle = "pill" | "rounded" | "sharp";
export type WebsitePreset =
  | "clean"
  | "warm"
  | "dark"
  | "vibrant"
  | "editorial"
  | "emerald"
  | "midnight"
  | "terracotta";

export type WebsiteTemplateId =
  | "cafe"
  | "warkop"
  | "resto"
  | "barbershop"
  | "salon"
  | "shop"
  | "agency"
  | "rental"
  | "bengkel"
  | "homestay"
  | "laundry"
  | "bakery";

export type WebsiteBlockType =
  | "hero"
  | "stats"
  | "about"
  | "features"
  | "pricing"
  | "catalog"
  | "gallery"
  | "video"
  | "testimonials"
  | "blog"
  | "faq"
  | "form"
  | "cta"
  | "contact";

export interface WebsiteBlockBase {
  id: string;
  type: WebsiteBlockType;
  visible: boolean;
  surface?: "default" | "tinted";
  padding?: "compact" | "normal" | "spacious";
}

export interface StatItem {
  value: string;
  label: string;
  note?: string;
}

export interface StatsBlock extends WebsiteBlockBase {
  type: "stats";
  title: string;
  items: StatItem[];
}

export interface PricingTier {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  highlight?: boolean;
  ctaText: string;
  ctaUrl: string;
}

export interface PricingBlock extends WebsiteBlockBase {
  type: "pricing";
  title: string;
  subtitle: string;
  tiers: PricingTier[];
}

export interface HeroBlock extends WebsiteBlockBase {
  type: "hero";
  layout: "center" | "split" | "overlay";
  badge: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  primaryBtnText: string;
  primaryBtnUrl: string;
  secondaryBtnText: string;
  secondaryBtnUrl: string;
}

export interface AboutBlock extends WebsiteBlockBase {
  type: "about";
  title: string;
  body: string;
  imageUrl: string;
  imageSide: "left" | "right";
}

export interface FeatureItem {
  icon: string;
  title: string;
  desc: string;
}

export interface FeaturesBlock extends WebsiteBlockBase {
  type: "features";
  title: string;
  subtitle: string;
  items: FeatureItem[];
}

export interface CatalogBlock extends WebsiteBlockBase {
  type: "catalog";
  title: string;
  subtitle: string;
}

export interface GalleryItem {
  imageUrl: string;
  caption: string;
}

export interface GalleryBlock extends WebsiteBlockBase {
  type: "gallery";
  title: string;
  subtitle: string;
  items: GalleryItem[];
}

export interface TestimonialItem {
  name: string;
  role: string;
  rating: number;
  text: string;
}

export interface TestimonialsBlock extends WebsiteBlockBase {
  type: "testimonials";
  title: string;
  subtitle: string;
  showGoogleReviewBtn: boolean;
  items: TestimonialItem[];
}

export interface BlogPostItem {
  id: string;
  title: string;
  date: string;
  imageUrl: string;
  excerpt: string;
  content: string;
}

export interface BlogBlock extends WebsiteBlockBase {
  type: "blog";
  title: string;
  subtitle: string;
  posts: BlogPostItem[];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqBlock extends WebsiteBlockBase {
  type: "faq";
  title: string;
  items: FaqItem[];
}

export interface CtaBlock extends WebsiteBlockBase {
  type: "cta";
  title: string;
  subtitle: string;
  buttonText: string;
  buttonUrl: string;
}

export interface VideoBlock extends WebsiteBlockBase {
  type: "video";
  title: string;
  subtitle: string;
  youtubeUrl: string;
  caption: string;
}

export interface FormFieldItem {
  id: string;
  label: string;
  type: "text" | "tel" | "date" | "textarea" | "select";
  placeholder: string;
  options?: string; // comma-separated for select
  required: boolean;
}

export interface FormBlock extends WebsiteBlockBase {
  type: "form";
  title: string;
  subtitle: string;
  submitText: string;
  submitMode?: "inbox_email" | "inbox_wa" | "whatsapp";
  fields: FormFieldItem[];
}

export interface ContactBlock extends WebsiteBlockBase {
  type: "contact";
  title: string;
  subtitle: string;
  showWifi: boolean;
  showSocials: boolean;
  showPayment: boolean;
  showMapEmbed?: boolean;
}

export type WebsiteBlock =
  | HeroBlock
  | StatsBlock
  | AboutBlock
  | FeaturesBlock
  | PricingBlock
  | CatalogBlock
  | GalleryBlock
  | VideoBlock
  | TestimonialsBlock
  | BlogBlock
  | FaqBlock
  | FormBlock
  | CtaBlock
  | ContactBlock;

export interface NavLinkItem {
  label: string;
  url: string;
}

export interface NavbarConfig {
  visible: boolean;
  sticky: boolean;
  style: "auto" | "light" | "dark";
  brandText: string;
  showLogo: boolean;
  showHours: boolean;
  linksMode: "auto" | "custom";
  customLinks: NavLinkItem[];
}

export interface FooterConfig {
  visible: boolean;
  style: "auto" | "light" | "dark";
  tagline: string;
  copyrightText: string;
  links: NavLinkItem[];
}

export const DEFAULT_NAVBAR: NavbarConfig = {
  visible: true,
  sticky: true,
  style: "auto",
  brandText: "",
  showLogo: true,
  showHours: true,
  linksMode: "auto",
  customLinks: [
    { label: "Tentang", url: "#about" },
    { label: "Katalog", url: "#catalog" },
    { label: "Kontak", url: "#contact" },
  ],
};

export const DEFAULT_FOOTER: FooterConfig = {
  visible: true,
  style: "auto",
  tagline: "",
  copyrightText: "",
  links: [
    { label: "Katalog", url: "#catalog" },
    { label: "Kontak", url: "#contact" },
  ],
};

export interface WebsiteConfig {
  preset: WebsitePreset;
  primaryColor: string;
  bgColor: string;
  font: WebsiteFont;
  buttonStyle: WebsiteButtonStyle;
  navCtaText: string;
  navCtaUrl: string;
  showFloatingWa?: boolean;
  showPromoStrip?: boolean;
  ogImageUrl?: string;
  faviconUrl?: string;
  gaMeasurementId?: string;
  metaPixelId?: string;
  tiktokPixelId?: string;
  navbar?: NavbarConfig;
  footer?: FooterConfig;
  blocks: WebsiteBlock[];
}

export const BLOCK_META: Record<
  WebsiteBlockType,
  { label: string; desc: string; emoji: string }
> = {
  hero: { label: "Hero Banner", desc: "Header utama dengan judul, gambar & 2 tombol aksi", emoji: "home" },
  stats: { label: "Statistik Kepercayaan", desc: "Angka pencapaian usaha (rating, pelanggan, pengalaman)", emoji: "bar-chart" },
  about: { label: "Tentang Kami", desc: "Cerita, visi & profil usaha dengan foto samping", emoji: "store" },
  features: { label: "Keunggulan / Layanan", desc: "Grid poin keunggulan, fasilitas, atau paket jasa", emoji: "star" },
  pricing: { label: "Daftar Harga / Paket", desc: "Tabel paket tarif lengkap dengan fitur & tombol booking", emoji: "credit-card" },
  catalog: { label: "Katalog & Pesan", desc: "Daftar menu/produk/tarif + keranjang QRIS / WA", emoji: "shopping-bag" },
  gallery: { label: "Galeri & Portofolio", desc: "Koleksi foto suasana, hasil karya, atau armada", emoji: "image" },
  video: { label: "Embed Video YouTube", desc: "Tampilkan video profil usaha, tur lokasi, atau demo produk", emoji: "play" },
  testimonials: { label: "Testimoni & Review", desc: "Ulasan bintang 5 pelanggan + tombol Google Review", emoji: "message" },
  blog: { label: "Artikel & Promo", desc: "Pengumuman, berita, atau tips terbaru usaha Anda", emoji: "file-text" },
  faq: { label: "Tanya Jawab (FAQ)", desc: "Pertanyaan umum, syarat layanan, atau cara order", emoji: "help" },
  form: { label: "Formulir Booking / Kontak", desc: "Form reservasi atau permintaan penawaran langsung ke WA", emoji: "send" },
  cta: { label: "Banner Ajakan (CTA)", desc: "Kotak warna kontras mencolok untuk konversi cepat", emoji: "rocket" },
  contact: { label: "Kontak, Peta, Wi-Fi & Sosmed", desc: "WA, Google Maps interaktif, Multi Wi-Fi, Stamp & QRIS", emoji: "map-pin" },
};

export const THEME_PRESETS: Record<
  WebsitePreset,
  {
    name: string;
    primaryColor: string;
    bgColor: string;
    isDark: boolean;
    surface: string;
    muted: string;
    border: string;
  }
> = {
  clean: {
    name: "Modern Clean",
    primaryColor: "#2563eb",
    bgColor: "#ffffff",
    isDark: false,
    surface: "#f8fafc",
    muted: "#64748b",
    border: "#e2e8f0",
  },
  warm: {
    name: "Coffee & Warm",
    primaryColor: "#b45309",
    bgColor: "#fffbeb",
    isDark: false,
    surface: "#ffffff",
    muted: "#78716c",
    border: "#fde68a",
  },
  dark: {
    name: "Luxury Dark",
    primaryColor: "#d97706",
    bgColor: "#0b1120",
    isDark: true,
    surface: "#111827",
    muted: "#94a3b8",
    border: "#1f2937",
  },
  emerald: {
    name: "Fresh Emerald",
    primaryColor: "#059669",
    bgColor: "#f0fdf4",
    isDark: false,
    surface: "#ffffff",
    muted: "#4b5563",
    border: "#bbf7d0",
  },
  terracotta: {
    name: "Culinaire Red",
    primaryColor: "#dc2626",
    bgColor: "#fff7ed",
    isDark: false,
    surface: "#ffffff",
    muted: "#57534e",
    border: "#fed7aa",
  },
  vibrant: {
    name: "Rose & Beauty",
    primaryColor: "#e11d48",
    bgColor: "#fff1f2",
    isDark: false,
    surface: "#ffffff",
    muted: "#64748b",
    border: "#fecdd3",
  },
  midnight: {
    name: "Midnight Pro",
    primaryColor: "#4f46e5",
    bgColor: "#090d16",
    isDark: true,
    surface: "#111827",
    muted: "#94a3b8",
    border: "#1e293b",
  },
  editorial: {
    name: "Minimalist Editorial",
    primaryColor: "#0f172a",
    bgColor: "#fafaf9",
    isDark: false,
    surface: "#ffffff",
    muted: "#57534e",
    border: "#e7e5e4",
  },
};

export interface WebsiteTemplateMeta {
  id: WebsiteTemplateId;
  name: string;
  category: "Kuliner" | "Gaya Hidup" | "Jasa & Rental" | "Retail & UMKM";
  emoji: string;
  tagline: string;
  accentSwatch: string;
  bgSwatch: string;
  highlights: string[];
}

export const WEBSITE_TEMPLATES: WebsiteTemplateMeta[] = [
  {
    id: "cafe",
    name: "Kafe & Coffee Shop",
    category: "Kuliner",
    emoji: "coffee",
    tagline: "Hangat & estetik untuk specialty coffee, roastery, dan ruang nongkrong.",
    accentSwatch: "#b45309",
    bgSwatch: "#fffbeb",
    highlights: ["Menu + Varian", "Multi Wi-Fi", "Cerita Kopi"],
  },
  {
    id: "warkop",
    name: "Warkop & Angkringan",
    category: "Kuliner",
    emoji: "utensils",
    tagline: "Santai, akrab & merakyat untuk warkop modern, warmindo, dan angkringan.",
    accentSwatch: "#059669",
    bgSwatch: "#0b1120",
    highlights: ["Menu Hemat", "Wi-Fi Kencang", "Buka Malam"],
  },
  {
    id: "resto",
    name: "Restoran & Kuliner",
    category: "Kuliner",
    emoji: "utensils",
    tagline: "Menggugah selera untuk rumah makan keluarga, seafood, dan katering.",
    accentSwatch: "#dc2626",
    bgSwatch: "#fff7ed",
    highlights: ["Menu Favorit", "Reservasi WA", "Review Bintang 5"],
  },
  {
    id: "bakery",
    name: "Bakery, Kue & Hampers",
    category: "Kuliner",
    emoji: "cake",
    tagline: "Manis & elegan untuk toko roti, custom cake, dessert box, dan pre-order hampers.",
    accentSwatch: "#db2777",
    bgSwatch: "#fff1f2",
    highlights: ["Katalog Kue", "Galeri Custom", "FAQ Pre-Order"],
  },
  {
    id: "barbershop",
    name: "Barbershop & Grooming",
    category: "Gaya Hidup",
    emoji: "scissors",
    tagline: "Maskulin luxury dark & gold untuk barbershop, gentleman cut, dan pomade shop.",
    accentSwatch: "#d97706",
    bgSwatch: "#0b1120",
    highlights: ["Daftar Tarif Cut", "Booking Kursi", "Galeri Haircut"],
  },
  {
    id: "salon",
    name: "Salon, Spa & Kecantikan",
    category: "Gaya Hidup",
    emoji: "heart",
    tagline: "Anggun & menenangkan untuk beauty clinic, nail art, eyelash, dan refleksi.",
    accentSwatch: "#e11d48",
    bgSwatch: "#fff1f2",
    highlights: ["Menu Treatment", "Booking Jadwal", "Testimoni Cantik"],
  },
  {
    id: "shop",
    name: "UMKM & Toko Retail",
    category: "Retail & UMKM",
    emoji: "shopping-bag",
    tagline: "Bersih & terpercaya untuk toko oleh-oleh, fashion, aksesoris, dan produk UMKM.",
    accentSwatch: "#2563eb",
    bgSwatch: "#ffffff",
    highlights: ["Katalog Produk", "Keunggulan Toko", "Order Cepat"],
  },
  {
    id: "rental",
    name: "Jasa Sewa & Rental",
    category: "Jasa & Rental",
    emoji: "car",
    tagline: "Khusus rental mobil/motor, sewa kamera, alat camping, sound system, & kostum.",
    accentSwatch: "#0284c7",
    bgSwatch: "#f8fafc",
    highlights: ["Daftar Unit & Tarif", "Syarat Sewa (FAQ)", "Booking WA"],
  },
  {
    id: "agency",
    name: "Jasa Profesional & Agency",
    category: "Jasa & Rental",
    emoji: "briefcase",
    tagline: "Modern & kredibel untuk agency digital, konsultan, arsitek, IT, dan fotografer.",
    accentSwatch: "#4f46e5",
    bgSwatch: "#090d16",
    highlights: ["Paket Layanan", "Portofolio", "Konsultasi Gratis"],
  },
  {
    id: "bengkel",
    name: "Bengkel & Cuci Kendaraan",
    category: "Jasa & Rental",
    emoji: "wrench",
    tagline: "Tegas & informatif untuk bengkel motor/mobil, detailing, variasi, & car wash.",
    accentSwatch: "#ea580c",
    bgSwatch: "#0b1120",
    highlights: ["Paket Servis", "Garansi Pengerjaan", "Booking Antrean"],
  },
  {
    id: "laundry",
    name: "Laundry & Cuci Sepatu",
    category: "Jasa & Rental",
    emoji: "shirt",
    tagline: "Segar & rapi untuk laundry kiloan/satuan, dry clean, dan shoes care.",
    accentSwatch: "#0891b2",
    bgSwatch: "#ffffff",
    highlights: ["Daftar Tarif/Kg", "Antar-Jemput WA", "Layanan Express"],
  },
  {
    id: "homestay",
    name: "Kos, Villa & Penginapan",
    category: "Gaya Hidup",
    emoji: "bed",
    tagline: "Nyaman & asri untuk kos eksklusif, guest house, homestay, dan sewa villa.",
    accentSwatch: "#059669",
    bgSwatch: "#f0fdf4",
    highlights: ["Tipe Kamar", "Fasilitas & Wi-Fi", "Cek Ketersediaan"],
  },
];

/** Compute whether a hex color is perceptually dark so text contrast never breaks. */
export function isHexColorDark(hex: string | undefined | null, fallback = false): boolean {
  if (!hex) return fallback;
  const clean = hex.trim().replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  // Relative luminance (ITU-R BT.709)
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum < 0.45;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createNewBlock(type: WebsiteBlockType): WebsiteBlock {
  const id = makeId(type);
  switch (type) {
    case "hero":
      return {
        id,
        type: "hero",
        visible: true,
        layout: "center",
        badge: "Selamat Datang",
        title: "Kualitas Terbaik untuk Setiap Momen Anda",
        subtitle: "Pesan atau hubungi kami langsung dari HP Anda dengan mudah, cepat, dan praktis.",
        imageUrl: "",
        primaryBtnText: "Lihat Katalog",
        primaryBtnUrl: "#catalog",
        secondaryBtnText: "Hubungi Kami",
        secondaryBtnUrl: "#contact",
      };
    case "about":
      return {
        id,
        type: "about",
        visible: true,
        title: "Tentang Kami",
        body: "Kami berkomitmen menghadirkan produk dan pelayanan terbaik dengan standar kualitas tinggi serta pengalaman yang nyaman untuk seluruh pelanggan.",
        imageUrl: "",
        imageSide: "right",
      };
    case "features":
      return {
        id,
        type: "features",
        visible: true,
        title: "Kenapa Memilih Kami?",
        subtitle: "Keunggulan yang selalu kami jaga setiap hari.",
        items: [
          { icon: "zap", title: "Respon & Layanan Cepat", desc: "Pesanan diproses langsung dengan ramah tanpa antre panjang." },
          { icon: "award", title: "Kualitas Terjamin", desc: "Menggunakan standar terbaik demi kepuasan pelanggan." },
          { icon: "credit-card", title: "Pembayaran Mudah", desc: "Mendukung QRIS, transfer bank, maupun pembayaran tunai." },
        ],
      };
    case "catalog":
      return {
        id,
        type: "catalog",
        visible: true,
        title: "Menu & Produk Unggulan",
        subtitle: "Pilih item favorit Anda dan pesan langsung dari halaman ini.",
      };
    case "gallery":
      return {
        id,
        type: "gallery",
        visible: true,
        title: "Galeri & Portofolio",
        subtitle: "Dokumentasi suasana, produk, dan hasil layanan kami.",
        items: [],
      };
    case "testimonials":
      return {
        id,
        type: "testimonials",
        visible: true,
        title: "Kata Pelanggan Kami",
        subtitle: "Ulasan nyata dari pelanggan yang telah merasakan layanan kami.",
        showGoogleReviewBtn: true,
        items: [
          {
            name: "Andi Pratama",
            role: "Pelanggan Setia",
            rating: 5,
            text: "Pelayanannya ramah, prosesnya cepat, dan kualitasnya selalu konsisten memuaskan!",
          },
          {
            name: "Siti Rahma",
            role: "Pelanggan Baru",
            rating: 5,
            text: "Praktis banget bisa lihat daftar lengkap dan pesan langsung dari HP!",
          },
        ],
      };
    case "blog":
      return {
        id,
        type: "blog",
        visible: true,
        title: "Berita & Promo Terbaru",
        subtitle: "Update terbaru, tips menarik, dan penawaran spesial dari kami.",
        posts: [
          {
            id: makeId("post"),
            title: "Promo Spesial Bulan Ini!",
            date: new Date().toLocaleDateString("id-ID", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            }),
            imageUrl: "",
            excerpt: "Nikmati penawaran menarik khusus pelanggan yang memesan atau berkunjung minggu ini.",
            content:
              "Terima kasih atas kepercayaan Anda! Kunjungi lokasi kami atau hubungi WhatsApp resmi kami dan tunjukkan halaman website ini untuk mendapatkan penawaran spesial.",
          },
        ],
      };
    case "stats":
      return {
        id,
        type: "stats",
        visible: true,
        surface: "tinted",
        title: "",
        items: [
          { value: "4.9/5", label: "Rating Google Maps", note: "Berdasarkan ulasan asli" },
          { value: "2.500+", label: "Pelanggan Puas", note: "Dilayani sepenuh hati" },
          { value: "5+ Thn", label: "Pengalaman", note: "Konsisten menjaga kualitas" },
          { value: "100%", label: "Garansi Layanan", note: "Respon cepat & transparan" },
        ],
      };
    case "pricing":
      return {
        id,
        type: "pricing",
        visible: true,
        surface: "tinted",
        title: "Daftar Paket & Tarif",
        subtitle: "Harga transparan tanpa biaya tersembunyi — pilih paket sesuai kebutuhan Anda.",
        tiers: [
          {
            name: "Paket Reguler",
            price: "Rp 45.000",
            period: "/ layanan",
            description: "Cocok untuk kebutuhan harian yang praktis dan cepat.",
            features: ["Pengerjaan standar profesional", "Konsultasi gratis", "Pembayaran QRIS / Transfer"],
            highlight: false,
            ctaText: "Pilih Paket",
            ctaUrl: "#contact",
          },
          {
            name: "Paket Populer",
            price: "Rp 85.000",
            period: "/ layanan",
            description: "Pilihan favorit pelanggan dengan hasil paling maksimal.",
            features: [
              "Semua fasilitas Paket Reguler",
              "Prioritas antrean pengerjaan",
              "Bonus perawatan / garansi penuh",
            ],
            highlight: true,
            ctaText: "Booking Sekarang",
            ctaUrl: "#contact",
          },
          {
            name: "Paket Lengkap",
            price: "Rp 150.000",
            period: "/ layanan",
            description: "Solusi menyeluruh untuk hasil terbaik tanpa kompromi.",
            features: [
              "Semua fasilitas Paket Populer",
              "Treatment / add-on eksklusif",
              "Free follow-up & support",
            ],
            highlight: false,
            ctaText: "Hubungi Kami",
            ctaUrl: "#contact",
          },
        ],
      };
    case "video":
      return {
        id,
        type: "video",
        visible: true,
        title: "Lihat Lebih Dekat",
        subtitle: "Tonton video singkat profil usaha dan layanan kami.",
        youtubeUrl: "",
        caption: "",
      };
    case "form":
      return {
        id,
        type: "form",
        visible: true,
        surface: "tinted",
        title: "Formulir Reservasi & Permintaan Penawaran",
        subtitle: "Isi data singkat di bawah ini, tim kami akan segera menghubungi Anda.",
        submitText: "Kirim Pesan",
        submitMode: "inbox_email",
        fields: [
          { id: makeId("fld"), label: "Nama Lengkap", type: "text", placeholder: "Masukkan nama Anda", required: true },
          { id: makeId("fld"), label: "Nomor WhatsApp", type: "tel", placeholder: "0812xxxxxxxx", required: true },
          { id: makeId("fld"), label: "Tanggal / Jadwal", type: "date", placeholder: "", required: false },
          { id: makeId("fld"), label: "Kebutuhan / Catatan", type: "textarea", placeholder: "Jelaskan pesanan, jumlah orang, atau kebutuhan Anda...", required: true },
        ],
      };
    case "faq":
      return {
        id,
        type: "faq",
        visible: true,
        title: "Pertanyaan yang Sering Diajukan",
        items: [
          {
            question: "Bagaimana cara memesan atau reservasi?",
            answer: "Anda bisa memilih langsung dari bagian Katalog di website ini atau klik tombol Chat WhatsApp kami.",
          },
          {
            question: "Metode pembayaran apa saja yang tersedia?",
            answer: "Kami menerima pembayaran QRIS (semua e-wallet & m-banking), transfer bank, dan tunai.",
          },
        ],
      };
    case "cta":
      return {
        id,
        type: "cta",
        visible: true,
        title: "Siap Memesan atau Berkunjung Hari Ini?",
        subtitle: "Hubungi tim kami sekarang untuk respon cepat atau kunjungi lokasi kami langsung.",
        buttonText: "Chat WhatsApp Sekarang",
        buttonUrl: "#contact",
      };
    case "contact":
      return {
        id,
        type: "contact",
        visible: true,
        title: "Lokasi, Wi-Fi & Kontak Resmi",
        subtitle: "Temukan alamat kami dengan mudah atau terhubung di sosial media.",
        showWifi: true,
        showSocials: true,
        showPayment: true,
      };
  }
}

export function buildTemplateConfig(
  template: WebsiteTemplateId,
  businessName: string,
  tagline: string
): WebsiteConfig {
  const name = businessName || "Usaha Anda";

  switch (template) {
    case "cafe":
      return {
        preset: "warm",
        primaryColor: "#b45309",
        bgColor: "#fffbeb",
        font: "serif",
        buttonStyle: "pill",
        navCtaText: "Pesan Menu",
        navCtaUrl: "#catalog",
        blocks: [
          {
            ...createNewBlock("hero"),
            layout: "split",
            badge: "Specialty Coffee & Pastry",
            title: name,
            subtitle:
              tagline ||
              "Seduhan biji kopi Nusantara pilihan, pastry hangat setiap pagi, dan suasana nyaman dengan Wi-Fi cepat untuk kerja maupun santai.",
            primaryBtnText: "Lihat Menu & Pesan",
            primaryBtnUrl: "#catalog",
            secondaryBtnText: "Lokasi & Wi-Fi",
            secondaryBtnUrl: "#contact",
          } as HeroBlock,
          {
            ...createNewBlock("features"),
            title: "Pengalaman Ngopi Terbaik",
            subtitle: "Dirancang untuk kenyamanan Anda dari tegukan pertama.",
            items: [
              { icon: "coffee", title: "100% Arabika Pilihan", desc: "Disangrai segar dengan profil rasa seimbang dan konsisten." },
              { icon: "wifi", title: "High-Speed Wi-Fi & Colokan", desc: "Nyaman untuk WFC, tugas kuliah, maupun meeting santai." },
              { icon: "credit-card", title: "Self-Order dari Meja", desc: "Pesan & bayar pakai QRIS langsung dari meja tanpa perlu antre." },
            ],
          } as FeaturesBlock,
          {
            ...createNewBlock("catalog"),
            title: "Menu Signature & Favorit",
            subtitle: "Pilih racikan kopi, non-kopi, atau camilan pendamping favorit Anda.",
          } as CatalogBlock,
          {
            ...createNewBlock("about"),
            title: `Cerita di Balik ${name}`,
            body: "Berawal dari kecintaan pada kopi lokal Indonesia, kami menghadirkan ruang ketiga yang hangat bagi siapa saja untuk menikmati secangkir kopi berkualitas, bertukar cerita, dan berkarya dengan nyaman.",
          } as AboutBlock,
          {
            ...createNewBlock("testimonials"),
            title: "Kata Teman Ngopi Kami",
            subtitle: "Terima kasih atas ribuan ulasan hangat untuk barista dan tim kami.",
            items: [
              { name: "Rizky Aditya", role: "Remote Worker", rating: 5, text: "Es Kopi Susu Gula Aren-nya creamy pas, Wi-Fi ngebut buat Zoom seharian, colokan ada di tiap meja!" },
              { name: "Nadia Putri", role: "Coffee Enthusiast", rating: 5, text: "Manual brew V60-nya clean banget, baristanya ramah dan asik diajak diskusi beans." },
              { name: "Dimas Wibowo", role: "Pelanggan Setia", rating: 5, text: "Paling praktis karena tinggal scan di meja, pesan lewat web, bayar QRIS langsung diantar." },
            ],
          } as TestimonialsBlock,
          createNewBlock("blog"),
          createNewBlock("contact"),
        ],
      };

    case "warkop":
      return {
        preset: "dark",
        primaryColor: "#10b981",
        bgColor: "#0b1120",
        font: "rounded",
        buttonStyle: "rounded",
        navCtaText: "Lihat Menu",
        navCtaUrl: "#catalog",
        blocks: [
          {
            ...createNewBlock("hero"),
            layout: "center",
            badge: "Tongkrongan Asik • Harga Merakyat",
            title: name,
            subtitle:
              tagline ||
              "Kopi hitam mantap, es teh jumbo, Indomie telor kornet, dan gorengan hangat — tempat nongkrong paling santai bareng teman!",
            primaryBtnText: "Pesan Menu Sekarang",
            primaryBtnUrl: "#catalog",
            secondaryBtnText: "Cek Wi-Fi & Lokasi",
            secondaryBtnUrl: "#contact",
          } as HeroBlock,
          {
            ...createNewBlock("features"),
            title: "Kenapa Wajib Nongkrong di Sini?",
            subtitle: "Murah, kenyang, betah berjam-jam!",
            items: [
              { icon: "utensils", title: "Menu Lengkap & Ramah Kantong", desc: "Mulai dari kopi saset/tubruk, susu jahe, Indomie spesial, sampai nasi kucing & sate-satean." },
              { icon: "zap", title: "Free Wi-Fi Anti Lemot", desc: "Mabar Mobile Legends, streaming bola, atau nugas malam lancar jaya." },
              { icon: "clock", title: "Buka Sampai Larut", desc: "Siap menemani obrolan malam, nobar, dan kumpul komunitas." },
            ],
          } as FeaturesBlock,
          {
            ...createNewBlock("catalog"),
            title: "Daftar Menu Warkop",
            subtitle: "Harga jujur di kantong mahasiswa & pekerja — langsung pilih pesananmu!",
          } as CatalogBlock,
          {
            ...createNewBlock("testimonials"),
            title: "Testimoni Anak Tongkrongan",
            subtitle: "Jangan lupa kasih bintang 5 di Google Maps ya lur!",
            items: [
              { name: "Fajar Nugroho", role: "Mahasiswa", rating: 5, text: "Markas paling nyaman buat nugas & mabar. Indomie nyemeknya juara, harga aman di dompet!" },
              { name: "Bagus Saputra", role: "Komunitas Motor", rating: 5, text: "Parkiran luas, kopi susunya mantap, Wi-Fi kencang gak pakai putus-putus." },
            ],
          } as TestimonialsBlock,
          {
            ...createNewBlock("cta"),
            title: "Mau Booking Meja Rombongan / Nobar?",
            subtitle: "Kabari kami lewat WhatsApp supaya kami siapkan tempat terbaik buat geng kamu!",
            buttonText: "Chat WhatsApp Warkop",
            buttonUrl: "#contact",
          } as CtaBlock,
          createNewBlock("contact"),
        ],
      };

    case "resto":
      return {
        preset: "terracotta",
        primaryColor: "#dc2626",
        bgColor: "#fff7ed",
        font: "serif",
        buttonStyle: "rounded",
        navCtaText: "Menu & Reservasi",
        navCtaUrl: "#catalog",
        blocks: [
          {
            ...createNewBlock("hero"),
            layout: "split",
            badge: "Cita Rasa Otentik & Higienis",
            title: name,
            subtitle:
              tagline ||
              "Sajian masakan hangat dari bahan segar pilihan dan bumbu warisan. Cocok untuk makan bersama keluarga, kolega, maupun pesanan katering acara.",
            primaryBtnText: "Lihat Menu Masakan",
            primaryBtnUrl: "#catalog",
            secondaryBtnText: "Reservasi Meja / Katering",
            secondaryBtnUrl: "#contact",
          } as HeroBlock,
          {
            ...createNewBlock("catalog"),
            title: "Menu Andalan Kami",
            subtitle: "Dimasak segar saat dipesan untuk menjaga kualitas rasa terbaik.",
          } as CatalogBlock,
          {
            ...createNewBlock("features"),
            title: "Standar Kualitas Dapur Kami",
            subtitle: "Kelezatan dan kebersihan adalah prioritas nomor satu.",
            items: [
              { icon: "utensils", title: "Bahan Segar Setiap Hari", desc: "Raup bahan baku segar harian langsung dari pemasok terpilih." },
              { icon: "users", title: "Ruang Nyaman Keluarga", desc: "Area makan bersih, luas, ramah anak, dan tersedia musala/parkir." },
              { icon: "package", title: "Terima Nasi Box & Katering", desc: "Siap melayani pesanan rapat kantor, syukuran, dan acara besar." },
            ],
          } as FeaturesBlock,
          createNewBlock("about"),
          createNewBlock("testimonials"),
          {
            ...createNewBlock("faq"),
            title: "Info Reservasi & Katering",
            items: [
              { question: "Apakah bisa reservasi meja untuk rombongan?", answer: "Bisa! Silakan hubungi WhatsApp kami minimal H-1 agar meja disiapkan khusus untuk rombongan Anda." },
              { question: "Apakah menerima pesanan Nasi Box / Tumpeng?", answer: "Kami melayani pesanan Nasi Box mulai dari 20 porsi dengan pilihan lauk fleksibel sesuai budget." },
            ],
          } as FaqBlock,
          createNewBlock("contact"),
        ],
      };

    case "bakery":
      return {
        preset: "vibrant",
        primaryColor: "#db2777",
        bgColor: "#fff1f2",
        font: "serif",
        buttonStyle: "pill",
        navCtaText: "Pesan Kue",
        navCtaUrl: "#catalog",
        blocks: [
          {
            ...createNewBlock("hero"),
            layout: "split",
            badge: "Freshly Baked with Love",
            title: name,
            subtitle:
              tagline ||
              "Roti lembut tanpa pengawet, custom birthday cake, brownies premium, dan hampers cantik untuk momen spesial orang tersayang.",
            primaryBtnText: "Katalog Kue & Roti",
            primaryBtnUrl: "#catalog",
            secondaryBtnText: "Konsultasi Custom Cake",
            secondaryBtnUrl: "#contact",
          } as HeroBlock,
          {
            ...createNewBlock("catalog"),
            title: "Koleksi Kue, Roti & Hampers",
            subtitle: "Tersedia ready stock harian dan pre-order desain custom.",
          } as CatalogBlock,
          {
            ...createNewBlock("features"),
            title: "Keistimewaan Produk Kami",
            subtitle: "Dibuat dari butter & cokelat premium pilihan.",
            items: [
              { icon: "award", title: "Bahan Premium Halal", desc: "Tanpa bahan pengawet buatan, aman dan lezat untuk seluruh keluarga." },
              { icon: "palette", title: "Bisa Request Desain", desc: "Bebas pilih tema, warna, dan ucapan untuk kue ulang tahun & anniversary." },
              { icon: "gift", title: "Packaging Eksklusif", desc: "Kemasan rapi + kartu ucapan gratis, siap dikirim sebagai hadiah." },
            ],
          } as FeaturesBlock,
          createNewBlock("gallery"),
          createNewBlock("testimonials"),
          {
            ...createNewBlock("faq"),
            title: "Tanya Jawab Pre-Order Kue",
            items: [
              { question: "Berapa hari minimal pemesanan Custom Cake?", answer: "Untuk custom cake disarankan H-3, namun kami juga menyediakan kue ready stock setiap hari untuk kebutuhan mendadak." },
              { question: "Apakah aman dikirim pakai kurir instan?", answer: "Kami menggunakan box kokoh + pengaman alas kue dan menyarankan pengiriman kurir mobil untuk kue bertingkat." },
            ],
          } as FaqBlock,
          createNewBlock("contact"),
        ],
      };

    case "barbershop":
      return {
        preset: "dark",
        primaryColor: "#d97706",
        bgColor: "#0b1120",
        font: "sans",
        buttonStyle: "sharp",
        navCtaText: "Booking Kursi",
        navCtaUrl: "#contact",
        blocks: [
          {
            ...createNewBlock("hero"),
            layout: "overlay",
            badge: "GENTLEMEN GROOMING & BARBERSHOP",
            title: name,
            subtitle:
              tagline ||
              "Potongan presisi oleh barber berpengalaman — Fade, Classic Pompadour, Comma Hair, Beard Trim, hingga Hair Coloring dengan layanan handuk hangat.",
            primaryBtnText: "Daftar Layanan & Tarif",
            primaryBtnUrl: "#catalog",
            secondaryBtnText: "Booking Antrean WA",
            secondaryBtnUrl: "#contact",
          } as HeroBlock,
          {
            ...createNewBlock("features"),
            title: "Standar Grooming Kelas Atas",
            subtitle: "Lebih dari sekadar potong rambut — pengalaman rileks & tampil percaya diri.",
            items: [
              { icon: "scissors", title: "Senior Barber Berpengalaman", desc: "Konsultasi gaya rambut sesuai bentuk wajah & tekstur rambut Anda." },
              { icon: "shield", title: "Alat Steril & Handuk Hangat", desc: "Peralatan selalu disterilisasi, lengkap dengan keramas & pijat kepala." },
              { icon: "award", title: "Kartu Stamp Member", desc: "Kumpulkan stamp tiap cukur untuk klaim potong rambut atau pomade gratis!" },
            ],
          } as FeaturesBlock,
          {
            ...createNewBlock("catalog"),
            title: "Daftar Tarif Layanan & Produk",
            subtitle: "Harga transparan sudah termasuk konsultasi gaya & styling pomade.",
          } as CatalogBlock,
          {
            ...createNewBlock("gallery"),
            title: "Lookbook & Hasil Potongan",
            subtitle: "Inspirasi gaya rambut terbaru dari kursi barber kami.",
          } as GalleryBlock,
          {
            ...createNewBlock("testimonials"),
            title: "Review Pelanggan",
            subtitle: "Rating tinggi dari ratusan pelanggan pria yang puas.",
            items: [
              { name: "Kevin Sanjaya", role: "Pelanggan Rutin", rating: 5, text: "Skin fade-nya rapi banget gradasinya, pijat kepalanya bikin segar setelah kerja." },
              { name: "Arif Rahman", role: "Eksekutif Muda", rating: 5, text: "Bisa booking jam dulu via WA jadi gak perlu nunggu lama. Tempat ber-AC dingin & bersih." },
            ],
          } as TestimonialsBlock,
          {
            ...createNewBlock("cta"),
            title: "Siap Tampil Lebih Rapi & Segar Hari Ini?",
            subtitle: "Amankan jadwal kursi favorit Anda sekarang tanpa antre lama.",
            buttonText: "Booking Jadwal via WhatsApp",
            buttonUrl: "#contact",
          } as CtaBlock,
          createNewBlock("contact"),
        ],
      };

    case "salon":
      return {
        preset: "vibrant",
        primaryColor: "#e11d48",
        bgColor: "#fff1f2",
        font: "serif",
        buttonStyle: "pill",
        navCtaText: "Reservasi",
        navCtaUrl: "#contact",
        blocks: [
          {
            ...createNewBlock("hero"),
            layout: "split",
            badge: "Beauty, Hair, Nail & Wellness",
            title: name,
            subtitle:
              tagline ||
              "Manjakan diri Anda dengan perawatan rambut, facial glowing, nail art estetik, dan spa relaksasi oleh terapis profesional bersertifikat.",
            primaryBtnText: "Menu Treatment & Harga",
            primaryBtnUrl: "#catalog",
            secondaryBtnText: "Reservasi Jadwal",
            secondaryBtnUrl: "#contact",
          } as HeroBlock,
          {
            ...createNewBlock("features"),
            title: "Sentuhan Terbaik untuk Kecantikan Anda",
            subtitle: "Ruang privat nyaman, produk original BPOM, dan terapis ramah.",
            items: [
              { icon: "heart", title: "Terapis Terlatih & Ramah", desc: "Ditangani langsung oleh beautician & hairstylist berpengalaman." },
              { icon: "heart", title: "Produk Resmi & Aman", desc: "Menggunakan rangkaian produk berkualitas tinggi yang aman untuk kulit." },
              { icon: "award", title: "Ruang Nyaman & Privasi", desc: "Tersedia area khusus wanita/hijab friendly yang tenang dan bersih." },
            ],
          } as FeaturesBlock,
          {
            ...createNewBlock("catalog"),
            title: "Daftar Treatment & Paket Hemat",
            subtitle: "Pilih perawatan satuan atau paket bundling dengan harga spesial.",
          } as CatalogBlock,
          createNewBlock("gallery"),
          createNewBlock("testimonials"),
          createNewBlock("contact"),
        ],
      };

    case "rental":
      return {
        preset: "clean",
        primaryColor: "#0284c7",
        bgColor: "#f8fafc",
        font: "sans",
        buttonStyle: "rounded",
        navCtaText: "Cek Unit",
        navCtaUrl: "#catalog",
        blocks: [
          {
            ...createNewBlock("hero"),
            layout: "split",
            badge: "Unit Terawat • Proses Cepat • Harga Jujur",
            title: name,
            subtitle:
              tagline ||
              "Layanan sewa & rental terpercaya untuk kebutuhan harian, mingguan, maupun bulanan. Unit selalu bersih, prima, dan siap pakai kapan saja!",
            primaryBtnText: "Lihat Daftar Unit & Tarif",
            primaryBtnUrl: "#catalog",
            secondaryBtnText: "Cek Ketersediaan via WA",
            secondaryBtnUrl: "#contact",
          } as HeroBlock,
          {
            ...createNewBlock("features"),
            title: "Keunggulan Layanan Sewa Kami",
            subtitle: "Kemudahan dan keamanan penyewa selalu kami utamakan.",
            items: [
              { icon: "check", title: "Unit Bersih & Terawat", desc: "Setiap unit dicek menyeluruh dan dibersihkan sebelum diserahkan ke pelanggan." },
              { icon: "rocket", title: "Syarat Mudah & Transparan", desc: "Tanpa biaya tersembunyi, durasi fleksibel 12 jam / 24 jam / mingguan." },
              { icon: "map-pin", title: "Layanan Antar-Jemput", desc: "Siap antar-jemput unit ke stasiun, bandara, hotel, atau rumah Anda." },
            ],
          } as FeaturesBlock,
          {
            ...createNewBlock("catalog"),
            title: "Daftar Unit & Tarif Sewa",
            subtitle: "Pilih unit yang Anda butuhkan dan klik Pesan untuk booking jadwal.",
          } as CatalogBlock,
          {
            ...createNewBlock("faq"),
            title: "Syarat & Ketentuan Penyewaan",
            items: [
              { question: "Apa saja syarat dokumen untuk menyewa?", answer: "Cukup menyiapkan KTP asli dan 1 identitas pendukung (SIM / NPWP / Kartu Mahasiswa / ID Kerja) serta verifikasi singkat via WhatsApp." },
              { question: "Apakah bisa diantar ke lokasi saya?", answer: "Bisa! Kami melayani pengantaran dan penjemputan unit sesuai kesepakatan jadwal." },
              { question: "Bagaimana jika ingin perpanjang durasi sewa (extend)?", answer: "Silakan konfirmasi maksimal 3 jam sebelum masa sewa berakhir selama unit belum dibooking pelanggan berikutnya." },
            ],
          } as FaqBlock,
          createNewBlock("testimonials"),
          {
            ...createNewBlock("cta"),
            title: "Amankan Unit Sebelum Kehabisan di Akhir Pekan!",
            subtitle: "Hubungi admin kami sekarang untuk cek ketersediaan tanggal sewa Anda.",
            buttonText: "Booking Unit via WhatsApp",
            buttonUrl: "#contact",
          } as CtaBlock,
          createNewBlock("contact"),
        ],
      };

    case "agency":
      return {
        preset: "midnight",
        primaryColor: "#4f46e5",
        bgColor: "#090d16",
        font: "sans",
        buttonStyle: "rounded",
        navCtaText: "Konsultasi Gratis",
        navCtaUrl: "#contact",
        blocks: [
          {
            ...createNewBlock("hero"),
            layout: "center",
            badge: "Solusi Profesional & Terukur",
            title: name,
            subtitle:
              tagline ||
              "Partner strategis untuk mengakselerasi bisnis dan kebutuhan profesional Anda dengan eksekusi tepat waktu, transparan, dan berorientasi hasil.",
            primaryBtnText: "Jelajahi Paket Layanan",
            primaryBtnUrl: "#catalog",
            secondaryBtnText: "Jadwalkan Konsultasi",
            secondaryBtnUrl: "#contact",
          } as HeroBlock,
          {
            ...createNewBlock("features"),
            title: "Mengapa Klien Memilih Kami",
            subtitle: "Kombinasi keahlian teknis, komunikasi responsif, dan garansi kualitas.",
            items: [
              { icon: "target", title: "Strategi Tepat Sasaran", desc: "Solusi disesuaikan dengan kebutuhan spesifik dan target ROI bisnis Anda." },
              { icon: "clock", title: "On-Time Delivery", desc: "Timeline kerja jelas dan terukur dengan laporan progres berkala." },
              { icon: "shield", title: "Garansi & Support Penuh", desc: "Pendampingan purna-layanan agar hasil berjalan optimal tanpa kendala." },
            ],
          } as FeaturesBlock,
          {
            ...createNewBlock("catalog"),
            title: "Layanan & Paket Harga",
            subtitle: "Pilih paket layanan siap pakai atau diskusikan kebutuhan custom Anda.",
          } as CatalogBlock,
          {
            ...createNewBlock("gallery"),
            title: "Portofolio & Studi Kasus",
            subtitle: "Beberapa proyek yang telah kami selesaikan bersama klien.",
          } as GalleryBlock,
          createNewBlock("testimonials"),
          createNewBlock("faq"),
          createNewBlock("cta"),
          createNewBlock("contact"),
        ],
      };

    case "bengkel":
      return {
        preset: "dark",
        primaryColor: "#ea580c",
        bgColor: "#0b1120",
        font: "sans",
        buttonStyle: "sharp",
        navCtaText: "Booking Servis",
        navCtaUrl: "#contact",
        blocks: [
          {
            ...createNewBlock("hero"),
            layout: "overlay",
            badge: "SERVIS, DETAILING & PERAWATAN KENDARAAN",
            title: name,
            subtitle:
              tagline ||
              "Mekanik berpengalaman, suku cadang bergaransi, dan pengerjaan jujur transparan. Jaga performa & tampilan kendaraan Anda tetap prima!",
            primaryBtnText: "Daftar Paket Servis",
            primaryBtnUrl: "#catalog",
            secondaryBtnText: "Konsultasi Kerusakan WA",
            secondaryBtnUrl: "#contact",
          } as HeroBlock,
          {
            ...createNewBlock("features"),
            title: "Jaminan Bengkel Kami",
            subtitle: "Transparan soal biaya & sparepart sebelum pengerjaan dimulai.",
            items: [
              { icon: "wrench", title: "Sparepart Original & Jujur", desc: "Estimasi biaya dijelaskan di awal, tidak ada ganti part tanpa persetujuan Anda." },
              { icon: "wrench", title: "Teknisi Ahli & Teliti", desc: "Pengecekan menyeluruh dengan peralatan modern dan standar SOP ketat." },
              { icon: "sofa", title: "Ruang Tunggu Nyaman + Wi-Fi", desc: "Tunggu kendaraan selesai sambil ngopi dengan akses Wi-Fi gratis." },
            ],
          } as FeaturesBlock,
          {
            ...createNewBlock("catalog"),
            title: "Paket Servis, Cuci & Sparepart",
            subtitle: "Daftar estimasi biaya layanan populer di bengkel kami.",
          } as CatalogBlock,
          createNewBlock("gallery"),
          createNewBlock("testimonials"),
          createNewBlock("contact"),
        ],
      };

    case "laundry":
      return {
        preset: "clean",
        primaryColor: "#0891b2",
        bgColor: "#ffffff",
        font: "rounded",
        buttonStyle: "pill",
        navCtaText: "Jemput Cucian",
        navCtaUrl: "#contact",
        blocks: [
          {
            ...createNewBlock("hero"),
            layout: "split",
            badge: "Bersih • Wangi Tahan Lama • Rapi",
            title: name,
            subtitle:
              tagline ||
              "Layanan laundry kiloan, satuan, bedcover, hingga cuci sepatu premium. Satu mesin satu pelanggan — tidak dicampur dan gratis antar-jemput!",
            primaryBtnText: "Cek Daftar Tarif",
            primaryBtnUrl: "#catalog",
            secondaryBtnText: "Request Jemput via WA",
            secondaryBtnUrl: "#contact",
          } as HeroBlock,
          {
            ...createNewBlock("features"),
            title: "Standar Kebersihan Laundry Kami",
            subtitle: "Pakaian kesayangan Anda dicuci higienis dan tepat waktu.",
            items: [
              { icon: "shield", title: "1 Mesin 1 Pelanggan", desc: "Cucian tidak pernah dicampur dengan milik orang lain, 100% higienis." },
              { icon: "zap", title: "Tersedia Express 3–6 Jam", desc: "Butuh pakaian bersih mendadak? Layanan kilat siap menyelamatkan hari Anda." },
              { icon: "truck", title: "Antar-Jemput Gratis", desc: "Tinggal kirim shareloc via WhatsApp, kurir kami jemput & antar kembali." },
            ],
          } as FeaturesBlock,
          {
            ...createNewBlock("catalog"),
            title: "Daftar Tarif Laundry & Shoes Care",
            subtitle: "Harga jelas per kg maupun per potong.",
          } as CatalogBlock,
          createNewBlock("testimonials"),
          {
            ...createNewBlock("faq"),
            title: "Pertanyaan Seputar Laundry",
            items: [
              { question: "Berapa minimal cucian untuk gratis antar-jemput?", answer: "Gratis antar-jemput untuk radius 3 km dengan minimal laundry 3 kg atau 2 pasang sepatu." },
              { question: "Apakah bisa pilih aroma parfum?", answer: "Tentu! Tersedia pilihan aroma Sakura, Snappy, Ocean Fresh, dan Downy Luxury." },
            ],
          } as FaqBlock,
          createNewBlock("contact"),
        ],
      };

    case "homestay":
      return {
        preset: "emerald",
        primaryColor: "#059669",
        bgColor: "#f0fdf4",
        font: "serif",
        buttonStyle: "rounded",
        navCtaText: "Cek Kamar",
        navCtaUrl: "#catalog",
        blocks: [
          {
            ...createNewBlock("hero"),
            layout: "split",
            badge: "Hunian & Penginapan Nyaman Strategis",
            title: name,
            subtitle:
              tagline ||
              "Kamar bersih berfasilitas lengkap, lingkungan tenang & aman 24 jam, serta Wi-Fi kencang — pilihan tepat untuk istirahat harian maupun hunian bulanan.",
            primaryBtnText: "Tipe Kamar & Harga",
            primaryBtnUrl: "#catalog",
            secondaryBtnText: "Tanya Kamar Kosong",
            secondaryBtnUrl: "#contact",
          } as HeroBlock,
          {
            ...createNewBlock("features"),
            title: "Fasilitas Unggulan Properti",
            subtitle: "Semua yang Anda butuhkan untuk tinggal dengan nyaman.",
            items: [
              { icon: "bed", title: "Full Furnished & AC", desc: "Kasur empuk berkualitas, kamar mandi dalam bersih, air hangat, dan AC dingin." },
              { icon: "wifi", title: "High-Speed Wi-Fi Tiap Lantai", desc: "Jaringan Wi-Fi stabil di setiap area kamar untuk kerja maupun hiburan." },
              { icon: "lock", title: "Keamanan CCTV & Parkir Luas", desc: "Akses aman 24 jam dengan CCTV dan area parkir motor/mobil memadai." },
            ],
          } as FeaturesBlock,
          {
            ...createNewBlock("catalog"),
            title: "Pilihan Tipe Kamar",
            subtitle: "Tersedia paket sewa harian, mingguan, dan bulanan.",
          } as CatalogBlock,
          {
            ...createNewBlock("gallery"),
            title: "Foto Kamar & Area Bersama",
            subtitle: "Kondisi asli kamar dan fasilitas properti kami.",
          } as GalleryBlock,
          createNewBlock("testimonials"),
          createNewBlock("contact"),
        ],
      };

    case "shop":
    default:
      return {
        preset: "clean",
        primaryColor: "#2563eb",
        bgColor: "#ffffff",
        font: "rounded",
        buttonStyle: "rounded",
        navCtaText: "Belanja",
        navCtaUrl: "#catalog",
        blocks: [
          {
            ...createNewBlock("hero"),
            layout: "split",
            badge: "Toko Resmi & Terpercaya",
            title: name,
            subtitle:
              tagline ||
              "Temukan koleksi produk unggulan berkualitas terbaik dengan harga bersahabat, stok terjamin, dan pelayanan ramah setiap hari.",
            primaryBtnText: "Lihat Katalog Produk",
            primaryBtnUrl: "#catalog",
            secondaryBtnText: "Kontak & Alamat Toko",
            secondaryBtnUrl: "#contact",
          } as HeroBlock,
          {
            ...createNewBlock("features"),
            title: "Kenapa Belanja di Toko Kami?",
            subtitle: "Jaminan produk asli dan pelayanan cepat untuk Anda.",
            items: [
              { icon: "check", title: "100% Produk Berkualitas", desc: "Setiap produk melewati pengecekan kualitas sebelum sampai ke tangan Anda." },
              { icon: "truck", title: "Pengiriman Cepat & Aman", desc: "Melayani ambil di toko, kurir instan dalam kota, maupun ekspedisi luar kota." },
              { icon: "credit-card", title: "Pembayaran Lengkap", desc: "Bayar praktis pakai QRIS, transfer bank, atau tunai di kasir." },
            ],
          } as FeaturesBlock,
          createNewBlock("catalog"),
          createNewBlock("gallery"),
          createNewBlock("testimonials"),
          createNewBlock("faq"),
          createNewBlock("contact"),
        ],
      };
  }
}

export function parseWebsiteConfig(
  raw: string | null | undefined,
  businessName: string,
  tagline: string
): WebsiteConfig {
  if (!raw) return buildTemplateConfig("shop", businessName, tagline);
  try {
    const parsed = JSON.parse(raw) as Partial<WebsiteConfig>;
    if (!parsed || !Array.isArray(parsed.blocks)) {
      return buildTemplateConfig("shop", businessName, tagline);
    }
    const presetKey =
      parsed.preset && parsed.preset in THEME_PRESETS ? parsed.preset : "clean";
    return {
      preset: presetKey,
      primaryColor: parsed.primaryColor || THEME_PRESETS[presetKey].primaryColor,
      bgColor: parsed.bgColor || THEME_PRESETS[presetKey].bgColor,
      font: parsed.font || "sans",
      buttonStyle: parsed.buttonStyle || "rounded",
      navCtaText: parsed.navCtaText ?? "Hubungi Kami",
      navCtaUrl: parsed.navCtaUrl ?? "#contact",
      showFloatingWa: parsed.showFloatingWa ?? true,
      showPromoStrip: parsed.showPromoStrip ?? true,
      ogImageUrl: parsed.ogImageUrl || "",
      faviconUrl: parsed.faviconUrl || "",
      gaMeasurementId: parsed.gaMeasurementId || "",
      metaPixelId: parsed.metaPixelId || "",
      tiktokPixelId: parsed.tiktokPixelId || "",
      navbar: {
        ...DEFAULT_NAVBAR,
        ...(parsed.navbar || {}),
        customLinks: Array.isArray(parsed.navbar?.customLinks)
          ? parsed.navbar.customLinks
          : DEFAULT_NAVBAR.customLinks,
      },
      footer: {
        ...DEFAULT_FOOTER,
        ...(parsed.footer || {}),
        links: Array.isArray(parsed.footer?.links)
          ? parsed.footer.links
          : DEFAULT_FOOTER.links,
      },
      blocks: parsed.blocks,
    };
  } catch {
    return buildTemplateConfig("shop", businessName, tagline);
  }
}
