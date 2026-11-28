/**
 * Hash router: #/tournaments/:id
 * Hash-based so the static frontend works on any host (GitHub Pages, IIS, ASP.NET wwwroot)
 * without server rewrite rules.
 *
 * Each page module exports:
 *   title(): string                         -> document title
 *   render(ctx): Promise<SafeHtml>|SafeHtml -> markup (ctx = { params, query })
 *   mount?(root, ctx): () => void           -> attach events, return cleanup
 *
 * React migration: routes array maps 1:1 to react-router `<Route path element>`;
 * render = component body, mount = useEffect, cleanup = effect cleanup.
 */
import { html } from "./html.js";

let routes = [];
let outlet = null;
let cleanup = null;
let onNavigate = () => {};
let guard = () => null;

function compile(path) {
  const keys = [];
  const re = new RegExp("^" + path.replace(/:(\w+)/g, (_, k) => (keys.push(k), "([^/]+)")) + "/?$");
  return { re, keys };
}

export function parseLocation() {
  const hash = location.hash.slice(1) || "/";
  const [path, qs = ""] = hash.split("?");
  return { path, query: Object.fromEntries(new URLSearchParams(qs)) };
}

function match(path) {
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) return { route: r, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
  }
  return null;
}

export function navigate(to, { replace = false } = {}) {
  const target = to.startsWith("#") ? to : `#${to}`;
  if (replace) location.replace(target);
  else location.hash = target;
}

export const link = (to) => `#${to}`;

async function resolve() {
  const { path, query } = parseLocation();
  const found = match(path) || match("/404");
  const { route, params } = found;
  const ctx = { params, query, path };

  const redirect = guard(route, ctx);
  if (redirect) return navigate(redirect, { replace: true });

  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  onNavigate(ctx);

  const page = await route.load();
  const mod = page.default || page;
  outlet.innerHTML = String(html`<div class="page skeleton" style="height:60vh"></div>`);
  try {
    const markup = await mod.render(ctx);
    // Ignore stale renders if the user navigated again meanwhile.
    if (parseLocation().path !== path) return;
    outlet.innerHTML = String(markup);
    document.title = `${mod.title ? mod.title(ctx) + " · " : ""}Padel Yard`;
    cleanup = mod.mount ? mod.mount(outlet, ctx) || null : null;
    window.scrollTo({ top: 0 });
    outlet.querySelector("h1")?.focus?.({ preventScroll: true });
  } catch (err) {
    console.error(err);
    const ErrorPage = (await import("../pages/Error.js")).default;
    outlet.innerHTML = String(ErrorPage.render({ error: err }));
  }
}

export function startRouter({ routes: list, outlet: el, onNavigate: cb, guard: g }) {
  routes = list.map((r) => ({ ...r, ...compile(r.path) }));
  outlet = el;
  if (cb) onNavigate = cb;
  if (g) guard = g;
  window.addEventListener("hashchange", resolve);
  resolve();
}

export const rerender = () => resolve();
