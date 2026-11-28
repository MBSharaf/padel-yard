import { html } from "../core/html.js";
import { t, loc, fmt } from "../core/i18n.js";
import { selectors } from "../core/store.js";
import { navigate } from "../core/router.js";
import { on, disposer, patch } from "../core/dom.js";
import { locationsApi, bookingsApi, matchesApi } from "../services/api.js";
import { icon } from "../components/icons.js";
import { PageHeader } from "../components/ui.js";
import { toast, toastError } from "../components/feedback.js";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function SlotOptions(data) {
  const opts = data.courts.flatMap((c) => c.slots.filter((s) => s.available).map((s) => ({ c, s })));
  if (!opts.length) return html`<option value="">${t("booking.dayFull")}</option>`;
  return opts.map(({ c, s }) => html`<option value="${c.court.id + "|" + s.start}">${fmt.time(s.start)} · ${loc(c.court)} · ${fmt.money(Math.round(s.price / 4))} / ${t("matches.perPlayerShort")}</option>`);
}

export default {
  title: () => t("matches.host"),

  async render() {
    const locations = await locationsApi.list();
    const user = selectors.user();
    return html`
      <a href="#/matches" class="back-link">${icon("chevronLeft", { className: "flip-rtl" })} ${t("nav.matches")}</a>
      ${PageHeader({ title: t("matches.hostTitle"), subtitle: t("matches.hostSubtitle") })}
      <form id="create" class="card stack" style="max-width:640px">
        <div class="form-grid form-grid--2">
          <label class="field"><span class="field__label">${t("common.location")}</span>
            <select class="select" name="locationId">${locations.map((l) => html`<option value="${l.id}">${loc(l)}</option>`)}</select>
          </label>
          <label class="field"><span class="field__label">${t("common.date")}</span>
            <input class="input" type="date" name="date" value="${today()}" min="${today()}" required />
          </label>
          <label class="field"><span class="field__label">${t("booking.duration")}</span>
            <select class="select" name="duration">${[60, 90, 120].map((d) => html`<option value="${d}" ${d === 90 ? html`selected` : ""}>${t("booking.minutes", { n: d })}</option>`)}</select>
          </label>
          <label class="field"><span class="field__label">${t("matches.slot")}</span>
            <select class="select" name="slot" id="slot" required><option>…</option></select>
          </label>
          <label class="field"><span class="field__label">${t("matches.levelLabel")}</span>
            <select class="select" name="level">${["D", "C", "B", "A"].map((l) => html`<option value="${l}" ${l === (user.level || "D") ? html`selected` : ""}>${t("levels.label", { level: l })}</option>`)}</select>
          </label>
          <label class="field"><span class="field__label">${t("matches.typeLabel")}</span>
            <select class="select" name="type"><option value="friendly">${t("matches.type.friendly")}</option><option value="competitive">${t("matches.type.competitive")}</option></select>
          </label>
        </div>
        <label class="field"><span class="field__label">${t("matches.notes")}</span>
          <textarea class="textarea" name="notes" maxlength="200" placeholder="${t("matches.notesPlaceholder")}"></textarea>
        </label>
        <p class="text-xs subtle">${icon("info", { size: 14, className: "inline-icon" })} ${t("matches.hostHint")}</p>
        <button class="btn btn--primary" type="submit">${t("matches.publish")}</button>
      </form>`;
  },

  mount(root) {
    const d = disposer();
    const form = root.querySelector("#create");
    let req = 0;

    async function loadSlots() {
      const id = ++req;
      const v = Object.fromEntries(new FormData(form));
      patch(form.querySelector("#slot"), html`<option>…</option>`);
      try {
        const data = await bookingsApi.availability({ locationId: v.locationId, date: v.date, duration: v.duration });
        if (id === req) patch(form.querySelector("#slot"), SlotOptions(data));
      } catch (e) { toastError(e); }
    }

    d.add(on(form, "change", "[name=locationId],[name=date],[name=duration]", loadSlots));
    const submit = async (e) => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(form));
      if (!v.slot) return toast(t("booking.dayFull"), { type: "error" });
      const [courtId, start] = v.slot.split("|");
      const btn = form.querySelector("[type=submit]");
      btn.disabled = true;
      try {
        const m = await matchesApi.create({ courtId, start, date: v.date, duration: Number(v.duration), level: v.level, type: v.type, notes: v.notes });
        toast(t("matches.published"));
        navigate(`/matches/${m.id}`);
      } catch (err) { btn.disabled = false; toastError(err); loadSlots(); }
    };
    form.addEventListener("submit", submit);
    d.add(() => form.removeEventListener("submit", submit));
    loadSlots();
    return d.run;
  },
};
