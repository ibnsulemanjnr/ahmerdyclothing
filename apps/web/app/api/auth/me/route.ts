import { NextRequest, NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const u = await getSessionUserFromRequest(req);
  if (!u || !u.isActive) return NextResponse.json({ user: null });

  return NextResponse.json({
    user: {
      id: u.id,
      email: u.email,
      role: u.role,
      fullName: u.fullName,
      phone: u.phone,
      avatarUrl: u.avatarUrl,
    },
  });
}
