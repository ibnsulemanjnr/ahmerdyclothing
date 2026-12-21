import { BRAND } from "@/lib/brand";

export const metadata = { title: "Our story" };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center">
      <p className="eyebrow">Our story</p>
      <h1 className="mt-4 text-5xl font-semibold text-[#0E3B2E]">{BRAND.name}</h1>
      <div className="mt-8 space-y-5 text-lg font-light leading-relaxed text-gray-700">
        <p>
          Ahmerdy brings together the richness of Nigerian dress and a clean, modern finish: native
          wear that feels at home at a wedding, at Friday prayers or at the office.
        </p>
        <p>
          Every fabric, cap and pair of shoes in the shop is chosen for quality first, so what you
          order is something you will be glad to wear again and again.
        </p>
      </div>
    </div>
  );
}
