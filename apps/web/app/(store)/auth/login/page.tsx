// apps/web/app/(store)/auth/login/page.tsx
import GoogleButton from "@/components/auth/GoogleButton";
import DemoSignIn from "@/components/auth/DemoSignIn";
import { safeNextPath } from "@/lib/auth/redirect";
import { BRAND } from "@/lib/brand";

export const metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  google_not_configured: "Google sign-in switches on once the store's Google keys are added.",
  google_cancelled: "Google sign-in was cancelled.",
  google_state: "Your sign-in session expired. Please try again.",
  google_unverified: "Your Google email address isn't verified.",
  google_failed: "We couldn't sign you in with Google. Please try again.",
  account_disabled: "This account has been disabled. Please contact support.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const next = safeNextPath(sp.next, "");
  const error = sp.error ? (ERRORS[sp.error] ?? "Sign-in failed. Please try again.") : "";

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BRAND.logoMark}
            alt={BRAND.name}
            width={80}
            height={80}
            className="mx-auto mb-6 rounded-2xl shadow-xl"
          />
          <h1 className="mb-3 text-3xl font-bold text-[#1D1B16] sm:text-4xl">Welcome</h1>
          <p className="text-lg text-gray-600">Sign in to {BRAND.name}</p>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-8 shadow-xl">
          {error && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <GoogleButton next={next || undefined} />
          <DemoSignIn next={next || undefined} />

          <p className="mt-6 text-center text-sm text-gray-500">
            New here? Signing in with Google creates your account automatically. You can also browse
            and add to cart without signing in.
          </p>
        </div>
      </div>
    </div>
  );
}
