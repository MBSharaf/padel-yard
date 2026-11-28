# Migrating to React

The vanilla code was written to map one-to-one to a React + Vite app.

| Vanilla (now) | React (later) |
|---------------|---------------|
| `html\`<div class="x">${v}</div>\`` | `<div className="x">{v}</div>` |
| `components/ui.js` → `Avatar({ player })` | `<Avatar player={player} />` |
| page `render()` | component body |
| page `mount()` + returned cleanup | `useEffect(() => { …; return cleanup }, [])` |
| `on(root, "click", "[data-action=join]", fn)` | `onClick={join}` |
| `patch(el, markup)` (re-render a region) | `useState` + re-render |
| `core/router.js` routes + guards | `react-router` `<Route>` + loader/`<RequireAuth>` |
| `core/store.js` (`getState/setState/subscribe`) | Zustand store with the same shape and actions |
| `core/i18n.js` `t("key", vars)` + `locales/*.js` | `react-i18next` with the **same dictionaries** |
| `services/api.js` | **unchanged**. Wrap calls in React Query hooks |
| `assets/css/*` | **unchanged**. Import the CSS files, or port tokens to Tailwind theme |
| `components/icons.js` | `lucide-react` (icon names already match) |
| `components/feedback.js` toast / modal | `sonner` / a `<Dialog>` component |

## Suggested steps

1. `npm create vite@latest padel-yard-web -- --template react` (or `react-ts`).
2. Copy `assets/css`, `src/locales`, `src/services`, and `src/mocks` (while there is no backend) as they are.
3. Port `core/store.js` to Zustand and `core/i18n.js` to `react-i18next`.
4. Port `components/` first (they are pure functions), then `pages/` one by one. Each page is self-contained.
5. Delete `core/html.js`, `core/dom.js` and `core/router.js`.

Because services, translations, CSS tokens and DTO shapes don't change, the migration is mostly mechanical.
