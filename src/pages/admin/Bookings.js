/** Admin day schedule: courts × time timeline + list with payment actions. */
import { html } from "../../core/html.js";
import { t, loc, fmt } from "../../core/i18n.js";
import { on, disposer, patch } from "../../core/dom.js";
import { adminApi, locationsApi } from "../../services/api.js";
import { PageHeader, StatusBadge, EmptyState } from "../../components/ui.js";
import { toast, toastError, confirmDialog } from "../../components/feedback.js";
import { bookingsApi } from "../../services/api.js";

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const toMin = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };

function Timeline(location, bookings) {
  const from = location.openFrom * 60, to = location.openUntil * 60, span = to - from;
  const hours = Array.from({ length: location.openUntil - location.openFrom }, (_, i) => location.openFrom + i);
  return html`
    <div class="timeline">
      <div class="timeline__hours">${hours.map((h) => html`<span>${h}</span>`)}</div>
      ${location.courtsList.map((c) => html`
        <div class="timeline__row">
          <span class="timeline__court">${loc(c)}</span>
          <div class="timeline__track">
            ${bookings.filter((b) => b.courtId === c.id && b.status !== "cancelled").map((b) => html`
              <span class="timeline__block ${b.paymentStatus === "unpaid" ? "is-unpaid" : ""}"
                style="${`inset-inline-start:${((toMin(b.start) - from) / span) * 100}%;width:${(b.duration / span) * 100}%`}"
                title="${`${b.start}–${b.end} · ${b.player ? b.player.name : ""} · ${b.code}`}">${b.start}</span>`)}
          </div>
        </div>`)}
    </div>`;
}

function Table(bookings) {
  if (!bookings.length) return EmptyState({ iconName: "calendar", title: t("admin.noBookings") });
  return html`
    <div class="table-wrap"><table class="table">
      <thead><tr><th>${t("booking.code")}</th><th>${t("common.time")}</th><th>${t("admin.court")}</th><th>${t("admin.player")}</th><th>${t("booking.total")}</th><th>${t("admin.method")}</th><th>${t("admin.status")}</th><th></th></tr></thead>
      <tbody>
        ${bookings.map((b) => html`<tr>
          <td><code>${b.code}</code></td>
          <td class="trange">${fmt.time(b.start)}–${fmt.time(b.end)}</td>
          <td>${loc(b.court)}</td>
          <td>${b.player ? loc(b.player) : "—"}</td>
          <td>${fmt.money(b.price)}</td>
          <td class="text-sm muted">${t(`booking.pay.${b.paymentMethod}`)}</td>
          <td><div class="row" style="gap:4px">${StatusBadge(b.status)} ${StatusBadge(b.paymentStatus)}</div></td>
          <td><div class="row" style="gap:4px;flex-wrap:nowrap">
            ${b.paymentStatus === "unpaid" && b.status !== "cancelled" ? html`<button class="btn btn--secondary btn--sm" data-action="mark-paid" data-id="${b.id}">${t("admin.markPaid")}</button>` : ""}
            ${b.status === "confirmed" ? html`<button class="btn btn--ghost btn--sm" data-action="cancel" data-id="${b.id}">${t("common.cancel")}</button>` : ""}
          </div></td>
        </tr>`)}
      </tbody>
    </table></div>`;
}

export default {
  title: () => t("nav.adminBookings"),

  async render() {
    const locations = await locationsApi.list();
    this._locations = locations;
    return html`
      ${PageHeader({ eyebrow: t("nav.admin"), title: t("admin.bookingsTitle"), subtitle: t("admin.bookingsSubtitle") })}
      <div class="filters">
        <div class="row">
          <select class="select select--inline" data-key="locationId">${locations.map((l) => html`<option value="${l.id}">${loc(l)}</option>`)}</select>
          <input class="input select--inline" type="date" data-key="date" value="${today()}" />
        </div>
        <div class="row text-xs muted"><span class="legend__dot" style="background:var(--color-accent)"></span>${t("status.paid")} <span class="legend__dot legend__dot--peak"></span>${t("status.unpaid")}</div>
      </div>
      <div class="card" id="timeline"><div class="skeleton" style="height:120px"></div></div>
      <div id="table" class="mt-6"></div>`;
  },

  mount(root) {
    const d = disposer();
    const f = { locationId: this._locations[0].id, date: today() };
    const locations = this._locations;
    let req = 0;
    async function load() {
      const id = ++req;
      try {
        const list = await adminApi.bookings(f);
        if (id !== req) return;
        patch(root.querySelector("#timeline"), Timeline(locations.find((l) => l.id === f.locationId), list));
        patch(root.querySelector("#table"), Table(list));
      } catch (e) { toastError(e); }
    }
    d.add(on(root, "change", "[data-key]", (_, el) => { f[el.dataset.key] = el.value; load(); }));
    d.add(on(root, "click", "[data-action=mark-paid]", async (_, el) => {
      try { await adminApi.updateBooking(el.dataset.id, { paymentStatus: "paid" }); toast(t("admin.paidOk")); load(); } catch (e) { toastError(e); }
    }));
    d.add(on(root, "click", "[data-action=cancel]", async (_, el) => {
      if (!(await confirmDialog({ title: t("profile.cancelTitle"), text: t("admin.cancelText"), danger: true }))) return;
      try { await bookingsApi.cancel(el.dataset.id); toast(t("profile.cancelled")); load(); } catch (e) { toastError(e); }
    }));
    load();
    return d.run;
  },
};
