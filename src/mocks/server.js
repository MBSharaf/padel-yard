/**
 * In-browser mock of the ASP.NET Core API.
 * - Keeps a small "database" in localStorage so bookings / matches survive reloads.
 * - Every handler documents the endpoint it stands in for. Delete this folder once the real
 *   backend is live (config.USE_MOCKS = false).
 */
import {
  LEVELS, levelOf, LOCATIONS, COURTS, PLAYERS, BADGES, ACCOUNTS, PROGRAMS, COACHES, ACADEMY_STATS,
  PRODUCTS, PROMO_CODES, SHIPPING, NOTIFICATIONS, OFFERS, seedMatches, seedTournaments, dayOffset, toISODate,
} from "./data.js";

const DB_KEY = "py.mockdb.v1";

/* ---------- utils ---------- */
const toMin = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
const toHHMM = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const uid = (p) => `${p}-${Math.random().toString(36).slice(2, 8)}`;
const ok = (body, status = 200) => ({ status, body });
const fail = (status, code, detail) => ({ status, body: { status, code, title: code, detail } });

function rng(seedStr) {
  let h = 2166136261;
  for (const c of seedStr) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}

/* ---------- pricing ---------- */
export function priceFor(location, start, duration) {
  let total = 0;
  for (let m = toMin(start); m < toMin(start) + duration; m += 30) {
    const rate = Math.floor(m / 60) % 24 >= location.peakFrom ? location.peakPrice : location.offPeakPrice;
    total += rate / 2;
  }
  return total;
}

/* ---------- database ---------- */
function seedBookings() {
  const list = [];
  for (let d = -7; d <= 6; d++) {
    const date = dayOffset(d);
    for (const court of COURTS) {
      const loc = LOCATIONS.find((l) => l.id === court.locationId);
      const r = rng(court.id + date);
      let cursor = loc.openFrom * 60 + Math.floor(r() * 4) * 30;
      while (cursor < loc.openUntil * 60 - 60) {
        const duration = r() > 0.5 ? 90 : 60;
        if (r() > 0.45 && cursor + duration <= loc.openUntil * 60) {
          const others = PLAYERS.filter((p) => p.id !== "p-me"); // demo user starts with only their own bookings
          const player = others[Math.floor(r() * others.length)];
          const start = toHHMM(cursor);
          const method = ["card", "wallet", "venue"][Math.floor(r() * 3)];
          list.push({
            id: `bk-${court.id}-${date}-${start}`, code: `PY-${Math.floor(r() * 9000 + 1000)}`, source: "seed",
            courtId: court.id, locationId: loc.id, date, start, duration, playerId: player.id,
            price: priceFor(loc, start, duration), paymentMethod: method,
            paymentStatus: method === "venue" && d >= 0 ? "unpaid" : "paid",
            status: d < 0 ? "completed" : "confirmed", createdAt: dayOffset(Math.min(d, 0) - 1),
          });
        }
        cursor += duration + Math.floor(r() * 3) * 30;
      }
    }
  }
  return list;
}

function freshDb() {
  return {
    seededOn: dayOffset(0),
    bookings: seedBookings(),
    matches: seedMatches(),
    tournaments: seedTournaments(),
    coupons: { "p-me": 34 },
    orders: [],
    stock: {},
    trials: [],
    courts: COURTS.map((c) => ({ ...c })),
  };
}

function loadDb() {
  try {
    const db = JSON.parse(localStorage.getItem(DB_KEY));
    if (!db) return freshDb();
    if (db.seededOn !== dayOffset(0)) {
      // New day: regenerate relative-date seed data, keep everything the user created.
      const fresh = freshDb();
      fresh.bookings.push(...db.bookings.filter((b) => b.source === "app"));
      fresh.matches.push(...db.matches.filter((m) => m.source === "app"));
      fresh.coupons = db.coupons;
      fresh.orders = db.orders;
      fresh.stock = db.stock || {};
      fresh.courts = db.courts;
      return fresh;
    }
    return db;
  } catch { return freshDb(); }
}

let db = loadDb();
db.stock ||= {};
db.orders = (db.orders || []).filter((o) => Array.isArray(o.lines));
const save = () => localStorage.setItem(DB_KEY, JSON.stringify(db));
save();
export const resetMockDb = () => { db = freshDb(); save(); };

/* ---------- DTO builders ---------- */
const playerById = (id) => PLAYERS.find((p) => p.id === id);
const locationById = (id) => LOCATIONS.find((l) => l.id === id);
const courtById = (id) => db.courts.find((c) => c.id === id);

function playerSummary(p) {
  if (!p) return null;
  return { id: p.id, name: p.name, nameAr: p.nameAr, points: p.points, level: levelOf(p.points), side: p.side, hand: p.hand };
}

function matchDto(m) {
  const loc = locationById(m.locationId);
  const court = courtById(m.courtId);
  return {
    ...m,
    end: toHHMM(toMin(m.start) + m.duration),
    location: { id: loc.id, name: loc.name, nameAr: loc.nameAr, area: loc.area, areaAr: loc.areaAr },
    court: court && { id: court.id, name: court.name, nameAr: court.nameAr },
    players: m.players.map((s) => ({ ...s, player: playerSummary(playerById(s.playerId)) })),
    spotsLeft: m.maxPlayers - m.players.length,
  };
}

function teamDto(t) {
  return { id: t.id, players: t.players.map((id) => playerSummary(playerById(id))) };
}

function tournamentDto(t, full = false) {
  const loc = locationById(t.locationId);
  const base = {
    id: t.id, name: t.name, nameAr: t.nameAr, level: t.level, status: t.status, startsAt: t.startsAt, endsAt: t.endsAt,
    registrationDeadline: t.registrationDeadline, registrationOpensAt: t.registrationOpensAt, maxTeams: t.maxTeams,
    teamsCount: t.teams.length, entryFeePerTeam: t.entryFeePerTeam, format: t.format, prize: t.prize,
    location: { id: loc.id, name: loc.name, nameAr: loc.nameAr },
    champion: t.championTeamId ? teamDto(t.teams.find((x) => x.id === t.championTeamId)) : null,
  };
  if (!full) return base;
  return {
    ...base,
    teams: t.teams.map(teamDto),
    groups: t.groups?.map((g) => ({ ...g, standings: g.standings.map((s) => ({ ...s, team: teamDto(t.teams.find((x) => x.id === s.teamId)) })) })) || [],
    knockout: t.knockout?.map((r) => ({ ...r, matches: r.matches.map((m) => ({ ...m, teamA: teamDto(t.teams.find((x) => x.id === m.a)), teamB: teamDto(t.teams.find((x) => x.id === m.b)) })) })) || [],
  };
}

function bookingDto(b) {
  const loc = locationById(b.locationId);
  const court = courtById(b.courtId);
  return { ...b, end: toHHMM(toMin(b.start) + b.duration), location: { id: loc.id, name: loc.name, nameAr: loc.nameAr }, court: { id: court.id, name: court.name, nameAr: court.nameAr }, player: playerSummary(playerById(b.playerId)) };
}

function userDto(account) {
  const p = account.playerId ? playerById(account.playerId) : null;
  return {
    id: account.userId, email: account.email, role: account.role, phone: account.phone, playerId: account.playerId,
    name: p?.name || account.name, nameAr: p?.nameAr || account.nameAr,
    points: p?.points ?? null, level: p ? levelOf(p.points) : null, coupons: db.coupons[account.playerId] ?? 0,
  };
}

/* ---------- availability ---------- */
function isFree(courtId, date, startMin, duration, ignoreId) {
  return !db.bookings.some((b) =>
    b.courtId === courtId && b.date === date && b.status !== "cancelled" && b.id !== ignoreId &&
    toMin(b.start) < startMin + duration && startMin < toMin(b.start) + b.duration
  );
}

function availability({ locationId, date, duration = "90" }) {
  const loc = locationById(locationId);
  if (!loc) return fail(404, "not_found", "Location not found");
  const dur = Number(duration);
  const now = new Date();
  const isToday = date === toISODate(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const courts = db.courts.filter((c) => c.locationId === locationId && c.active).map((court) => {
    const slots = [];
    for (let m = loc.openFrom * 60; m + dur <= loc.openUntil * 60; m += 30) {
      const start = toHHMM(m);
      const past = isToday && m <= nowMin;
      slots.push({ start, end: toHHMM(m + dur), price: priceFor(loc, start, dur), peak: Math.floor(m / 60) >= loc.peakFrom, available: !past && isFree(court.id, date, m, dur) });
    }
    return { court: { id: court.id, name: court.name, nameAr: court.nameAr, panoramic: court.panoramic }, slots };
  });
  return ok({ location: loc, date, duration: dur, courts });
}

/* ---------- routes ---------- */
const requireUser = (user) => (user ? null : fail(401, "auth_required", "Sign in required"));
const requireAdmin = (user) => (user?.role === "admin" ? null : fail(403, "forbidden", "Admin only"));

/* ---- Shop helpers ---- */
const ORDER_STATUSES = ["placed", "confirmed", "shipped", "ready", "delivered", "cancelled"];
const stockOf = (id) => db.stock[id] ?? PRODUCTS.find((p) => p.id === id)?.stock ?? 0;
const productDto = (p) => ({ ...p, stock: stockOf(p.id) });
function priceOrder(lines, method, promoCode) {
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  let shipping = method === "pickup" || subtotal >= SHIPPING.freeOver ? 0 : SHIPPING.fee;
  let discount = 0, promo = null;
  if (promoCode) {
    const code = String(promoCode).trim().toUpperCase();
    const p = PROMO_CODES[code];
    if (!p) return { error: fail(404, "invalid_promo", "This code is not valid") };
    if (p.minSubtotal && subtotal < p.minSubtotal) return { error: fail(422, "promo_min", `Minimum order ${p.minSubtotal}`) };
    if (p.type === "percent") discount = Math.round(subtotal * p.value / 100);
    if (p.type === "fixed") discount = Math.min(p.value, subtotal);
    if (p.type === "shipping") shipping = 0;
    promo = code;
  }
  return { subtotal, discount, shipping, total: subtotal - discount + shipping, promo };
}
const orderDto = (o) => ({
  ...o,
  fulfillment: o.fulfillment.method === "pickup"
    ? { ...o.fulfillment, location: (({ id, name, nameAr, area, areaAr }) => ({ id, name, nameAr, area, areaAr }))(locationById(o.fulfillment.locationId)) }
    : o.fulfillment,
});

const routes = [
  // ---- Auth ----
  ["POST", "/auth/login", ({ body }) => {
    const acc = ACCOUNTS.find((a) => a.email === String(body?.email || "").trim().toLowerCase());
    if (!acc || String(body?.password || "").length < 6) return fail(401, "invalid_credentials", "Invalid email or password");
    return ok({ token: `mock.${acc.userId}`, user: userDto(acc) });
  }],
  ["POST", "/auth/register", ({ body }) => {
    if (!body?.email || !body?.name || String(body.password || "").length < 6) return fail(400, "validation", "Missing fields");
    const acc = ACCOUNTS[0];
    return ok({ token: `mock.${acc.userId}`, user: { ...userDto(acc), name: body.name, nameAr: body.name, email: body.email } }, 201);
  }],
  ["GET", "/auth/me", ({ user }) => requireUser(user) || ok(user)],

  // ---- Locations & booking ----
  ["GET", "/locations", () => ok(LOCATIONS.map((l) => ({ ...l, courtsList: db.courts.filter((c) => c.locationId === l.id) })))],
  ["GET", "/locations/:id", ({ params }) => { const l = locationById(params.id); return l ? ok(l) : fail(404, "not_found", "Location not found"); }],
  ["GET", "/courts/availability", ({ query }) => availability(query)],
  ["POST", "/bookings", ({ body, user }) => {
    const denied = requireUser(user); if (denied) return denied;
    const court = courtById(body.courtId);
    if (!court) return fail(404, "not_found", "Court not found");
    const loc = locationById(court.locationId);
    if (!isFree(court.id, body.date, toMin(body.start), Number(body.duration))) return fail(409, "slot_taken", "This slot was just booked. Pick another time.");
    const booking = {
      id: uid("bk"), code: `PY-${Math.floor(Math.random() * 9000 + 1000)}`, source: "app",
      courtId: court.id, locationId: loc.id, date: body.date, start: body.start, duration: Number(body.duration),
      playerId: user.playerId, price: priceFor(loc, body.start, Number(body.duration)),
      paymentMethod: body.paymentMethod, paymentStatus: body.paymentMethod === "venue" ? "unpaid" : "paid",
      status: "confirmed", createdAt: new Date().toISOString(),
    };
    db.bookings.push(booking);
    if (body.openMatch) {
      db.matches.push({
        id: uid("m"), source: "app", bookingId: booking.id, date: booking.date, start: booking.start, duration: booking.duration,
        locationId: loc.id, courtId: court.id, level: body.openMatch.level || user.level || "D", type: body.openMatch.type || "friendly",
        maxPlayers: 4, hostId: user.playerId, players: [{ playerId: user.playerId, team: "A" }],
        pricePerPlayer: Math.round(booking.price / 4), status: "open",
      });
    }
    save();
    return ok(bookingDto(booking), 201);
  }],
  ["GET", "/bookings/me", ({ user }) => requireUser(user) || ok(db.bookings.filter((b) => b.playerId === user.playerId).sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start)).map(bookingDto))],
  ["POST", "/bookings/:id/cancel", ({ params, user }) => {
    const denied = requireUser(user); if (denied) return denied;
    const b = db.bookings.find((x) => x.id === params.id && (x.playerId === user.playerId || user.role === "admin"));
    if (!b) return fail(404, "not_found", "Booking not found");
    const hoursLeft = (new Date(`${b.date}T${b.start}`) - new Date()) / 36e5;
    if (hoursLeft < 24 && user.role !== "admin") return fail(422, "too_late", "Bookings can be cancelled up to 24 hours before start.");
    b.status = "cancelled";
    b.paymentStatus = b.paymentStatus === "paid" ? "refunded" : b.paymentStatus;
    save();
    return ok(bookingDto(b));
  }],

  // ---- Open matches ----
  ["GET", "/matches", ({ query }) => {
    let list = db.matches;
    if (query.level) list = list.filter((m) => m.level === query.level);
    if (query.status) list = list.filter((m) => m.status === query.status);
    if (query.locationId) list = list.filter((m) => m.locationId === query.locationId);
    if (query.playerId) list = list.filter((m) => m.players.some((p) => p.playerId === query.playerId));
    list = [...list].sort((a, b) => {
      const done = (x) => (x.status === "completed" ? 1 : 0);
      return done(a) - done(b) || (done(a) ? (b.date + b.start).localeCompare(a.date + a.start) : (a.date + a.start).localeCompare(b.date + b.start));
    });
    return ok(list.map(matchDto));
  }],
  ["GET", "/matches/:id", ({ params }) => { const m = db.matches.find((x) => x.id === params.id); return m ? ok(matchDto(m)) : fail(404, "not_found", "Match not found"); }],
  ["POST", "/matches", ({ body, user }) => {
    const denied = requireUser(user); if (denied) return denied;
    const court = courtById(body.courtId);
    if (!court) return fail(400, "validation", "Pick a court");
    if (!isFree(court.id, body.date, toMin(body.start), Number(body.duration))) return fail(409, "slot_taken", "Court is not available at this time.");
    const loc = locationById(court.locationId);
    const price = priceFor(loc, body.start, Number(body.duration));
    const booking = { id: uid("bk"), code: `PY-${Math.floor(Math.random() * 9000 + 1000)}`, source: "app", courtId: court.id, locationId: loc.id, date: body.date, start: body.start, duration: Number(body.duration), playerId: user.playerId, price, paymentMethod: "split", paymentStatus: "unpaid", status: "confirmed", createdAt: new Date().toISOString() };
    db.bookings.push(booking);
    const m = { id: uid("m"), source: "app", bookingId: booking.id, date: body.date, start: body.start, duration: Number(body.duration), locationId: loc.id, courtId: court.id, level: body.level, type: body.type, maxPlayers: 4, hostId: user.playerId, players: [{ playerId: user.playerId, team: "A" }], pricePerPlayer: Math.round(price / 4), status: "open", notes: body.notes };
    db.matches.push(m);
    save();
    return ok(matchDto(m), 201);
  }],
  ["POST", "/matches/:id/join", ({ params, user, body }) => {
    const denied = requireUser(user); if (denied) return denied;
    const m = db.matches.find((x) => x.id === params.id);
    if (!m) return fail(404, "not_found", "Match not found");
    if (m.players.some((p) => p.playerId === user.playerId)) return fail(409, "already_joined", "You are already in this match");
    if (m.players.length >= m.maxPlayers) return fail(409, "match_full", "This match is full");
    const countA = m.players.filter((p) => p.team === "A").length;
    m.players.push({ playerId: user.playerId, team: body?.team || (countA < 2 ? "A" : "B") });
    if (m.players.length >= m.maxPlayers) m.status = "confirmed";
    save();
    return ok(matchDto(m));
  }],
  ["POST", "/matches/:id/leave", ({ params, user }) => {
    const denied = requireUser(user); if (denied) return denied;
    const m = db.matches.find((x) => x.id === params.id);
    if (!m) return fail(404, "not_found", "Match not found");
    if (m.hostId === user.playerId) return fail(422, "host_cannot_leave", "The host can cancel the match instead of leaving");
    m.players = m.players.filter((p) => p.playerId !== user.playerId);
    if (m.status === "confirmed") m.status = "open";
    save();
    return ok(matchDto(m));
  }],

  // ---- Tournaments ----
  ["GET", "/tournaments", ({ query }) => {
    const order = { registration_open: 0, ongoing: 1, upcoming: 2, completed: 3 };
    let list = db.tournaments;
    if (query.level) list = list.filter((t) => t.level === query.level);
    if (query.status) list = list.filter((t) => t.status === query.status);
    return ok([...list].sort((a, b) => order[a.status] - order[b.status] || b.startsAt.localeCompare(a.startsAt)).map((t) => tournamentDto(t)));
  }],
  ["GET", "/tournaments/:id", ({ params }) => { const t = db.tournaments.find((x) => x.id === params.id); return t ? ok(tournamentDto(t, true)) : fail(404, "not_found", "Tournament not found"); }],
  ["POST", "/tournaments/:id/register", ({ params, body, user }) => {
    const denied = requireUser(user); if (denied) return denied;
    const t = db.tournaments.find((x) => x.id === params.id);
    if (!t) return fail(404, "not_found", "Tournament not found");
    if (t.status !== "registration_open") return fail(422, "registration_closed", "Registration is closed");
    if (t.teams.length >= t.maxTeams) return fail(409, "full", "Tournament is full");
    if (t.teams.some((x) => x.players.includes(user.playerId))) return fail(409, "already_registered", "You are already registered");
    const partner = playerById(body?.partnerId);
    if (!partner) return fail(400, "validation", "Pick a partner");
    if (t.teams.some((x) => x.players.includes(partner.id))) return fail(409, "partner_registered", "Your partner is already in another team");
    const me = playerById(user.playerId);
    const avg = (me.points + partner.points) / 2;
    const cap = LEVELS.find((l) => l.code === t.level);
    if (cap.max !== null && avg > cap.max) return fail(422, "level_cap", "Your team's average points are above this tournament's cap");
    t.teams.push({ id: uid("tm"), players: [user.playerId, partner.id] });
    db.coupons[user.playerId] = (db.coupons[user.playerId] || 0) + cap.rewards.regCoupons;
    save();
    return ok(tournamentDto(t, true), 201);
  }],

  // ---- Rankings & players ----
  ["GET", "/rankings/levels", () => ok(LEVELS)],
  ["GET", "/rankings", ({ query }) => {
    let list = [...PLAYERS].sort((a, b) => b.points - a.points);
    let rank = 0, prev = null;
    list = list.map((p, i) => { if (p.points !== prev) { rank = i + 1; prev = p.points; } const r = rng(p.id)(); return { ...playerSummary(p), rank, movement: r > 0.7 ? Math.ceil(r * 3) : r < 0.2 ? -1 : 0 }; });
    if (query.level) list = list.filter((p) => p.level === query.level);
    if (query.side) list = list.filter((p) => p.side === query.side);
    if (query.hand) list = list.filter((p) => p.hand === query.hand);
    if (query.q) list = list.filter((p) => (p.name + " " + p.nameAr).toLowerCase().includes(query.q.toLowerCase()));
    return ok(list);
  }],
  ["GET", "/players", ({ query }) => ok(PLAYERS.filter((p) => !query.q || (p.name + " " + p.nameAr).toLowerCase().includes(query.q.toLowerCase())).slice(0, 10).map(playerSummary))],
  ["GET", "/players/:id", ({ params }) => {
    const p = playerById(params.id);
    if (!p) return fail(404, "not_found", "Player not found");
    const matches = db.matches.filter((m) => m.players.some((x) => x.playerId === p.id));
    const done = matches.filter((m) => m.status === "completed");
    const wins = done.filter((m) => m.result?.winner === m.players.find((x) => x.playerId === p.id).team).length;
    const r = rng(p.id);
    const history = Array.from({ length: 6 }, (_, i) => Math.max(0, Math.round(p.points * (0.4 + (i / 5) * 0.6) - r() * 40)));
    history[5] = p.points;
    const extraPlayed = Math.floor(r() * 30) + 5;
    const extraWins = Math.floor(extraPlayed * (0.35 + r() * 0.3));
    const sorted = [...PLAYERS].sort((a, b) => b.points - a.points);
    return ok({
      ...playerSummary(p),
      rank: sorted.findIndex((x) => x.points === p.points) + 1,
      stats: { played: done.length + extraPlayed, wins: wins + extraWins, tournaments: db.tournaments.filter((t) => t.teams.some((x) => x.players.includes(p.id))).length },
      pointsHistory: history,
      badges: BADGES.filter((_, i) => r() > 0.35 || i === 0),
      upcomingMatches: matches.filter((m) => m.status !== "completed").map(matchDto),
      recentMatches: done.map(matchDto),
    });
  }],

  // ---- Academy ----
  ["GET", "/academy/stats", () => ok(ACADEMY_STATS)],
  ["GET", "/academy/programs", () => ok(PROGRAMS)],
  ["GET", "/academy/coaches", () => ok(COACHES.map((c) => ({ ...c, locations: c.locations.map((id) => { const l = locationById(id); return { id, name: l.name, nameAr: l.nameAr }; }) })))],
  ["POST", "/academy/trials", ({ body }) => {
    if (!body?.name || !body?.phone) return fail(400, "validation", "Name and phone are required");
    const trial = { id: uid("tr"), ...body, createdAt: new Date().toISOString() };
    db.trials.push(trial); save();
    return ok(trial, 201);
  }],

  // ---- Shop ----
  ["GET", "/shop/products", () => ok(PRODUCTS.map(productDto))],
  ["GET", "/shop/products/:id", ({ params }) => {
    const p = PRODUCTS.find((x) => x.id === params.id);
    if (!p) return fail(404, "not_found", "Product not found");
    const related = PRODUCTS.filter((x) => x.id !== p.id && x.category === p.category)
      .concat(PRODUCTS.filter((x) => x.category !== p.category).sort((a, b) => b.sold - a.sold))
      .slice(0, 8).map(productDto);
    return ok({ ...productDto(p), related });
  }],
  ["POST", "/shop/promo", ({ body }) => {
    const code = String(body?.code || "").trim().toUpperCase();
    const promo = PROMO_CODES[code];
    if (!promo) return fail(404, "invalid_promo", "This code is not valid");
    if (promo.minSubtotal && (body.subtotal || 0) < promo.minSubtotal) return fail(422, "promo_min", `Minimum order ${promo.minSubtotal}`);
    return ok({ code, ...promo });
  }],
  ["POST", "/shop/orders", ({ body, user }) => {
    const items = Array.isArray(body?.items) ? body.items : [];
    if (!items.length) return fail(400, "validation", "Cart is empty");
    if (!body.contact?.name || !body.contact?.phone) return fail(400, "validation", "Name and phone are required");
    const method = body.fulfillment?.method === "pickup" ? "pickup" : "delivery";
    if (method === "delivery" && (!body.fulfillment.area || !body.fulfillment.address)) return fail(400, "validation", "Delivery address is required");
    if (method === "pickup" && !locationById(body.fulfillment.locationId)) return fail(400, "validation", "Choose a pickup location");

    const lines = [];
    for (const it of items) {
      const p = PRODUCTS.find((x) => x.id === it.productId);
      if (!p) return fail(404, "not_found", "Product not found");
      const qty = Math.max(1, Math.min(10, Number(it.qty) || 1));
      if (stockOf(p.id) < qty) return fail(409, "out_of_stock", `${p.name} is out of stock`);
      lines.push({ productId: p.id, name: p.name, nameAr: p.nameAr, image: p.images[0], option: it.option || null, qty, price: p.price, coupons: p.coupons });
    }
    const totals = priceOrder(lines, method, body.promo);
    if (totals.error) return totals.error;

    const payment = ["cod", "card", "instapay", "coupons"].includes(body.payment) ? body.payment : "cod";
    if (payment === "coupons") {
      const denied = requireUser(user); if (denied) return denied;
      const need = lines.reduce((s, l) => s + l.coupons * l.qty, 0);
      const bal = db.coupons[user.playerId] || 0;
      if (bal < need) return fail(422, "insufficient_coupons", "Not enough coupons");
      db.coupons[user.playerId] = bal - need;
      totals.couponsUsed = need;
    }
    lines.forEach((l) => { db.stock[l.productId] = stockOf(l.productId) - l.qty; });
    const order = {
      id: uid("ord"), number: `PY-${String(1000 + db.orders.length + 1).padStart(5, "0")}`,
      userId: user?.id || null, playerId: user?.playerId || null,
      lines, totals, payment, paid: payment === "card" || payment === "coupons",
      fulfillment: method === "pickup"
        ? { method, locationId: body.fulfillment.locationId }
        : { method, area: body.fulfillment.area, address: body.fulfillment.address, notes: body.fulfillment.notes || "" },
      contact: { name: body.contact.name, phone: body.contact.phone, email: body.contact.email || "" },
      status: "placed", history: [{ status: "placed", at: new Date().toISOString() }], createdAt: new Date().toISOString(),
    };
    db.orders.push(order); save();
    return ok({ order: orderDto(order), coupons: user ? db.coupons[user.playerId] || 0 : undefined }, 201);
  }],
  ["GET", "/shop/orders", ({ user }) => requireUser(user) || ok(db.orders.filter((o) => o.userId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(orderDto))],
  ["GET", "/shop/orders/:id", ({ params }) => {
    // Anyone with the order id can see it (it is unguessable): guests land here after checkout.
    const o = db.orders.find((x) => x.id === params.id);
    return o ? ok(orderDto(o)) : fail(404, "not_found", "Order not found");
  }],
  ["GET", "/admin/orders", ({ user }) => requireAdmin(user) || ok([...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(orderDto))],
  ["PATCH", "/admin/orders/:id", ({ user, params, body }) => {
    const denied = requireAdmin(user); if (denied) return denied;
    const o = db.orders.find((x) => x.id === params.id);
    if (!o) return fail(404, "not_found", "Order not found");
    if (!ORDER_STATUSES.includes(body?.status)) return fail(400, "validation", "Unknown status");
    if (o.status === "cancelled") return fail(409, "conflict", "Order is cancelled");
    if (body.status === "cancelled") o.lines.forEach((l) => { db.stock[l.productId] = stockOf(l.productId) + l.qty; });
    o.status = body.status;
    if (body.status === "delivered" && o.payment === "cod") o.paid = true;
    o.history.push({ status: body.status, at: new Date().toISOString() });
    save();
    return ok(orderDto(o));
  }],

  ["GET", "/notifications", ({ user }) => requireUser(user) || ok(NOTIFICATIONS)],
  ["GET", "/offers", () => ok(OFFERS)],

  // ---- Admin ----
  ["GET", "/admin/dashboard", ({ user }) => {
    const denied = requireAdmin(user); if (denied) return denied;
    const today = dayOffset(0);
    const active = db.bookings.filter((b) => b.status !== "cancelled");
    const todays = active.filter((b) => b.date === today);
    const weekDates = Array.from({ length: 7 }, (_, i) => dayOffset(i - 6));
    const revenueByDay = weekDates.map((d) => ({ date: d, revenue: active.filter((b) => b.date === d).reduce((s, b) => s + b.price, 0) }));
    const openMinutes = db.courts.reduce((s, c) => { const l = locationById(c.locationId); return s + (l.openUntil - l.openFrom) * 60; }, 0);
    const bookedMinutes = todays.reduce((s, b) => s + b.duration, 0);
    const hours = Array.from({ length: 16 }, (_, i) => i + 8);
    const heatmap = LOCATIONS.map((l) => ({
      location: { id: l.id, name: l.name, nameAr: l.nameAr },
      hours: hours.map((h) => {
        const courts = db.courts.filter((c) => c.locationId === l.id);
        const busy = courts.filter((c) => !isFree(c.id, today, h * 60, 60)).length;
        return { hour: h, ratio: h < l.openFrom ? null : busy / courts.length };
      }),
    }));
    return ok({
      today: { bookings: todays.length, revenue: todays.reduce((s, b) => s + b.price, 0), utilization: Math.round((bookedMinutes / openMinutes) * 100), unpaid: todays.filter((b) => b.paymentStatus === "unpaid").length },
      players: { total: PLAYERS.length, newThisWeek: 4 },
      openMatches: db.matches.filter((m) => m.status === "open").length,
      upcomingTournaments: db.tournaments.filter((t) => t.status !== "completed").length,
      revenueByDay, heatmap,
      upcoming: active.filter((b) => b.date === today && toMin(b.start) >= new Date().getHours() * 60).sort((a, b) => a.start.localeCompare(b.start)).slice(0, 8).map(bookingDto),
    });
  }],
  ["GET", "/admin/bookings", ({ user, query }) => {
    const denied = requireAdmin(user); if (denied) return denied;
    let list = db.bookings;
    if (query.date) list = list.filter((b) => b.date === query.date);
    if (query.locationId) list = list.filter((b) => b.locationId === query.locationId);
    if (query.status) list = list.filter((b) => b.status === query.status);
    return ok([...list].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).map(bookingDto));
  }],
  ["PATCH", "/admin/bookings/:id", ({ user, params, body }) => {
    const denied = requireAdmin(user); if (denied) return denied;
    const b = db.bookings.find((x) => x.id === params.id);
    if (!b) return fail(404, "not_found", "Booking not found");
    Object.assign(b, body); save();
    return ok(bookingDto(b));
  }],
  ["GET", "/admin/courts", ({ user }) => requireAdmin(user) || ok(LOCATIONS.map((l) => ({ ...l, courtsList: db.courts.filter((c) => c.locationId === l.id) })))],
  ["PUT", "/admin/courts/:id", ({ user, params, body }) => {
    const denied = requireAdmin(user); if (denied) return denied;
    const c = courtById(params.id);
    if (!c) return fail(404, "not_found", "Court not found");
    Object.assign(c, body); save();
    return ok(c);
  }],
  ["GET", "/admin/players", ({ user }) => requireAdmin(user) || ok([...PLAYERS].sort((a, b) => b.points - a.points).map((p) => ({ ...playerSummary(p), coupons: db.coupons[p.id] ?? 0, bookings: db.bookings.filter((b) => b.playerId === p.id).length })))],
  ["GET", "/admin/tournaments", ({ user }) => requireAdmin(user) || ok(db.tournaments.map((t) => tournamentDto(t)))],
  ["POST", "/admin/tournaments", ({ user, body }) => {
    const denied = requireAdmin(user); if (denied) return denied;
    const t = { id: uid("t"), teams: [], status: "upcoming", format: "groups_knockout", prize: {}, ...body };
    db.tournaments.push(t); save();
    return ok(tournamentDto(t), 201);
  }],
].map(([method, path, handler]) => {
  const keys = [];
  const re = new RegExp("^" + path.replace(/:(\w+)/g, (_, k) => (keys.push(k), "([^/]+)")) + "$");
  return { method, re, keys, handler };
});

export function handleMock(method, url, body, sessionUser) {
  const [path, qs = ""] = url.split("?");
  const query = Object.fromEntries(new URLSearchParams(qs));
  // Re-resolve the user from the mock "token" so coupons/points are always fresh.
  const acc = sessionUser && ACCOUNTS.find((a) => a.userId === sessionUser.id);
  const user = acc ? { ...userDto(acc), name: sessionUser.name, nameAr: sessionUser.nameAr } : null;
  for (const r of routes) {
    if (r.method !== method) continue;
    const m = path.match(r.re);
    if (!m) continue;
    const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
    try { return r.handler({ params, query, body, user }); }
    catch (e) { console.error(e); return fail(500, "server_error", e.message); }
  }
  return fail(404, "not_found", `No mock for ${method} ${path}`);
}
