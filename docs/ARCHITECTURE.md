# Frontend architecture

## Principles

1. **No build step, no dependencies.** It uses native ES modules that every modern browser supports.
2. **Pages never talk to `fetch` directly.** All data goes through `src/services/api.js` → `http.js`, which talks to either the mock server or ASP.NET Core.
3. **Components are pure functions** `(props) => html`. Pages have `render()` (markup) and `mount()` (events + cleanup). This maps 1:1 to React function components and `useEffect`.
4. **Escaping by default.** The `html` tagged template escapes every interpolated value, and only our own SVG icons use `raw()`.
5. **RTL first.** CSS uses logical properties (`margin-inline-start`, `inset-inline-end`…), so switching `dir` flips the whole layout.

## Request flow

```
page.render() ─▶ matchesApi.list(filters) ─▶ http.get("/matches", filters)
                                              ├─ USE_MOCKS → mocks/server.js handleMock()
                                              └─ fetch(API_BASE_URL + "/matches?...")  (Bearer token)
```

Errors are normalised to `ApiError { status, code, message }`, which matches ASP.NET Core `ProblemDetails` (`status`, `title`, `detail`, `errors`) plus a custom `code` extension.

## Page lifecycle

```js
export default {
  title: (ctx) => "…",                 // document.title
  async render({ params, query }) {},  // returns html``; may await API calls
  mount(root, ctx) { return cleanup }, // attach delegated events, load dynamic regions
};
```

The router (`core/router.js`) lazy-loads pages, applies guards (`auth`, `admin`), discards stale renders, and runs the previous page's cleanup.

## State

`core/store.js` holds only UI/session state: `lang` and `auth { token, user }`, persisted in `localStorage`. Server data is always fetched through services; it is never cached globally.

## Styling

| File | Role |
|------|------|
| `tokens.css` | Single source of truth for colours, type, spacing, radius, motion |
| `base.css` | Reset, shell layout, utilities |
| `components.css` | Reusable components (BEM-like) |
| `pages.css` | Page-specific layout |

Palette rule: **60% charcoal** (backgrounds/surfaces), **30% silver** (text/borders), **10% hot pink `#FF2D78`** (primary buttons, active states, key numbers only).
