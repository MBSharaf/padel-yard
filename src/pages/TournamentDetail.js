import { html } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { selectors, actions } from "../core/store.js";
import { navigate } from "../core/router.js";
import { on, disposer, patch } from "../core/dom.js";
import { tournamentsApi, playersApi, authApi } from "../services/api.js";
import { icon } from "../components/icons.js";
import { LevelBadge, StatusBadge, Meta, Avatar, EmptyState } from "../components/ui.js";
import { prizeText } from "../components/cards.js";
import { openModal, toast, toastError } from "../components/feedback.js";

const teamName = (team) => team.players.map((p) => loc(p)).join(" & ");
const teamShort = (team) => team.players.map((p) => loc(p).split(" ")[0]).join(" / ");

function Groups(groups) {
  if (!groups.length) return "";
  return html`
    <section class="mt-8">
      <h2 class="section-title">${t("tournaments.groups")}</h2>
      <div class="grid grid--2">
        ${groups.map((g) => html`
          <div class="table-wrap">
            <div class="row row--between" style="padding:var(--sp-4)">
              <strong>${t("tournaments.group", { name: g.name })}</strong>
              <span class="text-xs subtle">${g.court} · ${fmt.time(g.time)}</span>
            </div>
            <table class="table">
              <thead><tr><th>#</th><th>${t("tournaments.team")}</th><th>${t("tournaments.wl")}</th><th>+/-</th><th>${t("common.pts")}</th></tr></thead>
              <tbody>
                ${g.standings.map((s, i) => html`
                  <tr class="${i < 2 ? "is-qualified" : ""}">
                    <td>${i + 1}</td><td>${teamName(s.team)}</td><td class="ltr">${s.w}-${s.l}</td>
                    <td class="ltr">${s.diff > 0 ? "+" : ""}${s.diff}</td><td><strong>${s.pts}</strong></td>
                  </tr>`)}
              </tbody>
            </table>
          </div>`)}
      </div>
      <p class="text-xs subtle mt-2">${t("tournaments.qualifyHint")}</p>
    </section>`;
}

function Bracket(rounds, championTeam) {
  if (!rounds.length) return "";
  return html`
    <section class="mt-8">
      <h2 class="section-title">${t("tournaments.knockout")}</h2>
      <div class="bracket">
        ${rounds.map((r) => html`
          <div class="bracket__round">
            <p class="text-xs upper subtle">${t(`tournaments.round.${r.round}`)}</p>
            ${r.matches.map((m) => html`
              <div class="bracket__match">
                ${[["teamA", "sa"], ["teamB", "sb"]].map(([tk, sk]) => {
                  const win = m[sk] > m[sk === "sa" ? "sb" : "sa"];
                  return html`<div class="bracket__team ${win ? "is-winner" : ""}"><span>${teamShort(m[tk])}</span><strong>${m[sk]}</strong></div>`;
                })}
              </div>`)}
          </div>`)}
        ${championTeam ? html`
          <div class="bracket__round">
            <p class="text-xs upper subtle">${t("tournaments.champion")}</p>
            <div class="champion">🏆<strong>${teamName(championTeam)}</strong></div>
          </div>` : ""}
      </div>
    </section>`;
}

export default {
  title: () => t("nav.tournaments"),

  async render({ params }) {
    const tn = await tournamentsApi.get(params.id);
    const me = selectors.user()?.playerId;
    const registered = tn.teams.some((tm) => tm.players.some((p) => p.id === me));
    const full = tn.teamsCount >= tn.maxTeams;

    return html`
      <a href="#/tournaments" class="back-link">${icon("chevronLeft", { className: "flip-rtl" })} ${t("nav.tournaments")}</a>
      <section class="card detail-hero mt-4 ${tn.status === "registration_open" ? "card--accent" : ""}">
        <div class="row" style="gap:var(--sp-2)">${LevelBadge(tn.level)} ${StatusBadge(tn.status)}</div>
        <h1 class="page-head__title mt-4" tabindex="-1">${loc(tn)}</h1>
        <div class="card__meta" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr))">
          ${Meta(t("common.date"), fmt.dateLong(tn.startsAt))}
          ${Meta(t("common.location"), loc(tn.location))}
          ${Meta(t("tournaments.deadline"), fmt.date(tn.registrationDeadline, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }))}
          ${Meta(t("tournaments.prize"), prizeText(tn.prize))}
          ${Meta(t("tournaments.entryFee"), tn.entryFeePerTeam ? fmt.money(tn.entryFeePerTeam) + " / " + t("tournaments.team") : "—")}
          ${Meta(t("tournaments.teams"), `${tn.teamsCount} / ${tn.maxTeams}`)}
        </div>
        <div class="row">
          ${tn.status === "registration_open" && !registered && !full ? html`<button class="btn btn--primary" data-action="register">${icon("trophy")} ${t("tournaments.register")}</button>` : ""}
          ${registered ? html`<span class="badge badge--success">${icon("check", { size: 14 })} ${t("tournaments.youreIn")}</span>` : ""}
          ${full && tn.status === "registration_open" ? html`<span class="badge badge--warning">${t("tournaments.full")}</span>` : ""}
          <a class="btn btn--ghost" href="#/rankings/rules">${t("rankings.rules")}</a>
        </div>
      </section>

      <section class="mt-8">
        <h2 class="section-title">${t("tournaments.roster")} <span class="subtle">(${tn.teamsCount})</span></h2>
        ${tn.teams.length ? html`
          <div class="grid grid--3">
            ${tn.teams.map((tm, i) => html`
              <div class="card row" style="padding:var(--sp-4)">
                <span class="subtle text-sm" style="width:20px">${i + 1}</span>
                <div class="avatars">${tm.players.map((p) => Avatar({ player: p }))}</div>
                <span class="text-sm">${teamName(tm)}</span>
              </div>`)}
          </div>` : EmptyState({ iconName: "users", title: t("tournaments.noTeams") })}
      </section>

      ${Groups(tn.groups)}
      ${Bracket(tn.knockout, tn.champion)}`;
  },

  mount(root, { params, path }) {
    const d = disposer();
    d.add(on(root, "click", "[data-action=register]", () => {
      if (!selectors.isAuthed()) return navigate(`/sign-in?next=${encodeURIComponent(path)}`);
      openRegister(params.id);
    }));
    return d.run;
  },
};

function openRegister(id) {
  let partnerId = null;
  openModal({
    title: t("tournaments.registerTitle"),
    body: html`
      <form id="reg" class="stack">
        <p class="muted text-sm">${t("tournaments.registerText")}</p>
        <label class="field"><span class="field__label">${t("tournaments.partner")}</span>
          <input class="input" name="q" autocomplete="off" placeholder="${t("tournaments.searchPartner")}" />
        </label>
        <div id="results" class="partner-results"></div>
        <button class="btn btn--primary btn--block" type="submit" disabled>${t("tournaments.confirmRegister")}</button>
      </form>`,
    onMount(panel, close) {
      const form = panel.querySelector("#reg");
      const submitBtn = form.querySelector("[type=submit]");
      const me = selectors.user().playerId;
      let timer;
      const search = async () => {
        const list = (await playersApi.search(form.q.value.trim())).filter((p) => p.id !== me);
        patch(panel.querySelector("#results"), list.map((p) => html`
          <button type="button" class="partner ${p.id === partnerId ? "is-active" : ""}" data-id="${p.id}">
            ${Avatar({ player: p })}<span><strong>${loc(p)}</strong><span class="text-xs muted" style="display:block">${t("levels.label", { level: p.level })} · ${p.points} ${t("common.pts")}</span></span>
          </button>`));
      };
      form.q.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(search, 200); });
      panel.querySelector("#results").addEventListener("click", (e) => {
        const b = e.target.closest(".partner");
        if (!b) return;
        partnerId = b.dataset.id;
        panel.querySelectorAll(".partner").forEach((x) => x.classList.toggle("is-active", x === b));
        submitBtn.disabled = false;
      });
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        submitBtn.disabled = true;
        try {
          await tournamentsApi.register(id, { partnerId });
          close();
          toast(t("tournaments.registered"));
          const me = await authApi.me();
          actions.updateUser({ coupons: me.coupons, points: me.points }); // re-renders the page
        } catch (err) { submitBtn.disabled = false; toastError(err); }
      });
      search();
      return () => clearTimeout(timer);
    },
  });
}
