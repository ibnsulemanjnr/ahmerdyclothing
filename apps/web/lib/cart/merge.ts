// apps/web/lib/cart/merge.ts
import { CartStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

export const GUEST_KEY_COOKIE = "amd_guest";

/** Move every item of `fromCartId` into `toCartId` (summing quantities), then delete the source cart. */
export async function mergeCarts(fromCartId: string, toCartId: string) {
  const fromItems = await prisma.cartItem.findMany({
    where: { cartId: fromCartId },
    select: { id: true, variantId: true, quantity: true, attachedToCartItemId: true, meta: true },
    orderBy: { createdAt: "asc" },
  });

  if (fromItems.length === 0) {
    await prisma.cart.delete({ where: { id: fromCartId } });
    return;
  }

  // map old item id -> new/existing item id
  const idMap = new Map<string, string>();

  // root items first, then attached items (lines linked to another line)
  const ordered = [
    ...fromItems.filter((x) => !x.attachedToCartItemId),
    ...fromItems.filter((x) => !!x.attachedToCartItemId),
  ];

  for (const item of ordered) {
    const mappedParent = item.attachedToCartItemId
      ? (idMap.get(item.attachedToCartItemId) ?? null)
      : null;

    const existing = await prisma.cartItem.findFirst({
      where: { cartId: toCartId, variantId: item.variantId, attachedToCartItemId: mappedParent },
      select: { id: true, quantity: true },
    });

    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity.add(item.quantity) },
      });
      idMap.set(item.id, existing.id);
    } else {
      const created = await prisma.cartItem.create({
        data: {
          cartId: toCartId,
          variantId: item.variantId,
          quantity: item.quantity,
          attachedToCartItemId: mappedParent,
          meta: item.meta ?? undefined,
        },
        select: { id: true },
      });
      idMap.set(item.id, created.id);
    }
  }

  // delete old cart (items cascade)
  await prisma.cart.delete({ where: { id: fromCartId } });
}

/**
 * Called right after sign-in: the guest's cart (identified by the amd_guest cookie)
 * becomes / merges into the user's active cart, so nothing is lost at checkout.
 */
export async function mergeGuestCartIntoUser(userId: string, guestKey: string | null | undefined) {
  if (!guestKey) return;

  const guestCart = await prisma.cart.findFirst({
    where: { guestKey, userId: null, status: CartStatus.ACTIVE },
    select: { id: true },
  });
  if (!guestCart) return;

  const userCart = await prisma.cart.findFirst({
    where: { userId, status: CartStatus.ACTIVE },
    orderBy: { updatedAt: "desc" },
    select: { id: true },
  });

  if (!userCart) {
    // simply hand the guest cart over to the user
    await prisma.cart.update({ where: { id: guestCart.id }, data: { userId, guestKey: null } });
    return;
  }

  if (userCart.id !== guestCart.id) await mergeCarts(guestCart.id, userCart.id);
}
