/**
 * App entry. React migration equivalent: src/main.jsx rendering <App/> with <RouterProvider>.
 */
import { startRouter, rerender, parseLocation, navigate } from "./core/router.js";
import { store, actions, selectors } from "./core/store.js";
import { applyDocumentLang, t } from "./core/i18n.js";
import { Sidebar, Topbar, BottomNav } from "./components/Layout.js";
import { toast } from "./components/feedback.js";
import { routes } from "./routes.js";

const app = document.getElementById("app");
app.innerHTML = `
  <div class="app">
    <div id="sidebar"></div>
    <main class="app__main" id="main">
      <div id="topbar"></div>
      <div id="outlet"></div>
    </main>
    <div id="bottomnav"></div>
  </div>`;

const $ = (id) => document.getElementById(id);

function renderShell(path = parseLocation().path) {
  const bare = path === "/sign-in" || path === "/sign-up";
  document.body.classList.toggle("is-bare", bare);
  $("sidebar").innerHTML = bare ? "" : String(Sidebar(path));
  $("topbar").innerHTML = bare ? "" : String(Topbar());
  $("bottomnav").innerHTML = bare ? "" : String(BottomNav(path));
}

// Global actions available on every page (language, sign-out).
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  if (el.dataset.action === "toggle-lang") {
    actions.setLang(store.getState().lang === "ar" ? "en" : "ar");
  }
  if (el.dataset.action === "sign-out") {
    actions.signOut();
    toast(t("auth.signedOut"));
    navigate("/");
  }
});

// Language / auth changes re-render the shell and the current page.
let prev = store.getState();
store.subscribe((s) => {
  if (s.lang !== prev.lang) applyDocumentLang();
  if (s.lang !== prev.lang || s.auth !== prev.auth) { renderShell(); rerender(); }
  prev = s;
});

applyDocumentLang();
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
