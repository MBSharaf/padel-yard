/**
 * One-page checkout: contact → delivery or venue pickup → payment, with a live order summary,
 * promo codes and coupon payment. Guests can check out; coupons need sign-in.
 * The server re-prices the order (POST /shop/orders), the UI only previews totals.
 */
import { html, cx } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { selectors, actions } from "../core/store.js";
import { cart } from "../core/cart.js";
import { navigate } from "../core/router.js";
import { on, disposer, patch } from "../core/dom.js";
import { shopApi, locationsApi } from "../services/api.js";
import { SHIPPING } from "../services/config.js";
import { icon } from "../components/icons.js";
import { toast } from "../components/feedback.js";
import { productImg } from "../components/shop.js";

export const shopError = (e) => {
  const k = `shop.errors.${e?.code}`;
  const msg = t(k);
  toast(msg !== k ? msg : e?.message || t("errors.generic"), { type: "error" });
};

function totals(state) {
  const subtotal = cart.subtotal();
  let shipping = state.method === "pickup" || subtotal >= SHIPPING.freeOver ? 0 : SHIPPING.fee;
  let discount = 0;
  const p = state.promo;
  if (p?.type === "percent") discount = Math.round(subtotal * p.value / 100);
  if (p?.type === "fixed") discount = Math.min(p.value, subtotal);
  if (p?.type === "shipping") shipping = 0;
  return { subtotal, shipping, discount, total: subtotal - discount + shipping };
}

function Summary(state) {
  const tt = totals(state);
  const coupons = state.payment === "coupons";
  return html`
    <h2 class="co2-h">${t("shop.checkout.summary")} <a class="link-chevron" href="#/shop" data-action="cart-open">${t("shop.checkout.edit")}</a></h2>
    <ul class="co2-lines">
      ${cart.lines().map((l) => html`
        <li>
          <span class="co2-img"><img src="${productImg(l.image, 160)}" alt="" /><b>${l.qty}</b></span>
          <span class="co2-name"><strong>${loc(l)}</strong>${l.option ? html`<small>${l.option}</small>` : ""}</span>
          <span class="co2-amt">${coupons ? t("shop.checkout.payInCoupons", { n: l.coupons * l.qty }) : fmt.money(l.price * l.qty)}</span>
        </li>`)}
    </ul>
    ${coupons ? "" : html`
      <form class="co2-promo" id="promo-form">
        ${state.promo
          ? html`<p class="co2-promo__on">${icon("tag", { size: 16 })} ${t("shop.checkout.promoApplied", { code: state.promo.code })} <button type="button" class="link" data-action="promo-remove">${t("shop.checkout.promoRemove")}</button></p>`
          : html`<input class="input" name="code" placeholder="${t("shop.checkout.promoPh")}" aria-label="${t("shop.checkout.promo")}" autocomplete="off" />
                 <button class="btn btn--secondary" type="submit">${t("shop.checkout.apply")}</button>`}
      </form>
      ${state.promo ? "" : html`<p class="co2-hint">${t("shop.checkout.promoHint")}</p>`}`}
    <dl class="co2-totals">
      ${coupons
        ? html`<div class="co2-total"><dt>${t("shop.checkout.total")}</dt><dd>${t("shop.checkout.payInCoupons", { n: cart.coupons() })}</dd></div>`
        : html`
          <div><dt>${t("shop.cart.subtotal")}</dt><dd>${fmt.money(tt.subtotal)}</dd></div>
          ${tt.discount ? html`<div class="is-discount"><dt>${t("shop.checkout.discount")}</dt><dd>- ${fmt.money(tt.discount)}</dd></div>` : ""}
          <div><dt>${t("shop.checkout.shippingFee")}</dt><dd>${tt.shipping ? fmt.money(tt.shipping) : html`<span class="co2-free">${t("shop.checkout.free")}</span>`}</dd></div>
          <div class="co2-total"><dt>${t("shop.checkout.total")}</dt><dd>${fmt.money(tt.total)}</dd></div>`}
    </dl>
    <button class="btn btn--primary btn--lg btn--block co2-place" type="submit" form="checkout" ${state.busy ? html`disabled` : ""}>
      ${state.busy ? t("shop.checkout.placing") : html`${icon("lock", { size: 16 })} ${t("shop.checkout.place", { total: coupons ? t("shop.checkout.payInCoupons", { n: cart.coupons() }) : fmt.money(tt.total) })}`}
    </button>
    <p class="co2-secure">${icon("shield", { size: 14 })} ${t("shop.checkout.secure")}</p>`;
}

const Radio = (name, value, checked, title, text, ic, disabled = false) => html`
  <label class="${cx("co2-radio", { "is-disabled": disabled })}">
    <input type="radio" name="${name}" value="${value}" ${checked ? html`checked` : ""} ${disabled ? html`disabled` : ""} />
    <span class="co2-radio__icon">${icon(ic, { size: 20 })}</span>
    <span class="co2-radio__txt"><strong>${title}</strong><small>${text}</small></span>
    <span class="co2-radio__dot"></span>
  </label>`;

export default {
  title: () => t("shop.checkout.title"),

  async render() {
    if (!cart.count()) {
      return html`<div class="co2-empty">
        <span>${icon("bag", { size: 40 })}</span>
        <h1 tabindex="-1">${t("shop.checkout.emptyTitle")}</h1>
        <p>${t("shop.cart.emptyText")}</p>
        <a class="btn btn--primary btn--lg" href="#/shop">${t("shop.checkout.backToShop")}</a>
      </div>`;
    }
    const locations = await locationsApi.list();
    const user = selectors.user();
    this._s = { method: "delivery", payment: "cod", promo: null, busy: false, locations };
    const have = user?.coupons || 0, need = cart.coupons();
    const couponsOk = user && user.role !== "admin" && have >= need;

    return html`
      <div class="co2">
        <div class="co2-main">
          <h1 class="co2-title" tabindex="-1">${t("shop.checkout.title")}</h1>
          <form id="checkout" class="co2-form" novalidate>
            <section class="co2-step" style="--i:0">
              <h2><span>1</span> ${t("shop.checkout.contact")}</h2>
              <div class="form-grid form-grid--2">
                <label class="field"><span class="field__label">${t("shop.checkout.name")}</span><input class="input" name="name" required autocomplete="name" value="${user ? loc(user) : ""}" /></label>
                <label class="field"><span class="field__label">${t("shop.checkout.phone")}</span><input class="input ltr" name="phone" type="tel" required pattern="01[0-9]{9}" placeholder="01xxxxxxxxx" autocomplete="tel" value="${user?.phone || ""}" /></label>
              </div>
              <label class="field mt-3"><span class="field__label">${t("shop.checkout.email")}</span><input class="input ltr" name="email" type="email" autocomplete="email" value="${user?.email || ""}" /></label>
            </section>

            <section class="co2-step" style="--i:1">
              <h2><span>2</span> ${t("shop.checkout.fulfillment")}</h2>
              <div class="co2-radios co2-radios--2">
                ${Radio("method", "delivery", true, t("shop.checkout.delivery"), t("shop.checkout.deliveryText", { fee: fmt.money(SHIPPING.fee) }), "truck")}
                ${Radio("method", "pickup", false, t("shop.checkout.pickup"), t("shop.checkout.pickupText"), "store")}
              </div>
              <div id="ship-delivery" class="co2-sub">
                <label class="field"><span class="field__label">${t("shop.checkout.area")}</span>
                  <select class="select" name="area" required><option value="">${t("shop.checkout.chooseArea")}</option>${SHIPPING.areas.map((a) => html`<option value="${a}">${t(`shop.checkout.areas.${a}`)}</option>`)}</select></label>
                <label class="field"><span class="field__label">${t("shop.checkout.address")}</span><input class="input" name="address" required placeholder="${t("shop.checkout.addressPh")}" autocomplete="street-address" /></label>
                <label class="field"><span class="field__label">${t("shop.checkout.notes")}</span><input class="input" name="notes" /></label>
              </div>
              <div id="ship-pickup" class="co2-sub" hidden>
                <p class="field__label">${t("shop.checkout.pickupAt")}</p>
                <div class="co2-radios">
                  ${locations.map((l, i) => Radio("locationId", l.id, i === 0, loc(l), loc(l, "area"), "pin"))}
                </div>
              </div>
            </section>

            <section class="co2-step" style="--i:2">
              <h2><span>3</span> ${t("shop.checkout.payment")}</h2>
              <div class="co2-radios">
                ${Radio("payment", "cod", true, t("shop.checkout.pay.cod"), t("shop.checkout.pay.codText"), "cash")}
                ${Radio("payment", "card", false, t("shop.checkout.pay.card"), t("shop.checkout.pay.cardText"), "card")}
                ${Radio("payment", "instapay", false, t("shop.checkout.pay.instapay"), t("shop.checkout.pay.instapayText"), "wallet")}
                ${Radio("payment", "coupons", false, t("shop.checkout.pay.coupons"),
                  !user ? t("shop.checkout.couponsSignIn") : couponsOk ? t("shop.checkout.pay.couponsText", { need, have }) : t("shop.checkout.couponsShort", { n: Math.max(0, need - have) }),
                  "coins", !couponsOk)}
              </div>
            </section>
          </form>
        </div>
        <aside class="co2-aside" id="summary">${Summary(this._s)}</aside>
      </div>`;
  },

  mount(root) {
    const d = disposer();
    const s = this._s;
    if (!s) return d.run;
    const form = root.querySelector("#checkout");
    const summary = root.querySelector("#summary");
    const redraw = () => patch(summary, Summary(s));
    d.add(cart.subscribe(() => { if (s.done) return; if (!cart.count()) navigate("/shop"); else redraw(); }));

    d.add(on(root, "change", "input[name=method]", (_, el) => {
      s.method = el.value;
      root.querySelector("#ship-delivery").hidden = s.method !== "delivery";
      root.querySelector("#ship-pickup").hidden = s.method !== "pickup";
      redraw();
    }));
    d.add(on(root, "change", "input[name=payment]", (_, el) => { s.payment = el.value; redraw(); }));

    d.add(on(root, "submit", "#promo-form", async (e, el) => {
      e.preventDefault();
      const code = el.code.value.trim();
      if (!code) return;
      try {
        s.promo = await shopApi.promo(code, cart.subtotal());
        redraw();
        toast(t("shop.checkout.promoApplied", { code: s.promo.code }));
      } catch (err) { shopError(err); }
    }));
    d.add(on(root, "click", "[data-action=promo-remove]", () => { s.promo = null; redraw(); }));

    d.add(on(root, "submit", "#checkout", async (e) => {
      e.preventDefault();
      // Only validate the fields that are visible for the chosen method.
      const fields = [...form.querySelectorAll("input, select")].filter((f) => !f.closest("[hidden]"));
      const bad = fields.find((f) => !f.checkValidity());
      if (bad) { bad.reportValidity(); bad.focus(); return; }
      const v = Object.fromEntries(new FormData(form));
      s.busy = true; redraw();
      try {
        const res = await shopApi.checkout({
          items: cart.lines().map((l) => ({ productId: l.productId, option: l.option, qty: l.qty })),
          contact: { name: v.name, phone: v.phone, email: v.email },
          fulfillment: s.method === "pickup" ? { method: "pickup", locationId: v.locationId } : { method: "delivery", area: v.area, address: v.address, notes: v.notes },
          payment: s.payment,
          promo: s.payment === "coupons" ? null : s.promo?.code,
        });
        if (res.coupons !== undefined) actions.updateUser({ coupons: res.coupons });
        s.done = true;
        cart.clear();
        navigate(`/orders/${res.order.id}?new=1`);
      } catch (err) {
        s.busy = false; redraw();
        shopError(err);
      }
    }));
    return d.run;
  },
};
