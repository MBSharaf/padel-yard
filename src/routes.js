/**
 * Route table. Pages are lazy-loaded (code-splitting), like React.lazy().
 *   auth: true  -> requires sign-in
 *   admin: true -> requires admin role
 */
export const routes = [
  { path: "/", load: () => import("./pages/Home.js") },
  { path: "/book", load: () => import("./pages/Booking.js") },
  { path: "/matches", load: () => import("./pages/Matches.js") },
  { path: "/matches/new", load: () => import("./pages/CreateMatch.js"), auth: true },
  { path: "/matches/:id", load: () => import("./pages/MatchDetail.js") },
  { path: "/tournaments", load: () => import("./pages/Tournaments.js") },
  { path: "/tournaments/:id", load: () => import("./pages/TournamentDetail.js") },
  { path: "/rankings", load: () => import("./pages/Rankings.js") },
  { path: "/rankings/rules", load: () => import("./pages/RankingRules.js") },
  { path: "/players/:id", load: () => import("./pages/Profile.js") },
  { path: "/academy", load: () => import("./pages/Academy.js") },
  { path: "/shop", load: () => import("./pages/Shop.js") },
  { path: "/shop/:id", load: () => import("./pages/Product.js") },
  { path: "/checkout", load: () => import("./pages/Checkout.js") },
  { path: "/orders", load: () => import("./pages/Orders.js"), auth: true },
  { path: "/orders/:id", load: () => import("./pages/Order.js") },
  { path: "/offers", load: () => import("./pages/Offers.js") },
  { path: "/more", load: () => import("./pages/More.js") },
  { path: "/profile", load: () => import("./pages/Profile.js"), auth: true },
  { path: "/sign-in", load: () => import("./pages/SignIn.js") },
  { path: "/sign-up", load: () => import("./pages/SignUp.js") },
  { path: "/admin", load: () => import("./pages/admin/Dashboard.js"), admin: true },
  { path: "/admin/bookings", load: () => import("./pages/admin/Bookings.js"), admin: true },
  { path: "/admin/courts", load: () => import("./pages/admin/Courts.js"), admin: true },
  { path: "/admin/players", load: () => import("./pages/admin/Players.js"), admin: true },
  { path: "/admin/orders", load: () => import("./pages/admin/Orders.js"), admin: true },
  { path: "/admin/tournaments", load: () => import("./pages/admin/Tournaments.js"), admin: true },
  { path: "/404", load: () => import("./pages/NotFound.js") },
];
