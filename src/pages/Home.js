import { html } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { selectors } from "../core/store.js";
import { matchesApi, tournamentsApi, locationsApi } from "../services/api.js";
import { icon } from "../components/icons.js";
import { MatchCard, TournamentCard } from "../components/cards.js";
import { CourtArt } from "../components/ui.js";

export default {
  title: () => t("nav.home"),

  async render() {
    const [matches, tournaments, locations] = await Promise.all([
      matchesApi.list({ status: "open" }),
      tournamentsApi.list(),
      locationsApi.list(),
    ]);
    const featured = tournaments.find((x) => x.status === "registration_open") || tournaments[0];
    const user = selectors.user();
    const totalCourts = locations.reduce((s, l) => s + l.courts, 0);

    return html`
      <section class="hero">
        <div class="hero__content">
          <p class="eyebrow">${user ? t("home.welcomeBack", { name: loc(user).split(" ")[0] }) : t("home.eyebrow")}</p>
          <h1 class="hero__title" tabindex="-1">${t("home.title1")} <span class="accent">${t("home.title2")}</span> ${t("home.title3")}</h1>
          <p class="hero__text">${t("home.subtitle")}</p>
          <div class="row mt-6">
            <a href="#/book" class="btn btn--primary">${icon("calendar")} ${t("home.ctaBook")}</a>
            <a href="#/matches" class="btn btn--secondary">${icon("racket")} ${t("home.ctaMatch")}</a>
          </div>
        </div>
        <div class="hero__stats">
          <div><strong>${locations.length}</strong><span>${t("home.statLocations")}</span></div>
          <div><strong>${totalCourts}</strong><span>${t("home.statCourts")}</span></div>
          <div><strong>${tournaments.length}+</strong><span>${t("home.statTournaments")}</span></div>
        </div>
      </section>

      <section class="quick grid grid--3 mt-6">
        ${[
          { to: "/book", ic: "calendar", k: "book" },
          { to: "/matches/new", ic: "plus", k: "host" },
          { to: "/rankings", ic: "chart", k: "rank" },
        ].map((q) => html`
          <a href="${"#" + q.to}" class="card card--hover quick__item">
            <span class="quick__icon">${icon(q.ic)}</span>
            <span><strong>${t(`home.quick.${q.k}.title`)}</strong><span class="text-sm muted" style="display:block">${t(`home.quick.${q.k}.text`)}</span></span>
          </a>`)}
      </section>

      ${featured ? html`
        <section class="mt-8">
          <div class="row row--between"><h2 class="section-title">${t("home.featuredTournament")}</h2><a class="text-sm accent" href="#/tournaments">${t("common.viewAll")}</a></div>
          <div class="grid grid--2">${TournamentCard(featured)}
            <div class="card stack">
              <p class="eyebrow">${t("home.howPoints")}</p>
              <p class="muted">${t("home.howPointsText")}</p>
              <ul class="checklist">
                <li>${icon("check")} ${t("home.points1")}</li>
                <li>${icon("check")} ${t("home.points2")}</li>
                <li>${icon("check")} ${t("home.points3")}</li>
              </ul>
              <a class="btn btn--outline" href="#/rankings/rules">${t("rankings.rules")}</a>
            </div>
          </div>
        </section>` : ""}

      <section class="mt-8">
        <div class="row row--between"><h2 class="section-title">${t("home.openMatches")}</h2><a class="text-sm accent" href="#/matches">${t("common.viewAll")}</a></div>
        <div class="grid grid--3">${matches.slice(0, 3).map(MatchCard)}</div>
      </section>

      <section class="mt-8">
        <h2 class="section-title">${t("home.locations")}</h2>
        <div class="grid grid--3">
          ${locations.map((l) => html`
            <article class="card location-card">
              ${CourtArt()}
              <div class="mt-4 row row--between">
                <div>
                  <h3 class="card__title">${loc(l)}</h3>
                  <p class="text-sm muted">${icon("pin", { size: 14, className: "inline-icon" })} ${loc(l, "area")} · ${t("home.courtsCount", { n: l.courts })}</p>
                </div>
                <span class="text-xs subtle">${t("home.from")} ${fmt.money(l.offPeakPrice)}</span>
              </div>
              <div class="row mt-4">
                <a class="btn btn--primary btn--sm" href="${"#/book?location=" + l.id}">${t("home.bookHere")}</a>
                <a class="btn btn--ghost btn--sm" target="_blank" rel="noopener" href="${"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(l.mapsQuery)}">${icon("pin")} ${t("home.directions")}</a>
              </div>
            </article>`)}
        </div>
      </section>

      <section class="grid grid--2 mt-8">
        <a href="#/academy" class="card card--hover promo">
          <p class="eyebrow">${t("nav.academy")}</p>
          <h3 class="card__title mt-2">${t("home.academyTitle")}</h3>
          <p class="muted text-sm mt-2">${t("home.academyText")}</p>
          <span class="accent text-sm mt-4" style="display:inline-flex;gap:6px;align-items:center">${t("home.learnMore")} ${icon("arrowRight", { size: 16, className: "flip-rtl" })}</span>
        </a>
        <a href="#/shop" class="card card--hover promo">
          <p class="eyebrow">${t("nav.shop")}</p>
          <h3 class="card__title mt-2">${t("home.shopTitle")}</h3>
          <p class="muted text-sm mt-2">${t("home.shopText")}</p>
          <span class="accent text-sm mt-4" style="display:inline-flex;gap:6px;align-items:center">${t("home.learnMore")} ${icon("arrowRight", { size: 16, className: "flip-rtl" })}</span>
        </a>
      </section>`;
  },
};
