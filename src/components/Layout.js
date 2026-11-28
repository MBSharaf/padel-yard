/**
 * Two shells:
 *  - Website shell (everyone): thin translucent global nav + full-screen mobile menu + footer.
 *  - Admin shell (/admin…): dashboard sidebar.
 * React migration: <SiteLayout> and <AdminLayout> wrapping <Outlet/>.
 */
import { html, cx } from "../core/html.js";
import { t, loc, getLang } from "../core/i18n.js";
import { selectors } from "../core/store.js";
import { config } from "../services/config.js";
import { icon } from "./icons.js";
import { initials } from "./ui.js";

export const SITE_NAV = [
  { to: "/book", key: "book" },
  { to: "/matches", key: "matches" },
  { to: "/tournaments", key: "tournaments" },
  { to: "/rankings", key: "rankings" },
  { to: "/academy", key: "academy" },
  { to: "/offers", key: "offers" },
  { to: "/shop", key: "shop" },
];

const ADMIN_NAV = [
  { to: "/admin", key: "dashboard", icon: "grid" },
  { to: "/admin/bookings", key: "adminBookings", icon: "calendar" },
  { to: "/admin/courts", key: "adminCourts", icon: "settings" },
  { to: "/admin/players", key: "adminPlayers", icon: "users" },
  { to: "/admin/tournaments", key: "adminTournaments", icon: "trophy" },
];

const isActive = (to, path) => (to === "/" ? path === "/" : to === "/admin" ? path === "/admin" : path.startsWith(to));

export const Brand = () => html`
  <a href="#/" class="brand" aria-label="Padel Yard">
    <span class="brand__mark" aria-hidden="true">PY</span>
    <span class="brand__name">Padel Yard</span>
  </a>`;

const langLabel = () => (getLang() === "ar" ? "EN" : "ع");

/* ---------------- Website shell ---------------- */
export function GlobalNav(path) {
  const user = selectors.user();
  return html`
    <header class="gnav" id="gnav">
      <nav class="gnav__inner" aria-label="${t("nav.main")}">
        ${Brand()}
        <ul class="gnav__links">
          ${SITE_NAV.map((n) => html`<li><a href="${"#" + n.to}" class="${cx({ "is-active": isActive(n.to, path) })}">${t(`nav.${n.key}`)}</a></li>`)}
        </ul>
        <div class="gnav__actions">
          <button class="gnav__icon" data-action="toggle-lang" aria-label="${t("nav.language")}" title="${t("nav.language")}">${langLabel()}</button>
          ${user
            ? html`<a class="gnav__avatar" href="${user.role === "admin" ? "#/admin" : "#/profile"}" aria-label="${t("nav.profile")}">${initials(user.name)}</a>`
            : html`<a class="gnav__icon" href="#/sign-in" aria-label="${t("nav.signIn")}">${icon("user")}</a>`}
          <a href="#/book" class="gnav__cta">${t("nav.bookShort")}</a>
          <button class="gnav__burger" data-action="menu" aria-label="${t("nav.menu")}" aria-expanded="false"><span></span><span></span></button>
        </div>
      </nav>
    </header>
    <div class="mmenu" id="mmenu" hidden>
      <ul>
        <li><a href="#/">${t("nav.home")}</a></li>
        ${SITE_NAV.map((n) => html`<li><a href="${"#" + n.to}">${t(`nav.${n.key}`)}</a></li>`)}
        ${user ? html`<li><a href="${user.role === "admin" ? "#/admin" : "#/profile"}">${user.role === "admin" ? t("nav.dashboard") : t("nav.profile")}</a></li>` : html`<li><a href="#/sign-in">${t("nav.signIn")}</a></li>`}
      </ul>
      <div class="mmenu__foot">
        <button class="btn btn--secondary btn--sm" data-action="toggle-lang">${icon("globe")} ${getLang() === "ar" ? "English" : "العربية"}</button>
        ${user ? html`<button class="btn btn--ghost btn--sm" data-action="sign-out">${icon("logout")} ${t("nav.signOut")}</button>` : ""}
      </div>
    </div>`;
}

export function Footer() {
  const cols = [
    { title: t("footer.play"), links: [["/book", t("nav.book")], ["/matches", t("nav.matches")], ["/matches/new", t("matches.host")], ["/offers", t("nav.offers")]] },
    { title: t("footer.compete"), links: [["/tournaments", t("nav.tournaments")], ["/rankings", t("nav.rankings")], ["/rankings/rules", t("rankings.rules")]] },
    { title: t("footer.learn"), links: [["/academy", t("nav.academy")], ["/academy?tab=coaches", t("academy.coaches")], ["/shop", t("nav.shop")]] },
    { title: t("footer.account"), links: selectors.user() ? [["/profile", t("nav.profile")]] : [["/sign-in", t("nav.signIn")], ["/sign-up", t("auth.signUp")]] },
  ];
  return html`
    <footer class="footer">
      <div class="footer__inner">
        <div class="footer__top">
          ${Brand()}
          <a class="footer__wa" href="${"https://wa.me/" + config.WHATSAPP_NUMBER}" target="_blank" rel="noopener">${icon("whatsapp")} ${t("nav.contact")}</a>
        </div>
        <div class="footer__cols">
          ${cols.map((c) => html`
            <div>
              <h3>${c.title}</h3>
              <ul>${c.links.map(([to, label]) => html`<li><a href="${"#" + to}">${label}</a></li>`)}</ul>
            </div>`)}
        </div>
        <div class="footer__bottom">
          <span>© ${new Date().getFullYear()} Padel Yard · ${t("footer.cairo")}</span>
          <button class="footer__lang" data-action="toggle-lang">${icon("globe")} ${getLang() === "ar" ? "English" : "العربية"}</button>
        </div>
      </div>
    </footer>`;
}

/* ---------------- Admin shell ---------------- */
export function AdminSidebar(path) {
  const user = selectors.user();
  return html`
    <aside class="sidebar" aria-label="${t("nav.admin")}">
      ${Brand()}
      <nav class="sidebar__nav">
        ${ADMIN_NAV.map((n) => html`
          <a href="${"#" + n.to}" class="${cx("nav-link", { "is-active": isActive(n.to, path) })}">${icon(n.icon)} ${t(`nav.${n.key}`)}</a>`)}
        <p class="sidebar__label">${t("nav.website")}</p>
        <a href="#/" class="nav-link">${icon("home")} ${t("nav.viewSite")}</a>
      </nav>
      <div class="sidebar__footer">
        <button class="btn btn--ghost btn--sm btn--block lang-switch" data-action="toggle-lang">${icon("globe")} ${getLang() === "ar" ? "English" : "العربية"}</button>
        <div class="nav-link" style="background:var(--color-surface-2)">
          <span class="avatar">${initials(user?.name)}</span>
          <span><span style="display:block;color:var(--color-text)">${user ? loc(user) : ""}</span><span class="text-xs subtle">${t("nav.admin")}</span></span>
        </div>
        <button class="nav-link" data-action="sign-out">${icon("logout")} ${t("nav.signOut")}</button>
      </div>
    </aside>
    <div class="admin-topbar">
      ${Brand()}
      <div class="row" style="gap:var(--sp-2)">
        ${ADMIN_NAV.map((n) => html`<a class="${cx("icon-btn", { "is-active": isActive(n.to, path) })}" href="${"#" + n.to}" aria-label="${t(`nav.${n.key}`)}">${icon(n.icon)}</a>`)}
      </div>
    </div>`;
}
