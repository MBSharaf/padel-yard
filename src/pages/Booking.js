import { html, cx } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { selectors } from "../core/store.js";
import { navigate } from "../core/router.js";
import { on, disposer, patch } from "../core/dom.js";
import { locationsApi, bookingsApi } from "../services/api.js";
import { icon } from "../components/icons.js";
import { PageHero, Skeleton, EmptyState, LevelBadge } from "../components/ui.js";
import { img, locationImg } from "../content/media.js";
import { openModal, toast, toastError } from "../components/feedback.js";

const DURATIONS = [60, 90, 120];
const DAYS_AHEAD = 14;
const toISODate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function dates() {
  return Array.from({ length: DAYS_AHEAD }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return toISODate(d);
  });
}

function icsLink(b) {
  const dt = (date, hhmm) => date.replace(/-/g, "") + "T" + hhmm.replace(":", "") + "00";
  const body = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Padel Yard//EN", "BEGIN:VEVENT",
    `UID:${b.id}@padelyard`, `DTSTART:${dt(b.date, b.start)}`, `DTEND:${dt(b.date, b.end)}`,
    `SUMMARY:Padel Yard — ${b.court.name}`, `LOCATION:${b.location.name}`, `DESCRIPTION:Booking ${b.code}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  return "data:text/calendar;charset=utf-8," + encodeURIComponent(body);
}

function SlotsGrid(data, selected) {
  if (!data.courts.length) return EmptyState({ iconName: "calendar", title: t("booking.noCourts") });
  const anyFree = data.courts.some((c) => c.slots.some((s) => s.available));
  return html`
    ${!anyFree ? html`<div class="notice">${icon("info")} ${t("booking.dayFull")}</div>` : ""}
    <div class="legend text-xs muted">
      <span><i class="legend__dot legend__dot--free"></i>${t("booking.free")}</span>
      <span><i class="legend__dot legend__dot--peak"></i>${t("booking.peak")}</span>
      <span><i class="legend__dot legend__dot--taken"></i>${t("booking.taken")}</span>
    </div>
    ${data.courts.map((c) => html`
      <div class="court-slots">
        <div class="court-slots__head">
          <strong>${loc(c.court)}</strong>
          ${c.court.panoramic ? html`<span class="badge">${t("booking.panoramic")}</span>` : ""}
          <span class="text-xs subtle">${t("booking.freeCount", { n: c.slots.filter((s) => s.available).length })}</span>
        </div>
        <div class="slots">
          ${c.slots.map((s) => {
            const isSel = selected && selected.courtId === c.court.id && selected.start === s.start;
            return html`<button class="${cx("slot", { "is-peak": s.peak, "is-selected": isSel })}" ${s.available ? "" : html`disabled`}
                data-action="pick-slot" data-court="${c.court.id}" data-start="${s.start}"
                aria-pressed="${String(Boolean(isSel))}" aria-label="${`${loc(c.court)} ${s.start} ${fmt.money(s.price)}`}">
                <span class="slot__time ltr">${fmt.time(s.start)}</span>
                <span class="slot__price">${s.available ? fmt.money(s.price) : t("booking.taken")}</span>
              </button>`;
          })}
        </div>
      </div>`)}`;
}

function SummaryBar(state, data) {
  if (!state.selected || !data) return "";
  const court = data.courts.find((c) => c.court.id === state.selected.courtId);
  const slot = court?.slots.find((s) => s.start === state.selected.start);
  if (!slot) return "";
  return html`
    <div class="summary-bar">
      <div>
        <p style="font-weight:600">${loc(data.location)} · ${loc(court.court)}</p>
        <p class="text-sm muted">${fmt.date(data.date)} · <span class="ltr">${fmt.time(slot.start)} – ${fmt.time(slot.end)}</span></p>
      </div>
      <div class="row">
        <strong class="summary-bar__price">${fmt.money(slot.price)}</strong>
        <button class="btn btn--primary" data-action="checkout">${t("booking.continue")} ${icon("arrowRight", { className: "flip-rtl" })}</button>
      </div>
    </div>`;
}

export default {
  title: () => t("nav.book"),

  async render({ query }) {
    const locations = await locationsApi.list();
    const locationId = locations.some((l) => l.id === query.location) ? query.location : locations[0].id;
    const days = dates();
    return html`
      ${PageHero({ image: img("courtBlue", 2000), title: t("booking.title"), subtitle: t("booking.subtitle") })}
      <div class="booking" data-location="${locationId}">
        <section class="booking__step">
          <h2 class="step-title"><span>1</span> ${t("booking.pickLocation")}</h2>
          <div class="chips" id="loc-chips">
            ${locations.map((l) => html`
              <button class="${cx("chip chip--loc", { "is-active": l.id === locationId })}" data-action="pick-location" data-id="${l.id}">
                <img src="${locationImg(l.id, 200)}" alt="" /><span><strong>${loc(l)}</strong><span class="text-xs">${loc(l, "area")} · ${t("home.courtsCount", { n: l.courts })}</span></span>
              </button>`)}
          </div>
        </section>
        <section class="booking__step">
          <h2 class="step-title"><span>2</span> ${t("booking.pickDate")}</h2>
          <div class="chips" id="date-chips">
            ${days.map((d, i) => html`
              <button class="${cx("chip chip--date", { "is-active": i === 0 })}" data-action="pick-date" data-date="${d}">
                <span class="text-xs">${i === 0 ? t("common.today") : i === 1 ? t("common.tomorrow") : fmt.date(d, { weekday: "short" })}</span>
                <strong>${Number(d.slice(8))}</strong>
                <span class="text-xs">${fmt.date(d, { month: "short" })}</span>
              </button>`)}
          </div>
        </section>
        <section class="booking__step">
          <div class="row row--between">
            <h2 class="step-title"><span>3</span> ${t("booking.pickTime")}</h2>
            <div class="segmented" role="radiogroup" aria-label="${t("booking.duration")}">
              ${DURATIONS.map((d) => html`<button class="${cx({ "is-active": d === 90 })}" data-action="pick-duration" data-value="${d}">${t("booking.minutes", { n: d })}</button>`)}
            </div>
          </div>
          <div id="slots" class="mt-4">${Skeleton(80, 2)}</div>
        </section>
      </div>
      <div id="summary"></div>`;
  },

  mount(root, { query }) {
    const d = disposer();
    const state = {
      locationId: root.querySelector(".booking").dataset.location,
      date: dates()[0],
      duration: 90,
      selected: null,
      data: null,
      reqId: 0,
    };

    async function load() {
      const id = ++state.reqId;
      patch(root.querySelector("#slots"), Skeleton(80, 2));
      try {
        const data = await bookingsApi.availability(state);
        if (id !== state.reqId) return;
        state.data = data;
        paint();
      } catch (e) { toastError(e); }
    }

    function paint() {
      patch(root.querySelector("#slots"), SlotsGrid(state.data, state.selected));
      patch(root.querySelector("#summary"), SummaryBar(state, state.data));
    }

    const setActive = (group, el) => {
      root.querySelectorAll(`${group} .is-active`).forEach((x) => x.classList.remove("is-active"));
      el.classList.add("is-active");
    };

    d.add(on(root, "click", "[data-action=pick-location]", (_, el) => {
      state.locationId = el.dataset.id; state.selected = null;
      setActive("#loc-chips", el); load();
    }));
    d.add(on(root, "click", "[data-action=pick-date]", (_, el) => {
      state.date = el.dataset.date; state.selected = null;
      setActive("#date-chips", el); load();
    }));
    d.add(on(root, "click", "[data-action=pick-duration]", (_, el) => {
      state.duration = Number(el.dataset.value); state.selected = null;
      setActive(".segmented", el); load();
    }));
    d.add(on(root, "click", "[data-action=pick-slot]", (_, el) => {
      const same = state.selected?.courtId === el.dataset.court && state.selected?.start === el.dataset.start;
      state.selected = same ? null : { courtId: el.dataset.court, start: el.dataset.start };
      paint();
    }));
    d.add(on(root, "click", "[data-action=checkout]", () => {
      if (!selectors.isAuthed()) {
        toast(t("booking.signInFirst"));
        return navigate(`/sign-in?next=${encodeURIComponent(`/book?location=${state.locationId}`)}`);
      }
      openCheckout(state, load);
    }));

    load();
    return d.run;
  },
};

function openCheckout(state, reload) {
  const court = state.data.courts.find((c) => c.court.id === state.selected.courtId);
  const slot = court.slots.find((s) => s.start === state.selected.start);
  const user = selectors.user();
  openModal({
    title: t("booking.checkoutTitle"),
    body: html`
      <form id="checkout" class="stack">
        <div class="card" style="background:var(--color-surface-2)">
          <div class="row row--between"><span class="muted">${t("common.location")}</span><strong>${loc(state.data.location)} · ${loc(court.court)}</strong></div>
          <div class="row row--between mt-2"><span class="muted">${t("common.date")}</span><strong>${fmt.dateLong(state.data.date)}</strong></div>
          <div class="row row--between mt-2"><span class="muted">${t("common.time")}</span><strong class="ltr">${fmt.time(slot.start)} – ${fmt.time(slot.end)}</strong></div>
          <div class="row row--between mt-2"><span class="muted">${t("booking.perPlayer")}</span><span>${fmt.money(Math.round(slot.price / 4))}</span></div>
          <hr class="divider" />
          <div class="row row--between"><span>${t("booking.total")}</span><strong class="accent" style="font-size:var(--fs-xl)">${fmt.money(slot.price)}</strong></div>
        </div>

        <fieldset class="fieldset">
          <legend class="field__label">${t("booking.payment")}</legend>
          ${[
            { v: "card", ic: "card" },
            { v: "wallet", ic: "wallet" },
            { v: "venue", ic: "cash" },
          ].map((p, i) => html`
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
        <button class="btn btn--primary btn--block" type="submit">${t("booking.confirmPay", { amount: fmt.money(slot.price) })}</button>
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
            courtId: court.court.id, date: state.date, start: slot.start, duration: state.duration,
            paymentMethod: fd.get("paymentMethod"),
            openMatch: fd.get("openMatch") ? { level: user.level || "D", type: "friendly" } : null,
          });
          close();
          state.selected = null;
          reload();
          showSuccess(booking, Boolean(fd.get("openMatch")));
        } catch (err) {
          btn.disabled = false;
          toastError(err);
          if (err.status === 409) { close(); state.selected = null; reload(); }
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
            <p class="text-sm muted">${fmt.dateLong(b.date)} · <span class="ltr">${fmt.time(b.start)} – ${fmt.time(b.end)}</span></p>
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
