/**
 * Domain services — the ONLY place the UI gets data from.
 * Each function = one ASP.NET Core endpoint (see docs/API_CONTRACT.md).
 * React migration: wrap these in React Query hooks, e.g.
 *   const { data } = useQuery(["matches", filters], () => matchesApi.list(filters))
 */
import { http } from "./http.js";

export const authApi = {
  login: (email, password) => http.post("/auth/login", { email, password }),
  register: (payload) => http.post("/auth/register", payload),
  me: () => http.get("/auth/me"),
};

export const locationsApi = {
  list: () => http.get("/locations"),
  get: (id) => http.get(`/locations/${id}`),
};

export const bookingsApi = {
  availability: ({ locationId, date, duration }) => http.get("/courts/availability", { locationId, date, duration }),
  create: (payload) => http.post("/bookings", payload),
  mine: () => http.get("/bookings/me"),
  cancel: (id) => http.post(`/bookings/${id}/cancel`),
};

export const matchesApi = {
  list: (filters) => http.get("/matches", filters),
  get: (id) => http.get(`/matches/${id}`),
  create: (payload) => http.post("/matches", payload),
  join: (id) => http.post(`/matches/${id}/join`),
  leave: (id) => http.post(`/matches/${id}/leave`),
};

export const tournamentsApi = {
  list: (filters) => http.get("/tournaments", filters),
  get: (id) => http.get(`/tournaments/${id}`),
  register: (id, payload) => http.post(`/tournaments/${id}/register`, payload),
};

export const rankingsApi = {
  list: (filters) => http.get("/rankings", filters),
  levels: () => http.get("/rankings/levels"),
};

export const playersApi = {
  get: (id) => http.get(`/players/${id}`),
  search: (q) => http.get("/players", { q }),
};

export const academyApi = {
  stats: () => http.get("/academy/stats"),
  programs: () => http.get("/academy/programs"),
  coaches: () => http.get("/academy/coaches"),
  bookTrial: (payload) => http.post("/academy/trials", payload),
};

export const shopApi = {
  products: () => http.get("/shop/products"),
  product: (id) => http.get(`/shop/products/${id}`),
  promo: (code, subtotal) => http.post("/shop/promo", { code, subtotal }),
  checkout: (payload) => http.post("/shop/orders", payload),
  orders: () => http.get("/shop/orders"),
  order: (id) => http.get(`/shop/orders/${id}`),
  adminOrders: () => http.get("/admin/orders"),
  setOrderStatus: (id, status) => http.patch(`/admin/orders/${id}`, { status }),
};

export const notificationsApi = {
  list: () => http.get("/notifications"),
};

export const adminApi = {
  dashboard: () => http.get("/admin/dashboard"),
  bookings: (filters) => http.get("/admin/bookings", filters),
  updateBooking: (id, patch) => http.patch(`/admin/bookings/${id}`, patch),
  courts: () => http.get("/admin/courts"),
  updateCourt: (id, patch) => http.put(`/admin/courts/${id}`, patch),
  players: (filters) => http.get("/admin/players", filters),
  tournaments: () => http.get("/admin/tournaments"),
  createTournament: (payload) => http.post("/admin/tournaments", payload),
};

export const offersApi = {
  list: () => http.get("/offers"),
};
