// apps/web/app/api/products/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { ProductStatus, ProductType } from "@prisma/client";

export const runtime = "nodejs";

function parseBool(v: string | null): boolean | undefined {
  if (v === null) return undefined;
  if (v === "true") return true;
  if (v === "false") return false;
  return undefined;
}

function isProductType(v: string | null): v is ProductType {
  return !!v && (Object.values(ProductType) as string[]).includes(v);
}

// -----------------------------
// Google Drive image helpers
// -----------------------------
function extractDriveId(input: string): string | null {
  try {
    const u = new URL(input);
    // drive.google.com
    if (u.hostname.includes("drive.google.com")) {
      const m = u.pathname.match(/\/file\/d\/([^/]+)/);
      return m?.[1] ?? u.searchParams.get("id");
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * ✅ Normalizes Drive share/view links into a renderable URL.
 * - If it's not a Drive link, returns as-is.
 * - Uses thumbnail endpoint (works reliably for public files).
 */
function normalizeImageUrl(url: string): string {
  const id = extractDriveId(url);
  if (!id) return url;
  return `https://drive.google.com/thumbnail?id=${id}&sz=w2000`;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const typeParam = searchParams.get("type");
    const categorySlug = searchParams.get("category");
    const featured = parseBool(searchParams.get("featured"));

    const where = {
      status: ProductStatus.PUBLISHED,
      ...(isProductType(typeParam) ? { type: typeParam } : {}),
      ...(featured !== undefined ? { isFeatured: featured } : {}),
      ...(categorySlug ? { categories: { some: { slug: categorySlug } } } : {}),
    };

    const rows = await prisma.product.findMany({
      where,
      select: {
        id: true,
        title: true,
        slug: true,
        type: true,
        basePriceKobo: true,
        currency: true,

        images: {
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
          take: 1,
          select: { url: true },
        },

        // ✅ fetch all active variants (minimal fields) so we can compute inStock accurately
        variants: {
          where: { isActive: true },
          orderBy: { createdAt: "asc" },
          select: {
            priceKobo: true,
            inventory: { select: { quantity: true, reserved: true } },
          },
        },

        categories: {
          select: { name: true, slug: true },
          orderBy: { sortOrder: "asc" },
          take: 1,
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const products = rows.map((p) => {
      const inStock =
        p.variants.length === 0
          ? true // no inventory tracked -> treat as available
          : p.variants.some((v) => {
              const inv = v.inventory;
              if (!inv) return true;
              const available = inv.quantity.sub(inv.reserved);
              return available.greaterThan(0);
            });

      // ✅ Ensure returned image URL is always renderable
      const images = (p.images ?? []).map((img) => ({
        url: normalizeImageUrl(img.url),
      }));

      return {
        ...p,
        images,
        inStock,
      };
    });

    return NextResponse.json({ ok: true, data: products });
  } catch {
    return NextResponse.json({ ok: false, error: "Failed to fetch products" }, { status: 500 });
  }
}
