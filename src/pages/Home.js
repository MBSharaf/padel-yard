/**
 * Home — the public website landing page (Apple-style: black 3D stage, alternating
 * charcoal / silver bands, edge-bleeding carousels, sticky storytelling).
 */
import { html } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { selectors } from "../core/store.js";
import { disposer } from "../core/dom.js";
import { scrollScene, brightenHeadlines, tilt, prefersReducedMotion } from "../core/motion.js";
import { matchesApi, tournamentsApi, locationsApi, offersApi } from "../services/api.js";
import { img, locationImg, tournamentImg } from "../content/media.js";
import { icon } from "../components/icons.js";
import { Carousel, mountCarousels } from "../components/Carousel.js";
import { MatchCard, prizeText } from "../components/cards.js";
import { LevelBadge } from "../components/ui.js";
import { mountHero3D } from "../components/Hero3D.js";

const CHAPTERS = [
  { to: "/book", photo: "courtBlue", k: "book" },
  { to: "/matches", photo: "squad", k: "matches" },
  { to: "/tournaments", photo: "handshake", k: "tournaments" },
  { to: "/rankings", photo: "overhead", k: "rankings" },
  { to: "/academy", photo: "player", k: "academy" },
  { to: "/offers", photo: "smash", k: "offers", isNew: true },
  { to: "/shop", photo: "rackets", k: "shop" },
];

const OfferSlide = (o) => html`
  <article class="offer">
    <img class="offer__img" src="${img(o.image, 1800)}" alt="" loading="lazy" />
    <div class="offer__shade"></div>
    <div class="offer__body">
      ${o.discount ? html`<p class="offer__discount"><span class="ltr">-${o.discount}%</span></p>` : ""}
      <h3 class="offer__title">${loc(o, "title")}</h3>
      <p class="offer__text">${loc(o, "text")}</p>
      <div class="row mt-6">
        <a class="btn btn--primary" href="${"#" + o.link}">${t("offers.use")}</a>
        <span class="offer__code">${t("offers.code")} <strong>${o.code}</strong></span>
      </div>
    </div>
  </article>`;

const LocationSlide = (l) => html`
  <a class="venue" href="${"#/book?location=" + l.id}" data-tilt>
    <div class="venue__media"><img src="${locationImg(l.id, 900)}" alt="${loc(l)}" loading="lazy" /><span class="venue__glare"></span></div>
    <div class="venue__body">
      <p class="venue__area">${loc(l, "area")}</p>
      <h3 class="venue__name">${loc(l)}</h3>
      <p class="venue__meta">${t(l.courts === 1 ? "home.courtsCountOne" : "home.courtsCount", { n: l.courts })} · ${t("home.from")} ${fmt.money(l.offPeakPrice)} ${t("home.perHour")}</p>
      <span class="venue__cta">${t("home.bookHere")} ${icon("chevronRight", { size: 16, className: "flip-rtl" })}</span>
    </div>
  </a>`;

/* Mock booking screens. Each plays a short animation when it gets `.is-play`. */
const SCREENS = [
  (locations) => html`<p class="phone__title">${t("booking.pickLocation")}</p>
      ${locations.slice(0, 3).map((l, i) => html`
        <div class="phone__loc ${i === 0 ? "is-on" : ""}" style="${"--i:" + i}">
          <img src="${locationImg(l.id, 400)}" alt="" loading="lazy" />
          <div class="phone__locText"><b>${loc(l)}</b><small>${loc(l, "area")}</small></div>
          ${i === 0 ? html`<span class="phone__tick">${icon("check", { size: 14 })}</span>` : ""}
        </div>`)}`,
  () => html`<p class="phone__title">${t("booking.pickTime")}</p>
      <div class="phone__slots">${Array.from({ length: 12 }, (_, i) => html`<span class="${i === 7 ? "is-on" : ""}" style="${"--i:" + i}">${fmt.time(`${String(17 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`)}</span>`)}</div>`,
  () => html`<div class="phone__check">${icon("check", { size: 30 })}</div>
      <p class="phone__title" style="text-align:center">${t("booking.successTitle")}</p>
      <div class="phone__ticket"><span>PY-4821</span>${icon("qr", { size: 46 })}</div>`,
];

const Phone = (locations) => html`
  <div class="phone" aria-hidden="true">
    <div class="phone__notch"></div>
    ${SCREENS.map((s, i) => html`<div class="phone__screen" data-screen="${i}">${s(locations)}</div>`)}
  </div>`;

export default {
  title: () => t("nav.home"),

  async render() {
    const [matches, tournaments, locations, offers] = await Promise.all([
      matchesApi.list({ status: "open" }), tournamentsApi.list(), locationsApi.list(), offersApi.list(),
    ]);
    const featured = tournaments.find((x) => x.status === "registration_open") || tournaments[0];
    const user = selectors.user();

    return html`
      <section class="stage" id="stage">
        <div class="stage__canvas" id="hero3d"><img class="stage__fallback" src="${img("racketBall", 1600)}" alt="" /></div>
        <div class="stage__copy stage__copy--a">
          <h1 class="stage__title" tabindex="-1">${user ? t("home2.titleUser", { name: loc(user).split(" ")[0] }) : t("home2.title")}</h1>
          <p class="stage__lead">${t("home2.lead")}</p>
          <div class="stage__ctas">
            <a href="#/book" class="btn btn--primary btn--lg">${t("home.ctaBook")}</a>
            <a href="#/matches" class="link-chevron">${t("home.ctaMatch")} ${icon("chevronRight", { size: 18, className: "flip-rtl" })}</a>
          </div>
        </div>
        <div class="stage__copy stage__copy--b" aria-hidden="true">
          <p class="stage__title stage__title--b">${t("home2.title2")}</p>
          <p class="stage__lead">${t("home2.lead2")}</p>
        </div>
        <div class="stage__hint" aria-hidden="true"><span></span></div>
      </section>

      <nav class="chapters" aria-label="${t("nav.main")}">
        <ul>
          ${CHAPTERS.map((c) => html`<li><a href="${"#" + c.to}"><span class="chapters__thumb"><img src="${img(c.photo, 240)}" alt="" draggable="false" /></span><span class="chapters__label">${t(`nav.${c.k}`)}</span>${c.isNew ? html`<span class="chapters__new">${t("home2.new")}</span>` : ""}</a></li>`)}
        </ul>
      </nav>

      <section class="band band--dark">
        <div class="band__head">
          <h2 class="band__title" data-brighten>${t("home2.offersTitle")}</h2>
          <a class="link-chevron" href="#/offers">${t("home2.allOffers")} ${icon("chevronRight", { size: 16, className: "flip-rtl" })}</a>
        </div>
        ${Carousel({ id: "offers", label: t("home2.offersTitle"), slides: offers.map(OfferSlide), variant: "hero", autoplay: 6000 })}
      </section>

      <section class="band band--light">
        <div class="band__head">
          <h2 class="band__title" data-brighten>${t("home2.venuesTitle")}</h2>
          <a class="link-chevron" href="#/book">${t("home2.seeAvailability")} ${icon("chevronRight", { size: 16, className: "flip-rtl" })}</a>
        </div>
        ${Carousel({ id: "venues", label: t("home2.venuesTitle"), slides: locations.map(LocationSlide), variant: "cards", dots: false })}
      </section>

      <section class="story" id="story">
        <div class="story__inner">
          <div class="story__visual">${Phone(locations)}</div>
          <div class="story__steps">
            <h2 class="band__title" data-brighten>${t("home2.storyTitle")}</h2>
            ${[0, 1, 2].map((i) => html`
              <div class="story__step" data-step="${i}">
                <span class="story__num">${i + 1}</span>
                <h3>${t(`home2.step${i + 1}`)}</h3>
                <p>${t(`home2.step${i + 1}Text`)}</p>
                <div class="story__mini" aria-hidden="true"><div class="phone__screen is-active">${SCREENS[i](locations)}</div></div>
              </div>`)}
            <a href="#/book" class="btn btn--primary btn--lg">${t("home.ctaBook")}</a>
          </div>
        </div>
      </section>

      <section class="band band--light">
        <div class="tiles">
          ${featured ? html`
            <a class="tile tile--dark tile--wide" href="${"#/tournaments/" + featured.id}">
              <img class="tile__img" src="${tournamentImg(featured.id, 1600)}" alt="" loading="lazy" />
              <div class="tile__body">
                <div class="row" style="justify-content:center">${LevelBadge(featured.level)}</div>
                <h3 class="tile__title">${loc(featured)}</h3>
                <p class="tile__text">${fmt.dateLong(featured.startsAt)} · ${loc(featured.location)}</p>
                <p class="tile__text">${prizeText(featured.prize)}</p>
                <div class="tile__ctas"><span class="btn btn--primary btn--sm">${featured.status === "registration_open" ? t("tournaments.register") : t("tournaments.view")}</span></div>
              </div>
            </a>` : ""}
          <a class="tile tile--light" href="#/academy">
            <div class="tile__body">
              <h3 class="tile__title">${t("home.academyTitle")}</h3>
              <p class="tile__text">${t("home.academyText")}</p>
              <div class="tile__ctas"><span class="link-chevron">${t("home.learnMore")} ${icon("chevronRight", { size: 16, className: "flip-rtl" })}</span></div>
            </div>
            <img class="tile__img tile__img--bottom" src="${img("player", 1200)}" alt="" loading="lazy" />
          </a>
          <a class="tile tile--dark" href="#/rankings">
            <img class="tile__img" src="${img("reach", 1200)}" alt="" loading="lazy" />
            <div class="tile__body">
              <h3 class="tile__title">${t("home2.rankTitle")}</h3>
              <p class="tile__text">${t("home2.rankText")}</p>
              <div class="tile__ctas"><span class="link-chevron">${t("rankings.viewRankings")} ${icon("chevronRight", { size: 16, className: "flip-rtl" })}</span></div>
            </div>
          </a>
          <a class="tile tile--light tile--wide" href="#/shop">
            <div class="tile__body">
              <h3 class="tile__title">${t("home.shopTitle")}</h3>
              <p class="tile__text">${t("home.shopText")}</p>
              <div class="tile__ctas"><span class="link-chevron">${t("home2.shopCta")} ${icon("chevronRight", { size: 16, className: "flip-rtl" })}</span></div>
            </div>
            <img class="tile__img tile__img--bottom" src="${img("rackets", 1600)}" alt="" loading="lazy" />
          </a>
        </div>
      </section>

      ${matches.length ? html`
        <section class="band band--dark">
          <div class="band__head">
            <h2 class="band__title" data-brighten>${t("home2.matchesTitle")}</h2>
            <a class="link-chevron" href="#/matches">${t("common.viewAll")} ${icon("chevronRight", { size: 16, className: "flip-rtl" })}</a>
          </div>
          ${Carousel({ id: "matches", label: t("home2.matchesTitle"), slides: matches.map(MatchCard), variant: "cards", dots: false })}
        </section>` : ""}

      <section class="finale">
        <img class="finale__img" src="${img("rally", 2000)}" alt="" loading="lazy" />
        <div class="finale__shade"></div>
        <div class="finale__body">
          <h2 class="finale__title">${t("home2.finaleTitle")}</h2>
          <p class="finale__text">${t("home2.finaleText")}</p>
          <div class="stage__ctas"><a class="btn btn--primary btn--lg" href="#/book">${t("home.ctaBook")}</a>
            ${user ? "" : html`<a class="link-chevron" href="#/sign-up">${t("auth.createAccount")} ${icon("chevronRight", { size: 18, className: "flip-rtl" })}</a>`}</div>
        </div>
      </section>`;
  },

  mount(root) {
    const d = disposer();
    d.add(mountCarousels(root));
    d.add(tilt(root));

    // 3D hero
    let hero = null;
    let alive = true;
    mountHero3D(root.querySelector("#hero3d")).then((h) => { if (alive) hero = h; else h.dispose(); });
    d.add(() => { alive = false; hero?.dispose(); });

    // Story: the active step drives which phone screen shows (works without GSAP too).
    const steps = [...root.querySelectorAll(".story__step")];
    const screens = [...root.querySelectorAll(".phone .phone__screen")];
    const minis = [...root.querySelectorAll(".story__mini .phone__screen")];
    const motion = !prefersReducedMotion();
    // Restart the screen's CSS animation (remove, force a reflow, add again).
    const play = (el) => { el.classList.remove("is-play"); void el.offsetWidth; el.classList.add("is-play"); };
    if (motion) [...screens, ...minis].forEach((s) => s.classList.add("is-armed"));
    let current = -1;
    const activate = (i) => {
      if (i === current) return;
      current = i;
      steps.forEach((s, j) => s.classList.toggle("is-active", j === i));
      screens.forEach((s, j) => {
        s.classList.toggle("is-active", j === i);
        if (j === i && motion) play(s); else s.classList.remove("is-play");
      });
    };
    activate(0);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.isIntersecting && activate(Number(e.target.dataset.step)));
    }, { rootMargin: "-45% 0px -45% 0px" });
    steps.forEach((s) => io.observe(s));
    d.add(() => io.disconnect());

    // Phones: each step has its own mini screen; play it when it is well inside the viewport,
    // reset it once it has fully left so it replays on the way back.
    const mio = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.intersectionRatio >= 0.45) { if (!e.target.classList.contains("is-play")) play(e.target); }
        else if (!e.isIntersecting) e.target.classList.remove("is-play");
      });
    }, { threshold: [0, 0.45] });
    if (motion) minis.forEach((m) => mio.observe(m));
    d.add(() => mio.disconnect());

    // Scroll choreography
    const scene = scrollScene(root, ({ gsap }) => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: "#stage", start: "top top", end: "+=110%", scrub: 0.6, pin: true,
          onUpdate: (self) => hero?.setProgress(self.progress),
        },
      });
      tl.to(".stage__copy--a", { opacity: 0, y: -60, ease: "power1.in", duration: 0.45 }, 0)
        .to(".stage__hint", { opacity: 0, duration: 0.1 }, 0)
        .fromTo(".stage__copy--b", { opacity: 0, y: 60, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.4 }, 0.55);

      brightenHeadlines(gsap);

      gsap.fromTo(".finale__img", { yPercent: -12, scale: 1.12 }, {
        yPercent: 12, scale: 1, ease: "none",
        scrollTrigger: { trigger: ".finale", start: "top bottom", end: "bottom top", scrub: true },
      });
      gsap.from(".tile", {
        y: 40, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.12,
        scrollTrigger: { trigger: ".tiles", start: "top 80%" },
      });
    });
    d.add(() => scene.then((c) => c()));

    if (prefersReducedMotion()) root.querySelector(".stage__copy--b")?.classList.add("is-static");
    return d.run;
  },
};
