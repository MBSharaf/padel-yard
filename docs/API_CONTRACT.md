# API contract: ASP.NET Core Web API

Base URL: `/api` (configurable). JSON, camelCase. Auth: `Authorization: Bearer <JWT>`.
Errors: RFC 7807 `ProblemDetails` + a `code` extension, e.g.

```json
{ "status": 409, "title": "Conflict", "detail": "This slot was just booked.", "code": "slot_taken" }
```

The mock implementation in `src/mocks/server.js` is the executable reference for every endpoint below. Response shapes there are the DTOs to return.

Dates: `date` = `"YYYY-MM-DD"`, times = `"HH:mm"` (club local time, Africa/Cairo), timestamps = ISO-8601.

## Auth

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/auth/login` | `{ email, password }` | `{ token, user }` |
| POST | `/auth/register` | `{ name, email, phone, password, side, hand }` | `{ token, user }` (201) |
| GET | `/auth/me` | — | `UserDto` |

`UserDto`: `{ id, email, role: "player"|"admin", phone, playerId, name, nameAr, points, level, coupons }`

## Locations & booking

| Method | Path | Notes |
|---|---|---|
| GET | `/locations` | `LocationDto[]` (with `courtsList`) |
| GET | `/locations/{id}` | |
| GET | `/courts/availability?locationId&date&duration` | `{ location, date, duration, courts: [{ court, slots: [{ start, end, price, peak, available }] }] }`. Slots every 30 min. |
| POST | `/bookings` 🔒 | `{ courtId, date, start, duration, paymentMethod: "card"|"wallet"|"venue", openMatch?: { level, type } }` → `BookingDto` (201). **409 `slot_taken`** if overlapping. |
| GET | `/bookings/me` 🔒 | `BookingDto[]` |
| POST | `/bookings/{id}/cancel` 🔒 | 422 `too_late` if < 24h before start (admins exempt). Paid → `refunded`. |

`LocationDto`: `{ id, name, nameAr, area, areaAr, courts, openFrom, openUntil, peakFrom, offPeakPrice, peakPrice, amenities[], mapsQuery }`
`BookingDto`: `{ id, code, courtId, locationId, date, start, end, duration, price, paymentMethod, paymentStatus: "paid"|"unpaid"|"refunded", status: "confirmed"|"cancelled"|"completed", location, court, player }`

**Price rule:** sum per 30-minute block, `peakPrice` if block hour ≥ `peakFrom` else `offPeakPrice` (hourly rates ÷ 2).
**Concurrency:** enforce no-overlap in SQL (see schema below) and return 409 on conflict.

## Open matches

| Method | Path | Notes |
|---|---|---|
| GET | `/matches?level&status&locationId&playerId` | open first (soonest), completed last |
| GET | `/matches/{id}` | |
| POST | `/matches` 🔒 | `{ courtId, date, start, duration, level, type, notes }`. Creates the booking + match, host joins team A. |
| POST | `/matches/{id}/join` 🔒 | `{ team? }`. 409 `match_full` / `already_joined`. Full → `confirmed`. |
| POST | `/matches/{id}/leave` 🔒 | 422 `host_cannot_leave` |

`MatchDto`: `{ id, date, start, end, duration, level, type, maxPlayers, hostId, pricePerPlayer, status, result?: { sets: [[6,4],…], winner }, notes, location, court, players: [{ playerId, team, player }], spotsLeft }`

## Tournaments

| Method | Path | Notes |
|---|---|---|
| GET | `/tournaments?level&status` | status: `registration_open`, `upcoming`, `ongoing`, `completed` |
| GET | `/tournaments/{id}` | includes `teams`, `groups[].standings`, `knockout[].matches`, `champion` |
| POST | `/tournaments/{id}/register` 🔒 | `{ partnerId }`. Validates deadline, capacity, duplicates, **avg points ≤ level max** (422 `level_cap`). Adds registration coupons. |

## Rankings & players

| Method | Path |
|---|---|
| GET | `/rankings?level&side&hand&q` → `[{ id, name, nameAr, points, level, side, hand, rank, movement }]` (ties share rank) |
| GET | `/rankings/levels` → `[{ code, min, max, rewards: { groupWin, quarterFinal, runnerUp, winner, regCoupons, winnerCoupons } }]` |
| GET | `/players?q` (top 10) |
| GET | `/players/{id}` → summary + `rank, stats{played,wins,tournaments}, pointsHistory[6], badges[], upcomingMatches[], recentMatches[]` |

## Academy, shop, notifications

| Method | Path |
|---|---|
| GET | `/academy/stats`, `/academy/programs`, `/academy/coaches` |
| POST | `/academy/trials`: `{ name, phone, time, experience, coachId?, programId? }` |
| GET | `/shop/products` |
| GET | `/shop/products/{id}` → product + `related[]` |
| POST | `/shop/promo` `{ code, subtotal }` → `{ code, type: "percent"|"fixed"|"shipping", value? }` (404 `invalid_promo`, 422 `promo_min`) |
| POST | `/shop/orders` (guests allowed; 🔒 for `payment: "coupons"`) `{ items: [{ productId, option?, qty }], contact: { name, phone, email? }, fulfillment: { method: "delivery", area, address, notes? } \| { method: "pickup", locationId }, payment: "cod"\|"card"\|"instapay"\|"coupons", promo? }` → `{ order, coupons? }`. Server re-prices everything (subtotal, discount, shipping: 60 EGP, free over 2,000 or pickup) and decrements stock. Errors: 409 `out_of_stock`, 422 `insufficient_coupons`, 404 `invalid_promo` |
| GET | `/shop/orders` 🔒 → my orders, newest first |
| GET | `/shop/orders/{id}` → order (id is unguessable; guests use it for tracking) |
| GET | `/admin/orders` 🛡️ → all orders |
| PATCH | `/admin/orders/{id}` 🛡️ `{ status: "placed"\|"confirmed"\|"shipped"\|"ready"\|"delivered"\|"cancelled" }` → order (cancel restocks; delivered marks COD as paid) |

Order: `{ id, number: "PY-01001", lines: [{ productId, name, nameAr, image, option, qty, price, coupons }], totals: { subtotal, discount, shipping, total, promo, couponsUsed? }, payment, paid, fulfillment, contact, status, history: [{ status, at }], createdAt }`.
Product: `{ id, category, name, nameAr, desc, descAr, price, compareAt?, coupons, stock, rating, reviews, sold, isNew?, images[], options?: { size|weight: string[] }, specs: [key, value][] }`.
Card payments: the real backend should create a payment session with the gateway (e.g. Paymob) and return its redirect URL; the mock marks card orders paid immediately.
| GET | `/notifications` 🔒 |

## Admin (role = admin)

| Method | Path |
|---|---|
| GET | `/admin/dashboard` → `{ today{bookings,revenue,utilization,unpaid}, openMatches, upcomingTournaments, revenueByDay[7], heatmap[{location,hours[{hour,ratio}]}], upcoming[] }` |
| GET | `/admin/bookings?date&locationId&status` |
| PATCH | `/admin/bookings/{id}` `{ paymentStatus?, status? }` |
| GET | `/admin/courts` · PUT `/admin/courts/{id}` `{ active?, panoramic? }` |
| GET | `/admin/players` |
| GET/POST | `/admin/tournaments` |

## Suggested SQL Server schema (core tables)

```sql
CREATE TABLE Locations (Id NVARCHAR(40) PRIMARY KEY, Name NVARCHAR(120), NameAr NVARCHAR(120), Area NVARCHAR(80), AreaAr NVARCHAR(80),
  OpenFrom TINYINT, OpenUntil TINYINT, PeakFrom TINYINT, OffPeakPrice DECIMAL(10,2), PeakPrice DECIMAL(10,2));
CREATE TABLE Courts (Id NVARCHAR(40) PRIMARY KEY, LocationId NVARCHAR(40) REFERENCES Locations(Id), Name NVARCHAR(60), NameAr NVARCHAR(60),
  Panoramic BIT, Active BIT);
CREATE TABLE Players (Id UNIQUEIDENTIFIER PRIMARY KEY, UserId UNIQUEIDENTIFIER, Name NVARCHAR(120), NameAr NVARCHAR(120),
  Points INT, Side NVARCHAR(10), Hand NVARCHAR(10), Coupons INT);
CREATE TABLE Bookings (Id UNIQUEIDENTIFIER PRIMARY KEY, Code NVARCHAR(12) UNIQUE, CourtId NVARCHAR(40) REFERENCES Courts(Id),
  PlayerId UNIQUEIDENTIFIER REFERENCES Players(Id), StartsAt DATETIME2, EndsAt DATETIME2, Price DECIMAL(10,2),
  PaymentMethod NVARCHAR(10), PaymentStatus NVARCHAR(10), Status NVARCHAR(12), CreatedAt DATETIME2,
  RowVer ROWVERSION);
-- No overlapping active bookings per court: check inside a SERIALIZABLE transaction
-- (or an indexed slot table with UNIQUE(CourtId, SlotStart)) before insert.
CREATE TABLE OpenMatches (Id UNIQUEIDENTIFIER PRIMARY KEY, BookingId UNIQUEIDENTIFIER REFERENCES Bookings(Id), Level CHAR(1),
  Type NVARCHAR(12), MaxPlayers TINYINT, HostId UNIQUEIDENTIFIER, PricePerPlayer DECIMAL(10,2), Status NVARCHAR(12), Notes NVARCHAR(200));
CREATE TABLE OpenMatchPlayers (MatchId UNIQUEIDENTIFIER, PlayerId UNIQUEIDENTIFIER, Team CHAR(1), PRIMARY KEY (MatchId, PlayerId));
-- Tournaments, TournamentTeams, TournamentGroups, GroupStandings, KnockoutMatches, Programs, Coaches, Products, Orders, Notifications…
```
