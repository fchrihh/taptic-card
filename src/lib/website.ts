export type WebsiteFont = "sans" | "serif" | "rounded";
export type WebsiteButtonStyle = "pill" | "rounded" | "sharp";
export type WebsitePreset = "clean" | "warm" | "dark" | "vibrant" | "editorial";

export type WebsiteBlockType =
  | "hero"
  | "about"
  | "features"
  | "catalog"
  | "gallery"
  | "testimonials"
  | "blog"
  | "faq"
  | "cta"
  | "contact";

export interface WebsiteBlockBase {
  id: string;
  type: WebsiteBlockType;
  visible: boolean;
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

export interface ContactBlock extends WebsiteBlockBase {
  type: "contact";
  title: string;
  subtitle: string;
  showWifi: boolean;
  showSocials: boolean;
  showPayment: boolean;
}

export type WebsiteBlock =
  | HeroBlock
  | AboutBlock
  | FeaturesBlock
  | CatalogBlock
  | GalleryBlock
  | TestimonialsBlock
  | BlogBlock
  | FaqBlock
  | CtaBlock
  | ContactBlock;

export interface WebsiteConfig {
  preset: WebsitePreset;
  primaryColor: string;
  bgColor: string;
  font: WebsiteFont;
  buttonStyle: WebsiteButtonStyle;
  navCtaText: string;
  navCtaUrl: string;
  blocks: WebsiteBlock[];
}

export const BLOCK_META: Record<
  WebsiteBlockType,
  { label: string; desc: string; emoji: string }
> = {
  hero: { label: "Hero Banner", desc: "Header besar dengan judul, gambar & tombol aksi", emoji: "✨" },
  about: { label: "Tentang Kami", desc: "Cerita & profil usaha dengan foto", emoji: "🏪" },
  features: { label: "Keunggulan / Layanan", desc: "Grid 2–4 poin keunggulan usaha", emoji: "⭐" },
  catalog: { label: "Katalog & Pesan", desc: "Menu/produk + keranjang QRIS Dinamis", emoji: "🛍️" },
  gallery: { label: "Galeri Foto", desc: "Koleksi foto suasana, menu, atau portofolio", emoji: "🖼️" },
  testimonials: { label: "Testimoni & Review", desc: "Ulasan pelanggan + tombol Google Review", emoji: "💬" },
  blog: { label: "Artikel / Berita", desc: "Postingan promo, info terbaru ala Blogspot", emoji: "📝" },
  faq: { label: "Tanya Jawab (FAQ)", desc: "Daftar pertanyaan umum buka-tutup", emoji: "❓" },
  cta: { label: "Banner Ajakan (CTA)", desc: "Kotak warna kontras untuk ajakan transaksi", emoji: "🚀" },
  contact: { label: "Kontak, Wi-Fi & Sosmed", desc: "WA, Google Maps, Wi-Fi QR, QRIS & Sosmed", emoji: "📍" },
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
    primaryColor: "#f59e0b",
    bgColor: "#0b1120",
    isDark: true,
    surface: "#111827",
    muted: "#94a3b8",
    border: "#1f2937",
  },
  vibrant: {
    name: "Playful Vibrant",
    primaryColor: "#e11d48",
    bgColor: "#fff1f2",
    isDark: false,
    surface: "#ffffff",
    muted: "#64748b",
    border: "#fecdd3",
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

export function createNewBlock(type: WebsiteBlockType): WebsiteBlock {
  const id = `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case "hero":
      return {
        id,
        type: "hero",
        visible: true,
        layout: "center",
        badge: "Selamat Datang",
        title: "Kualitas Terbaik untuk Setiap Momen Anda",
        subtitle: "Pesan langsung dari HP Anda dengan mudah, cepat, dan praktis.",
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
        body: "Kami berkomitmen menghadirkan produk dan pelayanan terbaik dengan bahan pilihan berkualitas tinggi serta suasana yang nyaman untuk semua pelanggan.",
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
          { icon: "⚡", title: "Pelayanan Cepat", desc: "Pesanan diproses langsung tanpa antre panjang." },
          { icon: "🏆", title: "Kualitas Terjaga", desc: "Menggunakan bahan segar dan standar terbaik." },
          { icon: "💳", title: "Pembayaran Praktis", desc: "Mendukung QRIS Dinamis, transfer, dan tunai." },
        ],
      };
    case "catalog":
      return {
        id,
        type: "catalog",
        visible: true,
        title: "Menu & Produk Unggulan",
        subtitle: "Pilih menu favorit Anda dan pesan langsung dari sini.",
      };
    case "gallery":
      return {
        id,
        type: "gallery",
        visible: true,
        title: "Galeri Kami",
        subtitle: "Suasana dan hasil karya terbaik kami.",
        items: [],
      };
    case "testimonials":
      return {
        id,
        type: "testimonials",
        visible: true,
        title: "Kata Pelanggan Kami",
        subtitle: "Kepuasan pelanggan adalah prioritas utama kami.",
        showGoogleReviewBtn: true,
        items: [
          {
            name: "Andi Pratama",
            role: "Pelanggan Setia",
            rating: 5,
            text: "Pelayanannya ramah, tempatnya nyaman, dan kualitasnya selalu konsisten!",
          },
          {
            name: "Siti Rahma",
            role: "Pengunjung",
            rating: 5,
            text: "Suka banget karena bisa pesan langsung dari meja pakai HP, praktis!",
          },
        ],
      };
    case "blog":
      return {
        id,
        type: "blog",
        visible: true,
        title: "Berita & Promo Terbaru",
        subtitle: "Update terbaru, tips, dan penawaran spesial dari kami.",
        posts: [
          {
            id: `post-${Date.now()}`,
            title: "Promo Spesial Bulan Ini!",
            date: new Date().toLocaleDateString("id-ID", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            }),
            imageUrl: "",
            excerpt: "Nikmati penawaran menarik khusus pelanggan yang memesan langsung lewat website kami.",
            content:
              "Terima kasih atas dukungan Anda! Kunjungi outlet kami dan tunjukkan halaman ini untuk menikmati berbagai promo spesial minggu ini.",
          },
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
            question: "Bagaimana cara memesan?",
            answer: "Anda bisa memilih langsung dari bagian Katalog di website ini atau klik tombol WhatsApp kami.",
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
        title: "Siap Mencoba Layanan Kami?",
        subtitle: "Hubungi kami sekarang atau langsung kunjungi lokasi kami hari ini.",
        buttonText: "Chat WhatsApp Sekarang",
        buttonUrl: "#contact",
      };
    case "contact":
      return {
        id,
        type: "contact",
        visible: true,
        title: "Lokasi, Wi-Fi & Kontak",
        subtitle: "Temukan kami dengan mudah atau terhubung di media sosial.",
        showWifi: true,
        showSocials: true,
        showPayment: true,
      };
  }
}

export function buildTemplateConfig(
  template: "cafe" | "shop" | "agency",
  businessName: string,
  tagline: string
): WebsiteConfig {
  const name = businessName || "Usaha Anda";
  if (template === "cafe") {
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
          type: "hero",
          layout: "center",
          badge: "☕ Freshly Made Every Day",
          title: name,
          subtitle: tagline || "Nikmati racikan menu pilihan dengan suasana hangat & Wi-Fi cepat.",
          primaryBtnText: "Lihat Menu & Pesan",
          primaryBtnUrl: "#catalog",
          secondaryBtnText: "Lokasi & Wi-Fi",
          secondaryBtnUrl: "#contact",
        } as HeroBlock,
        createNewBlock("catalog"),
        createNewBlock("about"),
        createNewBlock("testimonials"),
        createNewBlock("blog"),
        createNewBlock("contact"),
      ],
    };
  }

  if (template === "agency") {
    return {
      preset: "dark",
      primaryColor: "#3b82f6",
      bgColor: "#0b1120",
      font: "sans",
      buttonStyle: "rounded",
      navCtaText: "Konsultasi WA",
      navCtaUrl: "#contact",
      blocks: [
        {
          ...createNewBlock("hero"),
          type: "hero",
          layout: "center",
          badge: "Solusi Profesional",
          title: name,
          subtitle: tagline || "Partner terpercaya untuk membantu bisnis Anda tumbuh lebih cepat.",
          primaryBtnText: "Lihat Layanan",
          primaryBtnUrl: "#catalog",
          secondaryBtnText: "Hubungi Kami",
          secondaryBtnUrl: "#contact",
        } as HeroBlock,
        createNewBlock("features"),
        createNewBlock("catalog"),
        createNewBlock("testimonials"),
        createNewBlock("faq"),
        createNewBlock("cta"),
        createNewBlock("contact"),
      ],
    };
  }

  // Default: shop / UMKM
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
        type: "hero",
        layout: "center",
        badge: "Resmi & Terpercaya",
        title: name,
        subtitle: tagline || "Temukan produk pilihan berkualitas dengan harga bersahabat.",
        primaryBtnText: "Lihat Katalog",
        primaryBtnUrl: "#catalog",
        secondaryBtnText: "Kontak & Alamat",
        secondaryBtnUrl: "#contact",
      } as HeroBlock,
      createNewBlock("features"),
      createNewBlock("catalog"),
      createNewBlock("gallery"),
      createNewBlock("testimonials"),
      createNewBlock("faq"),
      createNewBlock("contact"),
    ],
  };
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
    return {
      preset: parsed.preset || "clean",
      primaryColor: parsed.primaryColor || "#2563eb",
      bgColor: parsed.bgColor || "#ffffff",
      font: parsed.font || "sans",
      buttonStyle: parsed.buttonStyle || "rounded",
      navCtaText: parsed.navCtaText ?? "Hubungi Kami",
      navCtaUrl: parsed.navCtaUrl ?? "#contact",
      blocks: parsed.blocks,
    };
  } catch {
    return buildTemplateConfig("shop", businessName, tagline);
  }
}
