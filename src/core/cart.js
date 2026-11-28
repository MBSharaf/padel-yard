/**
 * Cart + wishlist (client state, persisted in localStorage like a Shopify cart cookie).
 * Lines keep a small snapshot (name, price, image) so the drawer renders without a request;
 * the server re-prices everything at checkout.
 *
 * React migration: a Zustand store with the same actions (add, setQty, remove, clear, toggleWish).
 */
const CART_KEY = "py.cart.v1";
const WISH_KEY = "py.wish.v1";
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

let lines = read(CART_KEY, []);
let wish = read(WISH_KEY, []);
const listeners = new Set();
const emit = (change) => {
  localStorage.setItem(CART_KEY, JSON.stringify(lines));
  localStorage.setItem(WISH_KEY, JSON.stringify(wish));
  listeners.forEach((l) => l(change));
};
const keyOf = (productId, option) => `${productId}::${option || ""}`;

export const cart = {
  lines: () => lines,
  count: () => lines.reduce((s, l) => s + l.qty, 0),
  subtotal: () => lines.reduce((s, l) => s + l.price * l.qty, 0),
  coupons: () => lines.reduce((s, l) => s + l.coupons * l.qty, 0),

  /** @param p product DTO, option e.g. "M" or "365g", qty */
  add(p, option = null, qty = 1) {
    const key = keyOf(p.id, option);
    const line = lines.find((l) => l.key === key);
    const max = Math.max(1, Math.min(10, p.stock ?? 10));
    if (line) line.qty = Math.min(max, line.qty + qty);
    else lines = [...lines, { key, productId: p.id, option, qty: Math.min(max, qty), max, name: p.name, nameAr: p.nameAr, price: p.price, coupons: p.coupons, image: p.images[0] }];
    emit({ type: "add", key });
  },
  setQty(key, qty) {
    const line = lines.find((l) => l.key === key);
    if (!line) return;
    if (qty <= 0) return cart.remove(key);
    line.qty = Math.min(line.max || 10, qty);
    emit({ type: "qty", key });
  },
  remove(key) { lines = lines.filter((l) => l.key !== key); emit({ type: "remove", key }); },
  clear() { lines = []; emit({ type: "clear" }); },

  wished: (id) => wish.includes(id),
  wishlist: () => wish,
  toggleWish(id) { wish = wish.includes(id) ? wish.filter((x) => x !== id) : [...wish, id]; emit({ type: "wish", id }); return wish.includes(id); },

  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};

// Keep tabs in sync.
window.addEventListener("storage", (e) => {
  if (e.key === CART_KEY) lines = read(CART_KEY, []);
  else if (e.key === WISH_KEY) wish = read(WISH_KEY, []);
  else return;
  listeners.forEach((l) => l({ type: "sync" }));
});
