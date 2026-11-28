/**
 * Order confirmation / tracking page. `?new=1` plays the success animation after checkout.
 */
import { html, cx } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { shopApi } from "../services/api.js";
import { icon } from "../components/icons.js";
import { productImg } from "../components/shop.js";

export const ORDER_FLOW = { delivery: ["placed", "confirmed", "shipped", "delivered"], pickup: ["placed", "confirmed", "ready", "delivered"] };

export function StatusBadge(status) {
  return html`<span class="${"ostatus ostatus--" + status}">${t(`shop.order.status.${status}`)}</span>`;
}

export function Timeline(o) {
  if (o.status === "cancelled") return html`<div class="otl otl--cancelled">${StatusBadge("cancelled")}</div>`;
  const flow = ORDER_FLOW[o.fulfillment.method];
  const at = flow.indexOf(o.status);
  return html`<ol class="otl" style="${"--p:" + (at / (flow.length - 1)) * 100 + "%"}">
    ${flow.map((st, i) => {
      const h = o.history.find((x) => x.status === st);
      return html`<li class="${cx({ "is-done": i <= at, "is-now": i === at })}" style="${"--i:" + i}">
        <span class="otl__dot">${i < at || st === "delivered" && i === at ? icon("check", { size: 14 }) : ""}</span>
        <strong>${t(`shop.order.status.${st}`)}</strong>
        ${h ? html`<small>${fmt.date(h.at)}</small>` : ""}
      </li>`;
    })}
  </ol>`;
}

export default {
  title: () => t("shop.order.number"),

  async render({ params, query }) {
    const o = await shopApi.order(params.id);
    const fresh = query.new === "1";
    const coupons = o.payment === "coupons";
    const f = o.fulfillment;
    return html`
      <div class="${cx("ord", { "ord--new": fresh })}">
        <header class="ord-head">
          ${fresh ? html`<span class="ord-check">${icon("check", { size: 38 })}</span>` : ""}
          <p class="ord-num">${t("shop.order.number")} <strong class="ltr">${o.number}</strong></p>
          <h1 tabindex="-1">${fresh ? t("shop.order.thanks", { name: o.contact.name.split(" ")[0] }) : t(`shop.order.status.${o.status}`)}</h1>
          ${fresh ? html`<p>${t("shop.order.placedText", { phone: o.contact.phone })}</p>` : ""}
        </header>

        <section class="ord-card">${Timeline(o)}</section>

        <div class="ord-grid">
          <section class="ord-card">
            <h2>${t("shop.order.items")}</h2>
            <ul class="ord-lines">
              ${o.lines.map((l) => html`<li>
                <a href="${"#/shop/" + l.productId}"><img src="${productImg(l.image, 160)}" alt="" /></a>
                <span><strong>${loc(l)}</strong>${l.option ? html`<small>${l.option}</small>` : ""}<small>${t("shop.order.qtyX", { n: l.qty })}</small></span>
                <b>${coupons ? t("shop.checkout.payInCoupons", { n: l.coupons * l.qty }) : fmt.money(l.price * l.qty)}</b>
              </li>`)}
            </ul>
            <dl class="co2-totals">
              ${coupons ? html`<div class="co2-total"><dt>${t("shop.checkout.total")}</dt><dd>${t("shop.checkout.payInCoupons", { n: o.totals.couponsUsed })}</dd></div>` : html`
                <div><dt>${t("shop.cart.subtotal")}</dt><dd>${fmt.money(o.totals.subtotal)}</dd></div>
                ${o.totals.discount ? html`<div class="is-discount"><dt>${t("shop.checkout.discount")} ${o.totals.promo ? html`<small class="ltr">(${o.totals.promo})</small>` : ""}</dt><dd>- ${fmt.money(o.totals.discount)}</dd></div>` : ""}
                <div><dt>${t("shop.checkout.shippingFee")}</dt><dd>${o.totals.shipping ? fmt.money(o.totals.shipping) : t("shop.checkout.free")}</dd></div>
                <div class="co2-total"><dt>${t("shop.checkout.total")}</dt><dd>${fmt.money(o.totals.total)}</dd></div>`}
            </dl>
          </section>
          <aside class="ord-side">
            <section class="ord-card">
              <h2>${f.method === "pickup" ? t("shop.order.pickupFrom") : t("shop.order.deliverTo")}</h2>
              <p class="ord-info">${icon(f.method === "pickup" ? "store" : "truck", { size: 18 })}
                <span>${f.method === "pickup" ? html`<strong>${loc(f.location)}</strong><small>${loc(f.location, "area")}</small>`
                  : html`<strong>${t(`shop.checkout.areas.${f.area}`)}</strong><small>${f.address}</small>`}</span></p>
              <p class="ord-info">${icon("user", { size: 18 })}<span><strong>${o.contact.name}</strong><small class="ltr">${o.contact.phone}</small></span></p>
            </section>
            <section class="ord-card">
              <h2>${t("shop.order.paymentLabel")}</h2>
              <p class="ord-info">${icon({ cod: "cash", card: "card", instapay: "wallet", coupons: "coins" }[o.payment], { size: 18 })}
                <span><strong>${t(`shop.checkout.pay.${o.payment}`)}</strong><small>${o.paid ? t("shop.order.paid") : t("shop.order.unpaid")}</small></span></p>
            </section>
            <a class="btn btn--primary btn--block" href="#/shop">${t("shop.order.continue")}</a>
          </aside>
        </div>
      </div>`;
  },
};
