import { html, cx } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { selectors } from "../core/store.js";
import { on, disposer, patch } from "../core/dom.js";
import { academyApi } from "../services/api.js";
import { config } from "../services/config.js";
import { icon } from "../components/icons.js";
import { PageHeader, initials } from "../components/ui.js";
import { openModal, toast, toastError } from "../components/feedback.js";

const CATEGORIES = ["private", "duo", "group", "fitness"];

function Programs(programs, category) {
  return html`
    <div class="segmented" style="flex-wrap:wrap">
      ${CATEGORIES.map((c) => html`<button class="${cx({ "is-active": c === category })}" data-action="category" data-value="${c}">${t(`academy.cat.${c}`)}</button>`)}
    </div>
    <p class="muted text-sm mt-4">${t(`academy.catText.${category}`)}</p>
    <div class="grid grid--3 mt-4">
      ${programs.filter((p) => p.category === category).map((p) => html`
        <article class="${cx("card price-card", { "card--accent": p.popular })}">
          ${p.popular ? html`<span class="badge badge--accent">${t("academy.popular")}</span>` : html`<span class="badge">${t("academy.weeks", { n: p.weeks })}</span>`}
          <p class="price-card__sessions mt-4">${t("academy.sessions", { n: p.sessions })}</p>
          <p class="price-card__price">${fmt.money(p.price)} <span class="text-sm muted">/ ${t("academy.perPerson")}</span></p>
          <p class="text-xs subtle">${t("academy.perSession", { price: fmt.money(Math.round(p.price / p.sessions)) })}</p>
          <button class="btn ${p.popular ? "btn--primary" : "btn--secondary"} btn--block mt-4" data-action="enroll" data-id="${p.id}">${t("academy.enroll")}</button>
        </article>`)}
    </div>`;
}

function Coaches(coaches) {
  return html`
    <div class="grid grid--3">
      ${coaches.map((c) => html`
        <article class="card coach">
          <div class="row">
            <span class="avatar avatar--lg">${initials(c.name.replace(/^Coach\s+/, ""))}</span>
            <div>
              <h3 class="card__title">${loc(c)}</h3>
              <p class="text-sm accent">${t(`academy.title.${c.title}`)}</p>
              <p class="text-xs muted">★ ${c.rating} (${c.reviews}) · ${t("academy.years", { n: c.years })}</p>
            </div>
          </div>
          <div class="row mt-4" style="gap:var(--sp-2)">${c.specialties.map((s) => html`<span class="badge">${t(`academy.spec.${s}`)}</span>`)}</div>
          <p class="text-xs muted mt-4">${icon("pin", { size: 14, className: "inline-icon" })} ${c.locations.map((l) => loc(l)).join("، ")}</p>
          <button class="btn btn--secondary btn--block mt-4" data-action="trial" data-coach="${c.id}">${t("academy.bookWithCoach")}</button>
        </article>`)}
    </div>`;
}

export default {
  title: () => t("nav.academy"),

  async render({ query }) {
    const [stats, programs, coaches] = await Promise.all([academyApi.stats(), academyApi.programs(), academyApi.coaches()]);
    this._data = { programs, coaches };
    const tab = query.tab || "programs";
    return html`
      <section class="hero hero--academy">
        <div class="hero__content">
          <p class="eyebrow">${t("nav.academy")}</p>
          <h1 class="hero__title" tabindex="-1">${t("academy.heroTitle")}</h1>
          <p class="hero__text">${t("academy.heroText")}</p>
          <div class="row mt-6">
            <button class="btn btn--primary" data-action="trial">${t("academy.freeTrial")}</button>
            <a class="btn btn--secondary" href="${"https://wa.me/" + config.WHATSAPP_NUMBER}" target="_blank" rel="noopener">${icon("whatsapp")} ${t("academy.whatsapp")}</a>
          </div>
        </div>
        <div class="hero__stats">
          <div><strong>${fmt.number(stats.playersTrained)}+</strong><span>${t("academy.statPlayers")}</span></div>
          <div><strong>${stats.coaches}</strong><span>${t("academy.statCoaches")}</span></div>
          <div><strong>${stats.courts}</strong><span>${t("academy.statCourts")}</span></div>
          <div><strong>${stats.years}</strong><span>${t("academy.statYears")}</span></div>
        </div>
      </section>

      <div class="tabs mt-8" role="tablist">
        <button class="${cx({ "is-active": tab === "programs" })}" data-action="tab" data-value="programs">${t("academy.programs")}</button>
        <button class="${cx({ "is-active": tab === "coaches" })}" data-action="tab" data-value="coaches">${t("academy.coaches")}</button>
      </div>
      <div id="tab-body">${tab === "coaches" ? Coaches(coaches) : Programs(programs, "private")}</div>`;
  },

  mount(root) {
    const d = disposer();
    const { programs, coaches } = this._data;
    d.add(on(root, "click", "[data-action=tab]", (_, el) => {
      root.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("is-active", b === el));
      patch(root.querySelector("#tab-body"), el.dataset.value === "coaches" ? Coaches(coaches) : Programs(programs, "private"));
    }));
    d.add(on(root, "click", "[data-action=category]", (_, el) => patch(root.querySelector("#tab-body"), Programs(programs, el.dataset.value))));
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
