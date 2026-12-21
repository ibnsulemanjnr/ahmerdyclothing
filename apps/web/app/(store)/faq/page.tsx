export const metadata = { title: "Questions" };

const ITEMS = [
  [
    "Do I need an account to shop?",
    "No. Browse and add to your bag freely. We ask you to sign in with Google or an email link only when you check out.",
  ],
  ["How can I pay?", "Pay on delivery is available in selected cities."],
  [
    "How is fabric sold?",
    "Fabrics are sold by the yard, with a minimum order shown on each product page.",
  ],
];

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20">
      <p className="eyebrow">Client care</p>
      <h1 className="mt-4 text-5xl font-semibold text-[#0E3B2E]">Questions</h1>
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
