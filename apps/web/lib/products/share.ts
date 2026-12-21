// apps/web/lib/products/share.ts
// Shared data for social previews (Open Graph), structured data and the Meta catalog feed.
import { ProductStatus, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { siteUrl } from "@/lib/brand";

export const shareProductInclude = {
  images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
  variants: { where: { isActive: true }, include: { inventory: true } },
  categories: { select: { name: true }, orderBy: { sortOrder: "asc" } },
} satisfies Prisma.ProductInclude;

type ProductWithShareData = Prisma.ProductGetPayload<{ include: typeof shareProductInclude }>;

/** Legacy Google Drive links → renderable thumbnail URL; everything else unchanged. */
export function normalizeImageUrl(url: string): string {
  try {
    const u = new URL(url);
    if (!u.hostname.includes("drive.google.com")) return url;
    const id = u.pathname.match(/\/file\/d\/([^/]+)/)?.[1] ?? u.searchParams.get("id");
    return id ? `https://drive.google.com/thumbnail?id=${id}&sz=w2000` : url;
  } catch {
    return url;
  }
}

export function absoluteUrl(pathOrUrl: string) {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${siteUrl()}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

export function productUrl(slug: string) {
  return `${siteUrl()}/product/${slug}`;
}

export function toShareData(p: ProductWithShareData) {
  const prices = p.variants.map((v) => v.priceKobo).filter((n) => n > 0);
  const priceKobo = prices.length ? Math.min(...prices) : (p.basePriceKobo ?? 0);

  const inStock =
    p.variants.length === 0 ||
    p.variants.some(
      (v) => !v.inventory || v.inventory.quantity.sub(v.inventory.reserved).greaterThan(0),
    );

  const images = p.images.map((i) => absoluteUrl(normalizeImageUrl(i.url)));
  const plainDescription = (p.description || "").replace(/\s+/g, " ").trim();

  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    description: plainDescription,
    priceKobo,
    priceAmount: (priceKobo / 100).toFixed(2),
    currency: p.currency || "NGN",
    inStock,
    images,
    url: productUrl(p.slug),
    category: p.categories[0]?.name ?? null,
    updatedAt: p.updatedAt,
  };
}

export type ShareData = ReturnType<typeof toShareData>;

export async function getPublishedShareData(slug: string): Promise<ShareData | null> {
  const p = await prisma.product.findUnique({ where: { slug }, include: shareProductInclude });
  if (!p || p.status !== ProductStatus.PUBLISHED) return null;
  return toShareData(p);
}
