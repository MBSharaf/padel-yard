/** Mobile "More" menu: the nav items that don't fit in the bottom bar. */
import { html } from "../core/html.js";
import { t, loc } from "../core/i18n.js";
import { selectors } from "../core/store.js";
import { icon } from "../components/icons.js";
import { config } from "../services/config.js";

export default {
  title: () => t("nav.more"),
  render() {
    const user = selectors.user();
    const items = [
      { to: "/book", ic: "calendar", k: "book" },
      { to: "/rankings", ic: "chart", k: "rankings" },
      { to: "/academy", ic: "academy", k: "academy" },
      { to: "/shop", ic: "bag", k: "shop" },
      ...(user ? [{ to: "/profile", ic: "user", k: "profile" }] : []),
    ];
    return html`
      <h1 class="page-head__title" tabindex="-1">${user ? loc(user) : t("nav.more")}</h1>
      <nav class="card mt-6 menu-list">
        ${items.map((i) => html`<a href="${"#" + i.to}">${icon(i.ic)} <span>${t(`nav.${i.k}`)}</span> ${icon("chevronRight", { className: "flip-rtl subtle" })}</a>`)}
        <a href="${"https://wa.me/" + config.WHATSAPP_NUMBER}" target="_blank" rel="noopener">${icon("whatsapp")} <span>${t("nav.contact")}</span> ${icon("chevronRight", { className: "flip-rtl subtle" })}</a>
        <button data-action="toggle-lang">${icon("globe")} <span>${t("nav.language")}</span></button>
        ${user ? html`<button data-action="sign-out">${icon("logout")} <span>${t("nav.signOut")}</span></button>`
               : html`<a href="#/sign-in">${icon("user")} <span>${t("nav.signIn")}</span></a>`}
      </nav>`;
  },
};
