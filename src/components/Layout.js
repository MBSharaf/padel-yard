/**
 * App shell: desktop sidebar, mobile top bar + bottom navigation.
 * React migration: <Layout> component wrapping <Outlet/>.
 */
import { html, cx } from "../core/html.js";
import { t, loc, getLang } from "../core/i18n.js";
import { selectors } from "../core/store.js";
import { icon } from "./icons.js";
import { initials } from "./ui.js";

const NAV = [
  { to: "/", key: "home", icon: "home" },
  { to: "/book", key: "book", icon: "calendar" },
  { to: "/matches", key: "matches", icon: "racket" },
  { to: "/tournaments", key: "tournaments", icon: "trophy" },
  { to: "/rankings", key: "rankings", icon: "chart" },
  { to: "/academy", key: "academy", icon: "academy" },
  { to: "/shop", key: "shop", icon: "bag" },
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
    <span class="brand__mark">PY</span>
    <span class="brand__name">PADEL <span>YARD</span></span>
  </a>`;

const LangSwitch = (cls = "") => html`
  <button class="${"btn btn--ghost btn--sm lang-switch " + cls}" data-action="toggle-lang" aria-label="${t("nav.language")}">
    ${icon("globe")} ${getLang() === "ar" ? "English" : "العربية"}
  </button>`;

function UserBlock() {
  const user = selectors.user();
  if (!user) {
    return html`<a href="#/sign-in" class="btn btn--primary btn--block">${t("nav.signIn")}</a>`;
  }
  return html`
    <a href="${user.role === "admin" ? "#/admin" : "#/profile"}" class="nav-link" style="background:var(--color-surface-2)">
      <span class="avatar">${initials(user.name)}</span>
      <span style="min-width:0">
        <span style="display:block;color:var(--color-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${loc(user)}</span>
        <span class="text-xs subtle">${user.role === "admin" ? t("nav.admin") : html`${user.points} ${t("common.pts")} · ${user.coupons} ${t("common.coupons")}`}</span>
      </span>
    </a>
    <button class="nav-link" data-action="sign-out">${icon("logout")} ${t("nav.signOut")}</button>`;
}

export function Sidebar(path) {
  const admin = selectors.isAdmin();
  return html`
    <aside class="sidebar" aria-label="${t("nav.main")}">
      ${Brand()}
      <nav class="sidebar__nav">
        ${NAV.map((n) => html`
          <a href="${"#" + n.to}" class="${cx("nav-link", { "is-active": isActive(n.to, path) })}" ${isActive(n.to, path) ? html`aria-current="page"` : ""}>
            ${icon(n.icon)} ${t(`nav.${n.key}`)}
          </a>`)}
        ${admin ? html`
          <p class="sidebar__label upper">${t("nav.admin")}</p>
          ${ADMIN_NAV.map((n) => html`
            <a href="${"#" + n.to}" class="${cx("nav-link", { "is-active": isActive(n.to, path) })}">${icon(n.icon)} ${t(`nav.${n.key}`)}</a>`)}` : ""}
      </nav>
      <div class="sidebar__footer">
        ${LangSwitch("btn--block")}
        ${UserBlock()}
      </div>
    </aside>`;
}

export function Topbar() {
  const user = selectors.user();
  return html`
    <div class="topbar">
      ${Brand()}
      <div class="row" style="gap:var(--sp-2)">
        ${LangSwitch()}
        ${user
          ? html`<a class="avatar" href="${user.role === "admin" ? "#/admin" : "#/profile"}" aria-label="${t("nav.profile")}">${initials(user.name)}</a>`
          : html`<a class="btn btn--primary btn--sm" href="#/sign-in">${t("nav.signIn")}</a>`}
      </div>
    </div>`;
}

export function BottomNav(path) {
  const admin = selectors.isAdmin();
  const items = [
    { to: "/", key: "home", icon: "home" },
    { to: "/matches", key: "matches", icon: "racket" },
    { to: "/book", key: "book", icon: "plus", cta: true },
    { to: "/tournaments", key: "tournaments", icon: "trophy" },
    admin ? { to: "/admin", key: "dashboard", icon: "grid" } : { to: "/more", key: "more", icon: "menu" },
  ];
  const morePaths = ["/rankings", "/academy", "/shop", "/profile", "/more"];
  return html`
    <nav class="bottomnav" aria-label="${t("nav.main")}">
      ${items.map((n) => {
        const active = n.to === "/more" ? morePaths.some((p) => path.startsWith(p)) : isActive(n.to, path);
        return html`<a href="${"#" + n.to}" class="${cx({ "is-active": active, bottomnav__cta: n.cta })}">${icon(n.icon)}<span>${t(`nav.${n.key}`)}</span></a>`;
      })}
    </nav>`;
}
