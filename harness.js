const fs = require("fs");
const src = fs.readFileSync(process.argv[2], "utf8");
const a = src.indexOf("PURE CORE BEGIN"), b = src.indexOf("PURE CORE END");
if (a < 0 || b < 0) { console.error("FAIL: pure core markers missing"); process.exit(1); }
const core = src.slice(src.indexOf("const WORLD", a), src.lastIndexOf("/*", b));
const run = new Function(core + "\n;return { WORLD, SPEEDS, ZONES, HALLC, OFFICE_BOX, OFFICE_DOOR, zoneAt, hitWall, moveCollide, fitMap };");
const { WORLD, ZONES, HALLC, OFFICE_BOX, zoneAt, hitWall, moveCollide, fitMap } = run();
let fails = 0;
const ok = (cond, msg) => { console.log((cond ? "PASS" : "FAIL") + "  " + msg); if (!cond) fails++; };

// 1. Spawns are walkable and inside their zones
for (const z of ZONES) {
  ok(!hitWall(z.spawn.x, z.spawn.y), z.id + " spawn (" + z.spawn.x + "," + z.spawn.y + ") not inside a wall");
  ok(zoneAt(z.spawn.x, z.spawn.y) === z, z.id + " spawn is inside its own zone");
}

// 2. Hallway door gaps passable at every bay, walls solid between bays
for (const side of ["doorsW", "doorsE"]) {
  const wx = side === "doorsW" ? HALLC.wallW : HALLC.wallE;
  for (const bay of HALLC[side]) ok(!hitWall(wx, bay), "hallway " + side + " bay " + bay + " gap is passable");
}
ok(hitWall(HALLC.wallW, 1124), "hallway west wall solid between bays (1124)");
ok(hitWall(HALLC.wallE, 1208), "hallway east wall solid between bays (1208)");
ok(hitWall(HALLC.cx, HALLC.top), "hallway north cap is solid");
ok(!hitWall(HALLC.cx, 1166), "corridor center is open floor");
ok(!hitWall(HALLC.cx, 1352), "faculty spawn south of corridor is open floor");

// 3. Greg's office: door gap passes, walls block
ok(!hitWall(1900, OFFICE_BOX.y + OFFICE_BOX.h), "office south door gap passes at (1900," + (OFFICE_BOX.y + OFFICE_BOX.h) + ")");
ok(hitWall(1870, OFFICE_BOX.y + OFFICE_BOX.h), "office south wall blocks west of the door");
ok(hitWall(OFFICE_BOX.x + OFFICE_BOX.w / 2, OFFICE_BOX.y), "office north wall blocks");
ok(!hitWall(1900, 1174), "office interior is open floor");

// 4. moveCollide at real game step sizes (max frame step = sprint 8.16 x dtF 3 = 24.5px;
//    wall band is 12px wall + 2x9px radius = 30px, so no in-game step can tunnel)
let p = { x: 1100, y: 560 };
for (let i = 0; i < 20; i++) p = moveCollide(p.x, p.y, p.x, p.y - 8); // walk north into the Commons north wall
ok(p.y >= 535 && p.y < 560, "walker stops at the Commons north wall (y=" + p.y.toFixed(1) + ")");
const big = moveCollide(1100, 540, 1100, 515.5); // one max-size sprint step into the band
ok(big.y === 540, "a single max-size step cannot tunnel the wall band");
let d = { x: 1100, y: 560 };
for (let i = 0; i < 20; i++) d = moveCollide(d.x, d.y, d.x - 6, d.y - 6); // diagonal into the same wall
ok(d.x < 1040 && d.y >= 535, "walker slides diagonally along the wall (x=" + d.x.toFixed(1) + ", y=" + d.y.toFixed(1) + ")");
const free = moveCollide(1100, 716, 1200, 716);
ok(free.x === 1200 && free.y === 716, "open-floor move is unimpeded");

// 5. Zone perimeters: north walls solid, south entries open
for (const z of ZONES) {
  ok(hitWall(z.x + z.w / 2, z.y), z.id + " north wall is solid");
  ok(!hitWall(z.x + z.w / 2, z.y + z.h + 30), z.id + " south approach is open");
}

// 6. fitMap at the demo viewport: every zone card fully on screen, clickable band
const f = fitMap(1920, 999);
console.log("fitMap(1920,999): s=" + f.s.toFixed(4) + " ox=" + f.ox.toFixed(1) + " oy=" + f.oy.toFixed(1));
ok(Math.abs(f.s - 0.5021) < 0.001, "fitMap scale matches the reserved-dock fit");
for (const z of ZONES) {
  const x0 = f.ox + z.x * f.s, x1 = f.ox + (z.x + z.w) * f.s, y0 = f.oy + z.y * f.s, y1 = f.oy + (z.y + z.h) * f.s;
  ok(x0 >= 0 && x1 <= 1920 && y0 >= 64 && y1 <= 767, z.id + " card inside viewport band (" + [x0, y0, x1, y1].map((v) => v.toFixed(0)).join(",") + ")");
}

// 7. The gate must dismiss for a signed-in user (regression guard for the
//    Nov 29 MVP failure: #gate's CSS display:flex outranked the hidden
//    attribute, so a live session sat trapped behind the login card).
const full = fs.readFileSync(process.argv[2], "utf8");
let css = "";
try { css = fs.readFileSync(process.argv[2].replace(/[^/]+$/, "world.css"), "utf8"); } catch (e) {}
ok(/\[hidden\]\s*\{[^}]*display:\s*none\s*!important/.test(css), "world.css carries the [hidden] { display: none !important } reset");
const enterBody = full.slice(full.indexOf("function enterCampus()"), full.indexOf("function exitCampus()"));
ok(enterBody.indexOf('style.display = "none"') >= 0, "enterCampus forces the gate to display:none inline, not just the hidden attribute");
ok(enterBody.indexOf("gate:not-hidden") >= 0, "enterCampus runs the computed-style gate check into __swHealth");
const restoreSlice = full.slice(full.indexOf("getSession()"), full.indexOf("getSession()") + 500);
ok(/enterWith|enterCampus/.test(restoreSlice), "session restore on load enters the campus directly (gate never renders for a stored session)");
const authSlice = full.slice(full.indexOf("onAuthStateChange"), full.indexOf("onAuthStateChange") + 400);
ok(authSlice.indexOf("SIGNED_IN") >= 0 && authSlice.indexOf("enterCampus") >= 0, "onAuthStateChange enters the campus on SIGNED_IN");
ok(full.indexOf("async function enterWith(session)") >= 0 && (full.match(/enterWith\(data\.session\)/g) || []).length >= 2, "the auth form's submit handler routes both login and signup through enterWith -> enterCampus");

// 8. The class board load must be resilient (the walk saw an empty board on a
//    dropped connection while the database held all four stocked items).
ok(full.indexOf("async function loadClassPosts()") >= 0 && full.indexOf("attempt < 3") >= 0, "loadClassPosts retries the resources fetch (3 attempts with backoff)");
ok(full.indexOf("async function refetchBoardIfStale()") >= 0 && full.indexOf("classPostsOk") >= 0, "a failed or empty board load is marked stale, not loaded");
ok((full.match(/refetchBoardIfStale\(\)/g) || []).length >= 3, "panel open and classroom tab switches re-fetch a stale board");

console.log(fails ? "\n" + fails + " FAILURES" : "\nALL HARNESS CHECKS PASSED");
process.exit(fails ? 1 : 0);
