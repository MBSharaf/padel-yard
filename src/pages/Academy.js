import { html, cx } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { selectors } from "../core/store.js";
import { on, disposer, patch } from "../core/dom.js";
import { academyApi } from "../services/api.js";
import { config } from "../services/config.js";
import { icon } from "../components/icons.js";
import { initials } from "../components/ui.js";
import { img } from "../content/media.js";
import { countUp, tilt } from "../core/motion.js";
import { openModal, toast, toastError } from "../components/feedback.js";

const CATEGORIES = ["private", "duo", "group", "fitness"];
const CAT_ICON = { private: "user", duo: "users", group: "grid", fitness: "bolt" };
const COACH_PHOTOS = ["player", "overhead", "smash", "reach", "rally", "squad"];
const INCLUDES = ["coach", "court", "gear", "report"];
const WHY = [["shield", "coach"], ["chart", "plan"], ["trophy", "track"]];

/* Category switcher with a sliding pill, then the plan cards. */
function Programs(programs, category) {
  const idx = CATEGORIES.indexOf(category);
  return html`
    <div class="ac-seg" role="tablist" style="${"--idx:" + idx}">
      <span class="ac-seg__pill" aria-hidden="true"></span>
      ${CATEGORIES.map((c) => html`<button class="${cx({ "is-active": c === category })}" role="tab" aria-selected="${String(c === category)}" data-action="category" data-value="${c}">${icon(CAT_ICON[c], { size: 16 })}<span>${t(`academy.cat.${c}`)}</span></button>`)}
    </div>
    <div id="plans">${Plans(programs, category)}</div>`;
}

function Plans(programs, category) {
  const list = programs.filter((p) => p.category === category).sort((a, b) => a.sessions - b.sessions);
  const base = list[0] ? list[0].price / list[0].sessions : 0;
  return html`
    <p class="ac-cat-text">${t(`academy.catText.${category}`)}</p>
    <div class="ac-plans">
      ${list.map((p, i) => {
        const per = Math.round(p.price / p.sessions);
        const save = base ? Math.round((1 - per / base) * 100) : 0;
        return html`
        <article class="${cx("ac-plan", { "ac-plan--popular": p.popular })}" style="${"--i:" + i}">
          ${p.popular ? html`<span class="ac-plan__ribbon">${icon("flame", { size: 14 })} ${t("academy.popular")}</span>` : ""}
          <div class="ac-plan__head">
            <span class="ac-plan__icon">${icon(CAT_ICON[category], { size: 22 })}</span>
            <span class="badge">${t("academy.weeks", { n: p.weeks })}</span>
          </div>
          <p class="ac-plan__sessions">${t("academy.sessions", { n: p.sessions })}</p>
          <p class="ac-plan__price">${fmt.money(p.price)} <span>/ ${t("academy.perPerson")}</span></p>
          <p class="ac-plan__per">${t("academy.perSession", { price: fmt.money(per) })} ${save > 0 ? html`<span class="ac-save">${t("academy.save", { n: save })}</span>` : ""}</p>
          <ul class="ac-plan__list">
            <li class="ac-plan__label">${t("academy.includes")}</li>
            ${INCLUDES.map((k) => html`<li>${icon("check", { size: 14 })} ${t(`academy.inc.${k}`)}</li>`)}
          </ul>
          <button class="${"btn btn--block ac-plan__btn " + (p.popular ? "btn--primary" : "btn--secondary")}" data-action="enroll" data-id="${p.id}">${t("academy.choose")}</button>
        </article>`;
      })}
    </div>`;
}

function Stars(rating) {
  const full = Math.round(rating);
  return html`<span class="ac-stars" aria-label="${String(rating)}">${[0, 1, 2, 3, 4].map((i) => html`<span class="${cx({ "is-on": i < full })}">${icon("star", { size: 14 })}</span>`)}</span>`;
}

function Coaches(coaches) {
  return html`
    <div class="ac-coaches">
      ${coaches.map((c, i) => html`
        <article class="ac-coach" style="${"--i:" + i}" data-tilt>
          <div class="ac-coach__media">
            <img src="${img(COACH_PHOTOS[i % COACH_PHOTOS.length], 700)}" alt="" loading="lazy" />
            <span class="ac-coach__title">${t(`academy.title.${c.title}`)}</span>
          </div>
          <div class="ac-coach__body">
            <span class="avatar avatar--lg ac-coach__avatar">${initials(c.name.replace(/^Coach\s+/, ""))}</span>
            <h3 class="ac-coach__name">${loc(c)}</h3>
            <p class="ac-coach__meta">${Stars(c.rating)} <strong>${c.rating}</strong> <span>· ${t("academy.reviews", { n: c.reviews })}</span></p>
            <p class="ac-coach__meta">${t("academy.years", { n: c.years })}</p>
            <div class="ac-chips">${c.specialties.map((s) => html`<span class="badge">${t(`academy.spec.${s}`)}</span>`)}</div>
            <p class="ac-coach__where">${icon("pin", { size: 14 })} ${c.locations.map((l) => loc(l)).join("، ")}</p>
            <button class="btn btn--secondary btn--block ac-coach__btn" data-action="trial" data-coach="${c.id}">${t("academy.bookWithCoach")}</button>
          </div>
        </article>`)}
    </div>`;
}

export default {
  title: () => t("nav.academy"),

  async render({ query }) {
    const [stats, programs, coaches] = await Promise.all([academyApi.stats(), academyApi.programs(), academyApi.coaches()]);
    this._data = { programs, coaches };
    const tab = query.tab === "coaches" ? "coaches" : "programs";
    const STAT = [
      ["users", stats.playersTrained, "+", "statPlayers"], ["academy", stats.coaches, "", "statCoaches"],
      ["grid", stats.courts, "", "statCourts"], ["calendar", stats.years, "", "statYears"],
    ];
    return html`
      <header class="page-hero page-hero--tall ac-hero">
        <img class="page-hero__img" src="${img("player", 2000)}" alt="" />
        <h1 tabindex="-1">${t("academy.heroTitle")}</h1>
        <p>${t("academy.heroText")}</p>
        <div class="row">
          <button class="btn btn--primary btn--lg ac-shine" data-action="trial">${t("academy.freeTrial")}</button>
          <a class="btn btn--secondary btn--lg" href="${"https://wa.me/" + config.WHATSAPP_NUMBER}" target="_blank" rel="noopener">${icon("whatsapp")} ${t("academy.whatsapp")}</a>
        </div>
      </header>

      <div class="ac-stats">
        ${STAT.map(([ic, n, suf, k], i) => html`
          <div class="ac-stat" style="${"--i:" + i}">
            <span class="ac-stat__icon">${icon(ic, { size: 20 })}</span>
            <strong><span class="ltr" data-count="${n}" data-suffix="${suf}">${fmt.number(n)}${suf}</span></strong>
            <span>${t(`academy.${k}`)}</span>
          </div>`)}
      </div>

      <section class="ac-why">
        <h2 class="ac-h2" data-reveal>${t("academy.whyTitle")}</h2>
        <div class="ac-why__grid">
          ${WHY.map(([ic, k], i) => html`
            <div class="ac-why__item" data-reveal style="${"--i:" + i}">
              <span class="ac-why__icon">${icon(ic, { size: 24 })}</span>
              <h3>${t(`academy.why.${k}T`)}</h3>
              <p>${t(`academy.why.${k}X`)}</p>
            </div>`)}
        </div>
      </section>

      <div class="ac-tabs" role="tablist" style="${"--idx:" + (tab === "coaches" ? 1 : 0)}">
        <button class="${cx({ "is-active": tab === "programs" })}" data-action="tab" data-value="programs">${t("academy.programs")}</button>
        <button class="${cx({ "is-active": tab === "coaches" })}" data-action="tab" data-value="coaches">${t("academy.coaches")}</button>
        <span class="ac-tabs__bar" aria-hidden="true"></span>
      </div>
      <div id="tab-body" class="ac-body">${tab === "coaches" ? Coaches(coaches) : Programs(programs, "private")}</div>

      <section class="ac-cta" data-reveal>
        <img src="${img("rally", 1600)}" alt="" loading="lazy" />
        <div>
          <h2>${t("academy.ctaTitle")}</h2>
          <p>${t("academy.ctaText")}</p>
          <button class="btn btn--primary btn--lg ac-shine" data-action="trial">${t("academy.freeTrial")}</button>
        </div>
      </section>`;
  },

  mount(root) {
    const d = disposer();
    const { programs, coaches } = this._data;
    const body = root.querySelector("#tab-body");
    d.add(countUp(root, fmt.number));
    d.add(tilt(root));

    // Reveal blocks as they scroll in.
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: 0.2 });
    root.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
    d.add(() => io.disconnect());

    d.add(on(root, "click", "[data-action=tab]", (_, el) => {
      const coachesTab = el.dataset.value === "coaches";
      root.querySelectorAll(".ac-tabs button").forEach((b) => b.classList.toggle("is-active", b === el));
      root.querySelector(".ac-tabs").style.setProperty("--idx", coachesTab ? 1 : 0);
      patch(body, coachesTab ? Coaches(coaches) : Programs(programs, "private"));
    }));
    d.add(on(root, "click", "[data-action=category]", (_, el) => {
      const seg = el.closest(".ac-seg");
      seg.style.setProperty("--idx", CATEGORIES.indexOf(el.dataset.value));
      seg.querySelectorAll("button").forEach((b) => { b.classList.toggle("is-active", b === el); b.setAttribute("aria-selected", String(b === el)); });
      patch(root.querySelector("#plans"), Plans(programs, el.dataset.value));
    }));
    d.add(on(root, "click", "[data-action=trial]", (_, el) => openTrial({ coach: coaches.find((c) => c.id === el.dataset.coach) })));
    d.add(on(root, "click", "[data-action=enroll]", (_, el) => openTrial({ program: programs.find((p) => p.id === el.dataset.id) })));
    return d.run;
  },
};

function openTrial({ coach, program } = {}) {
  const user = selectors.user();
  const title = program ? t("academy.enrollTitle", { n: program.sessions, cat: t(`academy.cat.${program.category}`) }) : coach ? t("academy.bookWith", { name: loc(coach) }) : t("academy.freeTrial");
  openModal({
    title,
    body: html`
      <form id="trial" class="stack">
        ${program ? html`<div class="row row--between card" style="background:var(--color-surface-2)"><span class="muted">${t("booking.total")}</span><strong class="accent">${fmt.money(program.price)}</strong></div>` : ""}
        <div class="form-grid form-grid--2">
          <label class="field"><span class="field__label">${t("auth.name")}</span><input class="input" name="name" required value="${user ? loc(user) : ""}" /></label>
          <label class="field"><span class="field__label">${t("auth.phone")}</span><input class="input ltr" name="phone" type="tel" required pattern="01[0-9]{9}" placeholder="01xxxxxxxxx" value="${user?.phone || ""}" /></label>
        </div>
        <label class="field"><span class="field__label">${t("academy.preferredTime")}</span>
          <select class="select" name="time">${["morning", "afternoon", "evening"].map((v) => html`<option value="${v}">${t(`academy.time.${v}`)}</option>`)}</select>
        </label>
        <label class="field"><span class="field__label">${t("academy.experience")}</span>
          <select class="select" name="experience">${["never", "beginner", "intermediate", "advanced"].map((v) => html`<option value="${v}">${t(`academy.exp.${v}`)}</option>`)}</select>
        </label>
        <p class="text-xs subtle">${t("academy.trialHint")}</p>
        <button class="btn btn--primary btn--block" type="submit">${t("academy.send")}</button>
      </form>`,
    onMount(panel, close) {
      const form = panel.querySelector("#trial");
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
          await academyApi.bookTrial({ ...Object.fromEntries(new FormData(form)), coachId: coach?.id, programId: program?.id });
          close();
          toast(t("academy.sent"));
        } catch (err) { toastError(err); }
      });
    },
  });
}
