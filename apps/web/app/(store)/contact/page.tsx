import { BRAND } from "@/lib/brand";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  const items = [
    ["Email", BRAND.contactEmail, `mailto:${BRAND.contactEmail}`],
    ["Phone / WhatsApp", BRAND.contactPhone, `tel:${BRAND.contactPhone.replace(/\s/g, "")}`],
    ["Showroom", BRAND.address, ""],
  ];
  return (
    <div className="mx-auto max-w-4xl px-4 py-20 text-center">
      <p className="eyebrow">We would love to hear from you</p>
      <h1 className="mt-4 text-5xl font-semibold text-[#0E3B2E]">Contact us</h1>
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {items.map(([label, value, href]) => (
          <div key={label} className="border border-[#E7DFCF] bg-white p-8">
            <p className="eyebrow">{label}</p>
            {href ? (
              <a href={href} className="mt-3 block break-words hover:underline">
                {value}
              </a>
            ) : (
              <p className="mt-3">{value}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
