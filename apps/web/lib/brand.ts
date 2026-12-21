// apps/web/lib/brand.ts
// Single source of truth for user-facing brand details.
// ⚠️ Contact details below are PLACEHOLDERS — replace them (or set the NEXT_PUBLIC_* env vars).

export const BRAND = {
  name: "Ahmerdy Clothing",
  shortName: "Ahmerdy",
  tagline: "Fine fabrics and ready-to-wear",
  description:
    "Ahmerdy Clothing — refined native wear, premium fabrics, hand-finished caps and footwear, delivered across Nigeria.",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@ahmerdyclothing.com",
  contactPhone: process.env.NEXT_PUBLIC_CONTACT_PHONE || "+234 800 000 0000",
  address: process.env.NEXT_PUBLIC_CONTACT_ADDRESS || "Showroom address to be confirmed",
  logoMark: "/brand/logo-mark.svg",
  logoFull: "/brand/logo.svg",
  /** Raster image used when a page without its own photo is shared on social media */
  shareImage: "/brand/share.jpg",
  colors: { emerald: "#0E3B2E", brass: "#B5893C", ivory: "#FAF6EE", ink: "#1D1B16" },
} as const;

export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001";
  return raw.replace(/\/+$/, "");
}
