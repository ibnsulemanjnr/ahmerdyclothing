// apps/web/app/feeds/meta-catalog.xml/route.ts
// Product feed for Meta Commerce Manager (Facebook & Instagram catalog / Advantage+ catalog ads).
// In Commerce Manager: Catalog → Data sources → Add items → Data feed → Scheduled feed → paste
//   https://<your-domain>/feeds/meta-catalog.xml   (hourly or daily)
// Item ids match the product:retailer_item_id tag on each product page.
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { BRAND, siteUrl } from "@/lib/brand";
import { shareProductInclude, toShareData } from "@/lib/products/share";

export const runtime = "nodejs";
export const dynamic = "force-dynamic"; // cached at the CDN via Cache-Control below

function x(s: string) {
  return (
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;")
      // strip characters invalid in XML 1.0
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
  );
}

export async function GET() {
  const products = await prisma.product.findMany({
    where: { status: ProductStatus.PUBLISHED, images: { some: {} } },
    include: shareProductInclude,
    orderBy: { updatedAt: "desc" },
    take: 5000,
  });

  const items = products
    .map(toShareData)
    .filter((p) => p.images.length > 0 && p.priceKobo > 0)
    .map((p) => {
      const extra = p.images
        .slice(1, 11)
        .map((u) => `      <g:additional_image_link>${x(u)}</g:additional_image_link>`)
        .join("\n");
      return `    <item>
      <g:id>${x(p.id)}</g:id>
      <g:title>${x(p.title.slice(0, 150))}</g:title>
      <g:description>${x((p.description || p.title).slice(0, 5000))}</g:description>
      <g:link>${x(p.url)}</g:link>
      <g:image_link>${x(p.images[0])}</g:image_link>
${extra ? `${extra}\n` : ""}      <g:availability>${p.inStock ? "in stock" : "out of stock"}</g:availability>
      <g:condition>new</g:condition>
      <g:price>${p.priceAmount} ${x(p.currency)}</g:price>
      <g:brand>${x(BRAND.name)}</g:brand>
${p.category ? `      <g:product_type>${x(p.category)}</g:product_type>\n` : ""}    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>${x(BRAND.name)}</title>
    <link>${x(siteUrl())}</link>
    <description>${x(BRAND.description)}</description>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
