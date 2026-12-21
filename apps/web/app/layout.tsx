import "@fontsource-variable/jost";
import "@fontsource-variable/cormorant-garamond";
import "./globals.css";
import type { Metadata } from "next";
import ToasterProvider from "@/components/providers/ToasterProvider";
import { BRAND, siteUrl } from "@/lib/brand";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${BRAND.name} — ${BRAND.tagline}`, template: `%s | ${BRAND.name}` },
  description: BRAND.description,
  applicationName: BRAND.name,
  openGraph: {
    type: "website",
    siteName: BRAND.name,
    title: BRAND.name,
    description: BRAND.description,
    images: [{ url: BRAND.shareImage, width: 1200, height: 630, alt: BRAND.name }],
  },
  twitter: { card: "summary_large_image", title: BRAND.name, description: BRAND.description },
  ...(process.env.NEXT_PUBLIC_FACEBOOK_APP_ID
    ? { facebook: { appId: process.env.NEXT_PUBLIC_FACEBOOK_APP_ID } }
    : {}),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ToasterProvider />
        {children}
      </body>
    </html>
  );
}
