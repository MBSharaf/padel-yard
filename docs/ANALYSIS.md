# Analysis of the current site and roadmap

Source analysed: https://padel-yard.vercel.app (React + Supabase, November 2026).
Client: **Padel Yard** club, which controls the schedules of all its courts (including courts hosted inside other venues).

## 1. What the current site has

| Area | Current state |
|------|---------------|
| Open matches | List with level (D/C/B/A) and status filters, create/join match |
| Tournaments | Groups + standings, knockout bracket, champion, prizes (cash / points / coupons) |
| Rankings | Points-based levels D→A, filters by side/hand, rules page |
| Academy | Programs and prices (private / 2 / 3+ / fitness), coaches |
| Shop | Merch redeemable with coupons (requires login) |
| Accounts | Email login, profile, notifications, badges |
| Admin | Players, shop, coupons, tournaments, matches, academy, locations |

## 2. Gaps found

1. **No real court booking.** "Book court" opens WhatsApp. There are no slots, no prices per hour and no confirmation.
2. **No online payment.** Everything (bookings, tournament fees, academy) is settled outside the site.
3. **English only.** There is no Arabic and no RTL support.
4. **Academy stats render as 0** (players trained, coaches, courts, years).
5. Academy, coaches and shop orders all go through WhatsApp, so there is no record or follow-up.
6. There are no reviews or ratings, no calendar export, no referral system, and no occupancy or revenue view for the club.
7. Brand colours change: red/black → **Charcoal 60% · Silver 30% · Hot Pink `#FF2D78` 10%**.

## 3. Phase 1: built in this repo (frontend)

- Full booking flow with live availability, peak pricing, payment method, booking code, `.ics` calendar file, WhatsApp invite
- Booking → optional public match (others join and pay their share)
- Host a match books the court automatically
- Tournament registration with partner search + level-cap validation
- Cancellation policy (≥ 24h) in profile
- Arabic (default, RTL) + English
- New identity (design tokens), mobile-first layout with bottom navigation, installable (web manifest)
- Admin: KPIs, revenue, occupancy heatmap, daily court timeline, mark cash payments, court maintenance status, players list, create tournaments

## 4. Phase 2: next

- Payment gateway (Paymob: cards, wallets, Fawry) and split payments per player
- Post-match score entry → points, plus an Elo-style skill rating for friendly matches
- Find-a-partner by level / area / side
- Push and WhatsApp notifications (reminders, "a match at your level needs players")
- Waiting list for full slots / matches
- Monthly memberships (hour bundles, early-booking priority)
- Online academy scheduling per coach calendar, progress tracking

## 5. Phase 3: later

- Shareable player card (Instagram), seasonal league with sponsors
- Referral rewards (coupons)
- Advanced admin analytics (peak hours, churn, revenue per court)
- Native app (React Native) reusing the same API

## 6. Placeholders to confirm with Padel Yard

- Hourly prices per location and peak start time (`src/mocks/data.js → LOCATIONS`)
- Opening hours per location
- Academy stats numbers
- Shop items and coupon prices
- Real coach / player data (mock names are fictional)
