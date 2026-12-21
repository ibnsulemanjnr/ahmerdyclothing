// apps/web/components/store/Navbar.tsx
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import BrandLogo from "@/components/brand/BrandLogo";
import { CART_EVENT } from "@/lib/cart/events";

type Me = { role: "CUSTOMER" | "ADMIN" } | null;

const LINKS = [
  { href: "/shop", label: "Shop all" },
  { href: "/shop/ready-made", label: "Ready-to-wear" },
  { href: "/shop/fabrics", label: "Fabrics" },
  { href: "/shop/caps", label: "Caps" },
  { href: "/shop/shoes", label: "Footwear" },
  { href: "/about", label: "Our story" },
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [me, setMe] = useState<Me>(null);
  const [loaded, setLoaded] = useState(false);
  const [count, setCount] = useState(0);

  const loadCount = useCallback(async () => {
    try {
      const res = await fetch("/api/cart/items", { cache: "no-store", credentials: "include" });
      const json = await res.json();
      setCount(json?.ok ? json.data.items.length : 0);
    } catch {
      setCount(0);
    }
  }, []);

  useEffect(() => {
    setOpen(false);
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store", credentials: "include" });
        setMe((await res.json()).user);
      } catch {
        setMe(null);
      } finally {
        setLoaded(true);
      }
    })();
    void loadCount();
  }, [pathname, loadCount]);

  useEffect(() => {
    window.addEventListener(CART_EVENT, loadCount);
    return () => window.removeEventListener(CART_EVENT, loadCount);
  }, [loadCount]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" }).catch(() => null);
    setMe(null);
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  const account = !loaded ? null : me ? (
    <>
      {me.role === "ADMIN" && (
        <Link href="/admin" className="font-medium text-[#B5893C] hover:underline">
          Admin
        </Link>
      )}
      <Link href="/account" className="hover:text-[#B5893C]">
        Account
      </Link>
      <button onClick={logout} className="hover:text-[#B5893C]">
        Sign out
      </button>
    </>
  ) : (
    <Link href="/auth/login" className="hover:text-[#B5893C]">
      Sign in
    </Link>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-[#E7DFCF] bg-[#FAF6EE]/95 backdrop-blur">
      <p className="bg-[#0E3B2E] px-4 py-2 text-center text-[0.68rem] uppercase tracking-[0.3em] text-[#FAF6EE]">
        Nationwide delivery · Pay on delivery available
      </p>

      <div className="mx-auto grid h-20 max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center">
          <button
            onClick={() => setOpen((v) => !v)}
            className="-ml-2 p-2 lg:hidden"
            aria-label="Menu"
            aria-expanded={open}
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeWidth={1.5}
                d={open ? "M6 18L18 6M6 6l12 12" : "M3 7h18M3 12h18M3 17h12"}
              />
            </svg>
          </button>
          <span className="hidden text-xs uppercase tracking-[0.25em] text-gray-500 lg:block">
            Est. Nigeria
          </span>
        </div>

        <BrandLogo size={38} />

        <div className="flex items-center justify-end gap-5 text-sm">
          <div className="hidden items-center gap-5 lg:flex">{account}</div>
          <Link href="/cart" className="relative p-2" aria-label={`Bag, ${count} items`}>
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeWidth={1.5} d="M5 8h14l-1 12H6L5 8zm4 0V6a3 3 0 016 0v2" />
            </svg>
            {count > 0 && (
              <span className="absolute -right-0.5 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#B5893C] px-1 text-[0.65rem] font-semibold text-white">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>

      <nav className="hidden border-t border-[#E7DFCF] lg:block">
        <ul className="mx-auto flex max-w-7xl justify-center gap-10 px-8 py-3 text-xs uppercase tracking-[0.22em]">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className={`border-b pb-1 transition ${
                  pathname === l.href
                    ? "border-[#B5893C]"
                    : "border-transparent hover:border-[#B5893C]"
                }`}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {open && (
        <nav className="border-t border-[#E7DFCF] bg-[#FAF6EE] px-6 py-4 lg:hidden">
          <ul className="space-y-4 text-sm uppercase tracking-[0.2em]">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setOpen(false)}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex gap-6 border-t border-[#E7DFCF] pt-4 text-sm">{account}</div>
        </nav>
      )}
    </header>
  );
}
