/**
 * Product page: gallery with hover zoom + thumbnails, options, quantity, add to cart / buy now,
 * wishlist, delivery perks, accordions (details, specs, delivery), related products,
 * sticky add-to-cart bar on phones.
 */
import { html, cx } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { cart } from "../core/cart.js";
import { navigate } from "../core/router.js";
import { on, disposer } from "../core/dom.js";
import { shopApi } from "../services/api.js";
import { SHIPPING } from "../services/config.js";
import { icon } from "../components/icons.js";
import { toast } from "../components/feedback.js";
import { Carousel, mountCarousels } from "../components/Carousel.js";
import { ProductCard, Price, Stars, Badges, WishButton, productImg, salePct, optionName, optionValues } from "../components/shop.js";
import { bindProductActions } from "./Shop.js";

const specVal = (v) => { const k = `shop.specVal.${v}`; const s = t(k); return s === k ? v : s; };

export default {
  title: () => t("nav.shop"),

  async render({ params }) {
    const p = await shopApi.product(params.id);
    this._p = p;
    const opt = optionName(p);
    const out = p.stock <= 0;
    const pct = salePct(p);
    return html`
      <nav class="crumbs" aria-label="breadcrumb">
        <a href="#/shop">${t("shop.breadcrumb")}</a><span>/</span>
        <a href="${"#/shop?cat=" + p.category}">${t(`shop.cat.${p.category}`)}</a><span>/</span>
        <span aria-current="page">${loc(p)}</span>
      </nav>

      <div class="pdp">
        <div class="pdp__gallery">
          <div class="pdp__main" id="pdp-main">
            ${p.images.map((k, i) => html`<figure class="${cx("pdp__frame", { "is-active": i === 0 })}" data-frame="${i}"><img src="${productImg(k, 1200)}" alt="${i === 0 ? loc(p) : ""}" /></figure>`)}
            ${Badges(p)}
          </div>
          ${p.images.length > 1 ? html`
            <div class="pdp__thumbs" role="tablist">
              ${p.images.map((k, i) => html`<button class="${cx({ "is-active": i === 0 })}" data-action="thumb" data-i="${i}" role="tab" aria-label="${String(i + 1)}"><img src="${productImg(k, 200)}" alt="" /></button>`)}
            </div>` : ""}
        </div>

        <div class="pdp__info">
          <p class="pdp__cat">${t(`shop.cat.${p.category}`)}</p>
          <h1 class="pdp__name" tabindex="-1">${loc(p)}</h1>
          <div class="pdp__meta">${Stars(p.rating, p.reviews)} <span class="subtle">· ${t("shop.sold", { n: fmt.number(p.sold) })}</span></div>
          <div class="pdp__price">${Price(p, { size: "lg" })} ${pct ? html`<span class="pbadge pbadge--sale">${t("shop.badge.sale", { n: pct })}</span>` : ""}</div>
          <p class="pdp__coupons">${icon("coins", { size: 16 })} ${t("shop.orRedeem", { n: p.coupons })}</p>
          <p class="pdp__desc">${loc(p, "desc")}</p>

          ${opt ? html`
            <fieldset class="pdp__opts">
              <legend>${t(`shop.option.${opt}`)}: <strong id="opt-label">—</strong></legend>
              <div>${optionValues(p).map((v) => html`<button type="button" class="opt" data-action="opt" data-value="${v}" ${out ? html`disabled` : ""}>${v}</button>`)}</div>
            </fieldset>` : ""}

          <p class="${cx("pdp__stock", { "is-low": p.stock > 0 && p.stock <= 5, "is-out": out })}">
            <span></span>${out ? t("shop.notifyMe") : p.stock <= 5 ? t("shop.lowStockN", { n: p.stock }) : t("shop.inStockN")}
          </p>

          <div class="pdp__buy">
            <div class="qty qty--lg" role="group" aria-label="${t("shop.qty")}">
              <button data-action="qty" data-delta="-1" aria-label="-" ${out ? html`disabled` : ""}>${icon("minus", { size: 16 })}</button>
              <span id="qty">1</span>
              <button data-action="qty" data-delta="1" aria-label="+" ${out ? html`disabled` : ""}>${icon("plus", { size: 16 })}</button>
            </div>
            <button class="btn btn--primary btn--lg pdp__add" data-action="add" ${out ? html`disabled` : ""}>${icon("bag", { size: 18 })} ${out ? t("shop.soldOut") : t("shop.addToCart")}</button>
            ${WishButton(p, "wish--lg")}
          </div>
          ${out ? "" : html`<button class="btn btn--secondary btn--lg btn--block mt-3" data-action="buy-now">${t("shop.buyNow")}</button>`}

          <ul class="pdp__perks">
            <li>${icon("truck", { size: 18 })} ${t("shop.perks.deliveryX")}</li>
            <li>${icon("store", { size: 18 })} ${t("shop.perks.pickupX")}</li>
            <li>${icon("refresh", { size: 18 })} ${t("shop.perks.returnsX")}</li>
          </ul>

          <div class="pdp__acc">
            <details open><summary>${t("shop.details")} ${icon("chevronDown", { size: 18 })}</summary><p>${loc(p, "desc")}</p></details>
            ${p.specs?.length ? html`<details><summary>${t("shop.specs")} ${icon("chevronDown", { size: 18 })}</summary>
              <dl>${p.specs.map(([k, v]) => html`<div><dt>${t(`shop.spec.${k}`)}</dt><dd>${specVal(v)}</dd></div>`)}</dl></details>` : ""}
            <details><summary>${t("shop.shipping")} ${icon("chevronDown", { size: 18 })}</summary>
              <p>${t("shop.shippingText", { fee: fmt.money(SHIPPING.fee), free: fmt.money(SHIPPING.freeOver) })}</p><p>${t("shop.returnsText")}</p></details>
          </div>
        </div>
      </div>

      ${p.related?.length ? html`
        <section class="st-section">
          <h2 class="st-h2">${t("shop.related")}</h2>
          ${Carousel({ id: "related", label: t("shop.related"), slides: p.related.map((r, i) => ProductCard(r, i)), variant: "cards", dots: false })}
        </section>` : ""}

      ${out ? "" : html`
        <div class="pdp-bar" id="pdp-bar">
          <img src="${productImg(p.images[0], 120)}" alt="" />
          <div><strong>${loc(p)}</strong><span>${fmt.money(p.price)}</span></div>
          <button class="btn btn--primary" data-action="add">${icon("bag", { size: 16 })} ${t("shop.addToCart")}</button>
        </div>`}`;
  },

  mount(root) {
    const d = disposer();
    const p = this._p;
    const opt = optionName(p);
    let option = opt && optionValues(p).length === 1 ? optionValues(p)[0] : null;
    let qty = 1;
    const max = Math.max(1, Math.min(10, p.stock));
    d.add(mountCarousels(root));
    d.add(bindProductActions(root, [p, ...(p.related || [])]));

    const show = (i) => {
      root.querySelectorAll(".pdp__frame").forEach((f, j) => f.classList.toggle("is-active", j === i));
      root.querySelectorAll("[data-action=thumb]").forEach((b, j) => b.classList.toggle("is-active", j === i));
    };
    d.add(on(root, "click", "[data-action=thumb]", (_, el) => show(Number(el.dataset.i))));

    // Hover zoom: the image scales up and follows the pointer.
    const main = root.querySelector("#pdp-main");
    const zoom = (e) => {
      const f = main.querySelector(".pdp__frame.is-active");
      if (!f || e.pointerType !== "mouse") return;
      const r = f.getBoundingClientRect();
      f.style.setProperty("--zx", `${((e.clientX - r.left) / r.width) * 100}%`);
      f.style.setProperty("--zy", `${((e.clientY - r.top) / r.height) * 100}%`);
      f.classList.add("is-zoom");
    };
    const unzoom = () => main.querySelectorAll(".pdp__frame").forEach((f) => f.classList.remove("is-zoom"));
    main.addEventListener("pointermove", zoom);
    main.addEventListener("pointerleave", unzoom);
    d.add(() => { main.removeEventListener("pointermove", zoom); main.removeEventListener("pointerleave", unzoom); });

    d.add(on(root, "click", "[data-action=opt]", (_, el) => {
      option = el.dataset.value;
      root.querySelectorAll("[data-action=opt]").forEach((b) => b.classList.toggle("is-active", b === el));
      root.querySelector("#opt-label").textContent = option;
      root.querySelector(".pdp__opts")?.classList.remove("is-error");
    }));
    d.add(on(root, "click", "[data-action=qty]", (_, el) => {
      qty = Math.max(1, Math.min(max, qty + Number(el.dataset.delta)));
      root.querySelector("#qty").textContent = qty;
    }));

    const add = () => {
      if (opt && !option) {
        const box = root.querySelector(".pdp__opts");
        box.classList.remove("is-error"); void box.offsetWidth; box.classList.add("is-error");
        box.scrollIntoView({ behavior: "smooth", block: "center" });
        toast(t("shop.chooseOption", { name: t(`shop.option.${opt}`) }), { type: "error" });
        return false;
      }
      cart.add(p, option, qty);
      return true;
    };
    d.add(on(root, "click", "[data-action=add]", () => add()));
    d.add(on(root, "click", "[data-action=buy-now]", () => { if (add()) navigate("/checkout"); }));

    // Sticky bar on phones once the main button scrolls away.
    const bar = root.querySelector("#pdp-bar");
    const btn = root.querySelector(".pdp__add");
    if (bar && btn) {
      const io = new IntersectionObserver(([e]) => bar.classList.toggle("is-on", !e.isIntersecting && e.boundingClientRect.top < 0));
      io.observe(btn);
      d.add(() => io.disconnect());
    }
    return d.run;
  },
};
