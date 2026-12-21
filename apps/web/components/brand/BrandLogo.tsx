// apps/web/components/brand/BrandLogo.tsx
import Link from "next/link";
import { BRAND } from "@/lib/brand";

type Props = {
  size?: number;
  suffix?: string;
  href?: string;
  tone?: "dark" | "light";
  showMark?: boolean;
};

export default function BrandLogo({
  size = 40,
  suffix,
  href = "/",
  tone = "dark",
  showMark = true,
}: Props) {
  const main = tone === "light" ? "text-[#FAF6EE]" : "text-[#0E3B2E]";
  return (
    <Link href={href} aria-label={BRAND.name} className="flex flex-shrink-0 items-center gap-3">
      {showMark && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={BRAND.logoMark} alt="" width={size} height={size} />
      )}
      <span className="flex flex-col leading-none">
        <span className={`font-display text-2xl font-semibold uppercase tracking-[0.14em] ${main}`}>
          {BRAND.shortName}
        </span>
        <span className="mt-1 text-[0.6rem] uppercase tracking-[0.45em] text-[#B5893C]">
          {suffix ?? "Clothing"}
        </span>
      </span>
    </Link>
  );
}
