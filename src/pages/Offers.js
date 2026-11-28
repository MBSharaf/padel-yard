import { html } from "../core/html.js";
import { t, loc } from "../core/i18n.js";
import { offersApi } from "../services/api.js";
import { img } from "../content/media.js";
import { PageHero } from "../components/ui.js";
import { toast } from "../components/feedback.js";

export default {
  title: () => t("nav.offers"),

  async render() {
    const offers = await offersApi.list();
    return html`
      ${PageHero({ image: img("smash", 2000), title: t("offers.title"), subtitle: t("offers.subtitle") })}
      <div class="offers-grid">
        ${offers.map((o) => html`
          <article class="offer">
            <img class="offer__img" src="${img(o.image, 1600)}" alt="" loading="lazy" />
            <div class="offer__shade"></div>
            <div class="offer__body">
              ${o.discount ? html`<p class="offer__discount"><span class="ltr">-${o.discount}%</span></p>` : ""}
              <h2 class="offer__title">${loc(o, "title")}</h2>
              <p class="offer__text">${loc(o, "text")}</p>
              <div class="row mt-6">
                <a class="btn btn--primary" href="${"#" + o.link}">${t("offers.use")}</a>
                <button class="offer__code" data-copy="${o.code}" title="${t("offers.copy")}">${t("offers.code")} <strong>${o.code}</strong></button>
              </div>
            </div>
          </article>`)}
      </div>
      <p class="text-xs subtle mt-6">${t("offers.terms")}</p>`;
  },

  mount(root) {
    const onClick = async (e) => {
      const b = e.target.closest("[data-copy]");
      if (!b) return;
      try { await navigator.clipboard.writeText(b.dataset.copy); toast(t("offers.copied", { code: b.dataset.copy })); } catch { /* clipboard blocked */ }
    };
    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  },
};
