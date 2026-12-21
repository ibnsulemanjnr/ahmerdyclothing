// apps/web/app/api/admin/products/[id]/route.ts — load and edit one product.
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/requireAdmin";
import { apiError } from "@/lib/utils/apiResponse";
import { ImageUrl, ProductStatusEnum } from "@/lib/products/schema";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

const include = {
  images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
  variants: {
    where: { isActive: true },
    include: { inventory: true },
    orderBy: { createdAt: "asc" },
  },
  categories: { select: { id: true } },
} satisfies Prisma.ProductInclude;

const Schema = z.object({
  title: z.string().trim().min(2).max(180),
  description: z.string().max(5000).default(""),
  status: ProductStatusEnum,
  isFeatured: z.boolean(),
  categoryIds: z.array(z.string().uuid()),
  imageUrls: z.array(ImageUrl).max(20),
  variants: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        size: z.string().max(40).default(""),
        color: z.string().max(40).default(""),
        price: z.coerce.number().min(0),
        stock: z.coerce.number().min(0),
      }),
    )
    .min(1),
});

export async function GET(req: NextRequest, ctx: Ctx) {
  try {
    await requireAdmin(req);
    const { id } = await ctx.params;
    const product = await prisma.product.findUnique({ where: { id }, include });
    if (!product) return NextResponse.json({ message: "Product not found" }, { status: 404 });
    return NextResponse.json({ product });
  } catch (error) {
    return apiError(error, "Failed to load product");
  }
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  try {
    await requireAdmin(req);
    const { id } = await ctx.params;
    const body = Schema.parse(await req.json());
    const current = await prisma.product.findUnique({ where: { id }, include });
    if (!current) return NextResponse.json({ message: "Product not found" }, { status: 404 });
    if (body.status === "PUBLISHED" && !body.imageUrls.length) {
      return NextResponse.json({ message: "Add a photo before publishing" }, { status: 400 });
    }

    const isFabric = current.type === "FABRIC";
    const kept = new Set(body.variants.map((v) => v.id).filter(Boolean));

    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          title: body.title,
          description: body.description.trim() || null,
          status: body.status,
          isFeatured: body.isFeatured,
          basePriceKobo: Math.round(body.variants[0].price * 100),
          categories: { set: body.categoryIds.map((c) => ({ id: c })) },
          images: {
            deleteMany: {},
            create: body.imageUrls.map((url, i) => ({
              url,
              altText: body.title.slice(0, 160),
              sortOrder: i,
              isPrimary: i === 0,
            })),
          },
        },
      });

      // removed options are deactivated (past orders and carts may still point at them)
      await tx.productVariant.updateMany({
        where: { productId: id, id: { notIn: [...kept] as string[] } },
        data: { isActive: false },
      });

      for (const v of body.variants) {
        const data = {
          size: v.size.trim() || null,
          color: v.color.trim() || null,
          title: isFabric
            ? "Per yard"
            : [v.size.trim(), v.color.trim()].filter(Boolean).join(" / ") || null,
          priceKobo: Math.round(v.price * 100),
        };
        if (v.id) {
          if (!current.variants.some((x) => x.id === v.id)) throw new Error("Unknown option");
          await tx.productVariant.update({ where: { id: v.id }, data });
          await tx.inventory.upsert({
            where: { variantId: v.id },
            update: { quantity: v.stock },
            create: { variantId: v.id, quantity: v.stock },
          });
        } else {
          const first = current.variants[0];
          await tx.productVariant.create({
            data: {
              ...data,
              productId: id,
              unit: isFabric ? (first?.unit ?? "YARD") : null,
              minQty: isFabric ? (first?.minQty ?? 1) : null,
              qtyStep: isFabric ? (first?.qtyStep ?? 1) : null,
              inventory: { create: { quantity: v.stock } },
            },
          });
        }
      }
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error, "Failed to save product");
  }
}
