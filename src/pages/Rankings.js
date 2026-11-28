import { html } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { selectors } from "../core/store.js";
import { on, disposer, patch } from "../core/dom.js";
import { rankingsApi } from "../services/api.js";
import { icon } from "../components/icons.js";
import { PageHero, Chips, levelOptions, Avatar, LevelBadge, EmptyState } from "../components/ui.js";
import { img } from "../content/media.js";
import { toastError } from "../components/feedback.js";

function Movement(n) {
  if (!n) return html`<span class="subtle">–</span>`;
  return n > 0 ? html`<span class="move move--up">▲ ${n}</span>` : html`<span class="move move--down">▼ ${Math.abs(n)}</span>`;
}

function Podium(top) {
  if (top.length < 3) return "";
  const order = [top[1], top[0], top[2]];
  return html`
    <div class="podium">
      ${order.map((p, i) => html`
        <a href="${"#/players/" + p.id}" class="podium__item podium__item--${["2", "1", "3"][i]}">
          ${Avatar({ player: p, size: "avatar--lg" })}
          <strong>${loc(p)}</strong>
          <span class="text-xs muted">${fmt.number(p.points)} ${t("common.pts")}</span>
          <span class="podium__step">${p.rank}</span>
        </a>`)}
    </div>`;
}

function Table(list) {
  if (!list.length) return EmptyState({ iconName: "chart", title: t("rankings.empty") });
  const me = selectors.user()?.playerId;
  return html`
    <div class="table-wrap">
      <table class="table">
        <thead><tr><th>${t("rankings.rank")}</th><th>${t("rankings.player")}</th><th>${t("rankings.level")}</th><th>${t("rankings.style")}</th><th style="text-align:end">${t("rankings.points")}</th></tr></thead>
        <tbody>
          ${list.map((p) => html`
            <tr class="${p.id === me ? "is-me" : ""}">
              <td><strong>#${p.rank}</strong> ${Movement(p.movement)}</td>
              <td><a class="row" style="gap:var(--sp-3)" href="${"#/players/" + p.id}">${Avatar({ player: p })}<span>${loc(p)} ${p.id === me ? html`<span class="badge badge--accent">${t("rankings.you")}</span>` : ""}</span></a></td>
              <td>${LevelBadge(p.level)}</td>
              <td class="muted text-sm">${t(`side.${p.side}`)} · ${t(`hand.${p.hand}`)}</td>
              <td style="text-align:end"><strong>${fmt.number(p.points)}</strong> <span class="subtle text-xs">${t("common.pts")}</span></td>
            </tr>`)}
        </tbody>
      </table>
    </div>`;
}

export default {
  title: () => t("nav.rankings"),

  render() {
    return html`
      ${PageHero({
        image: img("overhead", 2000), title: t("rankings.title"), subtitle: t("rankings.subtitle"),
        actions: html`<a class="btn btn--secondary" href="#/rankings/rules">${icon("info")} ${t("rankings.rules")}</a>`,
      })}
      <div class="filters">
        ${Chips({ name: "level", options: levelOptions(), value: "all" })}
        <div class="row">
          <label class="search"><span class="sr-only">${t("common.search")}</span>${icon("search")}<input class="input" name="q" placeholder="${t("rankings.search")}" /></label>
          <select class="select select--inline" data-key="side" aria-label="${t("rankings.side")}">
            ${["all", "left", "right", "flexible"].map((v) => html`<option value="${v}">${v === "all" ? t("rankings.allSides") : t(`side.${v}`)}</option>`)}
          </select>
          <select class="select select--inline" data-key="hand" aria-label="${t("rankings.hand")}">
            ${["all", "right", "left"].map((v) => html`<option value="${v}">${v === "all" ? t("rankings.allHands") : t(`hand.${v}`)}</option>`)}
          </select>
        </div>
      </div>
      <div id="podium"></div>
      <div id="table" class="mt-6"><div class="skeleton" style="height:420px"></div></div>`;
  },

  mount(root) {
    const d = disposer();
    const f = { level: "all", side: "all", hand: "all", q: "" };
    let req = 0, timer;
    async function load() {
      const id = ++req;
      try {
        const list = await rankingsApi.list(f);
        if (id !== req) return;
        const showPodium = f.level === "all" && f.side === "all" && f.hand === "all" && !f.q;
        patch(root.querySelector("#podium"), showPodium ? Podium(list.slice(0, 3)) : "");
        patch(root.querySelector("#table"), Table(list));
      } catch (e) { toastError(e); }
    }
    d.add(on(root, "click", "[data-action=filter]", (_, el) => {
      f.level = el.dataset.value;
      el.parentElement.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-active", c === el));
      load();
    }));
    d.add(on(root, "change", "select[data-key]", (_, el) => { f[el.dataset.key] = el.value; load(); }));
    d.add(on(root, "input", "input[name=q]", (_, el) => { clearTimeout(timer); timer = setTimeout(() => { f.q = el.value.trim(); load(); }, 200); }));
    d.add(() => clearTimeout(timer));
    load();
    return d.run;
  },
};
