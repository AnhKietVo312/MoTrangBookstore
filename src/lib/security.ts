import type { CartItem } from "@/types/bookstore";

/**
 * Prevent Open Redirect vulnerabilities after OAuth or Email login.
 * Only allows relative same-origin paths starting with a single "/".
 */
export function safeRedirectPath(raw: string | null | undefined, fallback = "/"): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  return trimmed;
}

/**
 * Merge guest cart items (localStorage) with an existing user cart cleanly
 * without losing quantities and respecting max stock when provided.
 */
export function mergeCartItems(
  guestCart: CartItem[],
  userCart: CartItem[],
  maxStockByBookId?: Record<string, number>
): CartItem[] {
  const map = new Map<string, number>();

  for (const item of [...userCart, ...guestCart]) {
    if (!item.bookId || item.quantity <= 0) continue;
    const nextQty = (map.get(item.bookId) ?? 0) + item.quantity;
    const cap = maxStockByBookId?.[item.bookId];
    map.set(item.bookId, typeof cap === "number" && cap > 0 ? Math.min(cap, nextQty) : nextQty);
  }

  return Array.from(map.entries()).map(([bookId, quantity]) => ({ bookId, quantity }));
}
