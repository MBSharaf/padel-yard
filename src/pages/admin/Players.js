import { html } from "../../core/html.js";
import { t, loc, fmt } from "../../core/i18n.js";
import { on, disposer, patch } from "../../core/dom.js";
import { adminApi } from "../../services/api.js";
import { PageHeader, Avatar, LevelBadge } from "../../components/ui.js";
import { icon } from "../../components/icons.js";

const Rows = (list) => list.map((p) => html`<tr>
  <td><a class="row" style="gap:var(--sp-3)" href="${"#/players/" + p.id}">${Avatar({ player: p })} ${loc(p)}</a></td>
  <td>${LevelBadge(p.level)}</td>
  <td>${fmt.number(p.points)}</td>
  <td>${p.coupons}</td>
  <td>${p.bookings}</td>
  <td class="text-sm muted">${t(`side.${p.side}`)} · ${t(`hand.${p.hand}`)}</td>
</tr>`);

export default {
  title: () => t("nav.adminPlayers"),
  async render() {
    const list = await adminApi.players();
    this._list = list;
    return html`
      ${PageHeader({ eyebrow: t("nav.admin"), title: t("admin.playersTitle"), subtitle: t("admin.playersCount", { n: list.length }) })}
      <label class="search" style="max-width:360px">${icon("search")}<input class="input" name="q" placeholder="${t("rankings.search")}" /></label>
      <div class="table-wrap mt-4"><table class="table">
        <thead><tr><th>${t("rankings.player")}</th><th>${t("rankings.level")}</th><th>${t("rankings.points")}</th><th>${t("common.coupons")}</th><th>${t("admin.bookingsCount")}</th><th>${t("rankings.style")}</th></tr></thead>
        <tbody id="rows">${Rows(list)}</tbody>
      </table></div>`;
  },
  mount(root) {
    const d = disposer();
    d.add(on(root, "input", "input[name=q]", (_, el) => {
      const q = el.value.trim().toLowerCase();
      patch(root.querySelector("#rows"), Rows(this._list.filter((p) => (p.name + " " + p.nameAr).toLowerCase().includes(q))));
    }));
    return d.run;
  },
};
