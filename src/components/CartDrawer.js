/**
 * Slide-in cart drawer (Shopify-style). Lives outside the router outlet so it survives navigation.
 * Opens with any [data-action=cart-open] or after an item is added; Esc / scrim / × close it.
 * React migration: <CartDrawer/> rendered once in the layout, state from the cart store.
 */
import { html } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { cart } from "../core/cart.js";
import { navigate } from "../core/router.js";
import { SHIPPING } from "../services/config.js";
import { icon } from "./icons.js";
import { productImg } from "./shop.js";

let root = null;
let lastFocus = null;

function Body() {
  const lines = cart.lines();
  const sub = cart.subtotal();
  const left = Math.max(0, SHIPPING.freeOver - sub);
  const pct = Math.min(100, (sub / SHIPPING.freeOver) * 100);
  return html`
    <header class="cdrawer__head">
      <h2>${t("shop.cart.title")} <span class="cdrawer__count">${cart.count()}</span></h2>
      <button class="icon-btn" data-action="cart-close" aria-label="${t("common.close")}">${icon("x")}</button>
    </header>
    ${lines.length ? html`
      <div class="cdrawer__ship">
        <p>${left > 0 ? html`${icon("truck", { size: 16 })} ${t("shop.cart.freeLeft", { amount: fmt.money(left) })}` : html`${icon("check", { size: 16 })} ${t("shop.cart.freeDone")}`}</p>
        <span class="cdrawer__bar"><span style="${"width:" + pct + "%"}"></span></span>
      </div>
      <ul class="cdrawer__lines">
        ${lines.map((l) => html`
          <li class="cline" data-key="${l.key}">
            <a class="cline__img" href="${"#/shop/" + l.productId}" data-action="cart-close"><img src="${productImg(l.image, 200)}" alt="" /></a>
            <div class="cline__info">
              <a class="cline__name" href="${"#/shop/" + l.productId}" data-action="cart-close">${loc(l)}</a>
              ${l.option ? html`<p class="cline__opt">${l.option}</p>` : ""}
              <div class="cline__row">
                <div class="qty" role="group" aria-label="${t("shop.qty")}">
                  <button data-action="cart-qty" data-key="${l.key}" data-delta="-1" aria-label="-">${icon(l.qty > 1 ? "minus" : "trash", { size: 14 })}</button>
                  <span>${l.qty}</span>
                  <button data-action="cart-qty" data-key="${l.key}" data-delta="1" aria-label="+" ${l.qty >= (l.max || 10) ? html`disabled` : ""}>${icon("plus", { size: 14 })}</button>
                </div>
                <strong>${fmt.money(l.price * l.qty)}</strong>
              </div>
            </div>
          </li>`)}
      </ul>
      <footer class="cdrawer__foot">
        <div class="cdrawer__sub"><span>${t("shop.cart.subtotal")}</span><strong>${fmt.money(sub)}</strong></div>
        <p class="cdrawer__note">${t("shop.cart.note")}</p>
        <button class="btn btn--primary btn--lg btn--block" data-action="cart-checkout">${icon("lock", { size: 16 })} ${t("shop.cart.checkout")}</button>
        <button class="btn btn--ghost btn--block" data-action="cart-close">${t("shop.cart.continue")}</button>
      </footer>` : html`
      <div class="cdrawer__empty">
        <span class="cdrawer__empty-icon">${icon("bag", { size: 34 })}</span>
        <h3>${t("shop.cart.empty")}</h3>
        <p>${t("shop.cart.emptyText")}</p>
        <a class="btn btn--primary" href="#/shop" data-action="cart-close">${t("shop.cart.continue")}</a>
      </div>`}`;
}

function render() {
  if (!root) return;
  root.querySelector(".cdrawer__panel").innerHTML = String(Body());
  document.querySelectorAll("[data-cart-count]").forEach((el) => {
    const n = cart.count();
    el.textContent = n;
    el.hidden = n === 0;
  });
}

export function openCart() {
  if (!root) return;
  lastFocus = document.activeElement;
  root.classList.add("is-open");
  root.setAttribute("aria-hidden", "false");
  document.body.classList.add("cart-open");
  setTimeout(() => root.querySelector(".cdrawer__head .icon-btn")?.focus(), 50);
}
export function closeCart() {
  if (!root?.classList.contains("is-open")) return;
  root.classList.remove("is-open");
  root.setAttribute("aria-hidden", "true");
  document.body.classList.remove("cart-open");
  lastFocus?.focus?.();
}

/** Call once at startup. */
export function mountCartDrawer() {
  root = document.createElement("div");
  root.className = "cdrawer";
  root.setAttribute("aria-hidden", "true");
  root.innerHTML = `<div class="cdrawer__scrim" data-action="cart-close"></div><aside class="cdrawer__panel" role="dialog" aria-modal="true"></aside>`;
  document.body.appendChild(root);
  render();

  cart.subscribe((change) => {
    render();
    if (change.type === "add") {
      openCart();
      document.querySelectorAll("[data-cart-count]").forEach((el) => { el.classList.remove("is-bump"); void el.offsetWidth; el.classList.add("is-bump"); });
    }
  });
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const a = el.dataset.action;
    if (a === "cart-open") { e.preventDefault(); openCart(); }
    if (a === "cart-close") closeCart();
    if (a === "cart-qty") {
      const line = cart.lines().find((l) => l.key === el.dataset.key);
      if (line) cart.setQty(line.key, line.qty + Number(el.dataset.delta));
    }
    if (a === "cart-checkout") { closeCart(); navigate("/checkout"); }
  });
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeCart());
}

/** Re-render labels after a language change. */
export const refreshCart = render;
