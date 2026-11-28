/** Domain cards: matches, tournaments, bookings. */
import { html } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { icon } from "./icons.js";
import { Avatar, LevelBadge, StatusBadge, Meta } from "./ui.js";
import { tournamentImg } from "../content/media.js";

export function MatchCard(m) {
  const slots = Array.from({ length: m.maxPlayers }, (_, i) => m.players[i]);
  return html`
    <article class="card card--hover match-card">
      <div class="row row--between">
        <div class="row" style="gap:var(--sp-2)">${LevelBadge(m.level)} <span class="badge">${t(`matches.type.${m.type}`)}</span></div>
        ${StatusBadge(m.status)}
      </div>
      <div class="card__meta">
        ${Meta(t("common.date"), fmt.date(m.date))}
        ${Meta(t("common.time"), html`<span class="trange">${fmt.time(m.start)} – ${fmt.time(m.end)}</span>`)}
        ${Meta(t("common.location"), loc(m.location))}
        ${Meta(t("matches.perPlayer"), fmt.money(m.pricePerPlayer))}
      </div>
      <div class="row row--between">
        <div class="avatars">${slots.map((s) => Avatar({ player: s?.player, empty: !s }))}</div>
        <span class="text-sm ${m.spotsLeft ? "accent" : "subtle"}">
          ${m.status === "completed" && m.result ? html`<span class="ltr">${m.result.sets.map((s) => s.join("-")).join("  ")}</span>` : m.spotsLeft ? t("matches.spotsLeft", { n: m.spotsLeft }) : t("matches.full")}
        </span>
      </div>
      <a href="${"#/matches/" + m.id}" class="btn btn--secondary btn--block mt-4">${t("matches.details")} ${icon("arrowRight", { className: "flip-rtl" })}</a>
    </article>`;
}

export function prizeText(prize) {
  if (!prize) return "—";
  if (prize.voucher) return loc(prize, "voucher");
  return [prize.cash && fmt.money(prize.cash), prize.points && `${prize.points} ${t("common.pts")}`, prize.coupons && `${prize.coupons} ${t("common.coupons")}`].filter(Boolean).join(" · ");
}

export function TournamentCard(tn) {
  const pct = Math.round((tn.teamsCount / tn.maxTeams) * 100);
  return html`
    <article class="card card--hover ${tn.status === "registration_open" ? "card--accent" : ""}">
      <div class="card-media"><img src="${tournamentImg(tn.id, 800)}" alt="" loading="lazy" />${StatusBadge(tn.status)}</div>
      <div class="row row--between">${LevelBadge(tn.level)}</div>
      <h3 class="card__title mt-4">${loc(tn)}</h3>
      <div class="card__meta">
        ${Meta(t("common.date"), fmt.date(tn.startsAt, { day: "numeric", month: "short", year: "numeric" }))}
        ${Meta(t("common.location"), loc(tn.location))}
        ${Meta(t("tournaments.prize"), prizeText(tn.prize))}
        ${Meta(t("tournaments.deadline"), fmt.date(tn.registrationDeadline))}
      </div>
      <div class="row row--between text-xs muted"><span>${t("tournaments.teams")}</span><span>${tn.teamsCount} / ${tn.maxTeams}</span></div>
      <div class="progress mt-2"><div class="progress__bar" style="${`width:${pct}%`}"></div></div>
      ${tn.champion ? html`<p class="text-sm mt-4">🏆 ${tn.champion.players.map((p) => loc(p)).join(" & ")}</p>` : ""}
      <a href="${"#/tournaments/" + tn.id}" class="btn ${tn.status === "registration_open" ? "btn--primary" : "btn--secondary"} btn--block mt-4">
        ${tn.status === "registration_open" ? t("tournaments.register") : t("tournaments.view")}
      </a>
    </article>`;
}

export function BookingRow(b, { cancellable = true } = {}) {
  const upcoming = b.status === "confirmed" && new Date(`${b.date}T${b.start}`) > new Date();
  return html`
    <article class="card booking-row">
      <div class="booking-row__date">
        <span class="text-xs upper subtle">${fmt.date(b.date, { month: "short" })}</span>
        <strong>${Number(b.date.slice(8))}</strong>
      </div>
      <div style="flex:1;min-width:0">
        <p style="font-weight:600">${loc(b.location)} · ${loc(b.court)}</p>
        <p class="text-sm muted"><span class="trange">${fmt.time(b.start)} – ${fmt.time(b.end)}</span> · ${fmt.money(b.price)}</p>
        <div class="row mt-2" style="gap:var(--sp-2)">${StatusBadge(b.status)} ${StatusBadge(b.paymentStatus)} <span class="badge">${icon("qr", { size: 12 })} ${b.code}</span></div>
      </div>
      ${upcoming && cancellable ? html`<button class="btn btn--ghost btn--sm" data-action="cancel-booking" data-id="${b.id}">${t("common.cancel")}</button>` : ""}
    </article>`;
}
