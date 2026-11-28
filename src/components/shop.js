/**
 * Store building blocks: product card, price, stars, badges.
 * React migration: <ProductCard>, <Price>, <Stars> components with the same props.
 */
import { html, cx } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { cart } from "../core/cart.js";
import { img } from "../content/media.js";
import { icon } from "./icons.js";

export const productImg = (key, w = 700) => img(key, w);
export const salePct = (p) => (p.compareAt > p.price ? Math.round((1 - p.price / p.compareAt) * 100) : 0);
export const optionName = (p) => (p.options ? Object.keys(p.options)[0] : null);
export const optionValues = (p) => (p.options ? Object.values(p.options)[0] : []);

export function Price(p, { size = "" } = {}) {
  const pct = salePct(p);
  return html`<p class="${cx("price", size && `price--${size}`)}">
    <strong>${fmt.money(p.price)}</strong>
    ${pct ? html`<s>${fmt.money(p.compareAt)}</s>` : ""}
  </p>`;
}

export function Stars(rating, reviews) {
  const pct = Math.max(0, Math.min(100, (rating / 5) * 100));
  return html`<span class="stars" aria-label="${`${rating} / 5`}">
    <span class="stars__track" style="${"--pct:" + pct + "%"}">★★★★★</span>
    ${reviews != null ? html`<span class="stars__n">${rating} · ${t("shop.reviews", { n: reviews })}</span>` : ""}
  </span>`;
}

export function Badges(p) {
  const pct = salePct(p);
  return html`<div class="pbadges">
    ${p.stock <= 0 ? html`<span class="pbadge pbadge--out">${t("shop.badge.soldOut")}</span>` : ""}
    ${p.stock > 0 && pct ? html`<span class="pbadge pbadge--sale">${t("shop.badge.sale", { n: pct })}</span>` : ""}
    ${p.stock > 0 && p.isNew ? html`<span class="pbadge pbadge--new">${t("shop.badge.new")}</span>` : ""}
    ${p.stock > 0 && p.stock <= 5 ? html`<span class="pbadge pbadge--low">${t("shop.badge.low", { n: p.stock })}</span>` : ""}
  </div>`;
}

export function WishButton(p, extra = "") {
  const on = cart.wished(p.id);
  return html`<button class="${cx("wish", extra, { "is-on": on })}" data-action="wish" data-id="${p.id}" aria-pressed="${String(on)}" aria-label="${on ? t("shop.wishRemove") : t("shop.wishAdd")}">${icon("heart", { size: 18 })}</button>`;
}

/** Product tile. Hover swaps to the second photo and reveals quick-add (sizes when the product has options). */
export function ProductCard(p, i = 0) {
  const href = "#/shop/" + p.id;
  const opt = optionName(p);
  const out = p.stock <= 0;
  return html`
    <article class="${cx("pcard", { "is-out": out })}" style="${"--i:" + Math.min(i, 12)}">
      <div class="pcard__media">
        <a href="${href}" class="pcard__link" aria-label="${loc(p)}">
          <img class="pcard__img" src="${productImg(p.images[0], 600)}" alt="${loc(p)}" loading="lazy" />
          ${p.images[1] ? html`<img class="pcard__img pcard__img--alt" src="${productImg(p.images[1], 600)}" alt="" loading="lazy" />` : ""}
        </a>
        ${Badges(p)}
        ${WishButton(p, "pcard__wish")}
        ${out ? "" : opt
          ? html`<div class="pcard__quick pcard__quick--opts">
              <span class="pcard__quick-label">${t("shop.quickAdd")} · ${t(`shop.option.${opt}`)}</span>
              <div>${optionValues(p).map((v) => html`<button data-action="quick-add" data-id="${p.id}" data-option="${v}">${v}</button>`)}</div>
            </div>`
          : html`<button class="pcard__quick" data-action="quick-add" data-id="${p.id}">${icon("bag", { size: 16 })} ${t("shop.quickAdd")}</button>`}
      </div>
      <div class="pcard__body">
        <p class="pcard__cat">${t(`shop.cat.${p.category}`)}</p>
        <h3 class="pcard__name"><a href="${href}">${loc(p)}</a></h3>
        ${Stars(p.rating)}
        ${Price(p)}
      </div>
    </article>`;
}
