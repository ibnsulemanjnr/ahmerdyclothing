// Shown only in local demo mode (the API reports whether it is enabled).
"use client";

import { useEffect, useState } from "react";

export default function DemoSignIn({ next }: { next?: string }) {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/demo/login", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => setEnabled(Boolean(j.enabled)))
      .catch(() => setEnabled(false));
  }, []);

  if (!enabled) return null;

  async function go(as: "admin" | "customer") {
    setBusy(as);
    setError("");
    const res = await fetch("/api/demo/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ as, next }),
    });
    const j = await res.json().catch(() => ({}));
    if (j.ok) window.location.assign(j.next);
    else {
      setError(j.error || "Demo sign-in failed");
      setBusy("");
    }
  }

  return (
    <div className="mt-6 border border-dashed border-[#B5893C] bg-[#B5893C]/5 p-4">
      <p className="eyebrow">Presentation mode · this computer only</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {(["customer", "admin"] as const).map((as) => (
          <button
            key={as}
            type="button"
            disabled={!!busy}
            onClick={() => go(as)}
            className="border border-[#0E3B2E] px-3 py-2.5 text-sm font-medium text-[#0E3B2E] hover:bg-[#0E3B2E] hover:text-white disabled:opacity-50"
          >
            {busy === as
              ? "Signing in…"
              : as === "admin"
                ? "Enter as store owner"
                : "Enter as customer"}
          </button>
        ))}
      </div>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
