/**
 * Player profile. Used for both /profile (me, with bookings) and /players/:id (public).
 */
import { html, cx } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { selectors } from "../core/store.js";
import { rerender } from "../core/router.js";
import { on, disposer, patch } from "../core/dom.js";
import { playersApi, bookingsApi, rankingsApi } from "../services/api.js";
import { icon } from "../components/icons.js";
import { Avatar, LevelBadge, EmptyState } from "../components/ui.js";
import { MatchCard, BookingRow } from "../components/cards.js";
import { toast, toastError, confirmDialog } from "../components/feedback.js";

function PointsChart(history) {
  const max = Math.max(...history, 1);
  const months = history.map((_, i) => { const d = new Date(); d.setMonth(d.getMonth() - (history.length - 1 - i)); return fmt.date(d, { month: "short" }); });
  return html`
    <figure class="bars" aria-label="${t("profile.pointsHistory")}">
      ${history.map((v, i) => html`
        <div class="bars__col">
          <span class="bars__value">${fmt.number(v)}</span>
          <div class="bars__bar ${i === history.length - 1 ? "is-current" : ""}" style="${`height:${Math.max(6, (v / max) * 100)}%`}"></div>
          <span class="bars__label">${months[i]}</span>
        </div>`)}
    </figure>`;
}

function LevelProgress(points, levels) {
  const cur = [...levels].reverse().find((l) => points >= l.min);
  const next = levels[levels.indexOf(cur) + 1];
  if (!next) return html`<p class="text-sm muted">${t("profile.topLevel")}</p>`;
  const pct = Math.round(((points - cur.min) / (next.min - cur.min)) * 100);
  return html`
    <div class="row row--between text-xs muted"><span>${t("levels.label", { level: cur.code })}</span><span>${t("profile.toNext", { n: fmt.number(next.min - points), level: next.code })}</span></div>
    <div class="progress mt-2"><div class="progress__bar" style="${`width:${pct}%`}"></div></div>`;
}

export default {
  title: ({ path }) => (path === "/profile" ? t("nav.profile") : t("profile.player")),

  async render({ params, path }) {
    const own = path === "/profile";
    const id = own ? selectors.user().playerId : params.id;
    if (own && !id) return EmptyState({ iconName: "user", title: t("profile.adminNoPlayer"), action: html`<a class="btn btn--primary" href="#/admin">${t("nav.dashboard")}</a>` });
    const [p, levels, bookings] = await Promise.all([playersApi.get(id), rankingsApi.levels(), own ? bookingsApi.mine() : Promise.resolve([])]);
    const user = selectors.user();
    this._own = own;
    const winRate = p.stats.played ? Math.round((p.stats.wins / p.stats.played) * 100) : 0;
    const upcomingBookings = bookings.filter((b) => b.status === "confirmed" && new Date(`${b.date}T${b.start}`) > new Date());
    const pastBookings = bookings.filter((b) => !upcomingBookings.includes(b));

    return html`
      <section class="card profile-hero">
        <div class="row" style="gap:var(--sp-5)">
          ${Avatar({ player: p, size: "avatar--lg" })}
          <div style="flex:1;min-width:200px">
            <h1 class="page-head__title" tabindex="-1">${loc(p)}</h1>
            <div class="row mt-2" style="gap:var(--sp-2)">${LevelBadge(p.level)} <span class="badge">${t(`side.${p.side}`)}</span> <span class="badge">${t(`hand.${p.hand}`)}</span></div>
          </div>
          ${own ? html`<div class="profile-coupons">${icon("coins")}<strong>${user.coupons}</strong><span class="text-xs muted">${t("common.coupons")}</span></div>` : ""}
        </div>
        <div class="mt-6">${LevelProgress(p.points, levels)}</div>
      </section>

      <section class="grid grid--4 mt-6">
        ${[
          [fmt.number(p.points), t("common.pts")],
          [`#${p.rank}`, t("profile.rank")],
          [p.stats.played, t("profile.played")],
          [`${winRate}%`, t("profile.winRate")],
        ].map(([v, l]) => html`<div class="card stat"><div class="stat__value">${v}</div><div class="stat__label">${l}</div></div>`)}
      </section>

      <section class="grid grid--2 mt-6">
        <div class="card"><h2 class="card__title">${t("profile.pointsHistory")}</h2>${PointsChart(p.pointsHistory)}</div>
        <div class="card">
          <h2 class="card__title">${t("profile.badges")}</h2>
          <div class="badges-grid mt-4">${p.badges.map((b) => html`<div class="badge-tile">${icon(b.icon === "racket" ? "racket" : b.icon)}<span class="text-xs">${loc(b)}</span></div>`)}</div>
        </div>
      </section>

      <div class="tabs mt-8" role="tablist">
        ${own ? html`<button class="is-active" data-action="tab" data-value="bookings">${t("profile.myBookings")} (${upcomingBookings.length})</button>` : ""}
        <button class="${cx({ "is-active": !own })}" data-action="tab" data-value="upcoming">${t("profile.upcomingMatches")} (${p.upcomingMatches.length})</button>
        <button data-action="tab" data-value="recent">${t("profile.recentMatches")}</button>
        ${own ? html`<button data-action="tab" data-value="history">${t("profile.bookingHistory")}</button>` : ""}
      </div>
      <div id="tab-body"></div>`;
  },

  mount(root, ctx) {
    const d = disposer();
    const own = this._own;
    let cache = null;
    const load = async () => {
      if (cache) return cache;
      const id = own ? selectors.user().playerId : ctx.params.id;
      const [p, bookings] = await Promise.all([playersApi.get(id), own ? bookingsApi.mine() : []]);
      cache = { p, bookings };
      return cache;
    };
    async function show(tab) {
      const { p, bookings } = await load();
      const now = new Date();
      const upcoming = bookings.filter((b) => b.status === "confirmed" && new Date(`${b.date}T${b.start}`) > now);
      const views = {
        bookings: () => upcoming.length ? html`<div class="stack">${upcoming.map((b) => BookingRow(b))}</div>`
          : EmptyState({ iconName: "calendar", title: t("profile.noBookings"), action: html`<a class="btn btn--primary" href="#/book">${t("home.ctaBook")}</a>` }),
        history: () => {
          const past = bookings.filter((b) => !upcoming.includes(b));
          return past.length ? html`<div class="stack">${past.map((b) => BookingRow(b, { cancellable: false }))}</div>` : EmptyState({ iconName: "clock", title: t("profile.noHistory") });
        },
        upcoming: () => p.upcomingMatches.length ? html`<div class="grid grid--3">${p.upcomingMatches.map(MatchCard)}</div>`
          : EmptyState({ iconName: "racket", title: t("profile.noMatches"), action: html`<a class="btn btn--primary" href="#/matches">${t("home.ctaMatch")}</a>` }),
        recent: () => p.recentMatches.length ? html`<div class="grid grid--3">${p.recentMatches.map(MatchCard)}</div>` : EmptyState({ iconName: "racket", title: t("profile.noRecent") }),
      };
      patch(root.querySelector("#tab-body"), views[tab]());
    }
    d.add(on(root, "click", "[data-action=tab]", (_, el) => {
      root.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("is-active", b === el));
      show(el.dataset.value);
    }));
    d.add(on(root, "click", "[data-action=cancel-booking]", async (_, el) => {
      const yes = await confirmDialog({ title: t("profile.cancelTitle"), text: t("profile.cancelText"), danger: true, confirmLabel: t("profile.cancelBooking") });
      if (!yes) return;
      try { await bookingsApi.cancel(el.dataset.id); toast(t("profile.cancelled")); rerender(); } catch (e) { toastError(e); }
    }));
    if (root.querySelector(".tabs")) show(own ? "bookings" : "upcoming");
    return d.run;
  },
};
