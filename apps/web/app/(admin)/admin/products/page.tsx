// apps/web/app/(admin)/admin/products/page.tsx
"use client";

import { humanize } from "@/lib/utils/label";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Spinner, Alert, Modal } from "@/components/ui";
import { DataTable } from "@/components/admin";
import SharePanel from "@/components/admin/SharePanel";

interface Product {
  id: string;
  title: string;
  slug: string;
  type: string;
  status: string;
  description?: string | null;
  basePriceKobo?: number | null;
  variants?: { priceKobo: number }[];
  images?: { url: string; isPrimary?: boolean }[];
}

function priceKoboOf(row: Product) {
  const v = row.variants?.[0]?.priceKobo;
  return typeof v === "number" ? v : Number(row.basePriceKobo ?? 0) || 0;
}

function coverOf(row: Product) {
  return row.images?.find((i) => i.isPrimary)?.url ?? row.images?.[0]?.url ?? null;
}

type UnknownRecord = Record<string, unknown>;

function isRecord(v: unknown): v is UnknownRecord {
  return typeof v === "object" && v !== null;
}

function normalizeProductsPayload(payload: unknown): Product[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload as Product[];

  if (isRecord(payload)) {
    const results = payload["results"];
    if (Array.isArray(results)) return results as Product[];

    const data = payload["data"];
    if (Array.isArray(data)) return data as Product[];
  }

  return [];
}

function extractErrorMessage(payload: unknown): string | null {
  if (!payload) return null;

  if (isRecord(payload)) {
    const msg = payload["message"];
    if (typeof msg === "string" && msg.trim()) return msg;

    // common API patterns
    const detail = payload["detail"];
    if (typeof detail === "string" && detail.trim()) return detail;

    const error = payload["error"];
    if (typeof error === "string" && error.trim()) return error;
  }

  return null;
}

export default function AdminProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sharing, setSharing] = useState<Product | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedCopied, setFeedCopied] = useState(false);

  const feedUrl = `${process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || (typeof window !== "undefined" ? window.location.origin : "")}/feeds/meta-catalog.xml`;

  async function setStatus(row: Product, status: "PUBLISHED" | "DRAFT") {
    setBusyId(row.id);
    try {
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id, status }),
      });
      if (!res.ok)
        throw new Error(extractErrorMessage(await res.json().catch(() => null)) || "Update failed");
      setProducts((prev) => prev.map((p) => (p.id === row.id ? { ...p, status } : p)));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function loadProducts() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/products", {
        cache: "no-store",
        credentials: "include",
      });

      if (res.status === 401 || res.status === 403) {
        setError("Unauthorized. Please login as admin.");
        setProducts([]);
        return;
      }

      const raw: unknown = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(extractErrorMessage(raw) || "Failed to load products");
      }

      setProducts(normalizeProductsPayload(raw));
    } catch (err) {
      setError(
        (err as Error)?.message ||
          "Database connection error. Please check your .env file and run migrations.",
      );
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#1D1B16]">Products</h1>
          <p className="text-gray-600 mt-1">Manage your product catalog</p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={loadProducts}>
            Refresh
          </Button>
          <Button onClick={() => router.push("/admin/products/new")}>Add Product</Button>
        </div>
      </div>

      {error && (
        <Alert variant="error">
          <strong>Error:</strong> {error}
          <div className="mt-2 text-sm">
            Check that the database is running, then run{" "}
            <code className="bg-black/10 px-2 py-1 rounded">npm run setup:local</code>
          </div>
        </Alert>
      )}

      <div className="rounded-lg bg-white p-4 shadow sm:flex sm:items-center sm:justify-between sm:gap-4">
        <div>
          <p className="font-semibold text-[#1D1B16]">Facebook &amp; Instagram catalog feed</p>
          <p className="text-sm text-gray-600">
            Add this URL in Meta Commerce Manager (Data sources → Data feed → Scheduled) to run
            catalog ads on your live products.
          </p>
          <p className="mt-1 break-all font-mono text-xs text-gray-500">{feedUrl}</p>
        </div>
        <Button
          variant="outline"
          className="mt-3 shrink-0 sm:mt-0"
          onClick={async () => {
            await navigator.clipboard.writeText(feedUrl).catch(() => undefined);
            setFeedCopied(true);
            setTimeout(() => setFeedCopied(false), 2000);
          }}
        >
          {feedCopied ? "Copied ✓" : "Copy feed URL"}
        </Button>
      </div>

      <Modal
        isOpen={!!sharing}
        onClose={() => setSharing(null)}
        title={sharing ? `Share: ${sharing.title}` : ""}
        size="lg"
      >
        {sharing && (
          <SharePanel
            product={{
              title: sharing.title,
              slug: sharing.slug,
              priceKobo: priceKoboOf(sharing),
              description: sharing.description,
              imageUrl: coverOf(sharing),
            }}
          />
        )}
      </Modal>

      <div className="bg-white rounded-lg shadow">
        <DataTable
          columns={[
            {
              key: "title",
              label: "Product",
              render: (row: Product) => {
                const cover = coverOf(row);
                return (
                  <div className="flex items-center gap-3">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cover}
                        alt=""
                        className="h-12 w-12 rounded-lg object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-lg bg-gray-100" />
                    )}
                    <span className="font-medium">{row.title}</span>
                  </div>
                );
              },
            },
            { key: "type", label: "Type", render: (row: Product) => humanize(row.type) },
            {
              key: "status",
              label: "Status",
              render: (row: Product) => (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    row.status === "PUBLISHED"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {row.status === "PUBLISHED"
                    ? "Live"
                    : row.status === "DRAFT"
                      ? "Draft"
                      : "Archived"}
                </span>
              ),
            },
            {
              key: "price",
              label: "Price",
              render: (row: Product) => `₦${(priceKoboOf(row) / 100).toLocaleString()}`,
            },
            {
              key: "actions",
              label: "",
              render: (row: Product) => (
                <div className="flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => router.push(`/admin/products/${row.id}/edit`)}
                  >
                    Edit
                  </Button>
                  {row.status === "PUBLISHED" ? (
                    <>
                      <Button size="sm" onClick={() => setSharing(row)}>
                        Share
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === row.id}
                        onClick={() => setStatus(row, "DRAFT")}
                      >
                        Unpublish
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === row.id}
                      onClick={() => setStatus(row, "PUBLISHED")}
                    >
                      Publish
                    </Button>
                  )}
                </div>
              ),
            },
          ]}
          data={products}
        />
      </div>
    </div>
  );
}
