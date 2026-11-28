/** My orders (signed-in players). */
import { html } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { shopApi } from "../services/api.js";
import { icon } from "../components/icons.js";
import { productImg } from "../components/shop.js";
import { StatusBadge } from "./Order.js";

export default {
  title: () => t("shop.order.myOrders"),

  async render() {
    const orders = await shopApi.orders();
    return html`
      <div class="ords">
        <h1 class="co2-title" tabindex="-1">${t("shop.order.myOrders")}</h1>
        ${orders.length ? html`<ul class="ords-list">
          ${orders.map((o, i) => html`
            <li style="${"--i:" + Math.min(i, 10)}">
              <a class="ords-item" href="${"#/orders/" + o.id}">
                <span class="ords-imgs">${o.lines.slice(0, 3).map((l) => html`<img src="${productImg(l.image, 120)}" alt="" />`)}</span>
                <span class="ords-main">
                  <strong class="ltr">${o.number}</strong>
                  <small>${t("shop.order.placedOn", { date: fmt.date(o.createdAt) })} · ${o.lines.map((l) => loc(l)).join("، ")}</small>
                </span>
                ${StatusBadge(o.status)}
                <b>${o.payment === "coupons" ? t("shop.checkout.payInCoupons", { n: o.totals.couponsUsed }) : fmt.money(o.totals.total)}</b>
                ${icon("chevronRight", { size: 18, className: "flip-rtl" })}
              </a>
            </li>`)}
        </ul>` : html`
          <div class="co2-empty">
            <span>${icon("bag", { size: 40 })}</span>
            <h2>${t("shop.order.noOrders")}</h2>
            <p>${t("shop.order.noOrdersText")}</p>
            <a class="btn btn--primary btn--lg" href="#/shop">${t("shop.checkout.backToShop")}</a>
          </div>`}
      </div>`;
  },
};
