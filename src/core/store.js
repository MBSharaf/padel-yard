/**
 * Minimal global UI store (Redux/Zustand-like).
 * Holds only client state: language + auth session. All business data (bookings, matches…)
 * lives behind the API layer (src/services) — exactly like it will with ASP.NET Core.
 *
 * React migration: replace with Zustand (`create((set) => ...)`) or Context + useReducer;
 * the state shape and action names stay the same.
 */
const PERSIST_KEY = "py.ui.v1";

function load() {
  try { return JSON.parse(localStorage.getItem(PERSIST_KEY)) || {}; } catch { return {}; }
}

let state = {
  lang: "ar",
  auth: null, // { token, user: { id, name, role, ... } }
  ...load(),
};
const listeners = new Set();

export const store = {
  getState: () => state,
  setState(patch) {
    const next = typeof patch === "function" ? patch(state) : patch;
    state = { ...state, ...next };
    localStorage.setItem(PERSIST_KEY, JSON.stringify({ lang: state.lang, auth: state.auth }));
    listeners.forEach((l) => l(state));
  },
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};

export const actions = {
  setLang: (lang) => store.setState({ lang }),
  signIn: (auth) => store.setState({ auth }),
  signOut: () => store.setState({ auth: null }),
  updateUser: (user) => store.setState((s) => ({ auth: s.auth ? { ...s.auth, user: { ...s.auth.user, ...user } } : s.auth })),
};

export const selectors = {
  user: () => state.auth?.user || null,
  token: () => state.auth?.token || null,
  isAuthed: () => Boolean(state.auth),
  isAdmin: () => state.auth?.user?.role === "admin",
};
