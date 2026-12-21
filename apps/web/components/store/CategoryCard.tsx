// apps/web/components/store/CategoryCard.tsx
import Link from "next/link";
import Image from "next/image";

interface CategoryCardProps {
  name: string;
  slug: string;
  image: string;
  productCount?: number;
}

export default function CategoryCard({ name, slug, image, productCount }: CategoryCardProps) {
  return (
    <Link href={`/shop/${slug}`} aria-label={`Shop ${name}`} className="group block">
      <div className="relative aspect-[3/4] overflow-hidden rounded-t-full border border-[#E7DFCF] bg-[#F0EADD]">
        <Image
          src={image}
          alt={name}
          fill
          sizes="(max-width: 1024px) 50vw, 25vw"
          className="object-cover transition duration-700 group-hover:scale-105"
        />
      </div>
      <h3 className="mt-4 text-center text-2xl font-semibold">{name}</h3>
      {productCount !== undefined && (
        <p className="text-center text-xs uppercase tracking-[0.25em] text-gray-500">
          {productCount} piece{productCount === 1 ? "" : "s"}
        </p>
      )}
    </Link>
  );
}
