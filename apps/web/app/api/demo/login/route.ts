// Local demo only: one-click sign-in as the seeded admin or a sample customer.
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { findOrCreateUser, startSession } from "@/lib/auth/signIn";
import { safeNextPath } from "@/lib/auth/redirect";
import { DEMO_ADMIN_EMAIL, DEMO_CUSTOMER_EMAIL, isDemoRequest } from "@/lib/demo";

export const runtime = "nodejs";

const Schema = z.object({ as: z.enum(["admin", "customer"]), next: z.string().optional() });

export async function GET(req: NextRequest) {
  return NextResponse.json({ enabled: isDemoRequest(req) });
}

export async function POST(req: NextRequest) {
  if (!isDemoRequest(req)) return NextResponse.json({ ok: false }, { status: 404 });
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });

  const isAdmin = parsed.data.as === "admin";
  const user = isAdmin
    ? await prisma.user.findUnique({ where: { email: DEMO_ADMIN_EMAIL } })
    : await findOrCreateUser({ email: DEMO_CUSTOMER_EMAIL, fullName: "Demo Customer" });
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Run `npm run setup:local` first" },
      { status: 400 },
    );
  }

  const fallback = isAdmin ? "/admin" : "/account";
  const next = safeNextPath(parsed.data.next, fallback);
  const res = NextResponse.json({ ok: true, next });
  await startSession(req, res, user.id);
  return res;
}
