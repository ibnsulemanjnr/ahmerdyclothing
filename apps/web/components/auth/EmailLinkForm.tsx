// apps/web/components/auth/EmailLinkForm.tsx
"use client";

import { useState } from "react";

type Props = { next?: string };

export default function EmailLinkForm({ next = "/checkout" }: Props) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const [demoLink, setDemoLink] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setState("sending");
    try {
      const res = await fetch("/api/auth/email/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), next }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        demoLink?: string;
      };
      if (!res.ok || !data.ok) throw new Error(data.error || "Could not send the link");
      setDemoLink(data.demoLink ?? "");
      setState("sent");
    } catch (err) {
      setError((err as Error).message);
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
        <p className="font-semibold">Check your inbox</p>
        <p className="mt-1">
          We sent a sign-in link to <span className="font-medium">{email}</span>. Open it on this
          device to continue your order. It expires in 20 minutes.
        </p>
        {demoLink && (
          <a href={demoLink} className="mt-3 block font-semibold text-[#0E3B2E] underline">
            Presentation mode: open the sign-in link here →
          </a>
        )}
        <button
          type="button"
          onClick={() => setState("idle")}
          className="mt-3 font-semibold text-[#0E3B2E] hover:underline"
        >
          Use a different email
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label htmlFor="signin-email" className="block text-sm font-medium text-gray-700">
        Email address
      </label>
      <input
        id="signin-email"
        type="email"
        required
        autoComplete="email"
        inputMode="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        className="w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-[#0E3B2E] focus:outline-none focus:ring-2 focus:ring-[#0E3B2E]/30"
      />
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button
        type="submit"
        disabled={state === "sending"}
        className="w-full rounded-xl bg-[#0E3B2E] px-4 py-3 font-semibold text-white transition hover:bg-[#175443] disabled:opacity-60"
      >
        {state === "sending" ? "Sending link..." : "Email me a sign-in link"}
      </button>
      <p className="text-xs text-gray-500">
        No password needed. We&apos;ll email you a one-time link.
      </p>
    </form>
  );
}
