export interface SocialPlatformConfig {
  value: string;
  name: string;
  mode: "username" | "url";
  prefix: string;
  urlBase: string;
  placeholder: string;
  addAtToLabel?: boolean;
}

export const SOCIAL_PLATFORMS: SocialPlatformConfig[] = [
  {
    value: "instagram",
    name: "Instagram",
    mode: "username",
    prefix: "instagram.com/",
    urlBase: "https://instagram.com/",
    placeholder: "username_toko",
    addAtToLabel: true,
  },
  {
    value: "tiktok",
    name: "TikTok",
    mode: "username",
    prefix: "tiktok.com/@",
    urlBase: "https://tiktok.com/@",
    placeholder: "username_toko",
    addAtToLabel: true,
  },
  {
    value: "facebook",
    name: "Facebook",
    mode: "username",
    prefix: "facebook.com/",
    urlBase: "https://facebook.com/",
    placeholder: "nama.halaman",
  },
  {
    value: "youtube",
    name: "YouTube",
    mode: "username",
    prefix: "youtube.com/@",
    urlBase: "https://youtube.com/@",
    placeholder: "namachannel",
    addAtToLabel: true,
  },
  {
    value: "threads",
    name: "Threads",
    mode: "username",
    prefix: "threads.net/@",
    urlBase: "https://threads.net/@",
    placeholder: "username_toko",
    addAtToLabel: true,
  },
  {
    value: "x",
    name: "X (Twitter)",
    mode: "username",
    prefix: "x.com/",
    urlBase: "https://x.com/",
    placeholder: "username_toko",
    addAtToLabel: true,
  },
  {
    value: "shopee",
    name: "Shopee",
    mode: "username",
    prefix: "shopee.co.id/",
    urlBase: "https://shopee.co.id/",
    placeholder: "username_shopee",
  },
  {
    value: "tokopedia",
    name: "Tokopedia",
    mode: "username",
    prefix: "tokopedia.com/",
    urlBase: "https://tokopedia.com/",
    placeholder: "namatoko",
  },
  {
    value: "gofood",
    name: "GoFood",
    mode: "url",
    prefix: "",
    urlBase: "",
    placeholder: "https://gofood.link/...",
  },
  {
    value: "grabfood",
    name: "GrabFood",
    mode: "url",
    prefix: "",
    urlBase: "",
    placeholder: "https://r.grab.com/...",
  },
  {
    value: "shopeefood",
    name: "ShopeeFood",
    mode: "url",
    prefix: "",
    urlBase: "",
    placeholder: "https://shopeefood.co.id/...",
  },
  {
    value: "website",
    name: "Website",
    mode: "url",
    prefix: "https://",
    urlBase: "https://",
    placeholder: "tokoanda.com",
  },
  {
    value: "other",
    name: "Tautan Lainnya",
    mode: "url",
    prefix: "",
    urlBase: "",
    placeholder: "https://...",
  },
];

export const DELIVERY_PLATFORMS = new Set(["gofood", "grabfood", "shopeefood"]);

export function getPlatformConfig(platform: string): SocialPlatformConfig {
  return (
    SOCIAL_PLATFORMS.find((p) => p.value === platform) ||
    SOCIAL_PLATFORMS[SOCIAL_PLATFORMS.length - 1]
  );
}

/**
 * Clean user input (e.g. "@toko" or full pasted URL) into a clean handle/value
 */
export function extractSocialHandle(platform: string, raw: string): string {
  const config = getPlatformConfig(platform);
  let val = raw.trim();
  if (!val) return "";

  if (config.mode === "username") {
    // If user pasted a full URL, extract the handle portion after the domain
    val = val
      .replace(/^https?:\/\/(www\.|m\.)?/i, "")
      .replace(/^(instagram\.com|tiktok\.com|facebook\.com|fb\.com|youtube\.com|threads\.net|x\.com|twitter\.com|shopee\.co\.id|tokopedia\.com)\//i, "")
      .replace(/^@+/, "")
      .replace(/\/.*$/, "")
      .trim();
    return val;
  }

  if (platform === "website") {
    return val.replace(/^https?:\/\//i, "").trim();
  }

  return val;
}

/**
 * Build full valid URL from platform + handle/input
 */
export function buildSocialUrl(platform: string, input: string): string {
  const config = getPlatformConfig(platform);
  const clean = extractSocialHandle(platform, input);
  if (!clean) return "";

  if (config.mode === "username") {
    return `${config.urlBase}${clean}`;
  }

  if (platform === "website") {
    return `https://${clean}`;
  }

  if (!/^https?:\/\//i.test(clean)) {
    return `https://${clean}`;
  }
  return clean;
}

/**
 * Generate clean default display label from platform + handle
 */
export function buildDefaultSocialLabel(platform: string, input: string): string {
  const config = getPlatformConfig(platform);
  const clean = extractSocialHandle(platform, input);
  if (!clean) return config.name;

  if (config.mode === "username") {
    return config.addAtToLabel ? `@${clean}` : clean;
  }

  if (platform === "website") {
    return clean.replace(/\/.*$/, "");
  }

  return config.name;
}
