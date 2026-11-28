/**
 * Two shells:
 *  - Website shell (everyone): thin translucent global nav + full-screen mobile menu + footer.
 *  - Admin shell (/admin…): dashboard sidebar.
 * React migration: <SiteLayout> and <AdminLayout> wrapping <Outlet/>.
 */
import { html, cx, raw } from "../core/html.js";
import { t, loc, getLang } from "../core/i18n.js";
import { selectors } from "../core/store.js";
import { config } from "../services/config.js";
import { icon } from "./icons.js";
import { initials } from "./ui.js";
import { toast } from "./feedback.js";
import { SOCIAL, FOOTER_VENUES } from "../content/site.js";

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
  { to: "/admin/orders", key: "adminOrders", icon: "bag" },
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
          <button class="gnav__icon gnav__cart" data-action="cart-open" aria-label="${t("nav.cart")}">${icon("bag")}<span class="gnav__badge" data-cart-count hidden>0</span></button>
          <a href="#/book" class="gnav__cta">${t("nav.bookShort")}</a>
          <button class="gnav__burger" data-action="menu" aria-label="${t("nav.menu")}" aria-expanded="false"><span></span><span></span></button>
        </div>
      </nav>
    </header>
    <div class="mmenu" id="mmenu" hidden>
      <ul>
        <li><a href="#/">${t("nav.home")}</a></li>
        ${SITE_NAV.map((n) => html`<li><a href="${"#" + n.to}">${t(`nav.${n.key}`)}</a></li>`)}
        ${user ? html`<li><a href="#/orders">${t("nav.myOrders")}</a></li>` : ""}
        ${user ? html`<li><a href="${user.role === "admin" ? "#/admin" : "#/profile"}">${user.role === "admin" ? t("nav.dashboard") : t("nav.profile")}</a></li>` : html`<li><a href="#/sign-in">${t("nav.signIn")}</a></li>`}
      </ul>
      <div class="mmenu__foot">
        <button class="btn btn--secondary btn--sm" data-action="toggle-lang">${icon("globe")} ${getLang() === "ar" ? "English" : "العربية"}</button>
        ${user ? html`<button class="btn btn--ghost btn--sm" data-action="sign-out">${icon("logout")} ${t("nav.signOut")}</button>` : ""}
      </div>
    </div>`;
}

const SOCIAL_ICONS = {
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/>',
  facebook: '<path d="M14.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H9v3h2.5V21" fill="currentColor" stroke="none"/>',
  tiktok: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" /><path d="M14 3c.4 2.6 2.2 4.4 5 4.6"/>',
  youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="m10 9.2 5 2.8-5 2.8z" fill="currentColor" stroke="none"/>',
  x: '<path d="M4 4l16 16M20 4 4 20" stroke-width="2"/>',
};
const socialIcon = (k) => raw(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SOCIAL_ICONS[k]}</svg>`);

export function Footer() {
  const user = selectors.user();
  const cols = [
    { title: t("footer.play"), links: [["/book", t("nav.book")], ["/matches", t("nav.matches")], ["/matches/new", t("matches.host")], ["/offers", t("nav.offers")]] },
    { title: t("footer.compete"), links: [["/tournaments", t("nav.tournaments")], ["/rankings", t("nav.rankings")], ["/rankings/rules", t("rankings.rules")]] },
    { title: t("footer.learn"), links: [["/academy", t("nav.academy")], ["/academy?tab=coaches", t("academy.coaches")], ["/shop", t("nav.shop")]] },
    { title: t("footer.account"), links: user ? [["/profile", t("nav.profile")]] : [["/sign-in", t("nav.signIn")], ["/sign-up", t("auth.signUp")]] },
  ];
  return html`
    <footer class="ft" id="site-footer">
      <section class="ft-cta" data-ft-reveal>
        <div class="ft-cta__inner">
          <div>
            <h2 class="ft-cta__title">${t("footer.ctaTitle")}</h2>
            <p class="ft-cta__text">${t("footer.ctaText")}</p>
          </div>
          <div class="ft-cta__actions">
            <a class="btn btn--primary btn--lg ft-cta__btn" href="#/book">${t("home.ctaBook")}</a>
            <a class="ft-wa" href="${"https://wa.me/" + config.WHATSAPP_NUMBER}" target="_blank" rel="noopener">${icon("whatsapp")}<span>${t("nav.contact")}</span></a>
          </div>
        </div>
      </section>

      <div class="ft-main">
        <div class="ft-brand" data-ft-reveal>
          ${Brand()}
          <p class="ft-brand__text">${t("footer.about")}</p>
          <p class="ft-hours">${icon("clock")} ${t("footer.hours")}</p>
          <div class="ft-social" aria-label="${t("footer.follow")}">
            <p class="ft-social__label">${t("footer.follow")}</p>
            <ul>
              ${SOCIAL.map((s) => html`<li>${s.url
                ? html`<a class="ft-social__btn" data-social="${s.key}" href="${s.url}" target="_blank" rel="noopener" aria-label="${s.label}">${socialIcon(s.key)}</a>`
                : html`<button type="button" class="ft-social__btn" data-social="${s.key}" data-soon aria-label="${`${s.label} — ${t("footer.soon")}`}">${socialIcon(s.key)}<span class="ft-social__tip">${s.label} · ${t("footer.soon")}</span></button>`}</li>`)}
            </ul>
          </div>
        </div>

        <nav class="ft-cols" aria-label="${t("footer.sitemap")}">
          ${cols.map((c, i) => html`
            <details class="ft-col" open data-ft-reveal style="${`--d:${(i + 1) * 70}ms`}">
              <summary>${c.title}${icon("chevronDown", { size: 16 })}</summary>
              <ul>${c.links.map(([to, label]) => html`<li><a class="ft-link" href="${"#" + to}"><span>${label}</span></a></li>`)}</ul>
            </details>`)}
          <details class="ft-col" open data-ft-reveal style="--d:350ms">
            <summary>${t("footer.venues")}${icon("chevronDown", { size: 16 })}</summary>
            <ul>${FOOTER_VENUES.map((v) => html`<li><a class="ft-link" href="#/book"><span>${loc(v)}</span><small>${loc(v, "area")}</small></a></li>`)}</ul>
          </details>
        </nav>
      </div>

      <div class="ft-word" aria-hidden="true"><span>PADEL YARD</span></div>

      <div class="ft-bottom">
        <span>© ${new Date().getFullYear()} Padel Yard. ${t("footer.rights")}</span>
        <div class="ft-bottom__actions">
          <button class="ft-chip" data-action="toggle-lang">${icon("globe")} ${getLang() === "ar" ? "English" : "العربية"}</button>
          <button class="ft-chip" data-action="to-top" aria-label="${t("footer.backToTop")}">${icon("chevronDown", { className: "ft-up" })} ${t("footer.backToTop")}</button>
        </div>
      </div>
    </footer>`;
}

/** Footer behaviour: scroll reveal, accordion on phones, back to top, "coming soon" socials. */
export function mountFooter() {
  const root = document.getElementById("site-footer");
  if (!root) return () => {};
  const cleanups = [];

  // Reveal once when the footer scrolls into view.
  const items = root.querySelectorAll("[data-ft-reveal]");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) items.forEach((el) => el.classList.add("is-in"));
  else {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: 0.15 });
    items.forEach((el) => io.observe(el));
    cleanups.push(() => io.disconnect());
  }

  // Accordion on phones, always open on larger screens.
  const mq = window.matchMedia("(max-width: 767px)");
  const sync = () => root.querySelectorAll(".ft-col").forEach((d) => { d.open = !mq.matches; });
  sync();
  mq.addEventListener("change", sync);
  cleanups.push(() => mq.removeEventListener("change", sync));
  root.querySelectorAll(".ft-col summary").forEach((s) => s.addEventListener("click", (e) => { if (!mq.matches) e.preventDefault(); }));

  // Giant wordmark fills with colour as you scroll to the very bottom.
  const word = root.querySelector(".ft-word");
  const onScroll = () => {
    const r = word.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (r.height * 0.85)));
    word.style.setProperty("--fill", `${Math.round(p * 100)}%`);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  cleanups.push(() => window.removeEventListener("scroll", onScroll));

  root.addEventListener("click", (e) => {
    if (e.target.closest("[data-action=to-top]")) window.scrollTo({ top: 0, behavior: "smooth" });
    const soon = e.target.closest("[data-soon]");
    if (soon) { soon.classList.remove("is-pop"); void soon.offsetWidth; soon.classList.add("is-pop"); toast(t("footer.soonToast")); }
  });
  return () => cleanups.forEach((c) => c());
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
