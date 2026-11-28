# Padel Yard — Frontend

The new Padel Yard web platform. It handles court booking, open matches, tournaments, rankings, the academy and the rewards shop, plus an admin dashboard for the club.

- **Frontend (this repo, now):** plain HTML + CSS + JavaScript (ES modules). There is no build step and no dependencies. It is structured so it can move to **React** at any time (see [`docs/REACT_MIGRATION.md`](docs/REACT_MIGRATION.md)).
- **Backend (next):** ASP.NET Core Web API + SQL Server. The contract the backend must implement is in [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md).
- **Design:** Apple-inspired website (thin translucent nav, black 3D stage, alternating charcoal/silver bands, edge-bleeding carousels, sticky storytelling) — the admin dashboard is a separate shell. 3D: Three.js; scroll animation: GSAP ScrollTrigger (both loaded from jsDelivr via an import map, no install). Fonts: Alexandria (display) + IBM Plex Sans Arabic (text). Photos: Unsplash (free licence) — see `src/content/media.js`.
- **Until the backend exists**, the frontend runs against a built-in **mock API** (`src/mocks/`) that behaves like the real one and keeps its data in `localStorage`.

> الواجهة الجديدة لموقع Padel Yard: حجز ملاعب، ماتشات مفتوحة، بطولات، ترتيب، أكاديمية، متجر مكافآت، ولوحة تحكم للإدارة.
> عربي (افتراضي، RTL) وإنجليزي. الألوان: فحمي 60٪ · فضي 30٪ · زهري فاقع `#FF2D78` 10٪.

## Run locally

Requires Node 18+ (only to serve files, there is nothing to install):

```bash
npm run dev        # → http://localhost:5173
npm run check      # verifies Arabic/English translation keys match
```

Any static server works, including IIS, `dotnet` `wwwroot`, VS Code Live Server and GitHub Pages. Routing is hash-based (`#/book`), so no rewrite rules are needed.

### Demo accounts (mock mode)

| Role   | Email                    | Password            |
|--------|--------------------------|---------------------|
| Player | `player@padelyard.test`  | any, 6+ characters  |
| Admin  | `admin@padelyard.test`   | any, 6+ characters  |

To reset the mock data, run `localStorage.clear()` in the browser console.

## Connect the real backend

In `index.html` (or `src/services/config.js`):

```html
<script>
  window.PY_USE_MOCKS = false;
  window.PY_API_BASE_URL = "https://localhost:5001/api";
</script>
```

Nothing else changes, because every page gets its data through `src/services/api.js`.

## Project structure

```
index.html                 entry (loads fonts, CSS, src/main.js)
assets/css/
  tokens.css               design tokens: palette 60/30/10, type, spacing, radius
  base.css                 reset, app shell, utilities (logical properties → RTL-safe)
  components.css           buttons, cards, badges, forms, modal, toast, table…
  pages.css                page-specific styles
src/
  main.js                  bootstraps shell + router
  routes.js                route table (lazy-loaded pages, auth/admin guards)
  core/                    html templating, router, store, i18n, DOM helpers
  services/                config, HTTP client, domain APIs (one function = one endpoint)
  mocks/                   mock API + seed data (delete when the backend is live)
  components/              reusable UI (pure functions: props → html), Carousel, Hero3D (Three.js)
  content/media.js         photography map (swap for Padel Yard's own photos)
  pages/                   one file per screen (+ pages/admin/*)
  locales/                 ar.js, en.js
docs/                      analysis, architecture, API contract, React migration
tools/                     dev server, i18n checker
```

## Screens

| Area | Route | What it does |
|------|-------|--------------|
| Home | `#/` | 3D racket & ball hero driven by scroll, chapter nav, offers carousel (autoplay + pause), venues carousel with photos and tilt hover, 3-step booking story with sticky phone, Apple-style tiles, matches carousel, parallax finale |
| Offers | `#/offers` | Current promotions with copyable codes |
| **Court booking** | `#/book` | Location → day → duration → live slot grid (peak/off-peak) → checkout (card / wallet / pay at venue) → booking code, calendar file, WhatsApp invite. Optional "open as public match". |
| Open matches | `#/matches`, `#/matches/:id`, `#/matches/new` | Filter by level/status, join/leave, line-up by team, host a match (books the court) |
| Tournaments | `#/tournaments`, `#/tournaments/:id` | Filters, register with a partner (level-cap check), roster, group tables, knockout bracket, champion |
| Rankings | `#/rankings`, `#/rankings/rules` | Podium, table with movement, filters (level, side, hand, search), points rules |
| Player profile | `#/profile`, `#/players/:id` | Level progress, stats, 6-month points, badges, bookings (cancel ≥24h), matches |
| Academy | `#/academy` | Programs and pricing by category, coaches, free trial and enrolment requests |
| Rewards shop | `#/shop` | Products, pay with coupons or cash on pickup |
| Admin | `#/admin…` | KPIs, revenue (7 days), occupancy heatmap, day timeline per court, mark paid / cancel, courts status, players, create tournaments |

See [`docs/ANALYSIS.md`](docs/ANALYSIS.md) for the analysis of the old site and the feature roadmap.
