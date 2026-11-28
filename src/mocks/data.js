/**
 * Seed data for the mock API.
 * Player / coach / team names are FICTIONAL placeholders — real data comes from SQL Server.
 * Prices marked PLACEHOLDER must be confirmed by Padel Yard before launch.
 * Shapes here = the DTOs the ASP.NET Core API must return (see docs/API_CONTRACT.md).
 */

export const toISODate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const dayOffset = (n) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return toISODate(d);
};

/* ---------- Ranking levels (from the current Padel Yard rules) ---------- */
export const LEVELS = [
  { code: "D", min: 0, max: 999, rewards: { groupWin: 5, quarterFinal: 25, runnerUp: 125, winner: 200, regCoupons: 2, winnerCoupons: 25 } },
  { code: "C", min: 1000, max: 2999, rewards: { groupWin: 10, quarterFinal: 65, runnerUp: 300, winner: 500, regCoupons: 2, winnerCoupons: 25 } },
  { code: "B", min: 3000, max: 5999, rewards: { groupWin: 15, quarterFinal: 85, runnerUp: 600, winner: 1000, regCoupons: 2, winnerCoupons: 25 } },
  { code: "A", min: 6000, max: null, rewards: { groupWin: 20, quarterFinal: 125, runnerUp: 1000, winner: 2000, regCoupons: 2, winnerCoupons: 25 } },
];
export const levelOf = (points) => [...LEVELS].reverse().find((l) => points >= l.min).code;

/* ---------- Locations & courts ---------- */
// PLACEHOLDER pricing: off-peak / peak per hour in EGP, peak starts 17:00.
export const LOCATIONS = [
  { id: "loc-gazaer", name: "Al Gazaer Square", nameAr: "ميدان الجزائر", area: "Maadi", areaAr: "المعادي", courts: 2, openFrom: 8, openUntil: 24, peakFrom: 17, offPeakPrice: 400, peakPrice: 600, amenities: ["parking", "lights", "cafe"], mapsQuery: "Al Gazaer Square Maadi" },
  { id: "loc-capital", name: "Cairo Capital Hub (El-Kornish)", nameAr: "كايرو كابيتال هب (الكورنيش)", area: "Mokattam", areaAr: "المقطم", courts: 2, openFrom: 8, openUntil: 24, peakFrom: 17, offPeakPrice: 400, peakPrice: 600, amenities: ["parking", "lights", "showers", "cafe"], mapsQuery: "Cairo Capital Hub Mokattam" },
  { id: "loc-mils", name: "MILS School", nameAr: "مدرسة المقطم الدولية (MILS)", area: "Mokattam", areaAr: "المقطم", courts: 2, openFrom: 15, openUntil: 24, peakFrom: 18, offPeakPrice: 350, peakPrice: 550, amenities: ["parking", "lights"], mapsQuery: "Mokattam International Language School" },
  { id: "loc-gezira", name: "Al Gezira College", nameAr: "كلية الجزيرة", area: "Mokattam", areaAr: "المقطم", courts: 1, openFrom: 15, openUntil: 24, peakFrom: 18, offPeakPrice: 350, peakPrice: 500, amenities: ["lights"], mapsQuery: "Al Gezira College Mokattam" },
  { id: "loc-msc", name: "Mokattam Sporting Club", nameAr: "نادي المقطم الرياضي", area: "Mokattam", areaAr: "المقطم", courts: 2, openFrom: 8, openUntil: 24, peakFrom: 17, offPeakPrice: 450, peakPrice: 650, amenities: ["parking", "lights", "showers", "cafe", "shop"], mapsQuery: "Mokattam Sporting Club" },
];

export const COURTS = LOCATIONS.flatMap((l) =>
  Array.from({ length: l.courts }, (_, i) => ({
    id: `${l.id}-c${i + 1}`,
    locationId: l.id,
    name: `Court ${i + 1}`,
    nameAr: `ملعب ${i + 1}`,
    panoramic: i === 0,
    indoor: false,
    active: true,
  }))
);

/* ---------- Players (fictional) ---------- */
const P = (id, name, nameAr, points, side, hand, gender = "m") => ({ id, name, nameAr, points, side, hand, gender });
export const PLAYERS = [
  P("p1", "Karim Adel", "كريم عادل", 1180, "flexible", "right"),
  P("p2", "Youssef Hany", "يوسف هاني", 1125, "left", "right"),
  P("p3", "Omar Sherif", "عمر شريف", 640, "flexible", "right"),
  P("p4", "Hassan Mostafa", "حسن مصطفى", 420, "left", "right"),
  P("p5", "Mahmoud Saeed", "محمود سعيد", 390, "right", "right"),
  P("p6", "Ziad Nabil", "زياد نبيل", 310, "left", "left"),
  P("p7", "Ali Hamdy", "علي حمدي", 265, "right", "right"),
  P("p8", "Nour Khaled", "نور خالد", 240, "right", "right", "f"),
  P("p9", "Laila Samir", "ليلى سمير", 225, "left", "right", "f"),
  P("p10", "Seif Ashraf", "سيف أشرف", 210, "right", "right"),
  P("p11", "Mostafa Galal", "مصطفى جلال", 190, "flexible", "right"),
  P("p-me", "Ahmed Mansour", "أحمد منصور", 180, "right", "right"),
  P("p12", "Tarek Fouad", "طارق فؤاد", 150, "left", "right"),
  P("p13", "Hana Wael", "هنا وائل", 120, "right", "left", "f"),
  P("p14", "Adham Ramy", "أدهم رامي", 95, "right", "right"),
  P("p15", "Amr Lotfy", "عمرو لطفي", 80, "flexible", "right"),
  P("p16", "Basel Emad", "باسل عماد", 65, "left", "right"),
  P("p17", "Malak Ehab", "ملك إيهاب", 55, "right", "right", "f"),
  P("p18", "Yassin Fathy", "ياسين فتحي", 40, "left", "right"),
  P("p19", "Marwan Reda", "مروان رضا", 35, "right", "right"),
  P("p20", "Khaled Osama", "خالد أسامة", 20, "right", "left"),
  P("p21", "Farida Magdy", "فريدة مجدي", 15, "left", "right", "f"),
  P("p22", "Hamza Atef", "حمزة عاطف", 10, "flexible", "right"),
];

export const BADGES = [
  { id: "first-match", name: "First Serve", nameAr: "أول ضربة", icon: "racket" },
  { id: "ten-matches", name: "10 Matches", nameAr: "10 ماتشات", icon: "flame" },
  { id: "champion", name: "Champion", nameAr: "بطل", icon: "trophy" },
  { id: "early-bird", name: "Early Bird", nameAr: "صاحي بدري", icon: "sun" },
  { id: "social", name: "Team Player", nameAr: "روح الفريق", icon: "users" },
];

/* ---------- Demo accounts (mock only) ---------- */
export const ACCOUNTS = [
  { email: "player@padelyard.test", userId: "u-me", playerId: "p-me", role: "player", phone: "01000000000", coupons: 34 },
  { email: "admin@padelyard.test", userId: "u-admin", playerId: null, role: "admin", name: "Yard Admin", nameAr: "إدارة بادل يارد", phone: "01000000001" },
];

/* ---------- Open matches ---------- */
export const seedMatches = () => [
  { id: "m1", date: dayOffset(1), start: "18:00", duration: 90, locationId: "loc-msc", courtId: "loc-msc-c1", level: "D", type: "competitive", maxPlayers: 4, hostId: "p6", players: [{ playerId: "p6", team: "A" }, { playerId: "p7", team: "B" }], pricePerPlayer: 170, status: "open" },
  { id: "m2", date: dayOffset(1), start: "20:00", duration: 90, locationId: "loc-gazaer", courtId: "loc-gazaer-c2", level: "C", type: "competitive", maxPlayers: 4, hostId: "p1", players: [{ playerId: "p1", team: "A" }, { playerId: "p2", team: "B" }, { playerId: "p3", team: "A" }], pricePerPlayer: 225, status: "open" },
  { id: "m3", date: dayOffset(2), start: "19:00", duration: 60, locationId: "loc-mils", courtId: "loc-mils-c1", level: "D", type: "friendly", maxPlayers: 4, hostId: "p10", players: [{ playerId: "p10", team: "A" }, { playerId: "p12", team: "A" }, { playerId: "p14", team: "B" }, { playerId: "p15", team: "B" }], pricePerPlayer: 140, status: "confirmed" },
  { id: "m4", date: dayOffset(3), start: "21:00", duration: 90, locationId: "loc-capital", courtId: "loc-capital-c1", level: "D", type: "friendly", maxPlayers: 4, hostId: "p8", players: [{ playerId: "p8", team: "A" }, { playerId: "p9", team: "B" }], pricePerPlayer: 225, status: "open", notes: "Mixed doubles — all welcome", notesAr: "ماتش مختلط — الكل مرحب بيه" },
  { id: "m5", date: dayOffset(4), start: "17:30", duration: 90, locationId: "loc-gezira", courtId: "loc-gezira-c1", level: "C", type: "competitive", maxPlayers: 4, hostId: "p2", players: [{ playerId: "p2", team: "A" }], pricePerPlayer: 190, status: "open" },
  { id: "m6", date: dayOffset(-2), start: "19:00", duration: 90, locationId: "loc-msc", courtId: "loc-msc-c2", level: "D", type: "competitive", maxPlayers: 4, hostId: "p4", players: [{ playerId: "p4", team: "A" }, { playerId: "p5", team: "A" }, { playerId: "p6", team: "B" }, { playerId: "p7", team: "B" }], pricePerPlayer: 170, status: "completed", result: { sets: [[6, 4], [6, 3]], winner: "A" } },
  { id: "m7", date: dayOffset(-5), start: "20:00", duration: 90, locationId: "loc-gazaer", courtId: "loc-gazaer-c1", level: "D", type: "friendly", maxPlayers: 4, hostId: "p-me", players: [{ playerId: "p-me", team: "A" }, { playerId: "p11", team: "A" }, { playerId: "p12", team: "B" }, { playerId: "p13", team: "B" }], pricePerPlayer: 150, status: "completed", result: { sets: [[7, 5], [4, 6], [10, 7]], winner: "A" } },
];

/* ---------- Tournaments ---------- */
const team = (id, a, b) => ({ id, players: [a, b] });
export const seedTournaments = () => [
  {
    id: "t5", name: "PY's Tournament (5th)", nameAr: "بطولة بادل يارد الخامسة", level: "D", status: "registration_open",
    startsAt: `${dayOffset(12)}T19:00`, endsAt: `${dayOffset(13)}T01:00`, registrationDeadline: `${dayOffset(9)}T23:59`,
    locationId: "loc-msc", maxTeams: 12, entryFeePerTeam: 600, format: "groups_knockout",
    prize: { cash: 1000, points: 200, coupons: 25 },
    teams: [team("t5-1", "p4", "p5"), team("t5-2", "p6", "p7"), team("t5-3", "p8", "p9"), team("t5-4", "p10", "p12"), team("t5-5", "p14", "p15"), team("t5-6", "p16", "p18"), team("t5-7", "p19", "p20")],
  },
  {
    id: "t6", name: "Winter Cup — Level C", nameAr: "كأس الشتاء — مستوى C", level: "C", status: "upcoming",
    startsAt: `${dayOffset(26)}T18:00`, endsAt: `${dayOffset(26)}T23:59`, registrationOpensAt: `${dayOffset(5)}T12:00`, registrationDeadline: `${dayOffset(22)}T23:59`,
    locationId: "loc-gazaer", maxTeams: 8, entryFeePerTeam: 800, format: "knockout",
    prize: { cash: 2000, points: 500, coupons: 25 }, teams: [],
  },
  {
    id: "t4", name: "PY's Tournament (4th)", nameAr: "بطولة بادل يارد الرابعة", level: "D", status: "completed",
    startsAt: "2026-10-08T19:00", endsAt: "2026-10-09T01:00", registrationDeadline: "2026-10-07T23:59",
    locationId: "loc-msc", maxTeams: 10, entryFeePerTeam: 600, format: "groups_knockout",
    prize: { cash: 1000, points: 200, coupons: 25 },
    teams: [team("a1", "p7", "p3"), team("a2", "p9", "p8"), team("a3", "p10", "p11"), team("a4", "p14", "p15"), team("a5", "p16", "p17"),
            team("b1", "p12", "p13"), team("b2", "p6", "p5"), team("b3", "p18", "p19"), team("b4", "p20", "p21"), team("b5", "p22", "p-me")],
    groups: [
      { name: "A", court: "Court 1", time: "19:00", standings: [
        { teamId: "a1", w: 4, l: 0, diff: 19, pts: 12 }, { teamId: "a2", w: 3, l: 1, diff: 6, pts: 9 }, { teamId: "a3", w: 2, l: 2, diff: 6, pts: 6 },
        { teamId: "a4", w: 1, l: 3, diff: -9, pts: 3 }, { teamId: "a5", w: 0, l: 4, diff: -22, pts: 0 } ] },
      { name: "B", court: "Court 2", time: "19:00", standings: [
        { teamId: "b1", w: 4, l: 0, diff: 8, pts: 12 }, { teamId: "b2", w: 3, l: 1, diff: 10, pts: 9 }, { teamId: "b5", w: 1, l: 3, diff: -3, pts: 3 },
        { teamId: "b3", w: 1, l: 3, diff: -7, pts: 3 }, { teamId: "b4", w: 1, l: 3, diff: -8, pts: 3 } ] },
    ],
    knockout: [
      { round: "semi", matches: [{ a: "a1", b: "b2", sa: 6, sb: 1 }, { a: "a2", b: "b1", sa: 7, sb: 6 }] },
      { round: "final", matches: [{ a: "a1", b: "a2", sa: 6, sb: 2 }] },
    ],
    championTeamId: "a1",
  },
  {
    id: "t3", name: "PY's Tournament (3rd)", nameAr: "بطولة بادل يارد الثالثة", level: "C", status: "completed",
    startsAt: "2026-10-04T21:00", endsAt: "2026-10-05T02:00", registrationDeadline: "2026-10-04T21:00",
    locationId: "loc-gazaer", maxTeams: 8, entryFeePerTeam: 800, format: "knockout",
    prize: { voucher: "1500 EGP voucher", voucherAr: "قسيمة شراء 1500 جنيه" },
    teams: [team("c1", "p1", "p2"), team("c2", "p3", "p4"), team("c3", "p5", "p6"), team("c4", "p7", "p10")],
    knockout: [
      { round: "semi", matches: [{ a: "c1", b: "c4", sa: 6, sb: 2 }, { a: "c2", b: "c3", sa: 6, sb: 4 }] },
      { round: "final", matches: [{ a: "c1", b: "c2", sa: 7, sb: 5 }] },
    ],
    championTeamId: "c1",
  },
];

/* ---------- Academy (prices from the current site) ---------- */
export const PROGRAMS = [
  { id: "pr-1", category: "private", sessions: 4, weeks: 4, price: 2500 },
  { id: "pr-2", category: "private", sessions: 8, weeks: 4, price: 4000 },
  { id: "pr-3", category: "private", sessions: 12, weeks: 4, price: 6000 },
  { id: "pr-4", category: "duo", sessions: 4, weeks: 4, price: 1750 },
  { id: "pr-5", category: "duo", sessions: 8, weeks: 4, price: 2800, popular: true },
  { id: "pr-6", category: "duo", sessions: 12, weeks: 4, price: 4000 },
  { id: "pr-7", category: "group", sessions: 4, weeks: 4, price: 1350 },
  { id: "pr-8", category: "group", sessions: 8, weeks: 4, price: 2200 },
  { id: "pr-9", category: "group", sessions: 12, weeks: 4, price: 3000 },
  { id: "pr-10", category: "fitness", sessions: 4, weeks: 4, price: 720 },
  { id: "pr-11", category: "fitness", sessions: 8, weeks: 4, price: 1200 },
  { id: "pr-12", category: "fitness", sessions: 12, weeks: 4, price: 1500 },
];

export const COACHES = [
  { id: "co1", name: "Coach Hesham Nour", nameAr: "كابتن هشام نور", title: "head", years: 6, rating: 4.9, reviews: 38, specialties: ["technique", "tactics"], locations: ["loc-msc", "loc-gazaer"], days: [0, 1, 3, 5] },
  { id: "co2", name: "Coach Sherif Kamal", nameAr: "كابتن شريف كمال", title: "head", years: 5, rating: 4.8, reviews: 31, specialties: ["tournament", "tactics"], locations: ["loc-capital", "loc-msc"], days: [1, 2, 4, 6] },
  { id: "co3", name: "Coach Rana Fawzy", nameAr: "كابتن رنا فوزي", title: "advanced", years: 4, rating: 4.9, reviews: 22, specialties: ["beginners", "women"], locations: ["loc-mils"], days: [0, 2, 4] },
  { id: "co4", name: "Coach Mazen Helmy", nameAr: "كابتن مازن حلمي", title: "advanced", years: 3, rating: 4.7, reviews: 17, specialties: ["fitness", "technique"], locations: ["loc-gezira", "loc-mils"], days: [3, 5, 6] },
  { id: "co5", name: "Coach Ola Badr", nameAr: "كابتن علا بدر", title: "advanced", years: 3, rating: 4.8, reviews: 14, specialties: ["beginners"], locations: ["loc-capital"], days: [0, 1, 2] },
  { id: "co6", name: "Coach Moaz Salah", nameAr: "كابتن معاذ صلاح", title: "kids", years: 2, rating: 5.0, reviews: 11, specialties: ["kids"], locations: ["loc-msc"], days: [4, 5] },
];

// PLACEHOLDER — the live site currently renders these as 0.
export const ACADEMY_STATS = { playersTrained: 450, coaches: COACHES.length, courts: COURTS.length, years: 3 };

/* ---------- Shop ---------- */
export const PRODUCTS = [
  { id: "sh1", name: "Performance Tee", nameAr: "تيشيرت الأداء", category: "apparel", price: 650, coupons: 60, sizes: ["S", "M", "L", "XL"], tone: "#ff2d78" },
  { id: "sh2", name: "Match Shorts", nameAr: "شورت الماتش", category: "apparel", price: 550, coupons: 50, sizes: ["S", "M", "L", "XL"], tone: "#d4d4da" },
  { id: "sh3", name: "Yard Hoodie", nameAr: "هودي يارد", category: "apparel", price: 1200, coupons: 110, sizes: ["M", "L", "XL"], tone: "#2b2b31" },
  { id: "sh4", name: "Yard Cap", nameAr: "كاب يارد", category: "apparel", price: 350, coupons: 30, tone: "#ff2d78" },
  { id: "sh5", name: "Overgrip ×3", nameAr: "أوفر جريب ×3", category: "gear", price: 150, coupons: 15, tone: "#d4d4da" },
  { id: "sh6", name: "Ball Tube ×3", nameAr: "علبة كور ×3", category: "gear", price: 300, coupons: 25, tone: "#f59e0b" },
  { id: "sh7", name: "Wristbands", nameAr: "رستات", category: "gear", price: 180, coupons: 15, tone: "#2b2b31" },
  { id: "sh8", name: "Padel Bag", nameAr: "شنطة بادل", category: "gear", price: 1500, coupons: 140, tone: "#ff2d78" },
];

export const NOTIFICATIONS = [
  { id: "n1", type: "match", text: "A Level D match near you needs 2 players tomorrow", textAr: "في ماتش مستوى D قريب منك محتاج لاعبين بكرة", link: "/matches/m1", at: dayOffset(0) },
  { id: "n2", type: "tournament", text: "Registration is open for PY's Tournament (5th)", textAr: "التسجيل مفتوح في بطولة بادل يارد الخامسة", link: "/tournaments/t5", at: dayOffset(-1) },
  { id: "n3", type: "points", text: "You earned +5 points and 2 coupons", textAr: "كسبت 5 نقط و2 كوبون", link: "/profile", at: dayOffset(-5) },
];

/* ---------- Offers (PLACEHOLDER — to be confirmed by Padel Yard) ---------- */
export const OFFERS = [
  { id: "of-morning", image: "smash", tag: "morning", discount: 30, code: "MORNING30", link: "/book",
    title: "Morning sessions, 30% off", titleAr: "ماتشات الصبح بخصم 30%",
    text: "Every weekday before 3 PM, at all locations.", textAr: "كل أيام الأسبوع قبل الساعة 3 العصر، في كل الفروع." },
  { id: "of-bundle", image: "rackets", tag: "bundle", discount: null, code: "TEN4EIGHT", link: "/book",
    title: "10 hours for the price of 8", titleAr: "10 ساعات بسعر 8",
    text: "A prepaid bundle you can use with friends, valid for 60 days.", textAr: "باقة مدفوعة مقدماً تلعب بيها مع صحابك، صالحة 60 يوم." },
  { id: "of-academy", image: "player", tag: "academy", discount: 20, code: "FIRSTMONTH", link: "/academy",
    title: "First academy month, 20% off", titleAr: "أول شهر في الأكاديمية بخصم 20%",
    text: "Any program, any level. Includes a free assessment session.", textAr: "أي برنامج وأي مستوى، ومعاه حصة تقييم مجانية." },
  { id: "of-ladies", image: "squad", tag: "ladies", discount: 25, code: "LADIES25", link: "/book?location=loc-capital",
    title: "Ladies' night, Wednesdays", titleAr: "ليلة السيدات كل أربع",
    text: "25% off every court from 8 to 10 PM at Capital Hub.", textAr: "خصم 25% على كل الملاعب من 8 لـ 10 بالليل في كابيتال هب." },
  { id: "of-friend", image: "handshake", tag: "friends", discount: null, code: "BRINGAFRIEND", link: "/sign-up",
    title: "Bring a friend, both get 5 coupons", titleAr: "هات صاحبك وخدوا 5 كوبونات",
    text: "When your friend plays their first match.", textAr: "أول ما صاحبك يلعب أول ماتش له." },
];
