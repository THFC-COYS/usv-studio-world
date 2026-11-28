"use strict";
/* The Studio World: coded prototype. All state is in-memory and simulated
   except the visitor's own camera, which uses the real device when allowed. */

const $ = (id) => document.getElementById(id);

/* ---------- Avatar art ---------- */
const AVATAR_STYLES = [
  { skin: "#f2c9a0", hair: "#2b2b2b", hairStyle: "short", shirt: "#F26522" },
  { skin: "#c68863", hair: "#14100d", hairStyle: "bun",   shirt: "#1f8a8a" },
  { skin: "#8d5524", hair: "#000000", hairStyle: "long",  shirt: "#0F2040" },
  { skin: "#ffdbac", hair: "#b5651d", hairStyle: "short", shirt: "#5b7fb4" },
  { skin: "#e0ac69", hair: "#3a2a18", hairStyle: "bun",   shirt: "#7a4fa3" },
  { skin: "#f2c9a0", hair: "#d9d9d9", hairStyle: "short", shirt: "#1d9e62" },
  { skin: "#96613a", hair: "#1c1c1c", hairStyle: "long",  shirt: "#c2432e" },
  { skin: "#ffdbac", hair: "#704214", hairStyle: "bun",   shirt: "#e3a008" },
];
function avatarSVG(s, uid) {
  const hair = s.hairStyle === "bun"
    ? `<circle cx="32" cy="10" r="6" fill="${s.hair}"/><path d="M16 26a16 15 0 0 1 32 0l0 -4a16 13 0 0 0 -32 0z" fill="${s.hair}"/>`
    : s.hairStyle === "long"
    ? `<path d="M14 50l0 -24a18 17 0 0 1 36 0l0 24l-7 0l0 -22a11 10 0 0 0 -22 0l0 22z" fill="${s.hair}"/>`
    : `<path d="M16 25a16 15 0 0 1 32 0l0 -3a16 12 0 0 0 -32 0z" fill="${s.hair}"/>`;
  return `<svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M8 64c2 -14 12 -20 24 -20s22 6 24 20z" fill="${s.shirt}"/>
    ${hair}
    <circle cx="32" cy="27" r="13" fill="${s.skin}"/>
    ${s.hairStyle === "short" ? `<path d="M19 24a13 12 0 0 1 26 0l0 -5a13 10 0 0 0 -26 0z" fill="${s.hair}"/>` : ""}
    <circle cx="27.5" cy="27" r="1.6" fill="#20242c"/><circle cx="36.5" cy="27" r="1.6" fill="#20242c"/>
    <path d="M28 33q4 3 8 0" stroke="#20242c" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  </svg>`;
}
const micSVG = (on) => `<svg viewBox="0 0 24 24"><rect x="9" y="2.5" width="6" height="11" rx="3" fill="${on ? "#1d9e62" : "#98a2b3"}"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0" stroke="${on ? "#1d9e62" : "#98a2b3"}" stroke-width="2" fill="none"/><line x1="12" y1="17.5" x2="12" y2="21" stroke="${on ? "#1d9e62" : "#98a2b3"}" stroke-width="2"/>${on ? "" : '<line x1="4" y1="4" x2="20" y2="20" stroke="#d64545" stroke-width="2.2"/>'}</svg>`;
const camSVG = (on) => `<svg viewBox="0 0 24 24"><rect x="2.5" y="7" width="12.5" height="10" rx="2" fill="${on ? "#1d9e62" : "#98a2b3"}"/><path d="M15 10.2l6.5 -3.2v10l-6.5 -3.2z" fill="${on ? "#1d9e62" : "#98a2b3"}"/>${on ? "" : '<line x1="4" y1="4" x2="20" y2="20" stroke="#d64545" stroke-width="2.2"/>'}</svg>`;

/* ---------- Rooms / zones ---------- */
const ZONES = [
  { id: "studioA", name: "Venture Studio", x: 2,  y: 4,  w: 30, h: 42 },
  { id: "simlab",  name: "Simulation Lab",    x: 34, y: 4,  w: 32, h: 22 },
  { id: "studioB", name: "Game Dev Lab",   x: 68, y: 4,  w: 30, h: 42 },
  { id: "commons", name: "The Commons",       x: 34, y: 30, w: 32, h: 42 },
  { id: "critique",name: "Critique Wall",     x: 2,  y: 52, w: 30, h: 44 },
  { id: "defense", name: "Defense Room",      x: 68, y: 52, w: 30, h: 44 },
  { id: "library", name: "Learning Resource Center",           x: 34, y: 76, w: 15, h: 20 },
  { id: "gallery", name: "The Gallery",       x: 51, y: 76, w: 15, h: 20 },
];
const ROOMS = {
  studioA: { sub: "Crew workspace", body: "ENT 595 venture crews build here. Desks are persistent: your board, your ledger, and your half-built product stay exactly where you left them, because the studio never closes.", pinned: ["LockerBite pilot board, Week 4 build", "Wholly safety-check prototype, in critique", "Quarter Moon Studio release wall"], next: "Build Night, tonight 6:30 PM PT", agent: "Studio Steward (keeps boards, files, and deadlines in order)" },
  studioB: { sub: "Crew workspace", body: "Modeled on the real campus game development labs. Playtests run in the open, and other crews wander in to test builds the way visitors wander into a real studio.", pinned: ["CTY recompiler, coming-soon page live", "Level blockout, playable in browser", "Audio crew mix board, v3"], next: "Open playtest, Thursday 5:00 PM PT", agent: "Playtest Runner (recruits testers, logs sessions)" },
  simlab: { sub: "Embodied practice", body: "Simulations no physical campus can afford: negotiate with an AI board that remembers last week, run a virtual company on live market data, rehearse the hard conversation where failure is cheap.", pinned: ["Term-sheet negotiation, round 3", "Dining-manager objection simulator", "Founder defense rehearsal room"], next: "Negotiation ladder, Wednesday 4:00 PM PT", agent: "Simulation Director (runs scenarios, keeps score honestly)" },
  commons: { sub: "The hallway, rebuilt", body: "The social center of the campus. Serendipity is designed in: you cross paths here, overhear a critique, get pulled into a playtest. Presence is ambient, so the place feels inhabited, not archived.", pinned: ["Demo Friday lineup forming", "New crew introductions wall", "City chapter meetups: San Jose, Phoenix, Austin"], next: "Founder standup, daily 9:00 AM PT", agent: "Commons Host (introduces people who should meet)" },
  critique: { sub: "Witness", body: "Work goes on the wall before it is finished, on purpose. Crews pin builds for structured critique from peers, journeymen, and faculty. Critique is the social fabric of the place.", pinned: ["14 builds pinned this week", "Critique rubric: claim, evidence, next step", "Journeyman office hours at the wall"], next: "Critique Hour, today 12:00 PM PT", agent: "Wall Keeper (schedules critique, archives the notes)" },
  defense: { sub: "Judgment", body: "Gates and defenses happen here, chaired by faculty, in front of practitioner juries. This is where mastery is proved by work and defense, and where the record gets sealed.", pinned: ["Pivot Gate defenses, Week 6", "Jury roster: founders, operators, alumni", "Defense recordings enter the Proof Ledger"], next: "Public defense, Friday 3:00 PM PT", agent: "Defense Clerk (schedules juries, seals the record)" },
  library: { sub: "The personal shelf", body: "USV's Learning Resource Center, rebuilt as a place: not a database login, but a reading room where each student's shelf is curated by their tutor and their faculty, one click from the studio floor.", pinned: ["Market data terminals", "Exemplar defenses from prior cohorts", "Citation and evidence help desk"], next: "Research clinic, Tuesday 2:00 PM PT", agent: "Shelf Curator (builds each student's reading shelf)" },
  gallery: { sub: "The audience is in the room", body: "Finished and in-progress work, public by default. Employers, alumni, and other cohorts walk this floor. Quality stops needing to be policed when the audience is real.", pinned: ["This term's public outcome record", "Employer walk-throughs every Friday", "Alumni picks of the week"], next: "Employer gallery walk, Friday 11:00 AM PT", agent: "Gallery Guide (routes employer interest to crews)" },
};

/* ---------- People ---------- */
const PEOPLE = [
  { name: "Maya R.", role: "Student", crew: "Crew Atlas", zone: "commons", style: 1, mic: true,  cam: true,  work: "Polishing her Demo Friday build" },
  { name: "Prof. Lucas", role: "Faculty", crew: "ENT 595", zone: "studioA", style: 5, mic: true, cam: false, work: "Chairing board reviews in Studio A" },
  { name: "Jazmyn L.", role: "Student", crew: "Wholly", zone: "studioA", style: 2, mic: false, cam: false, work: "Testing the Safety Check flow" },
  { name: "Chad Y.", role: "Student", crew: "CTY Technologies", zone: "studioB", style: 3, mic: true, cam: false, work: "Running a playtest of the recompiler page" },
  { name: "Dean P.", role: "Faculty", crew: "Juries", zone: "defense", style: 0, mic: false, cam: true, work: "Reviewing Friday's defense roster" },
  { name: "Priya S.", role: "Student", crew: "Crew Atlas", zone: "critique", style: 4, mic: true, cam: true, work: "Pinning a build to the Critique Wall" },
  { name: "Marcus T.", role: "Student", crew: "Northwind Audio", zone: "studioB", style: 6, mic: false, cam: false, work: "Mixing the Week 5 demo track" },
  { name: "Elena V.", role: "Student", crew: "Journeyman", zone: "critique", style: 7, mic: true, cam: false, work: "Journeyman office hours at the wall" },
  { name: "Sam K.", role: "Student", crew: "Ledgerline", zone: "simlab", style: 0, mic: false, cam: true, work: "Round 3 of the negotiation simulation" },
  { name: "Ana G.", role: "Student", crew: "Crew Atlas", zone: "library", style: 1, mic: false, cam: false, work: "Pulling market sources for the model" },
  { name: "Tom W.", role: "Student", crew: "Veteran", zone: "commons", style: 3, mic: true, cam: false, work: "Meeting his crew in the Commons" },
  { name: "Ruth D.", role: "Faculty", crew: "Academics", zone: "gallery", style: 4, mic: false, cam: false, work: "Walking the Gallery with an employer" },
  { name: "Leo M.", role: "Student", crew: "Pixelforge", zone: "gallery", style: 6, mic: false, cam: true, work: "Hanging his level blockout in the Gallery" },
  { name: "Nia B.", role: "Student", crew: "Wholly", zone: "studioA", style: 7, mic: true, cam: true, work: "Pairing with Jazmyn on the prototype" },
];
const you = { name: "You", role: "Student", zone: "commons", style: 0, mic: false, cam: false, work: "Exploring the campus" };

/* ---------- Space engine ---------- */
const space = $("space2d");
const zoneEls = {};
ZONES.forEach((z) => {
  const d = document.createElement("div");
  d.className = "zone"; d.dataset.zone = z.id;
  d.style.left = z.x + "%"; d.style.top = z.y + "%"; d.style.width = z.w + "%"; d.style.height = z.h + "%";
  d.innerHTML = `<span class="zone-label">${z.name}</span>`;
  d.addEventListener("click", () => selectRoom(z.id));
  space.appendChild(d); zoneEls[z.id] = d;
});

/* ---------- Room furniture (the campus, furnished) ---------- */
const deskSVG = `<svg width="72" height="40" viewBox="0 0 72 40"><rect x="2" y="20" width="68" height="7" rx="2" fill="#8a6844"/><rect x="14" y="4" width="19" height="14" rx="2" fill="#33475c"/><rect x="16.5" y="6.5" width="14" height="9" fill="#9fd3e8"/><rect x="40" y="4" width="19" height="14" rx="2" fill="#33475c"/><rect x="42.5" y="6.5" width="14" height="9" fill="#ffd9a8"/><rect x="6" y="27" width="5" height="11" fill="#6d5133"/><rect x="61" y="27" width="5" height="11" fill="#6d5133"/></svg>`;
const couchSVG = `<svg width="74" height="38" viewBox="0 0 74 38"><rect x="4" y="12" width="66" height="18" rx="7" fill="#1f8a8a"/><rect x="4" y="6" width="66" height="14" rx="7" fill="#26a3a3"/><rect x="0" y="16" width="10" height="14" rx="5" fill="#177373"/><rect x="64" y="16" width="10" height="14" rx="5" fill="#177373"/></svg>`;
const palmSVG = `<svg width="40" height="52" viewBox="0 0 40 52"><path d="M20 50 Q17 30 21 16" stroke="#7a5c2e" stroke-width="3.4" fill="none" stroke-linecap="round"/><g stroke="#3e7d3a" stroke-width="3" fill="none" stroke-linecap="round"><path d="M21 16 Q10 6 3 10"/><path d="M21 16 Q21 4 29 2"/><path d="M21 16 Q31 6 37 11"/><path d="M21 16 Q13 12 8 17"/></g><rect x="11" y="48" width="18" height="5" rx="2" fill="#b5651d"/></svg>`;
const cardsSVG = `<svg width="76" height="44" viewBox="0 0 76 44"><rect x="4" y="6" width="17" height="22" rx="2" fill="#fff" stroke="#d9b23a" stroke-width="1.6" transform="rotate(-4 12 17)"/><rect x="29" y="4" width="17" height="22" rx="2" fill="#fff" stroke="#F26522" stroke-width="1.6" transform="rotate(3 37 15)"/><rect x="54" y="7" width="17" height="22" rx="2" fill="#fff" stroke="#1f8a8a" stroke-width="1.6" transform="rotate(-2 62 18)"/><rect x="17" y="30" width="17" height="12" rx="2" fill="#fdf0e6" stroke="#c9cfd8"/><rect x="42" y="30" width="17" height="12" rx="2" fill="#eef6f6" stroke="#c9cfd8"/></svg>`;
const tableSVG = `<svg width="86" height="42" viewBox="0 0 86 42"><rect x="10" y="14" width="66" height="14" rx="4" fill="#0F2040"/><g fill="#5b7fb4"><rect x="14" y="2" width="12" height="9" rx="3"/><rect x="37" y="2" width="12" height="9" rx="3"/><rect x="60" y="2" width="12" height="9" rx="3"/><rect x="14" y="31" width="12" height="9" rx="3"/><rect x="37" y="31" width="12" height="9" rx="3"/><rect x="60" y="31" width="12" height="9" rx="3"/></g></svg>`;
const shelfSVG = `<svg width="70" height="44" viewBox="0 0 70 44"><rect x="3" y="3" width="64" height="38" rx="2" fill="#8a6844"/><g><rect x="8" y="8" width="5" height="12" fill="#c2432e"/><rect x="14" y="8" width="5" height="12" fill="#e3a008"/><rect x="20" y="8" width="5" height="12" fill="#1f8a8a"/><rect x="28" y="8" width="5" height="12" fill="#5b7fb4"/><rect x="36" y="8" width="5" height="12" fill="#F26522"/><rect x="44" y="8" width="5" height="12" fill="#7a4fa3"/><rect x="52" y="8" width="5" height="12" fill="#1d9e62"/><rect x="8" y="25" width="5" height="12" fill="#5b7fb4"/><rect x="16" y="25" width="5" height="12" fill="#c2432e"/><rect x="24" y="25" width="5" height="12" fill="#1f8a8a"/><rect x="34" y="25" width="5" height="12" fill="#e3a008"/><rect x="44" y="25" width="5" height="12" fill="#F26522"/><rect x="52" y="25" width="5" height="12" fill="#33475c"/></g></svg>`;
const framesSVG = `<svg width="78" height="42" viewBox="0 0 78 42"><rect x="3" y="5" width="24" height="30" fill="#fff" stroke="#e3a008" stroke-width="2.4"/><rect x="8" y="10" width="14" height="12" fill="#9fd3e8"/><rect x="30" y="9" width="19" height="24" fill="#fff" stroke="#0F2040" stroke-width="2.4"/><rect x="34" y="13" width="11" height="10" fill="#ffd9a8"/><rect x="53" y="5" width="22" height="30" fill="#fff" stroke="#c2432e" stroke-width="2.4"/><rect x="57" y="10" width="14" height="12" fill="#bfe3cf"/></svg>`;
const consoleSVG = `<svg width="76" height="40" viewBox="0 0 76 40"><rect x="3" y="12" width="70" height="22" rx="4" fill="#33475c"/><g fill="#9fd3e8"><circle cx="14" cy="23" r="3.4"/><circle cx="27" cy="23" r="3.4" fill="#ffd9a8"/><circle cx="40" cy="23" r="3.4" fill="#F26522"/><circle cx="53" cy="23" r="3.4" fill="#1d9e62"/><circle cx="66" cy="23" r="3.4"/></g><rect x="10" y="4" width="24" height="7" rx="2" fill="#0F2040"/><rect x="42" y="4" width="24" height="7" rx="2" fill="#0F2040"/></svg>`;
const FURN = {
  studioA: [[deskSVG, 6, 56], [deskSVG, 58, 62], [palmSVG, 84, 8]],
  studioB: [[deskSVG, 10, 58], [consoleSVG, 56, 14], [palmSVG, 86, 60]],
  simlab: [[consoleSVG, 12, 40], [consoleSVG, 58, 40]],
  commons: [[couchSVG, 8, 60], [couchSVG, 62, 62], [palmSVG, 44, 6]],
  critique: [[cardsSVG, 10, 16], [cardsSVG, 56, 60], [palmSVG, 86, 10]],
  defense: [[tableSVG, 16, 36], [palmSVG, 88, 8]],
  library: [[shelfSVG, 8, 34], [shelfSVG, 54, 34]],
  gallery: [[framesSVG, 10, 30], [framesSVG, 52, 56]],
};
ZONES.forEach((z) => {
  (FURN[z.id] || []).forEach(([svg, fx, fy]) => {
    const f = document.createElement("div");
    f.className = "furn"; f.style.left = fx + "%"; f.style.top = fy + "%";
    f.innerHTML = svg; zoneEls[z.id].appendChild(f);
  });
});

function zoneOf(x, y) {
  for (const z of ZONES) if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z.id;
  return "commons";
}
function makePersonEl(p, isYou) {
  const el = document.createElement("div");
  el.className = "person" + (p.role === "Faculty" ? " faculty" : "") + (isYou ? " you" : "");
  el.innerHTML = `
    <div class="badges">
      <span class="badge mic">${micSVG(p.mic)}</span>
      <span class="badge cam">${camSVG(p.cam)}</span>
    </div>
    <span class="pname">${p.name}</span>
    ${p.role === "Faculty" ? '<span class="prole">Faculty</span>' : ""}
    <div class="avatar-body">${avatarSVG(AVATAR_STYLES[p.style])}</div>`;
  el.addEventListener("click", (e) => { e.stopPropagation(); selectPerson(p, isYou); });
  space.appendChild(el);
  const z = ZONES.find((zz) => zz.id === p.zone);
  p.x = z.x + z.w * (0.25 + Math.random() * 0.5);
  p.y = z.y + z.h * (0.3 + Math.random() * 0.45);
  p.tx = p.x; p.ty = p.y; p.el = el; p.wait = Math.random() * 3000;
  return el;
}
PEOPLE.forEach((p) => makePersonEl(p, false));
makePersonEl(you, true);

function refreshBadges(p) {
  const badges = p.el.querySelectorAll(".badge");
  badges[0].innerHTML = micSVG(p.mic);
  badges[0].classList.toggle("on", p.mic);
  badges[1].innerHTML = camSVG(p.cam);
  badges[1].classList.toggle("on", p.cam);
}
PEOPLE.concat([you]).forEach(refreshBadges);

let last = performance.now();
function tick(now) {
  const dt = Math.min(64, now - last); last = now;
  PEOPLE.concat([you]).forEach((p) => {
    const dx = p.tx - p.x, dy = p.ty - p.y, dist = Math.hypot(dx, dy);
    if (dist < 0.4) {
      p.wait -= dt;
      if (p.wait <= 0) {
        if (Math.random() < 0.12) p.zone = ZONES[Math.floor(Math.random() * ZONES.length)].id;
        const z = ZONES.find((zz) => zz.id === p.zone);
        p.tx = z.x + 3 + Math.random() * (z.w - 6);
        p.ty = z.y + z.h * 0.3 + Math.random() * (z.h * 0.55);
        p.wait = 1500 + Math.random() * 4500;
      }
    } else {
      const sp = (p === you ? 0.006 : 0.009) * dt;
      p.x += (dx / dist) * Math.min(sp, dist);
      p.y += (dy / dist) * Math.min(sp, dist);
    }
    p.el.style.left = p.x + "%"; p.el.style.top = p.y + "%";
    p.el.classList.toggle("walking", dist >= 0.4);
    if (p.mic && Math.random() < 0.02) p.el.querySelector(".mic").classList.toggle("speaking");
  });
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

/* ---------- Detail panel ---------- */
const detail = $("roomDetail");
function selectRoom(id) {
  document.querySelectorAll(".zone").forEach((z) => z.classList.toggle("selected", z.dataset.zone === id));
  document.querySelectorAll(".person").forEach((el) => el.classList.remove("selected"));
  const r = ROOMS[id];
  const inside = PEOPLE.concat([you]).filter((p) => zoneOf(p.x, p.y) === id);
  detail.innerHTML = `<div class="rd-sub">${r.sub}</div><h3>${ZONES.find((z) => z.id === id).name}</h3>
    <p>${r.body}</p>
    <div class="rd-label">Pinned here</div><ul>${r.pinned.map((x) => `<li>${x}</li>`).join("")}</ul>
    <div class="rd-label">Next live moment</div><p>${r.next}</p>
    <div class="rd-label">Agent on duty</div><p>${r.agent}</p>
    <div class="rd-label">In this room now</div><p>${inside.length ? inside.map((p) => p.name).join(", ") : "Nobody at this second. The room stays open."}</p>`;
}
function selectPerson(p, isYou) {
  document.querySelectorAll(".zone").forEach((z) => z.classList.remove("selected"));
  document.querySelectorAll(".person").forEach((el) => el.classList.remove("selected"));
  p.el.classList.add("selected");
  detail.innerHTML = `<div class="rd-sub">${p.role}${isYou ? " (that's you)" : ""}</div><h3>${p.name}</h3>
    <p>${p.work}.</p>
    <div class="rd-label">Crew</div><p>${p.crew}</p>
    <div class="rd-label">Right now</div><p>In ${ZONES.find((z) => z.id === zoneOf(p.x, p.y)).name}. Mic ${p.mic ? "on" : "off"}, camera ${p.cam ? "on" : "off"}: the icons above every avatar are live state, so presence is honest, never faked.</p>
    ${p.role === "Faculty" ? '<div class="rd-label">Faculty note</div><p>Faculty are instructors of record. Their gavels, gates, and defenses happen in person, in the room, never by agent.</p>' : ""}`;
}
selectRoom("commons");

/* ---------- Your avatar + mic/camera ---------- */
const picker = $("avatarPicker");
AVATAR_STYLES.forEach((s, i) => {
  const b = document.createElement("button");
  b.className = "avatar-choice" + (i === you.style ? " selected" : "");
  b.setAttribute("role", "radio"); b.setAttribute("aria-checked", i === you.style ? "true" : "false");
  b.innerHTML = avatarSVG(s);
  b.addEventListener("click", () => {
    you.style = i;
    you.el.querySelector(".avatar-body").innerHTML = avatarSVG(AVATAR_STYLES[i]);
    picker.querySelectorAll(".avatar-choice").forEach((c, j) => {
      c.classList.toggle("selected", j === i); c.setAttribute("aria-checked", j === i ? "true" : "false");
    });
    logEvent("You", "changed avatars in the Commons");
  });
  picker.appendChild(b);
});
let camStream = null;
$("micBtn").addEventListener("click", () => {
  you.mic = !you.mic;
  $("micBtn").textContent = "Mic: " + (you.mic ? "On" : "Off");
  $("micBtn").classList.toggle("on", you.mic);
  $("micBtn").setAttribute("aria-pressed", String(you.mic));
  refreshBadges(you);
  logEvent("You", you.mic ? "turned your mic on" : "muted your mic");
});
$("camBtn").addEventListener("click", async () => {
  const btn = $("camBtn");
  const setBtn = (on) => { btn.textContent = "Camera: " + (on ? "On" : "Off"); btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on)); };
  if (camStream) {
    camStream.getTracks().forEach((t) => t.stop()); camStream = null;
    const old = you.el.querySelector(".video-bubble"); if (old) old.remove();
    you.cam = false; setBtn(false); refreshBadges(you);
    $("controlNote").textContent = "Camera off. Your mic and camera state show above your avatar, like everyone else's.";
    logEvent("You", "turned your camera off");
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    $("controlNote").textContent = "This browser window cannot share a camera (in-app browsers often block it). Open this site in Safari or Chrome on your device, sign in, and tap Camera again.";
    showToast("Camera is blocked in this browser window. Open the site in Safari or Chrome to use it.");
    return;
  }
  btn.textContent = "Camera: starting"; btn.disabled = true;
  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
    const old = you.el.querySelector(".video-bubble"); if (old) old.remove();
    const bubble = document.createElement("div"); bubble.className = "video-bubble";
    const v = document.createElement("video");
    v.autoplay = true; v.muted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.srcObject = camStream;
    bubble.appendChild(v); you.el.appendChild(bubble);
    try { await v.play(); } catch (e) {}
    you.cam = true; setBtn(true); refreshBadges(you);
    $("controlNote").textContent = "That is your live camera above your avatar, mirrored the way you are used to seeing yourself. Classmates see your camera-on badge now; shared video feeds arrive with the streaming layer.";
    logEvent("You", "turned your camera on");
    award("camera", 5, 1);
    showToast("Camera on. Your face is above your avatar.");
  } catch (e) {
    if (camStream) { camStream.getTracks().forEach((t) => t.stop()); camStream = null; }
    you.cam = false; setBtn(false); refreshBadges(you);
    const denied = e && (e.name === "NotAllowedError" || e.name === "SecurityError");
    $("controlNote").textContent = denied ? "Camera permission was denied. Allow camera access for this site in your browser settings, then tap Camera again." : "The camera could not start in this window. Try Safari or Chrome on your device, and make sure no other app is using the camera.";
    showToast(denied ? "Camera permission was denied. Allow it in your browser settings, then tap Camera again." : "The camera could not start here. Try Safari or Chrome on your device.");
  }
  btn.disabled = false;
});

/* ---------- Activity feed + presence ---------- */
const feed = $("activityFeed");
const EVENTS = [
  ["Maya R.", "moved a build to In Critique on the Studio Board"],
  ["Prof. Lucas", "opened board reviews in Studio A"],
  ["Priya S.", "pinned a build to the Critique Wall"],
  ["Chad Y.", "started a playtest in Studio B"],
  ["Gallery Guide", "routed an employer to the Pixelforge crew"],
  ["Elena V.", "began journeyman office hours at the Critique Wall"],
  ["Sam K.", "entered round 3 of the negotiation simulation"],
  ["Defense Clerk", "sealed a defense record to the Proof Ledger"],
  ["Commons Host", "introduced two crews who should meet"],
  ["Nia B.", "joined Jazmyn at the Wholly prototype"],
];
let evIdx = 0;
function logEvent(who, what) {
  const li = document.createElement("li");
  const t = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  li.innerHTML = `<span class="t">${t}</span><b>${who}</b> ${what}`;
  feed.prepend(li);
  while (feed.children.length > 6) feed.lastChild.remove();
}
for (let i = 0; i < 4; i++) { const e = EVENTS[evIdx++ % EVENTS.length]; logEvent(e[0], e[1]); }
setInterval(() => { const e = EVENTS[evIdx++ % EVENTS.length]; logEvent(e[0], e[1]); }, 4200);
let presence = 47;
setInterval(() => {
  presence = Math.max(41, Math.min(56, presence + (Math.random() < 0.5 ? -1 : 1) * Math.ceil(Math.random() * 2)));
  $("presenceCount").textContent = presence;
}, 5000);

/* ---------- Crews + Studio Board ---------- */
const CREWS = [
  { name: "Crew Atlas", guild: "Journeymen present", meta: "Venture studio crew, ENT 595", roles: [["Maya R.", "Builder"], ["Priya S.", "Critic"], ["Ana G.", "Presenter"], ["Tom W.", "Closer"]] },
  { name: "Wholly", guild: "Apprentices", meta: "Supplement safety venture", roles: [["Jazmyn L.", "Builder"], ["Nia B.", "Critic"]] },
  { name: "Pixelforge", guild: "Apprentices", meta: "Game design crew", roles: [["Leo M.", "Builder"], ["Chad Y.", "Playtest lead"]] },
];
$("crewAtlas").innerHTML = CREWS.map((c) => `<div class="crew"><span class="guild-tag">${c.guild}</span><h3>${c.name}</h3><div class="crew-meta">${c.meta}. Roles rotate weekly.</div>${c.roles.map((r) => `<div class="role-line"><b>${r[1]}:</b> ${r[0]}</div>`).join("")}</div>`).join("");
const COLS = ["Building", "In Critique", "Ready to Defend"];
let board = [
  { title: "Wholly Safety Check prototype", meta: "Wholly crew, Week 4 build", col: 0 },
  { title: "LockerBite pilot board", meta: "Studio A sample venture", col: 1 },
  { title: "CTY recompiler landing page", meta: "CTY Technologies, live link shipped", col: 1 },
  { title: "Pixelforge level blockout", meta: "Playable in browser", col: 2 },
  { title: "Northwind demo track v3", meta: "Audio crew mix", col: 0 },
];
function renderBoard() {
  $("studioBoard").innerHTML = COLS.map((c, ci) => `<div class="board-col"><h4>${c}</h4>${board.filter((w) => w.col === ci).map((w) => {
    const gi = board.indexOf(w);
    return `<div class="work-card"><div class="wc-title">${w.title}</div><div class="wc-meta">${w.meta}</div><div class="wc-actions">${ci > 0 ? `<button class="mini-btn" data-move="${gi}|-1">Back</button>` : ""}${ci < 2 ? `<button class="mini-btn" data-move="${gi}|1">Advance</button>` : ""}</div></div>`;
  }).join("") || '<div class="wc-meta">Nothing here yet.</div>'}</div>`).join("");
  $("studioBoard").querySelectorAll("[data-move]").forEach((b) => b.addEventListener("click", () => {
    const [gi, d] = b.dataset.move.split("|").map(Number);
    board[gi].col += d; renderBoard();
    logEvent("Studio Board", `"${board[gi].title}" moved to ${COLS[board[gi].col]}`);
  }));
}
renderBoard();

/* ---------- Heartbeat ---------- */
const BEATS = [
  { time: "Daily, 9:00 AM PT", name: "Founder Standup", body: "Crews report one win, one blocker, one ask. Fifteen minutes, standing, in the Commons.", count: 38 },
  { time: "Today, 12:00 PM PT", name: "Critique Hour", body: "Pinned builds get structured critique at the wall: claim, evidence, next step.", count: 24 },
  { time: "Tonight, 6:30 PM PT", name: "Build Night", body: "Studios open late with faculty and journeymen on the floor. Ship something before you leave.", count: 51 },
  { time: "Friday, 3:00 PM PT", name: "Public Defense", body: "One crew defends in front of a practitioner jury. The Gallery watches. The record is sealed.", count: 67 },
];
$("heartbeat").innerHTML = BEATS.map((b, i) => `<div class="beat"><div class="beat-time">${b.time}</div><h3>${b.name}</h3><p>${b.body}</p><button class="btn toggle" data-beat="${i}">Join</button><span class="beat-count" id="beatCount${i}">${b.count} in</span></div>`).join("");
$("heartbeat").querySelectorAll("[data-beat]").forEach((btn) => btn.addEventListener("click", () => {
  const i = Number(btn.dataset.beat), joined = btn.classList.toggle("on");
  btn.textContent = joined ? "Joined" : "Join";
  BEATS[i].count += joined ? 1 : -1;
  $("beatCount" + i).textContent = BEATS[i].count + " in";
  if (joined) logEvent("You", `joined ${BEATS[i].name}`);
}));

/* ---------- Personas ---------- */
const PERSONAS = [
  { name: "Maya, first-generation, working days", sub: "Retail shift worker. Studies in the seams of the day. Her crew is her campus.", rows: [["6:40 AM", "<b>Commons, phone.</b> Checks the crew board over coffee; her tutor queued two retrieval questions from yesterday's build."], ["1:15 PM", "<b>Studio A, lunch break.</b> Twenty focused minutes: advances the prototype card, leaves a voice note for her crew."], ["7:30 PM", "<b>Critique Hour replay, then live Build Night.</b> Her build gets critiqued in the room; she defends the pricing call herself."], ["Sunday", "<b>City chapter meetup.</b> Her online crew meets in person at the San Jose chapter. The place has a local address."]] },
  { name: "Tom, veteran, nights", sub: "Works nights, sleeps days. First contact at USV was a human, by rule, and it stayed that way.", rows: [["3:00 PM", "<b>Wakes to a campus that never closed.</b> Overnight, his crew advanced two cards and an agent summarized the standup he slept through."], ["4:30 PM", "<b>Simulation Lab.</b> Negotiation reps against the AI board before his shift; failure is cheap at 4 PM."], ["11:45 PM", "<b>Break at work.</b> Journeyman office hours run a second shift for night students; he gets critique live, not next-day."], ["Weekly", "<b>Defense Room.</b> His gate defense is chaired by faculty on a schedule built for people who work."]] },
  { name: "Ana, parent, early mornings", sub: "Two kids, one degree. Her campus hours are 5 AM and nap time, and the design respects both.", rows: [["5:05 AM", "<b>Library, quiet shelf.</b> Her tutor staged the day's reading in twelve-minute pieces that fit before the house wakes."], ["12:30 PM", "<b>Nap-time sprint.</b> She closes the crew's evidence card while her critic reviews it live from another time zone."], ["8:45 PM", "<b>Gallery walk with her partner.</b> Her work is public and she is proud of it; the audience includes her family."], ["Termly", "<b>Intensive weekend.</b> Her crew meets in person. Childcare is a line item, not an afterthought."]] },
];
function renderPersona(i) {
  $("personaTabs").innerHTML = PERSONAS.map((p, j) => `<button class="persona-tab${j === i ? " selected" : ""}" data-p="${j}">${p.name.split(",")[0]}: ${p.name.split(",")[1].trim()}</button>`).join("");
  $("personaTabs").querySelectorAll("[data-p]").forEach((b) => b.addEventListener("click", () => renderPersona(Number(b.dataset.p))));
  const p = PERSONAS[i];
  $("personaDay").innerHTML = `<h3>${p.name}</h3><div class="pd-sub">${p.sub}</div><div class="timeline">${p.rows.map((r) => `<div class="tl-row"><span class="tl-time">${r[0]}</span><span class="tl-text">${r[1]}</span></div>`).join("")}</div>`;
}
renderPersona(0);

/* ---------- Gallery ---------- */
const WORKS = [
  { title: "Wholly Safety Check", meta: "Wholly crew, Business", cat: "Business", color: "#1f8a8a", jury: "<b>Jury:</b> Shipped, honest about its limits, and the reference-value verification plan is exactly right. This is what proof looks like." },
  { title: "Recompiler, Coming Soon", meta: "CTY Technologies, Games", cat: "Games", color: "#0F2040", jury: "<b>Jury:</b> A landing page at this stage is a real ship. 41 hand-raises in week one says the audience is real too." },
  { title: "Level Blockout: Tasman Run", meta: "Pixelforge, Games", cat: "Games", color: "#5b7fb4", jury: "<b>Jury:</b> Playable in the browser, critiqued twice at the wall, visibly better for it." },
  { title: "Demo Track v3", meta: "Northwind Audio, Audio", cat: "Audio", color: "#7a4fa3", jury: "<b>Jury:</b> Mixed in the open, with the crew's critique thread attached. Process is part of the exhibit." },
  { title: "LockerBite Pilot Board", meta: "Studio A sample, Business", cat: "Business", color: "#F26522", jury: "<b>Jury:</b> The sample every new crew studies: claims labeled, evidence attached, decision stated plainly." },
  { title: "Tasman Brand System", meta: "Design crew, Design", cat: "Design", color: "#c2432e", jury: "<b>Jury:</b> A full identity built in public over five weeks. The Gallery watched it get good." },
];
const CATS = ["All", "Games", "Business", "Audio", "Design"];
function renderGallery(cat) {
  $("galleryFilters").innerHTML = CATS.map((c) => `<button class="persona-tab${c === cat ? " selected" : ""}" data-cat="${c}">${c}</button>`).join("");
  $("galleryFilters").querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => renderGallery(b.dataset.cat)));
  $("gallery").innerHTML = WORKS.filter((w) => cat === "All" || w.cat === cat).map((w) => `<div class="g-card"><div class="g-art" style="background:${w.color}">${w.title}</div><div class="g-body"><h3>${w.title}</h3><div class="g-meta">${w.meta}</div><div class="jury">${w.jury}</div></div></div>`).join("");
}
renderGallery("All");

/* ---------- Agents / humans / principles ---------- */
$("agentList").innerHTML = [
  "<b>Tutors</b> that stage, quiz, and pace, and never do the student's thinking",
  "<b>Studio Stewards</b> that keep boards, files, ledgers, and deadlines in order",
  "<b>Simulation Directors</b> that run practice worlds and keep score honestly",
  "<b>Wall Keepers and Clerks</b> that schedule critique and defenses and seal records",
  "<b>Hosts and Guides</b> that make introductions and route the audience to the work",
].map((x) => `<li>${x}</li>`).join("");
$("humanList").innerHTML = [
  "<b>Faculty</b> chair the gates and defenses and sign every mastery decision",
  "<b>Juries</b> of practitioners judge the work in public",
  "<b>Journeymen</b> mentor the crews below them; teaching is the advanced curriculum",
  "<b>Advisors</b> take the call when a student wavers. Agents never argue a student out of leaving (the Maya Rule)",
  "<b>The Registrar</b> seals the credential, personally",
].map((x) => `<li>${x}</li>`).join("");
$("principles").innerHTML = [
  ["01", "Place", "A persistent campus you inhabit, not a platform you log into. Presence is ambient and honest."],
  ["02", "Crews", "Persistent teams with names, roles, and co-owned artifacts. Group work is the operating system."],
  ["03", "Heartbeat", "An asynchronous river with a synchronous pulse: standups, build nights, critique hours, defenses."],
  ["04", "Audience", "Work lives in public galleries. Employers and alumni walk the floor. Witness creates quality."],
  ["05", "Practice", "Simulations and rehearsal worlds where failure is cheap, vivid, and remembered by the system."],
  ["06", "City", "Online students get local chapters, meetups, and intensives. Belonging has a street address."],
  ["07", "Environment", "The place itself teaches: retrieval, spacing, and exemplars built into the furniture."],
].map((p) => `<div class="principle"><div class="p-num">Principle ${p[0]}</div><h3>${p[1]}</h3><p>${p[2]}</p></div>`).join("");

/* ---------- Human modal ---------- */
$("humanBtn").addEventListener("click", () => { $("humanModal").hidden = false; });
$("humanClose").addEventListener("click", () => { $("humanModal").hidden = true; });
$("humanModal").addEventListener("click", (e) => { if (e.target === $("humanModal")) $("humanModal").hidden = true; });

/* ---------- Dragons + light cycle (design level-up) ---------- */
const crestSVG = (w) => `<svg width="${w}" viewBox="0 0 96 104"><path d="M48 4 L88 16 V52 C88 78 70 94 48 100 C26 94 8 78 8 52 V16 Z" fill="#0F2040" stroke="#F26522" stroke-width="3"/><path d="M30 68 Q25 45 43 34 L39 23 L52 30 Q67 25 71 38 L62 40 Q71 52 60 63 Q47 75 34 71 Z" fill="#F26522"/><circle cx="57" cy="38" r="2.4" fill="#fff"/><path d="M63 57 q9 6 3 15 q-9 -2 -9 -11 Z" fill="#ffb347"/><text x="48" y="90" text-anchor="middle" font-family="Avenir Next, Segoe UI, sans-serif" font-size="11" font-weight="800" letter-spacing="2" fill="#ffffff">USV</text></svg>`;
const pennantSVG = `<svg width="128" height="26" viewBox="0 0 128 26"><path d="M2 3 Q64 13 126 3" stroke="#0F2040" stroke-width="1.8" fill="none"/><path d="M10 5 L28 8 L19 23 Z" fill="#F26522"/><path d="M36 8 L54 10 L45 24 Z" fill="#0F2040"/><path d="M62 10 L80 10 L71 24 Z" fill="#e3a008"/><path d="M88 9 L106 7 L97 22 Z" fill="#1f8a8a"/><path d="M112 6 L124 4 L118 17 Z" fill="#F26522"/></svg>`;
const EXTRA_FURN = {
  commons: [[crestSVG(150), 34, 30, "medallion"], [pennantSVG, 30, 1, ""]],
  gallery: [[crestSVG(52), 76, 5, "plaque"]],
  studioA: [[pennantSVG, 30, 1, ""]],
  studioB: [[pennantSVG, 30, 1, ""]],
};
Object.entries(EXTRA_FURN).forEach(([zid, items]) => {
  items.forEach(([svg, fx, fy, cls]) => {
    const f = document.createElement("div");
    f.className = "furn " + cls; f.style.left = fx + "%"; f.style.top = fy + "%";
    f.innerHTML = svg; zoneEls[zid].appendChild(f);
  });
});
const PHASES = ["morning", "midday", "golden", "evening"];
const PHASE_LABEL = { morning: "Morning", midday: "Midday", golden: "Golden Hour", evening: "Evening" };
let lightMode = "auto", lightIdx = 1;
function applyLight(p) {
  $("campusPanel").dataset.light = p;
  document.querySelectorAll("#lightControls button").forEach((b) => {
    b.classList.toggle("on", b.dataset.phase === p || (lightMode === "auto" && b.dataset.phase === "auto"));
  });
}
document.querySelectorAll("#lightControls button").forEach((b) => b.addEventListener("click", () => {
  if (b.dataset.phase === "auto") {
    lightMode = "auto"; applyLight(PHASES[lightIdx]);
    $("lightNote").textContent = "Auto runs a full California day on a demo cycle. The campus works at every hour, so the light does too.";
  } else {
    lightMode = "manual"; applyLight(b.dataset.phase);
    $("lightNote").textContent = "Holding on " + PHASE_LABEL[b.dataset.phase] + ". Tap Auto to let the day run again.";
  }
}));
applyLight("midday");
setInterval(() => { if (lightMode === "auto") { lightIdx = (lightIdx + 1) % PHASES.length; applyLight(PHASES[lightIdx]); } }, 45000);

/* ---------- Accounts (Supabase Auth) ---------- */
const SUPABASE_URL = "https://ftlcfpxdfiiiivmhbdth.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ0bGNmcHhkZmlpaWl2bWhiZHRoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4ODU5MjUsImV4cCI6MjExMTQ2MTkyNX0.E9CCI296OZdFc3Xld8QhCOoUS4prTrQYKSx5OjgOsv8";
let sb = null;
try { if (window.supabase && SUPABASE_URL.indexOf("__") !== 0) sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY); } catch (e) { sb = null; }
const gate = $("authGate");
let authMode = "register";
function setAuthMode(m) {
  authMode = m;
  $("tabRegister").classList.toggle("selected", m === "register");
  $("tabLogin").classList.toggle("selected", m === "login");
  $("nameField").style.display = m === "register" ? "block" : "none";
  $("roleField").style.display = m === "register" ? "block" : "none";
  $("authSubmit").textContent = m === "register" ? "Create my account" : "Log in and walk in";
  $("authError").textContent = "";
  $("authPassword").setAttribute("autocomplete", m === "register" ? "new-password" : "current-password");
}
$("tabRegister").addEventListener("click", () => setAuthMode("register"));
$("tabLogin").addEventListener("click", () => setAuthMode("login"));
function applySession(session) {
  if (!session) { gate.hidden = false; $("sessionBox").hidden = true; return; }
  const u = session.user;
  const name = (u.user_metadata && u.user_metadata.display_name) || (u.email || "Student").split("@")[0];
  const role = (u.user_metadata && u.user_metadata.role) || "Student";
  you.name = name;
  if (role === "Faculty" && !you.isFaculty) {
    you.isFaculty = true; you.role = "Faculty";
    you.el.classList.add("faculty");
    if (!you.el.querySelector(".prole")) {
      const tag = document.createElement("span"); tag.className = "prole"; tag.textContent = "Faculty";
      you.el.querySelector(".avatar-body").before(tag);
    }
    refreshBadges(you);
    addMyOffice(name);
  }
  you.el.querySelector(".pname").textContent = name;
  $("sessionName").textContent = name;
  $("sessionBox").hidden = false;
  gate.hidden = true;
  logEvent(name, "walked into the campus");
}
if (sb) {
  sb.auth.getSession().then(({ data }) => applySession(data.session));
  sb.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") {
      gate.hidden = false; $("authForm").style.display = "none"; $("recoveryForm").style.display = "block";
    } else applySession(session);
  });
} else {
  $("authError").textContent = "Accounts are being set up right now. Please check back in a few minutes.";
}
$("authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!sb) return;
  const email = $("authEmail").value.trim(), password = $("authPassword").value;
  $("authError").textContent = "";
  $("authSubmit").disabled = true;
  try {
    if (authMode === "register") {
      const name = $("authName").value.trim();
      if (!name) throw new Error("Add your name so classmates can see who you are.");
      const role = $("authRole").value;
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { display_name: name, role: role } } });
      if (error) throw error;
      if (!data.session) { $("authError").textContent = "Account created. Check your email to confirm it, then log in."; setAuthMode("login"); }
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
    }
  } catch (err) { $("authError").textContent = err.message || "Something went wrong. Try again."; }
  $("authSubmit").disabled = false;
});
$("forgotBtn").addEventListener("click", async () => {
  if (!sb) return;
  const email = $("authEmail").value.trim();
  if (!email) { $("authError").textContent = "Type your email above first, then tap Forgot password."; return; }
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + window.location.pathname });
  $("authError").textContent = error ? error.message : "Password reset email sent. Follow its link to set a new password.";
});
$("recoveryForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const { error } = await sb.auth.updateUser({ password: $("newPassword").value });
  if (error) { $("authError").textContent = error.message; return; }
  $("recoveryForm").style.display = "none"; $("authForm").style.display = "block";
  const { data } = await sb.auth.getSession(); applySession(data.session);
});
$("signOutBtn").addEventListener("click", async () => { if (sb) await sb.auth.signOut(); applySession(null); });

/* ---------- Faculty Row: offices down the hallway ---------- */
const OFFICES = [
  { name: "Prof. Greg Lucas", title: "Faculty, Entrepreneurship", course: "ENT 595: The Founder Residency", hours: "Mondays and Fridays, 11:00 AM to 12:00 PM Pacific", open: true, demo: true,
    pinned: ["Week 4 Operating Report rubric, on the desk", "Demo Day jury invitations, going out this week", "Office door rule: if it is open, walk in"],
    blurb: "The founding faculty office on the row, shown as a sample. Board reviews, venture questions, and the occasional hard truth about your evidence, delivered kindly." },
  { name: "Dean P.", title: "Faculty, Juries and Defenses", course: "Founder Defense panels", hours: "By appointment, booked through the Defense Clerk", open: false, demo: true,
    pinned: ["Friday defense roster", "Jury scoring sheets, sealed until the defense"],
    blurb: "The defense office. Knock and leave a note; jury business runs on a schedule, not on drop-ins." },
  { name: "Ruth D.", title: "Faculty, Academics", course: "Curriculum and the studio catalog", hours: "Tuesdays and Thursdays, 2:00 to 3:30 PM Pacific", open: true, demo: true,
    pinned: ["Studio catalog, next term draft", "Faculty twin charter template"],
    blurb: "Where courses get designed. Faculty and students both welcome when the door is open." },
];
let myOffice = null, visitingOffice = null;
function officeEl(o, idx) {
  const b = document.createElement("button");
  b.className = "office" + (o.open ? " open" : "") + (o.mine ? " mine" : "");
  b.innerHTML = `<div class="door-frame"><div class="door"></div></div>
    <div class="nameplate">${o.name}</div>
    <div class="door-state">${o.open ? "Door open" : "Away"}</div>
    <div class="visitors" data-visitors></div>`;
  b.addEventListener("click", () => renderOffice(o, b));
  return b;
}
function renderHallway() {
  const hw = $("hallway"); hw.innerHTML = "";
  OFFICES.forEach((o, i) => hw.appendChild(officeEl(o, i)));
  if (myOffice) hw.appendChild(officeEl(myOffice, OFFICES.length));
  const v = document.createElement("div");
  v.className = "office vacant";
  v.innerHTML = `<div class="door-frame"><div class="door"></div></div><div class="nameplate">Reserved</div><div class="door-state">Next faculty office</div><div class="visitors"></div>`;
  hw.appendChild(v);
}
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
  "Dean P.": {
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
  if (/^(hi|hello|hey)\b/.test(ql)) return "Hello. Ask me about the course, the policies, or the work itself. Or say the word and I will point you to a meeting with the human.";
  return "That one sits past my charter, and a good twin says so instead of guessing. Two good moves: rephrase it as a course or policy question, or tap Request a meeting and put it to " + o.name + " directly. The human is the point of this office; I am the always-open door.";
}
function renderOffice(o, el) {
  document.querySelectorAll(".office").forEach((x) => x.classList.remove("selected"));
  if (el) el.classList.add("selected");
  const ex = OFFICE_EXTRAS[o.name] || DEFAULT_EXTRA(o);
  const shelf = shelfFor(o);
  const thread = twinThreads[o.name] || [{ from: "twin", text: "I am the digital twin of " + o.name + ", chartered on their expertise, their late policy, and their teaching style. Ask me anything about the course at any hour, or ask for the human and I will book you in." }];
  twinThreads[o.name] = thread;
  const sent = meetState[o.name];
  $("officeDetail").innerHTML = `<div class="od-sub">${o.title}${o.mine ? " · Your office" : ""}${o.demo ? " · Sample office" : ""}</div>
    <h3>${o.name}</h3>
    <p>${o.blurb}</p>
    <div class="rd-label">Course and work</div><p>${o.course}</p>
    <div class="rd-label">Office hours</div><p>${o.hours}</p>
    <div class="rd-label">Resource shelf</div>
    <div class="shelf">${shelf.length ? shelf.map((r, i) => `<button class="shelf-item" data-shelf="${i}"><div class="si-type">${r.type}</div><div class="si-title">${r.title}</div></button>`).join("") : `<p style="font-size:13.5px;color:var(--muted)">The shelf is empty for now. In production this is where the lecture notes, decks, and videos live, inside the office, not buried in a module list.</p>`}</div>
    <div class="shelf-view" id="shelfView"></div>
    ${o.mine ? `<div class="add-resource"><input id="resTitle" placeholder="Add a resource: title"><select id="resType"><option>Notes</option><option>Slides</option><option>Video</option><option>Reading</option><option>Link</option></select><button class="btn" id="resAdd">Put it on my shelf</button></div><p style="font-size:12px;color:var(--muted);margin-top:6px">Prototype note: your additions are stored on this device. In production they save to your office for every student who walks in.</p>` : ""}
    <div class="rd-label">The digital twin</div>
    <div class="twin-box">
      <div class="twin-head"><div class="twin-face">${o.name.replace("Prof. ", "").replace("Dr. ", "").split(" ").map((w) => w[0]).join("").slice(0, 2)}</div>
        <div><div class="twin-name">${o.name}'s twin</div><div class="twin-duty">${o.open ? "On duty, assisting. The human is also in." : "On duty. The human is away; the twin holds the office."}</div></div></div>
      <div class="chat-log" id="chatLog">${thread.map((m) => `<div class="bubble ${m.from}">${m.text}</div>`).join("")}</div>
      <form class="chat-form" id="chatForm"><input id="chatInput" placeholder="Ask the twin about the course, policies, the work..." autocomplete="off"><button class="btn" type="submit">Ask</button></form>
    </div>
    <div class="rd-label">The human</div>
    <p>${sent ? "Request sent. The office agent is holding a slot and " + o.name + " has your topic in advance." : "Questions are the twin's job. Judgment, exceptions, and encouragement are the human's. Request time and it happens here, in this room."}</p>
    <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
      ${o.open ? `<button class="btn ghost" id="enterBtn">${visitingOffice === o ? "Leave office" : "Step inside"}</button>` : ""}
      <button class="btn" id="meetBtn">${sent ? "Meeting requested" : "Request a meeting with the human"}</button>
    </div>
    <form class="meet-form" id="meetForm"><input id="meetTopic" placeholder="What do you want to talk about?"><select id="meetSlot"><option>First available office hour</option><option>${o.hours}</option><option>Request a different time</option></select><button class="btn" type="submit">Send request</button></form>
    <p id="officeMsg" style="margin-top:10px"></p>`;
  document.querySelectorAll("[data-shelf]").forEach((b) => b.addEventListener("click", () => {
    const r = shelf[+b.dataset.shelf];
    $("shelfView").textContent = r.type + ": " + r.title + ". " + r.note;
  }));
  const resAdd = $("resAdd");
  if (resAdd) resAdd.addEventListener("click", () => {
    const title = $("resTitle").value.trim(); if (!title) return;
    const item = { type: $("resType").value, title, note: "Added from your office. In production the file itself lives here for students to open." };
    try { const cur = JSON.parse(localStorage.getItem("sw-shelf") || "[]"); cur.push(item); localStorage.setItem("sw-shelf", JSON.stringify(cur)); } catch (e) {}
    renderOffice(o, el); logEvent("You", "put a resource on your office shelf");
  });
  $("chatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = $("chatInput").value.trim(); if (!q) return;
    thread.push({ from: "student", text: q });
    thread.push({ from: "twin", text: twinReply(o, q) });
    renderOffice(o, el);
    const log = $("chatLog"); if (log) log.scrollTop = log.scrollHeight;
  });
  const enterBtn = $("enterBtn");
  if (enterBtn) enterBtn.addEventListener("click", () => {
    visitingOffice = visitingOffice === o ? null : o;
    logEvent("You", visitingOffice ? "stepped into " + o.name + "'s office" : "left " + o.name + "'s office");
    renderOffice(o, el);
  });
  $("meetBtn").addEventListener("click", () => { $("meetForm").classList.toggle("open"); });
  $("meetForm").addEventListener("submit", (e) => {
    e.preventDefault();
    meetState[o.name] = $("meetTopic").value.trim() || "Office hours visit";
    logEvent("You", "requested a meeting with " + o.name);
    renderOffice(o, el);
  });
}
function addMyOffice(name) {
  if (myOffice) return;
  myOffice = { name: name, title: "Faculty, University of Silicon Valley", course: "Your courses and committee work live here", hours: "Set in your profile; students see them on your door", open: true, mine: true,
    pinned: ["Your nameplate, newly hung", "Office hours card, ready to fill in"],
    blurb: "This office appeared on Faculty Row the moment you registered as faculty. It is yours: your door, your hours, your room for the conversations that should never happen in a message thread." };
  renderHallway();
  logEvent(name, "got the keys to an office on Faculty Row");
}
renderHallway();
$("officeDetail").innerHTML = `<div class="od-sub">The hallway</div><h3>Walk the row</h3><p>Pick a door. Open doors mean the faculty member is in and receiving students; a closed door takes a knock and a note instead. When you register as faculty or staff, your own office is hung at the end of the row with your name on it.</p>`;

/* ---------- The Whole University: department spaces ---------- */
const DEPARTMENTS = [
  { name: "Admissions and Enrollment", audience: "Students welcome", lead: "Director of Admissions", purpose: "The front door. First click to enrolled, with a decision and an aid picture inside about a day.", agents: ["Admissions Scout", "Application Assembly", "Aid Explainer"], gavel: "A human signs every denial. Veteran first contact is a human, by rule, never a bot.", qa: [["How fast is a decision?", "The design target is a decision in about a day once documents are in, and documents assembled within 24 hours. A human reviews every file a machine prepares."], ["I am a veteran. Who do I talk to?", "A human VA specialist, first contact, by rule. Agents prepare your paperwork in the background; your first conversation is with a person."], ["What will it cost?", "Degrees carry one published total price, billed flat per term, and the price steps down on a published schedule as enrollment grows. Your aid picture comes with your decision, not weeks later."]] },
  { name: "Registrar", audience: "Students welcome", lead: "The Registrar (a human, always)", purpose: "The record of record: enrollment, transcripts, and the seal on every credential.", agents: ["Enrollment Verifier", "Transcript Processor", "Credit Evaluator (support)"], gavel: "The Registrar is a human sanctuary role. Agents process; the Registrar verifies and seals.", qa: [["Can I get credit for my experience?", "Yes, by petition: two or more years of relevant professional experience and a portfolio matched to course objectives, evaluated by qualified faculty. There is a petition fee and a per-credit portfolio fee, refunded if credit is not approved."], ["I need proof of enrollment.", "The Enrollment Verifier prepares it in minutes; the Registrar's seal makes it official."]] },
  { name: "Academics", audience: "Students welcome", lead: "Provost and Deans", purpose: "Programs, studios, and the curriculum itself, designed as places rather than playlists.", agents: ["Course Studio Assistant", "Schedule Builder", "Catalog Keeper"], gavel: "Faculty own the curriculum. Agents draft and assemble; instructors of record decide.", qa: [["Who teaches my course?", "A named faculty member of record, supported by agents and, where licensed, their digital twin. Agents never substitute for your instructor."], ["Can a course be redesigned?", "Every course here is a studio with a crew, a build, a gallery, and a defense. Redesign proposals go to the dean's office, with evidence."]] },
  { name: "Student Success", audience: "Students welcome", lead: "Director of Student Success", purpose: "A success agent for every student, and a human coach the moment things get hard.", agents: ["Per-student Success Agent", "Early Alert Watcher", "Momentum Nudge"], gavel: "Agents notice and nudge. Humans coach, intervene, and decide. If you want out, no agent will argue; a human owns that conversation.", qa: [["I am falling behind. What happens?", "Your success agent notices early and a human coach reaches out, with your full picture in hand. Asking for help here is a strength move, not a flag on your record."], ["Who is my advisor?", "A named human, backed by your success agent. Book them from this room or meet them in the Commons."]] },
  { name: "Career Success", audience: "Students welcome", lead: "Director of Career Success", purpose: "From first project to first job: portfolios, juries, employers in the room.", agents: ["Job Match Scout", "Portfolio Coach", "Employer Liaison"], gavel: "Humans run employer relationships and sit on juries. Agents match and prepare.", qa: [["What do I graduate with?", "A degree plus a public portfolio of real work, agents, and workflows built for your industry, defended in front of a jury. That portfolio is your entry-level experience, already done."], ["Can employers see my work?", "Yes, in the Gallery, with your permission, and at Demo Days where industry juries score the defenses."]] },
  { name: "Alumni Engagement", audience: "Students welcome", lead: "Director of Alumni Engagement", purpose: "Graduation is a change of room, not an exit. Alumni mentor crews and hire from the Gallery.", agents: ["Mentor Matcher", "Chapter Coordinator", "Story Collector"], gavel: "Humans host and mentor. Agents match, schedule, and remember.", qa: [["Can alumni mentor my crew?", "Yes. The Mentor Matcher pairs alumni with studios by industry, and alumni sit in critique as outside eyes."], ["Is there a chapter near me?", "Online students get a city, not just a login: chapters, co-working days, and intensives where the people are."]] },
  { name: "Finance and Financial Aid", audience: "Students welcome", lead: "Bursar and Director of Financial Aid", purpose: "Money, explained plainly: aid, billing, and the One Price ceiling on every degree.", agents: ["Aid Packager (support)", "Billing Explainer", "Document Chaser"], gavel: "A human signs every aid package and every denial. Agents assemble and explain.", qa: [["Does One Price change my FAFSA?", "No. Aid stays term-based against cost of attendance, exactly as federal rules expect. Finish in fewer terms and you borrow less; every term you shave is a loan you never take."], ["Why is my bill flat per term?", "Your degree has one published total price, billed evenly per term, and you keep the better of your locked price or any lower new price."]] },
  { name: "Events and Credit Accelerator", audience: "Students welcome", lead: "Events and Accelerator Lead", purpose: "Demo Days, intensives, guest sessions, and the credit sprint for experienced learners.", agents: ["Event Producer", "Credit Sprint Coordinator", "Guest Host"], gavel: "Faculty evaluate every credit petition. Agents run the calendar and the paperwork.", qa: [["What is the Credit Accelerator?", "A structured sprint that turns documented professional experience into a portfolio a faculty evaluator can judge quickly, so credit decisions take weeks, not terms."], ["When is Demo Day?", "Every term, in the Defense Room and streamed to the Gallery. Industry juries, public work, real stakes."]] },
  { name: "Library and Learning Resources", audience: "Students welcome", lead: "Head Librarian", purpose: "Research help, sources that hold up, and the quiet room of the campus.", agents: ["Research Assistant", "Source Checker", "Citation Coach"], gavel: "Librarians judge sources with you. Agents search and fetch.", qa: [["Can you help me research?", "Yes. The Research Assistant gathers, the Source Checker pressure-tests, and a librarian helps you decide what deserves to be cited."], ["Is tutoring available?", "AI tutors for pace and practice at any hour, human mentors for judgment and formation. Both live one floor up, in the studios."]] },
  { name: "Recruiting and Public Relations", audience: "Students welcome", lead: "Director of Marketing", purpose: "Telling the truth about this place, loudly: stories from the Gallery, not stock photos.", agents: ["Story Scout", "Inquiry Responder", "Social Listener"], gavel: "Humans approve every public claim. Zero-claims discipline: if it is not evidenced, it is not published.", qa: [["Can I visit the real campus?", "Yes: 90 E. Tasman Drive, North San Jose, on the light rail line. The digital campus you are standing in is modeled on it."], ["Can my work be featured?", "Build something worth showing and the Story Scout will find it. The Gallery is the marketing department here."]] },
  { name: "IT and Enterprise Architecture", audience: "Staff space", lead: "VP of Enterprise Architecture", purpose: "The pipes: identity, integrations, data, and the governance strip every agent runs under.", agents: ["Access Provisioner", "Integration Watcher", "Audit Keeper"], gavel: "No agent touches a university system without a signed charter and a human owner. The kill switch lives here, and so does the audit ledger.", qa: [["How do agents get system access?", "By charter, per system, least privilege, fully logged. Access is requested in Phase 0 and granted by this office, never assumed."], ["What happens if an agent misbehaves?", "The fleet kill switch stops it, the Audit Keeper holds the full trail, and a human reviews before anything restarts."]] },
  { name: "HR and Faculty Affairs", audience: "Staff space", lead: "Director of HR and Faculty Affairs", purpose: "Hiring, onboarding, credentials, and the human side of a faculty that designs transformation.", agents: ["Onboarding Assistant", "Credential Tracker", "Handbook Guide"], gavel: "Humans hire, review, and decide. Agents carry paperwork and chase signatures.", qa: [["How do faculty twins get licensed?", "Through this office: consent, compensation, and faculty control, in writing, before any twin answers a single student question."], ["Where is the faculty handbook?", "The Handbook Guide answers from the current edition and cites the page. Policy questions with consequences go to a human."]] },
  { name: "Innovation Office", audience: "Students welcome", lead: "Chief Innovation Officer", purpose: "The reinvention lab: experiments, evidence, and Operation Dragonfire's scoreboard.", agents: ["Experiment Tracker", "Evidence Librarian", "Prototype Scout"], gavel: "Humans pick the bets and own the kill criteria. Agents run experiments and keep the receipts.", qa: [["What is Operation Dragonfire?", "The plan to grow this university from hundreds of students to many thousands by making it a place: agents carrying everything that is not human about education, so the human parts get more human."], ["Can students propose an experiment?", "Yes. Bring a hypothesis and a measure. The best student experiments become part of the campus itself."]] },
];
function renderDept(d, el) {
  document.querySelectorAll(".dept-card").forEach((x) => x.classList.remove("selected"));
  if (el) el.classList.add("selected");
  $("deptDetail").innerHTML = `<div class="od-sub">${d.audience} · Led by ${d.lead}</div>
    <h3>${d.name}</h3>
    <p>${d.purpose}</p>
    <div class="rd-label">The agent crew (processing)</div><p>${d.agents.join(" · ")}</p>
    <div class="rd-label">The human gavel (judgment)</div><p>${d.gavel}</p>
    <div class="rd-label">Ask the front desk agent</div>
    <div class="qa-chips">${d.qa.map((pair, i) => `<button class="chip" data-qa="${i}">${pair[0]}</button>`).join("")}</div>
    <p id="deptAnswer" style="margin-top:10px"></p>`;
  document.querySelectorAll("[data-qa]").forEach((b) => b.addEventListener("click", () => {
    $("deptAnswer").textContent = d.qa[+b.dataset.qa][1];
    logEvent("Front desk", "answered a question in " + d.name);
  }));
}
$("deptGrid").innerHTML = DEPARTMENTS.map((d, i) => `<button class="dept-card" data-dept="${i}"><span class="dept-tag${d.audience === "Staff space" ? " staff" : ""}">${d.audience}</span><h3>${d.name}</h3><p>${d.purpose}</p></button>`).join("");
document.querySelectorAll("[data-dept]").forEach((b) => b.addEventListener("click", () => renderDept(DEPARTMENTS[+b.dataset.dept], b)));
$("deptDetail").innerHTML = `<div class="od-sub">Thirteen departments</div><h3>Every part of the university has a room</h3><p>Admissions to alumni, the Registrar to the Innovation Office: pick a department above to step in, meet its agent crew, and see exactly which decisions stay human.</p>`;

/* ---------- Crew Studios: assignable group workrooms ---------- */
const STUDIO_ROOMS = [
  { id: "tasman", name: "Tasman Studio", crew: "Crew Atlas", focus: "Venture builds and board prep for ENT 595. The big table is reserved for Demo Friday rehearsals on Thursdays." },
  { id: "diablo", name: "Diablo Studio", crew: "Wholly", focus: "Prototype sprints and safety-flow testing. Test rigs stay set up between sessions." },
  { id: "palm", name: "Palm Studio", crew: "Pixelforge", focus: "Playtests and level reviews. The blockout wall never gets wiped." },
  { id: "mission", name: "Mission Studio", crew: null, focus: "Unassigned and ready. A faculty member can give this room to a new crew, a project team, or a study group." },
];
const roomSessions = {};
function roomNotes(id) { try { return JSON.parse(localStorage.getItem("sw-notes-" + id) || "null") || seedNotes(id); } catch (e) { return seedNotes(id); } }
function seedNotes(id) {
  const seeds = {
    tasman: [{ text: "Board prep moved to Thursday so Friday's defense is a rehearsal, not a first run.", meta: "Maya R., Builder" }, { text: "Pricing claim is still Untested. Nobody quotes it until the interviews land.", meta: "Priya S., Critic" }],
    diablo: [{ text: "Safety Check flow v2 is on the rig. Break it before Thursday, please.", meta: "Jazmyn L., Builder" }],
    palm: [{ text: "Playtest build is playable in the browser. Leave frame-rate notes here, not in chat.", meta: "Leo M., Builder" }],
    mission: [],
  };
  return seeds[id] || [];
}
function saveNotes(id, notes) { try { localStorage.setItem("sw-notes-" + id, JSON.stringify(notes)); } catch (e) {} }
function crewOf(room) { return CREWS.find((c) => c.name === room.crew) || null; }
function renderStudioRooms() {
  $("studioGrid").innerHTML = STUDIO_ROOMS.map((r, i) => {
    const c = crewOf(r);
    return `<button class="dept-card studio-card${roomSessions[r.id] ? " in-session" : ""}" data-room="${i}"><span class="dept-tag">${r.crew ? "Assigned: " + r.crew : "Unassigned"}</span><h3><span class="session-dot"></span>${r.name}</h3><p>${roomSessions[r.id] ? "In session now. " : ""}${c ? c.meta + ". " + c.roles.length + " members at the table." : "Ready for a faculty member to assign."}</p></button>`;
  }).join("");
  document.querySelectorAll("[data-room]").forEach((b) => b.addEventListener("click", () => renderStudioRoom(STUDIO_ROOMS[+b.dataset.room], b)));
}
function renderStudioRoom(r, el) {
  document.querySelectorAll("[data-room]").forEach((x) => x.classList.remove("selected"));
  if (el) el.classList.add("selected");
  const c = crewOf(r);
  const inSession = !!roomSessions[r.id];
  const crewWork = c ? board.filter((w) => (w.title + " " + w.meta).toLowerCase().includes(c.name.toLowerCase().split(" ")[0])) : [];
  const notes = roomNotes(r.id);
  $("studioDetail").innerHTML = `<div class="od-sub">Crew Studio · ${r.crew ? "Assigned to " + r.crew : "Unassigned"}</div>
    <h3>${r.name}</h3>
    <p>${r.focus}</p>
    <div class="rd-label">Assign this room (the instructor's action)</div>
    <div class="assign-row"><select id="assignSel"><option value="">Leave unassigned</option>${CREWS.map((cc) => `<option value="${cc.name}"${r.crew === cc.name ? " selected" : ""}>${cc.name}</option>`).join("")}</select><button class="btn ghost" id="assignBtn">Assign room</button><span style="font-size:12.5px;color:var(--muted)">Faculty hand a studio to a crew; the room, its board, and its notes stay with that crew all term.</span></div>
    ${c ? `<div class="rd-label">At the table (roles rotate weekly)</div>
    <div class="table-chips">${c.roles.map((role) => `<span class="seat"><span class="seat-face">${role[0].split(" ").map((w) => w[0]).join("")}</span>${role[0]}<span class="seat-role">${role[1]}</span></span>`).join("")}${inSession ? `<span class="seat you"><span class="seat-face">You</span>You<span class="seat-role">in session</span></span>` : ""}</div>
    <div class="rd-label">The crew's work, from the Studio Board</div>
    ${crewWork.length ? `<ul>${crewWork.map((w) => `<li>${w.title} (${COLS[w.col]})</li>`).join("")}</ul>` : `<p style="font-size:14px;color:var(--muted)">Nothing on the board yet. The first build card lands here when the crew pins it.</p>`}
    <div class="rd-label">Work session</div>
    <p>${inSession ? "Your crew is in session in this room. Your mic and camera state from the campus floor carries in here; the room keeps the work, not a recording." : "Start a session and your crew gathers here, at this table, with the board and the notes where you left them."}</p>
    <div style="margin-top:10px"><button class="btn" id="sessionBtn">${inSession ? "End session" : "Start a work session"}</button></div>` : `<p style="margin-top:12px;font-size:14px;color:var(--muted)">Assign this studio to a crew above and its table, board, and notes come alive here.</p>`}
    <div class="rd-label">Room notes (the crew's shared memory)</div>
    <div id="noteList">${notes.length ? notes.map((n) => `<div class="note-item">${n.text}<div class="note-meta">${n.meta}</div></div>`).join("") : `<p style="font-size:13.5px;color:var(--muted)">No notes yet. The first note a crew leaves here is the start of the room's memory.</p>`}</div>
    ${c ? `<form class="chat-form" id="noteForm"><input id="noteInput" placeholder="Leave a note for your crew in this room..." autocomplete="off"><button class="btn" type="submit">Pin note</button></form>` : ""}
    <p style="font-size:12px;color:var(--muted);margin-top:8px">Prototype note: notes save on this device. In production they live in the room, synced for every member, wherever they log in.</p>`;
  $("assignBtn").addEventListener("click", () => {
    const v = $("assignSel").value;
    r.crew = v || null;
    logEvent("Faculty", v ? "assigned " + r.name + " to " + v : "unassigned " + r.name);
    renderStudioRooms(); renderStudioRoom(r, el);
  });
  const sessionBtn = $("sessionBtn");
  if (sessionBtn) sessionBtn.addEventListener("click", () => {
    roomSessions[r.id] = !roomSessions[r.id];
    logEvent("You", roomSessions[r.id] ? "started a work session in " + r.name : "ended the session in " + r.name);
    renderStudioRooms(); renderStudioRoom(r, el);
  });
  const noteForm = $("noteForm");
  if (noteForm) noteForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = $("noteInput").value.trim(); if (!text) return;
    const list = roomNotes(r.id); list.push({ text, meta: "You, just now" }); saveNotes(r.id, list);
    renderStudioRoom(r, el);
  });
}
renderStudioRooms();
$("studioDetail").innerHTML = `<div class="od-sub">Four studios</div><h3>A room for every group</h3><p>Three studios are already home to crews; Mission Studio waits for its assignment. Step into one to see the table, the board, and the notes a group actually works with.</p>`;

/* =====================================================================
   PRODUCTION LAYER: real data (Supabase), real presence (Realtime),
   persisted notes, assignments, shelves, and meeting requests.
   These declarations supersede the prototype versions above.
   ===================================================================== */
let currentSession = null, myProfile = null, officesLoaded = false;
const NOTES_CACHE = {}, RES_CACHE = {};
async function dbProfiles() {
  if (!sb || !currentSession) return null;
  const { data } = await sb.from("profiles").select("*").eq("id", currentSession.user.id).single();
  return data || null;
}
async function dbLoadOffices() {
  if (!sb || !currentSession || officesLoaded) return;
  officesLoaded = true;
  const { data, error } = await sb.from("offices").select("*").order("created_at");
  if (error || !data) return;
  data.forEach((row) => {
    if (row.owner === currentSession.user.id) {
      myOffice = { name: row.name, title: row.title || "Faculty, University of Silicon Valley", course: row.course || "Your courses and committee work live here", hours: row.hours || "Set in your profile; students see them on your door", blurb: row.blurb || "This is your real office on Faculty Row, created when you registered. Students who log in see this door.", open: row.is_open !== false, mine: true, ownerId: row.owner,
        pinned: ["Your nameplate, hung by the system when you registered"] };
    } else if (!OFFICES.some((o) => o.name === row.name)) {
      OFFICES.push({ name: row.name, title: row.title || "Faculty, University of Silicon Valley", course: row.course || "", hours: row.hours || "By appointment", blurb: row.blurb || "A faculty office on Faculty Row.", open: row.is_open !== false, ownerId: row.owner, pinned: [] });
    }
  });
  renderHallway();
}
async function dbLoadStudios() {
  if (!sb) return;
  const { data } = await sb.from("studios").select("*");
  if (!data) return;
  data.forEach((row) => { const r = STUDIO_ROOMS.find((x) => x.id === row.id); if (r) { r.crew = row.crew; if (row.focus) r.focus = row.focus; } });
  renderRooms();
}
function applySession(session) {
  currentSession = session;
  if (!session) { gate.hidden = false; $("sessionBox").hidden = true; stopPresence(); return; }
  const u = session.user;
  const name = (u.user_metadata && u.user_metadata.display_name) || (u.email || "Student").split("@")[0];
  const metaRole = (u.user_metadata && u.user_metadata.role) || "Student";
  you.name = name;
  you.el.querySelector(".pname").textContent = name;
  $("sessionName").textContent = name;
  $("sessionBox").hidden = false;
  gate.hidden = true;
  logEvent(name, "walked into the campus");
  (async () => {
    myProfile = await dbProfiles();
    if (!myProfile && sb && currentSession) {
      await sb.from("profiles").insert({ id: currentSession.user.id, email: currentSession.user.email, display_name: name, role: metaRole });
      myProfile = await dbProfiles();
    }
    const role = (myProfile && myProfile.role) || metaRole;
    you.role = role;
    if (role === "Faculty") {
      you.el.classList.add("faculty");
      if (!you.el.querySelector(".prole")) {
        const tag = document.createElement("span"); tag.className = "prole"; tag.textContent = "Faculty";
        you.el.querySelector(".avatar-body").before(tag);
      }
      await dbLoadOffices();
    }
    dbLoadStudios();
    startPresence();
    loadGame();
  })();
}
/* ---------- Real presence: signed-in users see each other ---------- */
let presenceChannel = null, presenceTimer = null;
const remotePeople = {}, seenRemote = {};
function myPresenceState() {
  return { name: you.name, role: you.role || "Student", style: you.style || 0, mic: !!you.mic, cam: !!you.cam, x: Math.round((you.x || 50) * 10) / 10, y: Math.round((you.y || 50) * 10) / 10 };
}
function renderRemote() {
  if (!presenceChannel || !currentSession) return;
  const state = presenceChannel.presenceState();
  const live = new Set();
  Object.entries(state).forEach(([key, states]) => {
    if (key === currentSession.user.id || !states.length) return;
    live.add(key);
    const s = states[states.length - 1];
    let p = remotePeople[key];
    if (!p) {
      p = { name: s.name, role: s.role, style: s.style || 0, mic: s.mic, cam: s.cam, zone: "commons", crew: s.role === "Faculty" ? "Faculty Row" : "Signed-in visitor", work: "A real person, signed in right now" };
      makePersonEl(p, false);
      p.el.classList.add("remote");
      const tag = document.createElement("span"); tag.className = "prole real"; tag.textContent = "Real";
      p.el.querySelector(".avatar-body").before(tag);
      remotePeople[key] = p;
      if (!seenRemote[key]) { seenRemote[key] = true; logEvent(s.name, "walked in (real, signed in)"); }
    }
    p.mic = s.mic; p.cam = s.cam; p.name = s.name;
    p.el.querySelector(".pname").textContent = s.name;
    p.el.style.left = (s.x || 50) + "%"; p.el.style.top = (s.y || 50) + "%";
    refreshBadges(p);
  });
  Object.keys(remotePeople).forEach((key) => {
    if (!live.has(key)) { remotePeople[key].el.remove(); delete remotePeople[key]; }
  });
}
function startPresence() {
  if (!sb || !currentSession || presenceChannel) return;
  presenceChannel = sb.channel("campus-floor-v1", { config: { presence: { key: currentSession.user.id } } });
  presenceChannel.on("presence", { event: "sync" }, renderRemote);
  presenceChannel.subscribe(async (status) => {
    if (status === "SUBSCRIBED") {
      await presenceChannel.track(myPresenceState());
      const d = $("sysDot"), t = $("sysText");
      if (d) d.classList.add("live"); if (t) t.textContent = "Campus systems: live (accounts, presence, database connected)";
    }
  });
  presenceTimer = setInterval(() => { if (presenceChannel && currentSession) presenceChannel.track(myPresenceState()); }, 2500);
}
function stopPresence() {
  const d = $("sysDot"), t = $("sysText");
  if (d) d.classList.remove("live"); if (t) t.textContent = "Campus systems: signed out";
  if (typeof camStream !== "undefined" && camStream) { camStream.getTracks().forEach((tr) => tr.stop()); camStream = null; const ob = you.el.querySelector(".video-bubble"); if (ob) ob.remove(); you.cam = false; }
  if (presenceTimer) clearInterval(presenceTimer);
  if (presenceChannel && sb) sb.removeChannel(presenceChannel);
  presenceChannel = null;
  Object.values(remotePeople).forEach((p) => p.el.remove());
  Object.keys(remotePeople).forEach((k) => delete remotePeople[k]);
}
/* ---------- Offices: database-backed shelf, twin API, meeting inbox ---------- */
async function dbOfficeResources(o) {
  if (RES_CACHE[o.name]) return RES_CACHE[o.name];
  let items = [];
  if (o.mine && sb && currentSession) {
    const { data } = await sb.from("resources").select("*").eq("owner", currentSession.user.id).order("created_at");
    if (data) items = data.map((r) => ({ type: r.type, title: r.title, note: r.note || "", file_url: r.file_url }));
  } else if (!o.mine && o.ownerId && sb && currentSession) {
    const { data } = await sb.from("resources").select("*").eq("owner", o.ownerId).order("created_at");
    if (data) items = data.map((r) => ({ type: r.type, title: r.title, note: r.note || "", file_url: r.file_url }));
  }
  if (!items.length && OFFICE_EXTRAS[o.name]) items = OFFICE_EXTRAS[o.name].resources.slice();
  RES_CACHE[o.name] = items;
  return items;
}
async function dbInbox() {
  if (!sb || !currentSession) return [];
  const { data } = await sb.from("meeting_requests").select("*").eq("office_owner", currentSession.user.id).eq("status", "open").order("created_at", { ascending: false });
  return data || [];
}
async function renderOfficeDB(o, el) {
  document.querySelectorAll(".office").forEach((x) => x.classList.remove("selected"));
  if (el) el.classList.add("selected");
  const shelf = await dbOfficeResources(o);
  const inbox = o.mine ? await dbInbox() : [];
  const ex = OFFICE_EXTRAS[o.name] || DEFAULT_EXTRA(o);
  const thread = twinThreads[o.name] || [{ from: "twin", text: "I am the digital twin of " + o.name + ", chartered on their expertise, their late policy, and their teaching style. Ask me anything about the course at any hour, or ask for the human and I will book you in." }];
  twinThreads[o.name] = thread;
  const sent = meetState[o.name];
  $("officeDetail").innerHTML = `<div class="od-sub">${o.title}${o.mine ? " · Your office" : ""}${o.demo ? " · Sample office" : ""}</div>
    <h3>${o.name}</h3>
    <p>${o.blurb}</p>
    <div class="rd-label">Course and work</div><p>${o.course}</p>
    <div class="rd-label">Office hours</div><p>${o.hours}</p>
    <div class="rd-label">Resource shelf</div>
    <div class="shelf">${shelf.length ? shelf.map((r, i) => `<button class="shelf-item" data-shelf="${i}"><div class="si-type">${r.type}</div><div class="si-title">${r.title}</div></button>`).join("") : `<p style="font-size:13.5px;color:var(--muted)">The shelf is empty for now. In this room that is where the lecture notes, decks, and videos live, not buried in a module list.</p>`}</div>
    <div class="shelf-view" id="shelfView"></div>
    ${o.mine ? `<div class="add-resource"><input id="resTitle" placeholder="Add a resource: title"><select id="resType"><option>Notes</option><option>Slides</option><option>Video</option><option>Reading</option><option>Link</option></select><input type="file" id="resFile" style="flex:1;min-width:170px"><button class="btn" id="resAdd">Put it on my shelf</button></div><p style="font-size:12px;color:var(--muted);margin-top:6px">Files upload to your office storage and the shelf saves to the database, so every student who walks in sees the same shelf.</p>` : ""}
    <div class="rd-label">Office board (your Trello, inside the office)</div>
    <div class="board-cols" id="boardCols"><p style="font-size:13px;color:var(--muted)">Loading the board...</p></div>
    ${o.mine ? `<form class="board-form" id="cardForm"><input id="cardTitle" placeholder="New card: title"><input id="cardBody" placeholder="Details (optional)"><select id="cardCol"><option value="plan">Plan</option><option value="doing">In progress</option><option value="shared">Shared with class</option></select><input type="file" id="cardFile"><button class="btn" type="submit">Add card</button></form>` : ""}
    <div class="rd-label">Office notebook (your OneNote, inside the office)</div>
    <div class="nb-wrap"><div class="nb-list" id="nbList"><p style="font-size:13px;color:var(--muted)">Loading the notebook...</p></div><div class="nb-view" id="nbView">Pick a page. Lecture notes, course thinking, and the things a syllabus cannot hold live here, in sections and pages, one door down from the hallway.</div></div>
    ${o.mine ? `<form class="nb-form" id="nbForm"><input id="nbSection" placeholder="Section (e.g. Lecture Notes)"><input id="nbTitle" placeholder="Page title"><textarea id="nbBody" placeholder="Write the page..."></textarea><button class="btn" type="submit" id="nbSave">Save page</button><button class="btn ghost" type="button" id="nbDelete" style="display:none">Delete page</button></form>` : ""}
    <div class="rd-label">The digital twin</div>
    <div class="twin-box">
      <div class="twin-head"><div class="twin-face">${o.name.replace("Prof. ", "").replace("Dr. ", "").split(" ").map((w) => w[0]).join("").slice(0, 2)}</div>
        <div><div class="twin-name">${o.name}'s twin</div><div class="twin-duty">${o.open ? "On duty, assisting. The human is also in." : "On duty. The human is away; the twin holds the office."}</div></div></div>
      <div class="chat-log" id="chatLog">${thread.map((m) => `<div class="bubble ${m.from}">${m.text}</div>`).join("")}</div>
      <form class="chat-form" id="chatForm"><input id="chatInput" placeholder="Ask the twin about the course, policies, the work..." autocomplete="off"><button class="btn" type="submit">Ask</button></form>
    </div>
    <div class="rd-label">The human</div>
    <p>${sent ? "Request sent and saved. " + o.name + " sees it in their office inbox." : "Questions are the twin's job. Judgment, exceptions, and encouragement are the human's. Request time and it is saved to the office inbox, not lost in a thread."}</p>
    <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
      ${o.open ? `<button class="btn ghost" id="enterBtn">${visitingOffice === o ? "Leave office" : "Step inside"}</button>` : ""}
      <button class="btn" id="meetBtn">${sent ? "Meeting requested" : "Request a meeting with the human"}</button>
    </div>
    <form class="meet-form" id="meetForm"><input id="meetTopic" placeholder="What do you want to talk about?"><select id="meetSlot"><option>First available office hour</option><option>${o.hours}</option><option>Request a different time</option></select><button class="btn" type="submit">Send request</button></form>
    ${o.mine ? `<div class="rd-label">Your meeting inbox</div><div id="inboxList">${inbox.length ? inbox.map((r) => `<div class="inbox-item"><b>${r.requester_name || "A student"}</b>: ${r.topic || "Office hours visit"}<div class="note-meta">${r.slot || ""} · <button class="mini-btn" data-handled="${r.id}">Mark handled</button></div></div>`).join("") : `<p style="font-size:13.5px;color:var(--muted)">No open requests. When a student books you from this office, it lands here.</p>`}</div>` : ""}
    <p id="officeMsg" style="margin-top:10px"></p>`;
  document.querySelectorAll("[data-shelf]").forEach((b) => b.addEventListener("click", () => {
    const r = shelf[+b.dataset.shelf];
    if (r.file_url) { window.open(r.file_url, "_blank"); return; }
    $("shelfView").textContent = r.type + ": " + r.title + ". " + (r.note || "");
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
    award("share", 5, 3); unlock("resourceful");
    logEvent("You", "put a resource on your office shelf");
    renderOfficeDB(o, el);
  });
  document.querySelectorAll("[data-handled]").forEach((b) => b.addEventListener("click", async () => {
    await sb.from("meeting_requests").update({ status: "handled" }).eq("id", b.dataset.handled);
    renderOfficeDB(o, el);
  }));
  $("chatForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = $("chatInput").value.trim(); if (!q) return;
    thread.push({ from: "student", text: q });
    thread.push({ from: "twin", text: "One moment." });
    renderOfficeDB(o, el);
    let answer = null;
    try {
      const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 15000);
      const resp = await fetch("/api/twin", { method: "POST", headers: { "content-type": "application/json" }, signal: ctrl.signal,
        body: JSON.stringify({ office: { name: o.name, expertise: ex.twin.expertise, style: ex.twin.style, latePolicy: ex.twin.latePolicy, grading: ex.twin.grading }, question: q, history: thread.slice(0, -2) }) });
      clearTimeout(to);
      if (resp.ok) { const j = await resp.json(); answer = j.answer; }
    } catch (err) { answer = null; }
    thread[thread.length - 1].text = answer || twinReply(o, q);
    renderOfficeDB(o, el);
    const log = $("chatLog"); if (log) log.scrollTop = log.scrollHeight;
  });
  const enterBtn = $("enterBtn");
  if (enterBtn) enterBtn.addEventListener("click", () => {
    visitingOffice = visitingOffice === o ? null : o;
    if (visitingOffice === o) { award("office_visit", 5, 1); unlock("neighbor"); }
    logEvent("You", visitingOffice ? "stepped into " + o.name + "'s office" : "left " + o.name + "'s office");
    renderOfficeDB(o, el);
  });
  $("meetBtn").addEventListener("click", () => { $("meetForm").classList.toggle("open"); });
  $("meetForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const topic = $("meetTopic").value.trim() || "Office hours visit";
    meetState[o.name] = topic;
    if (sb && currentSession) {
      await sb.from("meeting_requests").insert({ office_owner: o.ownerId || null, office_name: o.name, requester: currentSession.user.id, requester_name: you.name, topic, slot: $("meetSlot").value });
    }
    award("meeting", 5, 1); unlock("booked");
    logEvent("You", "requested a meeting with " + o.name);
    renderOfficeDB(o, el);
  });
  wireOfficeBoardNotebook(o, el);
}
function renderOffice(o, el) { renderOfficeDB(o, el); }
/* ---------- Crew Studios: database notes and faculty-gated assignment ---------- */
async function dbRoomNotes(id) {
  if (NOTES_CACHE[id]) return NOTES_CACHE[id];
  let notes = [];
  if (sb && currentSession) {
    const { data } = await sb.from("notes").select("*").eq("studio_id", id).order("created_at");
    if (data && data.length) notes = data.map((n) => ({ text: n.text, meta: (n.author_name || "Crew member") + ", " + new Date(n.created_at).toLocaleDateString() }));
  }
  if (!notes.length) notes = seedNotes(id);
  NOTES_CACHE[id] = notes;
  return notes;
}
async function renderStudioRoomDB(r, el) {
  document.querySelectorAll("[data-room]").forEach((x) => x.classList.remove("selected"));
  if (el) el.classList.add("selected");
  const c = crewOf(r);
  const inSession = !!roomSessions[r.id];
  const isFaculty = myProfile && myProfile.role === "Faculty";
  const crewWork = c ? board.filter((w) => (w.title + " " + w.meta).toLowerCase().includes(c.name.toLowerCase().split(" ")[0])) : [];
  const notes = await dbRoomNotes(r.id);
  $("studioDetail").innerHTML = `<div class="od-sub">Crew Studio · ${r.crew ? "Assigned to " + r.crew : "Unassigned"}</div>
    <h3>${r.name}</h3>
    <p>${r.focus}</p>
    <div class="rd-label">Assign this room (faculty only, enforced by the database)</div>
    <div class="assign-row"><select id="assignSel" ${isFaculty ? "" : "disabled"}><option value="">Leave unassigned</option>${CREWS.map((cc) => `<option value="${cc.name}"${r.crew === cc.name ? " selected" : ""}>${cc.name}</option>`).join("")}</select><button class="btn ghost" id="assignBtn" ${isFaculty ? "" : "disabled"}>Assign room</button><span style="font-size:12.5px;color:var(--muted)">${isFaculty ? "Assignments save to the database; every login sees the same row of rooms." : "You are signed in as a student. Faculty accounts hold the keys to the rooms."}</span></div>
    ${c ? `<div class="rd-label">At the table (roles rotate weekly)</div>
    <div class="table-chips">${c.roles.map((role) => `<span class="seat"><span class="seat-face">${role[0].split(" ").map((w) => w[0]).join("")}</span>${role[0]}<span class="seat-role">${role[1]}</span></span>`).join("")}${inSession ? `<span class="seat you"><span class="seat-face">You</span>You<span class="seat-role">in session</span></span>` : ""}</div>
    <div class="rd-label">The crew's work, from the Studio Board</div>
    ${crewWork.length ? `<ul>${crewWork.map((w) => `<li>${w.title} (${COLS[w.col]})</li>`).join("")}</ul>` : `<p style="font-size:14px;color:var(--muted)">Nothing on the board yet. The first build card lands here when the crew pins it.</p>`}
    <div class="rd-label">Work session</div>
    <p>${inSession ? "Your crew is in session in this room. Your mic and camera state from the campus floor carries in here; the room keeps the work, not a recording." : "Start a session and your crew gathers here, at this table, with the board and the notes where you left them."}</p>
    <div style="margin-top:10px"><button class="btn" id="sessionBtn">${inSession ? "End session" : "Start a work session"}</button></div>` : `<p style="margin-top:12px;font-size:14px;color:var(--muted)">Assign this studio to a crew above and its table, board, and notes come alive here.</p>`}
    <div class="rd-label">Room notes (the crew's shared memory, saved)</div>
    <div id="noteList">${notes.length ? notes.map((n) => `<div class="note-item">${n.text}<div class="note-meta">${n.meta}</div></div>`).join("") : `<p style="font-size:13.5px;color:var(--muted)">No notes yet. The first note a crew leaves here is the start of the room's memory.</p>`}</div>
    ${c ? `<form class="chat-form" id="noteForm"><input id="noteInput" placeholder="Leave a note for your crew in this room..." autocomplete="off"><button class="btn" type="submit">Pin note</button></form>` : ""}`;
  const assignBtn = $("assignBtn");
  if (assignBtn && isFaculty) assignBtn.addEventListener("click", async () => {
    const v = $("assignSel").value;
    r.crew = v || null;
    if (sb) await sb.from("studios").update({ crew: r.crew }).eq("id", r.id);
    logEvent("Faculty", v ? "assigned " + r.name + " to " + v : "unassigned " + r.name);
    renderRooms(); renderStudioRoomDB(r, el);
  });
  const sessionBtn = $("sessionBtn");
  if (sessionBtn) sessionBtn.addEventListener("click", () => {
    roomSessions[r.id] = !roomSessions[r.id];
    logEvent("You", roomSessions[r.id] ? "started a work session in " + r.name : "ended the session in " + r.name);
    if (roomSessions[r.id]) award("session", 10, 1);
    renderRooms(); renderStudioRoomDB(r, el);
  });
  const noteForm = $("noteForm");
  if (noteForm) noteForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = $("noteInput").value.trim(); if (!text) return;
    if (sb && currentSession) {
      await sb.from("notes").insert({ studio_id: r.id, author: currentSession.user.id, author_name: you.name, text });
      delete NOTES_CACHE[r.id];
      award("note", 5, 3);
    } else {
      const list = roomNotes(r.id); list.push({ text, meta: "You, just now" }); saveNotes(r.id, list); delete NOTES_CACHE[r.id];
    }
    renderStudioRoomDB(r, el);
  });
}
function renderStudioRoom(r, el) { renderStudioRoomDB(r, el); }
dbLoadStudios();

/* ---------- Office board + notebook ---------- */
const BOARD_COLS = [["plan", "Plan"], ["doing", "In progress"], ["shared", "Shared with class"]];
const DEMO_BOARDS = {
  "Prof. Greg Lucas": [
    { column_key: "plan", title: "Demo Day jury invites, round two", body: "Practitioners first, academics second. The jury is the audience that makes the work real." },
    { column_key: "doing", title: "Week 5 Operating Report feedback", body: "Celebrations first, one push per report. Board chairs read the evidence, not the adjectives." },
    { column_key: "shared", title: "Week 4 sample Operating Report", body: "The deliberately basic one-pager. Also on the shelf.", file_name: "week4-sample.pdf" },
  ],
};
const DEMO_NOTEBOOKS = {
  "Prof. Greg Lucas": [
    { section: "Lecture Notes", title: "Board Meeting, Week 4: the shipped thing", body: "Open with the link, not the story. If a stranger cannot touch it, it is not shipped yet. Then the honest map, then one decision. Twelve minutes of board time beats an hour of updates." },
    { section: "Course Notes", title: "Late policy, in plain English", body: "Reports: 3 days at 10 percent per day, then closed. Sprints live in session. The final package does not move. Week 4 carried a one-time holiday exception, announced in class and in writing." },
  ],
};
const boardCache = {}, nbCache = {};
async function loadBoard(o) {
  const key = o.ownerId || o.name;
  if (boardCache[key]) return boardCache[key];
  let cards = [];
  if (sb && currentSession && o.ownerId) {
    const { data } = await sb.from("board_cards").select("*").eq("office_owner", o.ownerId).order("created_at");
    if (data) cards = data;
  }
  if (!cards.length && DEMO_BOARDS[o.name]) cards = DEMO_BOARDS[o.name].slice();
  boardCache[key] = cards;
  return cards;
}
async function loadNotebook(o) {
  const key = o.ownerId || o.name;
  if (nbCache[key]) return nbCache[key];
  let pages = [];
  if (sb && currentSession && o.ownerId) {
    const { data } = await sb.from("notebook_pages").select("*").eq("office_owner", o.ownerId).order("created_at");
    if (data) pages = data;
  }
  if (!pages.length && DEMO_NOTEBOOKS[o.name]) pages = DEMO_NOTEBOOKS[o.name].slice();
  nbCache[key] = pages;
  return pages;
}
async function wireOfficeBoardNotebook(o, el) {
  const colsEl = $("boardCols"); if (!colsEl) return;
  const cards = await loadBoard(o);
  colsEl.innerHTML = BOARD_COLS.map(([key, label]) => `<div class="bcol"><h5>${label}</h5>${cards.filter((c) => c.column_key === key).map((c) => `<div class="bcard"><div class="bc-title">${c.title}</div>${c.body ? `<div class="bc-body">${c.body}</div>` : ""}${c.file_url ? `<a class="bc-file" href="${c.file_url}" target="_blank" rel="noopener">Open attachment</a>` : (c.file_name ? `<span class="bc-file">${c.file_name}</span>` : "")}${o.mine && c.id ? `<div class="bc-actions"><button class="mini-btn" data-move="-1" data-card="${c.id}">Move back</button><button class="mini-btn" data-move="1" data-card="${c.id}">Move up</button><button class="mini-btn" data-delcard="${c.id}">Delete</button></div>` : ""}</div>`).join("") || `<p style="font-size:12.5px;color:var(--muted);margin-top:6px">No cards here yet.</p>`}</div>`).join("");
  colsEl.querySelectorAll("[data-move]").forEach((b) => b.addEventListener("click", async () => {
    const card = cards.find((c) => c.id === b.dataset.card); if (!card) return;
    const idx = BOARD_COLS.findIndex(([k]) => k === card.column_key);
    const next = BOARD_COLS[Math.min(2, Math.max(0, idx + (+b.dataset.move)))][0];
    if (next === card.column_key) return;
    await sb.from("board_cards").update({ column_key: next }).eq("id", card.id);
    delete boardCache[o.ownerId || o.name];
    renderOfficeDB(o, el);
  }));
  colsEl.querySelectorAll("[data-delcard]").forEach((b) => b.addEventListener("click", async () => {
    await sb.from("board_cards").delete().eq("id", b.dataset.delcard);
    delete boardCache[o.ownerId || o.name];
    renderOfficeDB(o, el);
  }));
  const cardForm = $("cardForm");
  if (cardForm) cardForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = $("cardTitle").value.trim(); if (!title || !sb || !currentSession) return;
    let fileUrl = null, fileName = null;
    const file = $("cardFile").files[0];
    if (file) {
      fileName = file.name;
      const path = currentSession.user.id + "/board/" + Date.now() + "-" + file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const up = await sb.storage.from("shelf-files").upload(path, file);
      if (!up.error) fileUrl = sb.storage.from("shelf-files").getPublicUrl(path).data.publicUrl;
    }
    await sb.from("board_cards").insert({ office_owner: currentSession.user.id, column_key: $("cardCol").value, title, body: $("cardBody").value.trim(), file_url: fileUrl, file_name: fileName });
    delete boardCache[o.ownerId || o.name];
    award("share", 5, 3); unlock("resourceful");
    logEvent("You", "added a card to your office board");
    renderOfficeDB(o, el);
  });
  const pages = await loadNotebook(o);
  const nbList = $("nbList"), nbView = $("nbView");
  const sections = [...new Set(pages.map((p) => p.section))];
  nbList.innerHTML = pages.length ? sections.map((s) => `<div class="nb-sec">${s}</div>${pages.filter((p) => p.section === s).map((p) => `<button class="nb-page" data-page="${pages.indexOf(p)}">${p.title}</button>`).join("")}`).join("") : `<p style="font-size:13px;color:var(--muted)">No pages yet.${o.mine ? " Write the first one below." : ""}</p>`;
  let editingId = null;
  nbList.querySelectorAll("[data-page]").forEach((b) => b.addEventListener("click", () => {
    nbList.querySelectorAll(".nb-page").forEach((x) => x.classList.remove("selected"));
    b.classList.add("selected");
    const p = pages[+b.dataset.page];
    nbView.innerHTML = `<h4>${p.title}</h4>${p.body || ""}`;
    if (o.mine && p.id && $("nbForm")) {
      editingId = p.id;
      $("nbSection").value = p.section; $("nbTitle").value = p.title; $("nbBody").value = p.body || "";
      $("nbSave").textContent = "Update page"; $("nbDelete").style.display = "inline-block";
    }
  }));
  const nbForm = $("nbForm");
  if (nbForm) {
    nbForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!sb || !currentSession) return;
      const row = { office_owner: currentSession.user.id, section: $("nbSection").value.trim() || "Notes", title: $("nbTitle").value.trim() || "Untitled page", body: $("nbBody").value };
      if (editingId) await sb.from("notebook_pages").update(row).eq("id", editingId);
      else await sb.from("notebook_pages").insert(row);
      delete nbCache[o.ownerId || o.name];
      award("share", 5, 3); unlock("resourceful");
      logEvent("You", "wrote in your office notebook");
      renderOfficeDB(o, el);
    });
    $("nbDelete").addEventListener("click", async () => {
      if (!editingId) return;
      await sb.from("notebook_pages").delete().eq("id", editingId);
      delete nbCache[o.ownerId || o.name];
      renderOfficeDB(o, el);
    });
  }
}

/* ---------- Toasts + event hooks (UX layer) ---------- */
function showToast(msg) {
  const wrap = $("toasts"); if (!wrap) return;
  const t = document.createElement("div"); t.className = "toast"; t.textContent = msg;
  wrap.appendChild(t);
  setTimeout(() => { t.style.opacity = "0"; t.style.transition = "opacity .4s ease"; setTimeout(() => t.remove(), 420); }, 4400);
  while (wrap.children.length > 3) wrap.firstChild.remove();
}
function logEvent(who, what) {
  const li = document.createElement("li");
  const t = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  li.innerHTML = `<span class="t">${t}</span><b>${who}</b> ${what}`;
  feed.prepend(li);
  while (feed.children.length > 6) feed.lastChild.remove();
  if (what === "walked into the campus" && who === you.name && !sessionStorage.getItem("sw-welcomed")) {
    sessionStorage.setItem("sw-welcomed", "1");
    showToast("Welcome in, " + who + ". You are on the floor. Tap Camera in the You bar to put your face above your avatar.");
  }
  if (/walked in \(real/.test(what)) showToast(who + " just walked in. Real people show a REAL badge.");
  if (who === "You" && /requested a meeting/.test(what)) showToast("Meeting request saved to the office inbox.");
  if (who === "You" && /started a work session/.test(what)) showToast("Session started. Your crew sees this room as in session.");
}
const pwToggle = $("pwToggle");
if (pwToggle) pwToggle.addEventListener("click", () => {
  const f = $("authPassword");
  const show = f.type === "password";
  f.type = show ? "text" : "password";
  pwToggle.textContent = show ? "Hide password" : "Show password";
});

/* ---------- Gamification: streaks, Sparks, badges, leaderboard ---------- */
const RANKS = [[0, "Newcomer"], [100, "Apprentice"], [300, "Journeyman"], [700, "Master Builder"], [1500, "Studio Fellow"]];
const BADGES = {
  first_steps: { name: "First Steps", desc: "Walked into the campus for the first time" },
  roll3: { name: "On a Roll", desc: "3-day login streak" },
  week7: { name: "Week Strong", desc: "7-day login streak" },
  fort14: { name: "Fortnight Focus", desc: "14-day login streak" },
  month30: { name: "Monthly Regular", desc: "30-day login streak" },
  neighbor: { name: "Good Neighbor", desc: "Stepped into a faculty office" },
  booked: { name: "Face Time", desc: "Requested a meeting with a human" },
  loyal: { name: "Crew Loyal", desc: "Pinned 3 notes in crew studios" },
  starter: { name: "Session Starter", desc: "Started a crew work session" },
  resourceful: { name: "Resourceful", desc: "Stocked a shelf, board, or notebook" },
  camera: { name: "On Camera", desc: "Showed up face first" },
};
const AWARD_LABELS = { checkin: "Checked in", note: "Crew note pinned", session: "Work session started", meeting: "Meeting requested", office_visit: "Office visit", share: "Real work shared", camera: "Camera on" };
let game = { streak: 0, best: 0, total: 0, week: 0, badges: new Set(), loaded: false };
function localDay(d) {
  d = d || new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function rankFor(total) {
  let cur = RANKS[0], next = null;
  for (let i = 0; i < RANKS.length; i++) { if (total >= RANKS[i][0]) { cur = RANKS[i]; next = RANKS[i + 1] || null; } }
  return { title: cur[1], floor: cur[0], next };
}
async function award(action, points, cap) {
  if (!sb || !currentSession || !game.loaded) return;
  const uid = currentSession.user.id, day = localDay();
  const { data } = await sb.from("points_events").select("id").eq("user_id", uid).eq("action", action).eq("day", day);
  if (data && data.length >= cap) return;
  const ins = await sb.from("points_events").insert({ user_id: uid, action, points, day });
  if (ins.error) return;
  game.total += points; game.week += points;
  showToast("+" + points + " Sparks: " + (AWARD_LABELS[action] || action) + ". Streak: " + game.streak + (game.streak === 1 ? " day" : " days") + ".");
  if (action === "session") unlock("starter");
  if (action === "camera") unlock("camera");
  if (action === "note") {
    const all = await sb.from("points_events").select("id").eq("user_id", uid).eq("action", "note");
    if (all.data && all.data.length >= 3) unlock("loyal");
  }
  renderGame();
}
async function unlock(key) {
  if (!sb || !currentSession || game.badges.has(key) || !BADGES[key]) return;
  const ins = await sb.from("achievements").insert({ user_id: currentSession.user.id, key });
  if (ins.error) return;
  game.badges.add(key);
  showToast("Badge earned: " + BADGES[key].name + ". " + BADGES[key].desc + ".");
  renderGame();
}
function computeStreaks(days) {
  const set = new Set(days);
  const today = localDay();
  const yest = localDay(new Date(Date.now() - 864e5));
  let streak = 0;
  let cursor = set.has(today) ? today : (set.has(yest) ? yest : null);
  while (cursor && set.has(cursor)) { streak++; cursor = localDay(new Date(new Date(cursor + "T12:00:00").getTime() - 864e5)); }
  let best = 0, run = 0, prev = null;
  [...set].sort().forEach((d) => {
    if (prev && (new Date(d + "T12:00:00") - new Date(prev + "T12:00:00")) === 864e5) run++; else run = 1;
    best = Math.max(best, run); prev = d;
  });
  return { streak, best };
}
async function loadGame() {
  if (!sb || !currentSession) return;
  const uid = currentSession.user.id, today = localDay();
  await sb.from("user_activity").upsert({ user_id: uid, day: today }, { onConflict: "user_id,day", ignoreDuplicates: true });
  const act = await sb.from("user_activity").select("day").eq("user_id", uid).order("day", { ascending: false }).limit(400);
  const s = computeStreaks((act.data || []).map((r) => r.day));
  game.streak = s.streak; game.best = s.best;
  const pts = await sb.from("points_events").select("points,day").eq("user_id", uid);
  const weekStart = localDay(new Date(Date.now() - 6 * 864e5));
  game.total = (pts.data || []).reduce((a, r) => a + r.points, 0);
  game.week = (pts.data || []).filter((r) => r.day >= weekStart).reduce((a, r) => a + r.points, 0);
  const ach = await sb.from("achievements").select("key").eq("user_id", uid);
  game.badges = new Set((ach.data || []).map((r) => r.key));
  game.loaded = true;
  renderGame();
  await award("checkin", 10, 1);
  unlock("first_steps");
  if (game.streak >= 3) unlock("roll3");
  if (game.streak >= 7) unlock("week7");
  if (game.streak >= 14) unlock("fort14");
  if (game.streak >= 30) unlock("month30");
  renderLeaderboard();
}
function renderGame() {
  const bar = $("gameBar"); if (!bar) return;
  bar.hidden = false;
  $("gbStreak").textContent = game.streak;
  $("gbSparks").textContent = game.total;
  const r = rankFor(game.total);
  $("gbRank").textContent = r.title;
  $("mStreak").textContent = game.streak;
  $("mBest").textContent = game.best;
  $("mSparks").textContent = game.total;
  $("mRank").textContent = r.title;
  if (r.next) {
    $("mRankFill").style.width = Math.round(100 * (game.total - r.floor) / (r.next[0] - r.floor)) + "%";
    $("mRankNext").textContent = (r.next[0] - game.total) + " Sparks to " + r.next[1] + ".";
  } else {
    $("mRankFill").style.width = "100%";
    $("mRankNext").textContent = "Top rank. The studio is yours.";
  }
  $("badgeGrid").innerHTML = Object.entries(BADGES).map(([key, b]) => {
    const earned = game.badges.has(key);
    return `<div class="badge-card${earned ? "" : " locked"}"><div class="b-name">${b.name}</div><div class="b-desc">${b.desc}</div><div class="b-state">${earned ? "Earned" : "Locked"}</div></div>`;
  }).join("");
}
async function renderLeaderboard() {
  if (!sb || !currentSession) return;
  const weekStart = localDay(new Date(Date.now() - 6 * 864e5));
  const { data } = await sb.from("points_events").select("user_id,points").gte("day", weekStart);
  if (!data || !data.length) return;
  const totals = {};
  data.forEach((r) => { totals[r.user_id] = (totals[r.user_id] || 0) + r.points; });
  const ids = Object.keys(totals);
  const profs = await sb.from("profiles").select("id,display_name").in("id", ids);
  const names = {};
  (profs.data || []).forEach((p) => { names[p.id] = p.display_name; });
  const rows = ids.map((id) => ({ id, name: names[id] || "A Dragon", pts: totals[id] })).sort((a, b) => b.pts - a.pts).slice(0, 8);
  $("lbList").innerHTML = rows.map((r, i) => `<div class="lb-row${r.id === currentSession.user.id ? " me" : ""}"><span>${i + 1}. ${r.name}${r.id === currentSession.user.id ? " (you)" : ""}</span><span class="lb-pts">${r.pts} Sparks</span></div>`).join("");
}
