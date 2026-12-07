import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";
import sharp from "sharp";
import { getSession } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";

function detectImageExt(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return ".jpg";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return ".png";
  }
  // GIF: GIF87a / GIF89a
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
    return ".gif";
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return ".webp";
  }
  return null;
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu" }, { status: 401 });
  }

  const limited = enforceRateLimit(request, "image-upload", {
    limit: 40,
    windowMs: 10 * 60 * 1000,
    message: "Terlalu banyak unggahan gambar. Coba lagi beberapa menit lagi.",
  });
  if (limited) return limited;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "File gambar tidak ditemukan" }, { status: 400 });
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "Ukuran gambar maksimal 5 MB" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const originalBuffer = Buffer.from(bytes);

    const detectedExt = detectImageExt(originalBuffer);
    if (!detectedExt) {
      return NextResponse.json(
        { error: "File bukan gambar valid (harus JPG, PNG, WebP, atau GIF)" },
        { status: 400 }
      );
    }

    let finalBuffer: Buffer = originalBuffer;
    let finalExt = detectedExt;

    // Auto-compress & resize JPG/PNG/WebP to lightweight WebP (preserve animated GIFs)
    if (detectedExt !== ".gif") {
      try {
        const compressed = await sharp(originalBuffer)
          .rotate()
          .resize({
            width: 1400,
            height: 1400,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 82 })
          .toBuffer();

        if (compressed.length > 0 && compressed.length <= originalBuffer.length * 1.1) {
          finalBuffer = compressed;
          finalExt = ".webp";
        }
      } catch (err) {
        console.warn("WebP compression fallback to original:", err);
      }
    }

    const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${finalExt}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, filename), finalBuffer);

    return NextResponse.json({
      url: `/uploads/${filename}`,
      originalSize: originalBuffer.length,
      compressedSize: finalBuffer.length,
      format: finalExt.replace(".", ""),
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Gagal mengunggah gambar" }, { status: 500 });
  }
}
