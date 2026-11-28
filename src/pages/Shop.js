/**
 * Store front (Shopify-theme style): announcement bar, hero, perks, collections,
 * best sellers carousel and the full catalogue with search, category, sort and filters.
 * Cart lives in src/core/cart.js; the drawer is global (components/CartDrawer.js).
 */
import { html, cx } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { selectors } from "../core/store.js";
import { cart } from "../core/cart.js";
import { on, disposer, patch } from "../core/dom.js";
import { countUp } from "../core/motion.js";
import { shopApi } from "../services/api.js";
import { SHIPPING } from "../services/config.js";
import { icon } from "../components/icons.js";
import { img } from "../content/media.js";
import { toast } from "../components/feedback.js";
import { Carousel, mountCarousels } from "../components/Carousel.js";
import { ProductCard, productImg, salePct } from "../components/shop.js";

const CATS = ["rackets", "balls", "apparel", "shoes", "bags", "accessories"];
const SORTS = ["featured", "bestSelling", "newest", "priceAsc", "priceDesc", "rating"];
const PERKS = [["truck", "delivery"], ["store", "pickup"], ["refresh", "returns"], ["lock", "secure"]];

function applyFilters(products, f) {
  const q = f.q.toLowerCase();
  let list = products.filter((p) =>
    (f.cat === "all" || p.category === f.cat) &&
    (!q || `${p.name} ${p.nameAr}`.toLowerCase().includes(q)) &&
    (!f.inStock || p.stock > 0) &&
    (!f.onSale || salePct(p) > 0) &&
    (!f.min || p.price >= f.min) && (!f.max || p.price <= f.max));
  const by = {
    featured: (a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) || b.sold - a.sold,
    bestSelling: (a, b) => b.sold - a.sold,
    newest: (a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0),
    priceAsc: (a, b) => a.price - b.price,
    priceDesc: (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating,
  }[f.sort];
  return [...list].sort(by);
}

function Results(products, f) {
  const list = applyFilters(products, f);
  return html`
    <p class="st-count">${t("shop.results", { n: list.length })}</p>
    ${list.length
      ? html`<div class="pgrid">${list.map((p, i) => ProductCard(p, i))}</div>`
      : html`<div class="st-empty">${icon("search", { size: 30 })}<p>${t("shop.noResults")}</p><button class="btn btn--secondary" data-action="clear-filters">${t("shop.clear")}</button></div>`}`;
}

function CatChips(cat) {
  return html`${["all", ...CATS].map((c) => html`<button class="${cx("chip", { "is-active": c === cat })}" data-action="cat" data-value="${c}">${t(`shop.cat.${c}`)}</button>`)}`;
}

export default {
  title: () => t("nav.shop"),

  async render({ query }) {
    const products = await shopApi.products();
    this._products = products;
    const user = selectors.user();
    const cat = CATS.includes(query.cat) ? query.cat : "all";
    this._f = { cat, q: "", sort: "featured", inStock: false, onSale: false, min: 0, max: 0 };
    const best = [...products].sort((a, b) => b.sold - a.sold).slice(0, 8);
    const heroP = products.find((p) => p.id === "sh-r1") || products[0];
    const announce = t("shop.announce", { amount: fmt.money(SHIPPING.freeOver) });

    return html`
      <div class="st">
        <div class="st-announce" aria-label="${announce}">
          <div class="st-announce__track" aria-hidden="true">${[0, 1, 2, 3].map(() => html`<span>${announce}</span><span class="st-dot">●</span>`)}</div>
        </div>

        <header class="st-hero">
          <img class="st-hero__bg" src="${img("gear", 2000)}" alt="" />
          <div class="st-hero__copy">
            <p class="st-kicker">${t("shop.heroKicker")}</p>
            <h1 tabindex="-1">${t("shop.heroTitle")}</h1>
            <p>${t("shop.heroText")}</p>
            <div class="row">
              <a class="btn btn--primary btn--lg" href="#catalog" data-action="to-catalog">${t("shop.shopNow")}</a>
              <button class="btn btn--secondary btn--lg" data-action="cat" data-value="rackets" data-scroll>${t("shop.seeRackets")}</button>
            </div>
          </div>
          <a class="st-hero__card" href="${"#/shop/" + heroP.id}">
            <img src="${productImg(heroP.images[0], 500)}" alt="" />
            <span><small>${t("shop.badge.new")}</small><strong>${loc(heroP)}</strong><em>${fmt.money(heroP.price)}</em></span>
          </a>
        </header>

        <ul class="st-perks">
          ${PERKS.map(([ic, k], i) => html`<li style="${"--i:" + i}"><span>${icon(ic, { size: 22 })}</span><div><strong>${t(`shop.perks.${k}T`)}</strong><small>${t(`shop.perks.${k}X`)}</small></div></li>`)}
        </ul>

        ${user && user.role !== "admin" ? html`
          <div class="st-rewards">
            <span class="st-rewards__icon">${icon("coins", { size: 26 })}</span>
            <div><p>${t("shop.balance")}</p><strong data-count="${user.coupons || 0}">${user.coupons || 0}</strong></div>
            <p class="st-rewards__hint">${t("shop.earnHint")}</p>
          </div>` : ""}

        <section class="st-section">
          <h2 class="st-h2">${t("shop.collections")}</h2>
          <div class="st-cols">
            ${CATS.map((c, i) => {
              const items = products.filter((p) => p.category === c);
              return html`<button class="st-col" style="${"--i:" + i}" data-action="cat" data-value="${c}" data-scroll>
                <img src="${productImg(items[0]?.images[0], 500)}" alt="" loading="lazy" />
                <span><strong>${t(`shop.cat.${c}`)}</strong><small>${t("shop.catCount", { n: items.length })}</small></span>
                <i>${icon("arrowRight", { size: 16, className: "flip-rtl" })}</i>
              </button>`;
            })}
          </div>
        </section>

        <section class="st-section st-best">
          <h2 class="st-h2">${t("shop.bestSellers")}</h2>
          ${Carousel({ id: "best", label: t("shop.bestSellers"), slides: best.map((p, i) => ProductCard(p, i)), variant: "cards", dots: false })}
        </section>

        <section class="st-section" id="catalog">
          <div class="st-toolbar">
            <label class="search st-search"><span class="sr-only">${t("shop.search")}</span>${icon("search")}<input class="input" name="q" placeholder="${t("shop.search")}" autocomplete="off" /></label>
            <label class="st-sort"><span>${t("shop.sortBy")}</span>
              <select class="select select--inline" name="sort">${SORTS.map((s) => html`<option value="${s}">${t(`shop.sort.${s}`)}</option>`)}</select>
            </label>
            <button class="btn btn--secondary st-filter-btn" data-action="toggle-filters" aria-expanded="false">${icon("sliders", { size: 16 })} ${t("shop.filters")}</button>
          </div>
          <div class="chips st-chips" id="cat-chips">${CatChips(cat)}</div>
          <div class="st-filters" id="filters" hidden>
            <label class="st-check"><input type="checkbox" name="inStock" /> <span>${t("shop.inStock")}</span></label>
            <label class="st-check"><input type="checkbox" name="onSale" /> <span>${t("shop.onSale")}</span></label>
            <div class="st-range"><span>${t("shop.price")}</span>
              <input class="input" type="number" name="min" min="0" step="50" placeholder="${t("shop.from")}" inputmode="numeric" />
              <input class="input" type="number" name="max" min="0" step="50" placeholder="${t("shop.to")}" inputmode="numeric" />
            </div>
            <button class="btn btn--ghost btn--sm" data-action="clear-filters">${t("shop.clear")}</button>
          </div>
          <div id="results">${Results(products, this._f)}</div>
        </section>
      </div>`;
  },

  mount(root) {
    const d = disposer();
    const products = this._products;
    const f = this._f;
    const results = root.querySelector("#results");
    const refresh = () => patch(results, Results(products, f));
    d.add(mountCarousels(root));
    d.add(countUp(root, fmt.number));

    const scrollToCatalog = () => root.querySelector("#catalog").scrollIntoView({ behavior: "smooth", block: "start" });
    d.add(on(root, "click", "[data-action=to-catalog]", (e) => { e.preventDefault(); scrollToCatalog(); }));
    d.add(on(root, "click", "[data-action=cat]", (_, el) => {
      f.cat = el.dataset.value;
      patch(root.querySelector("#cat-chips"), CatChips(f.cat));
      refresh();
      if (el.hasAttribute("data-scroll")) scrollToCatalog();
    }));
    let timer;
    d.add(on(root, "input", "input[name=q]", (_, el) => { clearTimeout(timer); timer = setTimeout(() => { f.q = el.value.trim(); refresh(); }, 180); }));
    d.add(() => clearTimeout(timer));
    d.add(on(root, "change", "select[name=sort]", (_, el) => { f.sort = el.value; refresh(); }));
    d.add(on(root, "change", "#filters input", (_, el) => {
      f[el.name] = el.type === "checkbox" ? el.checked : Number(el.value) || 0;
      refresh();
    }));
    d.add(on(root, "click", "[data-action=toggle-filters]", (_, el) => {
      const box = root.querySelector("#filters");
      box.hidden = !box.hidden;
      el.setAttribute("aria-expanded", String(!box.hidden));
    }));
    d.add(on(root, "click", "[data-action=clear-filters]", () => {
      Object.assign(f, { cat: "all", q: "", inStock: false, onSale: false, min: 0, max: 0 });
      root.querySelectorAll("#filters input").forEach((i) => { if (i.type === "checkbox") i.checked = false; else i.value = ""; });
      root.querySelector("input[name=q]").value = "";
      patch(root.querySelector("#cat-chips"), CatChips("all"));
      refresh();
    }));
    d.add(bindProductActions(root, products));
    return d.run;
  },
};

/** Quick add + wishlist on product cards (shared with the product page's related list). */
export function bindProductActions(root, products) {
  const d = disposer();
  d.add(on(root, "click", "[data-action=quick-add]", (e, el) => {
    e.preventDefault();
    const p = products.find((x) => x.id === el.dataset.id);
    if (!p || p.stock <= 0) return;
    cart.add(p, el.dataset.option || null, 1);
  }));
  d.add(on(root, "click", "[data-action=wish]", (e, el) => {
    e.preventDefault();
    const onNow = cart.toggleWish(el.dataset.id);
    root.querySelectorAll(`[data-action=wish][data-id="${el.dataset.id}"]`).forEach((b) => {
      b.classList.toggle("is-on", onNow);
      b.setAttribute("aria-pressed", String(onNow));
      b.classList.remove("is-pop"); void b.offsetWidth; b.classList.add("is-pop");
    });
    if (onNow) toast(t("shop.wishAdded"));
  }));
  return d.run;
}
