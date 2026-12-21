// apps/web/app/api/auth/google/callback/route.ts
import { NextResponse, type NextRequest } from "next/server";
import { fetchGoogleProfile, GOOGLE_STATE_COOKIE } from "@/lib/auth/google";
import { safeNextPath } from "@/lib/auth/redirect";
import { findOrCreateUser, startSession } from "@/lib/auth/signIn";
import { siteUrl } from "@/lib/brand";

export const runtime = "nodejs";

function fail(code: string, next?: string) {
  const url = new URL("/auth/login", siteUrl());
  url.searchParams.set("error", code);
  if (next) url.searchParams.set("next", next);
  const res = NextResponse.redirect(url);
  res.cookies.delete(GOOGLE_STATE_COOKIE);
  return res;
}

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");

  let saved: { state?: string; next?: string } = {};
  try {
    saved = JSON.parse(req.cookies.get(GOOGLE_STATE_COOKIE)?.value || "{}");
  } catch {
    saved = {};
  }
  const next = safeNextPath(saved.next, "");

  if (req.nextUrl.searchParams.get("error")) return fail("google_cancelled", next);
  if (!code || !state || !saved.state || saved.state !== state) {
    return fail("google_state", next);
  }

  try {
    const profile = await fetchGoogleProfile(code);
    if (!profile.email_verified) return fail("google_unverified", next);

    const user = await findOrCreateUser({
      email: profile.email,
      googleId: profile.sub,
      fullName: profile.name ?? null,
      avatarUrl: profile.picture ?? null,
    });
    if (!user.isActive) return fail("account_disabled", next);

    const target = next || (user.role === "ADMIN" ? "/admin" : "/");
    const res = NextResponse.redirect(new URL(target, siteUrl()));
    res.cookies.delete(GOOGLE_STATE_COOKIE);
    await startSession(req, res, user.id);
    return res;
  } catch (e) {
    console.error("[auth] google callback failed", e);
    return fail("google_failed", next);
  }
}
