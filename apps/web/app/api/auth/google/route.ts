// apps/web/app/api/auth/google/route.ts
// Starts Google sign-in. Usage: <a href="/api/auth/google?next=/checkout">
import { NextResponse, type NextRequest } from "next/server";
import { randomToken } from "@/lib/auth/crypto";
import { buildGoogleAuthUrl, GOOGLE_STATE_COOKIE, isGoogleConfigured } from "@/lib/auth/google";
import { safeNextPath } from "@/lib/auth/redirect";
import { siteUrl } from "@/lib/brand";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const next = safeNextPath(req.nextUrl.searchParams.get("next"), "");

  if (!isGoogleConfigured()) {
    const url = new URL("/auth/login", siteUrl());
    url.searchParams.set("error", "google_not_configured");
    if (next) url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  }

  const state = randomToken(24);
  const res = NextResponse.redirect(buildGoogleAuthUrl(state));
  res.cookies.set(GOOGLE_STATE_COOKIE, JSON.stringify({ state, next }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 10,
  });
  return res;
}
