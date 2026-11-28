/**
 * Photography. Free-licence photos from Unsplash (https://unsplash.com/license), hot-linked via their CDN.
 * Replace with Padel Yard's own court photos when available (same keys, local paths or CDN URLs).
 */
const U = (id, w = 1600) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`;

const IDS = {
  rally: "photo-1770230901556-4e1c0bacfb09",       // two players rallying on a blue court
  overhead: "photo-1767128890439-1af9ca2ff1ac",    // player with racket overhead
  smash: "photo-1759355456246-6937354a395d",       // player hitting the ball
  rest: "photo-1767128890609-227bdfdb7f5c",        // player sitting on court with balls
  rackets: "photo-1658723826297-fe4d1b1e6600",     // four rackets in a circle
  racketBall: "photo-1657704358775-ed705c7388d2",  // racket and ball on grey court
  fence: "photo-1709587824751-dd30420f5cf3",       // court with fence
  net: "photo-1709587825415-814c2d7cfce7",         // court and net from above
  courtBlue: "photo-1689942963385-f5bd03f3b270",   // blue court
  squad: "photo-1767128890948-0e3f70016b8f",       // four players with balls
  player: "photo-1767128890954-20ce481be8f0",      // player with racket on blue court
  gear: "photo-1646649853703-7645147474ba",        // rackets and balls on blue court
  handshake: "photo-1646649852033-7e0f3d679f8b",   // players shaking hands
  reach: "photo-1646651105426-e8c8ee9badde",       // player reaching for the ball
  orange: "photo-1612534847738-b3af9bc31f0c",      // orange and blue racket
  ball: "photo-1541744573515-478c959628a0",        // ball on court
  // Shop product photos (placeholders until the club shoots its own products)
  pOrange: "photo-1612534847738-b3af9bc31f0c",
  pRacketBall: "photo-1657704358775-ed705c7388d2",
  pRacketsBlue: "photo-1646649853517-e2f75cde1908",
  pRackets: "photo-1658723826297-fe4d1b1e6600",
  pBall: "photo-1510697963685-53101e615777",
  pBallsGreen: "photo-1785703531263-f43b0bb3fcf8",
  pTee: "photo-1581655353564-df123a1eb820",
  pTeeWorn: "photo-1521572163474-6864f9cf17ab",
  pTeeFlat: "photo-1620799139507-2a76f79a2f4d",
  pHoodie: "photo-1581655353466-d5ad6765dd37",
  pJoggers: "photo-1576188973526-0e5d7047b0cf",
  pCap: "photo-1737666636073-f15d9762cf83",
  pShoes: "photo-1595341888016-a392ef81b7de",
  pBag: "photo-1672223303533-05fddcbf6e6c",
  pBagGear: "photo-1769911112258-47da2e8eee67",
  pBottle: "photo-1544003484-3cd181d17917",
  pBottleSilver: "photo-1664714628878-9d2aa898b9e3",
  pSocks: "photo-1631024724206-6ccc65ab31bd",
  pFlatLay: "photo-1522897355400-c4fdec73d979",
};

export const img = (key, w) => U(IDS[key] || IDS.rally, w);

/** Location photos (until each venue is photographed). */
export const LOCATION_IMAGES = {
  "loc-gazaer": "courtBlue",
  "loc-capital": "fence",
  "loc-mils": "net",
  "loc-gezira": "rally",
  "loc-msc": "squad",
};
export const locationImg = (id, w = 1200) => img(LOCATION_IMAGES[id] || "courtBlue", w);

export const TOURNAMENT_IMAGES = ["handshake", "overhead", "smash", "reach"];
export const tournamentImg = (id, w = 1200) => img(TOURNAMENT_IMAGES[[...id].reduce((s, c) => s + c.charCodeAt(0), 0) % TOURNAMENT_IMAGES.length], w);
