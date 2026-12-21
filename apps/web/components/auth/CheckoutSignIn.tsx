// apps/web/components/auth/CheckoutSignIn.tsx
import GoogleButton from "./GoogleButton";
import EmailLinkForm from "./EmailLinkForm";
import DemoSignIn from "./DemoSignIn";

export default function CheckoutSignIn({ next = "/checkout" }: { next?: string }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-xl font-semibold text-[#1D1B16]">Sign in to place your order</h2>
      <p className="mt-1 text-sm text-gray-600">
        Your cart is saved. Sign in so we can send your order updates and receipt.
      </p>

      <div className="mt-6">
        <GoogleButton next={next} />
      </div>

      <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wide text-gray-400">
        <span className="h-px flex-1 bg-gray-200" />
        or use your email
        <span className="h-px flex-1 bg-gray-200" />
      </div>

      <EmailLinkForm next={next} />
      <DemoSignIn next={next} />
    </div>
  );
}
