/* USV Studio World, reinvented build (2026-11-29).
   Three spaces only: The Commons, The Classrooms, Faculty Row.
   Reliability rules: every subsystem guarded, every load has a timeout and an
   honest fallback, collision is one list of axis-aligned boxes, arrivals face
   the room. See REINVENTION.md. The old build lives in app-legacy.js. */
"use strict";

/* ================= PURE CORE BEGIN =================
   Zones, walls, collision, and the 2D fit. No DOM, no THREE: the node harness
   extracts this section and tests it before every push. */
const WORLD = { w: 2200, h: 1400, cx: 1100, cy: 700, px: 20 }; // IMM px, 20 px = 1 unit
const SPEEDS = { walk: 4.8, sprint: 8.16, clickCap: 4.48, clickFloor: 1.12 };
const ZONES = [
  { id: "commons", name: "The Commons", sub: "Where the campus meets", x: 850, y: 520, w: 500, h: 360,
    spawn: { x: 1100, y: 716 }, face: { x: 0, y: -1 }, tint: "rgba(242,101,34,.16)", floor: 0xE4DCCB,
    body: "The social heart of the building. Sit with your crew, see who is around, and read the student work on the north wall. Presence is the point: a place, not a message board." },
  { id: "classroom", name: "The Classroom", sub: "Mission Control · ENT 595", x: 90, y: 1010, w: 620, h: 320,
    spawn: { x: 400, y: 1245 }, face: { x: 0, y: -1 }, tint: "rgba(37,99,235,.13)", floor: 0xE3DED2,
    body: "The Founder Residency meets here: rows facing the board, a teacher desk, and the week's rhythm on the wall. The class board, with the syllabus, the lecture, and the hints, opens from this card." },
  { id: "faculty", name: "Faculty Row", sub: "Offices, office hours, digital twins", x: 1620, y: 1000, w: 440, h: 390,
    spawn: { x: 1682, y: 1352 }, face: { x: 0, y: -1 }, tint: "rgba(31,58,95,.13)", floor: 0xD9CFBB,
    body: "Every door on the hall is a professor's office: their board, their shelf, their notebook, and a digital twin who answers at any hour. If the door is open, walk in." },
];
function zoneAt(x, y) { for (const z of ZONES) if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z; return null; }
function w2uX(x) { return (x - WORLD.cx) / WORLD.px; }
function w2uZ(y) { return (y - WORLD.cy) / WORLD.px; }
function u2wX(u) { return u * WORLD.px + WORLD.cx; }
function u2wY(u) { return u * WORLD.px + WORLD.cy; }

/* The hallway: corridor center x, door bays (IMM y) on each side. Greg's
   modeled office sits east of the corridor; its box and south door are here. */
const HALLC = { cx: 1682, wallW: 1646, wallE: 1718, top: 1012, bottom: 1310, doorsW: [1082, 1166, 1250], doorsE: [1082, 1166, 1250] };
const OFFICE_BOX = { x: 1868, y: 1131, w: 64, h: 86 }; // Greg's office shell, IMM px
/* landIn sits well past the south threshold, inside the room; landOut sits in
   the corridor in front of Greg's hall door (east middle bay, y 1166), NOT
   south of the office box (fix wave 3: the old landOut stranded the avatar
   outside the corridor on the open plate). The harness pins both anchors. */
const OFFICE_DOOR = { x: 1900, gap: 44, landIn: { x: 1900, y: 1188 }, landOut: { x: 1682, y: 1166 } };

/* Large furniture footprints (IMM px). The 3D dressing reads the same boxes,
   so what you see is exactly what you collide with. */
const FURN_BOXES = [
  { id: "sofaA", x: 958, y: 596, w: 92, h: 40 }, { id: "sofaB", x: 1150, y: 596, w: 92, h: 40 },
  { id: "sofaC", x: 1040, y: 790, w: 120, h: 38 },
  { id: "bookcase", x: 866, y: 640, w: 26, h: 150 }, { id: "readtable", x: 878, y: 668, w: 68, h: 44 },
  { id: "coffee", x: 1300, y: 652, w: 24, h: 96 },
  { id: "stations1", x: 160, y: 1183, w: 480, h: 18 }, { id: "stations2", x: 160, y: 1263, w: 480, h: 18 },
  { id: "teacherdesk", x: 328, y: 1050, w: 72, h: 32 },
];
function buildWalls() {
  const W = [], T = 12;
  const seg = (x, y, w, h) => W.push({ x, y, w, h });
  for (const z of ZONES) {
    seg(z.x - T / 2, z.y - T / 2, z.w + T, T);                       // north, full
    seg(z.x - T / 2, z.y, T, z.h * 0.45);                           // west, north part (south entry open)
    seg(z.x + z.w - T / 2, z.y, T, z.h * 0.45);                     // east, north part
  }
  // Hallway corridor: cap, and both sides with 44px gaps at each door bay.
  seg(HALLC.wallW - 6, HALLC.top - 14, (HALLC.wallE - HALLC.wallW) + 12, 12);
  for (const side of ["wallW", "wallE"]) {
    const wx = HALLC[side] - 6, doors = (side === "wallW" ? HALLC.doorsW : HALLC.doorsE).slice().sort((a, b) => a - b);
    let cur = HALLC.top;
    for (const dy of doors) { const g0 = dy - 22, g1 = dy + 22; if (g0 > cur) seg(wx, cur, 12, g0 - cur); cur = g1; }
    if (cur < HALLC.bottom) seg(wx, cur, 12, HALLC.bottom - cur);
  }
  // Greg's office shell: full walls, one gap at the south door.
  const o = OFFICE_BOX;
  seg(o.x - 4, o.y - 4, o.w + 8, 8);
  seg(o.x - 4, o.y, 8, o.h); seg(o.x + o.w - 4, o.y, 8, o.h);
  const dg0 = OFFICE_DOOR.x - OFFICE_DOOR.gap / 2, dg1 = OFFICE_DOOR.x + OFFICE_DOOR.gap / 2;
  seg(o.x - 4, o.y + o.h - 4, (dg0 - (o.x - 4)), 8); seg(dg1, o.y + o.h - 4, (o.x + o.w + 4) - dg1, 8);
  for (const f of FURN_BOXES) seg(f.x, f.y, f.w, f.h);
  return W;
}
const WALLS = buildWalls();
function hitWall(x, y, r) {
  r = r || 9;
  for (const w of WALLS) if (x > w.x - r && x < w.x + w.w + r && y > w.y - r && y < w.y + w.h + r) return true;
  return false;
}
/* Axis-separated move: try x with the old y, then y with the new x. A walker
   slides along walls and can never wedge diagonally into a corner. */
function moveCollide(px, py, nx, ny) {
  let x = px, y = py;
  if (!hitWall(nx, py)) x = nx;
  if (!hitWall(x, ny)) y = ny;
  return { x, y };
}
/* Camera boom clamp (fix wave 4): the third-person camera used to sit at a
   fixed 7.4-unit boom with no regard for the wall list, so in the office and
   the Commons it sank into walls and showed their insides. March out along
   the boom from the avatar and stop at the last sample before the wall
   list objects: checking only the endpoint is not enough, since the point
   past a wall is open air again and the boom would cross the wall to reach
   it. Twenty samples worst case, one hitWall each: negligible. Returns the
   avatar position itself if the first sample is already walled (the camera
   then sits at the avatar, looking out, never inside a wall). */
function clampBoom(ax, ay, cx, cy, extra) {
  let lx = ax, ly = ay;
  for (let t = 0.05; t <= 1.0001; t += 0.05) {
    const tt = Math.min(t, 1), x = ax + (cx - ax) * tt, y = ay + (cy - ay) * tt;
    if (hitWall(x, y, 4)) return { x: lx, y: ly };
    if (extra) for (const b of extra) if (x > b.x - 4 && x < b.x + b.w + 4 && y > b.y - 4 && y < b.y + b.h + 4) return { x: lx, y: ly };
    lx = x; ly = y;
  }
  return { x: cx, y: cy };
}
/* The Faculty Row door plates (fix wave 5): signage sprites hung at the
   door bays, 0.55 units (11 IMM px) off each corridor wall toward the
   corridor centre, 2.6 units (52 IMM px) wide along the hall. They are
   not walls, so the wave-4 boom clamp ignored them and the follow camera
   could park inside a sign. As plan-view boxes they join the boom test
   while the walker is in the hall zone; render3D also holds the hall
   camera below the sign band (plates span y 2.82..3.47 in world units). */
function hallSignBoxes() {
  const B = [];
  for (const bay of HALLC.doorsW) B.push({ x: HALLC.wallW + 5, y: bay - 26, w: 12, h: 52 });
  for (const bay of HALLC.doorsE) B.push({ x: HALLC.wallE - 17, y: bay - 26, w: 12, h: 52 });
  return B;
}
/* 2D fit: reserve a 64px top strip (HUD) and a 232px bottom dock on wide
   screens so no card ever parks under the chrome (fix wave 2 arithmetic). */
function fitMap(vw, vh) {
  const top = 64, bottom = vw > 900 ? 232 : 120;
  const availW = vw - 24, availH = Math.max(200, vh - top - bottom);
  const s = Math.min(availW / WORLD.w, availH / WORLD.h);
  return { s, ox: (vw - WORLD.w * s) / 2, oy: top + (availH - WORLD.h * s) / 2, top, bottom };
}

/* Streak math for the 2D home (phase 2). Days are YYYY-MM-DD keys; all
   arithmetic runs on UTC midnights so a day boundary can never shift a key.
   A streak counts back from today, or from yesterday when today has no
   check-in yet: a streak dies only after a full missed day. The week runs
   Sunday to Saturday and contains today. */
function dayShift(key, n) {
  const p = key.split("-"), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n));
  return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0");
}
function streakInfo(dayKeys, todayKey) {
  const set = new Set(dayKeys);
  let streak = 0, cur = set.has(todayKey) ? todayKey : dayShift(todayKey, -1);
  while (set.has(cur)) { streak++; cur = dayShift(cur, -1); }
  const p = todayKey.split("-"), dow = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay();
  const weekStart = dayShift(todayKey, -dow);
  let week = 0;
  for (let i = 0; i < 7; i++) if (set.has(dayShift(weekStart, i))) week++;
  return { streak, week, total: set.size };
}

/* Faculty availability (phase 2, amendment 2). The derivation is the whole
   rule: no live session means OUT, never an exception; a live session is
   AVAILABLE unless the faculty member set themselves Busy. Sample faculty
   (amendment 3) rotate on a 50-minute cycle, 20 available / 10 busy / 20
   out, with phases spread so the roster is never all available at once. */
function availabilityState(present, avail) {
  if (!present) return "out";
  return avail === "busy" ? "busy" : "available";
}
function samplePhase(i, n) { return Math.round(i * 50 / Math.max(1, n)); }
function sampleAvailAt(minuteOfDay, phase) {
  const m = (((minuteOfDay + phase) % 50) + 50) % 50;
  return m < 20 ? "available" : m < 30 ? "busy" : "out";
}
/* ================= PURE CORE END ================= */

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
window.__swHealth = { build: "reinvention-2026-11-29", errors: [] };
function swFail(where, e) {
  const msg = (e && e.message) || String(e);
  window.__swHealth.errors.push({ where, message: msg });
  window.__swHealth["fail:" + where] = msg;
  console.error("[SW]", where, e);
}
function guard(where, fn) { try { return fn(); } catch (e) { swFail(where, e); } }
let toastTimer = null;
function showToast(msg, ms) {
  const t = $("toast"); if (!t) return;
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, ms || 3400);
}

/* ---------- Supabase (same project, schema, and anon key as always) ---------- */
const SUPABASE_URL = "https://ftlcfpxdfiiiivmhbdth.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ0bGNmcHhkZmlpaWl2bWhiZHRoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4ODU5MjUsImV4cCI6MjExMTQ2MTkyNX0.E9CCI296OZdFc3Xld8QhCOoUS4prTrQYKSx5OjgOsv8";
let sb = null;
try { if (window.supabase) sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY); } catch (e) { sb = null; }
if (!sb) window.__swHealth.sb = "unavailable";

/* ---------- Shared state ---------- */
const AV_COLORS = [0x2E5E4E, 0x274690, 0x93322E, 0x7C3AED, 0x1D8A68, 0xB45F06, 0x31597F, 0x6D3FC4];
const you = { name: "Student", color: AV_COLORS[1], build: 0, el: null, av: null };
let currentSession = null, myProfile = null;
const IMM = { open: false, mode: "2d", view: "walk", x: 1100, y: 716, tx: 1100, ty: 716, dirX: 0, dirY: -1, moving: false, sitting: null, nearSeat: null, nearDoor: null, zone: null, lastT: 0, yaw: Math.PI }; // 2D first (phase 2): the map boots in 2D under the home; 3D is the experimental layer
function colorFor(name) { let h = 0; for (let i = 0; i < String(name).length; i++) h = (h * 31 + String(name).charCodeAt(i)) >>> 0; return AV_COLORS[h % AV_COLORS.length]; }
function logEvent(who, what) { /* activity feed is cut in this build; kept as a no-op so ported panel code runs unchanged */ }

/* ---------- Offices and twins (ported verbatim from the proven build) ---------- */
const OFFICES = [
  { name: "Prof. Greg Lucas", title: "Faculty, Entrepreneurship", course: "ENT 595: The Founder Residency", hours: "Mondays and Fridays, 11:00 AM to 12:00 PM Pacific", open: true, demo: true,
    pinned: ["Week 4 Operating Report rubric, on the desk", "Demo Day jury invitations, going out this week", "Office door rule: if it is open, walk in"],
    blurb: "The founding faculty office on the row, shown as a sample. Board reviews, venture questions, and the occasional hard truth about your evidence, delivered kindly." },
  { name: "Dr. Osei", title: "Faculty, Juries and Defenses", course: "Founder Defense panels", hours: "By appointment, booked through the Defense Clerk", open: false, demo: true,
    pinned: ["Friday defense roster", "Jury scoring sheets, sealed until the defense"],
    blurb: "The defense office. Knock and leave a note; jury business runs on a schedule, not on drop-ins." },
  { name: "Ruth D.", title: "Faculty, Academics", course: "Curriculum and the studio catalog", hours: "Tuesdays and Thursdays, 2:00 to 3:30 PM Pacific", open: true, demo: true,
    pinned: ["Studio catalog, next term draft", "Faculty twin charter template"],
    blurb: "Where courses get designed. Faculty and students both welcome when the door is open." },
];
let myOffice = null, visitingOffice = null;
const OFFICE_EXTRAS = {
  "Prof. Greg Lucas": {
    resources: [
      { type: "Reading", title: "The Founder Residency one-pager", note: "The course in one page: coursework ends, the company runs. Part 1 proposed, Part 2 proves." },
      { type: "Notes", title: "Sample Week 4 Operating Report (pAIgeBreaker)", note: "Deliberately basic. One page, the shipped thing with a live link, an honest map, one decision. This is the floor, not the ceiling." },
      { type: "Slides", title: "How to run a Tuesday board meeting", note: "Chair's deck: sprint first, evidence second, decision last. Twelve slides." },
      { type: "Video", title: "Welcome to my office (2 min)", note: "Video card. In production the recording plays here; this prototype carries the title card and the transcript line: walk in any time the door is open." },
      { type: "Reading", title: "ENT 595 syllabus, Founder Residency edition", note: "The full syllabus: rhythm, grading, the Ledger, and the Founder Defense Package." },
    ],
    twin: {
      expertise: "entrepreneurship, venture evidence, and AI in education",
      style: "Direct, warm, evidence first. Every claim gets a label: Known, Partly supported, Untested, or Contradicted.",
      latePolicy: "Weekly labs and Operating Reports: up to 3 days late at 10 percent per day, then not accepted. Sprints run in session; an approved absence makes the sprint up the same week. The final Founder Defense Package is not accepted late outside the Incomplete process. Week 4 carried a one-time extra week with no penalty for the holiday.",
      grading: "Reports are graded on the quality of the decision and the honesty of the evidence map, not on how big the numbers are. A pivot or a stop on strong evidence can earn full credit.",
      topics: [
        { keys: ["operating report", "report"], answer: "One page, investor-update format. The heart is the shipped thing with a live link. Then the honest map of where the venture actually stands, and one decision it forces. Stage decides which extras apply: a first landing page is a complete Week 4." },
        { keys: ["evidence", "interview", "ledger", "conversation"], answer: "Evidence beats opinion in this room. Log every conversation in the Ledger, AI and human both count, and grade yourself on decision impact, not volume. AI output is never evidence; it is a sparring partner." },
        { keys: ["build", "lovable", "replit", "Muse", "landing"], answer: "Build with Lovable, Replit, or Muse, your pick, and name the tool in your appendix disclosure. Ship the smallest real thing a stranger can touch, then watch what they do." },
        { keys: ["pivot", "gate"], answer: "A pivot is a decision, not a failure. Bring the evidence that contradicts the current path, name the narrower claim you can actually support, and the board will respect it. LockerBite narrowed; that was the right call." },
      ],
    },
  },
  "Dr. Osei": {
    resources: [
      { type: "Reading", title: "Founder Defense rubric", note: "Dossier 10, Pitch and Q and A 10, Advisory Working Session 4, Continuity Plan 6. Thirty points, all of them earned in public." },
      { type: "Notes", title: "Sample claim trace, annotated", note: "One claim followed from the pitch back through the Ledger to the raw conversation. This is the standard." },
    ],
    twin: {
      expertise: "defenses, juries, and claim tracing",
      style: "Socratic and calm. Short questions, long pauses, no rescue.",
      latePolicy: "Defense dates are fixed by the jury calendar and do not move. The Dossier is due with the package; a late Dossier reads as an unprepared founder.",
      grading: "The jury grades whether every number in the room can be traced to evidence in under a minute. Untraceable claims cost more than small numbers.",
      topics: [
        { keys: ["defense", "jury", "pitch"], answer: "Ten minutes of pitch, then the jury traces your three biggest claims. Bring the Ledger, not adjectives. If a claim is Untested, say so before they find it; honesty is scored." },
        { keys: ["trace", "claim"], answer: "Pick your biggest claim and walk it backwards: pitch line, report line, Ledger entry, raw notes. If any link is missing, that is your homework this week." },
      ],
    },
  },
  "Ruth D.": {
    resources: [
      { type: "Reading", title: "Studio catalog, next term draft", note: "Every course a studio, every studio a room in this campus. Draft for faculty review." },
      { type: "Notes", title: "Faculty twin charter template", note: "The one-page charter every licensed twin runs under: expertise, policies, style, and the line where the twin hands off to the human." },
    ],
    twin: {
      expertise: "curriculum design and faculty twin charters",
      style: "Precise and encouraging. Standards are high and stated early.",
      latePolicy: "Catalog and curriculum deadlines are accreditation deadlines; they are published a term ahead and they hold.",
      grading: "Course designs are reviewed against the studio standard: a real audience, real work, and a defense at the end.",
      topics: [
        { keys: ["twin", "charter"], answer: "A twin runs only under its human's charter: their expertise, their policies, their style, and a hard rule that grades, exceptions, and judgment calls belong to the human. Consent, compensation, and control stay with the faculty member." },
        { keys: ["course", "catalog", "studio"], answer: "In the studio catalog a course is a room, not a playlist: a crew, a build, a public gallery, and a defense. If a course cannot name its room, it is not ready for the catalog." },
      ],
    },
  },
};
const DEFAULT_EXTRA = (o) => ({
  resources: [],
  twin: {
    expertise: "their field, as chartered in their twin profile",
    style: "Their own teaching style, captured in their charter. This twin is newly licensed and still learning its human's voice.",
    latePolicy: "This office follows the standard course policy: weekly work up to 3 days late at 10 percent per day, then not accepted, unless the syllabus says otherwise.",
    grading: "Work is graded against the published rubric, and decision quality counts for more than number size.",
    topics: [],
  },
});
const twinThreads = {}, meetState = {};
function shelfFor(o) {
  const ex = OFFICE_EXTRAS[o.name] || DEFAULT_EXTRA(o);
  let items = ex.resources.slice();
  if (o.mine) { try { items = items.concat(JSON.parse(localStorage.getItem("sw-shelf") || "[]")); } catch (e) {} }
  return items;
}
function twinReply(o, q) {
  const ex = OFFICE_EXTRAS[o.name] || DEFAULT_EXTRA(o), t = ex.twin, ql = q.toLowerCase();
  if (/(meet|book|appointment|talk to|see (him|her|them|the human)|human)/.test(ql) && /(meet|book|appointment|talk|see|human)/.test(ql))
    return "That is exactly what the Request a meeting button below is for. The twin handles questions; the human handles you. Office hours here: " + o.hours + ". Send the request and the office agent holds the slot and sends the human your question in advance, so the meeting starts warm.";
  if (/late|extension|deadline|due|overdue/.test(ql)) return t.latePolicy;
  if (/grade|grading|rubric|score|points|credit/.test(ql)) return t.grading;
  if (/office hour|when.*(available|open)|hours/.test(ql)) return "Office hours: " + o.hours + ". When the door on Faculty Row is open, you can also just step in.";
  if (/who are you|are you real|twin|robot|ai\b/.test(ql)) return "I am the digital twin of " + o.name + ", licensed and chartered on their expertise in " + t.expertise + ", their policies, and their teaching style. I answer questions at any hour. Grades, exceptions, and judgment calls are never mine; those go to the human, and I will happily book you in.";
  for (const topic of t.topics) if (topic.keys.some((k) => ql.includes(k))) return topic.answer;
  const greg = /Greg Lucas/.test(o.name);
  if (greg && /demo day|defense|final package|december 20/.test(ql)) return "Demo Day is the Founder Defense: your Founder Defense Package is due Sunday, December 20, 2026, 11:59 PM Pacific. Dossier 10 points, pitch and Q and A 10, the advisory working session 4, and the continuity plan 6. You defend decisions with evidence, and a pivot or a stop on strong evidence can earn full credit. Grades reward decision quality, not number size.";
  if (greg && /operating report|one[- ]page|write my report|report structure/.test(ql)) return "The Operating Report is one page, in the investor-update format. The heart of it is the shipped thing with its live link, then what the evidence says this week, the decision you made because of it, and your updated numbers. Everything else is honest about your stage: a first landing page is a complete Week 4 at an early stage. Samples and a fill-in template are on my shelf, and they deliberately show the floor, not the ceiling.";
  if (/evidence|ledger|conversation log|claim label/.test(ql)) return "Evidence is the currency here. Your Ledger records real and AI conversations, and grading cares about the decision each conversation changed, never the blend or the count. Claims carry labels: Known, Partly supported, Untested, Contradicted. And the bright line: AI output is never evidence. Evidence is what real users, real data, and real money did.";
  if (/can i use ai|use ai\b|chatgpt|disclose|disclosure|cheat/.test(ql)) return "AI is authorized in this course by name, with disclosure. Name the tools you used in your appendix, including Muse, Lovable, and Replit for builds, and keep your process honest. What AI may never do is stand in as evidence: its output is a claim until the real world confirms it. Fabricated evidence is the integrity line.";
  if (greg && /dragonfire|agentic university|december 9|dec 9|build session/.test(ql)) return "On December 9 and 10, 2026, USV leadership gathers at the Franciscan Renewal Center to architect and build the AI Center University. The framing is Operation Dragonfire: agents carry the processing across thirteen departments, humans keep the judgment, and the growth math runs from a real IPEDS baseline of 477 students toward 20,000. This office is one working room of that university. For the full playbook, the human carries the booklet.";
  if (/auditor|framework|user analyst leader/.test(ql)) return "The framework taught here is User, Auditor, Analyst, Leader. User: really know what AI is and how it works. Auditor: question, double-check, and verify its output. Analyst: use it as an analysis partner. Leader: judge, direct, decide, and answer for outcomes. The exit standard is mid-career readiness: a degree plus a portfolio of agents, prompts, and workflows you built for a real industry.";
  if (/^(hi|hello|hey)\b/.test(ql)) return "Hello. Ask me about the course, the policies, or the work itself. Or say the word and I will point you to a meeting with the human.";
  return "That one sits past my charter, and a good twin says so instead of guessing. Two good moves: rephrase it as a course or policy question, or tap Request a meeting and put it to " + o.name + " directly. The human is the point of this office; I am the always-open door.";
}
function normName(n) { return String(n || "").toLowerCase().replace(/^(prof\.|dr\.)\s+/, "").replace(/\s+/g, " ").trim(); }
let dbOffices = [];
function hallOffices() {
  const seen = new Set(), out = [];
  for (const o of OFFICES.concat(dbOffices)) { const k = normName(o.name); if (seen.has(k)) continue; seen.add(k); out.push(o); }
  if (myOffice && !seen.has(normName(myOffice.name))) out.push(myOffice);
  return out;
}

/* Faculty availability, resolved live (amendment 2). A real office is IN
   only while a real session for its owner (or its named person) is on the
   presence channel; the session's self-set status picks available vs busy.
   Sample offices follow the sample rotation. Signed out is OUT, always. */
function computeOfficeState(o) {
  if (!o) return "out";
  if (presenceChannel) {
    const st = presenceChannel.presenceState();
    for (const k of Object.keys(st)) {
      const m = st[k] && st[k][0]; if (!m) continue;
      if ((o.ownerId && k === o.ownerId) || (!o.ownerId && m.name && normName(m.name) === normName(o.name))) return availabilityState(true, m.avail);
    }
  }
  if (typeof SAMPLE_FACULTY_NAMES !== "undefined" && SAMPLES_ON && SAMPLE_FACULTY_NAMES.indexOf(o.name) >= 0) return sampleFacultyState(o.name);
  return "out";
}
function availChipHTML(o) {
  const s = computeOfficeState(o);
  return s === "available" ? '<span class="avail-chip on">In office · Available for 1:1</span>'
    : s === "busy" ? '<span class="avail-chip busy">In office · Busy</span>'
    : '<span class="avail-chip out">Not in right now</span>';
}
let currentOfficePanel = null;
function refreshOfficeChip() {
  const chip = $("officeAvailChip");
  if (chip && currentOfficePanel) chip.innerHTML = availChipHTML(currentOfficePanel);
}
function refreshDoorLights() {
  if (!T3.doorLights) return;
  for (const d of T3.doorLights) { const s = d.office ? computeOfficeState(d.office) : "out"; d.mat.color.setHex(s === "available" ? 0x2FBF71 : s === "busy" ? 0xE8A33D : 0x3A4149); }
}

/* ---------- Auth and the gate ---------- */
let authMode = "login";
function setAuthMode(m) {
  authMode = m;
  $("tabLogin").classList.toggle("active", m === "login");
  $("tabSignup").classList.toggle("active", m === "signup");
  $("nameRow").hidden = m !== "signup";
  $("authSubmit").textContent = m === "login" ? "Log in" : "Create my account";
  $("authPassword").autocomplete = m === "login" ? "current-password" : "new-password";
}
$("tabLogin").addEventListener("click", () => setAuthMode("login"));
$("tabSignup").addEventListener("click", () => setAuthMode("signup"));
/* A successful auth ALWAYS ends in enterCampus, the one enter path (the old
   guest button used it too). Profile loading is best-effort: if it stumbles,
   the session still enters; a signed-in user must never be left at the gate. */
async function enterWith(session) {
  try { await applySession(session); } catch (e) { swFail("auth:apply", e); }
  enterCampus();
}
$("authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = $("authEmail").value.trim(), password = $("authPassword").value;
  const msg = $("authMsg"); msg.textContent = "";
  if (!sb) { msg.textContent = "Accounts are unreachable right now. Please try again in a moment."; return; }
  try {
    if (authMode === "signup") {
      const name = $("authName").value.trim() || "Student", role = $("authRole").value;
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { display_name: name, role } } });
      if (error) { msg.textContent = error.message; return; }
      if (data.user) {
        await sb.from("profiles").upsert({ id: data.user.id, email, display_name: name, role });
        if (role === "Faculty") await sb.from("offices").insert({ owner: data.user.id, name, title: "Faculty, University of Silicon Valley" });
      }
      if (!data.session) { msg.textContent = "Account created. Log in to enter."; setAuthMode("login"); return; }
      await enterWith(data.session);
    } else {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) { msg.textContent = error.message; return; }
      await enterWith(data.session);
    }
  } catch (err) { msg.textContent = "Sign-in failed. Please try again."; }
});
$("forgotBtn").addEventListener("click", async () => {
  const email = $("authEmail").value.trim();
  if (!email || !sb) { $("authMsg").textContent = "Type your email above first."; return; }
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + window.location.pathname });
  $("authMsg").textContent = error ? error.message : "Password reset email sent.";
});
async function applySession(session) {
  currentSession = session || null;
  myProfile = null; myOffice = null;
  if (session && sb) {
    you.name = (session.user.user_metadata && session.user.user_metadata.display_name) || "Student";
    try {
      const { data } = await sb.from("profiles").select("*").eq("id", session.user.id).single();
      if (data) { myProfile = data; you.name = data.display_name || you.name; }
    } catch (e) {}
    try {
      const { data } = await sb.from("offices").select("*").order("created_at");
      dbOffices = (data || []).map((r) => ({ id: r.id, ownerId: r.owner, name: r.name, title: r.title || "", course: r.course || "", hours: r.hours || "", blurb: r.blurb || "", open: r.is_open !== false, mine: r.owner === session.user.id }));
      myOffice = dbOffices.find((o) => o.mine) || null;
      if (myOffice) { myOffice.demo = false; }
    } catch (e) {}
  }
  you.color = colorFor(you.name);
  $("whoami").textContent = session ? you.name + (myProfile && myProfile.role ? " · " + myProfile.role : "") : "";
  if (typeof renderHallway3D === "function") guard("hall:refresh", renderHallway3D);
}
if (sb) {
  /* Session restore: a valid stored session enters the campus directly; the
     gate never renders over the world for a signed-in user. */
  sb.auth.getSession().then(async ({ data }) => {
    if (data.session) await enterWith(data.session);
    else applySession(null);
  }).catch(() => {});
  sb.auth.onAuthStateChange((event, session) => {
    applySession(session);
    if (session && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) enterCampus();
  });
}
$("signOutBtn").addEventListener("click", async () => { if (sb) await sb.auth.signOut(); await applySession(null); exitCampus(); });

/* Systems status: never leave the footer on "connecting..." */
(function sysStatus() {
  const dot = $("sysDot"), txt = $("sysStatus");
  if (!sb) { txt.textContent = "Campus systems: offline mode (panels and twins still work)"; return; }
  setTimeout(() => {
    if (txt.textContent.indexOf("connecting") >= 0) { txt.textContent = "Campus systems: ready"; dot.classList.add("live"); }
  }, 2500);
})();
function setSysLive() { const dot = $("sysDot"), txt = $("sysStatus"); if (dot) dot.classList.add("live"); if (txt) txt.textContent = "Campus systems: live (accounts, presence, database connected)"; }

/* ---------- Entry / exit ---------- */
$("exitBtn").addEventListener("click", exitCampus);
function enterCampus() {
  if (IMM.open) return;
  IMM.open = true;
  const gateEl = $("gate");
  gateEl.hidden = true; gateEl.style.display = "none"; // attribute, inline style, and the [hidden] CSS reset: three locks on the same door
  $("hud").hidden = false; $("immHint").hidden = false;
  try { // boot check, every entry: the gate must be truly gone, not just flagged
    const gd = window.getComputedStyle(gateEl).display;
    if (gd !== "none") swFail("gate:not-hidden", new Error("gate computed display is " + gd + " after enter"));
    else window.__swHealth.gate = "hidden-on-enter";
  } catch (e) {}
  const z = ZONES[0];
  IMM.x = IMM.tx = z.spawn.x; IMM.y = IMM.ty = z.spawn.y; IMM.dirX = z.face.x; IMM.dirY = z.face.y; IMM.yaw = Math.atan2(z.face.x, z.face.y); T3.camYaw = IMM.yaw; T3.camSnap = true;
  IMM.zone = null;
  $("whoami").textContent = you.name + (myProfile && myProfile.role ? " · " + myProfile.role : "");
  guard("mode", () => setMode(IMM.mode));
  guard("presence", startPresence);
  guard("classrooms", () => { if (typeof initClassrooms === "function") initClassrooms(); });
  showToast("Welcome in, " + you.name + ". Home first: your week, your streak, your badges.");
  syncZone(true);
  guard("home", showHome);
  guard("home:data", () => { loadHomeData(); });
  guard("samples", initSamples);
}
function exitCampus() {
  IMM.open = false;
  const gateEl = $("gate");
  gateEl.style.display = ""; gateEl.hidden = false;
  $("hud").hidden = true; $("immHint").hidden = true;
  $("gl").hidden = true; $("map2d").hidden = true; $("roomCard").hidden = true; $("home").hidden = true;
  closeSheet();
}

/* ---------- Presence (campus-floor-v1, as proven) ---------- */
let presenceChannel = null, presenceTimer = null;
const remotes = {}; // key -> { data, av3, dot, x, y }
function myPresenceKey() { return currentSession.user.id; }
let myAvail = "available"; // faculty self-set status (amendment 2): rides the presence payload, dies with the session
function myPresenceState() { return { name: you.name, x: Math.round(IMM.x), y: Math.round(IMM.y), dirX: IMM.dirX, dirY: IMM.dirY, color: you.color, sitting: IMM.sitting ? 1 : 0, role: myProfile ? myProfile.role : "Student", avail: myAvail }; }
function setMyAvail(v) {
  myAvail = v === "busy" ? "busy" : "available";
  if (presenceChannel) { try { presenceChannel.track(myPresenceState()); } catch (e) {} }
  guard("doorLights", refreshDoorLights);
  guard("officeChip", refreshOfficeChip);
}
function startPresence() {
  if (!sb || presenceChannel || !currentSession) return;
  presenceChannel = sb.channel("campus-floor-v1", { config: { presence: { key: myPresenceKey() } } });
  presenceChannel.on("presence", { event: "sync" }, renderRemotePresence);
  presenceChannel.subscribe(async (status) => { if (status === "SUBSCRIBED") { try { await presenceChannel.track(myPresenceState()); } catch (e) {} setSysLive(); } });
  presenceTimer = setInterval(() => { if (presenceChannel && IMM.open) { try { presenceChannel.track(myPresenceState()); } catch (e) {} } }, 2500);
}
function renderRemotePresence() {
  if (!presenceChannel) return;
  const st = presenceChannel.presenceState();
  let n = 0; const seen = new Set();
  for (const key of Object.keys(st)) {
    const m = st[key] && st[key][0]; if (!m) continue;
    n++;
    if (key === myPresenceKey()) continue;
    seen.add(key); upsertRemote(key, m);
  }
  for (const k of Object.keys(remotes)) if (!seen.has(k)) removeRemote(k);
  const totalHere = n + samplePresentCount();
  const pc = $("presenceCount"); if (pc) pc.textContent = totalHere;
  const pw = $("presenceWord"); if (pw) pw.textContent = totalHere === 1 ? "person" : "people";
  guard("dots", syncDots);
  guard("commonsPanel", () => { if (sheetKind === "commons") renderCommonsPanel(); });
  guard("facultyPanel", () => { if (sheetKind === "faculty") renderFacultyPanel(); });
  guard("homePresence", updateHomePresence);
  guard("officeChip", refreshOfficeChip);
  guard("doorLights", refreshDoorLights);
}
function upsertRemote(key, m) {
  let r = remotes[key];
  if (!r) {
    r = remotes[key] = { x: m.x, y: m.y, av3: null, dot: null };
    if (typeof makeAvatar3 === "function" && T3.ready) { try { r.av3 = makeAvatar3(m.color, m.name, false); T3.scene.add(r.av3.grp); } catch (e) { swFail("remote:avatar", e); } }
    const d = document.createElement("div"); d.className = "avdot clickable"; d.style.background = "#" + (m.color || 0x274690).toString(16).padStart(6, "0");
    if (m.role === "Faculty") d.classList.add("fac");
    d.innerHTML = esc(initials(m.name)) + '<span class="avname">' + esc(m.name) + (m.role === "Faculty" ? ' <span class="avtag">Faculty</span>' : "") + "</span>";
    d.addEventListener("click", (e) => { e.stopPropagation(); const md = r.data || m; const z = zoneAt(md.x || 0, md.y || 0); showPersonCard(md.name || "Someone", md.role === "Faculty" ? "Faculty" : "Student", [z ? "In " + z.name + " right now." : "On campus right now."], e.clientX, e.clientY); });
    $("world2d").appendChild(d); r.dot = d;
  }
  r.data = m; r.tx = m.x; r.ty = m.y;
}
/* Mini-profile card: the inspection surface for every marker (amendments
   1 and 3). Real people show their role; sample people show their sample
   tag, plainly. */
function showPersonCard(title, tag, lines, x, y) {
  const card = $("personCard"); if (!card) return;
  $("personBody").innerHTML = "<h3>" + esc(title) + '</h3><span class="pc-tag">' + esc(tag) + "</span>" + (lines || []).map((l) => "<p>" + esc(l) + "</p>").join("");
  card.hidden = false;
  card.style.left = Math.min(window.innerWidth - 246, Math.max(10, x - 115)) + "px";
  card.style.top = Math.min(window.innerHeight - 200, Math.max(66, y - 160)) + "px";
}
$("personClose").addEventListener("click", () => { $("personCard").hidden = true; });
document.addEventListener("click", (e) => { const c = $("personCard"); if (c && !c.hidden && !e.target.closest("#personCard")) c.hidden = true; });
function removeRemote(key) {
  const r = remotes[key]; if (!r) return;
  if (r.av3 && T3.scene) T3.scene.remove(r.av3.grp);
  if (r.dot) r.dot.remove();
  delete remotes[key];
}
function initials(n) { return String(n || "?").replace(/^(Prof\.|Dr\.)\s+/, "").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase(); }

/* ================= 3D ENGINE ================= */
const SW3 = { wall: 0xF2EEE6, wallFeature: 0xE9E2D2, navy: 0x16294F, navyText: 0x16294F, orange: 0xF26522, gold: 0xC79A3B, led: 0xA8DCF0, slate: 0x46536B, metal: 0x9AA7B4, metalDark: 0x5B6672, wood: 0x9A6B42, woodDark: 0x5F4630, teal: 0x1D8A68 };
const T3 = { ready: false, seats: [], doors: [], avatars: {}, camYaw: Math.PI, camSnap: true, officeState: "idle", officeReady: false };
function box3(w, h, d, color, x, y, z, parent, opts) {
  opts = opts || {};
  let map = opts.map || null;
  if (map && (opts.repX || opts.repY)) { map = map.clone(); map.needsUpdate = true; map.repeat.set(opts.repX || 1, opts.repY || 1); }
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, map, roughness: opts.rough != null ? opts.rough : 0.85, metalness: opts.metal || 0, envMapIntensity: opts.env != null ? opts.env : 0.35 }));
  m.position.set(x, y, z); m.castShadow = !opts.noShadow; m.receiveShadow = true;
  (parent || T3.scene).add(m); return m;
}
function labelSprite(text, sub, wUnits) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = sub ? 256 : 192;
  const g = c.getContext("2d");
  g.textAlign = "center";
  g.font = "800 86px system-ui, sans-serif"; const tw = g.measureText(text).width;
  let sw = 0; if (sub) { g.font = "600 58px system-ui, sans-serif"; sw = g.measureText(sub).width; }
  const pillW = Math.min(1004, Math.max(190, Math.max(tw, sw) + 130));
  g.shadowColor = "rgba(10,22,44,0.30)"; g.shadowBlur = 22; g.shadowOffsetY = 8;
  const pillGrad = g.createLinearGradient(0, 10, 0, 10 + (sub ? 236 : 172)); pillGrad.addColorStop(0, "rgba(219,240,250,0.95)"); pillGrad.addColorStop(1, "rgba(178,220,242,0.88)"); g.fillStyle = pillGrad; g.beginPath(); g.roundRect((1024 - pillW) / 2, 10, pillW, (sub ? 236 : 172), 40); g.fill(); g.fillStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.roundRect((1024 - pillW) / 2 + 26, 22, pillW - 52, 16, 8); g.fill();
  g.shadowColor = "transparent"; g.shadowBlur = 0; g.shadowOffsetY = 0;
  g.strokeStyle = "rgba(46,156,196,0.5)"; g.lineWidth = 3; g.beginPath(); g.roundRect((1024 - pillW) / 2, 10, pillW, (sub ? 236 : 172), 40); g.stroke();
  g.fillStyle = "#F26522"; g.beginPath(); g.roundRect((1024 - pillW) / 2 + 12, 34, 14, (sub ? 236 : 172) - 48, 7); g.fill();
  g.fillStyle = "#16294F"; g.font = "800 86px system-ui, sans-serif";
  g.fillText(text, 512, sub ? 118 : 122);
  if (sub) { g.fillStyle = "#33475E"; g.font = "600 58px system-ui, sans-serif"; g.fillText(sub, 512, 200); }
  const t = new THREE.CanvasTexture(c);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  const lw = (wUnits || 7.5) * (pillW + 20) / 1024; s.scale.set(lw, lw * (sub ? 0.255 : 0.19), 1);
  return s;
}
function plateSprite(text, sub, wUnits) { // navy signage plate, white text
  const c = document.createElement("canvas"); c.width = 1024; c.height = sub ? 256 : 176;
  const g = c.getContext("2d");
  g.fillStyle = "#16294F"; g.beginPath(); g.roundRect(6, 6, 1012, (sub ? 244 : 164), 26); g.fill();
  g.fillStyle = "#A8DCF0"; g.fillRect(40, 6, 944, 7);
  g.textAlign = "center"; g.fillStyle = "#FFFFFF"; g.font = "800 78px system-ui, sans-serif";
  g.fillText(text, 512, sub ? 112 : 112);
  if (sub) { g.fillStyle = "#BFD2EA"; g.font = "600 52px system-ui, sans-serif"; g.fillText(sub, 512, 196); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  const lw = wUnits || 6; s.scale.set(lw, lw * (sub ? 0.25 : 0.172), 1);
  return s;
}
function artTexture(variant) {
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 320; const g = cv.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 320); grad.addColorStop(0, variant ? "#274690" : "#0F2040"); grad.addColorStop(1, variant ? "#7FB2D9" : "#274690");
  g.fillStyle = grad; g.fillRect(0, 0, 256, 320);
  g.strokeStyle = "#7FE0A8"; g.lineWidth = 4; g.beginPath();
  for (let x = 0; x <= 256; x += 8) { const y = 200 + Math.sin(x / (variant ? 18 : 26)) * (variant ? 26 : 44) * Math.cos(x / 61); x === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
  g.stroke();
  g.fillStyle = "#F26522"; [[52, 74], [128, 52], [198, 88]].forEach(([x, y], i) => { g.beginPath(); g.arc(x, y, 16 + i * 5, 0, Math.PI * 2); g.fill(); });
  g.fillStyle = "rgba(255,255,255,.92)"; g.font = "800 25px system-ui"; g.fillText(variant ? "SIGNAL / NOISE" : "ORBIT STUDY", 22, 292);
  g.font = "600 15px system-ui"; g.fillStyle = "rgba(255,255,255,.75)"; g.fillText("Student work · ENT 595", 22, 268);
  return new THREE.CanvasTexture(cv);
}
function booksTexture() {
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 256; const g = cv.getContext("2d");
  g.fillStyle = "#5F4630"; g.fillRect(0, 0, 256, 256);
  const cols = ["#274690", "#93322E", "#1D8A68", "#C79A3B", "#7C3AED", "#31597F", "#B45F06"];
  for (let shelf = 0; shelf < 3; shelf++) { const y0 = 14 + shelf * 82; let x = 10;
    while (x < 240) { const w = 9 + Math.random() * 13; g.fillStyle = cols[(Math.random() * cols.length) | 0]; g.fillRect(x, y0 + 8, w, 58); x += w + 3; }
    g.fillStyle = "#3E2C1D"; g.fillRect(0, y0 + 70, 256, 8); }
  return new THREE.CanvasTexture(cv);
}
function medallionTexture() {
  const cv = document.createElement("canvas"); cv.width = cv.height = 512; const g = cv.getContext("2d");
  g.fillStyle = "#E4DCCB"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#F26522"; g.lineWidth = 16; g.beginPath(); g.arc(256, 256, 218, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#16294F"; g.beginPath(); g.arc(256, 256, 168, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#F2B183"; g.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.moveTo(256, 256); g.arc(256, 256, 150, a, a + 0.32); g.fill(); }
  g.fillStyle = "#FFFFFF"; g.font = "800 74px system-ui"; g.textAlign = "center"; g.fillText("USV", 256, 282);
  return new THREE.CanvasTexture(cv);
}
/* ---------- Procedural realism textures ----------
   Canvas-generated at boot: zero network payload, shared through TEXC, drawn
   at real-world scale (1 unit = 1 m). Each canvas carries its own albedo, so
   mapped materials pass white (or a light tint) as their color and nothing
   double-darkens. */
const TEXC = {};
function cnv(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function speckle(g, w, h, n, a) { for (let i = 0; i < n; i++) { g.fillStyle = Math.random() > 0.5 ? "#000" : "#FFF"; g.globalAlpha = Math.random() * a; g.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6); } g.globalAlpha = 1; }
function streaks(g, w, h, cols, n, horiz, alpha) {
  for (let i = 0; i < n; i++) {
    g.strokeStyle = cols[(Math.random() * cols.length) | 0]; g.globalAlpha = 0.04 + Math.random() * alpha; g.lineWidth = 0.8 + Math.random() * 2.2; g.beginPath();
    if (horiz) { const y = Math.random() * h; g.moveTo(-4, y); g.bezierCurveTo(w * 0.3, y + (Math.random() * 7 - 3.5), w * 0.7, y + (Math.random() * 7 - 3.5), w + 4, y); }
    else { const x = Math.random() * w; g.moveTo(x, -4); g.bezierCurveTo(x + (Math.random() * 7 - 3.5), h * 0.3, x + (Math.random() * 7 - 3.5), h * 0.7, x, h + 4); }
    g.stroke();
  }
  g.globalAlpha = 1;
}
function texOf(key, c) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return (TEXC[key] = t); }
function woodTexture() { // oak, grain along the length; one canvas = 2 m of boards
  if (TEXC.wood) return TEXC.wood;
  const [c, g] = cnv(512, 512);
  g.fillStyle = "#B0824F"; g.fillRect(0, 0, 512, 512);
  streaks(g, 512, 512, ["#7A5527", "#8A6238", "#5F4322"], 120, true, 0.10);
  streaks(g, 512, 512, ["#D9AE77", "#E8C48C"], 70, true, 0.08);
  for (let y = 0; y <= 512; y += 128) { g.fillStyle = "rgba(56,36,14,0.6)"; g.fillRect(0, y, 512, 2); g.fillStyle = "rgba(255,238,205,0.22)"; g.fillRect(0, y + 2, 512, 1); }
  speckle(g, 512, 512, 420, 0.05);
  return texOf("wood", c);
}
function woodVTexture() { // the same oak with the grain running vertical (wall battens)
  if (TEXC.woodV) return TEXC.woodV;
  const [c, g] = cnv(512, 512);
  g.fillStyle = "#AE7C4B"; g.fillRect(0, 0, 512, 512);
  streaks(g, 512, 512, ["#7A5527", "#8A6238", "#5F4322"], 120, false, 0.10);
  streaks(g, 512, 512, ["#D9AE77", "#E8C48C"], 70, false, 0.08);
  speckle(g, 512, 512, 420, 0.05);
  return texOf("woodV", c);
}
function darkWoodTexture() { // walnut, for door frames and the teacher desk
  if (TEXC.dwood) return TEXC.dwood;
  const [c, g] = cnv(512, 512);
  g.fillStyle = "#6E4B2D"; g.fillRect(0, 0, 512, 512);
  streaks(g, 512, 512, ["#4A3018", "#3E2812"], 110, true, 0.11);
  streaks(g, 512, 512, ["#8A6238", "#9C7444"], 60, true, 0.08);
  for (let y = 0; y <= 512; y += 170) { g.fillStyle = "rgba(30,18,6,0.55)"; g.fillRect(0, y, 512, 2); }
  speckle(g, 512, 512, 380, 0.05);
  return texOf("dwood", c);
}
function wallTexture() { // warm plaster: faint blotches and grain, never flat
  if (TEXC.wall) return TEXC.wall;
  const [c, g] = cnv(512, 512);
  g.fillStyle = "#F6F2EA"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 7; i++) { const x = Math.random() * 512, y = Math.random() * 512, r = 90 + Math.random() * 150; const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, "rgba(120,110,95,0.05)"); rg.addColorStop(1, "rgba(120,110,95,0)"); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); }
  speckle(g, 512, 512, 2600, 0.045);
  return texOf("wall", c);
}
function slateTexture() { // large stone tiles with honest seams
  if (TEXC.slate) return TEXC.slate;
  const [c, g] = cnv(512, 512);
  g.fillStyle = "#4C586C"; g.fillRect(0, 0, 512, 512);
  for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) { const v = (Math.random() * 14 - 7) | 0; g.fillStyle = "rgb(" + (76 + v) + "," + (88 + v) + "," + (108 + v) + ")"; g.fillRect(tx * 256 + 3, ty * 256 + 3, 250, 250); }
  streaks(g, 512, 512, ["#39445A", "#5E6E88"], 60, true, 0.07);
  g.fillStyle = "rgba(16,20,28,0.85)"; g.fillRect(0, 254, 512, 4); g.fillRect(254, 0, 4, 512);
  speckle(g, 512, 512, 2400, 0.06);
  return texOf("slate", c);
}
function fabricTexture() { // light-grey weave; the material color does the tinting
  if (TEXC.fabric) return TEXC.fabric;
  const [c, g] = cnv(256, 256);
  g.fillStyle = "#C9CDD2"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(40,44,52,0.10)";
  for (let i = 0; i < 256; i += 3) { g.fillRect(0, i, 256, 1); g.fillRect(i, 0, 1, 256); }
  speckle(g, 256, 256, 900, 0.05);
  return texOf("fabric", c);
}
function floorTexture() { // pale large-format stone, four 1 m tiles per canvas
  if (TEXC.floor) return TEXC.floor;
  const [c, g] = cnv(512, 512);
  g.fillStyle = "#EFE9DC"; g.fillRect(0, 0, 512, 512);
  for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 4; tx++) { const v = (Math.random() * 10 - 5) | 0; g.fillStyle = "rgb(" + (239 + v) + "," + (233 + v) + "," + (220 + v) + ")"; g.fillRect(tx * 128 + 1, ty * 128 + 1, 126, 126); }
  g.fillStyle = "rgba(122,112,96,0.5)";
  for (let i = 0; i <= 512; i += 128) { g.fillRect(0, i - 1, 512, 2); g.fillRect(i - 1, 0, 2, 512); }
  speckle(g, 512, 512, 2200, 0.05);
  return texOf("floor", c);
}
function groundTexture() { // the landscape apron: soft mottled ground, no grid, no tiles
  if (TEXC.ground) return TEXC.ground;
  const [c, g] = cnv(512, 512);
  g.fillStyle = "#B3BBA2"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) { const x = Math.random() * 512, y = Math.random() * 512, r = 60 + Math.random() * 170; const rg = g.createRadialGradient(x, y, 0, x, y, r); const tone = Math.random() > 0.5 ? "138,146,120" : "196,198,178"; rg.addColorStop(0, "rgba(" + tone + ",0.16)"); rg.addColorStop(1, "rgba(" + tone + ",0)"); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); }
  speckle(g, 512, 512, 3200, 0.035);
  return texOf("ground", c);
}
function aoTexture() { // one soft radial gradient, reused by every contact-grounding patch
  if (TEXC.ao) return TEXC.ao;
  const [c, g] = cnv(128, 128);
  const rg = g.createRadialGradient(64, 64, 6, 64, 64, 62);
  rg.addColorStop(0, "rgba(24,20,12,0.62)"); rg.addColorStop(0.62, "rgba(24,20,12,0.28)"); rg.addColorStop(1, "rgba(24,20,12,0)");
  g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); return (TEXC.ao = t);
}
/* A soft fake-AO patch: grounds furniture clusters and wall bases at zero
   light cost (realism addendum, fix wave 3). One shared texture, depthWrite
   off, drawn just above the floor it sits on. */
function aoPatch(parent, w, d, x, z, y, op) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: aoTexture(), transparent: true, opacity: op == null ? 0.5 : op, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; (parent || T3.scene).add(m); return m;
}
function carpetTexture() { // the hallway runner, drawn at the runner's own proportions
  if (TEXC.carpet) return TEXC.carpet;
  const [c, g] = cnv(256, 1024);
  g.fillStyle = "#22314F"; g.fillRect(0, 0, 256, 1024);
  speckle(g, 256, 1024, 9000, 0.07);
  g.strokeStyle = "rgba(199,154,59,0.85)"; g.lineWidth = 5; g.strokeRect(20, 20, 216, 984);
  g.strokeStyle = "rgba(168,220,240,0.35)"; g.lineWidth = 2; g.strokeRect(36, 36, 184, 952);
  return texOf("carpet", c);
}
function metalTexture() { // brushed aluminium, grain running vertical
  if (TEXC.metal) return TEXC.metal;
  const [c, g] = cnv(256, 256);
  g.fillStyle = "#B7BFC7"; g.fillRect(0, 0, 256, 256);
  streaks(g, 256, 256, ["#8E979F", "#6E777F"], 150, false, 0.10);
  streaks(g, 256, 256, ["#DDE3E8", "#FFFFFF"], 90, false, 0.08);
  return texOf("metal", c);
}
function noticeTexture() { // cork board with pinned notices (a people-signal, kept subtle)
  if (TEXC.notice) return TEXC.notice;
  const [c, g] = cnv(512, 340);
  g.fillStyle = "#C2A173"; g.fillRect(0, 0, 512, 340);
  speckle(g, 512, 340, 5200, 0.09);
  const paper = (x, y, w, h, head) => { g.save(); g.translate(x, y); g.rotate((Math.random() - 0.5) * 0.05); g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(3, 4, w, h); g.fillStyle = "#FBF8F1"; g.fillRect(0, 0, w, h); g.fillStyle = head; g.fillRect(12, 12, w - 24, 12); g.fillStyle = "rgba(40,48,64,0.55)"; for (let ly = 40; ly < h - 12; ly += 13) g.fillRect(12, ly, w - 24 - Math.random() * 30, 5); g.fillStyle = "#C0392B"; g.beginPath(); g.arc(w / 2, 7, 5, 0, Math.PI * 2); g.fill(); g.restore(); };
  paper(28, 30, 130, 170, "#F26522"); paper(178, 44, 150, 120, "#274690"); paper(348, 28, 132, 180, "#1D8A68"); paper(96, 216, 150, 104, "#C79A3B"); paper(286, 228, 170, 92, "#16294F");
  return texOf("notice", c);
}
function scaleEnv() {
  if (!T3.scene) return;
  T3.scene.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial && o.material.envMapIntensity === 1) o.material.envMapIntensity = 0.45; });
}
function initThree() {
  if (T3.ready) return;
  const gl = $("gl");
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.06;
  gl.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xDFE9F2);
  scene.fog = new THREE.Fog(0xDFE9F2, 130, 320);
  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 600);
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  } catch (e) { swFail("three:ibl", e); }
  scene.add(new THREE.HemisphereLight(0xEAF4FF, 0xCBBFA5, 0.5));
  const sun = new THREE.DirectionalLight(0xFFE9C2, 1.12);
  sun.position.set(38, 74, -6); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -70; sun.shadow.camera.right = 70; sun.shadow.camera.top = 70; sun.shadow.camera.bottom = -70; sun.shadow.camera.near = 10; sun.shadow.camera.far = 260;
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03;
  sun.target.position.set(-4, 0, 12); scene.add(sun); scene.add(sun.target);
  const fill = new THREE.DirectionalLight(0xDCE9F5, 0.28); // sky bounce off the shaded side: no shadows, just lift, so no corner goes muddy
  fill.position.set(-42, 48, 44); scene.add(fill);
  Object.assign(T3, { renderer, scene, camera, camPos: new THREE.Vector3(0, 3.4, 9), camTgt: new THREE.Vector3(0, 1, 0) });
  // The building plate and the light-guide spine.
  const plate = box3(112, 0.24, 52, 0xD8D2C2, -2, -0.12, 12.5, scene, { rough: 0.95, map: floorTexture(), repX: 16, repY: 8 }); plate.castShadow = false;
  /* Ground the building (realism addendum, fix wave 3): a plaza border band
     at the plate's edge, then a soft landscape apron running out into the
     fog, so no reachable camera sees the rooms sitting as boxes on an
     endless tiled void. One extra plane, one shared texture. */
  guard("build:grounds", () => {
    const band = box3(118, 0.1, 58, 0xC4B498, -2, -0.2, 12.5, scene, { rough: 1 }); band.castShadow = false;
    const gt = groundTexture().clone(); gt.needsUpdate = true; gt.repeat.set(7, 7);
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(760, 760), new THREE.MeshStandardMaterial({ map: gt, roughness: 1, envMapIntensity: 0.25 }));
    apron.rotation.x = -Math.PI / 2; apron.position.set(-2, -0.26, 12.5); apron.receiveShadow = true; scene.add(apron);
  });
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x0B1B33, emissive: SW3.led, emissiveIntensity: 0.9, roughness: 0.4 });
  const strip1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 40), ledMat); strip1.position.set(0, 0.02, 12); scene.add(strip1);
  const strip2 = new THREE.Mesh(new THREE.BoxGeometry(62, 0.03, 0.18), ledMat); strip2.position.set(-4, 0.02, 24), scene.add(strip2);
  for (const z of ZONES) {
    const f = box3(z.w / 20, 0.12, z.h / 20, z.floor, w2uX(z.x + z.w / 2), 0.06, w2uZ(z.y + z.h / 2), scene, { rough: 0.9, map: floorTexture(), repX: (z.w / 20) / 4, repY: (z.h / 20) / 4 }); f.castShadow = false;
    const lab = labelSprite(z.name, z.sub, 8.5); lab.position.set(w2uX(z.x + z.w / 2), 6.6, w2uZ(z.y) - 1); scene.add(lab);
  }
  guard("build:commons", buildCommons);
  guard("build:classroom", buildClassroom);
  guard("build:faculty", buildFaculty);
  T3.ready = true;
  scaleEnv();
  window.__swHealth.three = "ready";
}
function buildCommons() {
  const s = T3.scene, cx = 0, cz = 0; // Commons center in units
  // North focal wall: slate tile field, oak battens, amber underlight, warm cove at the top.
  box3(15.4, 5.6, 0.3, 0xFFFFFF, cx, 2.8, cz - 8.85, s, { map: slateTexture(), repX: 3, repY: 1.1, rough: 0.65, env: 0.4 });
  for (let i = 0; i < 11; i++) box3(0.62, 4.6, 0.14, 0xFFFFFF, cx - 5 + i, 2.7, cz - 8.62, s, { map: woodVTexture(), rough: 0.55 });
  const amb = new THREE.Mesh(new THREE.BoxGeometry(13, 0.09, 0.09), new THREE.MeshStandardMaterial({ color: 0x201404, emissive: 0xF2A541, emissiveIntensity: 1.1 }));
  amb.position.set(cx, 0.32, cz - 8.6); s.add(amb);
  const cove = new THREE.Mesh(new THREE.BoxGeometry(13, 0.07, 0.07), new THREE.MeshStandardMaterial({ color: 0x201404, emissive: 0xFFD9A0, emissiveIntensity: 1.3 }));
  cove.position.set(cx, 5.32, cz - 8.55); s.add(cove);
  // Gallery hang: student work flanking the focal wall.
  [-9.6, 9.6].forEach((x, i) => {
    box3(3.3, 4.1, 0.1, SW3.navy, cx + x, 2.6, cz - 8.8, s, { rough: 0.5, metal: 0.15, env: 0.5 });
    const art = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 3.6), new THREE.MeshStandardMaterial({ map: artTexture(i), roughness: 0.32, envMapIntensity: 0.6 }));
    art.position.set(cx + x, 2.6, cz - 8.72); s.add(art);
  });
  // Medallion: the one focal point on the floor.
  const med = new THREE.Mesh(new THREE.CircleGeometry(2.7, 48), new THREE.MeshStandardMaterial({ map: medallionTexture(), roughness: 0.55, envMapIntensity: 0.5 }));
  med.rotation.x = -Math.PI / 2; med.position.set(cx, 0.135, cz); med.receiveShadow = true; s.add(med);
  // Sofa clusters (footprints match FURN_BOXES).
  const sofa = (fx, fz, ry) => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.55, 1.9), new THREE.MeshStandardMaterial({ color: 0x2B4C8C, map: fabricTexture(), roughness: 0.96, envMapIntensity: 0.25 })); base.position.y = 0.42; base.castShadow = true; g.add(base);
    const back = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.85, 0.45), new THREE.MeshStandardMaterial({ color: 0x24406F, map: fabricTexture(), roughness: 0.96, envMapIntensity: 0.25 })); back.position.set(0, 0.95, -0.75); back.castShadow = true; g.add(back);
    [-1.95, 1.95].forEach((ax) => { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 1.9), new THREE.MeshStandardMaterial({ color: 0x24406F, map: fabricTexture(), roughness: 0.96, envMapIntensity: 0.25 })); arm.position.set(ax, 0.85, 0); g.add(arm); });
    g.position.set(fx, 0.12, fz); g.rotation.y = ry; s.add(g);
  };
  sofa(-4.8, -4.2, 0); sofa(4.8, -4.2, 0); sofa(0, 5.3, Math.PI);
  // Reading corner: bookcases on the west wall, a table, chairs.
  const bt = booksTexture(); bt.anisotropy = 8;
  [-1.5, 2.2].forEach((z) => { const bc = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.4, 3.4), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.85 })); bc.position.set(-11, 1.82, z); bc.castShadow = true; s.add(bc); });
  box3(3.2, 0.16, 2, 0xFFFFFF, -9, 0.85, -0.5, s, { map: woodTexture(), rough: 0.5 });
  [[-9, 0.3], [-9, -1.3]].forEach(([x, z]) => box3(0.5, 0.75, 0.5, SW3.metalDark, x, 0.45, z, s, { metal: 0.5, rough: 0.45 }));
  // Coffee point on the east wall.
  box3(1.1, 0.14, 4.4, 0xFFFFFF, 10.6, 0.95, 0, s, { map: darkWoodTexture(), rough: 0.5 });
  box3(0.7, 0.8, 0.9, 0xFFFFFF, 10.6, 1.4, -0.8, s, { map: metalTexture(), metal: 0.85, rough: 0.38, env: 1.2 });
  // Pendant lights: brushed-metal shades on cords, warm glowing undersides.
  [[-4.8, -4.2], [4.8, -4.2], [0, 0], [0, 5.3]].forEach(([x, z]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.22, 20), new THREE.MeshStandardMaterial({ map: metalTexture(), color: 0xFFFFFF, metalness: 0.8, roughness: 0.35, envMapIntensity: 0.9 }));
    p.position.set(x, 5.4, z); p.castShadow = true; s.add(p);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.3, 6), new THREE.MeshStandardMaterial({ color: 0x2A3444, roughness: 0.7 }));
    cord.position.set(x, 6.15, z); s.add(cord);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), new THREE.MeshStandardMaterial({ color: 0x1A1206, emissive: 0xFFE9BE, emissiveIntensity: 1.7, roughness: 0.6 }));
    glow.rotation.x = Math.PI / 2; glow.position.set(x, 5.28, z); s.add(glow);
  });
  // Two suspended light slots over the middle of the room: dark frames, warm cores.
  [[-3.4, 1.8], [3.4, 1.8]].forEach(([x, z]) => {
    box3(5.6, 0.09, 0.72, 0x2A3444, x, 5.95, z, s, { metal: 0.4, rough: 0.5 });
    const core = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.05, 0.44), new THREE.MeshStandardMaterial({ color: 0x1A1206, emissive: 0xFFF1D6, emissiveIntensity: 1.5 }));
    core.position.set(x, 5.9, z); s.add(core);
  });
  // Seats: sofas + reading chairs.
  const seat = (ux, uz, ry) => T3.seats.push({ ux, uz, ry, immX: u2wX(ux), immY: u2wY(uz) });
  seat(-4.8, -4.05, 0); seat(4.8, -4.05, 0); seat(-1.4, 5.05, Math.PI); seat(1.4, 5.05, Math.PI);
  seat(-8.1, -0.5, -Math.PI / 2); seat(-9.9, -0.5, Math.PI / 2);
  // Contact grounding (realism addendum): soft AO under the clusters and the focal wall base.
  guard("build:commons-ao", () => {
    aoPatch(s, 5.8, 3.2, -4.8, -4.2, 0.135, 0.5); aoPatch(s, 5.8, 3.2, 4.8, -4.2, 0.135, 0.5); aoPatch(s, 6.4, 3.2, 0, 5.3, 0.135, 0.5);
    aoPatch(s, 17, 1.8, 0, -8.45, 0.135, 0.32);
    aoPatch(s, 2.4, 8.6, -10.9, 0.35, 0.135, 0.45); aoPatch(s, 4.0, 2.8, -9, -0.5, 0.135, 0.4); aoPatch(s, 2.2, 5.4, 10.5, 0, 0.135, 0.4);
  });
  // The greeter: a person, protected. Local only, never a presence avatar.
  const host = makeAvatar3(SW3.teal, "Commons Host", false);
  host.grp.position.set(1.8, 0.12, 6.4); host.grp.rotation.y = Math.PI; s.add(host.grp);
  T3.host = host;
  const hl = labelSprite("Commons Host", "say hello", 3.4); hl.position.set(1.8, 2.6, 6.4); s.add(hl);
  /* Fix wave 5: this floating sign is a label too. It gets a base scale
     and a place in the clamp list (T3.extraLabels), which the wave-4
     clamp never reached. */
  hl.userData.baseScale = { x: hl.scale.x, y: hl.scale.y };
  (T3.extraLabels = T3.extraLabels || []).push(hl);
}
/* The Classroom: proven GLB placement and dressing, with a procedural shell
   fallback behind a 15s watchdog. The room opens either way. */
function buildClassroom() {
  const z = ZONES.find((zz) => zz.id === "classroom");
  dressClassroom(z, 0.12);
  let settled = false;
  const fallback = (why) => { if (settled) return; settled = true; swFail("build:classroom-glb", new Error(why)); guard("build:classroom-shell", () => classroomShell(z)); if (window.__swHealth) window.__swHealth.classroom = "procedural-fallback"; };
  const timer = setTimeout(() => fallback("GLB load timed out after 15s"), 15000);
  const go = () => {
    try {
      const emb = window.GLB_CLASSROOM; if (!emb) { clearTimeout(timer); fallback("asset missing"); return; }
      const bin = Uint8Array.from(atob(emb), (c) => c.charCodeAt(0));
      new THREE.GLTFLoader().parse(bin.buffer, "", (gltf) => {
        clearTimeout(timer); if (settled) return; settled = true;
        try {
          const sc = gltf.scene;
          sc.updateMatrixWorld(true);
          const kill = [];
          sc.traverse((o) => { if (o.isMesh) { const b = new THREE.Box3().setFromObject(o); const sz = new THREE.Vector3(); b.getSize(sz); const c = new THREE.Vector3(); b.getCenter(c); if (sz.x > 8 && sz.y > 3 && sz.z < 0.2 && c.z > 3) kill.push(o); } });
          kill.forEach((o) => { if (o.parent) o.parent.remove(o); });
          sc.updateMatrixWorld(true);
          let bb = new THREE.Box3().setFromObject(sc); const size = new THREE.Vector3(); bb.getSize(size);
          const sc2 = Math.min(((z.w / 20) * 0.96) / Math.max(size.x, 0.01), ((z.h / 20) * 0.96) / Math.max(size.z, 0.01));
          sc.scale.setScalar(sc2); sc.updateMatrixWorld(true);
          bb = new THREE.Box3().setFromObject(sc); const cen = new THREE.Vector3(); bb.getCenter(cen);
          const cxU = ((z.x + z.w / 2) - 1100) / 20, czU = ((z.y + z.h / 2) - 700) / 20;
          sc.position.set(cxU - cen.x, -bb.min.y, czU - cen.z);
          sc.updateMatrixWorld(true);
          let floorTop = null;
          sc.traverse((o) => { if (o.isMesh) { const b = new THREE.Box3().setFromObject(o); const sz = new THREE.Vector3(); b.getSize(sz); if (sz.x > 8 && sz.y < 0.4) floorTop = b.max.y; } });
          if (floorTop !== null) sc.position.y -= (floorTop - 0.15);
          sc.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          try { const seenM = new Set(); sc.traverse((o) => { if (o.isMesh && o.material && o.material.color && !seenM.has(o.material)) { seenM.add(o.material); const hsl = {}; o.material.color.getHSL(hsl); if (hsl.h > 0.42 && hsl.h < 0.58 && hsl.s > 0.35) o.material.color.setHSL(hsl.h, hsl.s * 0.3, hsl.l); } }); } catch (e) {}
          T3.scene.add(sc); scaleEnv();
          if (window.__swHealth) window.__swHealth.classroom = "glb";
        } catch (e) { fallback("place error: " + e.message); }
      }, (err) => { clearTimeout(timer); fallback("parse error"); });
    } catch (e) { clearTimeout(timer); fallback("load error: " + e.message); }
  };
  if (window.GLB_CLASSROOM) go();
  else { const sEl = document.createElement("script"); sEl.src = "assets-classroom.js"; sEl.onload = go; sEl.onerror = () => { clearTimeout(timer); fallback("script error"); }; document.head.appendChild(sEl); }
}
function classroomShell(z) { // fallback room: clean walls, same board and seats
  const s = T3.scene, cxU = w2uX(z.x + z.w / 2), czU = w2uZ(z.y + z.h / 2), hw = z.w / 40, hd = z.h / 40;
  box3(z.w / 20, 4.6, 0.3, 0xFFFFFF, cxU, 2.3, czU - hd, s, { map: wallTexture(), repX: (z.w / 20) / 4, repY: 1.15, rough: 0.94 });
  box3(0.3, 4.6, z.h / 20, 0xFFFFFF, cxU - hw, 2.3, czU, s, { map: wallTexture(), repX: (z.h / 20) / 4, repY: 1.15, rough: 0.94 });
  box3(0.3, 4.6, z.h / 20, 0xFFFFFF, cxU + hw, 2.3, czU, s, { map: wallTexture(), repX: (z.h / 20) / 4, repY: 1.15, rough: 0.94 });
  box3(z.w / 20, 0.15, 0.05, SW3.slate, cxU, 0.2, czU - hd + 0.18, s, { rough: 0.6 });
  box3(0.05, 0.15, z.h / 20, SW3.slate, cxU - hw + 0.18, 0.2, czU, s, { rough: 0.6 });
  box3(0.05, 0.15, z.h / 20, SW3.slate, cxU + hw - 0.18, 0.2, czU, s, { rough: 0.6 });
  const sign = plateSprite("The Classroom", "Mission Control · ENT 595", 7); sign.position.set(cxU, 5.6, czU - hd + 0.4); s.add(sign);
}
function dressClassroom(z, floorY) {
  const s = T3.scene, cxU = ((z.x + z.w / 2) - 1100) / 20, czU = ((z.y + z.h / 2) - 700) / 20;
  try {
    const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 320;
    const g = cv.getContext("2d");
    g.fillStyle = "#F7F9FC"; g.fillRect(0, 0, 1024, 320);
    g.fillStyle = "#0F2040"; g.font = "800 52px system-ui"; g.fillText("MISSION CONTROL · ENT 595", 40, 78);
    g.fillStyle = "#F26522"; g.fillRect(40, 96, 944, 6);
    g.font = "700 40px system-ui";
    g.fillStyle = "#16294F"; g.fillText("Tue · Board Meeting", 40, 152); g.fillText("Thu · Build Lab", 40, 214);
    g.fillStyle = "#9A3F0E"; g.fillText("Sun · Operating Report due, 11:59 PM PT", 40, 276);
    const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
    const field = new THREE.Mesh(new THREE.BoxGeometry(13.6, 5.4, 0.05), new THREE.MeshStandardMaterial({ color: SW3.wallFeature, map: wallTexture(), roughness: 0.92 }));
    field.position.set(cxU, floorY + 2.9, czU - 7.22); s.add(field);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(11.6, 3.9, 0.18), new THREE.MeshStandardMaterial({ color: 0x22314F, roughness: 0.45, metalness: 0.3, envMapIntensity: 0.5 }));
    frame.position.set(cxU, floorY + 2.9, czU - 7.1); s.add(frame);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(11, 3.4), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.16, envMapIntensity: 0.85 }));
    board.position.set(cxU, floorY + 2.9, czU - 6.99); s.add(board);
  } catch (e) { swFail("dress:classroom-board", e); }
  // Teacher station: desk, monitor, chair at the north end.
  box3(3.4, 0.14, 1.4, 0xFFFFFF, cxU, floorY + 0.78, czU - 5.2, s, { map: darkWoodTexture(), rough: 0.5 });
  [[-1.4], [1.4]].forEach(([dx]) => box3(0.12, 0.78, 1.2, SW3.metalDark, cxU + dx, floorY + 0.39, czU - 5.2, s, { metal: 0.6, rough: 0.4 }));
  box3(1.15, 0.72, 0.08, 0x1B2A44, cxU, floorY + 1.5, czU - 5.45, s, { rough: 0.2, metal: 0.2, env: 0.95 });
  box3(0.9, 0.5, 0.9, SW3.slate, cxU, floorY + 0.25, czU - 6.4, s);
  // Eight student stations in two rows, built from primitives.
  const rows = [czU + 1.2, czU + 5.2], xs = [cxU - 10.5, cxU - 5.2, cxU + 5.2, cxU + 10.5];
  const deskM = new THREE.MeshStandardMaterial({ color: 0xE4E7EA, roughness: 0.42, envMapIntensity: 0.5 });
  const monM = new THREE.MeshStandardMaterial({ color: 0x16233C, roughness: 0.18, metalness: 0.2, envMapIntensity: 0.95, emissive: 0x1B3050, emissiveIntensity: 0.4 });
  const kbM = new THREE.MeshStandardMaterial({ color: 0x232D3F, roughness: 0.6 });
  const chairM = new THREE.MeshStandardMaterial({ color: 0x2E7D74, roughness: 0.92 });
  rows.forEach((rz) => xs.forEach((sx) => {
    const desk = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 1.5), deskM); desk.position.set(sx, floorY + 0.76, rz); desk.castShadow = true; s.add(desk);
    const mon = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.8, 0.07), monM); mon.position.set(sx, floorY + 1.3, rz - 0.32); s.add(mon);
    const kb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.4), kbM); kb.position.set(sx, floorY + 0.84, rz + 0.35); s.add(kb);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.5, 0.95), chairM); ch.position.set(sx, floorY + 0.25, rz + 1.35); ch.castShadow = true; s.add(ch);
    const chb = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.12), chairM); chb.position.set(sx, floorY + 0.7, rz + 1.78); s.add(chb);
    T3.seats.push({ ux: sx, uz: rz + 1.35, ry: Math.PI, immX: u2wX(sx), immY: u2wY(rz + 1.35) });
  }));
  const bt2 = booksTexture(); bt2.anisotropy = 8;
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.6, 0.7), new THREE.MeshStandardMaterial({ map: bt2, roughness: 0.85 }));
  shelf.position.set(cxU - 14.2, floorY + 1.3, czU - 6.4); shelf.castShadow = true; s.add(shelf);
  // Contact grounding (realism addendum): AO under the station rows and the teacher desk.
  guard("build:classroom-ao", () => { rows.forEach((rz) => aoPatch(s, 26, 3.2, cxU, rz + 0.6, floorY + 0.015, 0.42)); aoPatch(s, 4.4, 2.4, cxU, czU - 5.2, floorY + 0.015, 0.45); });
}

/* ---------- Faculty Row: a code-built hallway, one modeled office ---------- */
function buildFaculty() {
  const s = T3.scene;
  const runner = box3(3.4, 0.05, 15.2, 0xFFFFFF, 29.1, 0.145, 23.05, s, { map: carpetTexture(), rough: 1 }); runner.castShadow = false;
  const cap = plateSprite("Faculty Row", "offices + digital twins", 7.5);
  cap.position.set(29.1, 3.9, 15.4); s.add(cap);
  const entry = plateSprite("Faculty Row", null, 5.2);
  entry.position.set(29.1, 3.6, 31.2); s.add(entry);
  // Bench and noticeboard at the south end: the hall is a place, not a corridor to nowhere.
  box3(2.6, 0.14, 0.7, 0xFFFFFF, 44.5, 0.62, 32.6, s, { map: woodTexture(), rough: 0.5 });
  box3(2.2, 1.5, 0.08, 0xFFFFFF, 47.6, 2, 29, s, { map: noticeTexture(), rough: 0.9 }).rotation.y = -Math.PI / 2;
  // Hallway construction (visual only): plaster walls standing exactly on the
  // collision lines, inside the collision band, so what you see is the wall
  // you collide with. Baseboards on the corridor faces, brushed-metal
  // thresholds in every door gap, light bars suspended over the corridor.
  guard("build:hall-shell", () => {
    const zTop = w2uZ(HALLC.top);
    for (const side of ["W", "E"]) {
      const wx = w2uX(side === "W" ? HALLC.wallW : HALLC.wallE);
      const face = side === "W" ? 1 : -1;
      const bays = (side === "W" ? HALLC.doorsW : HALLC.doorsE).slice().sort((a, b) => a - b);
      const spans = []; let cur = HALLC.top;
      for (const bay of bays) { spans.push([cur, bay - 22]); cur = bay + 22; }
      spans.push([cur, HALLC.bottom]);
      for (const [y0, y1] of spans) {
        if (y1 - y0 < 4) continue;
        const z0 = w2uZ(y0), z1 = w2uZ(y1), len = Math.abs(z1 - z0);
        box3(0.3, 3.1, len, 0xFFFFFF, wx, 1.67, (z0 + z1) / 2, s, { map: wallTexture(), repX: len / 4, repY: 0.8, rough: 0.94 }).castShadow = false;
        box3(0.05, 0.15, len, SW3.slate, wx + face * 0.17, 0.2, (z0 + z1) / 2, s, { rough: 0.6 }).castShadow = false;
      }
      for (const bay of bays) box3(0.62, 0.025, 2.2, 0xFFFFFF, wx, 0.135, w2uZ(bay), s, { map: metalTexture(), metal: 0.85, rough: 0.35, env: 1.2 });
    }
    const capLen = Math.abs(w2uX(HALLC.wallE) - w2uX(HALLC.wallW)) + 0.3;
    box3(capLen, 3.1, 0.3, 0xFFFFFF, w2uX(HALLC.cx), 1.67, zTop, s, { map: wallTexture(), repX: capLen / 4, repY: 0.8, rough: 0.94 }).castShadow = false;
    box3(capLen, 0.15, 0.05, SW3.slate, w2uX(HALLC.cx), 0.2, zTop + 0.17, s, { rough: 0.6 }).castShadow = false;
    [1058, 1166, 1274].forEach((yy) => {
      const zz = w2uZ(yy), xx = w2uX(HALLC.cx);
      box3(0.46, 0.07, 2.7, 0xFFFFFF, xx, 3.78, zz, s, { map: metalTexture(), metal: 0.8, rough: 0.35, env: 0.9 });
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 2.5), new THREE.MeshStandardMaterial({ color: 0x1A1206, emissive: 0xFFF1D6, emissiveIntensity: 1.5 }));
      core.position.set(xx, 3.73, zz); s.add(core);
      [-0.9, 0.9].forEach((dz) => { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.1, 6), new THREE.MeshStandardMaterial({ color: 0x2A3444, roughness: 0.7 })); rod.position.set(xx, 4.35, zz + dz); s.add(rod); });
    });
  });
  renderHallway3D();
  // Contact grounding (realism addendum): AO along the corridor wall bases,
  // a soft shadow apron under the freestanding office box, and under the bench.
  guard("build:faculty-ao", () => {
    aoPatch(s, 1.4, 15.4, w2uX(1658), w2uZ(1161), 0.135, 0.3); aoPatch(s, 1.4, 15.4, w2uX(1706), w2uZ(1161), 0.135, 0.3);
    aoPatch(s, 5.0, 6.1, 40, 23.7, 0.135, 0.55);
    aoPatch(s, 3.4, 1.6, 44.5, 32.6, 0.135, 0.4);
  });
  // Greg's modeled office, behind its own guarded load chain (fix wave 5:
  // the watchdog no longer poisons the state. The wave-4 version marked
  // the office "failed" at 25s while the two asset scripts were still
  // loading on a slow browser; when they arrived, buildGregOffice saw a
  // non-idle state and no-oped, stranding a healthy load for the whole
  // session. Now the watchdog only acts on an idle build, and a late
  // chain arrival still builds via attemptOfficeBuild.)
  clearTimeout(T3.officeChainWatchdog);
  T3.officeChainWatchdog = setTimeout(() => {
    if (T3.officeReady || T3.officeState !== "idle") return;
    if (window.GLB_OFFICE) attemptOfficeBuild();
    else officeBuildFail("chain-timeout", new Error("office asset chain produced nothing in 45s"));
  }, 45000);
  loadOfficeChain();
}
function renderHallway3D() {
  if (!T3.scene) return;
  if (T3.hallGroup) T3.scene.remove(T3.hallGroup);
  const g = new THREE.Group(); T3.scene.add(g); T3.hallGroup = g;
  T3.hallDoors = [];
  T3.doorLights = [];
  T3.clickTargets = (T3.clickTargets || []).filter((m) => !m.userData.hallDoorMesh);
  const offices = hallOffices();
  const spots = [{ side: "E", bay: 1 }, { side: "W", bay: 0 }, { side: "E", bay: 0 }, { side: "W", bay: 1 }, { side: "E", bay: 2 }, { side: "W", bay: 2 }];
  spots.forEach((sp, i) => {
    const o = offices[i] || null;
    const bayY = (sp.side === "W" ? HALLC.doorsW : HALLC.doorsE)[sp.bay];
    const wallX = sp.side === "W" ? HALLC.wallW : HALLC.wallE;
    const ux = w2uX(wallX), uz = w2uZ(bayY);
    const frame = box3(0.22, 2.7, 1.6, 0xFFFFFF, ux, 1.47, uz, g, { map: darkWoodTexture(), rough: 0.55 });
    const panel = box3(0.1, 2.35, 1.2, o ? (o.open ? 0x3E7D64 : 0x2E5E4E) : 0x4A5568, ux + (sp.side === "W" ? 0.06 : -0.06), 1.3, uz, g, { rough: 0.5, metal: 0.05, env: 0.5 });
    const handle = box3(0.07, 0.09, 0.34, 0xFFFFFF, ux + (sp.side === "W" ? 0.13 : -0.13), 1.08, uz + 0.42, g, { map: metalTexture(), metal: 0.85, rough: 0.3, env: 1.2 });
    handle.castShadow = false;
    const plate = plateSprite(o ? o.name : "Reserved", o ? (o.open ? "Door open" : "Away") : "Next faculty office", 2.6);
    plate.position.set(ux + (sp.side === "W" ? 0.55 : -0.55), 3.15, uz); g.add(plate);
    const rec = { immX: sp.side === "W" ? HALLC.wallW - 18 : HALLC.wallE + 18, immY: bayY, office: o, greg: !!(o && /Greg Lucas/.test(o.name)), reserved: !o };
    T3.hallDoors.push(rec);
    /* The door light (amendment 2): one cheap emissive dot beside the plate,
       green when the office is in and available, amber when busy, dark when
       out. Color is state, refreshed on presence sync, never animated. */
    const lightMat = new THREE.MeshBasicMaterial({ color: 0x3A4149 });
    const lightDot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), lightMat);
    lightDot.position.set(ux + (sp.side === "W" ? 0.55 : -0.55), 2.74, uz); g.add(lightDot);
    T3.doorLights.push({ office: o, mat: lightMat });
    panel.userData.door = rec; panel.userData.hallDoorMesh = true; plate.userData.door = rec; plate.userData.hallDoorMesh = true;
    T3.clickTargets.push(panel, plate);
  });
  refreshDoorLights();
}
/* Office build plumbing (fix wave 5). The office used to be one
   single-shot chain: any failure (a slow asset chain, a parse error, a
   throw in a decorative sub-step) marked the whole office "failed" with
   no way back, and the failure record said nothing about which stage
   died. Now: officeBuildFail records the stage in __swHealth and
   schedules ONE automatic rebuild; officeStep isolates every decorative
   sub-step so its failure degrades that step only; and a late asset
   chain arrival can still build, because the first build finally
   becoming possible is not a rebuild. */
function officeStep(name, fn) {
  const steps = (window.__swHealth.officeSteps = window.__swHealth.officeSteps || {});
  try { fn(); steps[name] = "ok"; }
  catch (e) { steps[name] = "failed: " + (e && e.message ? e.message : e); swFail("build:office-" + name, e); }
}
function officeBuildFail(stage, e) {
  if (T3.officeReady) return; // a built office can never be un-built by a late watchdog or callback
  T3.officeState = "failed";
  if (window.__swHealth) window.__swHealth.officeError = stage + ": " + (e && e.message ? e.message : e);
  swFail("build:office-" + stage, e);
  scheduleOfficeRetry();
}
function scheduleOfficeRetry() {
  if (T3.officeReady || (T3.officeRetries || 0) >= 1 || T3.officeRetryTimer) return;
  T3.officeRetryTimer = setTimeout(() => { T3.officeRetryTimer = null; retryOfficeBuild(); }, 1500);
}
function retryOfficeBuild() {
  if (T3.officeReady || (T3.officeRetries || 0) >= 1) return false;
  T3.officeRetries = (T3.officeRetries || 0) + 1;
  if (T3.officeRetryTimer) { clearTimeout(T3.officeRetryTimer); T3.officeRetryTimer = null; }
  if (window.__swHealth) window.__swHealth.officeRetry = "attempt " + T3.officeRetries;
  if (window.GLB_OFFICE) attemptOfficeBuild(); else loadOfficeChain();
  return true;
}
function attemptOfficeBuild() {
  if (!T3.officeReady && T3.officeState === "failed") T3.officeState = "idle";
  guard("build:office", buildGregOffice);
}
function loadOfficeChain() {
  if (window.GLB_OFFICE) { attemptOfficeBuild(); return; }
  const s2 = document.createElement("script"); s2.src = "assets-office.js";
  s2.onload = () => { const s3 = document.createElement("script"); s3.src = "assets-office2.js"; s3.onload = () => attemptOfficeBuild(); s3.onerror = () => officeBuildFail("chain", new Error("assets-office2.js failed to load")); document.head.appendChild(s3); };
  s2.onerror = () => officeBuildFail("chain", new Error("assets-office.js failed to load"));
  document.head.appendChild(s2);
}
function buildGregOffice() {
  if (T3.officeState !== "idle") return;
  if (!window.GLB_OFFICE) { officeBuildFail("asset", new Error("GLB_OFFICE missing")); return; }
  T3.officeState = "decoding";
  let bin;
  try { bin = Uint8Array.from(atob(window.GLB_OFFICE), (c) => c.charCodeAt(0)); } catch (e) { officeBuildFail("decode", e); return; }
  if (!(bin[0] === 0x67 && bin[1] === 0x6c && bin[2] === 0x54 && bin[3] === 0x46)) { officeBuildFail("decode", new Error("office asset is not a GLB")); return; }
  /* The shipped GLB once declared 44 bytes more than it held, and r128's chunk
     walker threw past the end of the buffer, silently. Correct any header lie
     in memory before parse (fix wave 2), and never hang: state machine plus a
     30s watchdog, honest failure instead of "still loading" forever. */
  const declaredLen = (bin[8] | (bin[9] << 8) | (bin[10] << 16) | (bin[11] << 24)) >>> 0;
  if (declaredLen !== bin.length) { new DataView(bin.buffer, bin.byteOffset, bin.byteLength).setUint32(8, bin.length, true); if (window.__swHealth) window.__swHealth.officeHeaderFix = "declared " + declaredLen + " -> actual " + bin.length; }
  T3.officeState = "parsing";
  clearTimeout(T3.officeWatchdog);
  T3.officeWatchdog = setTimeout(() => { if (!T3.officeReady && T3.officeState === "parsing") officeBuildFail("parse-timeout", new Error("office parse produced neither success nor error within 30s")); }, 30000);
  new THREE.GLTFLoader().parse(bin.buffer, "", (gltf) => {
    if (T3.officeReady) return; // a slow parse landing after the rebuild already placed the office: never place it twice
    /* Placement ONLY (fix wave 5). The wave-4 callback wrapped placement
       and every decorative sub-step in one try/catch whose catch marked
       the whole office failed, and buildTwinFigure(), the plinth and
       plate creation, and scaleEnv() ran unguarded inside it: any throw
       in a decoration cost the room. Now the office is READY the moment
       the model itself is placed; everything after runs as an isolated
       officeStep that records its own outcome in __swHealth.officeSteps
       and degrades alone. */
    let m = null;
    try {
      m = gltf.scene;
      m.scale.setScalar(1.6);
      m.position.set(40, 0.5, 23.7);
      m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      T3.scene.add(m);
    } catch (e) { clearTimeout(T3.officeWatchdog); officeBuildFail("place", e); return; }
    clearTimeout(T3.officeWatchdog);
    T3.officeReady = true; T3.officeState = "ready";
    if (window.__swHealth) { window.__swHealth.office = "built"; window.__swHealth.officeRetries = T3.officeRetries || 0; }
    /* Park the model's own door leaf (fix wave 3). As shipped, the leaf
       (node "Door", hinged at the east jamb) hangs swung into the room,
       lying diagonally across the south doorway: it fills the entry
       camera and blocks the interior. Its local rotation.z of -18deg is
       what leaves it ajar across the opening; zeroing the swing lays it
       flat along the interior face of the south wall, west of the hinge,
       and a small offset seats it just off that face. The doorway is then
       clear for the walker and every camera, permanently. */
    officeStep("door-park", () => {
      let door = null;
      m.traverse((o) => { if (o.name === "Door") door = o; });
      if (door) { door.rotation.z = 0; door.position.y -= 0.05; if (window.__swHealth) window.__swHealth.officeDoor = "parked-flat"; }
      else if (window.__swHealth) window.__swHealth.officeDoor = "not-found";
    });
      /* The twin demo slot, south-east of the desk on open floor (fix wave 4).
         The old slot at (40.88, 22.26) stood INSIDE the model's desk volume
         (desk spans x 38.61..41.39, z 21.73..22.84 in world units) and its
         plate at z 21.5 hung north of the room's north wall face (21.6):
         nothing of the slot was visible, so clicks on it could never land.
         The slot now stands clear of the desk and the chair, in the entry
         camera's frame, and the plate floats over the figure's head. */
    const twinRec = { twin: true, name: "Prof. Greg Lucas", immX: 1920, immY: 1162 };
    T3.twinRec = twinRec;
    officeStep("twin-slot", () => {
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.07, 24), new THREE.MeshStandardMaterial({ color: SW3.slate, roughness: 0.6 }));
      plinth.position.set(41.0, 0.54, 23.1); T3.scene.add(plinth);
      const plate = plateSprite("Prof. Greg Lucas", "Digital Twin · demo", 2.3);
      plate.position.set(41.0, 2.78, 23.02); T3.scene.add(plate);
      wireTwinClicks(plinth, twinRec); wireTwinClicks(plate, twinRec);
      T3.officeDoors = [twinRec, { exit: true, name: "Hallway", immX: 1900, immY: 1228 }];
      T3.twinSpot = { x: 41.0, z: 23.1 };
    });
    /* Greg's digital twin figure: his standing FALLBACK (Greg, Nov 29: if
       the selfie-based MetaPerson avatar does not work, "just do the
       simpler version, just put my face or something on it"; MetaPerson
       still sits empty, so the fallback is in force). A campus-style
       figure on the plinth with his photo as the face (photo-disc). The
       slot is GLB-ready: T3.twinSlot.grp is the only thing a future
       MetaPerson export has to replace; wireTwinClicks re-points the
       click targets at the replacement. The figure is decoration only:
       never in remotes, never in the presence channel, never counted. */
    officeStep("twin-figure", () => {
      const twinFig = buildTwinFigure();
      twinFig.position.set(41.0, 0.575, 23.1); T3.scene.add(twinFig);
      T3.twinSlot = { grp: twinFig, x: 41.0, z: 23.1 };
      wireTwinClicks(twinFig, twinRec);
      if (window.__swHealth) window.__swHealth.twinFigure = "photo-disc fallback on the plinth";
    });
      /* The framed portrait (fix wave 4). The old hang was buried: the
         model's east wall is a slab whose inner face sits at x 41.42 (the
         shell's outer face is 41.6; wall vertices step in at 0.889 of the
         half-width), and the picture plane at 41.56 lay inside that slab,
         while its centre at y 2.82 also sat above the fixed interior
         camera's downward frame. It now hangs proud of the inner face at
         picture height, beside the twin slot. Frame and plane are built
         immediately; the photo texture applies when it decodes, and the
         same decoded image feeds the twin's face disc. */
    officeStep("portrait", () => {
      box3(0.07, 1.39, 0.97, SW3.woodDark, 41.4, 2.3, 23.3);
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.27), new THREE.MeshStandardMaterial({ color: 0xD8D2C2, roughness: 0.5 }));
      pic.position.set(41.36, 2.3, 23.3); pic.rotation.y = -Math.PI / 2; T3.scene.add(pic);
      T3.portraitPic = pic;
      if (window.__swHealth) window.__swHealth.officePortrait = "east wall inner face, x 41.36";
    });
    /* The portrait photo decode (fix wave 5): a cold browser decodes the
       data-URI JPEG asynchronously, and the twin's face disc runs a
       canvas crop on the decoded image. Both applies are their own
       steps: a decode or crop failure leaves a plain frame and a
       face-tone disc, never a failed office. */
    officeStep("portrait-image", () => {
      if (!window.OFFICE_PORTRAIT) return;
      const img = new Image();
      img.onload = () => {
        officeStep("portrait-tex", () => {
          const tex = new THREE.Texture(img); tex.encoding = THREE.sRGBEncoding; tex.needsUpdate = true;
          if (T3.portraitPic) { T3.portraitPic.material.map = tex; T3.portraitPic.material.color.set(0xFFFFFF); T3.portraitPic.material.needsUpdate = true; }
        });
        officeStep("twin-face", () => {
          if (T3.twinFaceDisc) { T3.twinFaceDisc.material.map = twinFaceTexture(img); T3.twinFaceDisc.material.color.set(0xFFFFFF); T3.twinFaceDisc.material.needsUpdate = true; }
        });
      };
      img.onerror = (e) => { const steps = (window.__swHealth.officeSteps = window.__swHealth.officeSteps || {}); steps["portrait-image"] = "failed: image decode error"; swFail("build:portrait-image", e); };
      img.src = "data:image/jpeg;base64," + window.OFFICE_PORTRAIT;
    });
    officeStep("env", () => scaleEnv());
  }, (e) => { clearTimeout(T3.officeWatchdog); officeBuildFail("parse", e); });
}

/* The twin figure and its click wiring (fix wave 4). Campus-style: legs,
   torso, head, the same family as makeAvatar3, but no name label (the plate
   carries the name) and no hair cap: the likeness is the photo disc. The
   disc starts as a plain face-tone circle and takes the photo when the
   portrait image decodes. Every mesh in the group is a click target for
   the twin record, as are the plinth and the plate. */
function wireTwinClicks(obj, rec) {
  const ct = (T3.clickTargets = T3.clickTargets || []);
  obj.traverse((o) => { if (o.isMesh || o.isSprite) { o.userData.door = rec; if (ct.indexOf(o) < 0) ct.push(o); } });
}
function twinFaceTexture(img) {
  /* Crop a square on the face (the headshot's face sits centred near
     (0.46, 0.34) of the frame) and draw it into a round disc texture. */
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d");
  const sw = img.width * 0.66, sh = sw, sx = img.width * 0.46 - sw / 2, sy = img.height * 0.335 - sh / 2;
  g.beginPath(); g.arc(128, 128, 128, 0, Math.PI * 2); g.clip();
  g.drawImage(img, sx, sy, sw, sh, 0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  return t;
}
function buildTwinFigure() {
  const grp = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color: SW3.navy, roughness: 0.65, envMapIntensity: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2A3444, roughness: 0.8 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xE9BC93, roughness: 0.55, envMapIntensity: 0.35 });
  for (const dx of [-0.1, 0.1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.52, 10), dark);
    leg.position.set(dx, 0.26, 0); leg.castShadow = true; grp.add(leg);
  }
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.66, 14), cloth); torso.position.y = 0.85; torso.castShadow = true; grp.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.205, 20, 16), skin); head.position.y = 1.44; head.castShadow = true; grp.add(head);
  const rim = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshStandardMaterial({ color: 0x2A3444, roughness: 0.6 }));
  rim.position.set(0, 1.44, 0.178); grp.add(rim);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.185, 24), new THREE.MeshStandardMaterial({ color: 0xE9BC93, roughness: 0.5 }));
  disc.position.set(0, 1.44, 0.186); grp.add(disc);
  T3.twinFaceDisc = disc;
  return grp;
}

/* ---------- Avatars ---------- */
function makeAvatar3(color, name, isYou) {
  const grp = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color, roughness: 0.65, envMapIntensity: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2A3444, roughness: 0.8 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xE9BC93, roughness: 0.55, envMapIntensity: 0.35 });
  const mkLeg = (dx) => { const lg = new THREE.Group(); lg.position.set(dx, 0.52, 0); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.52, 10), dark); m.position.y = -0.26; m.castShadow = true; lg.add(m); grp.add(lg); return lg; };
  const legL = mkLeg(-0.1), legR = mkLeg(0.1);
  const upper = new THREE.Group(); upper.position.y = 0.52; grp.add(upper);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.66, 14), cloth); torso.position.y = 0.33; torso.castShadow = true; upper.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.205, 20, 16), skin); head.position.y = 0.92; head.castShadow = true; upper.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.215, 20, 12, 0, Math.PI * 2, 0, 1.75), dark); hair.position.y = 0.95; upper.add(hair);
  const label = labelSprite(name, null, isYou ? 2.9 : 2.6); label.position.y = 1.62; upper.add(label);
  label.userData.baseScale = { x: label.scale.x, y: label.scale.y };
  return { grp, upper, legL, legR, label };
}
function sitPose(av, sit) {
  if (!av || av._sit === sit) return; av._sit = sit;
  av.legL.rotation.x = av.legR.rotation.x = sit ? -1.5 : 0;
  av.upper.position.y = sit ? 0.3 : 0.52;
}

/* ---------- Movement, doors, seats ---------- */
const keys = {};
window.addEventListener("keydown", (e) => {
  const tag = e.target && e.target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (e.key.indexOf("Arrow") === 0) e.preventDefault(); // arrows turn the camera (fix wave 4); never scroll the page, never walk
  keys[e.key.toLowerCase()] = true;
  if (e.key === "e" || e.key === "E") onActionKey();
  if (e.key === "Escape" && IMM.open) { if (!$("sheet").hidden) closeSheet(); else exitCampus(); }
});
window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
function turnToward(a, b, t) { let d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return a + d * Math.min(1, t); }
function onActionKey() {
  if (!IMM.open) return;
  if (IMM.nearDoor) { openDoor(IMM.nearDoor); return; }
  if (IMM.sitting) standUp();
  else if (IMM.nearSeat) sitDown(IMM.nearSeat);
}
function sitDown(seat) {
  IMM.sitting = seat; IMM.x = IMM.tx = seat.immX; IMM.y = IMM.ty = seat.immY;
  IMM.dirX = Math.sin(seat.ry); IMM.dirY = Math.cos(seat.ry); IMM.yaw = seat.ry;
  if (you.av) sitPose(you.av, true);
  syncHints();
  const sz = zoneAt(seat.immX, seat.immY);
  if (sz && sz.id === "classroom") awardBadge("take_your_seat");
  displaceSampleNear(seat.immX, seat.immY);
}
function standUp() {
  if (!IMM.sitting) return;
  const seat = IMM.sitting; IMM.sitting = null;
  if (you.av) sitPose(you.av, false);
  /* Step off BESIDE the seat, never stand on it (fix wave 3): try the way the
     seat faces first, then behind it, then each side, and keep the first spot
     the wall list allows. If none is open, stay where the seat put you. */
  const fx = Math.sin(seat.ry), fy = Math.cos(seat.ry);
  const tries = [[fx * 38, fy * 38], [-fx * 34, -fy * 34], [fy * 34, -fx * 34], [-fy * 34, fx * 34]];
  for (const t of tries) { const nx = seat.immX + t[0], ny = seat.immY + t[1]; if (!hitWall(nx, ny)) { IMM.x = IMM.tx = nx; IMM.y = IMM.ty = ny; break; } }
  syncHints();
}
$("sitHint").addEventListener("click", onActionKey);
$("doorHint").addEventListener("click", () => { if (IMM.nearDoor) openDoor(IMM.nearDoor); });
function insideOffice() { return IMM.x > OFFICE_BOX.x - 6 && IMM.x < OFFICE_BOX.x + OFFICE_BOX.w + 6 && IMM.y > OFFICE_BOX.y - 6 && IMM.y < OFFICE_BOX.y + OFFICE_BOX.h + 6; }
function updateProximity() {
  let ns = null;
  if (!IMM.sitting) for (const st of T3.seats) { if (Math.hypot(st.immX - IMM.x, st.immY - IMM.y) < 62) { ns = st; break; } }
  IMM.nearSeat = ns;
  let nd = null;
  if (IMM.mode === "3d") {
    const recs = (T3.hallDoors || []).concat(insideOffice() ? (T3.officeDoors || []) : []);
    let best = 58; // nearest door wins: at the office landing the exit must beat the twin, and vice versa
    for (const d of recs) { const dist = Math.hypot(d.immX - IMM.x, d.immY - IMM.y); if (dist < best) { best = dist; nd = d; } }
  }
  IMM.nearDoor = nd;
  syncHints();
}
function syncHints() {
  const sh = $("sitHint"), dh = $("doorHint");
  if (!IMM.open) { sh.hidden = dh.hidden = true; return; }
  if (IMM.sitting) { sh.hidden = false; sh.textContent = "Stand up (E)"; }
  else if (IMM.nearSeat) { sh.hidden = false; sh.textContent = "Sit here (E)"; }
  else sh.hidden = true;
  if (IMM.nearDoor) {
    const d = IMM.nearDoor; dh.hidden = false;
    dh.textContent = d.exit ? "Step back into the hall (E)" : d.twin ? "Meet the twin (E)" : d.greg ? "Step into the office (E)" : d.reserved ? "Reserved: next faculty office" : "Open " + (d.office ? d.office.name : "") + "'s office (E)";
  } else dh.hidden = true;
}
function openDoor(d) {
  if (!d) return;
  if (IMM.sitting) standUp();
  if (d.reserved) { showToast("Reserved: the next faculty office. One day soon, a name goes on this door."); return; }
  if (d.exit) { IMM.x = IMM.tx = OFFICE_DOOR.landOut.x; IMM.y = IMM.ty = OFFICE_DOOR.landOut.y; IMM.dirX = 0; IMM.dirY = -1; IMM.yaw = Math.PI; T3.camSnap = true; showToast("Faculty Row. Every door on the hall is an office."); return; }
  const greg = () => hallOffices().find((o) => /Greg Lucas/.test(o.name));
  if (d.twin) { const g = greg(); if (g) { openSheet("office", g.name); renderOfficePanel(g); } return; }
  if (d.greg) {
    if (T3.officeReady) { IMM.x = IMM.tx = OFFICE_DOOR.landIn.x; IMM.y = IMM.ty = OFFICE_DOOR.landIn.y; IMM.dirX = 0; IMM.dirY = -1; IMM.yaw = Math.PI; T3.camSnap = true; showToast("Prof. Greg Lucas's office. The twin demo stands by the desk."); return; }
    /* Fix wave 5: stepping in on a failed office triggers the one
       automatic rebuild instead of only breaking the news. */
    if (T3.officeState === "failed" && retryOfficeBuild()) { showToast("The modeled office did not load. Rebuilding it now: give it a moment, then step in again."); return; }
    showToast(T3.officeState === "failed" ? "The modeled office failed to load in this browser. The office panel has everything in the meantime." : "The modeled office is loading. The office panel has everything in the meantime.");
    const g = greg(); if (g) { openSheet("office", g.name); renderOfficePanel(g); }
    return;
  }
  if (d.office) { openSheet("office", d.office.name); renderOfficePanel(d.office); }
}
function stepMovement(dtF) {
  const tag = document.activeElement && document.activeElement.tagName;
  const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  let mx = 0, my = 0;
  if (!typing) {
    /* ArrowLeft / ArrowRight TURN THE CAMERA, exactly like a horizontal
       drag (fix wave 4). They used to be bound to strafing, so a student
       pressing ArrowLeft to look around inside Greg's office walked
       sideways out through the door gap and ended up in the hall without
       ever taking the step-out action. Exiting the office now requires
       the deliberate step-out (E at the door) or deliberately walking out
       through the doorway on the movement keys. ArrowUp / ArrowDown stay
       movement keys, the same convention as W / S. */
    const turn = (keys["arrowleft"] ? 1 : 0) - (keys["arrowright"] ? 1 : 0);
    if (turn) { T3.camYaw += turn * 0.05 * dtF; T3.lastDrag = performance.now(); }
    const F = { x: Math.sin(T3.camYaw), y: Math.cos(T3.camYaw) };
    if (keys["w"] || keys["arrowup"]) { mx += F.x; my += F.y; }
    if (keys["s"] || keys["arrowdown"]) { mx -= F.x; my -= F.y; }
    if (keys["a"]) { mx += F.y; my -= F.x; }
    if (keys["d"]) { mx -= F.y; my += F.x; }
  }
  if (mx || my) {
    if (IMM.sitting) standUp();
    const len = Math.hypot(mx, my); mx /= len; my /= len;
    const sp = (keys["shift"] ? SPEEDS.sprint : SPEEDS.walk) * dtF;
    const p = moveCollide(IMM.x, IMM.y, IMM.x + mx * sp, IMM.y + my * sp);
    IMM.x = p.x; IMM.y = p.y; IMM.tx = p.x; IMM.ty = p.y;
    IMM.dirX = mx; IMM.dirY = my;
    IMM.yaw = turnToward(IMM.yaw, Math.atan2(mx, my), 0.25 * dtF);
    IMM.moving = true;
  } else if (Math.hypot(IMM.tx - IMM.x, IMM.ty - IMM.y) > 6) {
    if (IMM.sitting) standUp();
    const dx = IMM.tx - IMM.x, dy = IMM.ty - IMM.y, dist = Math.hypot(dx, dy);
    const sp = Math.min(SPEEDS.clickCap, Math.max(SPEEDS.clickFloor, dist * 0.16)) * dtF;
    const step = Math.min(sp, dist);
    const p = moveCollide(IMM.x, IMM.y, IMM.x + dx / dist * step, IMM.y + dy / dist * step);
    if (p.x === IMM.x && p.y === IMM.y) { IMM.tx = IMM.x; IMM.ty = IMM.y; }
    IMM.x = p.x; IMM.y = p.y;
    IMM.dirX = dx / dist; IMM.dirY = dy / dist;
    IMM.yaw = turnToward(IMM.yaw, Math.atan2(IMM.dirX, IMM.dirY), 0.3 * dtF);
    IMM.moving = true;
  } else IMM.moving = false;
  updateProximity();
  syncZone(false);
}

/* ---------- Camera and render loops ---------- */
/* Cap an avatar's nameplate for close camera range (fix wave 4, rebuilt
   in fix wave 5). The wave-4 cap did not bind for the walker's own tag,
   for three compounding reasons found in the code: it measured the
   camera's distance to the avatar's ORIGIN, but the label rides about
   2.14 units above that origin (upper group at 0.52 plus the label at
   1.62), so at boom-clamped range it under-measured the range and
   under-shrank the tag; it read T3.camera.position BEFORE this frame's
   camera move was applied, so it always worked one frame stale, worst
   exactly while the boom was pulling in; and its 0.55-unit floor alone
   subtends about half the frame when the camera is a unit away. The
   wave-5 clamp measures the LABEL's own world position, runs after the
   camera move, uses 0.36 units of width per unit of range (about a
   third of the frame at the 46-degree lens, however close the camera
   gets), and has no floor: a tag may shrink, it may never balloon. The
   authored base scale remains the ceiling at range. One function covers
   every label: yours, remotes, sample figures, the Commons Host's
   avatar label, and standalone sprites registered in T3.extraLabels
   (the Host's floating "say hello" sign, which the wave-4 clamp list
   never reached at all). */
function clampLabelSprite(spr) {
  if (!spr || !spr.userData.baseScale || !T3.camera) return;
  const b = spr.userData.baseScale;
  const v = clampLabelSprite._v || (clampLabelSprite._v = new THREE.Vector3());
  spr.getWorldPosition(v);
  const d = T3.camera.position.distanceTo(v);
  const w = Math.min(b.x, 0.36 * d);
  spr.scale.set(w, b.y * (w / b.x), 1);
}
function clampNameplate(av) { if (av && av.label) clampLabelSprite(av.label); }
function render3D(now, dtF) {
  const s = T3.scene;
  if (!you.av) { you.av = makeAvatar3(you.color, you.name, true); s.add(you.av.grp); }
  you.av.grp.position.set(w2uX(IMM.x), 0.12, w2uZ(IMM.y));
  you.av.grp.rotation.y = Math.atan2(IMM.dirX, IMM.dirY);
  for (const k of Object.keys(remotes)) {
    const r = remotes[k]; if (!r.data) continue;
    if (!r.av3) { try { r.av3 = makeAvatar3(r.data.color, r.data.name, false); s.add(r.av3.grp); } catch (e) { continue; } }
    r.x += ((r.tx != null ? r.tx : r.x) - r.x) * 0.18; r.y += ((r.ty != null ? r.ty : r.y) - r.y) * 0.18;
    r.av3.grp.position.set(w2uX(r.x), 0.12, w2uZ(r.y));
    r.av3.grp.rotation.y = Math.atan2(r.data.dirX || 0, r.data.dirY || -1);
    sitPose(r.av3, !!r.data.sitting);
  }
  guard("samples3d", updateSampleFigures3D);
  if (T3.host) T3.host.grp.position.y = 0.12 + Math.sin(now / 620) * 0.03;
  let cPos, cTgt;
  /* Interior camera: INSIDE the room (fix wave 3), reframed in fix wave 4.
     The wave-3 frame aimed down at the desk (target y 0.9), which put the
     portrait, hung at picture height on the east wall, above the top of
     the frame even once it was out of the wall slab. The target now sits
     at picture height toward the east wall, so the entry view holds the
     avatar, the twin figure on its plinth, and the portrait together.
     The harness pins this position inside OFFICE_BOX. */
  if (insideOffice()) { cPos = new THREE.Vector3(40.15, 2.5, 25.45); cTgt = new THREE.Vector3(41.3, 1.55, 22.9); }
  else if (IMM.view === "overview") {
    const zc = IMM.zone || ZONES[0];
    cPos = new THREE.Vector3(w2uX(zc.x + zc.w / 2), 54, w2uZ(zc.y + zc.h / 2) + 7);
    cTgt = new THREE.Vector3(w2uX(zc.x + zc.w / 2), 0, w2uZ(zc.y + zc.h / 2));
  } else {
    if (IMM.moving && performance.now() - (T3.lastDrag || 0) > 1200) T3.camYaw = turnToward(T3.camYaw, IMM.yaw, 0.06 * dtF);
    const F = { x: Math.sin(T3.camYaw), z: Math.cos(T3.camYaw) };
    const ax = w2uX(IMM.x), az = w2uZ(IMM.y);
    cPos = new THREE.Vector3(ax - F.x * 7.4, 3.3, az - F.z * 7.4);
    cTgt = new THREE.Vector3(ax + F.x * 2.2, 1.15, az + F.z * 2.2);
    /* Boom clamp (fix wave 4): pull the camera in along its own boom when
       the full 7.4 units would put it inside a wall, and lower it in
       proportion so the frame stays composed. Fix wave 5: in the hall
       zone the door sign plates join the obstacle test, and the camera
       target is held below the sign band (y 2.6, under the plates'
       2.82..3.47 span), so an overhead sign can neither be entered nor
       fill the frame. */
    const inHall = IMM.zone && IMM.zone.id === "faculty";
    const cl = clampBoom(IMM.x, IMM.y, u2wX(cPos.x), u2wY(cPos.z), inHall ? hallSignBoxes() : null);
    const full = Math.hypot(u2wX(cPos.x) - IMM.x, u2wY(cPos.z) - IMM.y), got = Math.hypot(cl.x - IMM.x, cl.y - IMM.y);
    cPos.x = w2uX(cl.x); cPos.z = w2uZ(cl.y);
    if (full > 0) cPos.y = 1.15 + (3.3 - 1.15) * (got / full);
    if (inHall) cPos.y = Math.min(cPos.y, 2.6);
  }
  const k = T3.camSnap ? 1 : 0.14;
  T3.camPos.lerp(cPos, k); T3.camTgt.lerp(cTgt, k); T3.camSnap = false;
  /* Final-position clamp (fix wave 5): wave 4 clamped only the camera
     TARGET, but the per-frame lerp (k = 0.14) swings the actual camera
     along a chord that can cut through geometry the target march never
     visited: after a long click-to-walk in Faculty Row the camera ended
     inside a wall/sign and the frame went full blue. The settled
     position is marched through clampBoom every frame (follow mode
     only; the office interior and overview cameras are fixed frames).
     Same obstacle set as the target clamp, signs included in the hall. */
  if (!insideOffice() && IMM.view !== "overview") {
    const inHallNow = IMM.zone && IMM.zone.id === "faculty";
    const fp = clampBoom(IMM.x, IMM.y, u2wX(T3.camPos.x), u2wY(T3.camPos.z), inHallNow ? hallSignBoxes() : null);
    T3.camPos.x = w2uX(fp.x); T3.camPos.z = w2uZ(fp.y);
  }
  T3.camera.position.copy(T3.camPos); T3.camera.lookAt(T3.camTgt);
  /* Nameplates (fix wave 5): clamped AFTER the camera move, against the
     camera's real position and each label's own world position, so the
     third-of-frame cap binds at every range, yours included. */
  clampNameplate(you.av);
  for (const k2 of Object.keys(remotes)) if (remotes[k2].av3) clampNameplate(remotes[k2].av3);
  for (const k2 of Object.keys(sampleAv3)) clampNameplate(sampleAv3[k2]);
  if (T3.host) clampNameplate(T3.host);
  for (const spr of (T3.extraLabels || [])) clampLabelSprite(spr);
  T3.renderer.render(s, T3.camera);
}
function mainLoop(now) {
  requestAnimationFrame(mainLoop);
  if (!IMM.open) return;
  const dtF = Math.max(0.25, Math.min(3, (((now || performance.now()) - (IMM.lastT || (now || performance.now()))) / 16.667) || 1));
  IMM.lastT = now || performance.now();
  stepMovement(dtF);
  if (IMM.mode === "3d" && T3.ready) guard("render3d", () => render3D(now, dtF));
  else if (IMM.mode === "2d") syncDots();
}
requestAnimationFrame(mainLoop);

/* ---------- Pointer: drag to look, click to walk, click doors ---------- */
(function pointer() {
  const el = $("gl");
  let drag = null;
  el.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; });
  el.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x; drag.x = e.clientX; drag.moved += Math.abs(dx);
    if (drag.moved > 6) { T3.camYaw -= dx * 0.0055; T3.lastDrag = performance.now(); }
  });
  el.addEventListener("pointerup", (e) => {
    const wasDrag = drag && drag.moved > 6; drag = null;
    if (wasDrag || !T3.ready || IMM.mode !== "3d") return;
    const ray = new THREE.Raycaster();
    const nd = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    ray.setFromCamera(nd, T3.camera);
    const hits = ray.intersectObjects(T3.clickTargets || [], false);
    if (hits.length && hits[0].object.userData.door) { openDoor(hits[0].object.userData.door); return; }
    const t = -ray.ray.origin.y / ray.ray.direction.y;
    if (t > 0) {
      const p = ray.ray.origin.clone().add(ray.ray.direction.clone().multiplyScalar(t));
      const wx = u2wX(p.x), wy = u2wY(p.z);
      if (wx > 0 && wy > 0 && wx < WORLD.w && wy < WORLD.h) { if (IMM.sitting) standUp(); IMM.tx = wx; IMM.ty = wy; }
    }
  });
})();

/* ---------- Modes, travel, zone card ---------- */
function setMode(m) {
  IMM.mode = m;
  if (m === "3d") {
    if (!T3.ready) {
      try { initThree(); } catch (e) { swFail("three:init", e); showToast("3D could not start in this browser. The 2D campus is fully open."); setMode("2d"); return; }
      for (const k of Object.keys(remotes)) if (remotes[k].data && !remotes[k].av3) upsertRemote(k, remotes[k].data);
    }
    $("gl").hidden = false; $("map2d").hidden = true;
    $("viewBtn").style.display = ""; $("modeBtn").textContent = "2D view";
  } else {
    $("gl").hidden = true; $("map2d").hidden = false;
    $("viewBtn").style.display = "none"; $("modeBtn").textContent = "3D · Experimental";
    build2D(); layout2D();
  }
  syncDots();
}
$("modeBtn").addEventListener("click", () => { hideHome(); setMode(IMM.mode === "3d" ? "2d" : "3d"); });
$("viewBtn").addEventListener("click", () => { IMM.view = IMM.view === "walk" ? "overview" : "walk"; $("viewBtn").textContent = IMM.view === "walk" ? "Overview" : "Walk view"; if (IMM.view === "walk") T3.camSnap = true; });
window.addEventListener("resize", () => {
  if (T3.ready) { T3.renderer.setSize(window.innerWidth, window.innerHeight); T3.camera.aspect = window.innerWidth / window.innerHeight; T3.camera.updateProjectionMatrix(); }
  if (IMM.mode === "2d") layout2D();
});
function goToPlace(id) {
  const z = ZONES.find((zz) => zz.id === id); if (!z) return;
  hideHome();
  if (IMM.sitting) standUp();
  IMM.x = IMM.tx = z.spawn.x; IMM.y = IMM.ty = z.spawn.y;
  IMM.dirX = z.face.x; IMM.dirY = z.face.y; IMM.yaw = Math.atan2(z.face.x, z.face.y); T3.camSnap = true;
  showToast(z.name + ". " + z.sub);
  syncZone(true);
}
$("goBtn").addEventListener("click", (e) => { e.stopPropagation(); $("goMenu").hidden = !$("goMenu").hidden; });
$("goMenu").addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (!b) return; $("goMenu").hidden = true; goToPlace(b.dataset.go); });
document.addEventListener("click", (e) => { if (!$("goMenu").hidden && !e.target.closest(".go-wrap")) $("goMenu").hidden = true; });
function syncZone(force) {
  const z = zoneAt(IMM.x, IMM.y);
  const changed = ((z && z.id) || null) !== ((IMM.zone && IMM.zone.id) || null);
  if (!changed && !force) return;
  IMM.zone = z;
  $("hudSpace").textContent = z ? z.name : "The Building";
  const card = $("roomCard");
  if (!z) { card.hidden = true; return; }
  card.hidden = false; card.dataset.zone = z.id;
  $("rcSub").textContent = z.sub; $("rcName").textContent = z.name; $("rcBody").textContent = z.body;
  $("rcSheetBtn").textContent = z.id === "classroom" ? "Class board + seats" : z.id === "faculty" ? "Office directory" : "Who is here";
}
$("rcSheetBtn").addEventListener("click", () => { const id = $("roomCard").dataset.zone; if (id) openZoneSheet(id); });
$("rcWalkBtn").addEventListener("click", () => { $("roomCard").hidden = true; });
function openZoneSheet(id) {
  if (id === "commons") openSheet("commons", "The Commons");
  else if (id === "classroom") openSheet("classrooms", "Classroom Seats & Board");
  else if (id === "faculty") openSheet("faculty", "Faculty Row");
}

/* ---------- 2D mode ---------- */
function build2D() {
  const w = $("world2d");
  if (w.dataset.built) { layout2D(); return; }
  w.dataset.built = "1";
  for (const z of ZONES) {
    const d = document.createElement("div");
    d.className = "zone2d"; d.dataset.zone = z.id;
    d.style.left = z.x + "px"; d.style.top = z.y + "px"; d.style.width = z.w + "px"; d.style.height = z.h + "px"; d.style.background = z.tint;
    d.innerHTML = '<div class="z-name">' + esc(z.name) + '</div><div class="z-sub">' + esc(z.sub) + "</div>";
    d.addEventListener("click", (e) => { e.stopPropagation(); goToPlace(z.id); });
    w.appendChild(d);
  }
  for (const f of FURN_BOXES) {
    const st = document.createElement("div");
    st.className = "stamp"; st.style.left = f.x + "px"; st.style.top = f.y + "px"; st.style.width = f.w + "px"; st.style.height = f.h + "px";
    w.appendChild(st);
  }
  const d = document.createElement("div");
  d.className = "avdot clickable"; d.id = "youDot";
  if (myProfile && myProfile.role === "Faculty") d.classList.add("fac");
  d.style.background = "#" + you.color.toString(16).padStart(6, "0");
  d.innerHTML = esc(initials(you.name)) + '<span class="avname">' + esc(you.name) + (myProfile && myProfile.role === "Faculty" ? ' <span class="avtag">Faculty</span>' : "") + "</span>";
  d.addEventListener("click", (e) => { e.stopPropagation(); showPersonCard(you.name, (myProfile && myProfile.role ? myProfile.role : "Student") + " · you", ["This is you, on the campus map."], e.clientX, e.clientY); });
  w.appendChild(d); you.el = d;
  w.addEventListener("click", (e) => {
    if (e.target !== w && !(e.target.classList && e.target.classList.contains("stamp"))) return;
    const f = fitMap(window.innerWidth, window.innerHeight);
    const wx = (e.clientX - f.ox) / f.s, wy = (e.clientY - f.oy) / f.s;
    if (wx < 0 || wy < 0 || wx > WORLD.w || wy > WORLD.h) return;
    if (IMM.sitting) standUp();
    IMM.tx = wx; IMM.ty = wy;
  });
  layout2D();
}
function layout2D() {
  const f = fitMap(window.innerWidth, window.innerHeight);
  $("world2d").style.transform = "translate(" + f.ox + "px, " + f.oy + "px) scale(" + f.s + ")";
}
function syncDots() {
  if (you.el) { you.el.style.left = IMM.x + "px"; you.el.style.top = IMM.y + "px"; you.el.classList.toggle("sitting", !!IMM.sitting); }
  for (const k of Object.keys(remotes)) {
    const r = remotes[k]; if (!r.dot) continue;
    r.x += ((r.tx != null ? r.tx : r.x) - r.x) * 0.2; r.y += ((r.ty != null ? r.ty : r.y) - r.y) * 0.2;
    /* A gentle idle drift around the true position (amendment 1): the marker
       breathes inside its space; the anchor never lies about where the
       person is. 2D dots only; 3D figures stand at the tracked position.
       Fix wave 4: the original breathing (9px over a 51-second cycle) was
       real but invisible at map scale, where the fit halves every pixel:
       about 2 screen pixels in ten seconds. The drift now runs 14px over
       a ~14-second cycle, roughly 7 screen pixels of ease in ten seconds:
       plainly alive to anyone watching a space card, still a small radius
       around the true anchor. */
    const dh = k.charCodeAt(0) * 1.7 + k.charCodeAt(k.length - 1), nowP = performance.now();
    r.dot.style.left = (r.x + 14 * Math.sin(nowP / 2300 + dh)) + "px"; r.dot.style.top = (r.y + 10 * Math.cos(nowP / 2750 + dh * 1.3)) + "px";
    r.dot.classList.toggle("sitting", !!(r.data && r.data.sitting));
  }
  guard("samples2d", syncSampleDots);
}

/* ---------- Sheets ---------- */
let sheetKind = null;
function openSheet(kind, title) {
  sheetKind = kind;
  $("sheetTitle").textContent = title || "";
  $("sheet").hidden = false;
  if (kind === "commons") renderCommonsPanel();
  else if (kind === "faculty") renderFacultyPanel();
  else if (kind === "classrooms") { renderClassroom(); refetchBoardIfStale(); }
}
function closeSheet() { $("sheet").hidden = true; sheetKind = null; }
$("sheetClose").addEventListener("click", closeSheet);

/* ---------- The 2D home (phase 2: the front door) ----------
   Greg's re-prioritization (Nov 29): 2D first. After sign-in the student
   lands here: this week, their streak, their achievements. The campus map
   is one tap away, unchanged; the 3D layer is the experimental presence
   layer and is labeled as such. Storage rides the schema's Part 3 tables:
   user_activity (one row per user per campus day) and achievements (one
   row per user per badge key). Every load retries like the class board
   does, and every failure degrades to a home without numbers; nothing in
   this section can block or hang entry. */
const BADGES = [
  { key: "first_entry", name: "First Entry", how: "Enter the campus" },
  { key: "take_your_seat", name: "Take Your Seat", how: "Sit in a classroom seat" },
  { key: "board_scholar", name: "Board Scholar", how: "Open the class board" },
  { key: "met_the_twin", name: "Met the Twin", how: "Chat with a faculty twin" },
  { key: "office_hours", name: "Office Hours", how: "Open a faculty office" },
  { key: "connector", name: "Connector", how: "Send a meeting request" },
];
/* The Mission Control week, authored from the class's real rhythm (ENT 595,
   The Founder Residency): Board Meeting Tuesday, Build Lab Thursday, the
   Operating Report due Sunday 11:59 PM PT. The reading list under it is NOT
   authored: it renders whatever the class board actually holds. */
const WEEK_RHYTHM = [
  { dow: 2, day: "Tuesday", what: "Board Meeting", detail: "Class session, 6:30 to 8:00 PM PT" },
  { dow: 4, day: "Thursday", what: "Build Lab", detail: "Class session, 6:30 to 8:00 PM PT" },
  { dow: 0, day: "Sunday", what: "Operating Report due", detail: "One page, due 11:59 PM PT" },
];
const homeState = { days: null, badges: new Set(), loaded: false };
function todayKeyPT() {
  try { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date()); }
  catch (e) { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
}
async function homeRetry(fn) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try { const r = await fn(); if (r && !r.error) return r; } catch (e) {}
    if (attempt < 2) await new Promise((res) => setTimeout(res, 700 * (attempt + 1)));
  }
  return null;
}
async function loadHomeData() {
  if (!sb || !currentSession) { renderHome(); return; }
  const uid = currentSession.user.id, today = todayKeyPT();
  /* The check-in: one user_activity row per user per campus day (Pacific). */
  await homeRetry(() => sb.from("user_activity").upsert({ user_id: uid, day: today }, { onConflict: "user_id,day", ignoreDuplicates: true }));
  const act = await homeRetry(() => sb.from("user_activity").select("day").eq("user_id", uid).order("day", { ascending: false }).limit(400));
  if (act && act.data) homeState.days = act.data.map((r) => String(r.day).slice(0, 10));
  const ach = await homeRetry(() => sb.from("achievements").select("key").eq("user_id", uid));
  if (ach && ach.data) homeState.badges = new Set(ach.data.map((r) => r.key));
  homeState.loaded = true;
  awardBadge("first_entry");
  renderHome();
}
async function awardBadge(key) {
  if (!BADGES.some((b) => b.key === key) || homeState.badges.has(key)) return;
  homeState.badges.add(key);
  const b = BADGES.find((x) => x.key === key);
  showToast("Achievement earned: " + b.name + ".");
  if (!$("home").hidden) renderHome();
  if (sb && currentSession) { try { await sb.from("achievements").insert({ user_id: currentSession.user.id, key }); } catch (e) {} }
}
function showHome() {
  closeSheet();
  $("gl").hidden = true; $("map2d").hidden = true; $("roomCard").hidden = true; $("immHint").hidden = true;
  $("home").hidden = false;
  $("hudSpace").textContent = "Home";
  renderHome();
}
function hideHome() {
  if ($("home").hidden) return;
  $("home").hidden = true;
  if (IMM.open) { $("immHint").hidden = false; guard("mode", () => setMode(IMM.mode)); syncZone(true); }
}
$("homeBtn").addEventListener("click", () => { if (IMM.open) showHome(); });
function renderHome() {
  const el = $("homeBody"); if (!el) return;
  const today = todayKeyPT(), tp = today.split("-");
  const todayDow = new Date(Date.UTC(+tp[0], +tp[1] - 1, +tp[2])).getUTCDay();
  const posts = (classPosts["mission"] || []).slice().sort((a, b) => ((a.type === "Syllabus") - (b.type === "Syllabus")) || (String(b.created_at).localeCompare(String(a.created_at))));
  let h = '<div class="home-head"><div><div class="rd-label">Your home</div><h2>' + esc(you.name) + '</h2><p class="o-blurb">Mission Control · ENT 595: The Founder Residency</p></div>'
    + '<button class="btn" id="homeMapBtn" type="button">Open the campus map</button></div>';
  /* (a) THIS WEEK */
  h += '<section class="home-card"><h3>This week</h3>'
    + WEEK_RHYTHM.map((r) => '<div class="week-row' + (r.dow === todayDow ? " today" : "") + '"><span class="week-day">' + r.day + (r.dow === todayDow ? " · today" : "") + '</span><span class="week-what"><b>' + esc(r.what) + "</b> · " + esc(r.detail) + "</span></div>").join("")
    + '<div class="rd-label">On the class board</div>'
    + (posts.length
      ? posts.map((p) => '<div class="week-post"><span class="si-type">' + esc(p.type || "Post") + "</span> <b>" + esc(p.title || "") + "</b></div>").join("")
      : '<p class="o-blurb">' + (classPostsOk ? "Nothing on the board right now." : "The board is still loading. It will appear here, and it lives in the classroom panel.") + "</p>")
    + "</section>";
  /* (a2) WHO IS HERE NOW: real presence plus the authorized sample layer */
  h += '<section class="home-card"><h3>Who is here now</h3><div id="homePresence">' + homePresenceHTML() + "</div></section>";
  /* (b) STREAKS */
  h += '<section class="home-card"><h3>Your streak</h3>';
  if (homeState.days) {
    const s = streakInfo(homeState.days, today);
    h += '<div class="streak-row"><div class="streak-big">' + s.streak + '<span>' + (s.streak === 1 ? " day" : " days") + ' in a row</span></div>'
      + '<div class="streak-cell"><b>' + s.week + " of 7</b><span>days on campus this week</span></div>"
      + '<div class="streak-cell"><b>' + s.total + "</b><span>days on campus all told</span></div></div>";
  } else {
    h += '<p class="o-blurb">Your streak is unavailable right now. It will catch up on your next visit; nothing about your week changes.</p>';
  }
  h += "</section>";
  /* (c) ACHIEVEMENTS */
  h += '<section class="home-card"><h3>Achievements</h3><div class="badge-row">'
    + BADGES.map((b) => {
      const earned = homeState.badges.has(b.key);
      return '<div class="badge-chip' + (earned ? " earned" : "") + '"><b>' + esc(b.name) + "</b><span>" + (earned ? "Earned" : esc(b.how)) + "</span></div>";
    }).join("")
    + "</div></section>";
  el.innerHTML = h;
  const mb = $("homeMapBtn"); if (mb) mb.addEventListener("click", hideHome);
}

/* ================= SAMPLE LAYER (Greg-authorized, Nov 29) =================
   Sample students and faculty, so the campus feels alive before real
   cohorts arrive. ONE SWITCH: set SAMPLES_ON to false and the whole layer
   vanishes (no dots, no figures, no counts, sample offices read as out).
   Samples are LOCAL RENDER DATA ONLY: they never enter the realtime
   presence channel, never claim panel seats, and never write to the
   database. Positions derive from the wall clock, so every visitor sees
   the same cast in the same places. On inspection they are labeled:
   sample students carry a "Sample student" tag in their mini-profile, and
   sample faculty offices carry the panel's SAMPLE OFFICE framing. Real
   people always render first in lists and always win seats: a real
   student sitting where a sample figure sits displaces the sample. */
const SAMPLES_ON = true;
const SAMPLE_FACULTY_NAMES = ["Dr. Osei", "Ruth D."];
const SAMPLE_STUDENTS = [
  { name: "Maya Chen", program: "Game Design", zones: ["commons", "classroom"], anchors: { commons: { x: 985, y: 705 }, classroom: { x: 330, y: 1120 } }, period: 7.5, phase: 0.0 },
  { name: "Jordan Ellis", program: "Computer Science", zones: ["commons"], anchors: { commons: { x: 1215, y: 745 } }, period: 9, phase: 0.22 },
  { name: "Priya Nair", program: "Data Science", zones: ["classroom", "commons"], anchors: { classroom: { x: 470, y: 1115 }, commons: { x: 1090, y: 800 } }, period: 8.5, phase: 0.37 },
  { name: "Tomás Rivera", program: "Cybersecurity", seatedAt: { x: 300, y: 1212 }, period: 9, phase: 0.44 },
  { name: "Aisha Bello", program: "Game Design", seatedAt: { x: 428, y: 1292 }, period: 9, phase: 0.53 },
  { name: "Noah Kim", program: "Software Engineering", zones: ["commons", "classroom"], anchors: { commons: { x: 1150, y: 660 }, classroom: { x: 255, y: 1130 } }, period: 6.5, phase: 0.61 },
  { name: "Sofia Marino", program: "Digital Arts", zones: ["commons"], anchors: { commons: { x: 1045, y: 815 } }, period: 9, phase: 0.78 },
];
function samplePosAt(s, now) {
  if (s.override && now < s.override.until) return { x: s.override.x, y: s.override.y, zone: s.override.zone, seated: false };
  if (s.seatedAt) return { x: s.seatedAt.x, y: s.seatedAt.y, zone: "classroom", seated: true };
  const t = now / 1000, zone = s.zones[Math.floor(t / (s.period * 60) + s.phase) % s.zones.length], a = s.anchors[zone], ph = s.phase * 11 + s.name.length;
  return { x: a.x + 28 * Math.sin(t / 46 + ph) + 12 * Math.sin(t / 17 + ph * 2), y: a.y + 20 * Math.cos(t / 38 + ph) + 9 * Math.cos(t / 21 + ph), zone, seated: false };
}
function sampleFacultyState(name) {
  const i = SAMPLE_FACULTY_NAMES.indexOf(name); if (i < 0) return "out";
  return sampleAvailAt(Math.floor(Date.now() / 60000), samplePhase(i, SAMPLE_FACULTY_NAMES.length));
}
function samplePresentCount() {
  if (!SAMPLES_ON) return 0;
  let n = SAMPLE_STUDENTS.length;
  for (const f of SAMPLE_FACULTY_NAMES) if (sampleFacultyState(f) !== "out") n++;
  return n;
}
const sampleDots = {};
let samplesInit = false;
function initSamples() {
  if (!SAMPLES_ON || samplesInit) return;
  samplesInit = true;
  const w = $("world2d"); if (!w) return;
  for (const s of SAMPLE_STUDENTS) {
    const d = document.createElement("div");
    d.className = "avdot sample clickable";
    d.style.background = "#" + colorFor(s.name).toString(16).padStart(6, "0");
    d.innerHTML = esc(initials(s.name)) + '<span class="avname">' + esc(s.name) + "</span>";
    d.addEventListener("click", (e) => { e.stopPropagation(); const p = samplePosAt(s, Date.now()); const z = ZONES.find((zz) => zz.id === p.zone); showPersonCard(s.name, "Sample student", [s.program + ".", p.seated ? "Seated in " + (z ? z.name : "the classroom") + "." : "In " + (z ? z.name : "the building") + " right now."], e.clientX, e.clientY); });
    w.appendChild(d);
    sampleDots[s.name] = { el: d, x: null, y: null, zone: null };
  }
  setInterval(() => { if (IMM.open) { guard("sampleTick", () => { updateHomePresence(); refreshDoorLights(); refreshOfficeChip(); }); } }, 5000);
}
function syncSampleDots() {
  if (!SAMPLES_ON) return;
  const now = Date.now();
  for (const s of SAMPLE_STUDENTS) {
    const rec = sampleDots[s.name]; if (!rec) continue;
    const p = samplePosAt(s, now);
    if (rec.x == null || rec.zone !== p.zone || Math.hypot(p.x - rec.x, p.y - rec.y) > 120) { rec.x = p.x; rec.y = p.y; rec.zone = p.zone; }
    else { rec.x += (p.x - rec.x) * 0.06; rec.y += (p.y - rec.y) * 0.06; }
    /* Dot-only breathing (fix wave 4), same reasoning as the remote dots:
       samplePosAt itself wanders on 38-46 second sines, too slow to read
       at map scale in ten seconds. The rendered dot eases around the
       tracked anchor on a ~15-second cycle; the anchor, the 3D figure,
       and the home's who-is-here all keep the true position. */
    const sph = s.phase * 9 + s.name.length;
    rec.el.style.left = (rec.x + 10 * Math.sin(now / 2400 + sph)) + "px"; rec.el.style.top = (rec.y + 8 * Math.cos(now / 2850 + sph * 1.3)) + "px";
    rec.el.classList.toggle("sitting", !!p.seated);
  }
}
const sampleAv3 = {};
function updateSampleFigures3D() {
  if (!SAMPLES_ON || !T3.scene) return;
  const now = Date.now();
  for (const s of SAMPLE_STUDENTS) {
    let a = sampleAv3[s.name];
    if (!a) { try { a = sampleAv3[s.name] = makeAvatar3(colorFor(s.name), s.name, false); T3.scene.add(a.grp); } catch (e) { continue; } }
    const p = samplePosAt(s, now);
    a.grp.position.set(w2uX(p.x), 0.12, w2uZ(p.y));
    a.grp.rotation.y = p.seated ? Math.PI : Math.sin(now / 9000 + s.phase * 5) * 0.7;
    sitPose(a, !!p.seated);
  }
}
function displaceSampleNear(x, y) {
  if (!SAMPLES_ON) return;
  const now = Date.now();
  for (const s of SAMPLE_STUDENTS) { const p = samplePosAt(s, now); if (Math.hypot(p.x - x, p.y - y) < 34) s.override = { x: x + 52, y: y + 16, until: now + 90000, zone: p.zone }; }
}

/* Who is here now (home block, amendments 1-3): real presence first, then
   the sample cast; available faculty called out by name at the top. */
function homePresenceHTML() {
  const groups = [["commons", "The Commons"], ["classroom", "The Classrooms"], ["faculty", "Faculty Row"], ["building", "Around the building"]];
  const by = { commons: [], classroom: [], faculty: [], building: [] };
  const add = (name, zid, fac) => { (by[zid] || by.building).push({ name, fac }); };
  const zidOf = (x, y) => { const z = zoneAt(x, y); return z ? z.id : "building"; };
  add(you.name + " (you)", zidOf(IMM.x, IMM.y), !!(myProfile && myProfile.role === "Faculty"));
  if (presenceChannel) {
    const st = presenceChannel.presenceState();
    for (const k of Object.keys(st)) {
      if (currentSession && k === currentSession.user.id) continue;
      const m = st[k] && st[k][0];
      if (m && m.name) add(m.name, zidOf(m.x || 0, m.y || 0), m.role === "Faculty");
    }
  }
  if (SAMPLES_ON) {
    const now = Date.now();
    for (const s of SAMPLE_STUDENTS) add(s.name, samplePosAt(s, now).zone, false);
    for (const f of SAMPLE_FACULTY_NAMES) if (sampleFacultyState(f) !== "out") add(f, "faculty", true);
  }
  let h = "";
  for (const o of hallOffices()) if (computeOfficeState(o) === "available") h += '<div class="avail-callout">● ' + esc(o.name) + " is in and available for 1:1</div>";
  let total = 0;
  for (const g of groups) {
    const list = by[g[0]]; if (!list.length) continue;
    total += list.length;
    list.sort((a, b) => (b.fac ? 1 : 0) - (a.fac ? 1 : 0));
    h += '<div class="hp-row"><span class="hp-zone">' + g[1] + " · " + list.length + '</span><span class="hp-names">' + list.map((p) => esc(p.name)).join(", ") + "</span></div>";
  }
  if (total <= 1) h += '<p class="o-blurb">It is quiet right now. The campus fills in as people sign in.</p>';
  return h;
}
function updateHomePresence() {
  const el = $("homePresence");
  if (el) el.innerHTML = homePresenceHTML();
}

function renderCommonsPanel() {
  const body = $("sheetBody"); if (!body) return;
  const names = new Set([you.name + " (you)"]);
  if (presenceChannel) {
    const st = presenceChannel.presenceState();
    for (const k of Object.keys(st)) for (const m of st[k]) { if (m.name && zoneAt(m.x || 0, m.y || 0) === ZONES[0]) names.add(m.name); }
  }
  body.innerHTML = '<div class="office">'
    + '<p class="o-blurb">The Commons is the social heart of the campus. If someone is here, you can see them, sit with them, and be seen. Presence is the point.</p>'
    + '<div class="rd-label">Here now</div>'
    + '<div class="here-list">' + Array.from(names).map((n) => '<span class="here-chip">' + esc(n) + "</span>").join("") + "</div>"
    + '<div class="rd-label">On the walls</div>'
    + '<p class="o-blurb">Student work hangs in the gallery: SIGNAL / NOISE and ORBIT STUDY, pieces from the game design and entrepreneurship studios. The medallion in the floor is the Dragon mark. New work rotates in as classes build.</p>'
    + '<div class="rd-label">The Commons Host</div>'
    + '<p class="o-blurb">The host by the door greets everyone who arrives. Say hello by walking up. Open mic and camera, when you want them, live in the full campus client; here, your avatar and your name are your presence.</p>'
    + "</div>";
}

function renderFacultyPanel() {
  const body = $("sheetBody"); if (!body) return;
  const offices = hallOffices();
  body.innerHTML = '<div class="office"><p class="o-blurb">Faculty Row: a door for every faculty member, a twin on duty at every desk, and office hours that never close. Pick a door.</p>'
    + '<div class="hallway">' + offices.map((o, i) => '<button class="door-frame" data-office="' + i + '"><span class="door' + (o.open ? "" : " closed") + '"></span><span class="nameplate">' + esc(o.name) + '</span><span class="door-state">' + (o.open ? "Door open" : "Away · twin on duty") + "</span>" + availChipHTML(o) + "</button>").join("")
    + '<div class="door-frame vacant"><span class="door closed"></span><span class="nameplate">Reserved</span><span class="door-state">Next faculty office</span></div>'
    + "</div></div>";
  body.querySelectorAll("[data-office]").forEach((b) => b.addEventListener("click", () => { const o = offices[+b.dataset.office]; if (o) renderOfficePanel(o); }));
}

/* ---------- Office panel: board, shelf, notebook, twin, meetings ---------- */
const RES_CACHE = {};
async function officeShelf(o) {
  if (RES_CACHE[o.name]) return RES_CACHE[o.name];
  let items = [];
  if (sb && currentSession && o.ownerId) {
    const { data } = await sb.from("resources").select("*").eq("owner", o.ownerId).order("created_at");
    if (data) items = data.map((r) => ({ type: r.type, title: r.title, note: r.note || "", file_url: r.file_url }));
  }
  if (!items.length) items = shelfFor(o).slice();
  RES_CACHE[o.name] = items;
  return items;
}
function renderOfficePanel(o) {
  openSheet("office", o.name);
  const body = $("sheetBody"); if (!body) return;
  currentOfficePanel = o;
  awardBadge("office_hours");
  const mine = !!(o.mine && currentSession);
  const thread = twinThreads[o.name] || [{ from: "twin", text: "I am the digital twin of " + o.name + ", chartered on their expertise, their late policy, and their teaching style. Ask me anything about the course at any hour, or ask for the human and I will book you in." }];
  twinThreads[o.name] = thread;
  const sent = meetState[o.name];
  body.innerHTML = '<div class="office">'
    + '<div class="od-sub">' + esc(o.title || "") + (mine ? " · Your office" : "") + (o.ownerId ? "" : " · Sample office") + "</div>"
    + "<h3>" + esc(o.name) + '</h3><div id="officeAvailChip">' + availChipHTML(o) + "</div>"
    + "<p>" + esc(o.blurb || "") + "</p>"
    + '<div class="rd-label">Course and work</div><p>' + esc(o.course || "") + "</p>"
    + '<div class="rd-label">Office hours</div><p>' + esc(o.hours || "") + "</p>"
    + (mine && myProfile && myProfile.role === "Faculty" ? '<div class="rd-label">Your availability</div><div class="avail-toggle"><button type="button" data-avail="available"' + (myAvail === "available" ? ' class="on"' : "") + '>Available for 1:1</button><button type="button" data-avail="busy"' + (myAvail === "busy" ? ' class="on"' : "") + ">Busy</button></div><p class='o-blurb'>Students see this on your door, in the directory, and on their home. It lasts while you are signed in.</p>" : "")
    + (/Greg Lucas/.test(o.name) ? '<button class="primary-btn" id="stepInside" type="button">Step inside the 3D office</button>' : "")
    + '<div class="rd-label">Resource shelf</div><div class="shelf" id="obShelf"><p class="o-blurb">Loading the shelf...</p></div><div class="shelf-view" id="shelfView"></div>'
    + (mine ? '<div class="add-resource"><input id="resTitle" placeholder="Add a resource: title"><select id="resType"><option>Notes</option><option>Slides</option><option>Video</option><option>Reading</option><option>Link</option></select><input type="file" id="resFile"><button class="btn" id="resAdd" type="button">Put it on my shelf</button></div>' : "")
    + '<div class="rd-label">Office board</div><div class="board-cols" id="boardCols"><p class="o-blurb">Loading the board...</p></div>'
    + (mine ? '<form class="board-form" id="cardForm"><input id="cardTitle" placeholder="New card: title"><input id="cardBody" placeholder="Details (optional)"><select id="cardCol"><option value="plan">Plan</option><option value="doing">In progress</option><option value="shared">Shared with class</option></select><input type="file" id="cardFile"><button class="btn" type="submit">Add card</button></form>' : "")
    + '<div class="rd-label">Office notebook</div><div class="nb-wrap"><div class="nb-list" id="nbList"><p class="o-blurb">Loading the notebook...</p></div><div class="nb-view" id="nbView">Pick a page. Lecture notes and course thinking live here, in sections and pages.</div></div>'
    + (mine ? '<form class="nb-form" id="nbForm"><input id="nbSection" placeholder="Section (e.g. Lecture Notes)"><input id="nbTitle" placeholder="Page title"><textarea id="nbBody" placeholder="Write the page..."></textarea><button class="btn" type="submit">Save page</button><button class="btn ghost" type="button" id="nbDelete" style="display:none">Delete page</button></form>' : "")
    + '<div class="rd-label">The digital twin</div><div class="twin-box">'
    + '<div class="twin-head"><div class="twin-face">' + esc(initials(o.name.replace("Prof. ", "").replace("Dr. ", ""))) + '</div><div><div class="twin-name">' + esc(o.name) + "'s twin</div>" + '<div class="twin-duty">' + (o.open ? "On duty, assisting. The human is also in." : "On duty. The human is away; the twin holds the office.") + "</div></div></div>"
    + '<div class="chat-log" id="chatLog">' + thread.map((m) => '<div class="bubble ' + m.from + '">' + esc(m.text) + "</div>").join("") + "</div>"
    + '<div class="twin-chips">' + ["What is the late policy?", "What is due next?", "How should I write my Operating Report?", "What counts as evidence?", "Can I use AI tools?"].map((c) => '<button class="chip" data-twin-chip="' + esc(c) + '" type="button">' + esc(c) + "</button>").join("") + "</div>"
    + '<form class="chat-form" id="chatForm"><input id="chatInput" placeholder="Ask the twin about the course, policies, the work..." autocomplete="off"><button class="btn" type="submit">Ask</button></form></div>'
    + '<div class="rd-label">The human</div>'
    + "<p>" + (sent ? "Request sent and saved. " + esc(o.name) + " sees it in their office inbox." : "Questions are the twin's job. Judgment, exceptions, and encouragement are the human's. Request time and it lands in the office inbox.") + "</p>"
    + '<button class="btn" id="meetBtn" type="button">' + (sent ? "Meeting requested" : "Request a meeting with the human") + "</button>"
    + '<form class="meet-form" id="meetForm" hidden><input id="meetTopic" placeholder="What do you want to talk about?"><select id="meetSlot"><option>First available office hour</option><option>' + esc(o.hours || "Office hours") + '</option><option>Request a different time</option></select><button class="btn" type="submit">Send request</button></form>'
    + (mine ? '<div class="rd-label">Your meeting inbox</div><div id="inboxList"><p class="o-blurb">Loading...</p></div>' : "")
    + (mine && o.id ? '<div class="rd-label">Your office settings</div><form class="board-form" id="officeSettingsForm" style="flex-direction:column;align-items:stretch"><input id="osTitle" placeholder="Your title"><input id="osCourse" placeholder="Course and work"><input id="osHours" placeholder="Office hours, as students see them"><textarea id="osBlurb" placeholder="Welcome note"></textarea><label class="o-blurb">Your door: <select id="osOpen"><option value="true">Open</option><option value="false">Closed: the twin holds the office</option></select></label><button class="btn" type="submit">Save my office</button></form>' : "")
    + '<div class="rd-label">Twin inbox: questions routed past the twin</div><div id="twinInbox"><p class="o-blurb">Loading...</p></div>'
    + '<p id="officeMsg"></p></div>';
  const si = $("stepInside"); if (si) si.addEventListener("click", () => { closeSheet(); openDoor({ greg: true }); });
  body.querySelectorAll("[data-avail]").forEach((b) => b.addEventListener("click", () => { setMyAvail(b.dataset.avail); body.querySelectorAll("[data-avail]").forEach((x) => x.classList.toggle("on", x.dataset.avail === myAvail)); }));
  guard("panel:avail", () => {
    /* The meeting control leads with the live option when the teacher is in
       and available (amendment 2): "Ask for a 1:1 now" opens the same proven
       form with the immediate slot preselected, so the request itself is
       the knock and the flag rides the slot into the office inbox. Absent
       or busy, the form alone shows, labeled honestly. */
    const mb = $("meetBtn"); if (!mb || mine) return;
    const state = computeOfficeState(o);
    if (state === "available") {
      const now = document.createElement("button");
      now.className = "primary-btn"; now.id = "meetNowBtn"; now.type = "button"; now.textContent = "Ask for a 1:1 now";
      mb.parentNode.insertBefore(now, mb);
      const slot = $("meetSlot"); const opt = document.createElement("option");
      opt.textContent = "Right now: a 1:1 in the office"; slot.insertBefore(opt, slot.firstChild);
      now.addEventListener("click", () => { const f = $("meetForm"); if (!f) return; f.classList.add("open"); f.hidden = false; slot.value = opt.textContent; const t = $("meetTopic"); if (t) t.focus(); });
    } else {
      const note = document.createElement("p"); note.className = "o-blurb";
      note.textContent = state === "busy" ? "In the office, but busy right now. The request form is the knock that waits: it lands in the office inbox." : "Not in right now. Leave a request and it lands in the office inbox; the twin holds the office in the meantime.";
      mb.parentNode.insertBefore(note, mb);
    }
  });
  guard("panel:shelf", () => renderShelfSection(o, mine));
  guard("panel:board", () => renderBoardSection(o, mine));
  guard("panel:notebook", () => renderNotebookSection(o, mine));
  guard("panel:twin", () => wireTwin(o, mine));
  guard("panel:meet", () => wireMeet(o, mine));
  if (mine) { guard("panel:inbox", () => renderInbox(o)); guard("panel:settings", () => wireSettings(o)); }
  guard("panel:twinbox", () => renderTwinInbox(o, mine));
}
async function renderShelfSection(o, mine) {
  const shelf = await officeShelf(o);
  const el = $("obShelf"); if (!el) return;
  el.innerHTML = shelf.length ? shelf.map((r, i) => '<button class="shelf-item" data-shelf="' + i + '" type="button"><span class="si-type">' + esc(r.type || "Resource") + '</span><span class="si-title">' + esc(r.title || "") + "</span></button>").join("") : '<p class="o-blurb">The shelf is empty for now. Lecture notes, decks, and videos live here, not buried in a module list.</p>';
  el.querySelectorAll("[data-shelf]").forEach((b) => b.addEventListener("click", () => {
    const r = shelf[+b.dataset.shelf];
    if (r.file_url && !String(r.file_url).startsWith("file:")) { window.open(r.file_url, "_blank"); return; }
    const v = $("shelfView"); if (v) v.textContent = (r.type || "") + ": " + (r.title || "") + (r.note ? ". " + r.note : "");
  }));
  const resAdd = $("resAdd");
  if (resAdd) resAdd.addEventListener("click", async () => {
    const title = $("resTitle").value.trim(); if (!title || !sb || !currentSession) return;
    let fileUrl = null;
    const file = $("resFile").files[0];
    if (file) {
      const path = currentSession.user.id + "/" + Date.now() + "-" + file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const up = await sb.storage.from("shelf-files").upload(path, file);
      if (!up.error) fileUrl = sb.storage.from("shelf-files").getPublicUrl(path).data.publicUrl;
    }
    await sb.from("resources").insert({ owner: currentSession.user.id, office_name: o.name, type: $("resType").value, title, file_url: fileUrl });
    delete RES_CACHE[o.name];
    renderOfficePanel(o);
  });
}
async function renderBoardSection(o, mine) {
  const el = $("boardCols"); if (!el) return;
  const cols = [["plan", "Plan"], ["doing", "In Progress"], ["shared", "Shared With Class"]];
  let cards = [];
  if (sb && o.ownerId) {
    const { data } = await sb.from("board_cards").select("*").eq("office_owner", o.ownerId).order("created_at");
    cards = data || [];
  } else if (o.pinned) {
    cards = o.pinned.map((p, i) => ({ id: "pin" + i, column_key: "plan", title: p, body: "" }));
  }
  el.innerHTML = cols.map(([key, label]) => '<div class="board-col"><h4>' + label + "</h4>" + cards.filter((c) => c.column_key === key).map((c) => '<div class="post-card"><b>' + esc(c.title || "") + "</b>" + (c.body ? "<p>" + esc(c.body) + "</p>" : "") + (mine && sb && o.ownerId ? '<div class="card-actions"><button class="mini-btn" data-move="' + c.id + '" type="button">Move</button><button class="mini-btn" data-delcard="' + c.id + '" type="button">Delete</button></div>' : "") + "</div>").join("") + "</div>").join("");
  el.querySelectorAll("[data-move]").forEach((b) => b.addEventListener("click", async () => {
    const card = cards.find((c) => String(c.id) === b.dataset.move); if (!card) return;
    const next = card.column_key === "plan" ? "doing" : card.column_key === "doing" ? "shared" : "plan";
    await sb.from("board_cards").update({ column_key: next }).eq("id", card.id);
    renderOfficePanel(o);
  }));
  el.querySelectorAll("[data-delcard]").forEach((b) => b.addEventListener("click", async () => { await sb.from("board_cards").delete().eq("id", b.dataset.delcard); renderOfficePanel(o); }));
  const form = $("cardForm");
  if (form) form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = $("cardTitle").value.trim(); if (!title || !sb || !currentSession) return;
    let fileUrl = null, fileName = null;
    const file = $("cardFile").files[0];
    if (file) {
      const path = currentSession.user.id + "/cards/" + Date.now() + "-" + file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const up = await sb.storage.from("shelf-files").upload(path, file);
      if (!up.error) { fileUrl = sb.storage.from("shelf-files").getPublicUrl(path).data.publicUrl; fileName = file.name; }
    }
    await sb.from("board_cards").insert({ office_owner: currentSession.user.id, column_key: $("cardCol").value, title, body: $("cardBody").value.trim(), file_url: fileUrl, file_name: fileName });
    renderOfficePanel(o);
  });
}
async function renderNotebookSection(o, mine) {
  const list = $("nbList"); if (!list) return;
  if (!sb || !o.ownerId) { list.innerHTML = '<p class="o-blurb">Sample offices keep their notebook in the demo. Sign in with a faculty account and your notebook lives here, in sections and pages.</p>'; return; }
  const { data } = await sb.from("notebook_pages").select("*").eq("office_owner", o.ownerId).order("created_at");
  const pages = data || [];
  list.innerHTML = pages.length ? pages.map((p) => '<button class="nb-page" data-page="' + p.id + '" type="button"><span class="nb-sec">' + esc(p.section || "Notes") + "</span>" + esc(p.title || "Untitled") + "</button>").join("") : '<p class="o-blurb">No pages yet.</p>';
  let editingId = null;
  list.querySelectorAll("[data-page]").forEach((b) => b.addEventListener("click", () => {
    const p = pages.find((x) => String(x.id) === b.dataset.page); if (!p) return;
    editingId = p.id;
    const v = $("nbView"); if (v) v.innerHTML = "<h4>" + esc(p.title || "") + "</h4><p>" + esc(p.body || "") + "</p>";
    if (mine) { $("nbSection").value = p.section || ""; $("nbTitle").value = p.title || ""; $("nbBody").value = p.body || ""; $("nbDelete").style.display = ""; }
  }));
  const form = $("nbForm");
  if (form) form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const row = { office_owner: currentSession.user.id, section: $("nbSection").value.trim() || "Notes", title: $("nbTitle").value.trim(), body: $("nbBody").value };
    if (!row.title) return;
    if (editingId) await sb.from("notebook_pages").update(row).eq("id", editingId);
    else await sb.from("notebook_pages").insert(row);
    renderOfficePanel(o);
  });
  const del = $("nbDelete");
  if (del) del.addEventListener("click", async () => { if (editingId) { await sb.from("notebook_pages").delete().eq("id", editingId); renderOfficePanel(o); } });
}
function wireTwin(o, mine) {
  const form = $("chatForm"); if (!form) return;
  const thread = twinThreads[o.name];
  const ask = async (q) => {
    awardBadge("met_the_twin");
    thread.push({ from: "student", text: q });
    thread.push({ from: "twin", text: "One moment." });
    renderOfficePanel(o);
    let answer = null;
    try {
      const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 14000);
      const res = await fetch("/api/twin", { method: "POST", headers: { "Content-Type": "application/json" }, signal: ctrl.signal, body: JSON.stringify({ office: { name: o.name, title: o.title, course: o.course, hours: o.hours, blurb: o.blurb }, question: q }) });
      clearTimeout(to);
      if (res.ok) { const j = await res.json(); if (j && j.answer) answer = j.answer; }
    } catch (e) { answer = null; }
    thread[thread.length - 1] = { from: "twin", text: answer || twinReply(o, q) };
    renderOfficePanel(o);
    const log = $("chatLog"); if (log) log.scrollTop = log.scrollHeight;
  };
  form.addEventListener("submit", (e) => { e.preventDefault(); const q = $("chatInput").value.trim(); if (q) ask(q); });
  document.querySelectorAll("[data-twin-chip]").forEach((b) => b.addEventListener("click", () => ask(b.dataset.twinChip)));
}
async function renderTwinInbox(o, mine) {
  const el = $("twinInbox"); if (!el) return;
  if (!sb || !currentSession) { el.innerHTML = '<p class="o-blurb">Sign in and questions the twin cannot answer route here, to the human.</p>'; return; }
  const { data } = await sb.from("twin_questions").select("*").eq("office_name", o.name).order("created_at", { ascending: false }).limit(12);
  const qs = data || [];
  el.innerHTML = qs.length ? qs.map((q) => '<div class="inbox-item"><b>' + esc(q.asker_name || "A student") + "</b>: " + esc(q.question || "") + (q.answer ? '<div class="note-meta">Answered: ' + esc(q.answer) + "</div>" : (mine ? '<form class="tq-form" data-tq="' + q.id + '"><input placeholder="Answer as the human"><button class="mini-btn" type="submit">Answer</button></form>' : '<div class="note-meta">Waiting on the human.</div>')) + "</div>").join("") : '<p class="o-blurb">Nothing routed yet. When a student asks past the twin\'s charter, the question lands here instead of dying in a chat log.</p>';
  el.querySelectorAll("[data-tq]").forEach((f) => f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = f.querySelector("input").value.trim(); if (!text) return;
    await sb.from("twin_questions").update({ answer: text, status: "answered" }).eq("id", f.dataset.tq);
    renderOfficePanel(o);
  }));
}
function wireMeet(o, mine) {
  const btn = $("meetBtn"); if (!btn) return;
  /* The CSS contract is class-based (.meet-form is display:none until .open);
     toggling the hidden attribute alone could never show the form, because
     the class rule kept it none either way (fix wave 3: the dead button). */
  btn.addEventListener("click", () => { const f = $("meetForm"); if (!f) return; const open = f.classList.toggle("open"); f.hidden = !open; });
  const form = $("meetForm");
  if (form) form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const topic = $("meetTopic").value.trim(); if (!topic) return;
    if (!sb || !currentSession) { showToast("Sign in to request a meeting."); return; }
    const ins = await sb.from("meeting_requests").insert({ office_owner: o.ownerId || null, office_name: o.name, requester: currentSession.user.id, requester_name: you.name, topic, slot: $("meetSlot").value });
    if (ins.error) { showToast("That request did not save. Try again."); return; }
    meetState[o.name] = true;
    awardBadge("connector");
    showToast("Request sent to " + o.name + ".");
    renderOfficePanel(o);
  });
}
async function renderInbox(o) {
  const el = $("inboxList"); if (!el || !sb || !currentSession) return;
  const { data } = await sb.from("meeting_requests").select("*").eq("office_owner", currentSession.user.id).eq("status", "open").order("created_at", { ascending: false });
  const inbox = data || [];
  el.innerHTML = inbox.length ? inbox.map((r) => '<div class="inbox-item"><b>' + esc(r.requester_name || "A student") + "</b>: " + esc(r.topic || "Office hours visit") + '<div class="note-meta">' + esc(r.slot || "") + ' · <button class="mini-btn" data-handled="' + r.id + '" type="button">Mark handled</button></div></div>').join("") : '<p class="o-blurb">No open requests. When a student books you from this office, it lands here.</p>';
  el.querySelectorAll("[data-handled]").forEach((b) => b.addEventListener("click", async () => { await sb.from("meeting_requests").update({ status: "handled" }).eq("id", b.dataset.handled); renderOfficePanel(o); }));
}
function wireSettings(o) {
  const form = $("officeSettingsForm"); if (!form) return;
  $("osTitle").value = o.title || ""; $("osCourse").value = o.course || ""; $("osHours").value = o.hours || ""; $("osBlurb").value = o.blurb || ""; $("osOpen").value = o.open ? "true" : "false";
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const patch = { title: $("osTitle").value.trim(), course: $("osCourse").value.trim(), hours: $("osHours").value.trim(), blurb: $("osBlurb").value.trim(), is_open: $("osOpen").value === "true" };
    const { error } = await sb.from("offices").update(patch).eq("id", o.id);
    if (error) { showToast("Those settings did not save."); return; }
    Object.assign(o, { title: patch.title, course: patch.course, hours: patch.hours, blurb: patch.blurb, open: patch.is_open });
    if (myOffice && myOffice.id === o.id) Object.assign(myOffice, o);
    showToast("Your office is updated, door plate and all.");
    renderHallway3D();
    renderOfficePanel(o);
  });
}

/* ---------- Classrooms: Mission Control + Pixel Arcade ---------- */
const CLASSROOMS = [
  { id: "mission", name: "Mission Control", course: "ENT 595 · The Founder Residency" },
  { id: "arcade", name: "Pixel Arcade", course: "Game Design Studio" },
];
const ROWS = ["A", "B", "C", "D"], PER_ROW = 6;
const classState = {}, mySeats = {}, stageState = {}, classChannels = {}, classPosts = {};
let currentClass = "mission", classPostsLoaded = false;
function youtubeId(url) { const m = /[?&]v=([\w-]{6,})|youtu\.be\/([\w-]{6,})|\/embed\/([\w-]{6,})/.exec(url || ""); return m ? (m[1] || m[2] || m[3]) : null; }
/* The class board load must survive this project's intermittent dropped
   connections: the old single fetch read an empty result as an empty board
   and never tried again, so a dropped connection at entry meant a stocked
   board rendered as "Nothing posted yet." Three attempts with backoff, an
   honest loaded flag, and a re-fetch whenever the panel opens on a load that
   failed or came back empty. The board data itself is not the problem. */
let classPostsOk = false, classPostsFetchAt = 0;
async function loadClassPosts() {
  if (!sb) return false;
  classPostsFetchAt = Date.now();
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await sb.from("resources").select("*").in("office_name", ["classroom:mission", "classroom:arcade"]).order("created_at", { ascending: false });
      if (res.error) throw res.error;
      const fresh = {};
      (res.data || []).forEach((p) => { const id = String(p.office_name).split(":")[1]; (fresh[id] = fresh[id] || []).push(p); });
      for (const k of Object.keys(classPosts)) delete classPosts[k];
      Object.assign(classPosts, fresh);
      classPostsLoaded = true;
      classPostsOk = (res.data || []).length > 0;
      if (window.__swHealth) window.__swHealth.boardPosts = (res.data || []).length;
      return true;
    } catch (e) {
      if (attempt < 2) await new Promise((r) => setTimeout(r, 900 * (attempt + 1)));
    }
  }
  classPostsLoaded = false;
  swFail("board:load", new Error("class board fetch failed after 3 attempts"));
  return false;
}
async function refetchBoardIfStale() {
  if (!sb || (classPostsLoaded && classPostsOk)) return;
  if (Date.now() - classPostsFetchAt < 4000) return; // debounce: panel opens and tab clicks share one retry
  if (await loadClassPosts() && sheetKind === "classrooms") renderClassroom();
  if (!$("home").hidden) renderHome();
}
async function initClassrooms() {
  if (!sb) return;
  const { data } = await sb.from("classroom_state").select("*");
  (data || []).forEach((r) => { classState[r.classroom_id] = r; });
  sb.channel("classroom-state-rt").on("postgres_changes", { event: "UPDATE", schema: "public", table: "classroom_state" }, (p) => { classState[p.new.classroom_id] = p.new; if (sheetKind === "classrooms") renderClassroom(); }).subscribe();
  await loadClassPosts();
  if (!$("home").hidden) renderHome();
  for (const c of CLASSROOMS) joinClassChannel(c.id);
}
function joinClassChannel(id) {
  if (!sb || classChannels[id]) return;
  const key = currentSession.user.id;
  const ch = sb.channel("classroom-" + id, { config: { presence: { key } } });
  ch.on("presence", { event: "sync" }, () => { if (sheetKind === "classrooms" && currentClass === id) renderClassroom(); });
  ch.subscribe(async (st) => { if (st === "SUBSCRIBED") await trackClass(CLASSROOMS.find((c) => c.id === id)); });
  classChannels[id] = ch;
}
async function trackClass(c) {
  const ch = c && classChannels[c.id]; if (!ch) return;
  await ch.track({ name: you.name, seat: mySeats[c.id] || null, stage: !!stageState[c.id], role: myProfile ? myProfile.role : "Student" });
}
function classOccupancy(id) {
  const ch = classChannels[id]; const out = {};
  if (!ch) return out;
  const st = ch.presenceState();
  for (const k of Object.keys(st)) for (const m of st[k]) if (m.seat) out[m.seat] = m;
  return out;
}
async function ensureMaterials() {
  if (window.CLASS_FILES) return;
  await new Promise((resolve, reject) => { const s = document.createElement("script"); s.src = "assets-materials.js"; s.onload = resolve; s.onerror = reject; document.head.appendChild(s); });
}
async function renderClassroom() {
  const body = $("sheetBody"); if (!body || sheetKind !== "classrooms") return;
  awardBadge("board_scholar");
  const keepDraft = {};
  ["postKind", "postTitle", "postLink", "postBody", "screenTitle", "screenUrl"].forEach((fid) => { const el = document.getElementById(fid); if (el) keepDraft[fid] = el.value; });
  const c = CLASSROOMS.find((x) => x.id === currentClass) || CLASSROOMS[0];
  const st = classState[c.id] || {};
  const occ = classOccupancy(c.id);
  const isFac = !!(myProfile && myProfile.role === "Faculty");
  const posts = (classPosts[c.id] || []).slice().sort((a, b) => ((a.type === "Syllabus") - (b.type === "Syllabus")) || (String(b.created_at).localeCompare(String(a.created_at))));
  const yt = youtubeId(st.screen_url);
  let h = '<div class="office"><div class="class-tabs">' + CLASSROOMS.map((x) => '<button class="class-tab' + (x.id === c.id ? " on" : "") + '" data-cls="' + x.id + '" type="button">' + esc(x.name) + "</button>").join("") + "</div>"
    + '<div class="od-sub">' + esc(c.course) + "</div>"
    + '<div class="screen-box">' + (st.screen_title || st.screen_url ? "<b>" + esc(st.screen_title || "On the screen") + "</b>" + (yt ? '<div class="screen-embed"><iframe src="https://www.youtube.com/embed/' + yt + '" title="Class screen" allowfullscreen></iframe></div>' : st.screen_url ? '<p><a href="' + esc(st.screen_url) + '" target="_blank" rel="noopener">Open the screen link</a></p>' : "") : "<b>The faculty screen</b><p class='o-blurb'>Nothing on the screen yet. Faculty can put a video or a link up for every seat.</p>") + "</div>"
    + (isFac ? '<form class="board-form" id="screenForm"><input id="screenTitle" placeholder="Screen title"><input id="screenUrl" placeholder="YouTube or page URL"><button class="btn" type="submit">Put it on the screen</button></form>' : "")
    + '<div class="rd-label">Seats: presence you can see</div><div class="seat-grid">';
  for (const r of ROWS) for (let n = 1; n <= PER_ROW; n++) {
    const id = r + n, o2 = occ[id], mineSeat = mySeats[c.id] === id;
    h += '<button class="seat' + (o2 ? " taken" : "") + (mineSeat ? " mine" : "") + '" data-seat="' + id + '" type="button"' + (!currentSession ? " disabled" : "") + ">" + id + (o2 ? "<span>" + esc(o2.name || "") + "</span>" : "") + "</button>";
  }
  h += '</div><p class="o-blurb">Click a seat to take it. Everyone in this classroom sees your name on it.</p>'
    + '<button class="btn ghost" id="stageBtn" type="button">' + (stageState[c.id] ? "Leave the stage" : "Take the stage") + "</button>"
    + '<div class="rd-label">Class board</div><div class="board-list">'
    + (posts.length ? posts.map((p) => '<div class="post-card"><span class="si-type">' + esc(p.type || "Post") + "</span> <b>" + esc(p.title || "") + "</b>" + (p.note ? "<p>" + esc(p.note) + "</p>" : "") + (p.file_url ? (String(p.file_url).startsWith("file:") ? ' <button class="mini-btn" data-classfile="' + esc(String(p.file_url).slice(5)) + '" type="button">Download the file</button>' : ' <a href="' + esc(p.file_url) + '" target="_blank" rel="noopener">Open</a>') : "") + (isFac && p.id ? ' <button class="mini-btn" data-delpost="' + p.id + '" type="button">Remove</button>' : "") + "</div>").join("") : '<p class="o-blurb">Nothing posted yet.</p>')
    + "</div>"
    + (isFac ? '<form class="board-form" id="postForm"><select id="postKind"><option>Syllabus</option><option>Lecture</option><option>Hint</option></select><input id="postTitle" placeholder="Post title"><input id="postLink" placeholder="Link (optional)"><textarea id="postBody" placeholder="The post itself"></textarea><button class="btn" type="submit">Post to the board</button></form>' : "")
    + "</div>";
  body.innerHTML = h;
  body.querySelectorAll("[data-cls]").forEach((b) => b.addEventListener("click", () => { currentClass = b.dataset.cls; renderClassroom(); refetchBoardIfStale(); }));
  body.querySelectorAll("[data-seat]").forEach((b) => b.addEventListener("click", async () => {
    const id = b.dataset.seat;
    mySeats[c.id] = mySeats[c.id] === id ? null : id;
    if (mySeats[c.id]) awardBadge("take_your_seat");
    await trackClass(c);
    if (mySeats[c.id]) showToast("Seat " + id + " in " + c.name + " is yours. The screen is at the front.");
    renderClassroom();
  }));
  const stageBtn = $("stageBtn");
  if (stageBtn) stageBtn.addEventListener("click", async () => { stageState[c.id] = !stageState[c.id]; await trackClass(c); renderClassroom(); });
  const screenForm = $("screenForm");
  if (screenForm) screenForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!sb || !currentSession) return;
    const upd = await sb.from("classroom_state").update({ screen_title: $("screenTitle").value.trim(), screen_url: $("screenUrl").value.trim(), set_by: currentSession.user.id, updated_at: new Date().toISOString() }).eq("classroom_id", c.id);
    if (!upd.error) { classState[c.id] = Object.assign({}, classState[c.id], { screen_title: $("screenTitle").value.trim(), screen_url: $("screenUrl").value.trim() }); showToast("On the screen in " + c.name + " for every seat."); }
    renderClassroom();
  });
  const postForm = $("postForm");
  if (postForm) postForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!sb || !currentSession) return;
    const title = $("postTitle").value.trim();
    if (!title) { showToast("Give the post a title first."); return; }
    const row = { owner: currentSession.user.id, office_name: "classroom:" + c.id, type: $("postKind").value, title, note: $("postBody").value.trim(), file_url: $("postLink").value.trim() || null };
    const ins = await sb.from("resources").insert(row).select("*").single();
    if (!ins.error && ins.data) { (classPosts[c.id] = classPosts[c.id] || []).unshift(ins.data); showToast("Posted to the " + c.name + " board."); }
    else showToast("That post did not save. Try again.");
    renderClassroom();
  });
  body.querySelectorAll("[data-classfile]").forEach((b) => b.addEventListener("click", async () => {
    const name = b.dataset.classfile;
    try { await ensureMaterials(); } catch (e) { swFail("class:materials", e); }
    const b64 = window.CLASS_FILES && window.CLASS_FILES[name];
    if (!b64) { showToast("That file is not on the shelf yet."); return; }
    const bin = atob(b64); const buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([buf], { type: "application/pdf" }));
    const aEl = document.createElement("a"); aEl.href = url; aEl.download = name; aEl.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }));
  body.querySelectorAll("[data-delpost]").forEach((b) => b.addEventListener("click", async () => {
    await sb.from("resources").delete().eq("id", b.dataset.delpost);
    classPosts[c.id] = (classPosts[c.id] || []).filter((p) => String(p.id) !== b.dataset.delpost);
    renderClassroom();
  }));
  Object.entries(keepDraft).forEach(([fid, val]) => { const fel = document.getElementById(fid); if (fel && !fel.value) fel.value = val; });
}

/* ---------- Boot ---------- */
setAuthMode("login");
syncHints();
if (window.__swHealth) window.__swHealth.boot = "ok";
