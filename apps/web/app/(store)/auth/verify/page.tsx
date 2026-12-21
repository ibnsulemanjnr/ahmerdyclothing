// apps/web/app/(store)/auth/verify/page.tsx
// Landing page for the emailed sign-in link. The user confirms with one tap so that
// email security scanners that pre-open links can't use up the one-time token.
"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BRAND } from "@/lib/brand";

function VerifyInner() {
  const token = useSearchParams().get("token") || "";
  const [state, setState] = useState<"idle" | "working" | "error">("idle");
  const [error, setError] = useState("");

  async function confirm() {
    setState("working");
    setError("");
    try {
      const res = await fetch("/api/auth/email/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ token }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        next?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) throw new Error(data.error || "Sign-in failed");
      window.location.replace(data.next || "/checkout");
    } catch (e) {
      setError((e as Error).message);
      setState("error");
    }
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={BRAND.logoMark}
          alt={BRAND.name}
          width={64}
          height={64}
          className="mx-auto mb-5 rounded-xl"
        />
        <h1 className="text-2xl font-bold text-[#1D1B16]">Finish signing in</h1>

        {!token ? (
          <p className="mt-3 text-gray-600">
            This sign-in link is incomplete. Please request a new one.
          </p>
        ) : state === "error" ? (
          <>
            <p className="mt-3 text-red-700">{error}</p>
            <Link
              href="/checkout"
              className="mt-6 inline-block font-semibold text-[#0E3B2E] hover:underline"
            >
              Request a new link
            </Link>
          </>
        ) : (
          <>
            <p className="mt-3 text-gray-600">
              Tap below to sign in to {BRAND.name} and continue your order.
            </p>
            <button
              onClick={confirm}
              disabled={state === "working"}
              className="mt-6 w-full rounded-xl bg-[#0E3B2E] px-4 py-3 font-semibold text-white transition hover:bg-[#175443] disabled:opacity-60"
            >
              {state === "working" ? "Signing in..." : "Sign in and continue"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={null}>
      <VerifyInner />
    </Suspense>
  );
}
