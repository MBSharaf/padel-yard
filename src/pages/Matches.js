import { html } from "../core/html.js";
import { t } from "../core/i18n.js";
import { on, disposer, patch } from "../core/dom.js";
import { matchesApi } from "../services/api.js";
import { icon } from "../components/icons.js";
import { PageHero, Chips, levelOptions, Skeleton, EmptyState } from "../components/ui.js";
import { img } from "../content/media.js";
import { MatchCard } from "../components/cards.js";
import { toastError } from "../components/feedback.js";

const statusOptions = () => [
  { value: "open", label: t("status.open") },
  { value: "confirmed", label: t("status.confirmed") },
  { value: "completed", label: t("status.completed") },
  { value: "all", label: t("common.all") },
];

const List = (items) =>
  items.length
    ? html`<div class="grid grid--3">${items.map(MatchCard)}</div>`
    : EmptyState({ iconName: "racket", title: t("matches.empty"), text: t("matches.emptyText"), action: html`<a class="btn btn--primary" href="#/matches/new">${t("matches.host")}</a>` });

export default {
  title: () => t("nav.matches"),

  render({ query }) {
    const level = query.level || "all";
    const status = query.status || "open";
    return html`
      ${PageHero({
        image: img("squad", 2000), title: t("matches.title"), subtitle: t("matches.subtitle"),
        actions: html`<a class="btn btn--primary" href="#/matches/new">${icon("plus")} ${t("matches.host")}</a>`,
      })}
      <div class="filters">
        ${Chips({ name: "level", options: levelOptions(), value: level })}
        ${Chips({ name: "status", options: statusOptions(), value: status })}
      </div>
      <div id="list">${Skeleton(260)}</div>`;
  },

  mount(root, { query }) {
    const d = disposer();
    const filters = { level: query.level || "all", status: query.status || "open" };
    let req = 0;

    async function load() {
      const id = ++req;
      patch(root.querySelector("#list"), Skeleton(260));
      try {
        const items = await matchesApi.list(filters);
        if (id === req) patch(root.querySelector("#list"), List(items));
      } catch (e) { toastError(e); }
    }

    d.add(on(root, "click", "[data-action=filter]", (_, el) => {
      filters[el.dataset.key] = el.dataset.value;
      el.parentElement.querySelectorAll(".chip").forEach((c) => {
        c.classList.toggle("is-active", c === el);
        c.setAttribute("aria-selected", String(c === el));
      });
      history.replaceState(null, "", `#/matches?level=${filters.level}&status=${filters.status}`);
      load();
    }));

    load();
    return d.run;
  },
};
