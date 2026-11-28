/** Admin: store orders with status updates (placed → confirmed → shipped/ready → delivered, or cancelled). */
import { html } from "../../core/html.js";
import { t, loc, fmt } from "../../core/i18n.js";
import { on, disposer } from "../../core/dom.js";
import { rerender } from "../../core/router.js";
import { shopApi } from "../../services/api.js";
import { PageHeader } from "../../components/ui.js";
import { toast, toastError } from "../../components/feedback.js";
import { StatusBadge, ORDER_FLOW } from "../Order.js";

export default {
  title: () => t("nav.adminOrders"),

  async render() {
    const orders = await shopApi.adminOrders();
    const revenue = orders.filter((o) => o.status !== "cancelled" && o.payment !== "coupons").reduce((s, o) => s + o.totals.total, 0);
    return html`
      ${PageHeader({ eyebrow: t("nav.admin"), title: t("nav.adminOrders"), subtitle: `${t("shop.cart.items", { n: orders.length })} · ${fmt.money(revenue)}` })}
      <div class="table-wrap"><table class="table">
        <thead><tr><th>${t("shop.order.number")}</th><th>${t("shop.checkout.contact")}</th><th>${t("shop.order.items")}</th><th>${t("shop.checkout.fulfillment")}</th><th>${t("shop.order.paymentLabel")}</th><th>${t("shop.checkout.total")}</th><th></th></tr></thead>
        <tbody>
          ${orders.length ? orders.map((o) => html`<tr>
            <td><a class="ltr" href="${"#/orders/" + o.id}"><strong>${o.number}</strong></a><div class="text-xs subtle">${fmt.date(o.createdAt)}</div></td>
            <td>${o.contact.name}<div class="text-xs subtle ltr">${o.contact.phone}</div></td>
            <td class="text-sm">${o.lines.map((l) => `${loc(l)}${l.option ? ` (${l.option})` : ""} × ${l.qty}`).join("، ")}</td>
            <td class="text-sm">${o.fulfillment.method === "pickup" ? loc(o.fulfillment.location) : t(`shop.checkout.areas.${o.fulfillment.area}`)}</td>
            <td class="text-sm">${t(`shop.checkout.pay.${o.payment}`)}<div class="text-xs subtle">${o.paid ? t("shop.order.paid") : t("shop.order.unpaid")}</div></td>
            <td><strong>${o.payment === "coupons" ? t("shop.checkout.payInCoupons", { n: o.totals.couponsUsed }) : fmt.money(o.totals.total)}</strong></td>
            <td>${o.status === "cancelled" || o.status === "delivered" ? StatusBadge(o.status) : html`
              <select class="select select--inline" data-order="${o.id}" aria-label="${t("shop.order.number")}">
                ${[...ORDER_FLOW[o.fulfillment.method], "cancelled"].map((s) => html`<option value="${s}" ${s === o.status ? html`selected` : ""}>${t(`shop.order.status.${s}`)}</option>`)}
              </select>`}</td>
          </tr>`) : html`<tr><td colspan="7" class="muted" style="text-align:center;padding:40px">${t("shop.order.noOrders")}</td></tr>`}
        </tbody>
      </table></div>`;
  },

  mount(root) {
    const d = disposer();
    d.add(on(root, "change", "select[data-order]", async (_, el) => {
      try {
        await shopApi.setOrderStatus(el.dataset.order, el.value);
        toast(t(`shop.order.status.${el.value}`));
        rerender();
      } catch (e) { toastError(e); }
    }));
    return d.run;
  },
};
