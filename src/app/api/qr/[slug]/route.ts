import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getAppBaseUrl } from "@/lib/utils";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug: rawSlug } = await context.params;
  const slug = rawSlug.replace(/\.png$/i, "").trim().toLowerCase();

  if (!slug || !/^[a-z0-9-]{2,60}$/.test(slug)) {
    return NextResponse.json({ error: "Kode kartu tidak valid" }, { status: 400 });
  }

  const cardUrl = `${getAppBaseUrl()}/c/${slug}`;

  try {
    const buffer = await QRCode.toBuffer(cardUrl, {
      type: "png",
      width: 600,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    });

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `inline; filename="qr-${slug}.png"`,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("QR PNG generation error:", error);
    return NextResponse.json({ error: "Gagal membuat QR Code" }, { status: 500 });
  }
}
