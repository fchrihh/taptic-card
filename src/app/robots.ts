import type { MetadataRoute } from "next";
import { getAppBaseUrl } from "@/lib/utils";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppBaseUrl();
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
