// apps/web/components/admin/SharePanel.tsx
// One-tap sharing of a product to social media. Each link carries UTM tags so
// traffic from posts/ads is attributable; the product page serves Open Graph +
// product meta tags, so Facebook/WhatsApp/X show the photo, title and price.
"use client";

import { useMemo, useState } from "react";
import { BRAND } from "@/lib/brand";

export type ShareProduct = {
  title: string;
  slug: string;
  priceKobo?: number | null;
  description?: string | null;
  imageUrl?: string | null;
};

function baseUrl() {
  const env = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  if (env) return env;
  return typeof window !== "undefined" ? window.location.origin : "";
}

function withUtm(url: string, source: string) {
  const u = new URL(url);
  u.searchParams.set("utm_source", source);
  u.searchParams.set("utm_medium", "social");
  u.searchParams.set("utm_campaign", "product_share");
  return u.toString();
}

function naira(kobo?: number | null) {
  if (typeof kobo !== "number") return "";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(kobo / 100);
}

export default function SharePanel({ product }: { product: ShareProduct }) {
  const [copied, setCopied] = useState<string>("");
  const [shareError, setShareError] = useState("");

  const productUrl = `${baseUrl()}/product/${product.slug}`;

  const caption = useMemo(() => {
    const price = naira(product.priceKobo);
    const desc = (product.description || "").trim().split("\n")[0]?.slice(0, 160);
    return [`${product.title}${price ? ` — ${price}` : ""}`, desc, `Shop now at ${BRAND.name} 👇`]
      .filter(Boolean)
      .join("\n");
  }, [product]);

  const e = encodeURIComponent;
  const targets = [
    {
      name: "Facebook",
      color: "bg-[#1877F2]",
      href: `https://www.facebook.com/sharer/sharer.php?u=${e(withUtm(productUrl, "facebook"))}`,
    },
    {
      name: "WhatsApp",
      color: "bg-[#25D366]",
      href: `https://wa.me/?text=${e(`${caption}\n${withUtm(productUrl, "whatsapp")}`)}`,
    },
    {
      name: "X",
      color: "bg-black",
      href: `https://twitter.com/intent/tweet?text=${e(caption)}&url=${e(withUtm(productUrl, "x"))}`,
    },
    {
      name: "Telegram",
      color: "bg-[#229ED9]",
      href: `https://t.me/share/url?url=${e(withUtm(productUrl, "telegram"))}&text=${e(caption)}`,
    },
    {
      name: "Pinterest",
      color: "bg-[#E60023]",
      href: `https://pinterest.com/pin/create/button/?url=${e(withUtm(productUrl, "pinterest"))}&description=${e(caption)}${product.imageUrl ? `&media=${e(new URL(product.imageUrl, productUrl).toString())}` : ""}`,
    },
    {
      name: "LinkedIn",
      color: "bg-[#0A66C2]",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${e(withUtm(productUrl, "linkedin"))}`,
    },
  ];

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopied("");
    }
  }

  // Phone share sheet (Instagram, WhatsApp Status, Facebook app...) — includes the photo when possible.
  async function nativeShare() {
    setShareError("");
    const url = withUtm(productUrl, "share_sheet");
    try {
      let files: File[] | undefined;
      if (product.imageUrl) {
        try {
          const blob = await fetch(product.imageUrl, { mode: "cors" }).then((r) => r.blob());
          const f = new File([blob], `${product.slug}.jpg`, { type: blob.type || "image/jpeg" });
          if (navigator.canShare?.({ files: [f] })) files = [f];
        } catch {
          files = undefined; // image fetch blocked → share link only
        }
      }
      await navigator.share({
        title: product.title,
        text: `${caption}\n${url}`,
        url,
        ...(files ? { files } : {}),
      });
    } catch (err) {
      if ((err as Error).name !== "AbortError")
        setShareError("Sharing isn't supported on this device — use the buttons above.");
    }
  }

  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {targets.map((t) => (
          <a
            key={t.name}
            href={t.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`${t.color} rounded-xl px-4 py-2 text-sm font-semibold text-white hover:opacity-90`}
          >
            {t.name}
          </a>
        ))}
        {canNativeShare && (
          <button
            type="button"
            onClick={nativeShare}
            className="rounded-xl bg-gradient-to-r from-[#F58529] via-[#DD2A7B] to-[#8134AF] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            Instagram / more…
          </button>
        )}
      </div>
      {shareError && <p className="text-sm text-red-700">{shareError}</p>}

      <div className="flex flex-wrap gap-2 text-sm">
        <button
          type="button"
          onClick={() => copy(productUrl, "link")}
          className="rounded-xl border px-3 py-2 font-medium hover:bg-gray-50"
        >
          {copied === "link" ? "Link copied ✓" : "Copy link"}
        </button>
        <button
          type="button"
          onClick={() => copy(`${caption}\n${productUrl}`, "caption")}
          className="rounded-xl border px-3 py-2 font-medium hover:bg-gray-50"
        >
          {copied === "caption" ? "Caption copied ✓" : "Copy caption + link"}
        </button>
        <a
          href={`https://developers.facebook.com/tools/debug/?q=${e(productUrl)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-xl border px-3 py-2 font-medium hover:bg-gray-50"
          title="Ask Facebook to re-read the photo, title and price after you edit a product"
        >
          Refresh Facebook preview
        </a>
      </div>

      <p className="break-all text-xs text-gray-500">{productUrl}</p>
      {productUrl.includes("localhost") && (
        <p className="text-xs text-gray-500">
          Social networks can only read the photo and price once the store is online.
        </p>
      )}
    </div>
  );
}
