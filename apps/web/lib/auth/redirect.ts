// apps/web/lib/auth/redirect.ts

/** Only allow same-site relative paths (prevents open redirects). */
export function safeNextPath(next: string | null | undefined, fallback = "/"): string {
  if (!next) return fallback;
  const v = next.trim();
  if (!v.startsWith("/") || v.startsWith("//") || v.startsWith("/\\")) return fallback;
  if (v.length > 300) return fallback;
  return v;
}
