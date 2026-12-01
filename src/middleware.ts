import { NextRequest, NextResponse } from "next/server";

function getRootDomain(): string {
  const explicit = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim().toLowerCase();
  if (explicit) return explicit;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
  try {
    const parsed = new URL(appUrl);
    return parsed.hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip internal Next.js assets, APIs, static files, and order tracking pages
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/uploads") ||
    pathname.startsWith("/order/") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const hostHeader = (
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    ""
  )
    .split(":")[0]
    .trim()
    .toLowerCase();

  const rootDomain = getRootDomain();

  // Only rewrite when running on a real root domain (not localhost / IP)
  if (
    rootDomain &&
    rootDomain !== "localhost" &&
    !/^\d+\.\d+\.\d+\.\d+$/.test(hostHeader) &&
    hostHeader !== rootDomain &&
    hostHeader !== `www.${rootDomain}` &&
    hostHeader.endsWith(`.${rootDomain}`)
  ) {
    const sub = hostHeader.slice(0, -(rootDomain.length + 1));
    // Single-level valid subdomain (e.g. kopisenja.taptic.my.id) -> Website / Landing Page!
    if (sub && !sub.includes(".") && /^[a-z0-9-]+$/.test(sub)) {
      if (pathname === "/" || pathname === "") {
        const url = request.nextUrl.clone();
        url.pathname = `/site/${sub}`;
        return NextResponse.rewrite(url);
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
