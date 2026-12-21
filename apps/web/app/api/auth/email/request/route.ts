// apps/web/app/api/auth/email/request/route.ts
// Sends a one-time, passwordless sign-in link (used at checkout).
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { randomToken, sha256Hex } from "@/lib/auth/crypto";
import { safeNextPath } from "@/lib/auth/redirect";
import { sendEmail, signInEmail } from "@/lib/email";
import { siteUrl } from "@/lib/brand";
import { isDemoRequest } from "@/lib/demo";

export const runtime = "nodejs";

const TOKEN_MINUTES = 20;
const MAX_PER_WINDOW = 5;
const WINDOW_MINUTES = 15;

const Schema = z.object({
  email: z.string().trim().toLowerCase().email().max(180),
  next: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Enter a valid email address" }, { status: 400 });
  }
  const { email } = parsed.data;
  const nextPath = safeNextPath(parsed.data.next, "/checkout");

  const recent = await prisma.emailLoginToken.count({
    where: { email, createdAt: { gt: new Date(Date.now() - WINDOW_MINUTES * 60_000) } },
  });
  if (recent >= MAX_PER_WINDOW) {
    return NextResponse.json(
      { ok: false, error: "Too many requests. Please wait a few minutes and try again." },
      { status: 429 },
    );
  }

  const existing = await prisma.user.findUnique({ where: { email }, select: { isActive: true } });
  if (existing && !existing.isActive) {
    return NextResponse.json({ ok: false, error: "This account is disabled" }, { status: 403 });
  }

  const raw = randomToken(32);
  await prisma.emailLoginToken.create({
    data: {
      email,
      tokenHash: sha256Hex(raw),
      nextPath,
      expiresAt: new Date(Date.now() + TOKEN_MINUTES * 60_000),
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    },
  });

  const link = `${siteUrl()}/auth/verify?token=${raw}`;
  try {
    await sendEmail({ to: email, ...signInEmail(link, TOKEN_MINUTES) });
  } catch (e) {
    console.error("[auth] sign-in email failed", e);
    return NextResponse.json(
      { ok: false, error: "We couldn't send the email. Please try again or use Google." },
      { status: 502 },
    );
  }

  // local presentation without an email provider: hand the link straight to this browser
  const demoLink = isDemoRequest(req) && !process.env.RESEND_API_KEY ? link : undefined;
  return NextResponse.json({ ok: true, demoLink });
}
