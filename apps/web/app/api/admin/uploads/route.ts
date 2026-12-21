// apps/web/app/api/admin/uploads/route.ts
// Admin-only: returns presigned Cloudflare R2 upload URLs so images go straight
// from the admin's phone/computer to R2 (no Google Drive, no server bandwidth).
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/requireAdmin";
import { isDemoRequest } from "@/lib/demo";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_UPLOAD_BYTES,
  buildObjectKey,
  isR2Configured,
  presignPut,
  publicUrlFor,
} from "@/lib/storage/r2";

export const runtime = "nodejs";

const Schema = z.object({
  files: z
    .array(
      z.object({
        contentType: z.string(),
        size: z.number().int().positive(),
      }),
    )
    .min(1)
    .max(20),
});

export async function POST(req: NextRequest) {
  try {
    await requireAdmin(req);
  } catch (e) {
    const status = (e as { status?: number }).status ?? 401;
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status });
  }

  const useLocal = !isR2Configured() && isDemoRequest(req);
  if (!isR2Configured() && !useLocal) {
    return NextResponse.json(
      { ok: false, error: "Image storage (Cloudflare R2) is not configured on the server." },
      { status: 500 },
    );
  }

  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid upload request" }, { status: 400 });
  }

  for (const f of parsed.data.files) {
    if (!ALLOWED_IMAGE_TYPES[f.contentType]) {
      return NextResponse.json(
        { ok: false, error: `Unsupported image type: ${f.contentType}. Use JPG, PNG or WebP.` },
        { status: 400 },
      );
    }
    if (f.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ ok: false, error: "Image is larger than 15MB" }, { status: 400 });
    }
  }

  const uploads = await Promise.all(
    parsed.data.files.map(async (f) => {
      const key = buildObjectKey("products", f.contentType);
      if (useLocal) {
        return { key, uploadUrl: `/api/dev/uploads?key=${key}`, publicUrl: `/uploads/${key}` };
      }
      return { key, uploadUrl: await presignPut(key), publicUrl: publicUrlFor(key) };
    }),
  );

  return NextResponse.json({ ok: true, data: { uploads } });
}
