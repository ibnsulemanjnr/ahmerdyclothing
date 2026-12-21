// apps/web/app/(store)/page.tsx
import Link from "next/link";
import Image from "next/image";
import { ProductStatus } from "@prisma/client";
import { CategoryCard, ProductCard } from "@/components/store";
import { prisma } from "@/lib/db/prisma";
import { BRAND } from "@/lib/brand";
import { normalizeImageUrl } from "@/lib/products/share";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PLACEHOLDER = "/demo/placeholder.jpg";
const CATEGORY_IMAGE: Record<string, string> = {
  "ready-made": "/demo/agbada-ivory.jpg",
  fabrics: "/demo/adire-indigo.jpg",
  caps: "/demo/cap-emerald.jpg",
  shoes: "/demo/loafer-velvet.jpg",
};

async function loadHome() {
  const [categories, featured] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true, parentId: null },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        products: {
          where: { status: ProductStatus.PUBLISHED },
          orderBy: { createdAt: "desc" },
          select: { images: { where: { isPrimary: true }, take: 1, select: { url: true } } },
        },
      },
      take: 4,
    }),
    prisma.product.findMany({
      where: { status: ProductStatus.PUBLISHED },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      take: 4,
      include: {
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 },
        variants: { where: { isActive: true }, orderBy: { createdAt: "asc" }, take: 1 },
        categories: { take: 1 },
      },
    }),
  ]);
  return { categories, featured };
}

const PROMISES = [
  ["Chosen cloth", "Fabrics selected by hand for weight, drape and colour that lasts."],
  ["Finished properly", "Clean seams and considered embroidery on every ready-made piece."],
  ["Delivered to you", "Reliable dispatch nationwide, with pay on delivery available."],
];

export default async function HomePage() {
  const { categories, featured } = await loadHome();

  return (
    <div>
      {/* HERO */}
      <section className="grid lg:grid-cols-2">
        <div className="flex items-center bg-[#0E3B2E] px-6 py-20 text-[#FAF6EE] sm:px-12 lg:min-h-[640px] lg:px-20">
          <div className="max-w-xl">
            <p className="eyebrow">The new collection</p>
            <h1 className="mt-6 text-5xl font-medium leading-[1.02] sm:text-6xl xl:text-7xl">
              Dressed for the <em className="text-[#CBA45B]">occasion</em>, every day.
            </h1>
            <p className="mt-6 max-w-md text-lg font-light leading-relaxed text-[#FAF6EE]/80">
              Native wear, premium fabrics, hand-finished caps and footwear from {BRAND.name}.
            </p>
            <div className="mt-10 flex flex-wrap gap-3 text-xs uppercase tracking-[0.25em]">
              <Link href="/shop" className="bg-[#B5893C] px-8 py-4 text-white hover:bg-[#9A722C]">
                Shop the collection
              </Link>
              <Link
                href="/shop/fabrics"
                className="border border-[#FAF6EE]/40 px-8 py-4 hover:border-[#FAF6EE]"
              >
                Explore fabrics
              </Link>
            </div>
          </div>
        </div>
        <div className="relative min-h-[460px] bg-[#E7DFCF]">
          <Image
            src="/demo/hero.jpg"
            alt="Ahmerdy native wear collection"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <p className="eyebrow text-center">Shop by collection</p>
        <h2 className="mt-3 text-center text-4xl font-semibold md:text-5xl">Find your piece</h2>
        <div className="mt-12 grid grid-cols-2 gap-4 sm:gap-8 lg:grid-cols-4">
          {categories.map((c) => (
            <CategoryCard
              key={c.id}
              name={c.name}
              slug={c.slug}
              image={CATEGORY_IMAGE[c.slug] ?? c.products[0]?.images[0]?.url ?? PLACEHOLDER}
              productCount={c.products.length}
            />
          ))}
        </div>
      </section>

      {/* FEATURED */}
      {featured.length > 0 && (
        <section className="bg-white py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Selected for you</p>
                <h2 className="mt-3 text-4xl font-semibold md:text-5xl">Featured pieces</h2>
              </div>
              <Link
                href="/shop"
                className="border-b border-[#B5893C] pb-1 text-xs uppercase tracking-[0.25em]"
              >
                View all
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {featured.map((p) => (
                <ProductCard
                  key={p.id}
                  id={p.id}
                  name={p.title}
                  slug={p.slug}
                  priceKobo={p.variants[0]?.priceKobo ?? p.basePriceKobo ?? 0}
                  image={normalizeImageUrl(p.images[0]?.url ?? PLACEHOLDER)}
                  category={p.categories[0]?.name}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* PROMISES */}
      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 md:grid-cols-3 lg:px-8">
        {PROMISES.map(([title, text], i) => (
          <div key={title} className="border-t border-[#B5893C] pt-6">
            <p className="font-display text-3xl italic text-[#B5893C]">0{i + 1}</p>
            <h3 className="mt-2 text-2xl font-semibold">{title}</h3>
            <p className="mt-2 font-light leading-relaxed text-gray-600">{text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
