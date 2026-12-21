import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/requireAdmin";
import { apiError } from "@/lib/utils/apiResponse";

export const runtime = "nodejs";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req: NextRequest) {
  try {
    await requireAdmin(req);
    const sp = new URL(req.url).searchParams;
    const from = sp.get("from") || "";
    const to = sp.get("to") || "";
    if (!DAY.test(from) || !DAY.test(to)) {
      return NextResponse.json({ message: "Choose a valid date range" }, { status: 400 });
    }
    // dates are Nigerian local days (UTC+1)
    const createdAt = {
      gte: new Date(`${from}T00:00:00+01:00`),
      lte: new Date(`${to}T23:59:59.999+01:00`),
    };

    const [orders, inventory] = await Promise.all([
      prisma.order.findMany({
        where: { createdAt, status: { not: "CANCELLED" } },
        include: { items: true },
      }),
      prisma.inventory.findMany({ where: { variant: { isActive: true } } }),
    ]);

    const paid = orders.filter((o) => o.paymentStatus === "PAID");
    const revenue = paid.reduce((n, o) => n + o.totalKobo, 0) / 100;

    const products = new Map<
      string,
      { id: string; title: string; quantity: number; revenue: number }
    >();
    for (const item of paid.flatMap((o) => o.items)) {
      const row = products.get(item.productId) ?? {
        id: item.productId,
        title: item.title,
        quantity: 0,
        revenue: 0,
      };
      row.quantity += Number(item.quantity);
      row.revenue += item.lineTotalKobo / 100;
      products.set(item.productId, row);
    }

    return NextResponse.json({
      from,
      to,
      ordersCount: orders.length,
      paidOrdersCount: paid.length,
      revenue,
      averageOrderValue: paid.length ? revenue / paid.length : 0,
      lowStockCount: inventory.filter((i) => i.quantity.sub(i.reserved).lte(i.lowStockAt)).length,
      topProducts: [...products.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 10),
    });
  } catch (error) {
    return apiError(error, "Failed to load reports");
  }
}
