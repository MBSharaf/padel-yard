import { html } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { selectors } from "../core/store.js";
import { navigate, rerender } from "../core/router.js";
import { on, disposer } from "../core/dom.js";
import { matchesApi } from "../services/api.js";
import { icon } from "../components/icons.js";
import { Avatar, LevelBadge, StatusBadge, Meta } from "../components/ui.js";
import { toast, toastError, confirmDialog } from "../components/feedback.js";

function TeamColumn(m, team) {
  const players = m.players.filter((p) => p.team === team);
  const slots = [players[0], players[1]];
  const won = m.result?.winner === team;
  return html`
    <div class="team ${won ? "team--won" : ""}">
      <p class="text-xs upper subtle">${t("matches.team", { team })} ${won ? "🏆" : ""}</p>
      ${slots.map((s) => s
        ? html`<a class="team__player" href="${"#/players/" + s.player.id}">${Avatar({ player: s.player })}<span><strong>${loc(s.player)}</strong><span class="text-xs muted" style="display:block">${t(`side.${s.player.side}`)} · ${s.player.points} ${t("common.pts")}</span></span></a>`
        : html`<button class="team__player team__player--empty" data-action="join" data-team="${team}">${Avatar({ empty: true })}<span class="accent">${t("matches.takeSpot")}</span></button>`)}
    </div>`;
}

export default {
  title: () => t("matches.detailTitle"),

  async render({ params }) {
    const m = await matchesApi.get(params.id);
    const me = selectors.user()?.playerId;
    const joined = m.players.some((p) => p.playerId === me);
    const isHost = m.hostId === me;
    const host = m.players.find((p) => p.playerId === m.hostId)?.player;
    const canJoin = m.status === "open" && !joined;

    return html`
      <a href="#/matches" class="back-link">${icon("chevronLeft", { className: "flip-rtl" })} ${t("nav.matches")}</a>
      <section class="card detail-hero mt-4">
        <div class="row" style="gap:var(--sp-2)">${LevelBadge(m.level)} <span class="badge">${t(`matches.type.${m.type}`)}</span> ${StatusBadge(m.status)}</div>
        <h1 class="page-head__title mt-4" tabindex="-1">${fmt.dateLong(m.date)}</h1>
        <p class="muted mt-2"><span class="trange">${fmt.time(m.start)} – ${fmt.time(m.end)}</span> · ${loc(m.location)} · ${loc(m.court)}</p>
        <div class="card__meta" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr))">
          ${Meta(t("matches.perPlayer"), fmt.money(m.pricePerPlayer))}
          ${Meta(t("matches.duration"), t("booking.minutes", { n: m.duration }))}
          ${Meta(t("matches.host"), host ? loc(host) : "—")}
          ${Meta(t("matches.players"), `${m.players.length} / ${m.maxPlayers}`)}
        </div>
        ${m.notes ? html`<p class="notice">${icon("info")} ${loc(m, "notes")}</p>` : ""}
      </section>

      <section class="card mt-6">
        <h2 class="section-title">${t("matches.lineup")}</h2>
        <div class="versus">
          ${TeamColumn(m, "A")}
          <div class="versus__vs">${m.result ? html`<span class="ltr">${m.result.sets.map((s) => s.join("-")).join(" · ")}</span>` : "VS"}</div>
          ${TeamColumn(m, "B")}
        </div>
      </section>

      <div class="row mt-6">
        ${canJoin ? html`<button class="btn btn--primary" data-action="join">${icon("plus")} ${t("matches.join", { price: fmt.money(m.pricePerPlayer) })}</button>` : ""}
        ${joined && !isHost && m.status !== "completed" ? html`<button class="btn btn--danger" data-action="leave">${t("matches.leave")}</button>` : ""}
        ${joined && m.status !== "completed" ? html`<a class="btn btn--secondary" target="_blank" rel="noopener" href="${"https://wa.me/?text=" + encodeURIComponent(`${t("matches.shareText")} ${location.href}`)}">${icon("whatsapp")} ${t("matches.invite")}</a>` : ""}
        <a class="btn btn--ghost" target="_blank" rel="noopener" href="${"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(m.location.name)}">${icon("pin")} ${t("home.directions")}</a>
      </div>`;
  },

  mount(root, { params, path }) {
    const d = disposer();
    const requireAuth = () => {
      if (selectors.isAuthed()) return true;
      navigate(`/sign-in?next=${encodeURIComponent(path)}`);
      return false;
    };
    d.add(on(root, "click", "[data-action=join]", async (_, el) => {
      if (!requireAuth()) return;
      el.disabled = true;
      try {
        await matchesApi.join(params.id);
        toast(t("matches.joined"));
        rerender();
      } catch (e) { el.disabled = false; toastError(e); }
    }));
    d.add(on(root, "click", "[data-action=leave]", async () => {
      const yes = await confirmDialog({ title: t("matches.leave"), text: t("matches.leaveConfirm"), danger: true, confirmLabel: t("matches.leave") });
      if (!yes) return;
      try { await matchesApi.leave(params.id); toast(t("matches.left")); rerender(); } catch (e) { toastError(e); }
    }));
    return d.run;
  },
};
