import { html } from "../../core/html.js";
import { t, loc, fmt } from "../../core/i18n.js";
import { rerender } from "../../core/router.js";
import { on, disposer } from "../../core/dom.js";
import { adminApi, locationsApi } from "../../services/api.js";
import { PageHeader, LevelBadge, StatusBadge } from "../../components/ui.js";
import { icon } from "../../components/icons.js";
import { openModal, toast, toastError } from "../../components/feedback.js";

export default {
  title: () => t("nav.adminTournaments"),
  async render() {
    const [list, locations] = await Promise.all([adminApi.tournaments(), locationsApi.list()]);
    this._locations = locations;
    return html`
      ${PageHeader({ eyebrow: t("nav.admin"), title: t("admin.tournamentsTitle"),
        actions: html`<button class="btn btn--primary" data-action="new">${icon("plus")} ${t("admin.newTournament")}</button>` })}
      <div class="table-wrap"><table class="table">
        <thead><tr><th>${t("admin.name")}</th><th>${t("rankings.level")}</th><th>${t("common.date")}</th><th>${t("tournaments.teams")}</th><th>${t("admin.status")}</th><th></th></tr></thead>
        <tbody>${list.map((x) => html`<tr>
          <td><strong>${loc(x)}</strong><div class="text-xs muted">${loc(x.location)}</div></td>
          <td>${LevelBadge(x.level)}</td>
          <td>${fmt.date(x.startsAt, { day: "numeric", month: "short", year: "numeric" })}</td>
          <td>${x.teamsCount} / ${x.maxTeams}</td>
          <td>${StatusBadge(x.status)}</td>
          <td><a class="btn btn--ghost btn--sm" href="${"#/tournaments/" + x.id}">${t("tournaments.view")}</a></td>
        </tr>`)}</tbody>
      </table></div>`;
  },
  mount(root) {
    const d = disposer();
    const locations = this._locations;
    d.add(on(root, "click", "[data-action=new]", () => openModal({
      title: t("admin.newTournament"),
      body: html`
        <form id="nt" class="stack">
          <div class="form-grid form-grid--2">
            <label class="field"><span class="field__label">${t("admin.nameEn")}</span><input class="input" name="name" required /></label>
            <label class="field"><span class="field__label">${t("admin.nameAr")}</span><input class="input" name="nameAr" required /></label>
            <label class="field"><span class="field__label">${t("rankings.level")}</span><select class="select" name="level">${["D", "C", "B", "A"].map((l) => html`<option>${l}</option>`)}</select></label>
            <label class="field"><span class="field__label">${t("common.location")}</span><select class="select" name="locationId">${locations.map((l) => html`<option value="${l.id}">${loc(l)}</option>`)}</select></label>
            <label class="field"><span class="field__label">${t("admin.startsAt")}</span><input class="input" type="datetime-local" name="startsAt" required /></label>
            <label class="field"><span class="field__label">${t("tournaments.deadline")}</span><input class="input" type="datetime-local" name="registrationDeadline" required /></label>
            <label class="field"><span class="field__label">${t("admin.maxTeams")}</span><input class="input" type="number" name="maxTeams" value="12" min="4" max="64" /></label>
            <label class="field"><span class="field__label">${t("tournaments.entryFee")}</span><input class="input" type="number" name="entryFeePerTeam" value="600" min="0" /></label>
          </div>
          <label class="toggle-row"><input type="checkbox" name="open" checked /><span>${t("admin.openRegistration")}</span></label>
          <button class="btn btn--primary btn--block">${t("admin.create")}</button>
        </form>`,
      onMount(panel, close) {
        panel.querySelector("#nt").addEventListener("submit", async (e) => {
          e.preventDefault();
          const v = Object.fromEntries(new FormData(e.target));
          try {
            await adminApi.createTournament({
              name: v.name, nameAr: v.nameAr, level: v.level, locationId: v.locationId, startsAt: v.startsAt, endsAt: v.startsAt,
              registrationDeadline: v.registrationDeadline, maxTeams: Number(v.maxTeams), entryFeePerTeam: Number(v.entryFeePerTeam),
              status: v.open ? "registration_open" : "upcoming",
            });
            close(); toast(t("admin.saved")); rerender();
          } catch (err) { toastError(err); }
        });
      },
    })));
    return d.run;
  },
};
