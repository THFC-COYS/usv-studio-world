const fs = require("fs");
const src = fs.readFileSync(process.argv[2], "utf8");
const a = src.indexOf("PURE CORE BEGIN"), b = src.indexOf("PURE CORE END");
if (a < 0 || b < 0) { console.error("FAIL: pure core markers missing"); process.exit(1); }
const core = src.slice(src.indexOf("const WORLD", a), src.lastIndexOf("/*", b));
const run = new Function(core + "\n;return { WORLD, SPEEDS, ZONES, HALLC, OFFICE_BOX, OFFICE_DOOR, zoneAt, hitWall, moveCollide, clampBoom, hallSignBoxes, fitMap, dayShift, streakInfo, availabilityState, sampleAvailAt, samplePhase };");
const { WORLD, ZONES, HALLC, OFFICE_BOX, OFFICE_DOOR, zoneAt, hitWall, moveCollide, clampBoom, hallSignBoxes, fitMap, dayShift, streakInfo, availabilityState, sampleAvailAt, samplePhase } = run();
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

// 9. Greg's office anchors (fix wave 3: entry wedged at the doorway, and the
//    exit dropped the avatar outside the corridor on the open plate).
const li = OFFICE_DOOR.landIn, lo = OFFICE_DOOR.landOut;
ok(li.x > OFFICE_BOX.x + 9 && li.x < OFFICE_BOX.x + OFFICE_BOX.w - 9 && li.y > OFFICE_BOX.y + 9 && li.y < OFFICE_BOX.y + OFFICE_BOX.h - 9,
  "office landIn (" + li.x + "," + li.y + ") is inside the office bounds, clear of every wall");
ok(!hitWall(li.x, li.y), "office landIn is open floor");
ok(lo.x > HALLC.wallW && lo.x < HALLC.wallE && lo.y > HALLC.top && lo.y < HALLC.bottom,
  "office landOut (" + lo.x + "," + lo.y + ") is inside the hallway corridor");
ok(HALLC.doorsE.includes(lo.y), "office landOut is aligned with Greg's east door bay (y=" + lo.y + ")");
ok(!hitWall(lo.x, lo.y), "office landOut is open floor");
ok(!(lo.x > OFFICE_BOX.x - 6 && lo.x < OFFICE_BOX.x + OFFICE_BOX.w + 6 && lo.y > OFFICE_BOX.y - 6 && lo.y < OFFICE_BOX.y + OFFICE_BOX.h + 6),
  "office landOut is not in or beside the office box");
const dg0 = OFFICE_DOOR.x - OFFICE_DOOR.gap / 2, dg1 = OFFICE_DOOR.x + OFFICE_DOOR.gap / 2, doorY = OFFICE_BOX.y + OFFICE_BOX.h;
let gapClear = true;
for (let x = dg0 + 11; x <= dg1 - 11; x += 2) if (hitWall(x, doorY)) gapClear = false;
ok(gapClear, "office doorway gap is walkable across its full 44px width");
ok(hitWall(dg0 - 14, doorY) && hitWall(dg1 + 14, doorY), "office south wall is solid beside the doorway");

// 10. The office interior camera must sit INSIDE the room and the GLB door
//     leaf must be parked (fix wave 3: the camera sat outside the south wall
//     and the open leaf filled its frame).
const camM = full.match(/insideOffice\(\)\) \{ cPos = new THREE\.Vector3\(([-\d.]+), ([-\d.]+), ([-\d.]+)\); cTgt = new THREE\.Vector3\(([-\d.]+), ([-\d.]+), ([-\d.]+)\)/);
ok(!!camM, "render3D carries the office interior camera branch");
if (camM) {
  const camIX = +camM[1] * WORLD.px + WORLD.cx, camIY = +camM[3] * WORLD.px + WORLD.cy;
  const tgtIX = +camM[4] * WORLD.px + WORLD.cx, tgtIY = +camM[6] * WORLD.px + WORLD.cy;
  ok(camIX > OFFICE_BOX.x + 2 && camIX < OFFICE_BOX.x + OFFICE_BOX.w - 2 && camIY > OFFICE_BOX.y + 2 && camIY < OFFICE_BOX.y + OFFICE_BOX.h - 2,
    "interior camera position (" + camIX.toFixed(0) + "," + camIY.toFixed(0) + ") is inside the office box");
  ok(tgtIX > OFFICE_BOX.x && tgtIX < OFFICE_BOX.x + OFFICE_BOX.w && tgtIY > OFFICE_BOX.y && tgtIY < OFFICE_BOX.y + OFFICE_BOX.h,
    "interior camera target (" + tgtIX.toFixed(0) + "," + tgtIY.toFixed(0) + ") is inside the office box");
}
ok(full.indexOf('o.name === "Door"') >= 0 && full.indexOf("officeDoor") >= 0 && full.indexOf("door.rotation.z = 0") >= 0,
  "buildGregOffice parks the GLB door leaf flat (rotation.z = 0) and records it in __swHealth");

// 11. The meeting form contract and the stand-up offset (fix wave 3: the
//     Request-a-meeting button toggled an attribute the CSS never keyed on,
//     and standing up left the avatar on the seat).
const meetSlice = full.slice(full.indexOf("function wireMeet"), full.indexOf("async function renderInbox"));
ok(meetSlice.indexOf('classList.toggle("open")') >= 0, "wireMeet opens the meeting form via the .open class");
ok(/\.meet-form\.open\s*\{[^}]*display:\s*flex/.test(css), "world.css shows .meet-form.open as flex (and .meet-form alone as none)");
ok(/from\("meeting_requests"\)\.insert/.test(meetSlice), "the meeting form submits into the meeting_requests table");
const standBody = full.slice(full.indexOf("function standUp()"), full.indexOf("function standUp()") + 800);
ok(standBody.indexOf("hitWall") >= 0 && standBody.indexOf("seat.ry") >= 0, "standUp steps off to a wall-checked spot beside the seat");

// 12. Phase 2: the 2D home. Streak math across day, month, year, and leap
//     boundaries, plus the wiring that earns badges and stores the data.
ok(dayShift("2026-11-29", 1) === "2026-11-30", "dayShift crosses within a month");
ok(dayShift("2026-11-30", 1) === "2026-12-01", "dayShift crosses a month boundary");
ok(dayShift("2026-12-31", 1) === "2027-01-01", "dayShift crosses a year boundary");
ok(dayShift("2027-01-01", -1) === "2026-12-31", "dayShift steps back across a year boundary");
ok(dayShift("2028-02-28", 1) === "2028-02-29", "dayShift lands on the leap day");
ok(dayShift("2028-02-29", 1) === "2028-03-01", "dayShift steps off the leap day");
let si = streakInfo(["2026-11-27", "2026-11-28", "2026-11-29"], "2026-11-29");
ok(si.streak === 3 && si.total === 3, "streak counts consecutive days ending today (" + si.streak + ")");
si = streakInfo(["2026-11-30", "2026-12-01"], "2026-12-01");
ok(si.streak === 2, "streak survives a month boundary (" + si.streak + ")");
si = streakInfo(["2026-12-31", "2027-01-01"], "2027-01-01");
ok(si.streak === 2, "streak survives a year boundary (" + si.streak + ")");
si = streakInfo(["2028-02-28", "2028-02-29", "2028-03-01"], "2028-03-01");
ok(si.streak === 3, "streak survives the leap day (" + si.streak + ")");
si = streakInfo(["2026-11-25", "2026-11-26", "2026-11-28", "2026-11-29"], "2026-11-29");
ok(si.streak === 2, "a missed day breaks the streak (" + si.streak + ")");
si = streakInfo(["2026-11-27", "2026-11-28"], "2026-11-29");
ok(si.streak === 2, "no check-in yet today keeps yesterday's streak alive (" + si.streak + ")");
si = streakInfo(["2026-11-27"], "2026-11-29");
ok(si.streak === 0, "a full missed day ends the streak (" + si.streak + ")");
si = streakInfo(["2026-11-23", "2026-11-25", "2026-11-28"], "2026-11-28"); // Mon, Wed, Sat of one Sun-Sat week
ok(si.week === 3, "week counts the days present Sunday to Saturday (" + si.week + ")");
si = streakInfo(["2026-11-28"], "2026-11-29"); // Sat last week, today is Sunday: a new week
ok(si.week === 0, "the week count resets on Sunday (" + si.week + ")");
si = streakInfo(["2026-11-29", "2026-11-30", "2026-12-01"], "2026-12-01"); // Sun Nov 29 .. Tue Dec 1, one week
ok(si.week === 3, "week counting crosses a month boundary inside one week (" + si.week + ")");
si = streakInfo([], "2026-11-29");
ok(si.streak === 0 && si.week === 0 && si.total === 0, "an empty history reads as zeros, never NaN");
for (const key of ["first_entry", "take_your_seat", "board_scholar", "met_the_twin", "office_hours", "connector"])
  ok(full.indexOf('key: "' + key + '"') >= 0, "badge defined: " + key);
ok(full.indexOf('from("user_activity").upsert') >= 0, "entry records a per-day check-in in user_activity");
ok(full.indexOf('from("achievements").insert') >= 0 && full.indexOf('from("achievements").select("key")') >= 0, "achievements persist to and load from the achievements table");
const sitBody = full.slice(full.indexOf("function sitDown(seat)"), full.indexOf("function standUp()"));
ok(sitBody.indexOf('awardBadge("take_your_seat")') >= 0 && sitBody.indexOf("zoneAt") >= 0, "sitting in a classroom-zone seat earns Take Your Seat");
ok(full.slice(full.indexOf("async function renderClassroom()"), full.indexOf("async function renderClassroom()") + 300).indexOf('awardBadge("board_scholar")') >= 0, "opening the classroom panel earns Board Scholar");
ok(full.slice(full.indexOf("function wireTwin("), full.indexOf("function wireTwin(") + 500).indexOf('awardBadge("met_the_twin")') >= 0, "asking a twin earns Met the Twin");
ok(full.slice(full.indexOf("function renderOfficePanel"), full.indexOf("function renderOfficePanel") + 300).indexOf('awardBadge("office_hours")') >= 0, "opening an office panel earns Office Hours");
ok(full.slice(full.indexOf("function wireMeet"), full.indexOf("async function renderInbox")).indexOf('awardBadge("connector")') >= 0, "a saved meeting request earns Connector");
ok(full.indexOf('guard("home", showHome)') >= 0 && full.indexOf('guard("home:data"') >= 0, "enterCampus lands on the home, guarded, and kicks off its data load");
ok(full.indexOf("3D · Experimental") >= 0, "the view toggle labels 3D as experimental");
ok(full.indexOf('mode: "2d"') >= 0, "the campus boots in 2D (2D first)");
let html = "";
try { html = fs.readFileSync(process.argv[2].replace(/world\.js$/, "index.html"), "utf8"); } catch (e) {}
ok(html.indexOf('id="home"') >= 0 && html.indexOf('id="homeBtn"') >= 0 && html.indexOf('id="homeBody"') >= 0, "index.html carries the home layer, its HUD button, and its render target");
ok(/\.home-card\s*\{/.test(css) && /#home\s*\{/.test(css), "world.css styles the home layer and its cards");

// 13. Phase 2 amendments: 2D presence, faculty availability, sample layer.
//     The availability derivation in all three states, and the sample
//     rotation's never-all-available invariant, are pinned as pure math.
ok(availabilityState(true, "available") === "available", "present + available derives AVAILABLE");
ok(availabilityState(true, "busy") === "busy", "present + busy derives BUSY");
ok(availabilityState(true, undefined) === "available", "present with no self-set status defaults to AVAILABLE");
ok(availabilityState(false, "available") === "out", "absent derives OUT even if a stale status says available");
ok(availabilityState(false, "busy") === "out", "absent derives OUT even if a stale status says busy");
ok(sampleAvailAt(0, 0) === "available" && sampleAvailAt(25, 0) === "busy" && sampleAvailAt(40, 0) === "out", "the sample rotation walks available -> busy -> out on its 50-minute cycle");
for (const n of [2, 3, 4]) {
  const phases = Array.from({ length: n }, (_, i) => samplePhase(i, n));
  let allAvail = -1, allOut = -1;
  for (let m = 0; m < 1440; m++) {
    const states = phases.map((p) => sampleAvailAt(m, p));
    if (states.every((s) => s === "available") && allAvail < 0) allAvail = m;
    if (states.every((s) => s === "out") && allOut < 0) allOut = m;
  }
  ok(allAvail < 0, "a sample roster of " + n + " is never all available at once (checked all 1440 minutes)");
  if (n === 2) ok(allOut < 0, "the shipped 2-person sample roster always has someone in (checked all 1440 minutes)");
}
ok(full.indexOf("const SAMPLES_ON = true") >= 0 && full.indexOf("SAMPLE LAYER (Greg-authorized") >= 0, "the sample layer is fenced behind the single SAMPLES_ON switch");
const rosterSlice = full.slice(full.indexOf("const SAMPLE_STUDENTS"), full.indexOf("function samplePosAt"));
ok((rosterSlice.match(/program:/g) || []).length >= 6 && (rosterSlice.match(/program:/g) || []).length <= 8, "the sample roster carries 6-8 students (" + (rosterSlice.match(/program:/g) || []).length + ")");
ok(full.indexOf('"Dr. Osei", "Ruth D."') >= 0, "the sample faculty are the offices the campus already carries (Osei, Ruth D.)");
const presSlice = full.slice(full.indexOf("function myPresenceState"), full.indexOf("function startPresence"));
ok(presSlice.indexOf("role:") >= 0 && presSlice.indexOf("avail: myAvail") >= 0, "the presence payload carries role and the faculty self-set status");
ok(presSlice.indexOf("SAMPLE") < 0, "sample people are never written into the realtime presence channel");
ok(full.indexOf("function computeOfficeState") >= 0 && full.indexOf("availabilityState(true, m.avail)") >= 0, "office state derives from live presence through the pure rule");
ok(full.slice(full.indexOf("function renderFacultyPanel"), full.indexOf("function renderFacultyPanel") + 1200).indexOf("availChipHTML(o)") >= 0, "the office directory shows the availability chip per office");
ok(full.indexOf('id="officeAvailChip"') >= 0, "the office panel header carries the live availability chip");
ok(full.indexOf('data-avail="available"') >= 0 && full.indexOf("function setMyAvail") >= 0, "faculty get the Available / Busy self-set control in their own panel");
ok(full.indexOf("Ask for a 1:1 now") >= 0 && full.indexOf("Right now: a 1:1 in the office") >= 0, "an available teacher's panel leads with the immediate 1:1, flagged on the request slot");
ok(full.indexOf("T3.doorLights") >= 0 && full.indexOf("function refreshDoorLights") >= 0, "3D hallway doors carry availability lights refreshed from office state");
ok(full.indexOf('id="homePresence"') >= 0 && full.indexOf("is in and available for 1:1") >= 0, "the home shows who is here now and calls out available faculty by name");
ok(full.indexOf('"Sample student"') >= 0 && full.indexOf("function showPersonCard") >= 0, "sample students are labeled in their mini-profile on inspection");
ok(full.indexOf("function displaceSampleNear") >= 0, "a real student sitting down displaces a sample figure from the seat");
ok(html.indexOf('id="personCard"') >= 0, "index.html carries the mini-profile card");
ok(/\.avail-chip\.on\s*\{/.test(css) && /\.avdot\.fac\s*\{/.test(css) && /#personCard\s*\{/.test(css), "world.css styles the availability chips, faculty markers, and the mini-profile card");

// 14. Fix wave 4: portrait placement, the twin figure, nameplate cap,
//     arrow-key semantics, the camera boom clamp, and perceptible 2D drift.
// (a) The portrait must hang PROUD of the office east wall's inner face.
//     The GLB shell's outer face is the OFFICE_BOX east edge (x 41.6 in
//     world units); its wall vertices step in at 0.889 of the half-width,
//     putting the inner face at 41.42. The old picture plane at 41.56 lay
//     inside that slab and could never be seen.
const picM = full.match(/pic\.position\.set\(([-\d.]+), ([-\d.]+), ([-\d.]+)\)/);
ok(!!picM, "the portrait picture plane is placed in buildGregOffice");
if (picM) {
  const px = +picM[1], py = +picM[2], pz = +picM[3];
  ok(px < 41.42 && px > 41.2, "portrait plane x " + px + " is proud of the east wall inner face (41.42) and inside the room");
  ok(py > 1.6 && py < 2.7, "portrait centre y " + py + " hangs at picture height, inside the reframed entry view");
  ok(pz > 21.55 && pz < 25.85, "portrait z " + pz + " is on the office's east wall span (21.55..25.85)");
  const picIX = px * WORLD.px + WORLD.cx;
  ok(picIX > OFFICE_BOX.x && picIX < OFFICE_BOX.x + OFFICE_BOX.w, "portrait plane (" + picIX.toFixed(0) + " IMM px) is within the office box in plan view");
}
ok(full.indexOf('window.__swHealth.officePortrait = "east wall inner face') >= 0, "the portrait placement records itself in __swHealth");
// (b) The twin figure: Greg's photo-disc fallback on the plinth, GLB-ready
//     slot, every part of the slot wired to the twin panel.
ok(full.indexOf("function buildTwinFigure()") >= 0 && full.indexOf("photo-disc fallback") >= 0, "the twin figure is built as Greg's photo-disc fallback");
ok(full.indexOf("T3.twinSlot = { grp: twinFig") >= 0 && full.indexOf("T3.twinFaceDisc") >= 0, "the twin slot is a single replaceable group (GLB-ready) with a face disc");
ok(full.indexOf("function twinFaceTexture(img)") >= 0 && full.indexOf("g.arc(128, 128, 128") >= 0, "the face disc texture is a round crop of the portrait photo");
ok((full.match(/wireTwinClicks\((plinth|plate|twinFig), twinRec\)/g) || []).length === 3, "plinth, plate, and figure are all wired to open the twin panel");
ok(full.indexOf("immX: 1920, immY: 1162") >= 0 && full.indexOf("T3.twinSpot = { x: 41.0, z: 23.1 }") >= 0, "the twin proximity record sits on the figure's actual spot");
const twinIX = 41.0 * WORLD.px + WORLD.cx, twinIY = 23.1 * WORLD.px + WORLD.cy;
ok(twinIX > OFFICE_BOX.x && twinIX < OFFICE_BOX.x + OFFICE_BOX.w && twinIY > OFFICE_BOX.y && twinIY < OFFICE_BOX.y + OFFICE_BOX.h && twinIY > 1157,
  "the twin figure stands inside the office, south of the desk volume (desk south face at IMM y 1157, figure at " + twinIY + ")");
// (c) Nameplate cap.
ok(full.indexOf("function clampNameplate(av)") >= 0 && full.indexOf("0.36 * d") >= 0 && full.indexOf("baseScale") >= 0, "avatar nameplates are distance-capped in render3D (0.36 units per unit of range; re-pointed by fix wave 5 from the wave-4 0.52 coefficient, a stricter cap)");
ok((full.match(/clampNameplate\(/g) || []).length >= 5, "the cap applies to you, remotes, sample figures, and the host");
// (d) Arrow keys turn the camera; they never move the avatar.
ok(full.indexOf('keys["a"] || keys["arrowleft"]') < 0 && full.indexOf('keys["d"] || keys["arrowright"]') < 0, "ArrowLeft / ArrowRight are no longer strafe bindings");
ok(full.indexOf('keys["arrowleft"] ? 1 : 0') >= 0 && full.indexOf("T3.camYaw += turn * 0.05 * dtF") >= 0, "ArrowLeft / ArrowRight turn the camera like a drag");
ok(full.indexOf('keys["w"] || keys["arrowup"]') >= 0, "ArrowUp / ArrowDown remain movement keys, like W / S");
// (e) The boom clamp, as pure geometry against the wall list.
const cbFree = clampBoom(1100, 716, 1240, 716); // east across the Commons floor, clear of every furniture box
ok(cbFree.x === 1240 && cbFree.y === 716, "clampBoom leaves an unobstructed boom untouched");
const cbWall = clampBoom(1100, 560, 1100, 430); // avatar near the Commons north wall, boom through it
ok(!hitWall(cbWall.x, cbWall.y, 4) && cbWall.y > 430 && cbWall.y <= 560, "clampBoom pulls the Commons boom out of the north wall (y=" + cbWall.y.toFixed(0) + ")");
const cbHall = clampBoom(HALLC.cx, 1208, 1790, 1208); // hallway avatar, boom east into the solid wall between door bays
ok(!hitWall(cbHall.x, cbHall.y, 4) && cbHall.x < 1790, "clampBoom pulls the hallway boom out of the east wall (x=" + cbHall.x.toFixed(0) + ")");
ok(full.indexOf("clampBoom(IMM.x, IMM.y, u2wX(cPos.x), u2wY(cPos.z), inHall ? hallSignBoxes() : null)") >= 0, "render3D routes the follow camera through clampBoom (fix wave 5: with the hall sign obstacles in the hall zone)");
// (f) 2D drift a viewer can actually see in ten seconds.
ok(full.indexOf("14 * Math.sin(nowP / 2300") >= 0 && full.indexOf("10 * Math.cos(nowP / 2750") >= 0, "remote dots drift 14px on a ~14s cycle (visible at map scale)");
ok(full.indexOf("10 * Math.sin(now / 2400") >= 0 && full.indexOf("8 * Math.cos(now / 2850") >= 0, "sample dots breathe on a ~15s cycle around their true anchor");

// 15. The public preview: a signed-out tour inside the gate, below the hero
//     and the auth card, fenced off from the gate logic it must never touch.
//     It renders the destination (the campus as it is becoming) and says so.
//     Coming-soon landing (Greg, Nov 29 late evening): the landing is the
//     whole public face. The sign-in card is dormant (present for world.js,
//     hidden and unreachable), a coming-soon panel stands in its place, and
//     the tour closes on a coming-soon band instead of a sign-in CTA.
//     Concept renders (Greg, Nov 29 ~9:30 PM): the four space panels are
//     in-game concept renders (stylized avatars, Spatial-style), embedded
//     as data in assets-preview.js and lazy-loaded as the tour approaches
//     the viewport; the vision band keeps its inline illustration.
//     Final art direction (Greg, Nov 29 ~9:40 PM): the flat true-Spatial
//     set replaced the polished set, chosen to avoid overpromising; the
//     flatter renders compress smaller, so the embed-size floor in this
//     section is 600 KB, not the polished set's 1 MB.
ok(html.indexOf('id="gate"') >= 0 && html.indexOf('id="preview"') > html.indexOf('id="gate"') && html.indexOf('id="preview"') < html.indexOf('id="hud"'),
  "the preview lives inside the gate (it hides with the gate on entry, so no signed-in user sees a remnant)");
ok(html.indexOf('id="preview"') > html.indexOf('id="authCard"'), "the preview sits below the hero and the dormant sign-in card");
ok(html.indexOf('id="authCard"') >= 0 && html.indexOf('id="authForm"') >= 0 && html.indexOf('id="sysStatus"') >= 0 && html.indexOf('id="sysDot"') >= 0,
  "gate markers unchanged: auth card, auth form, and the systems footer are all still present");
ok(html.indexOf('id="comingSoon"') >= 0 && html.indexOf('id="comingSoon"') > html.indexOf('class="gate-inner"') && html.indexOf('id="comingSoon"') < html.indexOf('id="preview"'),
  "the coming-soon panel stands in the gate where the sign-in card stood, above the tour");
ok(/id="authCard" hidden/.test(html) && /#authCard\s*\{\s*display:\s*none/.test(css),
  "the sign-in card is dormant: present for world.js, hidden in markup and in CSS, invisible and unreachable until launch");
ok(/id="authCard"[^>]*\binert\b/.test(html),
  "coming-soon lock: the dormant sign-in card is inert, so its controls cannot be focused or activated while the lock is present");
const authCardSlice = html.slice(html.indexOf('id="authCard"'), html.indexOf('id="preview"'));
for (const cid of ["tabLogin", "tabSignup", "authName", "authRole", "authEmail", "authPassword", "authSubmit", "forgotBtn"]) {
  const tag = authCardSlice.match(new RegExp('id="' + cid + '"[^>]*>'));
  ok(!!tag && /\bdisabled\b/.test(tag[0]), "coming-soon lock: auth control is disabled: " + cid);
}
ok(html.indexOf("COMING-SOON LOCK") >= 0 && html.indexOf('document.addEventListener("submit", blockAuth, true)') >= 0 && html.indexOf('form.addEventListener("submit", blockAuth, true)') >= 0 && html.indexOf("e.preventDefault()") >= 0 && html.indexOf("e.stopImmediatePropagation()") >= 0,
  "coming-soon lock: a capture-phase interceptor blocks every #authForm submit and every click inside #authCard before world.js or the network can see it");
ok((html.match(/<form\b/g) || []).length === 1 && html.indexOf('id="authForm"') >= 0,
  "the dormant auth form is the only form element on the page: nothing else on the landing collects information");
ok(html.indexOf('class="sys-live"') >= 0 && /\.sys-live\s*\{\s*display:\s*none/.test(css) && html.indexOf("gate-foot-line") >= 0,
  "the systems status machinery is fenced out of sight; the footer shows a plain static line");
ok(/#gate\s*\{[^}]*position:\s*fixed/.test(css) && /#preview\s*\{/.test(css) && /\.pv-sec\s*\{/.test(css) && /\.pv-cta\s*\{/.test(css),
  "world.css keeps the fixed gate and carries the fenced preview styles");
const pv = html.slice(html.indexOf('id="preview"'), html.indexOf('id="hud"'));
for (const name of ["The Student Home", "The Commons", "The Classrooms", "Faculty Row"])
  ok(pv.indexOf(name) >= 0, "preview section present: " + name);
ok((pv.match(/<li>/g) || []).length >= 12, "each preview section carries its three 'in here' points (12+ list items)");
ok(pv.indexOf("as it is becoming") >= 0 && pv.indexOf("preview of what is being built") >= 0,
  "the tour frames itself plainly: the campus as it is becoming, a preview of what is being built");
ok((pv.match(/as (it|they) will be/g) || []).length >= 4, "every section caption carries the 'as it will be' register (concept renders, never screenshots)");
ok((pv.match(/Concept render/g) || []).length >= 4, "every section caption names its panel a concept render");
ok(pv.indexOf("owns outright") >= 0 && pv.indexOf("leaves something behind") >= 0, "the closing vision band carries ownership and the class legacy");
ok(pv.indexOf('href="#authCard"') < 0 && !/sign in/i.test(pv) && /doors open soon/i.test(pv) && pv.indexOf("pv-soon-pill") >= 0,
  "the tour closes on a coming-soon band: no sign-in anchor, no sign-in copy, the doors-open-soon close with its pill");
ok((pv.match(/<img class="pv-img" data-pv="/g) || []).length === 4, "the four space panels are concept render images, filled by assets-preview.js");
for (const key of ["student-home", "commons", "classrooms", "faculty-row"])
  ok(pv.indexOf('data-pv="' + key + '"') >= 0, "concept render panel present: " + key);
ok((pv.match(/alt="Concept render of/g) || []).length === 4, "every render carries alt text describing its space (also the fallback if an image fails)");
ok(pv.indexOf('src="http') < 0 && pv.indexOf("http") < 0, "the preview still uses no external images or links: the renders are embedded data, the band is inline SVG");
ok((html.match(/Illustrated preview/g) || []).length === 1 && html.indexOf('aria-label="Illustrated preview of the campus grounds"') >= 0,
  "illustration wording survives only on the vision band, which keeps its illustration; the four space panels are concept renders");
ok(pv.indexOf("concept renders, not screenshots") >= 0, "the lede says plainly: the panels are concept renders, not screenshots");
ok(pv.indexOf('class="pv-vision"') >= 0 && pv.indexOf("<svg") >= 0, "the closing vision band keeps its inline graphic treatment");
let pva = "";
try { pva = fs.readFileSync(process.argv[2].replace(/world\.js$/, "assets-preview.js"), "utf8"); } catch (e) {}
ok(pva.length > 600000, "assets-preview.js carries the four renders embedded (" + pva.length + " bytes)");
for (const key of ["student-home", "commons", "classrooms", "faculty-row"])
  ok(pva.indexOf('"' + key + '": "data:image/jpeg;base64,') >= 0, "assets-preview.js embeds the render: " + key);
ok(html.indexOf("IntersectionObserver") >= 0 && html.indexOf("assets-preview.js") >= 0 && html.indexOf('rootMargin: "700px 0px"') >= 0,
  "the renders lazy-load: assets-preview.js is requested only as the tour approaches the viewport, never at hero load");
ok(/\.pv-visual img\s*\{/.test(css) && css.indexOf("object-fit: cover") >= 0, "world.css frames the renders full-bleed in the panel (object-fit cover, 3:2)");
ok(pv.indexOf("—") < 0 && !/\bwe\b/i.test(pv), "preview copy follows Greg's laws: no em dashes, no first person plural");

// 16. Fix wave 5: office load reliability, the universal nameplate cap,
//     and the hall camera (final-position clamp + sign band).
// (a) The office build cannot die for a decorative reason, and a real
//     failure gets exactly one automatic rebuild.
ok(full.indexOf("function officeStep(name, fn)") >= 0 && full.indexOf("window.__swHealth.officeSteps") >= 0, "every office sub-step runs isolated and records its outcome in __swHealth.officeSteps");
for (const step of ["door-park", "twin-slot", "twin-figure", "portrait", "portrait-image", "portrait-tex", "twin-face", "env"])
  ok(full.indexOf('officeStep("' + step + '"') >= 0, "office sub-step is isolated: " + step);
const placeSlice = full.slice(full.indexOf("let m = null;"), full.indexOf('officeStep("door-park"'));
ok(placeSlice.indexOf("T3.scene.add(m)") >= 0 && placeSlice.indexOf("officeStep(") < 0, "the parse callback places the model before any decorative step runs");
ok(full.indexOf('T3.officeReady = true; T3.officeState = "ready";') > full.indexOf("T3.scene.add(m)"), "the office is READY the moment the model is placed");
ok(full.indexOf("build:office-place") < 0, "the wave-4 single catch that failed the whole office for any sub-step throw is gone");
ok(full.indexOf("function officeBuildFail(stage, e)") >= 0 && full.indexOf("window.__swHealth.officeError") >= 0 && full.indexOf("if (T3.officeReady) return;") >= 0, "office failures record their stage in __swHealth and can never un-build a ready office");
ok(full.indexOf("function scheduleOfficeRetry()") >= 0 && full.indexOf("(T3.officeRetries || 0) >= 1") >= 0 && full.indexOf("function retryOfficeBuild()") >= 0, "exactly one automatic office rebuild is scheduled on failure");
ok(full.indexOf('T3.officeState === "failed" && retryOfficeBuild()') >= 0, "stepping into a failed office triggers the rebuild instead of only toasting");
ok(full.indexOf("function loadOfficeChain()") >= 0 && full.indexOf("function attemptOfficeBuild()") >= 0, "the asset chain is a named loader and a late arrival can still build");
const chainSlice = full.slice(full.indexOf("T3.officeChainWatchdog = setTimeout"), full.indexOf("loadOfficeChain();"));
ok(chainSlice.indexOf('T3.officeState !== "idle"') >= 0 && chainSlice.indexOf("45000") >= 0, "the chain watchdog acts only on an idle build (the 25s state poisoning is gone)");
ok(full.indexOf("chain produced nothing in 25s") < 0, "the wave-4 25s chain timeout no longer exists");
ok(full.indexOf("officeBuildFail(\"parse\"") >= 0 && full.indexOf("officeBuildFail(\"place\"") >= 0 && full.indexOf("officeBuildFail(\"decode\"") >= 0, "decode, place, and parse failures all route through the staged failure path");
// (b) The nameplate cap binds for every label, yours included.
const clampSlice = full.slice(full.indexOf("function clampLabelSprite"), full.indexOf("function clampNameplate"));
ok(clampSlice.indexOf("getWorldPosition") >= 0, "the cap measures each label's own world position, not the avatar origin 2.14 units below it");
ok(clampSlice.indexOf("Math.max(0.55") < 0 && clampSlice.indexOf("0.36 * d") >= 0, "the cap has no size floor and uses 0.36 units per unit of range");
ok(full.indexOf("T3.extraLabels") >= 0 && full.indexOf("clampLabelSprite(spr)") >= 0, "standalone labels (the Host's floating sign) are registered and clamped too");
ok(full.indexOf("clampNameplate(you.av)") > full.indexOf("T3.camera.position.copy(T3.camPos)"), "nameplates clamp AFTER the camera move, against the camera's real position");
// (c) The hall camera: final position clamped, signs are obstacles.
ok(full.indexOf("const fp = clampBoom(IMM.x, IMM.y, u2wX(T3.camPos.x), u2wY(T3.camPos.z), inHallNow ? hallSignBoxes() : null)") >= 0, "the settled camera position is marched through clampBoom every frame in follow mode");
ok(full.indexOf("if (inHall) cPos.y = Math.min(cPos.y, 2.6);") >= 0, "the hall follow camera target is held below the door sign band");
const signBoxes = hallSignBoxes();
ok(signBoxes.length === 6, "six door sign obstacles exist (three bays per side)");
ok(signBoxes.every((b) => b.x + b.w <= HALLC.wallE && b.x >= HALLC.wallW), "sign obstacles sit inside the corridor span, on the plates' plan positions");
const sbFree = clampBoom(HALLC.cx, 1166, HALLC.cx, 1250);
ok(sbFree.x === HALLC.cx && sbFree.y === 1250, "a boom straight down the corridor centre is unobstructed by the sign boxes (not passed)");
const sbSign = clampBoom(HALLC.cx, 1166, HALLC.wallW + 11, 1166, signBoxes);
ok(sbSign.x > HALLC.wallW + 11, "a boom aimed at a door plate stops before the sign (x=" + sbSign.x.toFixed(0) + ", plate at " + (HALLC.wallW + 11) + ")");
const sbWall = clampBoom(HALLC.cx, 1208, 1790, 1208, signBoxes);
ok(!hitWall(sbWall.x, sbWall.y, 4) && sbWall.x < 1790, "the wall march still binds when sign obstacles are also passed");

console.log(fails ? "\n" + fails + " FAILURES" : "\nALL HARNESS CHECKS PASSED");
process.exit(fails ? 1 : 0);
