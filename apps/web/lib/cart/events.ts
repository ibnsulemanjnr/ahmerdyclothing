// Fired in the browser whenever the cart changes, so the header badge can refresh.
export const CART_EVENT = "amd:cart";
export function notifyCartChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(CART_EVENT));
}
