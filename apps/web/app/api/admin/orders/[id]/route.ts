// apps/web/app/api/admin/orders/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/requireAdmin";
import { apiError } from "@/lib/utils/apiResponse";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

function isUuidLike(s: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
}

function isShortOrderCode(s: string) {
  return /^[0-9a-f]{8}$/i.test(s);
}

export async function GET(req: NextRequest, ctx: Ctx) {
  try {
    await requireAdmin(req);

    const { id: raw } = await ctx.params;
    const id = (raw || "").trim();

    if (!id) {
      return NextResponse.json({ ok: false, error: "Missing order id" }, { status: 400 });
    }

    // ✅ Support:
    // - full UUID
    // - short code like BA9F327F (first 8 of uuid)
    const where = isUuidLike(id)
      ? { id }
      : isShortOrderCode(id)
        ? { id: { startsWith: id.toLowerCase() } }
        : null;

    if (!where) {
      return NextResponse.json({ ok: false, error: "Invalid order id" }, { status: 400 });
    }

    const order = await prisma.order.findFirst({
      where,
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true } },
        items: {
          include: {
            product: { select: { id: true, title: true, slug: true, type: true } },
            variant: {
              select: { id: true, title: true, sku: true, size: true, color: true, unit: true },
            },
          },
          orderBy: { createdAt: "asc" },
        },
        payments: { orderBy: { createdAt: "desc" } },
        shippingMethod: true,
      },
    });

    if (!order) {
      return NextResponse.json({ ok: false, error: "Order not found" }, { status: 404 });
    }

    const orderNumber = order.id.slice(0, 8).toUpperCase();

    return NextResponse.json({
      ok: true,
      data: {
        ...order,
        orderNumber,
      },
    });
  } catch (error) {
    return apiError(error, "Failed to fetch order");
  }
}

const Update = z.object({
  status: z.enum(["PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"]),
});

// Delivering settles stock (and marks pay-on-delivery as paid); cancelling releases it.
export async function PATCH(req: NextRequest, ctx: Ctx) {
  try {
    await requireAdmin(req);
    const { id } = await ctx.params;
    if (!isUuidLike(id))
      return NextResponse.json({ ok: false, error: "Invalid order id" }, { status: 400 });
    const { status } = Update.parse(await req.json());

    const error = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id }, include: { items: true } });
      if (!order) return "Order not found";

      // only one request can move an open order, so stock is never settled twice
      const moved = await tx.order.updateMany({
        where: { id, status: { notIn: ["DELIVERED", "CANCELLED"] } },
        data: {
          status,
          ...(status === "DELIVERED"
            ? {
                paymentStatus: "PAID",
                amountPaidKobo: order.totalKobo,
                paidAt: order.paidAt ?? new Date(),
              }
            : {}),
        },
      });
      if (moved.count !== 1) return "This order is already closed";

      if (status === "DELIVERED" || status === "CANCELLED") {
        for (const item of order.items) {
          if (!item.variantId) continue;
          await tx.inventory.updateMany({
            where: { variantId: item.variantId },
            data: {
              reserved: { decrement: item.quantity },
              ...(status === "DELIVERED" ? { quantity: { decrement: item.quantity } } : {}),
            },
          });
        }
      }
      if (status === "DELIVERED") {
        await tx.paymentTransaction.updateMany({
          where: { orderId: id },
          data: { status: "PAID", paidAt: new Date() },
        });
      }
      return null;
    });

    if (error) return NextResponse.json({ ok: false, error }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error, "Failed to update order");
  }
}
