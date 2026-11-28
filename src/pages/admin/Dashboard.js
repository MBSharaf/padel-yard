import { html } from "../../core/html.js";
import { t, loc, fmt } from "../../core/i18n.js";
import { adminApi } from "../../services/api.js";
import { icon } from "../../components/icons.js";
import { PageHeader, StatusBadge, EmptyState } from "../../components/ui.js";

function Revenue(days) {
  const max = Math.max(...days.map((d) => d.revenue), 1);
  return html`
    <figure class="bars bars--tall" aria-label="${t("admin.revenue7")}">
      ${days.map((d, i) => html`
        <div class="bars__col">
          <span class="bars__value">${fmt.number(Math.round(d.revenue / 1000))}k</span>
          <div class="bars__bar ${i === days.length - 1 ? "is-current" : ""}" style="${`height:${Math.max(4, (d.revenue / max) * 100)}%`}" title="${fmt.money(d.revenue)}"></div>
          <span class="bars__label">${fmt.date(d.date, { weekday: "short" })}</span>
        </div>`)}
    </figure>`;
}

function Heatmap(rows) {
  const hours = rows[0].hours.map((h) => h.hour);
  return html`
    <div class="heatmap" role="table" aria-label="${t("admin.occupancy")}">
      <div class="heatmap__row heatmap__row--head" role="row"><span></span>${hours.map((h) => html`<span class="text-xs subtle">${h}</span>`)}</div>
      ${rows.map((r) => html`
        <div class="heatmap__row" role="row">
          <span class="text-xs heatmap__name">${loc(r.location)}</span>
          ${r.hours.map((h) => html`<span class="heatmap__cell" style="${h.ratio === null ? "opacity:.15" : `--a:${0.08 + h.ratio * 0.92}`}" title="${`${h.hour}:00 — ${h.ratio === null ? t("admin.closed") : Math.round(h.ratio * 100) + "%"}`}"></span>`)}
        </div>`)}
      <div class="row text-xs subtle mt-2"><span>0%</span><span class="heatmap__scale"></span><span>100%</span></div>
    </div>`;
}

export default {
  title: () => t("nav.dashboard"),

  async render() {
    const s = await adminApi.dashboard();
    const kpis = [
      { v: s.today.bookings, l: t("admin.todayBookings"), ic: "calendar" },
      { v: fmt.money(s.today.revenue), l: t("admin.todayRevenue"), ic: "cash" },
      { v: `${s.today.utilization}%`, l: t("admin.utilization"), ic: "chart" },
      { v: s.today.unpaid, l: t("admin.unpaid"), ic: "wallet" },
      { v: s.openMatches, l: t("admin.openMatches"), ic: "racket" },
      { v: s.upcomingTournaments, l: t("admin.activeTournaments"), ic: "trophy" },
    ];
    return html`
      ${PageHeader({ eyebrow: t("nav.admin"), title: t("admin.dashboardTitle"), subtitle: fmt.dateLong(new Date()),
        actions: html`<a class="btn btn--primary" href="#/admin/bookings">${icon("calendar")} ${t("admin.manageBookings")}</a>` })}
      <section class="grid grid--3">
        ${kpis.map((k) => html`<div class="card stat row" style="gap:var(--sp-4)"><span class="quick__icon">${icon(k.ic)}</span><div><div class="stat__value">${k.v}</div><div class="stat__label">${k.l}</div></div></div>`)}
      </section>
      <section class="grid grid--2 mt-6">
        <div class="card"><h2 class="card__title">${t("admin.revenue7")}</h2>${Revenue(s.revenueByDay)}</div>
        <div class="card"><h2 class="card__title">${t("admin.occupancy")}</h2><p class="text-xs muted">${t("admin.occupancyHint")}</p>${Heatmap(s.heatmap)}</div>
      </section>
      <section class="mt-6">
        <h2 class="section-title">${t("admin.nextUp")}</h2>
        ${s.upcoming.length ? html`
          <div class="table-wrap"><table class="table">
            <thead><tr><th>${t("common.time")}</th><th>${t("common.location")}</th><th>${t("admin.player")}</th><th>${t("booking.total")}</th><th>${t("admin.payment")}</th></tr></thead>
            <tbody>${s.upcoming.map((b) => html`<tr>
              <td class="trange">${fmt.time(b.start)}–${fmt.time(b.end)}</td>
              <td>${loc(b.location)} · ${loc(b.court)}</td>
              <td>${b.player ? loc(b.player) : "—"}</td>
              <td>${fmt.money(b.price)}</td>
              <td>${StatusBadge(b.paymentStatus)}</td></tr>`)}</tbody>
          </table></div>` : EmptyState({ iconName: "calendar", title: t("admin.noMoreToday") })}
      </section>`;
  },
};
