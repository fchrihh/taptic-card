import { NextRequest, NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";

const SESSION_COOKIE_NAME = "taptic_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 90; // 90 days
const REFRESH_AFTER_SECONDS = 60 * 60 * 24; // Refresh token once per day on activity

function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET wajib dikonfigurasi di environment production.");
    }
    return new TextEncoder().encode("dev-secret-change-me");
  }
  return new TextEncoder().encode(secret);
}

function getRootDomain(): string {
  const explicit = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim().toLowerCase();
  if (explicit) return explicit;
  const raw = (process.env.NEXT_PUBLIC_APP_URL || "").trim().replace(/^(https?):?\/+/i, "$1://");
  try {
    const parsed = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return parsed.hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

function detectHttps(request: NextRequest): boolean {
  const proto = request.headers.get("x-forwarded-proto") || "";
  if (proto.split(",")[0].trim() === "https") return true;
  const cfVisitor = request.headers.get("cf-visitor") || "";
  if (cfVisitor.includes('"https"')) return true;
  return request.nextUrl.protocol === "https:";
}

async function maybeRefreshSession(request: NextRequest, response: NextResponse) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return response;

  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.userId || !payload.role) return response;

    const nowSec = Math.floor(Date.now() / 1000);
    const issuedAt = typeof payload.iat === "number" ? payload.iat : 0;

    // Sliding session: re-issue a fresh 90-day cookie whenever the user is active after 24h
    if (nowSec - issuedAt >= REFRESH_AFTER_SECONDS) {
      const freshToken = await new SignJWT({
        userId: String(payload.userId),
        email: String(payload.email || ""),
        role: payload.role === "ADMIN" ? "ADMIN" : "OWNER",
        name: String(payload.name || ""),
      })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("90d")
        .sign(getJwtSecret());

      const expires = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);
      response.cookies.set(SESSION_COOKIE_NAME, freshToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: detectHttps(request),
        path: "/",
        maxAge: SESSION_MAX_AGE_SECONDS,
        expires,
      });
    }
  } catch {
    // Do not clear cookie on transient errors; route handlers decide auth
  }

  return response;
}

export async function middleware(request: NextRequest) {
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
    hostHeader !== `www.${rootDomain}`
  ) {
    const isSubdomainOfRoot = hostHeader.endsWith(`.${rootDomain}`);
    const isCustomExternalDomain =
      !isSubdomainOfRoot && /^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}$/.test(hostHeader);

    if (isSubdomainOfRoot) {
      const sub = hostHeader.slice(0, -(rootDomain.length + 1));
      if (sub && !sub.includes(".") && /^[a-z0-9-]+$/.test(sub)) {
        if (pathname === "/" || pathname === "") {
          const url = request.nextUrl.clone();
          url.pathname = `/site/${sub}`;
          return NextResponse.rewrite(url);
        }
      }
    } else if (isCustomExternalDomain) {
      if (pathname === "/" || pathname === "") {
        const url = request.nextUrl.clone();
        url.pathname = `/site/${encodeURIComponent(hostHeader)}`;
        return NextResponse.rewrite(url);
      }
    }

    // Redirect auth & management panel routes to root domain so session cookies stay unified
    if (
      pathname === "/login" ||
      pathname === "/activate" ||
      pathname === "/forgot-password" ||
      pathname.startsWith("/dashboard") ||
      pathname.startsWith("/admin") ||
      pathname.startsWith("/profile") ||
      pathname.startsWith("/pos") ||
      pathname.startsWith("/kds") ||
      pathname.startsWith("/queue") ||
      pathname.startsWith("/builder")
    ) {
      const proto = detectHttps(request) ? "https" : "http";
      const target = new URL(`${proto}://${rootDomain}${pathname}${request.nextUrl.search}`);
      return NextResponse.redirect(target);
    }
  }

  // If user is already logged in and visits /login, redirect straight to their panel
  if (pathname === "/login") {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      try {
        const { payload } = await jwtVerify(token, getJwtSecret());
        if (payload.userId && payload.role) {
          const dest = request.nextUrl.clone();
          dest.pathname = payload.role === "ADMIN" ? "/admin" : "/dashboard";
          dest.search = "";
          const redirectRes = NextResponse.redirect(dest);
          return maybeRefreshSession(request, redirectRes);
        }
      } catch {
        // Invalid/expired token — allow rendering /login normally
      }
    }
  }

  const response = NextResponse.next();

  // Keep active authenticated users signed in with a sliding 90-day session
  if (
    pathname === "/" ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/pos") ||
    pathname.startsWith("/builder") ||
    pathname.startsWith("/profile")
  ) {
    return maybeRefreshSession(request, response);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
