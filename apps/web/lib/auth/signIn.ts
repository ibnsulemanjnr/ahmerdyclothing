// apps/web/lib/auth/signIn.ts
import type { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { createSessionRecord, setSessionCookie } from "@/lib/auth/session";
import { GUEST_KEY_COOKIE, mergeGuestCartIntoUser } from "@/lib/cart/merge";

type Identity = {
  email: string;
  googleId?: string;
  fullName?: string | null;
  avatarUrl?: string | null;
};

/** Find the user for a verified identity, linking Google on first use, or create a customer. */
export async function findOrCreateUser(identity: Identity) {
  const email = identity.email.toLowerCase().trim();
  const now = new Date();

  if (identity.googleId) {
    const byGoogle = await prisma.user.findUnique({ where: { googleId: identity.googleId } });
    if (byGoogle) {
      return prisma.user.update({
        where: { id: byGoogle.id },
        data: {
          avatarUrl: identity.avatarUrl ?? byGoogle.avatarUrl,
          fullName: byGoogle.fullName ?? identity.fullName ?? null,
          emailVerifiedAt: byGoogle.emailVerifiedAt ?? now,
        },
      });
    }
  }

  const byEmail = await prisma.user.findUnique({ where: { email } });
  if (byEmail) {
    return prisma.user.update({
      where: { id: byEmail.id },
      data: {
        googleId: byEmail.googleId ?? identity.googleId ?? null,
        avatarUrl: byEmail.avatarUrl ?? identity.avatarUrl ?? null,
        fullName: byEmail.fullName ?? identity.fullName ?? null,
        emailVerifiedAt: byEmail.emailVerifiedAt ?? now,
      },
    });
  }

  return prisma.user.create({
    data: {
      email,
      googleId: identity.googleId ?? null,
      fullName: identity.fullName ?? null,
      avatarUrl: identity.avatarUrl ?? null,
      emailVerifiedAt: now,
      role: "CUSTOMER",
      isActive: true,
    },
  });
}

/** Create a session, attach the cookie and carry the guest cart over to the user. */
export async function startSession(req: NextRequest, res: NextResponse, userId: string) {
  const { token, expiresAt } = await createSessionRecord(userId, req);
  setSessionCookie(res, token, expiresAt);

  try {
    await mergeGuestCartIntoUser(userId, req.cookies.get(GUEST_KEY_COOKIE)?.value);
  } catch (e) {
    // never block sign-in on a cart merge problem
    console.error("[auth] guest cart merge failed", e);
  }
}
