import { html } from "../../core/html.js";
import { t, loc, fmt } from "../../core/i18n.js";
import { on, disposer } from "../../core/dom.js";
import { adminApi } from "../../services/api.js";
import { PageHeader } from "../../components/ui.js";
import { toast, toastError } from "../../components/feedback.js";

export default {
  title: () => t("nav.adminCourts"),

  async render() {
    const locations = await adminApi.courts();
    return html`
      ${PageHeader({ eyebrow: t("nav.admin"), title: t("admin.courtsTitle"), subtitle: t("admin.courtsSubtitle") })}
      <div class="stack-lg">
        ${locations.map((l) => html`
          <section class="card">
            <div class="row row--between">
              <div><h2 class="card__title">${loc(l)}</h2><p class="text-sm muted">${loc(l, "area")}</p></div>
              <div class="row text-sm">
                <span class="badge">${t("admin.hours")}: <span class="ltr">${l.openFrom}:00 – ${l.openUntil}:00</span></span>
                <span class="badge">${t("admin.offPeak")}: ${fmt.money(l.offPeakPrice)}/${t("admin.hour")}</span>
                <span class="badge badge--accent">${t("admin.peakFrom", { h: l.peakFrom })}: ${fmt.money(l.peakPrice)}/${t("admin.hour")}</span>
              </div>
            </div>
            <div class="table-wrap mt-4"><table class="table">
              <thead><tr><th>${t("admin.court")}</th><th>${t("booking.panoramic")}</th><th>${t("admin.status")}</th><th></th></tr></thead>
              <tbody>${l.courtsList.map((c) => html`<tr>
                <td><strong>${loc(c)}</strong></td>
                <td>${c.panoramic ? "✓" : "—"}</td>
                <td>${c.active ? html`<span class="badge badge--success">${t("admin.active")}</span>` : html`<span class="badge badge--warning">${t("admin.maintenance")}</span>`}</td>
                <td style="text-align:end"><button class="btn btn--secondary btn--sm" data-action="toggle" data-id="${c.id}" data-active="${String(c.active)}">${c.active ? t("admin.setMaintenance") : t("admin.setActive")}</button></td>
              </tr>`)}</tbody>
            </table></div>
          </section>`)}
      </div>
      <p class="text-xs subtle mt-6">${t("admin.pricingNote")}</p>`;
  },

  mount(root) {
    const d = disposer();
    d.add(on(root, "click", "[data-action=toggle]", async (_, el) => {
      try {
        await adminApi.updateCourt(el.dataset.id, { active: el.dataset.active !== "true" });
        toast(t("admin.saved"));
        const { rerender } = await import("../../core/router.js");
        rerender();
      } catch (e) { toastError(e); }
    }));
    return d.run;
  },
};
