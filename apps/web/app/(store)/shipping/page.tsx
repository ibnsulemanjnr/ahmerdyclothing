export const metadata = { title: "Delivery" };

const ITEMS = [
  ["Standard delivery", "3 to 7 business days nationwide."],
  ["Express delivery", "1 to 2 business days in selected cities."],
  ["Delivery fees", "Shown at checkout before you place your order."],
];

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20">
      <p className="eyebrow">Client care</p>
      <h1 className="mt-4 text-5xl font-semibold text-[#0E3B2E]">Delivery</h1>
      <div className="mt-10 divide-y divide-[#E7DFCF] border-y border-[#E7DFCF]">
        {ITEMS.map(([q, a]) => (
          <section key={q} className="py-6">
            <h2 className="text-2xl font-semibold">{q}</h2>
            <p className="mt-2 font-light leading-relaxed text-gray-700">{a}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
