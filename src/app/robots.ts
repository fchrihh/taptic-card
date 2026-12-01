import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://taptic.my.id").replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/c/", "/site/"],
        disallow: ["/admin", "/admin/", "/dashboard", "/profile", "/api/", "/order/", "/pos/", "/builder/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
