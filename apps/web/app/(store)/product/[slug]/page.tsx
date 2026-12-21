// apps/web/app/(store)/product/[slug]/page.tsx
// Server wrapper: emits Open Graph / product meta tags (rich previews + Meta ads
// catalog matching) and JSON-LD, then renders the interactive client page.
import type { Metadata } from "next";
import { cache } from "react";
import { BRAND } from "@/lib/brand";
import { getPublishedShareData } from "@/lib/products/share";
import ProductDetailClient from "./ProductDetailClient";

type Props = { params: Promise<{ slug: string }> };

const loadShareData = cache(async (slug: string) => {
  try {
    return await getPublishedShareData(slug);
  } catch (e) {
    console.error("[product meta] failed", e);
    return null;
  }
});

function money(kobo: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(kobo / 100);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await loadShareData(slug);
  if (!p) return { title: "Product not found", robots: { index: false } };

  const priceText = p.priceKobo > 0 ? `${money(p.priceKobo)} · ` : "";
  const description = `${priceText}${p.description || `Shop ${p.title} at ${BRAND.name}.`}`.slice(
    0,
    200,
  );
  const images = p.images.length
    ? p.images.slice(0, 4).map((url) => ({ url, alt: p.title }))
    : [{ url: BRAND.shareImage, alt: BRAND.name }];

  return {
    title: p.title,
    description,
    alternates: { canonical: p.url },
    // NOTE: og:type is emitted as "product" in the page body below (Next has no "product" type)
    openGraph: {
      title: p.title,
      description,
      url: p.url,
      siteName: BRAND.name,
      images,
      locale: "en_NG",
    },
    twitter: {
      card: "summary_large_image",
      title: p.title,
      description,
      images: images.map((i) => i.url),
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const p = await loadShareData(slug);

  const jsonLd = p && {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    description: p.description || undefined,
    image: p.images,
    sku: p.id,
    brand: { "@type": "Brand", name: BRAND.name },
    category: p.category ?? undefined,
    offers: {
      "@type": "Offer",
      url: p.url,
      price: p.priceAmount,
      priceCurrency: p.currency,
      availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };

  return (
    <>
      {p && (
        <>
          {/* React 19 hoists these into <head>. Read by Facebook/Instagram for previews & catalog ads. */}
          <meta property="og:type" content="product" />
          <meta property="product:brand" content={BRAND.name} />
          <meta property="product:availability" content={p.inStock ? "in stock" : "out of stock"} />
          <meta property="product:condition" content="new" />
          <meta property="product:price:amount" content={p.priceAmount} />
          <meta property="product:price:currency" content={p.currency} />
          <meta property="product:retailer_item_id" content={p.id} />
          {p.category && <meta property="product:category" content={p.category} />}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
          />
        </>
      )}
      <ProductDetailClient />
    </>
  );
}
