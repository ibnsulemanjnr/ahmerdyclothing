// apps/web/app/(admin)/admin/products/new/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, Spinner } from "@/components/ui";
import ImageUpload from "@/components/admin/ImageUpload";
import SharePanel, { type ShareProduct } from "@/components/admin/SharePanel";

type Category = { id: string; name: string; slug: string };
type ProductType = "FABRIC" | "READY_MADE" | "CAP" | "SHOE";
type Unit = "METER" | "YARD" | "PIECE";

type OptionRow = { size: string; color: string; price: string; stock: string; sku: string };

const TYPES: { value: ProductType; label: string; hint: string }[] = [
  { value: "READY_MADE", label: "Ready-made", hint: "Kaftans, suits, dresses" },
  { value: "FABRIC", label: "Fabric", hint: "Sold by yard / metre" },
  { value: "CAP", label: "Cap", hint: "Fila, hats" },
  { value: "SHOE", label: "Shoe", hint: "Sandals, loafers" },
];

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

function num(v: string) {
  const n = Number(v.replace(/,/g, ""));
  return Number.isFinite(n) ? n : NaN;
}

const inputCls =
  "mt-1 w-full rounded-xl border border-gray-300 px-3 py-2.5 focus:border-[#0E3B2E] focus:outline-none focus:ring-2 focus:ring-[#0E3B2E]/20";

export default function NewProductPage() {
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [catsLoading, setCatsLoading] = useState(true);

  // essentials
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState<ProductType>("READY_MADE");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [description, setDescription] = useState("");

  // fabric selling rules
  const [unit, setUnit] = useState<Unit>("YARD");
  const [minQty, setMinQty] = useState("1");
  const [qtyStep, setQtyStep] = useState("0.5");

  // options (sizes / colours with own price & stock)
  const [hasOptions, setHasOptions] = useState(false);
  const [options, setOptions] = useState<OptionRow[]>([
    { size: "", color: "", price: "", stock: "", sku: "" },
  ]);

  // advanced
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [sku, setSku] = useState("");
  const [lowStockAt, setLowStockAt] = useState("5");
  const [featured, setFeatured] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<(ShareProduct & { status: string }) | null>(null);

  const isFabric = type === "FABRIC";

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch("/api/categories", { cache: "no-store" });
        const data: unknown = await res.json().catch(() => []);
        const list = Array.isArray(data)
          ? data
          : ((data as { results?: unknown[]; data?: unknown[] }).results ??
            (data as { data?: unknown[] }).data ??
            []);
        if (mounted) setCategories(list as Category[]);
      } finally {
        if (mounted) setCatsLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!slugTouched) setSlug(slugify(title));
  }, [title, slugTouched]);

  function updateOption(i: number, patch: Partial<OptionRow>) {
    setOptions((prev) => prev.map((o, idx) => (idx === i ? { ...o, ...patch } : o)));
  }

  function buildVariants() {
    const basePrice = num(price);
    const fabric = isFabric ? { unit, minQty: num(minQty), qtyStep: num(qtyStep) } : {};
    const low = Math.max(0, Math.trunc(num(lowStockAt) || 0));

    if (!hasOptions || isFabric) {
      return [
        {
          sku: sku.trim() || undefined,
          price: basePrice,
          inventoryQty: Math.max(0, num(stock) || 0),
          lowStockAt: low,
          ...fabric,
        },
      ];
    }

    return options
      .filter((o) => o.size.trim() || o.color.trim() || o.price.trim() || o.stock.trim())
      .map((o) => {
        const label = [o.size.trim(), o.color.trim()].filter(Boolean).join(" / ");
        return {
          title: label || undefined,
          size: o.size.trim() || undefined,
          color: o.color.trim() || undefined,
          sku: o.sku.trim() || undefined,
          price: o.price.trim() ? num(o.price) : basePrice,
          inventoryQty: Math.max(0, num(o.stock) || 0),
          lowStockAt: low,
        };
      });
  }

  async function save(publish: boolean) {
    setError("");

    if (uploading) return setError("Please wait for the photos to finish uploading.");
    if (!title.trim() || title.trim().length < 2) return setError("Add a product name.");
    if (publish && images.length === 0)
      return setError("Add at least one photo before publishing.");
    if (!(num(price) >= 0) || price.trim() === "") return setError("Enter a valid price.");
    if (isFabric && (!(num(minQty) > 0) || !(num(qtyStep) > 0)))
      return setError("Fabric minimum and step must be greater than 0.");

    const variants = buildVariants();
    if (!variants.length) return setError("Add at least one size/colour option.");
    if (variants.some((v) => !(v.price >= 0))) return setError("Check the option prices.");

    setSaving(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          slug: slug.trim() || undefined,
          description: description.trim() || undefined,
          type,
          status: publish ? "PUBLISHED" : "DRAFT",
          currency: "NGN",
          basePrice: num(price),
          isFeatured: featured,
          categoryIds,
          images: images.map((url, idx) => ({
            url,
            altText: title.trim().slice(0, 160),
            sortOrder: idx,
            isPrimary: idx === 0,
          })),
          variants,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || data?.error || "Failed to save product");

      setCreated({
        title: data.product.title,
        slug: data.product.slug,
        priceKobo: data.product.basePriceKobo,
        description: data.product.description,
        imageUrl: images[0] ?? null,
        status: data.product.status,
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (created) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <div className="flex items-start gap-4">
            {created.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={created.imageUrl} alt="" className="h-20 w-20 rounded-xl object-cover" />
            )}
            <div>
              <p className="text-sm font-semibold text-emerald-700">
                {created.status === "PUBLISHED" ? "Published ✓" : "Saved as draft ✓"}
              </p>
              <h1 className="text-xl font-semibold">{created.title}</h1>
            </div>
          </div>

          {created.status === "PUBLISHED" ? (
            <div className="mt-6">
              <h2 className="mb-3 font-semibold">Share it now</h2>
              <SharePanel product={created} />
            </div>
          ) : (
            <p className="mt-4 text-sm text-gray-600">
              Drafts aren&apos;t visible in the shop. Publish it from the products list when ready.
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => window.location.reload()}
            className="rounded-xl bg-[#0E3B2E] px-5 py-3 font-semibold text-white hover:bg-[#175443]"
          >
            Add another product
          </button>
          <Link
            href="/admin/products"
            className="rounded-xl border bg-white px-5 py-3 font-semibold hover:bg-gray-50"
          >
            Back to products
          </Link>
          {created.status === "PUBLISHED" && (
            <Link
              href={`/product/${created.slug}`}
              target="_blank"
              className="rounded-xl border bg-white px-5 py-3 font-semibold hover:bg-gray-50"
            >
              View in shop
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-28">
      <div>
        <h1 className="text-2xl font-bold text-[#1D1B16]">Add product</h1>
        <p className="mt-1 text-gray-600">
          Photos, name, price — publish. Everything else is optional.
        </p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {/* 1. Photos */}
      <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-3 font-semibold">1. Photos</h2>
        <ImageUpload value={images} onChange={setImages} onBusyChange={setUploading} />
      </section>

      {/* 2. Details */}
      <section className="space-y-5 rounded-2xl bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-semibold">2. Details</h2>

        <div>
          <label className="text-sm font-medium text-gray-700" htmlFor="p-title">
            Product name
          </label>
          <input
            id="p-title"
            className={inputCls}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Royal Blue Agbada Set"
          />
        </div>

        <div>
          <span className="text-sm font-medium text-gray-700">What is it?</span>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value)}
                className={`rounded-xl border px-3 py-2.5 text-left transition ${
                  type === t.value
                    ? "border-[#0E3B2E] bg-[#0E3B2E]/5 ring-2 ring-[#0E3B2E]/20"
                    : "border-gray-200 hover:bg-gray-50"
                }`}
              >
                <span className="block text-sm font-semibold">{t.label}</span>
                <span className="block text-xs text-gray-500">{t.hint}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium text-gray-700" htmlFor="p-price">
              Price (₦){isFabric ? ` per ${unit.toLowerCase()}` : ""}
            </label>
            <input
              id="p-price"
              className={inputCls}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="25000"
              inputMode="decimal"
            />
          </div>
          {!(hasOptions && !isFabric) && (
            <div>
              <label className="text-sm font-medium text-gray-700" htmlFor="p-stock">
                {isFabric ? `Stock (${unit.toLowerCase()}s)` : "Quantity in stock"}
              </label>
              <input
                id="p-stock"
                className={inputCls}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                inputMode="decimal"
              />
            </div>
          )}
        </div>

        {isFabric && (
          <div className="grid gap-4 rounded-xl bg-gray-50 p-4 sm:grid-cols-3">
            <div>
              <label className="text-xs font-medium text-gray-600">Sold per</label>
              <select
                className={inputCls}
                value={unit}
                onChange={(e) => setUnit(e.target.value as Unit)}
              >
                <option value="YARD">Yard</option>
                <option value="METER">Metre</option>
                <option value="PIECE">Piece</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600">Minimum order</label>
              <input
                className={inputCls}
                value={minQty}
                onChange={(e) => setMinQty(e.target.value)}
                inputMode="decimal"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600">Step (e.g. 0.5)</label>
              <input
                className={inputCls}
                value={qtyStep}
                onChange={(e) => setQtyStep(e.target.value)}
                inputMode="decimal"
              />
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-700">Categories</span>
            {catsLoading && <Spinner />}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {categories.map((c) => {
              const on = categoryIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() =>
                    setCategoryIds((prev) =>
                      on ? prev.filter((x) => x !== c.id) : [...prev, c.id],
                    )
                  }
                  className={`rounded-full border px-3 py-1.5 text-sm transition ${
                    on
                      ? "border-[#0E3B2E] bg-[#0E3B2E] text-white"
                      : "border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700" htmlFor="p-desc">
            Description{" "}
            <span className="font-normal text-gray-400">(shown in shop and social previews)</span>
          </label>
          <textarea
            id="p-desc"
            className={inputCls}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Fabric, fit, occasion, care…"
          />
        </div>
      </section>

      {/* 3. Sizes / colours */}
      {!isFabric && (
        <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
          <label className="flex cursor-pointer items-center justify-between gap-4">
            <span>
              <span className="block font-semibold">3. Sizes or colours</span>
              <span className="block text-sm text-gray-500">
                Turn on if this comes in different sizes/colours.
              </span>
            </span>
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={hasOptions}
              onChange={(e) => setHasOptions(e.target.checked)}
            />
          </label>

          {hasOptions && (
            <div className="mt-4 space-y-3">
              {options.map((o, i) => (
                <div
                  key={i}
                  className="grid grid-cols-2 gap-2 rounded-xl border p-3 sm:grid-cols-[1fr_1fr_1fr_1fr_auto]"
                >
                  <input
                    className={inputCls}
                    placeholder="Size (e.g. L)"
                    value={o.size}
                    onChange={(e) => updateOption(i, { size: e.target.value })}
                  />
                  <input
                    className={inputCls}
                    placeholder="Colour"
                    value={o.color}
                    onChange={(e) => updateOption(i, { color: e.target.value })}
                  />
                  <input
                    className={inputCls}
                    placeholder={`Price (${price || "same"})`}
                    inputMode="decimal"
                    value={o.price}
                    onChange={(e) => updateOption(i, { price: e.target.value })}
                  />
                  <input
                    className={inputCls}
                    placeholder="Stock"
                    inputMode="numeric"
                    value={o.stock}
                    onChange={(e) => updateOption(i, { stock: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setOptions((prev) =>
                        prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev,
                      )
                    }
                    className="mt-1 rounded-xl px-3 text-red-700 hover:bg-red-50"
                    aria-label="Remove option"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setOptions((prev) => [
                    ...prev,
                    { size: "", color: "", price: "", stock: "", sku: "" },
                  ])
                }
                className="rounded-xl border px-4 py-2 text-sm font-semibold hover:bg-gray-50"
              >
                + Add size / colour
              </button>
            </div>
          )}
        </section>
      )}

      {/* Advanced */}
      <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="flex w-full items-center justify-between font-semibold"
        >
          More settings
          <span className="text-gray-400">{showAdvanced ? "−" : "+"}</span>
        </button>
        {showAdvanced && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-sm font-medium text-gray-700">Web address</label>
              <div className="mt-1 flex items-center rounded-xl border border-gray-300 pl-3 text-sm text-gray-500">
                /product/
                <input
                  className="w-full rounded-r-xl px-1 py-2.5 text-gray-900 focus:outline-none"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                />
              </div>
            </div>
            {(!hasOptions || isFabric) && (
              <div>
                <label className="text-sm font-medium text-gray-700">SKU (optional)</label>
                <input className={inputCls} value={sku} onChange={(e) => setSku(e.target.value)} />
              </div>
            )}
            <div>
              <label className="text-sm font-medium text-gray-700">Low-stock alert at</label>
              <input
                className={inputCls}
                value={lowStockAt}
                onChange={(e) => setLowStockAt(e.target.value)}
                inputMode="numeric"
              />
            </div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
              />
              Feature on the home page
            </label>
          </div>
        )}
      </section>

      {/* Sticky actions */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-white/95 px-4 py-3 backdrop-blur md:left-64">
        <div className="mx-auto flex max-w-3xl items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => router.back()}
            disabled={saving}
            className="mr-auto rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => save(false)}
            disabled={saving || uploading}
            className="rounded-xl border px-4 py-2.5 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50"
          >
            Save draft
          </button>
          <button
            type="button"
            onClick={() => save(true)}
            disabled={saving || uploading}
            className="rounded-xl bg-[#0E3B2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#175443] disabled:opacity-50"
          >
            {saving ? "Saving…" : uploading ? "Uploading photos…" : "Publish"}
          </button>
        </div>
      </div>
    </div>
  );
}
