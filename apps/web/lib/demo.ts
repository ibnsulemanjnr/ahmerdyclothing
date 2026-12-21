// apps/web/lib/demo.ts
// Local presentation helpers: one-click sign-in and photo uploads without cloud keys.
// Active ONLY when DEMO_MODE=true AND the app is not running a production build.

export function isDemoMode() {
  return process.env.NODE_ENV !== "production" && process.env.DEMO_MODE === "true";
}

/** Demo endpoints additionally refuse anything not addressed to this computer. */
export function isDemoRequest(req: Request) {
  if (!isDemoMode()) return false;
  const host = (req.headers.get("host") || "").replace(/:\d+$/, "");
  if (!["localhost", "127.0.0.1", "[::1]"].includes(host)) return false;
  const origin = req.headers.get("origin");
  return !origin || new URL(origin).host === req.headers.get("host");
}

export const DEMO_ADMIN_EMAIL = (
  process.env.SEED_ADMIN_EMAIL || "admin@ahmerdyclothing.com"
).toLowerCase();
export const DEMO_CUSTOMER_EMAIL = "customer@example.com";
