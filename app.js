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
  you.cam = !you.cam;
  $("camBtn").textContent = "Camera: " + (you.cam ? "On" : "Off");
  $("camBtn").classList.toggle("on", you.cam);
  $("camBtn").setAttribute("aria-pressed", String(you.cam));
  const old = you.el.querySelector(".video-bubble"); if (old) old.remove();
  if (camStream) { camStream.getTracks().forEach((t) => t.stop()); camStream = null; }
  if (you.cam) {
    const bubble = document.createElement("div");
    bubble.className = "video-bubble";
    try {
      camStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      const v = document.createElement("video");
      v.autoplay = true; v.muted = true; v.playsInline = true; v.srcObject = camStream;
      bubble.appendChild(v);
      $("controlNote").textContent = "That is your real webcam, shown above your avatar exactly as classmates would see it.";
    } catch (e) {
      bubble.innerHTML = `<div class="cam-sim">YOU</div>`;
      $("controlNote").textContent = "Camera permission was not available in this window, so your avatar carries a simulated camera tile. On your own signed-in device, this bubble is your live webcam feed.";
    }
    you.el.appendChild(bubble);
    logEvent("You", "turned your camera on");
  } else {
    $("controlNote").textContent = "Your mic and camera state show above your avatar, like everyone else's.";
    logEvent("You", "turned your camera off");
  }
  refreshBadges(you);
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
function renderOffice(o, el) {
  document.querySelectorAll(".office").forEach((x) => x.classList.remove("selected"));
  if (el) el.classList.add("selected");
  const isVisiting = visitingOffice === o;
  $("officeDetail").innerHTML = `<div class="od-sub">${o.title}${o.mine ? " · Your office" : ""}${o.demo ? " · Sample office" : ""}</div>
    <h3>${o.name}</h3>
    <p>${o.blurb}</p>
    <div class="rd-label">Course and work</div><p>${o.course}</p>
    <div class="rd-label">Office hours</div><p>${o.hours}</p>
    <div class="rd-label">On the desk</div><ul>${o.pinned.map((x) => `<li>${x}</li>`).join("")}</ul>
    <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
      ${o.open ? `<button class="btn" id="officeAction">${isVisiting ? "Leave office" : "Step inside"}</button>` : `<button class="btn" id="officeAction">Knock and leave a note</button>`}
    </div>
    <p id="officeMsg" style="margin-top:10px"></p>`;
  $("officeAction").addEventListener("click", () => {
    if (!o.open) {
      $("officeMsg").textContent = "Knock noted. " + o.name.split(" ").slice(-1)[0] + "'s office agent has your note and your name; expect a reply inside a school day. Some doors are appointment doors, and that is by design.";
      logEvent("You", "knocked on " + o.name + "'s office door");
      return;
    }
    if (visitingOffice === o) {
      visitingOffice = null;
      document.querySelectorAll("[data-visitors]").forEach((v) => { if (v.textContent.includes("You are")) v.textContent = ""; });
      $("officeMsg").textContent = "You step back into the hallway.";
      logEvent("You", "left " + o.name + "'s office");
    } else {
      visitingOffice = o;
      document.querySelectorAll(".office").forEach((x) => { const v = x.querySelector("[data-visitors]"); if (v) v.textContent = ""; });
      if (el) el.querySelector("[data-visitors]").textContent = "You are inside";
      $("officeMsg").textContent = o.mine ? "Your office, your rules. Students see your door open and know they can walk in." : "You are in " + o.name + "'s office. This is what office hours become when the campus is a place: a room, a desk, a conversation, not a thread.";
      logEvent("You", "stepped into " + o.name + "'s office");
    }
    renderOffice(o, el);
    if (visitingOffice === o && el) el.querySelector("[data-visitors]").textContent = "You are inside";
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
