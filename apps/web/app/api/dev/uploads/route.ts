// Local demo only: stores admin photo uploads in public/uploads (stands in for Cloudflare R2).
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/requireAdmin";
import { isDemoRequest } from "@/lib/demo";
import { MAX_UPLOAD_BYTES } from "@/lib/storage/r2";

export const runtime = "nodejs";

const KEY = /^products\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp|gif|avif)$/;

export async function PUT(req: NextRequest) {
  if (!isDemoRequest(req)) return NextResponse.json({ ok: false }, { status: 404 });
  try {
    await requireAdmin(req);
  } catch {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const key = req.nextUrl.searchParams.get("key") || "";
  if (!KEY.test(key)) return NextResponse.json({ ok: false }, { status: 400 });

  const body = Buffer.from(await req.arrayBuffer());
  if (!body.length || body.length > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const file = path.join(process.cwd(), "public", "uploads", key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
  return NextResponse.json({ ok: true });
}
