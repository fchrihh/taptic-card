import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";

interface GooglePlaceResult {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  googleMapsUri?: string;
  rating?: number;
  userRatingCount?: number;
}

interface SerperPlaceResult {
  title?: string;
  address?: string;
  rating?: number;
  ratingCount?: number;
  cid?: string;
  placeId?: string;
  place_id?: string;
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu" }, { status: 401 });
  }

  const limited = enforceRateLimit(request, "places-search", {
    limit: 20,
    windowMs: 5 * 60 * 1000,
    message: "Terlalu banyak pencarian lokasi. Coba lagi beberapa menit lagi.",
  });
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").trim();
  if (query.length < 2) {
    return NextResponse.json(
      { error: "Ketik minimal 2 huruf nama usaha atau alamat" },
      { status: 400 }
    );
  }

  const serperKey = (process.env.SERPER_API_KEY || "").trim();
  const googleKey = (
    process.env.GOOGLE_PLACES_API_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    ""
  ).trim();

  // 1. Prefer Serper.dev Maps API if configured (returns real ChIJ... placeId + cid, 2,500 FREE searches!)
  if (serperKey) {
    try {
      const res = await fetch("https://google.serper.dev/maps", {
        method: "POST",
        headers: {
          "X-API-KEY": serperKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          q: query,
          gl: "id",
          hl: "id",
        }),
        cache: "no-store",
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          (typeof data?.message === "string" && data.message) ||
          `Serper Maps error (${res.status})`;
        return NextResponse.json({ configured: true, places: [], error: msg }, { status: 502 });
      }

      const rawPlaces: SerperPlaceResult[] = Array.isArray(data?.places) ? data.places : [];
      const places = rawPlaces
        .filter((p) => p.title && (p.placeId || p.place_id || p.cid))
        .slice(0, 6)
        .map((p) => {
          const pid = String(p.placeId || p.place_id || "");
          const cid = String(p.cid || "");
          const mapsUrl = cid
            ? `https://www.google.com/maps?cid=${encodeURIComponent(cid)}`
            : `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(pid)}`;
          const reviewUrl = pid
            ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(pid)}`
            : mapsUrl;

          return {
            placeId: pid || cid,
            name: String(p.title || ""),
            address: String(p.address || ""),
            mapsUrl,
            reviewUrl,
            rating: typeof p.rating === "number" ? p.rating : null,
            reviewCount: typeof p.ratingCount === "number" ? p.ratingCount : 0,
          };
        });

      return NextResponse.json({ configured: true, provider: "serper", places });
    } catch (error) {
      console.error("Serper Places search error:", error);
      return NextResponse.json(
        { configured: true, places: [], error: "Gagal menghubungi layanan pencarian Google Maps" },
        { status: 500 }
      );
    }
  }

  // 2. Fallback to Official Google Places API (New) if GOOGLE_PLACES_API_KEY is configured
  if (googleKey) {
    try {
      const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": googleKey,
          "X-Goog-FieldMask":
            "places.id,places.displayName,places.formattedAddress,places.googleMapsUri,places.rating,places.userRatingCount",
        },
        body: JSON.stringify({
          textQuery: query,
          languageCode: "id",
          regionCode: "ID",
          maxResultCount: 6,
        }),
        cache: "no-store",
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          (typeof data?.error?.message === "string" && data.error.message) ||
          `Google Places error (${res.status})`;
        return NextResponse.json({ configured: true, places: [], error: msg }, { status: 502 });
      }

      const rawPlaces: GooglePlaceResult[] = Array.isArray(data?.places) ? data.places : [];
      const places = rawPlaces
        .filter((p) => p.id && p.displayName?.text)
        .map((p) => ({
          placeId: String(p.id),
          name: String(p.displayName?.text || ""),
          address: String(p.formattedAddress || ""),
          mapsUrl: String(
            p.googleMapsUri || `https://www.google.com/maps/place/?q=place_id:${p.id}`
          ),
          reviewUrl: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(
            String(p.id)
          )}`,
          rating: typeof p.rating === "number" ? p.rating : null,
          reviewCount: typeof p.userRatingCount === "number" ? p.userRatingCount : 0,
        }));

      return NextResponse.json({ configured: true, provider: "google", places });
    } catch (error) {
      console.error("Google Places search error:", error);
      return NextResponse.json(
        { configured: true, places: [], error: "Gagal menghubungi layanan Google Maps" },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({
    configured: false,
    places: [],
    error:
      "Fitur pencarian otomatis belum diaktifkan di server (.env belum berisi SERPER_API_KEY atau GOOGLE_PLACES_API_KEY).",
  });
}
