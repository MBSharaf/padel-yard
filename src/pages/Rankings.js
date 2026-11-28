import { html, cx } from "../core/html.js";
import { navigate } from "../core/router.js";
import { prefersReducedMotion } from "../core/motion.js";
import { t, loc, fmt } from "../core/i18n.js";
import { selectors } from "../core/store.js";
import { on, disposer, patch } from "../core/dom.js";
import { rankingsApi } from "../services/api.js";
import { icon } from "../components/icons.js";
import { PageHero, Chips, levelOptions, Avatar, LevelBadge, EmptyState } from "../components/ui.js";
import { img } from "../content/media.js";
import { toastError } from "../components/feedback.js";

function Movement(n) {
  if (!n) return html`<span class="move move--same">–</span>`;
  return n > 0 ? html`<span class="move move--up">▲ ${n}</span>` : html`<span class="move move--down">▼ ${Math.abs(n)}</span>`;
}

/* Podium: steps grow in (3 → 2 → 1), players drop onto them, points count up. */
function Podium(top) {
  if (top.length < 3) return "";
  const order = [top[1], top[0], top[2]];
  return html`
    <div class="podium rk-podium">
      ${order.map((p, i) => {
        const place = ["2", "1", "3"][i];
        return html`
        <a href="${"#/players/" + p.id}" class="${"podium__item podium__item--" + place}" style="${"--o:" + ["1", "2", "0"][i]}">
          <span class="rk-podium__who">
            ${place === "1" ? html`<span class="rk-crown">${icon("crown", { size: 26 })}</span>` : ""}
            <span class="rk-podium__avatar">${Avatar({ player: p, size: "avatar--lg" })}</span>
            <strong>${loc(p)}</strong>
            <span class="text-xs muted"><span data-count="${p.points}">${fmt.number(p.points)}</span> ${t("common.pts")}</span>
          </span>
          <span class="podium__step"><span>${p.rank}</span></span>
        </a>`;
      })}
    </div>`;
}

function Table(list) {
  if (!list.length) return EmptyState({ iconName: "chart", title: t("rankings.empty") });
  const me = selectors.user()?.playerId;
  const max = Math.max(...list.map((p) => p.points), 1);
  return html`
    <div class="table-wrap rk-table">
      <table class="table">
        <thead><tr><th>${t("rankings.rank")}</th><th>${t("rankings.player")}</th><th>${t("rankings.level")}</th><th>${t("rankings.style")}</th><th style="text-align:end">${t("rankings.points")}</th></tr></thead>
        <tbody>
          ${list.map((p, i) => html`
            <tr class="${cx("rk-row", { "is-me": p.id === me, ["rk-row--top" + p.rank]: p.rank <= 3 })}" data-href="${"#/players/" + p.id}" style="${"--i:" + Math.min(i, 14)}">
              <td><span class="rk-rank">${p.rank}</span> ${Movement(p.movement)}</td>
              <td><a class="rk-player" href="${"#/players/" + p.id}">${Avatar({ player: p })}<span class="rk-name">${loc(p)} ${p.id === me ? html`<span class="badge badge--accent">${t("rankings.you")}</span>` : ""}</span></a></td>
              <td>${LevelBadge(p.level)}</td>
              <td class="muted text-sm">${t(`side.${p.side}`)} · ${t(`hand.${p.hand}`)}</td>
              <td class="rk-points">
                <span><strong>${fmt.number(p.points)}</strong> <span class="subtle text-xs">${t("common.pts")}</span></span>
                <span class="rk-bar"><span style="${"--w:" + Math.round((p.points / max) * 100) + "%"}"></span></span>
                <span class="rk-go">${icon("chevronRight", { size: 16, className: "flip-rtl" })}</span>
              </td>
            </tr>`)}
        </tbody>
      </table>
    </div>`;
}

/* Count numbers up from 0 (skipped when the user prefers reduced motion). */
function countUp(root) {
  if (prefersReducedMotion()) return;
  root.querySelectorAll("[data-count]").forEach((el) => {
    const to = Number(el.dataset.count), t0 = performance.now(), dur = 1200;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = fmt.number(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1 && el.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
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
        const podium = root.querySelector("#podium");
        patch(podium, showPodium ? Podium(list.slice(0, 3)) : "");
        patch(root.querySelector("#table"), Table(list));
        countUp(podium);
      } catch (e) { toastError(e); }
    }
    d.add(on(root, "click", "[data-action=filter]", (_, el) => {
      f.level = el.dataset.value;
      el.parentElement.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-active", c === el));
      load();
    }));
    // The whole row opens the player (the name link still works for keyboard users).
    d.add(on(root, "click", "tr[data-href]", (e, el) => { if (!e.target.closest("a")) navigate(el.dataset.href.slice(1)); }));
    d.add(on(root, "change", "select[data-key]", (_, el) => { f[el.dataset.key] = el.value; load(); }));
    d.add(on(root, "input", "input[name=q]", (_, el) => { clearTimeout(timer); timer = setTimeout(() => { f.q = el.value.trim(); load(); }, 200); }));
    d.add(() => clearTimeout(timer));
    load();
    return d.run;
  },
};
