import Link from "next/link";
import BrandLogo from "@/components/brand/BrandLogo";
import { BRAND } from "@/lib/brand";

const COLUMNS = [
  {
    title: "Collections",
    links: [
      ["Ready-to-wear", "/shop/ready-made"],
      ["Fabrics", "/shop/fabrics"],
      ["Caps", "/shop/caps"],
      ["Footwear", "/shop/shoes"],
    ],
  },
  {
    title: "Client care",
    links: [
      ["My orders", "/orders"],
      ["Delivery", "/shipping"],
      ["Returns", "/returns"],
      ["FAQ", "/faq"],
    ],
  },
  {
    title: "The house",
    links: [
      ["Our story", "/about"],
      ["Contact", "/contact"],
      ["Sign in", "/auth/login"],
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-auto bg-[#0E3B2E] text-[#FAF6EE]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
        <div>
          <BrandLogo tone="light" size={48} />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-[#FAF6EE]/70">
            {BRAND.tagline}.
          </p>
          <p className="mt-4 text-sm text-[#FAF6EE]/70">
            {BRAND.contactPhone}
            <br />
            {BRAND.contactEmail}
          </p>
        </div>
        {COLUMNS.map((c) => (
          <div key={c.title}>
            <h4 className="eyebrow mb-4">{c.title}</h4>
            <ul className="space-y-3 text-sm">
              {c.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-[#FAF6EE]/75 hover:text-[#B5893C]">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-[#FAF6EE]/15 py-5 text-center text-xs tracking-wide text-[#FAF6EE]/60">
        © {new Date().getFullYear()} {BRAND.name}. All rights reserved.
      </div>
    </footer>
  );
}
