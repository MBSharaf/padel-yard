/**
 * App entry. React migration equivalent: src/main.jsx rendering <App/> with <RouterProvider>.
 */
import { startRouter, rerender, parseLocation, navigate } from "./core/router.js";
import { store, actions, selectors } from "./core/store.js";
import { applyDocumentLang, t } from "./core/i18n.js";
import { GlobalNav, Footer, AdminSidebar, mountFooter } from "./components/Layout.js";
import { toast } from "./components/feedback.js";
import { mountCartDrawer, refreshCart, closeCart } from "./components/CartDrawer.js";
import { routes } from "./routes.js";

const app = document.getElementById("app");
app.innerHTML = `
  <div id="chrome-top"></div>
  <main id="main" class="main"><div id="outlet"></div></main>
  <div id="chrome-bottom"></div>`;

const $ = (id) => document.getElementById(id);
const FULL_BLEED = new Set(["/"]);
const BARE = new Set(["/sign-in", "/sign-up"]);

let footerCleanup = () => {};
function renderShell(path = parseLocation().path) {
  const admin = path.startsWith("/admin");
  const bare = BARE.has(path);
  document.body.dataset.shell = bare ? "bare" : admin ? "admin" : "site";
  $("outlet").className = FULL_BLEED.has(path) || bare ? "outlet outlet--bleed" : "outlet outlet--contained";
  $("chrome-top").innerHTML = bare ? "" : String(admin ? AdminSidebar(path) : GlobalNav(path));
  footerCleanup();
  $("chrome-bottom").innerHTML = bare || admin ? "" : String(Footer());
  footerCleanup = bare || admin ? () => {} : mountFooter();
  closeMenu();
  closeCart();
  refreshCart();
}

/* ---- Mobile menu ---- */
function closeMenu() {
  document.body.classList.remove("menu-open");
  $("mmenu")?.setAttribute("hidden", "");
  document.querySelector("[data-action=menu]")?.setAttribute("aria-expanded", "false");
}
function toggleMenu() {
  const open = !document.body.classList.contains("menu-open");
  if (!open) return closeMenu();
  document.body.classList.add("menu-open");
  $("mmenu")?.removeAttribute("hidden");
  document.querySelector("[data-action=menu]")?.setAttribute("aria-expanded", "true");
}
document.addEventListener("keydown", (e) => e.key === "Escape" && closeMenu());

/* ---- Nav gets a solid background once the page scrolls ---- */
let ticking = false;
window.addEventListener("scroll", () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    document.body.classList.toggle("is-scrolled", window.scrollY > 8);
    ticking = false;
  });
}, { passive: true });

/* ---- Global actions ---- */
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");
  if (el?.dataset.action === "toggle-lang") actions.setLang(store.getState().lang === "ar" ? "en" : "ar");
  if (el?.dataset.action === "menu") toggleMenu();
  if (el?.dataset.action === "sign-out") {
    actions.signOut();
    toast(t("auth.signedOut"));
    navigate("/");
  }
  if (e.target.closest("#mmenu a")) closeMenu();
});

let prev = store.getState();
store.subscribe((s) => {
  if (s.lang !== prev.lang) applyDocumentLang();
  if (s.lang !== prev.lang || s.auth !== prev.auth) { renderShell(); rerender(); }
  prev = s;
});

applyDocumentLang();
mountCartDrawer();
startRouter({
  routes,
  outlet: $("outlet"),
  onNavigate: ({ path }) => renderShell(path),
  guard: (route, { path }) => {
    if ((route.auth || route.admin) && !selectors.isAuthed()) return `/sign-in?next=${encodeURIComponent(path)}`;
    if (route.admin && !selectors.isAdmin()) return "/";
    return null;
  },
});
