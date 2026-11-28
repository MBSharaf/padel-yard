import { html } from "../core/html.js";
import { t } from "../core/i18n.js";
import { on, disposer, patch } from "../core/dom.js";
import { tournamentsApi } from "../services/api.js";
import { PageHero, Chips, levelOptions, Skeleton, EmptyState } from "../components/ui.js";
import { img } from "../content/media.js";
import { TournamentCard } from "../components/cards.js";
import { toastError } from "../components/feedback.js";

const statusOptions = () => [
  { value: "all", label: t("common.all") },
  { value: "registration_open", label: t("status.registration_open") },
  { value: "upcoming", label: t("status.upcoming") },
  { value: "ongoing", label: t("status.ongoing") },
  { value: "completed", label: t("status.completed") },
];

export default {
  title: () => t("nav.tournaments"),

  render() {
    return html`
      ${PageHero({ image: img("handshake", 2000), title: t("tournaments.title"), subtitle: t("tournaments.subtitle") })}
      <div class="filters">
        ${Chips({ name: "level", options: levelOptions(), value: "all" })}
        ${Chips({ name: "status", options: statusOptions(), value: "all" })}
      </div>
      <div id="list">${Skeleton(320)}</div>`;
  },

  mount(root) {
    const d = disposer();
    const filters = { level: "all", status: "all" };
    let req = 0;
    async function load() {
      const id = ++req;
      patch(root.querySelector("#list"), Skeleton(320));
      try {
        const items = await tournamentsApi.list(filters);
        if (id !== req) return;
        patch(root.querySelector("#list"), items.length
          ? html`<div class="grid grid--3">${items.map(TournamentCard)}</div>`
          : EmptyState({ iconName: "trophy", title: t("tournaments.empty") }));
      } catch (e) { toastError(e); }
    }
    d.add(on(root, "click", "[data-action=filter]", (_, el) => {
      filters[el.dataset.key] = el.dataset.value;
      el.parentElement.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-active", c === el));
      load();
    }));
    load();
    return d.run;
  },
};
