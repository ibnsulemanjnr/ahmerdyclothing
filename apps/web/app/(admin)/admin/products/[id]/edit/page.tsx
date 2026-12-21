"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Alert, Spinner, Button } from "@/components/ui";
import ImageUpload from "@/components/admin/ImageUpload";

type Row = { id?: string; size: string; color: string; price: string; stock: string };
type Form = {
  title: string;
  description: string;
  status: string;
  isFeatured: boolean;
  categoryIds: string[];
  imageUrls: string[];
  variants: Row[];
};

const input = "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5";

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [form, setForm] = useState<Form | null>(null);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [pr, cr] = await Promise.all([
          fetch(`/api/admin/products/${id}`, { cache: "no-store" }),
          fetch("/api/categories", { cache: "no-store" }),
        ]);
        const pj = await pr.json();
        if (!pr.ok) throw new Error(pj.message || "Failed to load product");
        setCategories((await cr.json()).data ?? []);
        const p = pj.product;
        setForm({
          title: p.title,
          description: p.description ?? "",
          status: p.status,
          isFeatured: p.isFeatured,
          categoryIds: p.categories.map((c: { id: string }) => c.id),
          imageUrls: p.images.map((i: { url: string }) => i.url),
          variants: p.variants.map(
            (v: {
              id: string;
              size: string | null;
              color: string | null;
              priceKobo: number;
              inventory: { quantity: string } | null;
            }) => ({
              id: v.id,
              size: v.size ?? "",
              color: v.color ?? "",
              price: String(v.priceKobo / 100),
              stock: String(Number(v.inventory?.quantity ?? 0)),
            }),
          ),
        });
      } catch (e) {
        setError((e as Error).message);
      }
    })();
  }, [id]);

  if (!form) return error ? <Alert variant="error">{error}</Alert> : <Spinner />;

  const set = (patch: Partial<Form>) => setForm((f) => (f ? { ...f, ...patch } : f));
  const setRow = (i: number, patch: Partial<Row>) =>
    set({ variants: form.variants.map((r, n) => (n === i ? { ...r, ...patch } : r)) });

  async function save() {
    if (!form) return;
    setError("");
    if (form.variants.some((v) => !v.price.trim())) return setError("Every option needs a price.");
    setBusy(true);
    const res = await fetch(`/api/admin/products/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(j.message || "Failed to save");
    toast.success("Product saved");
    router.push("/admin/products");
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold">Edit product</h1>
        <Link href="/admin/products" className="text-sm hover:underline">
          ← Products
        </Link>
      </div>
      {error && <Alert variant="error">{error}</Alert>}

      <section className="bg-white p-5 shadow-sm">
        <ImageUpload
          value={form.imageUrls}
          onChange={(imageUrls) => set({ imageUrls })}
          onBusyChange={setUploading}
        />
      </section>

      <section className="space-y-4 bg-white p-5 shadow-sm">
        <label className="block text-sm font-medium">
          Product name
          <input
            className={input}
            value={form.title}
            onChange={(e) => set({ title: e.target.value })}
          />
        </label>
        <label className="block text-sm font-medium">
          Description
          <textarea
            className={input}
            rows={4}
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => {
            const on = form.categoryIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() =>
                  set({
                    categoryIds: on
                      ? form.categoryIds.filter((x) => x !== c.id)
                      : [...form.categoryIds, c.id],
                  })
                }
                className={`rounded-full border px-3 py-1.5 text-sm ${on ? "border-[#0E3B2E] bg-[#0E3B2E] text-white" : "border-gray-300"}`}
              >
                {c.name}
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-semibold">Options, price and stock</h2>
        {form.variants.map((v, i) => (
          <div
            key={v.id ?? i}
            className="grid grid-cols-2 gap-2 border border-gray-200 p-3 sm:grid-cols-[1fr_1fr_1fr_1fr_auto]"
          >
            {(["size", "color", "price", "stock"] as const).map((k) => (
              <label key={k} className="text-xs capitalize text-gray-600">
                {k === "price" ? "Price (₦)" : k}
                <input
                  className={input}
                  value={v[k]}
                  inputMode={k === "price" || k === "stock" ? "decimal" : "text"}
                  onChange={(e) => setRow(i, { [k]: e.target.value })}
                />
              </label>
            ))}
            <button
              type="button"
              aria-label="Remove option"
              disabled={form.variants.length === 1}
              onClick={() => set({ variants: form.variants.filter((_, n) => n !== i) })}
              className="self-end px-3 py-2.5 text-red-700 disabled:opacity-30"
            >
              ✕
            </button>
          </div>
        ))}
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            set({
              variants: [
                ...form.variants,
                { size: "", color: "", price: form.variants[0].price, stock: "0" },
              ],
            })
          }
        >
          + Add option
        </Button>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 shadow-sm">
        <div className="flex gap-4">
          <select
            className="rounded-lg border border-gray-300 px-3 py-2"
            value={form.status}
            onChange={(e) => set({ status: e.target.value })}
          >
            <option value="PUBLISHED">Live in shop</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => set({ isFeatured: e.target.checked })}
            />
            Feature on home page
          </label>
        </div>
        <Button onClick={save} disabled={busy || uploading}>
          {busy ? "Saving…" : uploading ? "Uploading…" : "Save changes"}
        </Button>
      </section>
    </div>
  );
}
