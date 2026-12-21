"use client";

import { cn } from "@/lib/utils";

interface Variant {
  id: string;
  name: string;
  available: boolean;
}

interface ProductVariantSelectorProps {
  label: string;
  variants: Variant[];
  selected: string;
  onSelect: (id: string) => void;
  type?: "button" | "color";
}

export default function ProductVariantSelector({
  label,
  variants,
  selected,
  onSelect,
  type = "button",
}: ProductVariantSelectorProps) {
  return (
    <div>
      <label className="block text-sm font-medium text-[#1D1B16] mb-2">{label}</label>
      <div className="flex flex-wrap gap-2">
        {variants.map((variant) => (
          <button
            key={variant.id}
            type="button"
            onClick={() => variant.available && onSelect(variant.id)}
            disabled={!variant.available}
            className={cn(
              "px-4 py-2 border rounded-lg text-sm font-medium transition-colors",
              selected === variant.id
                ? "border-[#0E3B2E] bg-[#0E3B2E] text-white"
                : "border-[#E7DFCF] text-[#1D1B16] hover:border-[#0E3B2E]",
              !variant.available && "opacity-50 cursor-not-allowed line-through",
            )}
          >
            {variant.name}
          </button>
        ))}
      </div>
    </div>
  );
}
