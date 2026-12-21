// apps/web/app/api/auth/email/verify/route.ts
// Consumes a sign-in link token. Called by the /auth/verify page (POST, so email
// link scanners that only "visit" the URL can't burn the one-time token).
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { sha256Hex } from "@/lib/auth/crypto";
import { safeNextPath } from "@/lib/auth/redirect";
import { findOrCreateUser, startSession } from "@/lib/auth/signIn";

export const runtime = "nodejs";

const Schema = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) });

export async function POST(req: NextRequest) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "This sign-in link is invalid" }, { status: 400 });
  }

  const now = new Date();
  const row = await prisma.emailLoginToken.findUnique({
    where: { tokenHash: sha256Hex(parsed.data.token) },
  });
  if (!row || row.usedAt || row.expiresAt <= now) {
    return NextResponse.json(
      { ok: false, error: "This sign-in link has expired or was already used" },
      { status: 400 },
    );
  }

  // single use: only the request that flips usedAt wins
  const claimed = await prisma.emailLoginToken.updateMany({
    where: { id: row.id, usedAt: null },
    data: { usedAt: now },
  });
  if (claimed.count !== 1) {
    return NextResponse.json(
      { ok: false, error: "This sign-in link has expired or was already used" },
      { status: 400 },
    );
  }

  const user = await findOrCreateUser({ email: row.email });
  if (!user.isActive) {
    return NextResponse.json({ ok: false, error: "This account is disabled" }, { status: 403 });
  }

  const res = NextResponse.json({ ok: true, next: safeNextPath(row.nextPath, "/checkout") });
  await startSession(req, res, user.id);
  return res;
}
