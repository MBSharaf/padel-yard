import { html, cx } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { selectors, actions } from "../core/store.js";
import { navigate } from "../core/router.js";
import { on, disposer, patch } from "../core/dom.js";
import { shopApi } from "../services/api.js";
import { icon } from "../components/icons.js";
import { PageHero } from "../components/ui.js";
import { img } from "../content/media.js";
import { openModal, toast, toastError } from "../components/feedback.js";

const PRODUCT_PHOTO = { sh5: "racketBall", sh6: "ball", sh8: "rackets", sh7: "orange" };
const ProductArt = (p) => PRODUCT_PHOTO[p.id]
  ? html`<div class="product__art" style="${`--tone:${p.tone}`}"><img src="${img(PRODUCT_PHOTO[p.id], 600)}" alt="${loc(p)}" loading="lazy" /></div>`
  : html`<div class="product__art" style="${`--tone:${p.tone}`}">${icon(p.category === "apparel" ? "bag" : "racket", { size: 56 })}</div>`;

function Grid(products, cat) {
  return html`<div class="grid grid--4">
    ${products.filter((p) => cat === "all" || p.category === cat).map((p) => html`
      <article class="card product">
        ${ProductArt(p)}
        <h3 class="card__title mt-4">${loc(p)}</h3>
        <div class="row row--between mt-2">
          <strong>${fmt.money(p.price)}</strong>
          <span class="badge badge--accent">${icon("coins", { size: 12 })} ${p.coupons}</span>
        </div>
        <button class="btn btn--secondary btn--block mt-4" data-action="buy" data-id="${p.id}">${t("shop.order")}</button>
      </article>`)}
  </div>`;
}

export default {
  title: () => t("nav.shop"),

  async render() {
    const products = await shopApi.products();
    this._products = products;
    const user = selectors.user();
    return html`
      ${PageHero({ image: img("gear", 2000), title: t("shop.title"), subtitle: t("shop.subtitle") })}
      ${user && user.role !== "admin" ? html`
        <div class="card card--accent row row--between">
          <div class="row">${icon("coins")}<div><p class="text-sm muted">${t("shop.balance")}</p><p style="font-size:var(--fs-2xl);font-weight:700" id="balance">${user.coupons}</p></div></div>
          <p class="text-sm muted" style="max-width:420px">${t("shop.earnHint")}</p>
        </div>` : html`<div class="notice">${icon("info")} ${t("shop.signInHint")}</div>`}
      <div class="chips mt-6">
        ${["all", "apparel", "gear"].map((c, i) => html`<button class="${cx("chip", { "is-active": i === 0 })}" data-action="cat" data-value="${c}">${t(`shop.cat.${c}`)}</button>`)}
      </div>
      <div id="grid" class="mt-4">${Grid(products, "all")}</div>`;
  },

  mount(root) {
    const d = disposer();
    d.add(on(root, "click", "[data-action=cat]", (_, el) => {
      root.querySelectorAll("[data-action=cat]").forEach((c) => c.classList.toggle("is-active", c === el));
      patch(root.querySelector("#grid"), Grid(this._products, el.dataset.value));
    }));
    d.add(on(root, "click", "[data-action=buy]", (_, el) => {
      if (!selectors.isAuthed()) return navigate("/sign-in?next=%2Fshop");
      openOrder(this._products.find((p) => p.id === el.dataset.id), root);
    }));
    return d.run;
  },
};

function openOrder(p, pageRoot) {
  const user = selectors.user();
  const canCoupons = user.coupons >= p.coupons;
  openModal({
    title: loc(p),
    body: html`
      <form id="order" class="stack">
        ${ProductArt(p)}
        ${p.sizes ? html`
          <fieldset class="fieldset"><legend class="field__label">${t("shop.size")}</legend>
            <div class="row">${p.sizes.map((s, i) => html`<label class="size"><input type="radio" name="size" value="${s}" ${i === 1 || p.sizes.length === 1 ? html`checked` : ""} /><span>${s}</span></label>`)}</div>
          </fieldset>` : ""}
        <fieldset class="fieldset"><legend class="field__label">${t("shop.payWith")}</legend>
          <label class="radio-card"><input type="radio" name="payWith" value="coupons" ${canCoupons ? html`checked` : html`disabled`} />${icon("coins")}
            <span><strong>${t("shop.coupons", { n: p.coupons })}</strong><span class="text-xs muted" style="display:block">${canCoupons ? t("shop.youHave", { n: user.coupons }) : t("shop.notEnough", { n: p.coupons - user.coupons })}</span></span></label>
          <label class="radio-card"><input type="radio" name="payWith" value="cash" ${canCoupons ? "" : html`checked`} />${icon("cash")}
            <span><strong>${fmt.money(p.price)}</strong><span class="text-xs muted" style="display:block">${t("shop.payAtPickup")}</span></span></label>
        </fieldset>
        <button class="btn btn--primary btn--block" type="submit">${t("shop.confirm")}</button>
      </form>`,
    onMount(panel, close) {
      panel.querySelector("#order").addEventListener("submit", async (e) => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(e.target));
        try {
          const res = await shopApi.order({ productId: p.id, size: v.size, payWith: v.payWith });
          actions.updateUser({ coupons: res.coupons });
          close();
          toast(t("shop.ordered"));
        } catch (err) { toastError(err); }
      });
    },
  });
}
