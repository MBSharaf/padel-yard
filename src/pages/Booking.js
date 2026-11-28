/**
 * Court booking — mobile-first, "time first" flow:
 *   1. venue  2. day  3. duration  4. start time (only free times, grouped by part of day)
 *   5. court (only courts free at that time, cheapest pre-selected)
 * A sticky summary (bottom bar on mobile, side card on desktop) always shows what will be booked.
 */
import { html, cx } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { selectors } from "../core/store.js";
import { navigate } from "../core/router.js";
import { on, disposer, patch } from "../core/dom.js";
import { locationsApi, bookingsApi } from "../services/api.js";
import { locationImg } from "../content/media.js";
import { icon } from "../components/icons.js";
import { LevelBadge } from "../components/ui.js";
import { openModal, toast, toastError } from "../components/feedback.js";

const DURATIONS = [60, 90, 120];
const DAYS_AHEAD = 14;
const PERIODS = [
  { key: "morning", from: 0, to: 12 * 60 },
  { key: "afternoon", from: 12 * 60, to: 17 * 60 },
  { key: "evening", from: 17 * 60, to: 24 * 60 + 1 },
];
const toISODate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const toMin = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
const dates = () => Array.from({ length: DAYS_AHEAD }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return toISODate(d); });

/** Turn per-court slots into "free start times" with the courts available at each. */
function aggregate(data) {
  const map = new Map();
  for (const c of data.courts) {
    for (const s of c.slots) {
      if (!s.available) continue;
      if (!map.has(s.start)) map.set(s.start, { start: s.start, end: s.end, peak: s.peak, courts: [] });
      map.get(s.start).courts.push({ ...c.court, price: s.price });
    }
  }
  return [...map.values()].sort((a, b) => toMin(a.start) - toMin(b.start)).map((x) => ({ ...x, minPrice: Math.min(...x.courts.map((c) => c.price)) }));
}

/* ---------------- Pieces ---------------- */
const VenuePicker = (locations, selectedId) => html`
  <div class="bk-venues" role="radiogroup" aria-label="${t("booking.pickLocation")}">
    ${locations.map((l) => html`
      <button class="${cx("bk-venue", { "is-selected": l.id === selectedId })}" role="radio" aria-checked="${String(l.id === selectedId)}" data-action="venue" data-id="${l.id}">
        <span class="bk-venue__img"><img src="${locationImg(l.id, 500)}" alt="" loading="lazy" draggable="false" /><span class="bk-check">${icon("check", { size: 14 })}</span></span>
        <span class="bk-venue__name">${loc(l)}</span>
        <span class="bk-venue__meta">${loc(l, "area")} · ${t(l.courts === 1 ? "home.courtsCountOne" : "home.courtsCount", { n: l.courts })}</span>
        <span class="bk-venue__price">${t("home.from")} ${fmt.money(l.offPeakPrice)}${t("home.perHour")}</span>
      </button>`)}
  </div>`;

const DayPicker = (days, selected) => html`
  <div class="bk-days" role="radiogroup" aria-label="${t("booking.pickDate")}">
    ${days.map((d, i) => html`
      <button class="${cx("bk-day", { "is-selected": d === selected })}" role="radio" aria-checked="${String(d === selected)}" data-action="day" data-date="${d}">
        <span class="bk-day__wd">${i === 0 ? t("common.today") : i === 1 ? t("common.tomorrow") : fmt.date(d, { weekday: "short" })}</span>
        <span class="bk-day__num">${Number(d.slice(8))}</span>
        <span class="bk-day__mon">${fmt.date(d, { month: "short" })}</span>
      </button>`)}
  </div>`;

const DurationPicker = (value) => html`
  <div class="bk-seg" role="radiogroup" aria-label="${t("booking.duration")}">
    ${DURATIONS.map((d) => html`<button class="${cx({ "is-selected": d === value })}" role="radio" aria-checked="${String(d === value)}" data-action="duration" data-value="${d}">
      <strong>${t(`booking.durLabel.${d}`)}</strong><span>${t("booking.minutes", { n: d })}</span></button>`)}
  </div>`;

function TimePicker(times, state) {
  if (!times) return html`<div class="bk-times">${Array.from({ length: 8 }, () => html`<span class="bk-time skeleton"></span>`)}</div>`;
  if (!times.length) {
    return html`<div class="bk-empty">${icon("calendar")}<p><strong>${t("booking.dayFullTitle")}</strong></p><p class="muted text-sm">${t("booking.dayFull")}</p>
      <button class="btn btn--secondary btn--sm mt-4" data-action="next-day">${t("booking.tryNextDay")}</button></div>`;
  }
  const groups = PERIODS.map((p) => ({ ...p, items: times.filter((x) => toMin(x.start) >= p.from && toMin(x.start) < p.to) }));
  const period = groups.find((g) => g.key === state.period && g.items.length) || groups.find((g) => g.items.length);
  state.period = period.key;
  return html`
    <div class="bk-periods" role="tablist">
      ${groups.map((g) => html`<button class="${cx({ "is-selected": g.key === period.key })}" role="tab" aria-selected="${String(g.key === period.key)}" data-action="period" data-value="${g.key}" ${g.items.length ? "" : html`disabled`}>
        ${t(`booking.period.${g.key}`)} <span>${g.items.length}</span></button>`)}
    </div>
    <div class="bk-times" role="radiogroup" aria-label="${t("booking.pickTime")}">
      ${period.items.map((x) => html`
        <button class="${cx("bk-time", { "is-selected": x.start === state.start, "is-peak": x.peak })}" role="radio" aria-checked="${String(x.start === state.start)}" data-action="time" data-start="${x.start}">
          <span class="bk-time__h">${fmt.time(x.start)}</span>
          <span class="bk-time__p">${fmt.money(x.minPrice)}</span>
        </button>`)}
    </div>
    <p class="bk-legend"><span class="bk-dot"></span>${t("booking.peakLegend")}</p>`;
}

function CourtPicker(slot, state) {
  if (!slot) return "";
  return html`
    <section class="bk-section" id="bk-courts">
      <h2 class="bk-label"><span>5</span>${t("booking.pickCourt")}</h2>
      <p class="bk-hint">${t(slot.courts.length === 1 ? "booking.courtsFreeOne" : "booking.courtsFree", { n: slot.courts.length, time: fmt.time(slot.start) })}</p>
      <div class="bk-courts" role="radiogroup" aria-label="${t("booking.pickCourt")}">
        ${slot.courts.map((c) => html`
          <button class="${cx("bk-court", { "is-selected": c.id === state.courtId })}" role="radio" aria-checked="${String(c.id === state.courtId)}" data-action="court" data-id="${c.id}">
            <span class="bk-court__radio"></span>
            <span class="bk-court__name">${loc(c)} ${c.panoramic ? html`<span class="badge">${t("booking.panoramic")}</span>` : ""}</span>
            <strong class="bk-court__price">${fmt.money(c.price)}</strong>
          </button>`)}
      </div>
    </section>`;
}

function Summary(state) {
  const slot = state.times?.find((x) => x.start === state.start);
  const court = slot?.courts.find((c) => c.id === state.courtId);
  const venue = state.locations.find((l) => l.id === state.locationId);
  const ready = Boolean(slot && court);
  return html`
    <div class="bk-summary__card">
      <div class="bk-summary__venue">
        <img src="${locationImg(venue.id, 300)}" alt="" />
        <div><strong>${loc(venue)}</strong><span>${loc(venue, "area")}</span></div>
      </div>
      <dl class="bk-summary__rows">
        <div><dt>${t("common.date")}</dt><dd>${fmt.date(state.date, { weekday: "long", day: "numeric", month: "long" })}</dd></div>
        <div><dt>${t("common.time")}</dt><dd>${slot ? html`<span class="trange">${fmt.time(slot.start)} – ${fmt.time(slot.end)}</span>` : html`<span class="subtle">${t("booking.chooseTime")}</span>`}</dd></div>
        <div><dt>${t("admin.court")}</dt><dd>${court ? loc(court) : html`<span class="subtle">—</span>`}</dd></div>
        <div><dt>${t("booking.duration")}</dt><dd>${t("booking.minutes", { n: state.duration })}</dd></div>
      </dl>
      <div class="bk-summary__total"><span>${t("booking.total")}</span><strong>${ready ? fmt.money(court.price) : "—"}</strong></div>
      ${ready ? html`<p class="text-xs subtle">${t("booking.perPlayerNote", { amount: fmt.money(Math.round(court.price / 4)) })}</p>` : ""}
      <button class="btn btn--primary btn--block btn--lg" data-action="checkout" ${ready ? "" : html`disabled`}>${t("booking.continue")}</button>
    </div>
    <div class="${cx("bk-bar", { "is-ready": ready })}">
      <div class="bk-bar__info">
        ${ready ? html`<strong>${fmt.money(court.price)}</strong><span><span class="trange">${fmt.time(slot.start)}</span> · ${loc(court)} · ${fmt.date(state.date, { day: "numeric", month: "short" })}</span>`
          : html`<strong>${t("booking.chooseTime")}</strong><span>${loc(venue)} · ${fmt.date(state.date, { day: "numeric", month: "short" })}</span>`}
      </div>
      <button class="btn btn--primary" data-action="checkout" ${ready ? "" : html`disabled`}>${t("booking.continue")}</button>
    </div>`;
}

/* ---------------- Page ---------------- */
export default {
  title: () => t("nav.book"),

  async render({ query }) {
    const locations = await locationsApi.list();
    this._locations = locations;
    const locationId = locations.some((l) => l.id === query.location) ? query.location : locations[0].id;
    this._initial = locationId;
    const days = dates();
    return html`
      <div class="bk">
        <header class="bk-head">
          <h1 tabindex="-1">${t("booking.title")}</h1>
          <p>${t("booking.subtitle")}</p>
        </header>
        <div class="bk-layout">
          <div class="bk-steps">
            <section class="bk-section">
              <h2 class="bk-label"><span>1</span>${t("booking.pickLocation")}</h2>
              <div id="bk-venues">${VenuePicker(locations, locationId)}</div>
            </section>
            <section class="bk-section">
              <h2 class="bk-label"><span>2</span>${t("booking.pickDate")}</h2>
              <div id="bk-days">${DayPicker(days, days[0])}</div>
            </section>
            <section class="bk-section">
              <h2 class="bk-label"><span>3</span>${t("booking.duration")}</h2>
              <div id="bk-duration">${DurationPicker(90)}</div>
            </section>
            <section class="bk-section">
              <h2 class="bk-label"><span>4</span>${t("booking.pickTime")}</h2>
              <div id="bk-times">${TimePicker(null, {})}</div>
            </section>
            <div id="bk-courts-wrap"></div>
          </div>
          <aside class="bk-summary" id="bk-summary" aria-live="polite"></aside>
        </div>
      </div>`;
  },

  mount(root) {
    const d = disposer();
    const days = dates();
    const state = {
      locations: this._locations, locationId: this._initial, date: days[0], duration: 90,
      period: null, times: null, start: null, courtId: null, req: 0,
    };
    const $ = (s) => root.querySelector(s);

    const paintSummary = () => patch($("#bk-summary"), Summary(state));
    function paintTimes() {
      patch($("#bk-times"), TimePicker(state.times, state));
      const slot = state.times?.find((x) => x.start === state.start);
      patch($("#bk-courts-wrap"), CourtPicker(slot, state));
      paintSummary();
    }

    async function load() {
      const id = ++state.req;
      state.times = null; state.start = null; state.courtId = null;
      paintTimes();
      try {
        const data = await bookingsApi.availability({ locationId: state.locationId, date: state.date, duration: state.duration });
        if (id !== state.req) return;
        state.times = aggregate(data);
        paintTimes();
      } catch (e) { toastError(e); }
    }

    const reveal = (el) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.bottom > window.innerHeight - 110) window.scrollBy({ top: r.top - window.innerHeight * 0.35, behavior: "smooth" });
    };
    const keepVisible = (sel) => root.querySelector(sel)?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });

    d.add(on(root, "click", "[data-action]", (e, el) => {
      const a = el.dataset.action;
      if (a === "venue") {
        state.locationId = el.dataset.id;
        patch($("#bk-venues"), VenuePicker(state.locations, state.locationId));
        keepVisible(".bk-venue.is-selected");
        load();
      } else if (a === "day" || a === "next-day") {
        const i = days.indexOf(state.date);
        state.date = a === "day" ? el.dataset.date : days[Math.min(i + 1, days.length - 1)];
        patch($("#bk-days"), DayPicker(days, state.date));
        keepVisible(".bk-day.is-selected");
        load();
      } else if (a === "duration") {
        state.duration = Number(el.dataset.value);
        patch($("#bk-duration"), DurationPicker(state.duration));
        load();
      } else if (a === "period") {
        state.period = el.dataset.value;
        paintTimes();
      } else if (a === "time") {
        state.start = state.start === el.dataset.start ? null : el.dataset.start;
        const slot = state.times.find((x) => x.start === state.start);
        state.courtId = slot ? [...slot.courts].sort((x, y) => x.price - y.price)[0].id : null;
        paintTimes();
        if (slot) reveal($("#bk-courts"));
      } else if (a === "court") {
        state.courtId = el.dataset.id;
        paintTimes();
      } else if (a === "checkout") {
        if (!selectors.isAuthed()) {
          toast(t("booking.signInFirst"));
          return navigate(`/sign-in?next=${encodeURIComponent(`/book?location=${state.locationId}`)}`);
        }
        openCheckout(state, load);
      }
    }));

    keepVisible(".bk-venue.is-selected");
    load();
    document.body.classList.add("has-bk-bar");
    d.add(() => document.body.classList.remove("has-bk-bar"));
    return d.run;
  },
};

/* ---------------- Checkout sheet ---------------- */
function icsLink(b) {
  const dt = (date, hhmm) => date.replace(/-/g, "") + "T" + hhmm.replace(":", "") + "00";
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Padel Yard//EN", "BEGIN:VEVENT", `UID:${b.id}@padelyard`,
    `DTSTART:${dt(b.date, b.start)}`, `DTEND:${dt(b.date, b.end)}`, `SUMMARY:Padel Yard — ${b.court.name}`,
    `LOCATION:${b.location.name}`, `DESCRIPTION:Booking ${b.code}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  return "data:text/calendar;charset=utf-8," + encodeURIComponent(body);
}

function openCheckout(state, reload) {
  const slot = state.times.find((x) => x.start === state.start);
  const court = slot.courts.find((c) => c.id === state.courtId);
  const venue = state.locations.find((l) => l.id === state.locationId);
  const user = selectors.user();
  openModal({
    title: t("booking.checkoutTitle"),
    body: html`
      <form id="checkout" class="stack">
        <div class="co-head">
          <img src="${locationImg(venue.id, 600)}" alt="" />
          <div>
            <strong>${loc(venue)} · ${loc(court)}</strong>
            <span>${fmt.dateLong(state.date)}</span>
            <span><span class="trange">${fmt.time(slot.start)} – ${fmt.time(slot.end)}</span></span>
          </div>
        </div>
        <div class="co-total"><span>${t("booking.total")}</span><strong>${fmt.money(court.price)}</strong></div>
        <p class="text-xs subtle">${t("booking.perPlayerNote", { amount: fmt.money(Math.round(court.price / 4)) })}</p>

        <fieldset class="fieldset">
          <legend class="field__label">${t("booking.payment")}</legend>
          ${[{ v: "card", ic: "card" }, { v: "wallet", ic: "wallet" }, { v: "venue", ic: "cash" }].map((p, i) => html`
            <label class="radio-card">
              <input type="radio" name="paymentMethod" value="${p.v}" ${i === 0 ? html`checked` : ""} />
              ${icon(p.ic)}
              <span><strong>${t(`booking.pay.${p.v}`)}</strong><span class="text-xs muted" style="display:block">${t(`booking.pay.${p.v}Hint`)}</span></span>
            </label>`)}
        </fieldset>

        <label class="toggle-row">
          <input type="checkbox" name="openMatch" />
          <span><strong>${t("booking.openMatch")}</strong><span class="text-xs muted" style="display:block">${t("booking.openMatchHint", { level: user.level || "D" })}</span></span>
          ${LevelBadge(user.level || "D")}
        </label>

        <p class="text-xs subtle">${icon("shield", { size: 14, className: "inline-icon" })} ${t("booking.policy")}</p>
        <button class="btn btn--primary btn--block btn--lg" type="submit">${t("booking.confirmPay", { amount: fmt.money(court.price) })}</button>
      </form>`,
    onMount(panel, close) {
      const form = panel.querySelector("#checkout");
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = form.querySelector("[type=submit]");
        btn.disabled = true;
        const fd = new FormData(form);
        try {
          const booking = await bookingsApi.create({
            courtId: court.id, date: state.date, start: slot.start, duration: state.duration,
            paymentMethod: fd.get("paymentMethod"),
            openMatch: fd.get("openMatch") ? { level: user.level || "D", type: "friendly" } : null,
          });
          close();
          reload();
          showSuccess(booking, Boolean(fd.get("openMatch")));
        } catch (err) {
          btn.disabled = false;
          toastError(err);
          if (err.status === 409) { close(); reload(); }
        }
      });
    },
  });
}

function showSuccess(b, openMatch) {
  const share = `https://wa.me/?text=${encodeURIComponent(`${t("booking.shareText")} ${b.location.name} — ${b.date} ${b.start}`)}`;
  openModal({
    title: t("booking.successTitle"),
    body: html`
      <div class="success">
        <div class="success__icon">${icon("check", { size: 32 })}</div>
        <p class="muted">${t("booking.successText")}</p>
        <div class="ticket mt-4">
          <div class="ticket__qr">${icon("qr", { size: 64 })}</div>
          <div>
            <p class="text-xs subtle">${t("booking.code")}</p>
            <p class="ticket__code">${b.code}</p>
            <p class="text-sm">${loc(b.location)} · ${loc(b.court)}</p>
            <p class="text-sm muted">${fmt.dateLong(b.date)} · <span class="trange">${fmt.time(b.start)} – ${fmt.time(b.end)}</span></p>
          </div>
        </div>
        ${openMatch ? html`<p class="notice mt-4">${icon("users")} ${t("booking.openMatchCreated")}</p>` : ""}
        <div class="grid grid--2 mt-6" style="gap:var(--sp-2)">
          <a class="btn btn--secondary" href="${icsLink(b)}" download="padel-yard-${b.code}.ics">${icon("calendar")} ${t("booking.addCalendar")}</a>
          <a class="btn btn--secondary" href="${share}" target="_blank" rel="noopener">${icon("whatsapp")} ${t("booking.invite")}</a>
        </div>
        <a class="btn btn--primary btn--block mt-4" href="#/profile" data-close>${t("booking.viewBookings")}</a>
      </div>`,
  });
}
