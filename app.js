"use strict";
/* The Studio World: coded prototype. All state is in-memory and simulated
   except the visitor's own camera, which uses the real device when allowed. */

const $ = (id) => document.getElementById(id);

/* ---------- Avatar art ---------- */
const AVATAR_STYLES = [
  { skin: "#f2c9a0", hair: "#2b2b2b", hairStyle: "short", shirt: "#E8763A" },
  { skin: "#c68863", hair: "#241E19", hairStyle: "bun",   shirt: "#3E7C7B" },
  { skin: "#8d5524", hair: "#211D1A", hairStyle: "long",  shirt: "#2E4470" },
  { skin: "#ffdbac", hair: "#b5651d", hairStyle: "short", shirt: "#6E87AC" },
  { skin: "#e0ac69", hair: "#3a2a18", hairStyle: "bun",   shirt: "#7A6A9E" },
  { skin: "#f2c9a0", hair: "#d9d9d9", hairStyle: "short", shirt: "#4C9A6E" },
  { skin: "#96613a", hair: "#1c1c1c", hairStyle: "long",  shirt: "#B5503C" },
  { skin: "#ffdbac", hair: "#704214", hairStyle: "bun",   shirt: "#D9A03C" },
];
function avatarSVG(s, uid, build) {
  const hs = build === "female" && s.hairStyle === "short" ? "long" : s.hairStyle;
  const hair = hs === "bun"
    ? `<circle cx="32" cy="10" r="6" fill="${s.hair}"/><path d="M16 26a16 15 0 0 1 32 0l0 -4a16 13 0 0 0 -32 0z" fill="${s.hair}"/>`
    : hs === "long"
    ? `<path d="M14 50l0 -24a18 17 0 0 1 36 0l0 24l-7 0l0 -22a11 10 0 0 0 -22 0l0 22z" fill="${s.hair}"/>`
    : `<path d="M16 25a16 15 0 0 1 32 0l0 -3a16 12 0 0 0 -32 0z" fill="${s.hair}"/>`;
  return `<svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M8 64c2 -14 12 -20 24 -20s22 6 24 20z" fill="${s.shirt}"/>
    ${hair}
    <circle cx="32" cy="27" r="13" fill="${s.skin}"/>
    ${hs === "short" ? `<path d="M19 24a13 12 0 0 1 26 0l0 -5a13 10 0 0 0 -26 0z" fill="${s.hair}"/>` : ""}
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
  classroom: { sub: "Mission Control · ENT 595", body: "The Founder Residency meets here: rows facing the board, a teacher desk, and the week's rhythm on the wall. Content lives with the tutor all week; this room is where humans gather to be mentored and witnessed. The class board, with the syllabus, the lecture, and the hints, opens from the button on this card.", pinned: ["Topic 4: The Operating Report", "Tue Board Meeting · Thu Build Lab", "Operating Report due Sunday, 11:59 PM PT"], next: "Board Meeting, Tuesday 6:30 PM PT", agent: "Class Steward (keeps the board, the seats, and the rhythm)" },
  faculty: { sub: "Offices, office hours, digital twins", body: "A real hallway: doors on both sides, a name plate on every door, and an office behind each one. Walk up to a door and open it for that office's board, shelf, and chartered digital twin. Greg's office at the north end is a real room: step in and meet the twin demo standing by the desk.", pinned: ["Doors open the office panels", "Greg's office: the twin demo, in the room", "Office hours on every plate"], next: "Office hours: Mondays and Fridays, 11 AM to 12 PM PT", agent: "Receptionist (routes you to the right door, books the human)" },
};

/* ---------- People ---------- */
const PEOPLE = []; // No simulated people: every person on this floor is a real, signed-in account.
const you = { name: "You", role: "Student", zone: "commons", style: 0, build: "male", photo: null, mic: false, cam: false, work: "Exploring the campus" };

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
function avatarHTML(p) {
  return p.photo ? `<img class="pf" src="${p.photo}" alt="">` : avatarSVG(AVATAR_STYLES[p.style || 0], null, p.build);
}
function makePersonEl(p, isYou) {
  const el = document.createElement("div");
  el.className = "person" + (p.role === "Faculty" ? " faculty" : "") + (isYou ? " you" : "");
  el.dataset.photo = p.photo || "";
  el.dataset.build = p.build || "male";
  el.innerHTML = `
    <div class="badges">
      <span class="badge mic">${micSVG(p.mic)}</span>
      <span class="badge cam">${camSVG(p.cam)}</span>
    </div>
    <span class="pname">${p.name}</span>
    ${p.role === "Faculty" ? '<span class="prole">Faculty</span>' : ""}
    <div class="avatar-body">${avatarHTML(p)}</div>`;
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
  if (p === you && typeof syncImmToggles === "function") syncImmToggles();
  const badges = p.el.querySelectorAll(".badge");
  badges[0].innerHTML = micSVG(p.mic);
  badges[0].classList.toggle("on", p.mic);
  badges[1].innerHTML = camSVG(p.cam);
  badges[1].classList.toggle("on", p.cam);
  badges[0].classList.toggle("speaking", !!p.speaking);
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
    if (p === you && window.__immOpen) { /* the immersive loop owns your avatar inside the campus */ }
    else {
      if (Math.abs(p.x - (p._lx ?? -99)) > 0.01 || Math.abs(p.y - (p._ly ?? -99)) > 0.01) { p.el.style.left = p.x + "%"; p.el.style.top = p.y + "%"; p._lx = p.x; p._ly = p.y; }
      const wk = dist >= 0.4; if (p._wk !== wk) { p.el.classList.toggle("walking", wk); p._wk = wk; }
    }
    /* speaking state is real now; no simulated flicker */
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
    you.photo = null; you.el.dataset.photo = "";
    you.el.querySelector(".avatar-body").innerHTML = avatarSVG(AVATAR_STYLES[i], null, you.build);
    if (typeof rebuildYou3 === "function") rebuildYou3();
    if ($("photoRemove")) $("photoRemove").hidden = true;
    if (sb && currentSession) sb.from("profiles").update({ avatar_url: null }).eq("id", currentSession.user.id);
    picker.querySelectorAll(".avatar-choice").forEach((c, j) => {
      c.classList.toggle("selected", j === i); c.setAttribute("aria-checked", j === i ? "true" : "false");
    });
    logEvent("You", "changed avatars in the Commons");
  });
  picker.appendChild(b);
});
function setBuild(b, silent) {
  you.build = b === "female" ? "female" : "male";
  try { localStorage.setItem("sw-build", you.build); } catch (e) {}
  if ($("buildMale")) $("buildMale").classList.toggle("on", you.build === "male");
  if ($("buildFemale")) $("buildFemale").classList.toggle("on", you.build === "female");
  if (you.el) { you.el.dataset.build = you.build; if (!you.photo) you.el.querySelector(".avatar-body").innerHTML = avatarHTML(you); }
  if (typeof picker !== "undefined" && picker) picker.querySelectorAll(".avatar-choice").forEach((ch, j) => { ch.innerHTML = avatarSVG(AVATAR_STYLES[j], null, you.build); });
  if (typeof rebuildYou3 === "function") rebuildYou3();
  if (!silent) showToast("Your look: " + you.build + ". Plain tee and jeans for now, wardrobe later.");
}
if ($("buildMale")) $("buildMale").addEventListener("click", () => setBuild("male"));
if ($("buildFemale")) $("buildFemale").addEventListener("click", () => setBuild("female"));
try { const savedBuild = localStorage.getItem("sw-build"); if (savedBuild) setBuild(savedBuild, true); } catch (e) {}
function setMyPhoto(url) {
  you.photo = url || null;
  if (you.el) { you.el.querySelector(".avatar-body").innerHTML = avatarHTML(you); you.el.dataset.photo = you.photo || ""; }
  if ($("photoRemove")) $("photoRemove").hidden = !you.photo;
  if (presenceChannel && currentSession) presenceChannel.track(myPresenceState());
}
if ($("photoInput")) $("photoInput").addEventListener("change", async (e) => {
  const f = e.target.files[0]; e.target.value = "";
  if (!f) return;
  if (!sb || !currentSession) { showToast("Sign in first, and your photo will stick with your account."); return; }
  if (!f.type.startsWith("image/")) { showToast("That file is not an image."); return; }
  if (f.size > 5 * 1024 * 1024) { showToast("Please pick an image under 5 MB."); return; }
  const ext = ((f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "")) || "jpg";
  const path = currentSession.user.id + "/avatar/photo-" + Date.now() + "." + ext;
  const up = await sb.storage.from("shelf-files").upload(path, f, { upsert: true });
  if (up.error) { showToast("The photo upload did not go through. Try again."); return; }
  const url = sb.storage.from("shelf-files").getPublicUrl(path).data.publicUrl;
  setMyPhoto(url);
  await sb.from("profiles").update({ avatar_url: url }).eq("id", currentSession.user.id);
  showToast("Photo avatar live. That is your face on the floor now.");
});
if ($("photoRemove")) $("photoRemove").addEventListener("click", () => {
  setMyPhoto(null);
  if (sb && currentSession) sb.from("profiles").update({ avatar_url: null }).eq("id", currentSession.user.id);
  showToast("Back to a drawn avatar.");
});
let camStream = null;
$("micBtn").addEventListener("click", () => { toggleVoice(); });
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
  ["Studio Steward", "straightened the Crew Atlas board in the Venture Studio"],
  ["Gallery Guide", "hung a fresh outcome record in the Gallery"],
  ["Defense Clerk", "sealed a defense record to the Proof Ledger"],
  ["Commons Host", "set out the board-meeting tables in the Commons"],
  ["Admissions Scout", "greeted a Future Dragon at the front door"],
  ["Registrar Seal", "verified a record with the human Registrar"],
  ["Library Keeper", "shelved new founder readings in the Resource Center"],
  ["Aid Explainer", "walked a family through a money plan, in plain English"],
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
function realPeopleCount() { return document.querySelectorAll(".person.remote").length + 1; }
setInterval(() => {
  const n = realPeopleCount();
  $("presenceCount").textContent = n;
  const w = $("presenceWord"); if (w) w.textContent = n === 1 ? "person" : "people";
}, 3000);

/* ---------- Crews + Studio Board ---------- */
const CREWS = [
  { name: "Crew Atlas", guild: "Journeymen present", meta: "Venture studio crew, ENT 595", roles: [["Maya R.", "Builder"], ["Priya S.", "Critic"], ["Ana G.", "Presenter"], ["Tom W.", "Closer"]] },
  { name: "Wholly", guild: "Apprentices", meta: "Supplement safety venture", roles: [["Renata V.", "Builder"], ["Nia B.", "Critic"]] },
  { name: "Pixelforge", guild: "Apprentices", meta: "Game design crew", roles: [["Leo M.", "Builder"], ["Owen P.", "Playtest lead"]] },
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
function boardCard(w, ci) {
  const gi = board.indexOf(w);
  return `<div class="work-card"><div class="wc-title">${w.title}</div><div class="wc-meta">${w.meta}</div><div class="wc-actions">${ci > 0 ? `<button class="mini-btn" data-move="${gi}|-1">Back</button>` : ""}${ci < 2 ? `<button class="mini-btn" data-move="${gi}|1">Advance</button>` : ""}</div></div>`;
}
function wireBoardMoves(root) {
  if (!root) return;
  root.querySelectorAll("[data-move]").forEach((b) => b.addEventListener("click", () => {
    const [gi, d] = b.dataset.move.split("|").map(Number);
    board[gi].col += d; renderBoard();
    logEvent("Studio Board", `"${board[gi].title}" moved to ${COLS[board[gi].col]}`);
  }));
}
function renderBoard() {
  $("studioBoard").innerHTML = COLS.map((c, ci) => `<div class="board-col"><h4>${c}</h4>${board.filter((w) => w.col === ci).map((w) => boardCard(w, ci)).join("") || '<div class="wc-meta">Nothing here yet.</div>'}</div>`).join("");
  wireBoardMoves($("studioBoard"));
  // Spaces merge (Wave B5): the Critique Wall folds into the Gallery as its In Critique section, same board state, same moves
  const gc = $("galleryCritique");
  if (gc) {
    const crit = board.filter((w) => w.col === 1);
    gc.innerHTML = crit.length ? crit.map((w) => boardCard(w, 1)).join("") : '<div class="wc-meta">Nothing is in critique right now. Advance a piece from Building on the Studio Board and it lands here.</div>';
    wireBoardMoves(gc);
  }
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

/* ---------- Campus events: the real schedule, with live states ---------- */
const CAMPUS_EVENTS = [
  { name: "Guest Session: Ifeanyi Imachukwu, CEO of SeenU", body: "A founder who hires the people this class is building. Live in class, with questions in the room.", place: "Mission Control classroom", when: "Tue, Dec 1 · 6:30 PM PT", once: [Date.UTC(2026, 11, 2, 2, 30), Date.UTC(2026, 11, 2, 4, 0)] },
  { name: "Board Meeting · ENT 595", body: "The Founder Residency board convenes: shipped work on the table, evidence out loud, decisions recorded.", place: "Mission Control + Zoom", when: "Tuesdays · 6:30 PM PT", weekly: [2], startMin: 1110, endMin: 1200 },
  { name: "Build Lab · ENT 595", body: "Studios open, coaches on the floor. Bring the thing you are stuck on; leave with it moving.", place: "Pixel Arcade + Zoom", when: "Thursdays · 6:30 PM PT", weekly: [4], startMin: 1110, endMin: 1200 },
  { name: "Office Hours · Prof. Lucas", body: "Drop in, no appointment. Ventures, grades, or the road ahead.", place: "Faculty Row, Prof. Lucas's office", when: "Mon & Fri · 11:00 AM PT", weekly: [1, 5], startMin: 660, endMin: 720 },
  { name: "AI-U Build Session, Day 1: Architect", body: "USV designs its agentic university: charters, governance, and the front door, with every department at the table.", place: "Franciscan Renewal Center, Lincoln Dr", when: "Wed, Dec 9 · All day", once: [Date.UTC(2026, 11, 9, 17, 0), Date.UTC(2026, 11, 10, 1, 0)] },
  { name: "AI-U Build Session, Day 2: Build", body: "Day two turns the architecture into working agents, live in the room.", place: "Franciscan Renewal Center, Lincoln Dr", when: "Thu, Dec 10 · All day", once: [Date.UTC(2026, 11, 10, 17, 0), Date.UTC(2026, 11, 11, 1, 0)] },
  { name: "Build Your Agent Workshop", body: "The CCOB advisory board and TIGER 21 build their first agents, hands on, in one morning.", place: "Cañon 49, Phoenix", when: "Fri, Dec 11 · 9:00 AM Phoenix", once: [Date.UTC(2026, 11, 11, 16, 0), Date.UTC(2026, 11, 11, 17, 30)] },
  { name: "Founder Defense: packages due", body: "The Founder Defense Package lands by 11:59 PM Pacific: dossier, pitch record, and continuity plan.", place: "The Defense Room", when: "Sun, Dec 20 · Due 11:59 PM PT", once: [Date.UTC(2026, 11, 20, 8, 0), Date.UTC(2026, 11, 21, 7, 59)], due: true },
];
function ptNowParts() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
  const get = (t) => (parts.find((p) => p.type === t) || {}).value;
  const days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return { day: days[get("weekday")], min: (Number(get("hour")) % 24) * 60 + Number(get("minute")) };
}
function evWindow(ev, nowMs) {
  if (ev.once) return { start: ev.once[0], end: ev.once[1] };
  const pt = ptNowParts();
  let best = null;
  ev.weekly.forEach((wd) => {
    const deltaD = (wd - pt.day + 7) % 7;
    let start = nowMs + ((deltaD * 1440 + ev.startMin - pt.min) * 60000);
    if (start + (ev.endMin - ev.startMin) * 60000 <= nowMs) start += 7 * 1440 * 60000;
    if (best === null || start < best) best = start;
  });
  return { start: best, end: best + (ev.endMin - ev.startMin) * 60000 };
}
function fmtIn(ms) {
  const m = Math.max(1, Math.round(ms / 60000));
  if (m < 60) return "in " + m + "m";
  const hh = Math.floor(m / 60), mm = m % 60;
  if (hh < 24) return "in " + hh + "h" + (mm ? " " + mm + "m" : "");
  return "in " + Math.floor(hh / 24) + "d " + (hh % 24) + "h";
}
function renderEvents() {
  const box = $("eventsBoard"); if (!box) return;
  const now = Date.now();
  const rows = CAMPUS_EVENTS.map((ev) => ({ ev, w: evWindow(ev, now) })).filter((r) => r.w.end > now);
  rows.sort((a, b) => ((b.w.start <= now) - (a.w.start <= now)) || (a.w.start - b.w.start));
  box.innerHTML = rows.map(({ ev, w }) => {
    const live = w.start <= now && now < w.end;
    const soon = !live && (w.start - now) < 24 * 3600000;
    const pill = live ? (ev.due ? "Due today" : "Happening now") : soon ? "Starts " + fmtIn(w.start - now) : ev.when;
    const cls = live ? "ev-pill live" : soon ? "ev-pill soon" : "ev-pill";
    return `<div class="event"><span class="${cls}"><span class="ev-dot"></span>${pill}</span><h3>${ev.name}</h3><p>${ev.body}</p><p style="margin-bottom:10px"><b>${ev.place}</b> · ${ev.when}</p><button class="btn small" data-ev-enter type="button">Enter the campus</button></div>`;
  }).join("");
  box.querySelectorAll("[data-ev-enter]").forEach((b) => b.addEventListener("click", () => enterCampus()));
}
renderEvents();
setInterval(renderEvents, 60000);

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
/* Wave C2 (look spec Section 2): LIGHT3 presets. The 3D rig follows the same phase as the 2D layer; threeLoop lerps every value, so a phase change is a slow California shift, never a snap */
const LIGHT3 = {
  morning: { sun: 0xFFE7C4, sunI: 0.80, off: [60, 34, 10], hemi: 0.50, fill: 0.20, ibl: 0.30, sky: 0xB7CFE8, fog: 0xE3E9EF, fogNear: 260, expW: 0.95, expO: 0.78, bloomW: 0.30, bloomO: 0.10, led: 0 },
  midday: { sun: 0xFFF4E4, sunI: 0.88, off: [48, 78, 30], hemi: 0.55, fill: 0.22, ibl: 0.32, sky: 0xA9C3DC, fog: 0xDDE5EC, fogNear: 300, expW: 0.95, expO: 0.78, bloomW: 0.30, bloomO: 0.10, led: 0 },
  golden: { sun: 0xFFB066, sunI: 1.00, off: [-58, 26, 22], hemi: 0.42, fill: 0.14, ibl: 0.30, sky: 0xE8B98A, fog: 0xEBD9BE, fogNear: 260, expW: 0.97, expO: 0.80, bloomW: 0.42, bloomO: 0.16, led: 1.4 },
  evening: { sun: 0x7E97C4, sunI: 0.32, off: [-30, 40, -30], hemi: 0.28, fill: 0.10, ibl: 0.22, sky: 0x2E4470, fog: 0x33477A, fogNear: 260, expW: 0.92, expO: 0.78, bloomW: 0.50, bloomO: 0.22, led: 1.4 },
};
let phase3 = "midday";
let lightMode = "auto", lightIdx = 1;
function applyLight(p) {
  phase3 = p;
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
try { if (sessionStorage.getItem("sw-looked")) gate.hidden = true; } catch (e) {}
/* Wave C1: a guest who clicked "Sign in as faculty" in the Observatory lands back at this gate in Log in mode */
try { if (sessionStorage.getItem("sw-authmode") === "login") { sessionStorage.removeItem("sw-authmode"); gate.hidden = false; setTimeout(() => { try { setAuthMode("login"); } catch (e) {} }, 0); } } catch (e) {}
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
  { name: "Dr. Osei", title: "Faculty, Juries and Defenses", course: "Founder Defense panels", hours: "By appointment, booked through the Defense Clerk", open: false, demo: true,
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
  if (window.__swHallRefresh) { try { window.__swHallRefresh(); } catch (e) {} }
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
    diablo: [{ text: "Safety Check flow v2 is on the rig. Break it before Thursday, please.", meta: "Renata V., Builder" }],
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
      myOffice = { id: row.id, name: row.name, title: row.title || "Faculty, University of Silicon Valley", course: row.course || "Your courses and committee work live here", hours: row.hours || "Set in your profile; students see them on your door", blurb: row.blurb || "This is your real office on Faculty Row, created when you registered. Students who log in see this door.", open: row.is_open !== false, mine: true, ownerId: row.owner,
        pinned: ["Your nameplate, hung by the system when you registered"] };
    } else if (!OFFICES.some((o) => o.name.replace(/^(Prof\.|Dr\.)\s+/i, "").trim().toLowerCase() === row.name.replace(/^(Prof\.|Dr\.)\s+/i, "").trim().toLowerCase())) {
      OFFICES.push({ id: row.id, name: row.name, title: row.title || "Faculty, University of Silicon Valley", course: row.course || "", hours: row.hours || "By appointment", blurb: row.blurb || "A faculty office on Faculty Row.", open: row.is_open !== false, ownerId: row.owner, pinned: [] });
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
    if (myProfile && myProfile.avatar_url) setMyPhoto(myProfile.avatar_url);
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
    initClassrooms();
    renderObservatory();
  })();
}
/* ---------- Real presence: signed-in users see each other ---------- */
let presenceChannel = null, presenceTimer = null;
const remotePeople = {}, seenRemote = {};
function myPresenceState() {
  return { name: you.name, role: you.role || "Student", style: you.style || 0, build: you.build || "male", photo: you.photo || null, mic: !!you.mic, cam: !!you.cam, speaking: !!you.speaking, sit: (typeof IMM !== "undefined" && IMM.sitting) ? 1 : 0, sy: (typeof IMM !== "undefined" && IMM.sitting) ? IMM.sitting.hip : 0, x: Math.round((you.x || 50) * 10) / 10, y: Math.round((you.y || 50) * 10) / 10 };
}
function myPresenceKey() { return currentSession ? currentSession.user.id : rcKey; }
function renderRemote() {
  if (!presenceChannel || (!currentSession && !guestMode)) return;
  const state = presenceChannel.presenceState();
  const live = new Set();
  Object.entries(state).forEach(([key, states]) => {
    if (key === myPresenceKey() || !states.length) return;
    live.add(key);
    const s = states[states.length - 1];
    let p = remotePeople[key];
    if (!p) {
      p = { name: s.name, role: s.role, style: s.style || 0, build: s.build || "male", photo: s.photo || null, mic: s.mic, cam: s.cam, zone: "commons", crew: s.role === "Faculty" ? "Faculty Row" : "Signed-in visitor", work: "A real person, signed in right now" };
      makePersonEl(p, false);
      p.el.classList.add("remote");
      const tag = document.createElement("span"); tag.className = "prole real"; tag.textContent = "Real";
      p.el.querySelector(".avatar-body").before(tag);
      remotePeople[key] = p;
      if (!seenRemote[key]) { seenRemote[key] = true; logEvent(s.name, "walked in (real, signed in)"); }
    }
    p.mic = s.mic; p.cam = s.cam; p.name = s.name;
    if ((s.style || 0) !== (p.style || 0)) { p.style = s.style || 0; p.el.dataset.style = p.style; p.el.querySelector(".avatar-body").innerHTML = avatarHTML(p); }
    p.el.dataset.mic = p.mic ? "1" : ""; p.el.dataset.cam = p.cam ? "1" : ""; p.el.dataset.role = s.role || "";
    if ((s.photo || null) !== (p.photo || null)) { p.photo = s.photo || null; p.el.querySelector(".avatar-body").innerHTML = avatarHTML(p); p.el.dataset.photo = p.photo || ""; }
    if ((s.build || "male") !== (p.build || "male")) { p.build = s.build || "male"; p.el.dataset.build = p.build; p.el.querySelector(".avatar-body").innerHTML = avatarHTML(p); }
    p.speaking = !!s.speaking; p.el.dataset.speaking = p.speaking ? "1" : "";
    p.el.dataset.sit = s.sit ? "1" : ""; p.el.dataset.sitY = s.sy || "";
    p.el.querySelector(".pname").textContent = s.name;
    p.el.style.left = (s.x || 50) + "%"; p.el.style.top = (s.y || 50) + "%";
    refreshBadges(p);
  });
  Object.keys(remotePeople).forEach((key) => {
    if (!live.has(key)) { remotePeople[key].el.remove(); delete remotePeople[key]; }
  });
}
function startPresence() {
  if (!sb || (!currentSession && !guestMode) || presenceChannel) return;
  presenceChannel = sb.channel("campus-floor-v1", { config: { presence: { key: myPresenceKey() } } });
  presenceChannel.on("presence", { event: "sync" }, renderRemote);
  presenceChannel.subscribe(async (status) => {
    if (status === "SUBSCRIBED") {
      await presenceChannel.track(myPresenceState());
      const d = $("sysDot"), t = $("sysText");
      if (d) d.classList.add("live"); if (t) t.textContent = "Campus systems: live (accounts, presence, database connected)";
    }
  });
  presenceTimer = setInterval(() => { if (presenceChannel && (currentSession || guestMode)) presenceChannel.track(myPresenceState()); }, 2500);
}
function stopPresence() {
  if (typeof stopVoice === "function") stopVoice();
  const d = $("sysDot"), t = $("sysText");
  if (d) d.classList.remove("live"); if (t) t.textContent = "Campus systems: signed out";
  if (typeof camStream !== "undefined" && camStream) { camStream.getTracks().forEach((tr) => tr.stop()); camStream = null; const ob = you.el.querySelector(".video-bubble"); if (ob) ob.remove(); you.cam = false; }
  if (presenceTimer) clearInterval(presenceTimer);
  if (presenceChannel && sb) sb.removeChannel(presenceChannel);
  presenceChannel = null;
  Object.values(remotePeople).forEach((p) => p.el.remove());
  Object.keys(remotePeople).forEach((k) => delete remotePeople[k]);
}
/* ---------- Room chat: talk with the people in this room (live only, nothing stored) ---------- */
let rcChannel = null, rcRoom = null;
const rcKey = (() => { try { let k = sessionStorage.getItem("sw-rc-key"); if (!k) { k = "g-" + Math.random().toString(36).slice(2, 10); sessionStorage.setItem("sw-rc-key", k); } return k; } catch (e) { return "g-" + Math.random().toString(36).slice(2, 10); } })();
window.__swHealth = { errors: [], booted: Date.now(), version: "waveA" };
/* Perf wave P12: build failures are loud in the health object, never silent. Catches stay (a dressing failure must never kill the campus), but every one records where it failed */
function swFail(where, e) { try { const H = window.__swHealth; H.errors.push({ m: where + ": " + String((e && e.message) || e || "?"), t: Date.now() }); if (H.errors.length > 50) H.errors.shift(); H["fail:" + where] = String((e && e.message) || e || "?"); console.error("[SW] " + where, e); } catch (err) {} }
window.addEventListener("error", (e) => { try { window.__swHealth.errors.push({ m: String(e.message || e.error || "error"), t: Date.now() }); if (window.__swHealth.errors.length > 50) window.__swHealth.errors.shift(); console.error("[SW]", e.message || e.error); } catch (err) {} });
window.addEventListener("unhandledrejection", (e) => { try { window.__swHealth.errors.push({ m: "rejection: " + String((e.reason && e.reason.message) || e.reason || "?"), t: Date.now() }); console.error("[SW] rejection", e.reason); } catch (err) {} });
function syncGateUI() { const mp = document.getElementById("momentumPanel"); if (mp) mp.hidden = !(typeof currentSession !== "undefined" && currentSession); const og = document.getElementById("obsGrowth"); if (og) og.hidden = !(typeof myProfile !== "undefined" && myProfile && myProfile.role === "Faculty"); }
setInterval(() => { try { syncGateUI(); } catch (err) {} }, 3000);
function escHtml(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function myRoomId() {
  if (IMM.open && IMM.zone) return IMM.zone;
  const z = ZONES.find((zz) => you.x >= zz.x && you.x <= zz.x + zz.w && you.y >= zz.y && you.y <= zz.y + zz.h);
  return z ? z.id : "commons";
}
function roomNameOf(id) { const z = ZONES.find((zz) => zz.id === id) || IMM_ZONES.find((zz) => zz.id === id); return z ? z.name : "The Commons"; }
function rcLine(html, cls) {
  const box = $("rcMsgs"); if (!box) return;
  const d = document.createElement("div"); d.className = cls || "rc-msg"; d.innerHTML = html;
  box.appendChild(d);
  while (box.children.length > 60) box.removeChild(box.firstChild);
  box.scrollTop = box.scrollHeight;
}
function rcRenderRoster() {
  const el = $("rcRoster"); if (!el || !rcChannel) return;
  const st = rcChannel.presenceState();
  const names = [];
  Object.values(st).forEach((arr) => { if (arr && arr.length) names.push(arr[arr.length - 1].name || "Dragon"); });
  const near = new Set();
  Object.values(remotePeople).forEach((p) => {
    const dx = (parseFloat(p.el.style.left) || 50) - (you.x || 50), dy = (parseFloat(p.el.style.top) || 50) - (you.y || 50);
    if (Math.hypot(dx, dy) < 20) near.add(p.name);
  });
  el.innerHTML = names.map((n) => `<span class="rc-chip${near.has(n) ? " near" : ""}">${escHtml(n)}${near.has(n) ? " · near you" : ""}</span>`).join("");
}
function joinRoomChat(room) {
  if (rcChannel && sb) { sb.removeChannel(rcChannel); rcChannel = null; }
  rcRoom = room;
  if ($("rcRoomName")) $("rcRoomName").textContent = roomNameOf(room);
  if ($("rcMsgs")) $("rcMsgs").innerHTML = "";
  rcLine("You are in <b>" + escHtml(roomNameOf(room)) + "</b>. Everyone standing here can hear you.", "rc-sys");
  if (!sb) return;
  const key = currentSession ? currentSession.user.id : rcKey;
  rcChannel = sb.channel("room-chat-" + room, { config: { presence: { key }, broadcast: { self: true } } });
  rcChannel.on("broadcast", { event: "msg" }, (m) => {
    const p = m.payload || {};
    const mine = p.name === you.name;
    rcLine("<b>" + escHtml(p.name || "Dragon") + "</b> " + escHtml(p.text || ""), mine ? "rc-msg mine" : "rc-msg");
  });
  rcChannel.on("presence", { event: "sync" }, rcRenderRoster);
  rcChannel.subscribe(async (status) => { if (status === "SUBSCRIBED") { await rcChannel.track({ name: you.name }); rcRenderRoster(); } });
}
function checkRoomChat() { if (!sb) return; const r = myRoomId(); if (r !== rcRoom) joinRoomChat(r); if (voiceOn && r !== voiceRoom) joinVoiceRoom(r); }
setInterval(checkRoomChat, 1500);
if ($("rcForm")) $("rcForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const inp = $("rcInput"); const text = (inp.value || "").trim();
  if (!text) return;
  if (you.name === "You") { showToast("Use a guest door or sign in first, so the room knows your name."); return; }
  if (!rcChannel) joinRoomChat(myRoomId());
  if (rcChannel) rcChannel.send({ type: "broadcast", event: "msg", payload: { name: you.name, text } });
  inp.value = "";
});
if ($("rcMin")) $("rcMin").addEventListener("click", () => { const b = $("rcBody"); const hide = b.style.display !== "none"; b.style.display = hide ? "none" : ""; $("rcMin").textContent = hide ? "+" : "–"; });

/* ---------- Voice: direct browser-to-browser audio for this room, volume by distance ---------- */
const VOICE_ICE = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }] };
let voiceOn = false, voiceChannel = null, voiceRoom = null, voiceStream = null, voiceCtx = null, voiceVolTimer = null;
const voicePeers = {};
function myVoiceKey() { return currentSession ? currentSession.user.id : rcKey; }
function setMicBtn(on) { const b = $("micBtn"); if (!b) return; b.textContent = "Mic: " + (on ? "On" : "Off"); b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); }
function rcVoiceNote() { const el = $("rcVoice"); if (!el) return; el.textContent = voiceOn ? "Voice is live in " + roomNameOf(voiceRoom || myRoomId()) + ". You hear people at the volume their distance deserves." : "Voice is off. Turn your mic on and the people in this room can hear you."; }
async function toggleVoice() {
  if (voiceOn) { stopVoice(); return; }
  if (you.name === "You") { showToast("Use a guest door or sign in first, so the room knows your name."); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { showToast("This browser cannot open a microphone here. Try Safari or Chrome."); return; }
  try { voiceStream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch (e) { showToast("Microphone did not open. Allow mic access in the browser settings, then try again."); return; }
  voiceOn = true; you.mic = true; setMicBtn(true); refreshBadges(you);
  joinVoiceRoom(myRoomId()); startSpeakingMonitor(); rcVoiceNote();
  voiceVolTimer = setInterval(updateVoiceVolumes, 1200);
  logEvent("You", "turned your mic on: voice is live in this room");
}
function stopVoice() {
  if (!voiceOn && !voiceStream) return;
  voiceOn = false; you.mic = false; you.speaking = false; setMicBtn(false); refreshBadges(you);
  Object.keys(voicePeers).forEach(dropPeer);
  if (voiceChannel && sb) sb.removeChannel(voiceChannel);
  voiceChannel = null; voiceRoom = null;
  if (voiceStream) { voiceStream.getTracks().forEach((t) => t.stop()); voiceStream = null; }
  if (voiceCtx) { voiceCtx.close().catch(() => {}); voiceCtx = null; }
  if (voiceVolTimer) { clearInterval(voiceVolTimer); voiceVolTimer = null; }
  document.querySelectorAll("#voiceAudio audio").forEach((a) => a.remove());
  rcVoiceNote();
}
function joinVoiceRoom(room) {
  if (voiceChannel && sb) { Object.keys(voicePeers).forEach(dropPeer); sb.removeChannel(voiceChannel); voiceChannel = null; }
  voiceRoom = room;
  if (!sb) return;
  voiceChannel = sb.channel("voice-" + room, { config: { presence: { key: myVoiceKey() }, broadcast: { self: false } } });
  voiceChannel.on("presence", { event: "sync" }, syncVoicePeers);
  voiceChannel.on("broadcast", { event: "offer" }, onVoiceOffer);
  voiceChannel.on("broadcast", { event: "answer" }, onVoiceAnswer);
  voiceChannel.on("broadcast", { event: "ice" }, onVoiceIce);
  voiceChannel.subscribe(async (st) => { if (st === "SUBSCRIBED") { await voiceChannel.track({ name: you.name }); syncVoicePeers(); } });
  rcVoiceNote();
}
function syncVoicePeers() {
  if (!voiceChannel || !voiceOn) return;
  const st = voiceChannel.presenceState(); const me = myVoiceKey();
  const keys = Object.keys(st).filter((k) => k !== me);
  keys.forEach((k) => { if (!voicePeers[k] && me > k) callPeer(k, ((st[k] || [])[0] || {}).name); });
  Object.keys(voicePeers).forEach((k) => { if (!keys.includes(k)) dropPeer(k); });
}
function wirePeer(key, pc) {
  pc.onicecandidate = (e) => { if (e.candidate && voiceChannel) voiceChannel.send({ type: "broadcast", event: "ice", payload: { to: key, from: myVoiceKey(), candidate: e.candidate } }); };
  pc.ontrack = (e) => attachRemoteAudio(key, e.streams[0]);
  pc.onconnectionstatechange = () => { if (pc.connectionState === "failed" || pc.connectionState === "closed") dropPeer(key); };
}
function callPeer(key, name) {
  if (!voiceStream) return;
  const pc = new RTCPeerConnection(VOICE_ICE);
  voicePeers[key] = { pc, name: name || "Dragon", audio: null, iceQ: [] };
  voiceStream.getTracks().forEach((t) => pc.addTrack(t, voiceStream));
  wirePeer(key, pc);
  pc.createOffer().then((o) => pc.setLocalDescription(o)).then(() => { if (voiceChannel) voiceChannel.send({ type: "broadcast", event: "offer", payload: { to: key, from: myVoiceKey(), name: you.name, sdp: pc.localDescription } }); }).catch(() => dropPeer(key));
}
async function onVoiceOffer(m) {
  const p = m.payload || {}; if (!voiceOn || p.to !== myVoiceKey()) return;
  let peer = voicePeers[p.from];
  if (!peer) { const pc = new RTCPeerConnection(VOICE_ICE); peer = { pc, name: p.name || "Dragon", audio: null, iceQ: [] }; voicePeers[p.from] = peer; if (voiceStream) voiceStream.getTracks().forEach((t) => pc.addTrack(t, voiceStream)); wirePeer(p.from, pc); }
  try {
    await peer.pc.setRemoteDescription(p.sdp);
    (peer.iceQ || []).splice(0).forEach((cd) => peer.pc.addIceCandidate(cd).catch(() => {}));
    const a = await peer.pc.createAnswer(); await peer.pc.setLocalDescription(a);
    if (voiceChannel) voiceChannel.send({ type: "broadcast", event: "answer", payload: { to: p.from, from: myVoiceKey(), sdp: peer.pc.localDescription } });
  } catch (e) { dropPeer(p.from); }
}
async function onVoiceAnswer(m) {
  const p = m.payload || {}; if (p.to !== myVoiceKey()) return;
  const peer = voicePeers[p.from]; if (!peer) return;
  try { await peer.pc.setRemoteDescription(p.sdp); (peer.iceQ || []).splice(0).forEach((cd) => peer.pc.addIceCandidate(cd).catch(() => {})); } catch (e) {}
}
function onVoiceIce(m) {
  const p = m.payload || {}; if (p.to !== myVoiceKey()) return;
  const peer = voicePeers[p.from]; if (!peer || !p.candidate) return;
  if (peer.pc.remoteDescription) peer.pc.addIceCandidate(p.candidate).catch(() => {}); else (peer.iceQ = peer.iceQ || []).push(p.candidate);
}
function attachRemoteAudio(key, stream) {
  const peer = voicePeers[key]; if (!peer) return;
  let a = peer.audio;
  if (!a) { a = document.createElement("audio"); a.autoplay = true; a.setAttribute("playsinline", ""); $("voiceAudio").appendChild(a); peer.audio = a; }
  a.srcObject = stream; a.play().catch(() => {});
  updateVoiceVolumes();
}
function dropPeer(key) {
  const peer = voicePeers[key]; if (!peer) return;
  try { peer.pc.close(); } catch (e) {}
  if (peer.audio) peer.audio.remove();
  delete voicePeers[key];
}
function updateVoiceVolumes() {
  Object.entries(voicePeers).forEach(([key, peer]) => {
    if (!peer.audio) return;
    const rp = remotePeople[key];
    let v = 0.8;
    if (rp && rp.el) { const dx = (parseFloat(rp.el.style.left) || 50) - (you.x || 50), dy = (parseFloat(rp.el.style.top) || 50) - (you.y || 50); const d = Math.hypot(dx, dy); v = Math.max(0, Math.min(1, 1.15 - d / 55)); }
    peer.audio.volume = v;
  });
}
function startSpeakingMonitor() {
  try {
    voiceCtx = new (window.AudioContext || window.webkitAudioContext)();
    const src = voiceCtx.createMediaStreamSource(voiceStream);
    const an = voiceCtx.createAnalyser(); an.fftSize = 512; src.connect(an);
    const buf = new Uint8Array(an.fftSize);
    const iv = setInterval(() => {
      if (!voiceOn) { clearInterval(iv); return; }
      an.getByteTimeDomainData(buf);
      let sum = 0; for (let i = 0; i < buf.length; i += 4) { const dd = (buf[i] - 128) / 128; sum += dd * dd; }
      const loud = Math.sqrt(sum / (buf.length / 4)) > 0.045;
      if (loud !== !!you.speaking) { you.speaking = loud; refreshBadges(you); }
    }, 180);
  } catch (e) {}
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
      <div class="twin-chips">${["What is the late policy?", "What is due next?", "How should I write my Operating Report?", "What counts as evidence?", "Can I use AI tools?"].map((c) => `<button class="chip" data-twin-chip="${c}" type="button">${c}</button>`).join("")}</div>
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
    ${o.mine && o.id ? `<div class="rd-label">Your office settings</div>
    <form class="board-form" id="officeSettingsForm" style="flex-direction:column;align-items:stretch;gap:8px">
      <input id="osTitle" placeholder="Your title" value="${String(o.title || "").replace(/"/g, "&quot;")}">
      <input id="osCourse" placeholder="Course and work" value="${String(o.course || "").replace(/"/g, "&quot;")}">
      <input id="osHours" placeholder="Office hours, as students see them" value="${String(o.hours || "").replace(/"/g, "&quot;")}">
      <textarea id="osBlurb" placeholder="Welcome note: the first thing a visitor reads in your office">${o.blurb || ""}</textarea>
      <label style="font-size:13.5px;color:var(--muted)">Your door: <select id="osOpen"><option value="true">Open: students can step inside</option><option value="false">Closed: the twin holds the office, meetings by request</option></select></label>
      <button class="btn" type="submit">Save my office</button>
    </form>
    <p style="font-size:12px;color:var(--muted)">This is the first layer of making the office yours: door, hours, welcome note. Decor, colors, furniture, and wall pieces are the next layer.</p>` : ""}
    <div class="rd-label">Twin inbox: questions routed past the twin</div><div id="twinInbox"><p style="font-size:13.5px;color:var(--muted)">Loading...</p></div>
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
    if (!o.mine && sb && currentSession && thread[thread.length - 1].text.includes("past my charter")) {
      const lg = $("chatLog");
      if (lg) { const b = document.createElement("button"); b.className = "btn small route-btn"; b.textContent = "Send this question to " + o.name; b.dataset.routeQ = q; b.dataset.routeOffice = o.name; b.dataset.routeOwner = o.ownerId || ""; lg.appendChild(b); }
    }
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
  const osForm = $("officeSettingsForm");
  if (osForm) {
    $("osOpen").value = String(o.open !== false);
    osForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!sb || !o.id) return;
      const patch = { title: $("osTitle").value.trim(), course: $("osCourse").value.trim(), hours: $("osHours").value.trim(), blurb: $("osBlurb").value.trim(), is_open: $("osOpen").value === "true" };
      const { error } = await sb.from("offices").update(patch).eq("id", o.id);
      if (error) { $("officeMsg").textContent = "The save did not land. Try again in a moment."; return; }
      Object.assign(o, { title: patch.title, course: patch.course, hours: patch.hours, blurb: patch.blurb, open: patch.is_open });
      if (typeof myOffice !== "undefined" && myOffice && myOffice.id === o.id) Object.assign(myOffice, o);
      renderHallway();
      logEvent("You", "updated your office settings");
      renderOfficeDB(o, el);
    });
  }
  wireOfficeBoardNotebook(o, el); loadTwinInbox(o);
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
  colsEl.innerHTML = BOARD_COLS.map(([key, label]) => `<div class="bcol"><h5>${label}</h5>${cards.filter((c) => c.column_key === key).map((c) => `<div class="bcard"><div class="bc-title">${escHtml(c.title)}</div>${c.body ? `<div class="bc-body">${escHtml(c.body)}</div>` : ""}${c.file_url ? `<a class="bc-file" href="${escHtml(c.file_url)}" target="_blank" rel="noopener">Open attachment</a>` : (c.file_name ? `<span class="bc-file">${escHtml(c.file_name)}</span>` : "")}${o.mine && c.id ? `<div class="bc-actions"><button class="mini-btn" data-move="-1" data-card="${c.id}">Move back</button><button class="mini-btn" data-move="1" data-card="${c.id}">Move up</button><button class="mini-btn" data-delcard="${c.id}">Delete</button></div>` : ""}</div>`).join("") || `<p style="font-size:12.5px;color:var(--muted);margin-top:6px">No cards here yet.</p>`}</div>`).join("");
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

/* ---------- Industry Advisors: ten chartered experts ---------- */
const ADVISORS = [
  { id: "andre", name: "Andre", title: "SaaS and B2B Software Advisor", industry: "B2B software", color: "#274690", tagline: "I think in churn, expansion, and the second year of the contract.",
    lens: "Software sold to businesses lives or dies on whether one named human inside the customer feels pain weekly and has budget authority.",
    loves: ["A wedge so narrow it feels embarrassing is usually the right size. One workflow, one team, undeniable relief.", "You are selling to a person with a boss. Anything that makes your champion look good upstairs is a feature.", "Usage inside the account is your sales team. Land small, expand on evidence."],
    traps: ["Building for the demo instead of the renewal. Pilots are easy to win and easier to lose.", "Selling to everyone with a logo. A pipeline of maybes is worse than ten true believers.", "Pricing by your costs. Businesses pay for outcomes and avoided pain, never for your effort."],
    questions: ["Who inside the customer loses sleep over this today, and what is their title?", "What has to be true at renewal time for this to be an easy yes?", "If a big platform copies your best feature next quarter, what is still yours?"],
    tests: ["Get five target users to watch you use your own prototype and narrate their confusion out loud. Fix the top three confusions before writing new code.", "Ask three prospects for a paid pilot with a success metric in writing. A yes with a metric beats twenty enthusiastic maybes."],
    money: "In B2B software the honest models are per-seat, per-team, or per-outcome pricing, usually with an annual contract once trust exists. Your price should track the cost of the pain, and your real revenue event is the renewal, not the signature.",
    customers: "Your first ten customers come from one narrow beachhead: one industry, one company size, one painful workflow. Name ten actual companies, find the human with the pain on LinkedIn, and ask for twenty minutes about their current workaround, not your product.",
    feature: "A feature serves an existing product's roadmap. A business owns a customer relationship and a billing relationship. If your users would shrug and switch to the platform's built-in version, you have a feature. If they would riot, you have a business." },
  { id: "sofia", name: "Sofia", title: "Consumer Products and E-commerce Advisor", industry: "consumer products", color: "#c2452d", tagline: "I think in repeat purchase, shelf presence, and the second order.",
    lens: "Consumer products are a media business wearing a product costume. Attention is the rent; the product has to earn the second purchase.",
    loves: ["A product a customer can photograph and explain in one sentence has distribution built in.", "Unboxing, first use, and the moment of visible result are your real product surface.", "A small obsessed niche beats a large indifferent audience every single time."],
    traps: ["Confusing a launch spike with a business. Day thirty repeat rate is the truth serum.", "Letting paid ads carry a product people do not reorder. You are renting customers at a loss.", "Too many variants too early. Complexity eats margin and confuses the story."],
    questions: ["Why will someone buy the second one, and when?", "What does a customer say to a friend, word for word, when they recommend this?", "What is your contribution margin after shipping, returns, and the platform's cut?"],
    tests: ["Sell twenty units to strangers at full price with zero paid ads, through content and community only. If strangers will not find it, ads will not save it.", "Run a simple reorder test: offer the first twenty buyers a replenishment reminder and count how many actually reorder within your window."],
    money: "Consumer money is margin math: price minus product, packaging, shipping, returns, and acquisition. Subscriptions and bundles raise lifetime value; retail takes its cut later in exchange for discovery. Know your contribution margin per order before you scale anything.",
    customers: "Your first ten customers live where the niche already gathers: a subreddit, a creator's comments, a local community, a marketplace search term. Show up as a person, sell the first units by hand, and interview every buyer about the moment they decided.",
    feature: "A product becomes a brand when customers ask for it by name and buy it again on rhythm. If the purchase is one-and-done and interchangeable, you have a listing, not a business. Repeat behavior is the moat at this scale." },
  { id: "marcus", name: "Marcus", title: "Food and Hospitality Advisor", industry: "food and hospitality", color: "#b97d10", tagline: "I think in covers, ticket averages, and whether Tuesday works.",
    lens: "Hospitality is a game of Tuesdays. Anyone can fill a Saturday; the business is whether the slow nights and the repeat regulars carry the rent.",
    loves: ["A regular is worth twenty first-timers. Design for the person who comes back weekly.", "Constraints are the brand. A short menu done perfectly beats a long menu done adequately.", "The experience before and after the meal, booking, welcome, goodbye, is where loyalty is built."],
    traps: ["Pricing from the menu you want instead of the ticket the neighborhood can sustain weekly.", "Ignoring labor math. A beautiful concept that needs twelve staff on a Tuesday is a hobby.", "Chasing novelty tourists while the neighborhood, your actual annuity, feels uninvited."],
    questions: ["What does your Tuesday look like in month six, in covers and in dollars?", "Who is your regular, and what ritual brings them back?", "What is your prime cost, labor plus food, as a percentage of sales, honestly?"],
    tests: ["Run a one-week pop-up or ghost test at real prices and count repeat faces, not compliments. Compliments are free; second visits are data.", "Cost your three best sellers to the cent, including waste. If the margin is not there at small scale, it will not appear at large scale."],
    money: "Food money is prime cost discipline: food cost plus labor should leave room for rent, and the ticket average times realistic covers is the whole model. Catering, subscriptions, and retail versions of your hits are how small rooms grow beyond their seats.",
    customers: "Your first ten customers are within walking distance. Feed the neighborhood first: the gym, the offices, the school pickup line. Ten regulars who each bring one friend is a marketing department.",
    feature: "A dish is a feature. A place people organize their week around is a business. If removing your concept just sends people to the place next door without a pang, you are a menu item in someone else's evening." },
  { id: "priya", name: "Priya", title: "Health and Wellness Tech Advisor", industry: "health and wellness technology", color: "#0f7a5c", tagline: "I think in adherence, trust, and evidence a clinician would respect.",
    lens: "Health products do not fail on features. They fail on adherence in week three and on trust the first time something feels off.",
    loves: ["Designing for the worst day, not the best. The product that helps at 11 PM on a bad Tuesday wins.", "Outcomes a user can feel and a clinician can verify are the strongest growth loop in this industry.", "Frictionless logging beats beautiful dashboards. Every tap you remove is adherence you buy."],
    traps: ["Making medical claims your evidence cannot carry. Regulators and platforms both notice.", "Confusing downloads with patients. Health is a relationship measured in weeks of use.", "Building for the worried well while ignoring the people with the actual condition and the actual budget."],
    questions: ["What outcome changes, measurably, in thirty days, and who verifies it?", "Why does your user quit in week three, and what exactly happens in your product that day?", "Who pays: the user, an employer, a clinic, or an insurer, and what proof do they demand?"],
    tests: ["Recruit five users with the real condition and watch day one, day seven, and day twenty-one usage without coaching. Adherence curves do not lie.", "Draft your boldest marketing claim, then write the evidence paragraph under it. If the paragraph is thin, shrink the claim now."],
    money: "Health money flows from whoever carries the cost of the problem: employers buying fewer sick days, clinics buying adherence, insurers buying avoided claims, or users buying outcomes they can feel. Subscriptions work when the outcome renews monthly too.",
    customers: "Your first ten users come from condition communities, clinic waiting rooms (with permission), and practitioner referrals. Trust transfers person to person in health faster than any ad. Earn ten believers with real outcomes and they will bring the next hundred.",
    feature: "A tracker is a feature. A program that changes an outcome and can prove it is a business. If a platform's built-in health app absorbs your function without users noticing a loss, you were a feature." },
  { id: "daniel", name: "Daniel", title: "Fintech and Payments Advisor", industry: "financial technology", color: "#33546d", tagline: "I think in trust, float, and the regulator reading over your shoulder.",
    lens: "Money is the most conservative product on earth. People forgive a broken game; they never forgive a missing dollar.",
    loves: ["Boring reliability is a brand. Every on-time, to-the-cent transaction is marketing.", "A narrow wedge inside an existing money flow beats a grand plan to replace the bank.", "Transparent pricing people can explain to their spouse is a growth strategy in this industry."],
    traps: ["Treating compliance as a later problem. In fintech, later is spelled shutdown.", "Growth that outruns your fraud controls. The first chargeback wave teaches expensive lessons.", "Revenue that depends on customers misunderstanding fees. It works until it is the only thing people know about you."],
    questions: ["Whose money are you touching, under whose license, and what happens on your worst day?", "What does one fraudulent or angry customer cost you, end to end?", "Why will a customer trust you with the second transaction, not just the first?"],
    tests: ["Run your flow with ten users moving small real amounts and watch every support question. Each question is a trust leak; plug them in order.", "Write your own shutdown letter: if you closed in ninety days, how does every customer get every cent back? If you cannot write it, you are not ready to scale."],
    money: "Fintech money is interchange, subscription for premium tiers, float where legal, and take-rates on flows you genuinely improve. The model must survive compliance costs, fraud losses, and support, all of which are real line items from day one.",
    customers: "Your first ten customers come from one community with one shared money pain: freelancers invoicing, creators getting paid, landlords collecting. Serve one flow perfectly for people who talk to each other, and let trust compound.",
    feature: "A nicer interface on someone else's rails is a feature until you own the relationship, the data, and the risk decisions. Businesses in this space own a moment of trust that customers would not hand to a stranger." },
  { id: "kenji", name: "Kenji", title: "Games and Interactive Media Advisor", industry: "games and interactive media", color: "#7c3aed", tagline: "I think in the first sixty seconds, the loop, and day-seven retention.",
    lens: "A game is a promise renewed every session. The first sixty seconds decide whether there is a second session.",
    loves: ["A core loop a player can feel in their hands in under a minute is worth more than a year of content.", "Watching a stranger play silently teaches more than a hundred survey answers.", "A small game finished beats a big game imagined. Scope is a creative decision."],
    traps: ["Building the tenth system before the first loop is fun. Content cannot rescue a dull core.", "Copying a hit's surface instead of its underlying fantasy. Players smell the difference.", "Monetizing before retention. Selling harder to players who are leaving is a leak, not a model."],
    questions: ["What does the player do in the first sixty seconds, and why is it fun by second thirty?", "What brings a player back on day seven: a goal, a friend, or a habit?", "What is your game in one sentence a player would text to a friend?"],
    tests: ["Put the build in front of five strangers, say nothing, and time how long before each understands the goal. Fix everything that takes over a minute.", "Cut one planned feature completely and see if the game gets better. It usually does; ship the tighter game."],
    money: "Games money is retention times monetization: cosmetics, passes, expansions, and content that respects the player. Premium pricing still works for distinctive work. The unforgivable sin is charging in ways that make players feel tricked.",
    customers: "Your first players live in the genre's Discords, subreddits, and itch.io pages. Post devlogs, run tiny playtests, and treat every early player like a co-developer. Ten players who finish your demo and ask for more are worth more than a thousand wishlist ghosts.",
    feature: "A mechanic is a feature. A world players return to, talk about, and make their own is a business. If your game is one clever system with nothing around it, a bigger studio will ship it as an update." },
  { id: "grace", name: "Grace", title: "Education and Social Impact Advisor", industry: "education and social impact", color: "#a03d63", tagline: "I think in outcomes a funder can verify and a learner can feel.",
    lens: "Impact work runs on two currencies that must agree: outcomes you can prove and stories a human can feel. Either one alone eventually fails.",
    loves: ["Defining the outcome in the learner's life, not in your program's activities, changes every decision for the better.", "A small cohort with deep results is a stronger funding story than a huge cohort with shallow ones.", "Designing with the community in the room from day one is both ethics and strategy."],
    traps: ["Counting participation as impact. Funders eventually ask what changed, and attendance is not change.", "Building for the grant cycle instead of the learner. The money renews when the outcomes do.", "Technology that routes around teachers and mentors. The human relationship is the intervention; tech is the amplifier."],
    questions: ["What is observably different in a learner's life ninety days later?", "Who pays, and what evidence do they need at renewal time?", "What do the people you serve say the problem is, in their own words?"],
    tests: ["Run a ten-person pilot with a before-and-after measure you did not invent the night before. Report the honest numbers, including the misses.", "Interview five people you aim to serve and ask what they already tried. Your real competitors are their current workarounds."],
    money: "Impact money is a braid: institutions paying for outcomes, philanthropy funding the frontier, and sometimes learners paying for transformation they can feel. Each strand wants different evidence. Price and report accordingly, and never let one strand's metrics distort the mission.",
    customers: "Your first ten are a founding cohort, recruited through one trusted community partner. Their results, told in their words, are your entire early marketing and fundraising engine.",
    feature: "A workshop is a feature. A pathway that changes trajectories and can show the receipts is a business. If your impact disappears when you leave the room, you built an event, not an institution." },
  { id: "victor", name: "Victor", title: "Hardware and Deep Tech Advisor", industry: "hardware and deep technology", color: "#4a4e69", tagline: "I think in bill of materials, iteration cycles, and physics that does not negotiate.",
    lens: "Hardware forgives nothing. Every decision is a tooling cost, a lead time, and a warehouse, so the discipline is deciding slowly and prototyping brutally fast.",
    loves: ["A founder who has touched the problem physically, torn down the incumbents, and knows where the bodies are buried.", "Designing for manufacture from the second prototype. The best lab demo that cannot be built a thousand times is art.", "A waitlist of people who have paid a deposit. Opinions are free; deposits are data."],
    traps: ["Underpricing the unglamorous: certification, returns, warranty, spare parts. They are the business.", "Freezing the design around a component with a forty-week lead time and no second source.", "Crowdfunding as a business model. It is a preorder event with an audience attached, and the audience leaves."],
    questions: ["What is your fully loaded unit cost at one hundred units and at ten thousand, including returns?", "Which single component can kill your schedule, and what is your second source?", "What does the tenth iteration fix that the first cannot, and who pays for the nine in between?"],
    tests: ["Get ten deposits, not emails, at your real target price. A deposit is the only market research hardware respects.", "Build the ugly version with off-the-shelf parts and put it in a real user's environment for a week. Physics and users will grade it honestly."],
    money: "Hardware money is margin after everything: bill of materials, assembly, freight, certification, channel cut, returns, and warranty. Software and service layers on top are where the durable margin lives, which is why the best hardware companies sell an ongoing relationship, not a box.",
    customers: "Your first ten customers are lead users with the problem at its most painful, often professionals who will tolerate rough edges for capability. They become your test lab, your references, and your harshest honest critics.",
    feature: "A clever device is a feature of a future platform until you own the service, the data, and the replacement cycle. Ask what the customer relationship looks like in year three; if there is none, you are selling a gadget." },
  { id: "nadia", name: "Nadia", title: "AI and Data Products Advisor", industry: "AI and data products", color: "#0e7490", tagline: "I think in moats, evals, and what the model cannot do for your competitor.",
    lens: "In AI products the model is the commodity and everything around it is the company: the data, the workflow, the trust, and the evaluation discipline.",
    loves: ["A product that gets better with every customer because the data compounds in a way competitors cannot copy.", "Evaluation as a habit, not a launch event. Teams that measure failure modes weekly ship calmer products.", "Narrow, verifiable promises. The AI product that does one thing provably beats the one that claims everything."],
    traps: ["Wrapping a foundation model and calling the wrapper a moat. Your competitor rents the same model tonight.", "Demo-driven development. A cherry-picked demo hides the failure rate your customers will meet on day one.", "Ignoring the human in the loop. In high-stakes work, the product is the partnership between the model and the person's judgment."],
    questions: ["What do you own that the model provider cannot ship next quarter: data, distribution, workflow, or trust?", "What is your product's failure rate on real customer inputs, and how do you know?", "When the AI is wrong, what does your user experience do in the first five seconds?"],
    tests: ["Run fifty real, messy customer inputs through your product and grade every output by hand. Your failure taxonomy from those fifty is your roadmap.", "Remove the AI from your pitch and describe the value. If the sentence collapses, your moat is a rental."],
    money: "AI products price on value and verification: per seat for copilots, per outcome for agents, per volume for infrastructure, with premium tiers for auditability and control. Your costs include inference, evaluation, and the humans who handle the edge cases; price for all three.",
    customers: "Your first ten customers are teams with one painful, measurable workflow and data they will let you learn from. Win them with a narrow promise kept perfectly, instrument everything, and let their results sell the eleventh.",
    feature: "If swapping in a competitor's model changes nothing for your customer, you are a feature of the model. A business owns the workflow, the proprietary feedback data, and the trust that makes customers let it act." },
  { id: "rachel", name: "Rachel", title: "Real Estate and PropTech Advisor", industry: "real estate and property technology", color: "#5b7553", tagline: "I think in transactions, trust between strangers, and local density.",
    lens: "Real estate is local, lumpy, and built on trust between people who will meet again. Density in one market beats presence in ten.",
    loves: ["Winning one neighborhood completely before touching the next. Local density is the whole game.", "Products that make an existing professional look better beat products that promise to replace them.", "Revenue tied to the transaction, so your success is visibly the customer's success."],
    traps: ["Launching in five cities at once. You will be thin everywhere and trusted nowhere.", "Ignoring the regulatory and licensing layer until a letter arrives. It always arrives.", "Assuming the incumbent's process is stupid. It usually encodes a scar you have not earned yet."],
    questions: ["In your first market, what does winning look like in one zip code, in numbers?", "Who trusts you with the largest purchase of a customer's life, and why?", "What happens to your business in a down market, honestly?"],
    tests: ["Close ten real transactions by hand, concierge style, before automating anything. The manual version teaches you what the product actually is.", "Get five local professionals to refer one client each. Referrals are the trust metric that matters in this industry."],
    money: "PropTech money is take-rates on transactions, subscriptions for professionals whose income you raise, and data products once density gives you a view nobody else has. Price against the value of one closed deal and you will never lack for a story.",
    customers: "Your first ten customers come from one market and one niche: one brokerage, one property manager, one investor circle. Serve them in person, learn the local rituals, and let reputation do the expanding.",
    feature: "A prettier listing page is a feature. Owning the local relationship graph, the transaction flow, and the trust record is a business. If a portal can absorb your function in a release note, it will." },
];
const ADV_SIGNALS = [
  { keys: ["subscription", "subscribe", "monthly fee", "per month"], line: "You mentioned a subscription shape. Then your real product is retention: month two matters more than launch day, and churn is your true competitor." },
  { keys: ["marketplace", "two-sided", "platform where"], line: "You described a marketplace. That is two businesses wearing one coat: tell me which side you serve first, which side pays, and how the first side shows up before the second exists." },
  { keys: [" app ", "app.", "mobile app", "an app"], line: "An app is not a distribution strategy. Nobody wakes up searching for you. Name the channel that puts this in front of people in week one." },
  { keys: [" ai ", "artificial intelligence", " ai", "agent", "llm"], line: "You are building with AI. If your edge is a model you rent, your edge is rented. The moat has to be data, workflow, or trust that you own." },
  { keys: ["free", "no charge", "doesn't pay", "do not pay"], line: "Free is a pricing decision, not a business model. Somewhere a specific person pays for a specific reason. Find that sentence and say it out loud." },
  { keys: ["student", "campus", "college", "school"], line: "A campus is a beachhead, not a market. It is a fine place to win your first hundred believers and a dangerous place to mistake for the world." },
];
const advThreads = {};
let currentAdvisor = null;
function hashStr(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
function advPick(arr, seed) { return arr[seed % arr.length]; }
function advisorReply(a, q) {
  const ql = " " + q.toLowerCase() + " ";
  if (/make money|revenue|monet|pricing|price it|charge/.test(ql)) return a.money + "\n\nAnd the question under the question: " + advPick(a.questions, hashStr(ql) >> 2);
  if (/first (ten|10)|first customers|find customers|get customers|early customers/.test(ql)) return a.customers;
  if (/kill|fail|risk|go wrong|biggest danger/.test(ql)) return "Three honest dangers in " + a.industry + ":\n\n" + a.traps.map((t, i) => (i + 1) + ". " + t).join("\n\n") + "\n\nThe one I would lose sleep over is the first. Tell me how you are testing it this month, not this year.";
  if (/feature or a business|feature\?|just a feature/.test(ql)) return a.feature;
  const seed = hashStr(ql);
  const sig = ADV_SIGNALS.filter((s) => s.keys.some((k) => ql.includes(k))).slice(0, 2);
  const parts = [
    "Here is how this lands in " + a.industry + ". " + a.lens,
    "**What I like:** " + advPick(a.loves, seed),
  ];
  sig.forEach((s) => parts.push("**From the field:** " + s.line));
  parts.push("**The hard question:** " + advPick(a.questions, seed >> 3));
  parts.push("**The trap I watch founders hit:** " + advPick(a.traps, seed >> 5));
  parts.push("**Your seven-day test:** " + advPick(a.tests, seed >> 7));
  parts.push("Run that test and bring me the result, and we will talk like operators. My charter, stated plainly: I am a synthetic advisor built on this industry's public practice, not the real thing, and final judgment belongs to the humans in this building.");
  return parts.join("\n\n");
}
function advBubble(text) {
  const safe = text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return safe.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n\n/g, "<br><br>").replace(/\n/g, "<br>");
}
function renderAdvisors() {
  const grid = $("advGrid"); if (!grid) return;
  grid.innerHTML = ADVISORS.map((a) => `<button class="adv-card${currentAdvisor && currentAdvisor.id === a.id ? " selected" : ""}" data-adv="${a.id}"><div class="adv-face" style="background:${a.color}">${a.name[0]}</div><div class="adv-name">${a.name}</div><div class="adv-title">${a.title}</div><div class="adv-tag">${a.tagline}</div></button>`).join("");
  grid.querySelectorAll("[data-adv]").forEach((b) => b.addEventListener("click", () => selectAdvisor(ADVISORS.find((x) => x.id === b.dataset.adv))));
}
function selectAdvisor(a) {
  currentAdvisor = a;
  renderAdvisors();
  if (!advThreads[a.id]) advThreads[a.id] = [{ from: "twin", text: "I am " + a.name + ", chartered on the public practice of " + a.industry + ". " + a.tagline + " Describe your venture in a few honest sentences and I will pressure-test it the way this industry actually does. Or use a chip below." }];
  const thread = advThreads[a.id];
  $("advDetail").innerHTML = `<div class="twin-box">
      <div class="twin-head"><div class="twin-face" style="background:${a.color};color:#fff">${a.name[0]}</div>
        <div><div class="twin-name">${a.name}, ${a.title}</div><div class="twin-duty">Synthetic advisor. Chartered on industry practice; judgment stays human.</div></div></div>
      <div class="chat-log" id="advLog">${thread.map((m) => `<div class="bubble ${m.from}">${m.from === "twin" ? advBubble(m.text) : m.text}</div>`).join("")}</div>
      <div class="twin-chips">
        <button class="chip" data-adv-chip="Pressure-test my idea" type="button">Pressure-test my idea</button>
        <button class="chip" data-adv-chip="What would kill this?" type="button">What would kill this?</button>
        <button class="chip" data-adv-chip="How does this make money?" type="button">How does this make money?</button>
        <button class="chip" data-adv-chip="Who are my first 10 customers?" type="button">First 10 customers</button>
        <button class="chip" data-adv-chip="Is this a business or a feature?" type="button">Business or feature?</button>
      </div>
      <form class="chat-form" id="advForm"><input id="advInput" placeholder="Describe your venture for ${a.name}..." autocomplete="off"><button class="btn" type="submit">Ask</button></form>
    </div>`;
  const log = $("advLog"); if (log) log.scrollTop = log.scrollHeight;
  $("advForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = $("advInput").value.trim(); if (!q) return;
    thread.push({ from: "student", text: q });
    thread.push({ from: "twin", text: "One moment." });
    selectAdvisorRenderLog(a);
    let answer = null;
    try {
      const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 15000);
      const resp = await fetch("/api/twin", { method: "POST", headers: { "content-type": "application/json" }, signal: ctrl.signal,
        body: JSON.stringify({ office: { name: a.name + ", " + a.title, expertise: a.industry + ". " + a.lens, style: a.tagline, latePolicy: "Not applicable; this is a venture advisor, not a course twin.", grading: "Not applicable." }, question: q, history: thread.slice(0, -2) }) });
      clearTimeout(to);
      if (resp.ok) { const j = await resp.json(); answer = j.answer; }
    } catch (err) { answer = null; }
    thread[thread.length - 1].text = answer || advisorReply(a, q);
    selectAdvisorRenderLog(a);
    logEvent("You", "took a venture to " + a.name + " with the Industry Advisors");
  });
  document.querySelectorAll("[data-adv-chip]").forEach((chip) => chip.addEventListener("click", () => {
    const input = $("advInput"); if (input) { input.value = chip.dataset.advChip; $("advForm").requestSubmit(); }
  }));
}
function selectAdvisorRenderLog(a) {
  const thread = advThreads[a.id];
  const log = $("advLog"); if (!log) return;
  log.innerHTML = thread.map((m) => `<div class="bubble ${m.from}">${m.from === "twin" ? advBubble(m.text) : m.text}</div>`).join("");
  log.scrollTop = log.scrollHeight;
}
renderAdvisors();

/* ---------- Classrooms: themed rooms, live seats, instructor screen ---------- */
const CLASSROOMS = [
  { id: "mission", name: "Mission Control", course: "ENT 595", theme: "Space tech", accent: "#274690", desc: "Built like a flight control room: calm, focused, every seat facing the big board. For deep work, demos, and classes that run on telemetry and clear comms." },
  { id: "arcade", name: "Pixel Arcade", theme: "Game development", accent: "#7c3aed", desc: "Built like the game labs downstairs at 90 E. Tasman: playtest energy, builds on the big screen, and a room that expects you to ship something playable." },
];
const ROWS = ["A", "B", "C", "D"], PER_ROW = 6;
let classState = {}, classChannels = {}, mySeats = {}, stageState = {}, currentClass = "mission", classroomsReady = false, classPosts = {};
function youtubeId(url) {
  if (!url) return null;
  const m = String(url).match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : null;
}
async function initClassrooms() {
  renderClassroom();
  if (!sb || !currentSession || classroomsReady) return;
  classroomsReady = true;
  const { data } = await sb.from("classroom_state").select("*");
  (data || []).forEach((r) => { classState[r.classroom_id] = r; });
  const postsRes = await sb.from("resources").select("*").in("office_name", ["classroom:mission", "classroom:arcade"]).order("created_at", { ascending: false });
  (postsRes.data || []).forEach((r) => { const cid = String(r.office_name).replace("classroom:", ""); (classPosts[cid] = classPosts[cid] || []).push(r); });
  renderClassroom();
  try {
    sb.channel("classroom-state-rt").on("postgres_changes", { event: "UPDATE", schema: "public", table: "classroom_state" }, (p) => { classState[p.new.classroom_id] = p.new; renderClassroom(); }).subscribe();
  } catch (e) {}
  CLASSROOMS.forEach((c) => {
    const ch = sb.channel("classroom-" + c.id, { config: { presence: { key: currentSession.user.id } } });
    ch.on("presence", { event: "sync" }, () => renderClassroom());
    ch.subscribe(async (st) => { if (st === "SUBSCRIBED") await trackClass(c); });
    classChannels[c.id] = ch;
  });
  renderClassroom();
}
async function trackClass(c) {
  const ch = classChannels[c.id]; if (!ch) return;
  try { await ch.track({ name: you.name, seat: mySeats[c.id] || null, stage: !!stageState[c.id], role: myProfile ? myProfile.role : "Student" }); } catch (e) {}
}
function classOccupancy(c) {
  const ch = classChannels[c.id]; const occ = {};
  if (!ch) return occ;
  const st = ch.presenceState();
  Object.entries(st).forEach(([k, arr]) => {
    const m = arr && arr[0]; if (!m) return;
    if (m.seat) occ[m.seat] = { name: m.name, key: k };
    if (m.stage) occ.__stage = { name: m.name, key: k };
  });
  return occ;
}
function renderClassroom() {
  const tabs = $("classTabs"), view = $("classView");
  if (!tabs || !view) return;
  const keepDraft = {}; ["postKind","postTitle","postLink","postBody","screenTitle","screenUrl"].forEach((fid) => { const fel = document.getElementById(fid); if (fel && fel.value) keepDraft[fid] = fel.value; });
  tabs.innerHTML = CLASSROOMS.map((c) => `<button class="class-tab${currentClass === c.id ? " active" : ""}" data-class="${c.id}" type="button">${c.name}${c.course ? " · " + c.course : ""} · ${c.theme}</button>`).join("");
  tabs.querySelectorAll("[data-class]").forEach((b) => b.addEventListener("click", () => { currentClass = b.dataset.class; renderClassroom(); }));
  const c = CLASSROOMS.find((x) => x.id === currentClass);
  const st = classState[c.id] || {};
  const occ = classOccupancy(c);
  const signedIn = !!(sb && currentSession);
  const isFaculty = myProfile && myProfile.role === "Faculty";
  const vid = youtubeId(st.screen_url);
  const mySeat = mySeats[c.id];
  const posts = (classPosts[c.id] || []).slice().sort((x, y) => ((x.type === "Syllabus" ? 0 : 1) - (y.type === "Syllabus" ? 0 : 1)) || (String(y.created_at).localeCompare(String(x.created_at))));
  const boardHtml = posts.length ? posts.map((p) => `<div class="board-post" style="border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:8px;background:rgba(255,255,255,0.03)">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span style="font-size:10.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;padding:2px 8px;border-radius:99px;background:${p.type === "Syllabus" ? "#f26522" : p.type === "Lecture" ? "#274690" : "#2e7d4f"};color:#fff">${escHtml(p.type || "Post")}</span><strong style="font-size:14.5px">${escHtml(p.title)}</strong><span style="font-size:11.5px;color:var(--muted);margin-left:auto">${String(p.created_at || "").slice(0, 10)}</span>${currentSession && p.owner === currentSession.user.id ? `<button class="btn small" data-delpost="${p.id}" type="button">Remove</button>` : ""}</div>
      ${p.note ? `<p style="font-size:13.5px;line-height:1.55;margin-top:6px">${escHtml(p.note).replace(/\n/g, "<br>")}</p>` : ""}
      ${p.file_url ? (String(p.file_url).indexOf("file:") === 0 ? `<p style="margin-top:6px"><button class="btn small" data-classfile="${escHtml(String(p.file_url).slice(5))}" type="button">Download the file</button></p>` : `<p style="margin-top:6px"><a href="${escHtml(p.file_url)}" target="_blank" rel="noopener" style="color:#8ab4ff;font-size:13px">Open the link</a></p>`) : ""}
    </div>`).join("") : `<p style="font-size:13px;color:var(--muted);line-height:1.6">${signedIn ? "Nothing on the board yet. This is where the syllabus, lecture notes, and hints for this class will appear." : "Sign in to see this class board: the syllabus, lectures, and hints from the instructor."}</p>`;
  const stage = occ.__stage;
  const seatsHtml = ROWS.map((r) => `<div class="seat-row">${Array.from({ length: PER_ROW }, (_, i) => {
    const id = r + (i + 1);
    const who = occ[id];
    const mine = mySeat === id;
    if (who && !mine) return `<button class="seat taken" disabled><span class="seat-who">${who.name}</span>${id}</button>`;
    return `<button class="seat${mine ? " mine" : ""}" data-seat="${id}" ${signedIn ? "" : "disabled"}>${mine ? '<span class="seat-who">You</span>' : ""}${id}</button>`;
  }).join("")}</div>`).join("");
  view.innerHTML = `
    <p style="font-size:14px;color:var(--muted);line-height:1.6">${c.desc}</p>
    <div class="class-screen" style="margin-top:12px">
      <div class="screen-frame">${vid ? `<iframe src="https://www.youtube.com/embed/${vid}" title="${st.screen_title || "Class video"}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>` : `<div class="screen-idle"><div class="si-title">${st.screen_title || c.name + ": the screen is dark"}</div><div class="si-sub">When the instructor puts a video on this screen, it plays here for every seat at once. Faculty: use the controls below the stage.</div></div>`}</div>
      <div class="stage-strip">
        <span class="stage-who">${stage ? "On stage: " + stage.name + (stageState[c.id] ? " (you)" : "") : "The stage is open."}</span>
        ${isFaculty ? `<button class="btn small" id="stageBtn" type="button">${stageState[c.id] ? "Leave the stage" : "Take the stage"}</button>` : `<span style="color:#9fb2cc">Faculty take the stage; students take a seat.</span>`}
      </div>
      ${isFaculty ? `<form class="screen-form" id="screenForm"><input id="screenTitle" placeholder="Video title, e.g. Week 5 kickoff" value="${(st.screen_title || "").replace(/"/g, "&quot;")}"><input id="screenUrl" placeholder="YouTube link" value="${(st.screen_url || "").replace(/"/g, "&quot;")}"><button class="btn" type="submit">Put it on the screen</button></form>` : ""}
    </div>
    <div class="sec-label">Class board: the syllabus, lectures, and hints live here</div>
    <div class="class-board">${boardHtml}</div>
    ${isFaculty ? `<form class="screen-form" id="postForm" style="flex-wrap:wrap"><select id="postKind" style="flex:0 0 118px"><option>Syllabus</option><option>Lecture</option><option>Hint</option></select><input id="postTitle" placeholder="Title, e.g. Week 5: Reading the market" style="flex:1 1 200px"><input id="postLink" placeholder="Optional link (slides, doc, video)" style="flex:1 1 200px"><textarea id="postBody" placeholder="The post itself: what to read, what to watch, the hint that saves an hour." rows="3" style="flex:1 1 100%"></textarea><button class="btn" type="submit">Post to the board</button></form>` : ""}
    <div class="sec-label">${signedIn ? (mySeat ? "You are in seat " + mySeat + ". Tap it again to stand up." : "Pick your seat") : "Sign in to take a seat"}</div>
    <div class="seat-grid">${seatsHtml}</div>
    <p style="font-size:12.5px;color:var(--muted);margin-top:10px">Seats are live presence: they free up when a classmate leaves. Screen sharing from the stage arrives with the streaming layer; the stage, seats, and big screen are ready for it.</p>`;
  view.querySelectorAll("[data-seat]").forEach((b) => b.addEventListener("click", async () => {
    const id = b.dataset.seat;
    mySeats[c.id] = mySeats[c.id] === id ? null : id;
    await trackClass(c);
    if (mySeats[c.id]) { logEvent("You", "took seat " + id + " in " + c.name); showToast("Seat " + id + " in " + c.name + " is yours. The screen is at the front."); }
    renderClassroom();
  }));
  const stageBtn = $("stageBtn");
  if (stageBtn) stageBtn.addEventListener("click", async () => {
    stageState[c.id] = !stageState[c.id];
    await trackClass(c);
    logEvent("You", stageState[c.id] ? "took the stage in " + c.name : "left the stage in " + c.name);
    renderClassroom();
  });
  const screenForm = $("screenForm");
  if (screenForm) screenForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!sb || !currentSession) return;
    const upd = await sb.from("classroom_state").update({ screen_title: $("screenTitle").value.trim(), screen_url: $("screenUrl").value.trim(), set_by: currentSession.user.id, updated_at: new Date().toISOString() }).eq("classroom_id", c.id);
    if (!upd.error) { classState[c.id] = { ...classState[c.id], screen_title: $("screenTitle").value.trim(), screen_url: $("screenUrl").value.trim() }; showToast("On the screen in " + c.name + " for every seat."); logEvent("You", "put a video on the screen in " + c.name); }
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
    if (!ins.error && ins.data) { (classPosts[c.id] = classPosts[c.id] || []).unshift(ins.data); showToast("Posted to the " + c.name + " board."); logEvent("You", "posted " + row.type + " to the " + c.name + " board"); }
    else showToast("That post did not save. Try again.");
    renderClassroom();
  });
  view.querySelectorAll("[data-classfile]").forEach((b) => b.addEventListener("click", async () => {
    const name = b.dataset.classfile;
    try { await ensureMaterials(); } catch (e) { console.error("[SW] materials lazy load", e); }
    const b64 = window.CLASS_FILES && window.CLASS_FILES[name];
    if (!b64) { showToast("That file is not on the shelf yet."); return; }
    const bin = atob(b64); const buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([buf], { type: "application/pdf" }));
    const aEl = document.createElement("a"); aEl.href = url; aEl.download = name; aEl.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }));
  view.querySelectorAll("[data-delpost]").forEach((b) => b.addEventListener("click", async () => {
    const id = b.dataset.delpost;
    await sb.from("resources").delete().eq("id", id);
    classPosts[c.id] = (classPosts[c.id] || []).filter((p) => p.id !== id);
    renderClassroom();
  }));
  Object.entries(keepDraft).forEach(([fid, val]) => { const fel = document.getElementById(fid); if (fel && !fel.value) fel.value = val; });
}
renderClassroom();

/* ---------- The Observatory (leadership view) ---------- */
/* Wave C1 (UX audit F1): the Observatory locked state explains itself and offers the key */
function obsLockedHTML(note) {
  return '<div class="obs-locked-state"><p class="obs-locked">The Observatory is the leadership view over the whole campus: who is here, what moved today, and every human request still waiting, each with a clock on it. ' + note + '</p><button class="btn primary" id="obsSignIn" type="button">Sign in as faculty</button></div>';
}
document.addEventListener("click", (e) => {
  if (!e.target || e.target.id !== "obsSignIn") return;
  while (IMM.stack.length) closeSheet();
  if (IMM.open) exitCampus();
  if (guestMode) { try { sessionStorage.setItem("sw-authmode", "login"); } catch (err) {} location.reload(); return; }
  if (currentSession) { showToast("The Observatory opens with a faculty or staff account. Sign out, then sign back in as faculty."); return; }
  gate.hidden = false;
  setAuthMode("login");
  window.scrollTo({ top: 0, behavior: "smooth" });
});
async function renderObservatory() {
  const box = $("obsBody"); if (!box) return;
  if (!sb || !currentSession) { box.innerHTML = obsLockedHTML("It opens with a faculty or staff account."); return; }
  if (!myProfile || myProfile.role !== "Faculty") { box.innerHTML = obsLockedHTML("Your account is signed in as a student or guest, and the rest of your campus is fully open below."); return; }
  const today = localDay();
  const since = localDay(new Date(Date.now() - 29 * 864e5));
  const [act, pts, notesRes, meets] = await Promise.all([
    sb.from("user_activity").select("user_id,day").gte("day", since),
    sb.from("points_events").select("points,action").eq("day", today),
    sb.from("notes").select("id", { count: "exact", head: true }).gte("created_at", today + "T00:00:00"),
    sb.from("meeting_requests").select("requester_name,topic,office_name,created_at").eq("status", "open").order("created_at", { ascending: true }).limit(6),
  ]);
  const rows = act.data || [];
  const checkins = new Set(rows.filter((r) => r.day === today).map((r) => r.user_id)).size;
  const sparks = (pts.data || []).reduce((a, r) => a + r.points, 0);
  const sessions = (pts.data || []).filter((r) => r.action === "session").length;
  const byUser = {};
  rows.forEach((r) => { (byUser[r.user_id] = byUser[r.user_id] || []).push(r.day); });
  const ids = Object.keys(byUser);
  let leaders = [];
  if (ids.length) {
    const profs = await sb.from("profiles").select("id,display_name").in("id", ids);
    const names = {}; (profs.data || []).forEach((p) => { names[p.id] = p.display_name; });
    leaders = ids.map((id) => ({ name: names[id] || "A Dragon", streak: computeStreaks(byUser[id]).streak })).filter((x) => x.streak > 0).sort((a, b) => b.streak - a.streak).slice(0, 3);
  }
  const onFloor = document.querySelectorAll(".person.remote").length + 1;
  const queue = meets.data || [];
  box.innerHTML = `<div class="stat-grid">
      <div class="stat-card"><div class="stat-num">${onFloor}</div><div class="stat-label">Real people on the floor now</div></div>
      <div class="stat-card"><div class="stat-num">${checkins}</div><div class="stat-label">Check-ins today</div></div>
      <div class="stat-card"><div class="stat-num">${sparks}</div><div class="stat-label">Sparks awarded today</div></div>
      <div class="stat-card"><div class="stat-num">${sessions}</div><div class="stat-label">Work sessions started today</div></div>
      <div class="stat-card"><div class="stat-num">${notesRes.count || 0}</div><div class="stat-label">Crew notes pinned today</div></div>
      <div class="stat-card"><div class="stat-num">${queue.length}</div><div class="stat-label">Human requests waiting</div></div>
    </div>
    <div class="sec-label">The human queue (oldest first, every one with a clock on it)</div>
    ${queue.length ? queue.map((r) => { const mins = Math.max(0, Math.round((Date.now() - new Date(r.created_at).getTime()) / 60000)); return `<div class="obs-q"><span><b>${r.requester_name || "A student"}</b> · ${r.topic || "Office hours visit"} · for ${r.office_name || "an office"}</span><span class="q-wait">${mins < 60 ? mins + " min waiting" : Math.round(mins / 60) + " hr waiting"}</span></div>`; }).join("") : '<p style="font-size:13.5px;color:var(--muted);margin-top:8px">The queue is empty. Every human request has been picked up.</p>'}
    <div class="sec-label">Streak leaders (consecutive days on campus)</div>
    ${leaders.length ? leaders.map((l, i) => `<div class="lb-row"><span>${i + 1}. ${l.name}</span><span class="lb-pts">${l.streak} day streak</span></div>`).join("") : '<p style="font-size:13.5px;color:var(--muted);margin-top:8px">No streaks yet. Day one starts them.</p>'}`;
}
setInterval(() => { if (currentSession && myProfile && myProfile.role === "Faculty") renderObservatory(); }, 30000);

/* ---------- Guest doors ---------- */
let guestMode = null;
function enterGuest(kind) {
  guestMode = kind;
  you.role = "Guest";
  startPresence();
  $("authGate").hidden = true;
  $("guestChip").hidden = false;
  you.name = kind === "veteran" ? "Veteran guest" : "Future Dragon";
  const nm = you.el.querySelector(".pname"); if (nm) nm.textContent = you.name;
  const tag = you.el.querySelector(".prole"); if (tag) { tag.textContent = "Guest"; tag.style.display = ""; }
  if (kind === "veteran") {
    logEvent("A veteran", "walked in and was routed to a human first, by rule");
    showToast("Welcome. You are routed to a human first. No agent will contact you.");
    $("humanModal").hidden = false;
  } else {
    logEvent("A Future Dragon", "walked in through the front door to look around");
    showToast("Welcome in, Future Dragon. Take the 90-second tour at the top of the page, or just wander.");
    $("controlNote").textContent = "You are visiting as a Future Dragon. Everything you see is the real campus. Register at the gate any time to keep your streak, Sparks, and seats.";
  }  rebuildYou3();
  /* Wave C1 (UX audit F2): pulse the campus entry so the next click is unmissable */
  const eb = $("enterBtn1");
  if (eb) { eb.classList.remove("attn"); void eb.offsetWidth; eb.classList.add("attn"); setTimeout(() => eb.classList.remove("attn"), 9000); }
}
if ($("gateLook")) $("gateLook").addEventListener("click", () => { gate.hidden = true; try { sessionStorage.setItem("sw-looked", "1"); } catch (e) {} showToast("Look around freely. Sign in or use a guest door whenever you are ready."); });
if ($("guestFuture")) $("guestFuture").addEventListener("click", () => enterGuest("future"));
if ($("guestVet")) $("guestVet").addEventListener("click", () => enterGuest("veteran"));
if ($("guestExit")) $("guestExit").addEventListener("click", () => location.reload());

/* ---------- The 90-second tour (runs inside the campus) ---------- */
const TOUR_STEPS = [
  { zone: "commons", title: "A university you can walk into", text: "You are standing in the Commons, inside the Studio World. Not a page of sections: a place. Everything on this tour is a short walk from where you stand, and your avatar does the walking." },
  { zone: "studioA", title: "Crews build in public", text: "The Venture Studio, where venture crews keep their boards, ledgers, and half-built products in the open. This campus never closes, so the work is exactly where the crew left it." },
  { zone: "studioA", sheet: "studioRoomsPanel", sheetTitle: "Crew Studios", title: "Crew Studios", text: "Each crew holds a named studio with rotating roles: builder, critic, presenter, closer. Sessions run at the table and the notes persist in the database, not in a chat thread that scrolls away." },
  { portal: "faculty", sheet: "facultyRowPanel", sheetTitle: "Faculty Row", title: "Faculty Row", text: "Through the glowing door: every faculty office, with a shelf of real files, a board, a notebook, a meeting inbox, and a chartered digital twin that answers at 2 AM and routes judgment to the human." },
  { zone: "defense", title: "Mastery is proved, not clicked", text: "The Defense Room. Work here is defended in front of people, and the record seals to the Proof Ledger. Next door, the Gallery keeps the evidence public." },
  { zone: "gallery", sheet: "galleryPanel", sheetTitle: "The Gallery", title: "The Gallery", text: "Finished and in-progress work, public by default, with jury notes attached. Quality stops needing to be policed when the audience is real." },
  { portal: "classrooms", sheet: "classroomsPanel", sheetTitle: "Classroom Seats & Board", title: "Classroom seats and the class board", text: "Themed rooms where students pick a seat, the instructor takes the stage, and the video plays on the big screen for every seat at once. This is The Classroom seen flat: the seats and the board of the room you can also walk into in 3D." },
  { portal: "advisors", sheet: "ventureStudioPanel", sheetTitle: "Industry Advisors", title: "Ten industry advisors", text: "One room, ten chairs: chartered advisors for SaaS, consumer products, food, health tech, fintech, games, education, hardware, AI products, and PropTech, each pressure-testing ventures in their industry's own language." },
  { zone: "commons", sheet: "observatoryPanel", sheetTitle: "The Observatory", title: "The Observatory", text: "The leadership view over all of it: who is here, what moved today, and every human request still waiting, with a clock on it. A handful of standing humans run this campus because this is what they watch." },
  { zone: "commons", title: "Meet Maya", text: "A student applies here at 9 PM. Agents assemble her application and explain her aid before midnight. A human signs her decision in the morning, and she never once wonders whether anyone saw her. That is the whole design, and a human is always one tap away.", last: true },
];
let tourIdx = -1, tourTimer = null;
function tourWalkTarget(step) {
  if (step.zone) { const z = IMM_ZONES.find((x) => x.id === step.zone); if (z) return { x: z.x + z.w / 2, y: z.y + z.h / 2 }; }
  if (step.portal) { const p = IMM_PORTALS.find((x) => x.id === step.portal); if (p) return { x: p.x + p.w / 2, y: p.y + p.h / 2 }; }
  return { x: IMM.x, y: IMM.y };
}
function showTourStep(i) {
  const step = TOUR_STEPS[i]; if (!step) return endTour();
  tourIdx = i;
  closeSheet();
  const t = tourWalkTarget(step);
  IMM.tx = t.x; IMM.ty = t.y;
  $("tourStep").textContent = "Step " + (i + 1) + " of " + TOUR_STEPS.length;
  $("tourTitle").textContent = step.title;
  $("tourText").textContent = step.text;
  $("tourNext").textContent = step.last ? "Talk to a human" : "Next";
  $("tourBack").disabled = i === 0;
  if (tourTimer) clearTimeout(tourTimer);
  if (tourTimer2) clearTimeout(tourTimer2);
  if (step.sheet) tourTimer = setTimeout(() => { if (tourIdx === i) openSheet(step.sheet, step.sheetTitle); }, 1400);
  if (!step.last) tourTimer2 = setTimeout(() => { if (tourIdx === i) showTourStep(i + 1); }, 11000);
}
let tourTimer2 = null;
function startTour() { enterCampus(); $("tourCard").hidden = false; showTourStep(0); }
function endTour() {
  if (tourTimer) clearTimeout(tourTimer);
  if (tourTimer2) clearTimeout(tourTimer2);
  $("tourCard").hidden = true;
  tourIdx = -1;
}
if ($("tourBtn")) $("tourBtn").addEventListener("click", startTour);
if ($("tourNext")) $("tourNext").addEventListener("click", () => {
  if (TOUR_STEPS[tourIdx] && TOUR_STEPS[tourIdx].last) { endTour(); $("humanModal").hidden = false; return; }
  showTourStep(tourIdx + 1);
});
if ($("tourBack")) $("tourBack").addEventListener("click", () => showTourStep(Math.max(0, tourIdx - 1)));
if ($("tourEnd")) $("tourEnd").addEventListener("click", endTour);

/* ---------- Twin inbox: the human layer answers ---------- */
let TWIN_INBOX_OFFICE = null;
async function loadTwinInbox(o) {
  TWIN_INBOX_OFFICE = o;
  const box = $("twinInbox"); if (!box) return;
  if (!sb || !currentSession) { box.innerHTML = '<p style="font-size:13.5px;color:var(--muted)">Sign in to see routed questions and their answers.</p>'; return; }
  const { data } = await sb.from("twin_questions").select("*").eq("office_name", o.name).order("created_at", { ascending: false }).limit(12);
  const rows = data || [];
  if (!rows.length) { box.innerHTML = '<p style="font-size:13.5px;color:var(--muted)">Nothing routed yet. When the twin reaches the edge of its charter, a student can send the question here, to the human layer, and the answer appears in this office.</p>'; return; }
  box.innerHTML = rows.map((r) => {
    if (r.status === "answered") return `<div class="tq-item"><div class="tq-q">${r.question}</div><div class="tq-meta">Asked by ${r.asker_name}</div><div class="tq-a"><b>Answer:</b> ${r.answer}</div></div>`;
    if (o.mine) return `<div class="tq-item"><div class="tq-q">${r.question}</div><div class="tq-meta">Asked by ${r.asker_name} · waiting on you</div><textarea id="tqAns-${r.id}" placeholder="Answer as the human. Your Muse can draft it with you in chat."></textarea><button class="btn small" data-tq-answer="${r.id}" type="button" style="margin-top:7px">Post answer</button></div>`;
    return `<div class="tq-item"><div class="tq-q">${r.question}</div><div class="tq-meta">Asked by ${r.asker_name} · with the human layer</div></div>`;
  }).join("");
}
document.addEventListener("click", async (e) => {
  const chip = e.target.closest("[data-twin-chip]");
  if (chip) {
    const input = $("chatInput"), form = $("chatForm");
    if (input && form) { input.value = chip.dataset.twinChip; form.requestSubmit(); }
    return;
  }
  const route = e.target.closest("[data-route-q]");
  if (route) {
    if (!sb || !currentSession) return;
    route.disabled = true; route.textContent = "Sending...";
    const ins = await sb.from("twin_questions").insert({ office_owner: route.dataset.routeOwner || null, office_name: route.dataset.routeOffice, asker: currentSession.user.id, asker_name: you.name, question: route.dataset.routeQ });
    if (ins.error) { route.textContent = "Could not send. Try again."; route.disabled = false; return; }
    route.textContent = "Sent to the human layer. The answer will appear in this office.";
    showToast("Question routed past the twin. It is with the human layer now.");
    logEvent("You", "routed a question past the twin to the human layer");
    return;
  }
  const ans = e.target.closest("[data-tq-answer]");
  if (ans) {
    const ta = $("tqAns-" + ans.dataset.tqAnswer);
    const text = ta ? ta.value.trim() : "";
    if (!text || !sb || !currentSession) return;
    const upd = await sb.from("twin_questions").update({ answer: text, status: "answered" }).eq("id", ans.dataset.tqAnswer);
    if (!upd.error) { showToast("Answer posted in your office."); if (TWIN_INBOX_OFFICE) renderOfficeDB(TWIN_INBOX_OFFICE, null); }
  }
});

/* ---------- Modal close hardening ---------- */
document.addEventListener("click", (e) => {
  if (e.target && (e.target.id === "humanClose" || e.target.id === "humanX")) { const m = $("humanModal"); if (m) m.hidden = true; }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { const m = $("humanModal"); if (m) m.hidden = true; if (typeof endTour === "function" && tourIdx >= 0) endTour(); }
});

/* ---------- Immersive campus: you are inside now ---------- */
const WORLD_W = 2200, WORLD_H = 1400;
const IMM_ZONES = [
  { id: "studioA", name: "Venture Studio", sub: "Crews build in public", x: 60, y: 60, w: 620, h: 420, tint: "rgba(39,70,144,.38)", sheet: "studioRoomsPanel", sheetTitle: "Crew Studios" },
  { id: "simlab", name: "Simulation Lab", sub: "Practice against the machine", x: 760, y: 60, w: 680, h: 300, tint: "rgba(14,116,144,.34)" },
  { id: "studioB", name: "Game Dev Lab", sub: "Playtests and builds", x: 1520, y: 60, w: 620, h: 420, tint: "rgba(124,58,237,.32)" },
  { id: "commons", name: "The Commons", sub: "Where the campus meets", x: 850, y: 520, w: 500, h: 360, tint: "rgba(242,101,34,.20)" },
  { id: "critique", name: "Critique Wall", sub: "Work in the open", x: 60, y: 560, w: 620, h: 420, tint: "rgba(29,158,117,.30)", spawn: { x: 370, y: 935 } },
  { id: "defense", name: "Defense Room", sub: "Mastery is proved here", x: 1520, y: 560, w: 620, h: 420, tint: "rgba(163,45,45,.32)" },
  { id: "library", name: "Learning Resource Center", sub: "Sources, tutors, quiet", x: 760, y: 980, w: 320, h: 360, tint: "rgba(146,104,20,.34)" },
  { id: "gallery", name: "The Gallery", sub: "The audience is in the room", x: 1120, y: 980, w: 320, h: 360, tint: "rgba(180,120,10,.34)", sheet: "galleryPanel", sheetTitle: "The Gallery" },
  { id: "classroom", name: "The Classroom", sub: "Mission Control in 3D · ENT 595", x: 90, y: 1010, w: 620, h: 320, tint: "rgba(37,99,235,.30)", spawn: { x: 400, y: 1245 }, face: { x: 0, y: -1 }, sheet: "classroomsPanel", sheetTitle: "Classroom Seats & Board" },
  { id: "faculty", name: "Faculty Row", sub: "Offices, office hours, digital twins", x: 1620, y: 1000, w: 440, h: 390, tint: "rgba(31,58,95,.34)", spawn: { x: 1682, y: 1352 }, face: { x: 0, y: -1 }, sheet: "facultyRowPanel", sheetTitle: "Faculty Row" },
];
const IMM_PORTALS = [
  { id: "faculty", name: "Faculty Row", x: 1020, y: 8, w: 180, h: 54, sheet: "facultyRowPanel", title: "Faculty Row" },
  { id: "advisors", name: "Industry Advisors", x: 8, y: 610, w: 58, h: 190, sheet: "ventureStudioPanel", title: "Industry Advisors" },
  { id: "classrooms", name: "Classroom Seats & Board", x: 2134, y: 610, w: 58, h: 190, sheet: "classroomsPanel", title: "Classroom Seats & Board" },
  { id: "departments", name: "Departments", x: 1010, y: 1338, w: 200, h: 54, sheet: "deptPanel", title: "Departments" },
  { id: "studios", name: "Crew Studios", x: 872, y: 892, w: 176, h: 50, sheet: "studioRoomsPanel", title: "Crew Studios" },
  { id: "observatory", name: "The Observatory", x: 1160, y: 892, w: 196, h: 50, sheet: "observatoryPanel", title: "The Observatory" },
];
const IMM = { open: false, spawned: false, x: 1100, y: 700, tx: 1100, ty: 700, camX: 0, camY: 0, zone: null, dwellId: null, dwellT: 0, frame: 0, stack: [] };
window.__immOpen = false;
const immWorld = $("immWorld"), immWrap = $("immWorldWrap");
IMM_ZONES.forEach((z) => {
  const d = document.createElement("div");
  d.className = "imm-zone";
  d.style.left = z.x + "px"; d.style.top = z.y + "px"; d.style.width = z.w + "px"; d.style.height = z.h + "px"; d.style.background = z.tint;
  d.innerHTML = '<span class="zlabel">' + z.name + '</span><span class="zsub">' + z.sub + '</span><span class="zcount"></span>';
  z.el = d;
  immWorld.appendChild(d);
});
IMM_PORTALS.forEach((p) => {
  const d = document.createElement("div");
  d.className = "imm-portal";
  p.el = d;
  d.style.left = p.x + "px"; d.style.top = p.y + "px"; d.style.width = p.w + "px"; d.style.height = p.h + "px";
  if (p.w < p.h) d.style.writingMode = "vertical-rl";
  d.textContent = p.name;
  d.title = "Enter " + p.name;
  d.addEventListener("click", (e) => { e.stopPropagation(); IMM.tx = p.x + p.w / 2; IMM.ty = p.y + p.h / 2; IMM.dwellLatch = p.id; openSheet(p.sheet, p.title); });
  immWorld.appendChild(d);
});
immWorld.addEventListener("click", (e) => {
  if (e.target.closest(".person")) return;
  const wr = immWorld.getBoundingClientRect();
  IMM.tx = Math.max(50, Math.min(WORLD_W - 50, e.clientX - wr.left));
  IMM.ty = Math.max(50, Math.min(WORLD_H - 50, e.clientY - wr.top));
});
const immKeys = {};
const PAD = { up: false, down: false, left: false, right: false };
document.addEventListener("keydown", (e) => { if (!IMM.open || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; immKeys[k] = true; immKeys[e.key] = true; if (k === "e") toggleSit(); if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key)) e.preventDefault(); });
document.addEventListener("keyup", (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; immKeys[k] = false; immKeys[e.key] = false; });
function immZoneAt(x, y) { return IMM_ZONES.find((z) => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) || null; }
function updateImmCard(z) {
  const prevZ = IMM.zone;
  IMM.zone = z ? z.id : null;
  if (z && z.id !== prevZ) { if (window.__suppressZT) window.__suppressZT = false; else showZoneTitle(z.name, z.sub); }
  $("immRoomLabel").textContent = z ? z.name : "Between rooms";
  if (!z || !ROOMS[z.id]) { $("immCard").hidden = true; return; }
  $("immCardTitle").textContent = z.name;
  $("immCardBody").textContent = ROOMS[z.id].body;
  const enter = $("immCardEnter");
  if (z.sheet) { enter.style.display = ""; enter.textContent = z.id === "classroom" ? "Class board" : z.id === "faculty" ? "Office directory" : "Step inside"; enter.onclick = () => openSheet(z.sheet, z.sheetTitle); }
  else enter.style.display = "none";
  $("immCard").hidden = false;
}
function showZoneTitle(name, sub) {
  const zt = $("zoneTitle"); if (!zt) return;
  $("zoneTitleName").textContent = name || "";
  $("zoneTitleSub").textContent = sub || "";
  zt.hidden = false;
  requestAnimationFrame(() => zt.classList.add("on"));
  clearTimeout(window.__ztOff); clearTimeout(window.__ztHide);
  window.__ztOff = setTimeout(() => zt.classList.remove("on"), 2400);
  window.__ztHide = setTimeout(() => { zt.hidden = true; }, 2950);
}
function drawImmMap() {
  const cv = $("immMap"); if (!cv || !IMM.open) return;
  const g = cv.getContext("2d"); if (!g) return;
  const W = cv.width, H = cv.height, sx = W / WORLD_W, sy = H / WORLD_H;
  g.clearRect(0, 0, W, H);
  IMM_ZONES.forEach((z) => {
    g.fillStyle = z.tint; g.fillRect(z.x * sx, z.y * sy, z.w * sx, z.h * sy);
    g.strokeStyle = "rgba(255,255,255,.28)"; g.lineWidth = 1; g.strokeRect(z.x * sx + .5, z.y * sy + .5, z.w * sx - 1, z.h * sy - 1);
  });
  g.font = "700 15px system-ui, sans-serif"; g.fillStyle = "rgba(8,18,38,0.88)"; g.textAlign = "left";
  const SHORT = { studioA: "VENTURE", simlab: "SIM LAB", studioB: "GAME LAB", commons: "COMMONS", critique: "CRITIQUE", defense: "DEFENSE", library: "LRC", gallery: "GALLERY" };
  IMM_ZONES.forEach((z) => { if (z.w * sx > 40) g.fillText(SHORT[z.id] || z.name.replace(/^The /, "").toUpperCase(), z.x * sx + 7, z.y * sy + 19); });
  const pulse = 3.4 + Math.sin(Date.now() / 280) * 1.1;
  IMM_PORTALS.forEach((pt) => {
    g.beginPath(); g.arc((pt.x + pt.w / 2) * sx, (pt.y + pt.h / 2) * sy, pulse + 2.4, 0, 7);
    g.fillStyle = "rgba(242,101,34,.28)"; g.fill();
    g.beginPath(); g.arc((pt.x + pt.w / 2) * sx, (pt.y + pt.h / 2) * sy, 3.2, 0, 7);
    g.fillStyle = "#F26522"; g.fill();
  });
  Object.values(remotePeople).forEach((p) => {
    const lx = parseFloat(p.el && p.el.style.left), ly = parseFloat(p.el && p.el.style.top);
    if (isNaN(lx) || isNaN(ly)) return;
    g.beginPath(); g.arc(lx / 100 * W, ly / 100 * H, 3.4, 0, 7); g.fillStyle = "#39d0c4"; g.fill();
    g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 1; g.stroke();
  });
  g.beginPath(); g.arc(IMM.x * sx, IMM.y * sy, 7.5, 0, 7); g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 2; g.stroke();
  g.beginPath(); g.arc(IMM.x * sx, IMM.y * sy, 4.2, 0, 7); g.fillStyle = "#F26522"; g.fill();
}
function openSheet(panelId, title) {
  const panel = $(panelId); if (!panel) return;
  if (IMM.stack.length && IMM.stack[IMM.stack.length - 1].panel === panel) { $("immSheet").hidden = false; return; }
  IMM.stack.push({ panel, parent: panel.parentNode, next: panel.nextSibling });
  $("immSheetBody").appendChild(panel);
  $("immSheetTitle").textContent = title;
  $("immSheet").hidden = false;
  $("immSheet").scrollTop = 0;
}
function closeSheet() {
  const s = IMM.stack.pop();
  if (s) s.parent.insertBefore(s.panel, s.next);
  if (!IMM.stack.length) $("immSheet").hidden = true;
}
if ($("immSheetBack")) $("immSheetBack").addEventListener("click", closeSheet);
if ($("immCardClose")) $("immCardClose").addEventListener("click", () => { $("immCard").hidden = true; });
let youHome = null, remoteHomes = [];
function enterCampus() {
  if (IMM.open) return;
  const eb = $("enterBtn1"); if (eb) eb.classList.remove("attn");
  IMM.open = true; window.__immOpen = true;
  document.body.style.overflow = "hidden"; document.body.classList.add("imm-open");
  $("immersive").hidden = false;
  if ($("immMapWrap")) $("immMapWrap").hidden = false;
  if (!IMM.mapTimer) IMM.mapTimer = setInterval(drawImmMap, 500);
  try { if (!sessionStorage.getItem("sw-title")) { sessionStorage.setItem("sw-title", "1"); window.__suppressZT = true; showZoneTitle("The Studio World", "Online education, rebuilt as a place"); } } catch (e) {}
  if (IMM.mode === undefined) { let pref = null; try { pref = localStorage.getItem("sw-mode"); } catch (e) {} IMM.modeAuto = !pref && !window.THREE; IMM.mode = pref || (window.THREE ? "3d" : "2d"); applyImmMode();
    if (IMM.modeAuto) { let tries = 0; const iv = setInterval(() => { tries++; if (window.THREE && IMM.modeAuto && IMM.mode === "2d") { IMM.mode = "3d"; IMM.modeAuto = false; applyImmMode(); clearInterval(iv); } else if (tries > 14 || !IMM.open) clearInterval(iv); }, 250); } }
  if (you.el && you.el.parentNode !== immWorld) {
    youHome = { parent: you.el.parentNode, next: you.el.nextSibling };
    immWorld.appendChild(you.el);
  }
  document.querySelectorAll(".person.remote").forEach((el) => {
    if (el.parentNode !== immWorld) { remoteHomes.push({ el, parent: el.parentNode, next: el.nextSibling }); immWorld.appendChild(el); }
  });
  if (!IMM.spawned) { IMM.x = IMM.tx = 1100; IMM.y = IMM.ty = 700; IMM.spawned = true; }
  IMM.camX = Math.max(0, Math.min(WORLD_W - immWrap.clientWidth, IMM.x - immWrap.clientWidth / 2));
  IMM.camY = Math.max(0, Math.min(WORLD_H - immWrap.clientHeight, IMM.y - immWrap.clientHeight / 2));
  updateImmCard(immZoneAt(IMM.x, IMM.y));
  logEvent("You", "entered the campus and arrived in the Commons");
  showToast("You are inside. Click or tap to walk; glowing doors lead into rooms.");
  try { if (!localStorage.getItem("sw-coached") && $("coachCard")) $("coachCard").hidden = false; } catch (e) {}
}
function exitCampus() {
  if (!IMM.open) return;
  IMM.open = false; window.__immOpen = false;
  document.body.style.overflow = ""; document.body.classList.remove("imm-open");
  try { standUp(); } catch (e) {}
  try { CLASSROOMS.forEach((c) => { if (mySeats[c.id]) { mySeats[c.id] = null; trackClass(c); } }); } catch (e) {}
  try { syncSitHint(); } catch (e) {}
  while (IMM.stack.length) closeSheet();
  $("immersive").hidden = true;
  if ($("immMapWrap")) $("immMapWrap").hidden = true;
  if (IMM.mapTimer) { clearInterval(IMM.mapTimer); IMM.mapTimer = null; }
  if (youHome && you.el) youHome.parent.insertBefore(you.el, youHome.next);
  remoteHomes.forEach((r) => r.parent.insertBefore(r.el, r.next));
  remoteHomes = [];
  you.x = 50; you.y = 60; you.tx = 50; you.ty = 60;
}
if ($("coachOk")) $("coachOk").addEventListener("click", () => { $("coachCard").hidden = true; try { localStorage.setItem("sw-coached", "1"); } catch (e) {} });
if ($("coachTour")) $("coachTour").addEventListener("click", () => { $("coachCard").hidden = true; try { localStorage.setItem("sw-coached", "1"); } catch (e) {} startTour(); });
if ($("immHomeBtn")) $("immHomeBtn").addEventListener("click", () => { IMM.x = IMM.tx = 1100; IMM.y = IMM.ty = 700; if (typeof T3 !== "undefined") { T3.camSnap = true; T3.yaw = 0; T3.pitch = 0.36; T3.dist = 17; } showToast("Back in the Commons."); });
if ($("immMicBtn")) $("immMicBtn").addEventListener("click", () => { const b = $("micBtn"); if (b) b.click(); });
if ($("immCamBtn")) $("immCamBtn").addEventListener("click", () => { const b = $("camBtn"); if (b) b.click(); });
function syncImmToggles() { const m = $("immMicBtn"), c = $("immCamBtn"); if (m) m.textContent = you.mic ? "Mic: On" : "Mic: Off"; if (c) c.textContent = you.cam ? "Camera: On" : "Camera: Off"; }
document.querySelectorAll(".pad-btn").forEach((b) => { const dir = b.dataset.pad; const on = (e) => { e.preventDefault(); PAD[dir] = true; const st = { up: [0, -34], down: [0, 34], left: [-34, 0], right: [34, 0] }[dir]; if (st && IMM.open) { IMM.tx = Math.max(50, Math.min(WORLD_W - 50, IMM.x + st[0])); IMM.ty = Math.max(50, Math.min(WORLD_H - 50, IMM.y + st[1])); } }; const off = () => { PAD[dir] = false; }; b.addEventListener("pointerdown", on); b.addEventListener("pointerup", off); b.addEventListener("pointercancel", off); b.addEventListener("lostpointercapture", off); b.addEventListener("contextmenu", (e) => e.preventDefault()); });
if ($("immHelpBtn")) $("immHelpBtn").addEventListener("click", () => { if ($("coachCard")) $("coachCard").hidden = false; });

/* Night wave B4 (perf plan P1): the three big embedded-asset files load lazily, each gated on one shared injection promise, instead of riding in as eager script tags */
const __lazyAssets = {};
function lazyAsset(src) { if (!__lazyAssets[src]) __lazyAssets[src] = new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = () => res(); s.onerror = () => rej(new Error("lazy asset failed: " + src)); document.head.appendChild(s); }); return __lazyAssets[src]; }
function ensureModels() { return lazyAsset("assets-models.js"); }
function ensurePilot() { return lazyAsset("assets-pilot.js"); }
function ensureMaterials() { return lazyAsset("assets-materials.js"); }
function loadK(name) { return ensureModels().then(() => new Promise((res, rej) => { const emb = window.GLB_MODELS && window.GLB_MODELS[name]; if (!emb) { rej(new Error("missing " + name)); return; } try { const bin = atob(emb); const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i); new THREE.GLTFLoader().parse(buf.buffer, "", (g) => res(g.scene), rej); } catch (e) { rej(e); } })); }
function putK(name, x, y, z, ry, s) { loadK(name).then((sc) => { const c = sc.clone(); c.position.set(x, y, z); c.rotation.y = ry || 0; c.scale.setScalar(s || 2); c.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); T3.scene.add(c); }).catch((e) => { console.error("[SW] putK " + name, e); }); }
/* Perf wave P5: instance one model across many placements (the Classroom's 8 identical stations). Falls back to plain putK per placement if anything fails */
function putKInst(name, list) {
  loadK(name).then((sc) => {
    sc.updateMatrixWorld(true);
    const prims = []; sc.traverse((o) => { if (o.isMesh) prims.push(o); });
    if (!prims.length) throw new Error("no meshes in " + name);
    prims.forEach((pm) => {
      const im = new THREE.InstancedMesh(pm.geometry, pm.material, list.length);
      const M = new THREE.Matrix4(), L = pm.matrixWorld.clone(), Sv = new THREE.Vector3();
      list.forEach((t, i) => { const sc2 = t.s || 2; M.makeRotationY(t.ry || 0); M.scale(Sv.set(sc2, sc2, sc2)); M.setPosition(t.x, t.y, t.z); M.multiply(L); im.setMatrixAt(i, M); });
      im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; T3.scene.add(im);
    });
  }).catch((e) => { console.error("[SW] putKInst " + name, e); list.forEach((t) => putK(name, t.x, t.y, t.z, t.ry, t.s)); });
}
/* Perf wave P5: merge a static scene's meshes by material (the Classroom GLB: about 100 primitives down to one draw per material). Builds every merged mesh before touching the scene, so any failure leaves the original set exactly as it was */
function mergeByMaterial(root) {
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map(); const meshes = [];
  root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  meshes.forEach((m) => { if (Array.isArray(m.material)) return; const k = m.material.uuid; if (!groups.has(k)) groups.set(k, { mat: m.material, items: [] }); groups.get(k).items.push(m); });
  const made = [];
  groups.forEach((g) => {
    if (g.items.length < 2) return;
    const key0 = Object.keys(g.items[0].geometry.attributes).sort().join(",");
    if (!g.items.every((m) => Object.keys(m.geometry.attributes).sort().join(",") === key0)) return;
    const hasIndex = !!g.items[0].geometry.index;
    if (!g.items.every((m) => !!m.geometry.index === hasIndex)) return;
    let vTotal = 0, iTotal = 0;
    g.items.forEach((m) => { vTotal += m.geometry.attributes.position.count; iTotal += hasIndex ? m.geometry.index.count : m.geometry.attributes.position.count; });
    const attrs = {}; Object.keys(g.items[0].geometry.attributes).forEach((nm) => { attrs[nm] = new Float32Array(vTotal * g.items[0].geometry.attributes[nm].itemSize); });
    const idx = vTotal > 65535 ? new Uint32Array(iTotal) : new Uint16Array(iTotal);
    let vOff = 0, iOff = 0; const M = new THREE.Matrix4(), NM = new THREE.Matrix3(), v = new THREE.Vector3();
    g.items.forEach((m) => { const geo = m.geometry; M.multiplyMatrices(inv, m.matrixWorld); NM.getNormalMatrix(M);
      Object.keys(attrs).forEach((nm) => { const a = geo.attributes[nm], out = attrs[nm];
        for (let i = 0; i < a.count; i++) { if (a.itemSize === 3 && (nm === "position" || nm === "normal")) { v.fromArray(a.array, i * 3); if (nm === "position") v.applyMatrix4(M); else v.applyMatrix3(NM).normalize(); v.toArray(out, (vOff + i) * 3); } else { for (let j = 0; j < a.itemSize; j++) out[(vOff + i) * a.itemSize + j] = a.array[i * a.itemSize + j]; } } });
      if (hasIndex) { const ia = geo.index.array; for (let i = 0; i < ia.length; i++) idx[iOff + i] = ia[i] + vOff; iOff += ia.length; } else { for (let i = 0; i < geo.attributes.position.count; i++) idx[iOff + i] = vOff + i; iOff += geo.attributes.position.count; }
      vOff += geo.attributes.position.count; });
    const merged = new THREE.BufferGeometry();
    Object.keys(attrs).forEach((nm) => merged.setAttribute(nm, new THREE.BufferAttribute(attrs[nm], g.items[0].geometry.attributes[nm].itemSize)));
    merged.setIndex(new THREE.BufferAttribute(idx, 1)); merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, g.mat); mesh.castShadow = true; mesh.receiveShadow = true;
    made.push({ mesh, items: g.items });
  });
  made.forEach(({ mesh, items }) => { items.forEach((m) => { if (m.parent) m.parent.remove(m); }); root.add(mesh); });
  return made.length;
}
function dressClassroom(z, floorY) {
  const cxU = ((z.x + z.w / 2) - 1100) / 20, czU = ((z.y + z.h / 2) - 700) / 20;
  try {
    const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 320;
    const g = cv.getContext("2d");
    g.fillStyle = "#F7F9FC"; g.fillRect(0, 0, 1024, 320);
    g.fillStyle = "#0F2040"; g.font = "800 52px system-ui"; g.fillText("MISSION CONTROL · ENT 595", 40, 78);
    g.fillStyle = "#F26522"; g.fillRect(40, 96, 944, 6);
    g.font = "700 40px system-ui";
    g.fillStyle = "#16294F"; g.fillText("Tue · Board Meeting", 40, 152); g.fillText("Thu · Build Lab", 40, 214);
    g.fillStyle = "#9A3F0E"; g.fillText("Sun · Operating Report due, 11:59 PM PT", 40, 276);
    const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4; if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    const field = new THREE.Mesh(new THREE.BoxGeometry(13.6, 5.4, 0.05), new THREE.MeshStandardMaterial({ color: SW3.wallFeature, roughness: 0.95 }));
    field.position.set(cxU, floorY + 2.9, czU - 7.22); T3.scene.add(field);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(11.6, 3.9, 0.18), new THREE.MeshStandardMaterial({ color: 0x22314f, roughness: 0.6 }));
    frame.position.set(cxU, floorY + 2.9, czU - 7.1); T3.scene.add(frame);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(11, 3.4), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 }));
    board.position.set(cxU, floorY + 2.9, czU - 6.99); T3.scene.add(board);
  } catch (e) { console.error("[SW] classroom board", e); }
  /* Wave C3: the teacher station graduates to the Quaternius desk and computer at the asset plan's classroom scales */
  putK("q-desk.glb", cxU, floorY + 0.5, czU - 5.2, 0, 0.85);
  putK("q-computer.glb", cxU, floorY + 1.28, czU - 5.2, 0, 0.55);
  putK("k2-chair.glb", cxU, floorY + 0.5, czU - 6.3, 0, 2);
  const rows = [czU + 1.2, czU + 5.2];
  const xs = [cxU - 10.5, cxU - 5.2, cxU + 5.2, cxU + 10.5];
  const stTable = [], stScreen = [], stKeys = [], stChair = [];
  rows.forEach((rz) => xs.forEach((sx) => {
    stTable.push({ x: sx, y: floorY + 0.5, z: rz, ry: 0, s: 2 });
    stScreen.push({ x: sx, y: floorY + 1.02, z: rz - 0.3, ry: 0, s: 2 });
    stKeys.push({ x: sx, y: floorY + 1.02, z: rz + 0.42, ry: 0, s: 2 });
    stChair.push({ x: sx, y: floorY + 0.5, z: rz + 1.35, ry: Math.PI, s: 2 });
    (T3.seats = T3.seats || []).push({ x: sx, z: rz + 1.35, ry: Math.PI });
  }));
  putKInst("k2-table.glb", stTable); putKInst("k2-computerScreen.glb", stScreen); putKInst("k2-computerKeyboard.glb", stKeys); putKInst("k2-chair.glb", stChair);
  putK("k2-plantSmall1.glb", cxU - 13.6, floorY, czU - 6.6, 0, 2);
  putK("k2-plantSmall1.glb", cxU + 13.6, floorY, czU - 6.6, 0, 2);
}
function setupClassroom() {
  if (window.__classroomSetup) return; window.__classroomSetup = true;
  const z = IMM_ZONES.find((zz) => zz.id === "classroom"); if (!z) return;
  const go = () => {
    try {
      const emb = window.GLB_CLASSROOM; if (!emb) { document.body.dataset.classroom = "no-asset"; return; }
      const bin = atob(emb); const buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      new THREE.GLTFLoader().parse(buf.buffer, "", (gltf) => {
        try {
          const sc = gltf.scene;
          sc.updateMatrixWorld(true);
          const kill = [];
          sc.traverse((o) => { if (o.isMesh) { const b = new THREE.Box3().setFromObject(o); const sz = new THREE.Vector3(); b.getSize(sz); const c = new THREE.Vector3(); b.getCenter(c); if (sz.x > 8 && sz.y > 3 && sz.z < 0.2 && c.z > 3) kill.push(o); } });
          kill.forEach((o) => { if (o.parent) o.parent.remove(o); });
          sc.updateMatrixWorld(true);
          let bb = new THREE.Box3().setFromObject(sc); const size = new THREE.Vector3(); bb.getSize(size);
          const s = Math.min(((z.w / 20) * 0.96) / Math.max(size.x, 0.01), ((z.h / 20) * 0.96) / Math.max(size.z, 0.01));
          sc.scale.setScalar(s); sc.updateMatrixWorld(true);
          bb = new THREE.Box3().setFromObject(sc); const cen = new THREE.Vector3(); bb.getCenter(cen);
          const cxU = ((z.x + z.w / 2) - 1100) / 20, czU = ((z.y + z.h / 2) - 700) / 20;
          sc.position.set(cxU - cen.x, -bb.min.y, czU - cen.z);
          sc.updateMatrixWorld(true);
          let floorTop = null;
          sc.traverse((o) => { if (o.isMesh) { const b = new THREE.Box3().setFromObject(o); const sz = new THREE.Vector3(); b.getSize(sz); if (sz.x > 8 && sz.y < 0.4) floorTop = b.max.y; } });
          let floorY = 0;
          if (floorTop !== null) { sc.position.y -= (floorTop - 0.03); floorY = 0.03; }
          sc.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          /* Wave C3 (look spec 3.6 fallback): the set's cyan furniture family is the most cartoony surface on campus; desaturate that hue band on its own materials only, never a scene-wide filter */
          try { const seenM = new Set(); sc.traverse((o) => { if (o.isMesh && o.material && o.material.color && !seenM.has(o.material)) { seenM.add(o.material); const hsl = {}; o.material.color.getHSL(hsl); if (hsl.h > 0.42 && hsl.h < 0.58 && hsl.s > 0.35) o.material.color.setHSL(hsl.h, hsl.s * 0.3, hsl.l); } }); } catch (e) { console.error("[SW] classroom recolor", e); }
          /* Perf wave P5: merge the placed set by material. Runs after the south-wall removal and floor grounding above, with those transforms baked into the merged geometry; any failure keeps the original set */
          try { const mergedCount = mergeByMaterial(sc); if (window.__swHealth) window.__swHealth.classroomMerged = mergedCount; } catch (e) { console.error("[SW] classroom merge", e); if (window.__swHealth) window.__swHealth.classroomMerged = "failed"; }
          T3.scene.add(sc);
          dressClassroom(z, floorY);
          document.body.dataset.classroom = "ok";
          if (window.__swHealth) window.__swHealth.classroom = true;
        } catch (e) { document.body.dataset.classroom = "place-error: " + e.message; console.error("[SW] classroom place", e); }
      }, (err) => { document.body.dataset.classroom = "parse-error"; console.error("[SW] classroom parse", err); });
    } catch (e) { document.body.dataset.classroom = "load-error: " + e.message; console.error("[SW] classroom load", e); }
  };
  if (window.GLB_CLASSROOM) go();
  else { const sEl = document.createElement("script"); sEl.src = "assets-classroom.js"; sEl.onload = go; sEl.onerror = () => { document.body.dataset.classroom = "script-error"; }; document.head.appendChild(sEl); }
}

const GO_JOBS = { commons: "The quad. Meet, linger, see who is around.", studioA: "Build the venture. Run the board.", studioB: "Build and playtest games.", simlab: "Run the scenario. Watch it back.", critique: "Work on the wall. Feedback in the open.", defense: "Prove it in front of the board.", library: "Read, research, get human help.", gallery: "Finished work, shown properly.", studios: "Your crew's working rooms.", observatory: "Leadership view. A human on call.", faculty: "Offices, office hours, digital twins.", classrooms: "The 2D seat map and class board for ENT 595.", classroom: "Mission Control, in 3D. Rows, a board, a teacher desk.", advisors: "Operators who have done it.", departments: "Every department, a named human in charge." };
const GO_NAMES = { commons: "The Commons", studioA: "Venture Studio", studioB: "Game Dev Lab", simlab: "Simulation Lab", critique: "Critique Wall", defense: "Defense Room", library: "Learning Resource Center", gallery: "The Gallery", studios: "Crew Studios", observatory: "The Observatory", faculty: "Faculty Row", classrooms: "Classroom Seats & Board", classroom: "The Classroom", advisors: "Industry Advisors", departments: "Departments" };
function goToPlace(v) {
  if (IMM.sitting) standUp();
  const z = IMM_ZONES.find((zz) => zz.id === v);
  if (z) { const cx = z.spawn ? z.spawn.x : z.x + z.w / 2, cy = z.spawn ? z.spawn.y : z.y + z.h / 2; if (z.face) { IMM.dirX = z.face.x; IMM.dirY = z.face.y; } IMM.x = cx; IMM.y = cy; IMM.tx = cx; IMM.ty = cy; try { T3.camSnap = true; } catch (err) {} showToast(GO_NAMES[v] + ". " + (GO_JOBS[v] || "")); return; }
  const p = IMM_PORTALS.find((pp) => pp.id === v);
  if (p) { IMM.x = IMM.tx = p.x + p.w / 2; IMM.y = IMM.ty = p.y + p.h / 2; try { T3.camSnap = true; } catch (err) {} openSheet(p.sheet, p.title); showToast(GO_NAMES[v] + ". " + (GO_JOBS[v] || "")); }
}
if ($("immGoBtn") && $("immGoMenu")) {
  const goMenu = $("immGoMenu");
  $("immGoBtn").addEventListener("click", (e) => { e.stopPropagation(); goMenu.hidden = !goMenu.hidden; });
  goMenu.addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (!b) return; goMenu.hidden = true; goToPlace(b.dataset.go); });
  document.addEventListener("click", (e) => { if (!goMenu.hidden && !e.target.closest(".go-wrap")) goMenu.hidden = true; });
}
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || !IMM.open) return;
  if ($("tourCard") && !$("tourCard").hidden) return;
  if ($("immSheet") && !$("immSheet").hidden) { closeSheet(); return; }
  exitCampus();
});
if ($("enterBtn1")) $("enterBtn1").addEventListener("click", enterCampus);
if ($("immExit")) $("immExit").addEventListener("click", exitCampus);
function wallHit(x, y) {
  for (const z of IMM_ZONES) {
    if (x > z.x - 6 && x < z.x + z.w + 6 && Math.abs(y - z.y) < 12) return true;
    if (y > z.y - 6 && y < z.y + z.h * 0.55 + 12 && (Math.abs(x - z.x) < 12 || Math.abs(x - (z.x + z.w)) < 12)) return true;
  }
  /* Faculty Row wave: extra wall segments (corridor sides, Greg's office box) in IMM px, registered by buildHallway */
  const hw = window.__swHallWalls || [];
  for (const s of hw) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1, L2 = dx * dx + dy * dy || 1;
    let t = ((x - s.x1) * dx + (y - s.y1) * dy) / L2; t = Math.max(0, Math.min(1, t));
    const px = s.x1 + t * dx, py = s.y1 + t * dy;
    if (Math.hypot(x - px, y - py) < 10) return true;
  }
  return false;
}
let sitHintEl = null;
function syncSitHint() {
  if (!sitHintEl) { sitHintEl = document.createElement("button"); sitHintEl.id = "sitHint"; sitHintEl.style.cssText = "position:fixed;left:50%;bottom:108px;transform:translateX(-50%);z-index:999;background:rgba(15,25,45,.88);color:#fff;border:1px solid rgba(255,255,255,.25);padding:9px 18px;border-radius:999px;font:600 14px system-ui;cursor:pointer;backdrop-filter:blur(6px)"; sitHintEl.addEventListener("click", () => toggleSit()); document.body.appendChild(sitHintEl); }
  if (!IMM.open) { sitHintEl.style.display = "none"; return; }
  if (IMM.sitting) { sitHintEl.style.display = "block"; sitHintEl.textContent = "Stand up (E)"; }
  else if (IMM.nearSeat) { sitHintEl.style.display = "block"; sitHintEl.textContent = "Sit here (E)"; }
  else sitHintEl.style.display = "none";
}
let doorHintEl = null;
function syncDoorHint() {
  if (!doorHintEl) { doorHintEl = document.createElement("button"); doorHintEl.id = "doorHint"; doorHintEl.style.cssText = "position:fixed;left:50%;bottom:152px;transform:translateX(-50%);z-index:999;background:rgba(15,25,45,.88);color:#fff;border:1px solid rgba(255,255,255,.25);padding:9px 18px;border-radius:999px;font:600 14px system-ui;cursor:pointer;backdrop-filter:blur(6px)"; doorHintEl.addEventListener("click", () => { if (IMM.nearDoor) openHallDoor(IMM.nearDoor); }); document.body.appendChild(doorHintEl); }
  if (!IMM.open || !IMM.nearDoor) { doorHintEl.style.display = "none"; return; }
  doorHintEl.style.display = "block";
  doorHintEl.textContent = IMM.nearDoor.exit ? "Step back into the hall (E)" : IMM.nearDoor.twin ? "Meet the twin (E)" : IMM.nearDoor.greg ? "Step into the office (E)" : "Open " + IMM.nearDoor.name + "'s office (E)";
}
function openHallDoor(d) {
  if (!d) return;
  if (IMM.sitting) standUp();
  if (d.exit) { IMM.x = IMM.tx = 1682; IMM.y = IMM.ty = 1032; IMM.dirX = -1; IMM.dirY = 0; try { T3.camSnap = true; } catch (err) {} showToast("Faculty Row. Every door on the hall is an office."); return; }
  if (d.twin) { const g = hallOffices().find((o) => normName(o.name) === "greg lucas"); if (g) { openSheet("facultyRowPanel", "Faculty Row"); renderOffice(g, null); } return; }
  if (d.greg && typeof T3 !== "undefined" && T3.officeReady) { IMM.x = IMM.tx = 1904; IMM.y = IMM.ty = 1203; IMM.dirX = 0; IMM.dirY = -1; try { T3.camSnap = true; } catch (err) {} showToast("Prof. Greg Lucas's office. The twin demo stands by the desk."); return; }
  if (d.greg) showToast("The modeled office is still loading. The office panel has everything in the meantime.");
  if (d.office) { openSheet("facultyRowPanel", "Faculty Row"); renderOffice(d.office, null); }
}
function standUp() { if (IMM.sitting) { IMM.sitting = null; if (typeof T3 !== "undefined" && T3.youAv) sitPose(T3.youAv, false); you.el.classList.remove("sitting"); syncSitHint(); } }
function toggleSit() {
  if (!IMM.sitting && IMM.nearDoor) { openHallDoor(IMM.nearDoor); return; }
  if (IMM.sitting) { standUp(); return; }
  const st = IMM.nearSeat; if (!st) return;
  IMM.x = IMM.tx = st.x * 20 + 1100; IMM.y = IMM.ty = st.z * 20 + 700;
  IMM.dirX = Math.sin(st.ry); IMM.dirY = Math.cos(st.ry);
  IMM.sitting = st; IMM.moving = false;
  you.el.classList.add("sitting");
  if (typeof T3 !== "undefined" && T3.youAv) sitPose(T3.youAv, true);
  syncSitHint();
}
function immLoop(now) {
  window.__immAlive = true;
  if (IMM.open) {
    const dtF = Math.max(0.25, Math.min(3, (((now || performance.now()) - (IMM.lastT || (now || performance.now()))) / 16.667) || 1)); IMM.lastT = now || performance.now();
    IMM.frame++;
    let fwd = 0, rgt = 0;
    if (immKeys.ArrowUp || immKeys.w || PAD.up) fwd += 1;
    if (immKeys.ArrowDown || immKeys.s || PAD.down) fwd -= 1;
    if (immKeys.ArrowRight || immKeys.d || PAD.right) rgt += 1;
    if (immKeys.ArrowLeft || immKeys.a || PAD.left) rgt -= 1;
    if (fwd || rgt) {
      let mx, my;
      if (IMM.mode === "3d" && typeof T3 !== "undefined" && T3.yaw !== undefined) { const yaw = T3.yaw; mx = (-Math.sin(yaw)) * fwd + Math.cos(yaw) * rgt; my = (-Math.cos(yaw)) * fwd + (-Math.sin(yaw)) * rgt; }
      else { mx = rgt; my = -fwd; }
      if (IMM.sitting) standUp();
      const len = Math.hypot(mx, my) || 1, sp = (immKeys.Shift ? 8.16 : 4.8) * dtF; // walk speeds tuned down 20 percent on Greg's live feedback, 2026-11-29 (was 10.2 sprint / 6 walk)
      const nx = Math.max(40, Math.min(WORLD_W - 40, IMM.x + (mx / len) * sp)), ny = Math.max(40, Math.min(WORLD_H - 40, IMM.y + (my / len) * sp));
      if (!wallHit(nx, IMM.y)) IMM.x = nx;
      if (!wallHit(IMM.x, ny)) IMM.y = ny;
      IMM.tx = IMM.x; IMM.ty = IMM.y;
      IMM.moving = true; IMM.dirX = mx / len; IMM.dirY = my / len;
    }
    const dx = IMM.tx - IMM.x, dy = IMM.ty - IMM.y, dist = Math.hypot(dx, dy);
    IMM.sprinting = !!(immKeys.Shift && dist > 4);
    if (dist > 4) {
      if (IMM.sitting) standUp();
      const s = Math.min(dist, Math.max(1.12, Math.min(4.48, dist * 0.16)) * dtF); // click-to-walk approach caps tuned down 20 percent with the WASD speeds (was 1.4 floor / 5.6 cap)
      const ox = IMM.x, oy = IMM.y;
      const nx = IMM.x + (dx / dist) * s, ny = IMM.y + (dy / dist) * s;
      if (!wallHit(nx, IMM.y)) IMM.x = nx;
      if (!wallHit(IMM.x, ny)) IMM.y = ny;
      if (Math.hypot(IMM.x - ox, IMM.y - oy) < 0.4) { IMM.stallN = (IMM.stallN || 0) + 1; if (IMM.stallN > 80) { IMM.tx = IMM.x; IMM.ty = IMM.y; IMM.stallN = 0; } } else IMM.stallN = 0;
      you.el.classList.add("walking");
      IMM.moving = true; IMM.dirX = dx / dist; IMM.dirY = dy / dist;
    } else { you.el.classList.remove("walking"); if (!(fwd || rgt)) IMM.moving = false; }
    if (IMM.mode !== "3d") { you.el.style.left = IMM.x + "px"; you.el.style.top = IMM.y + "px"; you.el.style.zIndex = 9; }
    const vw = immWrap.clientWidth, vh = immWrap.clientHeight;
    const dcx = Math.max(0, Math.min(Math.max(0, WORLD_W - vw), IMM.x - vw / 2));
    const dcy = Math.max(0, Math.min(Math.max(0, WORLD_H - vh), IMM.y - vh / 2));
    const ck = 1 - Math.pow(1 - 0.09, dtF); IMM.camX += (dcx - IMM.camX) * ck; IMM.camY += (dcy - IMM.camY) * ck;
    if (IMM.mode !== "3d") immWorld.style.transform = "translate(" + (-IMM.camX) + "px," + (-IMM.camY) + "px)";
    you.x = (IMM.x / WORLD_W) * 100; you.y = (IMM.y / WORLD_H) * 100;
    if (typeof T3 !== "undefined" && T3.seats) { let ns = null; for (const st of T3.seats) { if (Math.hypot(st.x * 20 + 1100 - IMM.x, st.z * 20 + 700 - IMM.y) < 60) { ns = st; break; } } IMM.nearSeat = ns; }
    syncSitHint();
    if (typeof T3 !== "undefined" && T3.hallDoors) { let nd = null; for (const dr of T3.hallDoors) { if (Math.hypot(dr.immX - IMM.x, dr.immY - IMM.y) < 64) { nd = dr; break; } } IMM.nearDoor = nd; }
    syncDoorHint();
    const z = immZoneAt(IMM.x, IMM.y + 40);
    if ((z ? z.id : null) !== IMM.zone) updateImmCard(z);
    const fx = IMM.x, fy = IMM.y + 40;
    const p = IMM_PORTALS.find((p) => fx >= p.x - 26 && fx <= p.x + p.w + 26 && fy >= p.y - 26 && fy <= p.y + p.h + 26);
    if (p && $("immSheet").hidden && IMM.dwellLatch !== p.id) {
      if (IMM.dwellId === p.id) { IMM.dwellIdx = IMM_PORTALS.indexOf(p); IMM.dwellMs = (IMM.dwellMs || 0) + dtF * 16.667; IMM.dwellT = IMM.dwellMs / 16.667; if (IMM.dwellMs > 1700) { if (p.id === "faculty") goToPlace("faculty"); else openSheet(p.sheet, p.title); IMM.dwellLatch = p.id; IMM.dwellId = null; IMM.dwellMs = 0; IMM.dwellT = 0; IMM.dwellIdx = -1; } }
      else { IMM.dwellId = p.id; IMM.dwellMs = 0; IMM.dwellT = 0; }
      if (p.el) p.el.style.boxShadow = "0 0 " + Math.round(10 + ((IMM.dwellMs || 0) / 1700) * 40) + "px rgba(242,101,34,.9)";
    } else { IMM.dwellId = null; IMM.dwellMs = 0; IMM.dwellT = 0; IMM.dwellIdx = -1; if (!p) IMM.dwellLatch = null; IMM_PORTALS.forEach((q) => { if (q.el && q.el.style.boxShadow) q.el.style.boxShadow = ""; }); }
    if (IMM.frame % 90 === 0) {
      document.querySelectorAll("#space2d .person.remote").forEach((el) => immWorld.appendChild(el));
      const tally = {};
      document.querySelectorAll(".person.remote").forEach((el) => {
        const zx = (parseFloat(el.style.left) || 50) / 100 * WORLD_W, zy = (parseFloat(el.style.top) || 50) / 100 * WORLD_H;
        const zz = immZoneAt(zx, zy); if (zz) tally[zz.id] = (tally[zz.id] || 0) + 1;
      });
      IMM_ZONES.forEach((z) => { if (z.el) { const c = z.el.querySelector(".zcount"); if (c) c.textContent = tally[z.id] ? tally[z.id] + (tally[z.id] === 1 ? " person inside" : " people inside") : ""; } });
    }
  }
  requestAnimationFrame(immLoop);
}
requestAnimationFrame(immLoop);

/* ---------- The 3D campus ---------- */
if (window.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.roundRect) { CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); return this; }; }
const PERF_MOBILE = (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) || window.innerWidth < 860;
const PR_CAP = PERF_MOBILE ? 1.25 : 1.5;
IMM.view = "walk";
const T3 = { ready: false, remoteMeshes: new Map(), frame: 0 };
const ZONE3_COLORS = { studioA: 0x2b4c8c, simlab: 0x12708c, studioB: 0x6d3fc4, commons: 0x9a5a24, critique: 0x1d8a68, defense: 0x93322e, library: 0x8a6a1c, gallery: 0xa8780f, classroom: 0x2563eb, faculty: 0x1f3a5f };
/* Wave C2 (look spec Section 1): the value ladder. Floors step down from white, the trim ring is slate, text colors live in the navy family or orangeText only */
const SW3 = { wall: 0xF4F2ED, wallFeature: 0xE9E2D2, wallTrim: 0xE3DED2, plinth: 0xB9B2A4, ground: 0x9AA78F, led: 0x2E7CF6, wood: 0xA9805A, woodDark: 0x6E5136, fabric: 0xD8D3C8, slate: 0x46536B, navy: 0x0F2040, navyText: 0x16294F, bodyText: 0x33475E, orange: 0xF26522, orangeText: 0x9A3F0E, gold: 0xE3A008, metal: 0x9AA7B4, metalDark: 0x5B6672, glass: 0xBFD9EA, plant: 0x4E7A45 };
const ZONE3_FLOORS = { studioA: 0xDCE0E5, studioB: 0xD9D5E2, simlab: 0x2E3440, commons: 0xE4DCCB, critique: 0xE7DFCE, defense: 0xDEDBD4, library: 0xE1D9C6, gallery: 0xEBE8E1, classroom: 0xE3DED2, faculty: 0xD9CFBB };
function w2uX(px) { return (px - 1100) / 20; }
function w2uZ(py) { return (py - 700) / 20; }
function applyImmMode() {
  IMM.tx = IMM.x; IMM.ty = IMM.y;
  T3.camSnap = true;
  try { if (!IMM.modeAuto) localStorage.setItem("sw-mode", IMM.mode); } catch (e) {}
  const is3d = IMM.mode === "3d";
  immWrap.style.display = is3d ? "none" : "";
  $("imm3d").hidden = !is3d;
  $("immModeBtn").textContent = is3d ? "2D map" : "3D campus";
  $("immViewBtn").style.display = is3d ? "" : "none";
  if (is3d) {
    try { initThree(); resizeThree(); if (!T3.ready) throw new Error("3D scene did not start"); }
    catch (e) {
      IMM.mode = "2d";
      immWrap.style.display = "";
      $("imm3d").hidden = true;
      $("immViewBtn").style.display = "none";
      $("immModeBtn").textContent = "3D campus";
      showToast("The 3D view could not start in this browser, so here is the 2D campus instead.");
    }
  }
}
if ($("immModeBtn")) $("immModeBtn").addEventListener("click", () => { IMM.modeAuto = false; IMM.mode = IMM.mode === "3d" ? "2d" : "3d"; applyImmMode(); showToast(IMM.mode === "3d" ? "3D campus. You are on the floor." : "2D map view."); });
document.addEventListener("keydown", (e) => {
  if (!IMM.open || IMM.mode !== "3d" || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if (e.key === "1") { IMM.view = "walk"; $("immViewBtn").textContent = "Overview camera"; T3.camSnap = true; }
  if (e.key === "2") { IMM.view = "over"; $("immViewBtn").textContent = "Walk camera"; }
  if (e.key === "m" || e.key === "M") $("immModeBtn").click();
});
if ($("immViewBtn")) $("immViewBtn").addEventListener("click", () => { IMM.view = IMM.view === "walk" ? "over" : "walk"; $("immViewBtn").textContent = IMM.view === "walk" ? "Overview camera" : "Walk camera"; if (IMM.view === "walk") T3.camSnap = true; });
function labelSprite(text, sub, wUnits) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = sub ? 256 : 192;
  const g = c.getContext("2d");
  g.textAlign = "center";
  g.font = "800 86px system-ui, sans-serif"; const tw = g.measureText(text).width;
  let sw = 0; if (sub) { g.font = "600 58px system-ui, sans-serif"; sw = g.measureText(sub).width; }
  const pillW = Math.min(1004, Math.max(190, Math.max(tw, sw) + 130));
  g.shadowColor = "rgba(10,22,44,0.30)"; g.shadowBlur = 22; g.shadowOffsetY = 8;
  g.fillStyle = "rgba(255,255,255,0.92)"; g.beginPath(); g.roundRect((1024 - pillW) / 2, 10, pillW, (sub ? 236 : 172), 40); g.fill();
  g.shadowColor = "transparent"; g.shadowBlur = 0; g.shadowOffsetY = 0;
  g.strokeStyle = "rgba(15,32,64,0.14)"; g.lineWidth = 3; g.beginPath(); g.roundRect((1024 - pillW) / 2, 10, pillW, (sub ? 236 : 172), 40); g.stroke();
  g.fillStyle = "#F26522"; g.beginPath(); g.roundRect((1024 - pillW) / 2 + 12, 34, 14, (sub ? 236 : 172) - 48, 7); g.fill();
  g.fillStyle = "#16294F"; g.font = "800 86px system-ui, sans-serif";
  g.fillText(text, 512, sub ? 118 : 122);
  if (sub) { g.fillStyle = "#33475E"; g.font = "600 58px system-ui, sans-serif"; g.fillText(sub, 512, 200); }
  const t = new THREE.CanvasTexture(c);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  const lw = (wUnits || 7.5) * (pillW + 20) / 1024; s.scale.set(lw, lw * (sub ? 0.255 : 0.19), 1);
  return s;
}
function badgeSprite(kind, on, speaking) {
  const c = document.createElement("canvas"); c.width = 96; c.height = 96;
  const g = c.getContext("2d");
  if (speaking && on) { g.strokeStyle = "#1d9e62"; g.lineWidth = 5; g.beginPath(); g.arc(48, 48, 43, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = on ? "#1d9e62" : "#5b6b82"; g.beginPath(); g.arc(48, 48, 42, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#fff";
  if (kind === "mic") { g.beginPath(); g.roundRect(40, 22, 16, 30, 8); g.fill(); g.fillRect(46, 56, 4, 12); g.beginPath(); g.arc(48, 40, 16, Math.PI * 0.1, Math.PI * 0.9); g.lineWidth = 5; g.strokeStyle = "#fff"; g.stroke(); }
  else { g.beginPath(); g.roundRect(22, 34, 36, 28, 5); g.fill(); g.beginPath(); g.moveTo(60, 42); g.lineTo(76, 32); g.lineTo(76, 64); g.lineTo(60, 54); g.fill(); }
  if (!on) { g.strokeStyle = "#ff6b5e"; g.lineWidth = 8; g.beginPath(); g.moveTo(24, 24); g.lineTo(72, 72); g.stroke(); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  s.scale.set(0.88, 0.88, 1);
  return s;
}
function avTex(kind) {
  window.__avTex = window.__avTex || {};
  if (window.__avTex[kind]) return window.__avTex[kind];
  const cv = document.createElement("canvas"); cv.width = cv.height = 128; const g = cv.getContext("2d");
  if (kind === "fabric") { g.fillStyle = "#808080"; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 2) { g.fillStyle = (y / 2) % 2 ? "rgba(255,255,255,0.055)" : "rgba(0,0,0,0.055)"; g.fillRect(0, y, 128, 1); } for (let x = 1; x < 128; x += 2) { g.fillStyle = (x / 2) % 2 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.05)"; g.fillRect(x, 0, 1, 128); } for (let i = 0; i < 500; i++) { const v = 108 + (Math.random() * 42 | 0); g.fillStyle = "rgb(" + v + "," + v + "," + v + ")"; g.fillRect(Math.random() * 128, Math.random() * 128, 1.6, 1.6); } }
  else { g.fillStyle = "#44536B"; g.fillRect(0, 0, 128, 128); g.lineWidth = 1; for (let d = -128; d < 256; d += 3) { g.strokeStyle = (d / 3) % 2 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)"; g.beginPath(); g.moveTo(d, 0); g.lineTo(d + 128, 128); g.stroke(); } for (let i = 0; i < 400; i++) { g.fillStyle = Math.random() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.09)"; g.fillRect(Math.random() * 128, Math.random() * 128, 1.4, 2.2); } g.fillStyle = "rgba(230,200,150,0.45)"; g.fillRect(62, 0, 2, 128); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; window.__avTex[kind] = t; return t;
}
function makeAvatar3(styleIdx, name, isYou, build, sub) {
  const st = AVATAR_STYLES[styleIdx % AVATAR_STYLES.length];
  const female = build === "female";
  const effHair = female && st.hairStyle === "short" ? "long" : st.hairStyle;
  const grp = new THREE.Group();
  const mat = (hex) => { const mm = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: 0.85 }); mm.envMapIntensity = (typeof T3 !== "undefined" && T3.iblCur) || 0.32; return mm; };
  const skin = mat(st.skin), shirt = mat(st.shirt), hairM = mat(st.hair), dark = mat("#44536B");
  skin.roughness = 0.6; hairM.roughness = 0.62; try { if (typeof T3 !== "undefined" && T3.envMap) { skin.envMap = T3.envMap; skin.envMapIntensity = 0.35; } } catch (e) {} shirt.roughness = 0.95; shirt.bumpMap = avTex("fabric"); shirt.bumpScale = 0.02; dark.map = avTex("denim"); dark.roughness = 0.92;
  const legGeo = new THREE.CylinderGeometry(0.14, 0.115, 1.0, 10); legGeo.translate(0, -0.46, 0);
  const legL = new THREE.Mesh(legGeo, dark); legL.position.set(-0.2, 1.02, 0);
  const legR = new THREE.Mesh(legGeo, dark); legR.position.set(0.2, 1.02, 0);
  const shoeGeo = new THREE.BoxGeometry(0.34, 0.15, 0.6); const shoeM = mat("#2A2D33");
  const shoeL = new THREE.Mesh(shoeGeo, shoeM); shoeL.position.set(-0.2, 0.07, 0.08);
  const shoeR = new THREE.Mesh(shoeGeo, shoeM); shoeR.position.set(0.2, 0.07, 0.08);
  const soleGeo = new THREE.BoxGeometry(0.44, 0.09, 0.72); const soleM = mat("#EDEEF0");
  const soleL = new THREE.Mesh(soleGeo, soleM); soleL.position.set(-0.2, 0.045, 0.08);
  const soleR = new THREE.Mesh(soleGeo, soleM); soleR.position.set(0.2, 0.045, 0.08);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(female ? 0.40 : 0.47, female ? 0.51 : 0.55, 1.16, 16), shirt); body.position.y = 1.58; if (!female) body.scale.x = 1.06;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.18, 0.3, 10), skin); neck.position.y = 2.28;
  const mkArm = (side) => { const g = new THREE.Group(); g.position.set(side * (female ? 0.56 : 0.66), 2.1, 0); const up = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.095, 0.52, 10), shirt); up.position.y = -0.24; const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.076, 0.52, 10), skin); fore.position.y = -0.74; const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), skin); hand.position.y = -1.03; g.add(up, fore, hand); return g; };
  const armL = mkArm(-1), armR = mkArm(1);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.37, 22, 18), skin); head.position.y = 2.50; head.scale.set(0.92, 1.06, 0.96);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.395, 20, 14), hairM); cap.scale.set(0.98, 0.66, 1.0); cap.position.y = 2.63;
  grp.add(legL, legR, shoeL, shoeR, soleL, soleR, body, neck, armL, armR, head, cap);
  const eyeM = mat("#20242c");
  const eyeGeo = new THREE.SphereGeometry(0.05, 8, 6);
  const eyeL = new THREE.Mesh(eyeGeo, eyeM); eyeL.position.set(-0.125, 2.54, 0.345);
  const eyeR = new THREE.Mesh(eyeGeo, eyeM); eyeR.position.set(0.125, 2.54, 0.345);
  const browGeo = new THREE.BoxGeometry(0.10, 0.025, 0.02);
  const browL = new THREE.Mesh(browGeo, hairM); browL.position.set(-0.125, 2.64, 0.34);
  const browR = new THREE.Mesh(browGeo, hairM); browR.position.set(0.125, 2.64, 0.34);
  grp.add(eyeL, eyeR, browL, browR);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), new THREE.MeshStandardMaterial({ color: new THREE.Color(st.skin).multiplyScalar(0.92), roughness: 0.6 })); nose.position.set(0, 2.47, 0.36); grp.add(nose);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.02, 0.012), new THREE.MeshStandardMaterial({ color: 0x7A4636, roughness: 1 })); mouth.position.set(0, 2.40, 0.362); grp.add(mouth);
  if (effHair === "bun") { const bun = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), hairM); bun.position.set(0, 2.86, -0.14); grp.add(bun); }
  if (effHair === "long") { const back = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), hairM); back.scale.set(0.92, 1.5, 0.5); back.position.set(0, 2.05, -0.3); grp.add(back); [-0.4, 0.4].forEach((sx) => { const side = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.95, 8), hairM); side.position.set(sx, 2.1, -0.02); grp.add(side); }); }
  if (isYou) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.2, 28), new THREE.MeshBasicMaterial({ color: 0xe3a008, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; grp.add(ring);
  }
  const label = labelSprite(name || "You", sub || null, 5); label.position.y = 3.3; grp.add(label);
  const micB = badgeSprite("mic", false); micB.position.set(-0.68, 3.02, 0); grp.add(micB);
  const camB = badgeSprite("cam", false); camB.position.set(0.68, 3.02, 0); grp.add(camB);
  grp.traverse((o) => { if (o.isMesh && o.geometry.type !== "CircleGeometry" && o.geometry.type !== "RingGeometry") o.castShadow = true; });
  return { grp, legL, legR, armL, armR, shoeL, shoeR, soleL, soleR, eyeL, eyeR, label, micB, camB, phase: Math.random() * 6, micOn: null, camOn: null, name: name || "" };
}
function rebuildYou3() {
  if (typeof T3 === "undefined" || !T3.youAv || !T3.scene) return;
  const old = T3.youAv; T3.scene.remove(old.grp);
  const av = makeAvatar3(you.style || 0, you.name || "You", true, you.build || "male", you.role === "Faculty" ? "Faculty" : you.role === "Guest" ? "Guest" : null);
  T3.scene.add(av.grp); T3.youAv = av;
  if (you.photo) setAvatar3Photo(av, you.photo);
}
function setAvatar3Photo(av, url) {
  if (!av || av.photoUrl === url) return;
  av.photoUrl = url;
  if (av.photoDisc) { av.grp.remove(av.photoDisc); av.photoDisc = null; }
  if (av.eyeL) { av.eyeL.visible = !url; av.eyeR.visible = !url; }
  if (!url) return;
  const img = new Image(); img.crossOrigin = "anonymous";
  img.onload = () => {
    if (av.photoUrl !== url) return;
    const cv = document.createElement("canvas"); cv.width = cv.height = 256;
    const g = cv.getContext("2d");
    g.beginPath(); g.arc(128, 128, 126, 0, Math.PI * 2); g.clip();
    const sc = Math.max(256 / img.width, 256 / img.height);
    g.drawImage(img, (256 - img.width * sc) / 2, (256 - img.height * sc) / 2, img.width * sc, img.height * sc);
    g.beginPath(); g.arc(128, 128, 123, 0, Math.PI * 2); g.lineWidth = 8; g.strokeStyle = "#ffffff"; g.stroke();
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.35, 28), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true }));
    disc.position.set(0, 2.50, 0.345);
    av.grp.add(disc); av.photoDisc = disc;
  };
  img.src = url;
}
function setBadge(av, kind, on, speaking) {
  const key = kind === "mic" ? "micOn" : "camOn";
  const skey = kind + "Speaking";
  if (av[key] === on && av[skey] === !!speaking) return;
  av[key] = on; av[skey] = !!speaking;
  const fresh = badgeSprite(kind, on, speaking);
  const oldS = kind === "mic" ? av.micB : av.camB;
  fresh.position.copy(oldS.position);
  av.grp.remove(oldS); av.grp.add(fresh);
  if (kind === "mic") av.micB = fresh; else av.camB = fresh;
}
function setAvatarName(av, name) {
  if (av.name === name) return;
  av.name = name;
  const fresh = labelSprite(name || "You", null, 5);
  fresh.position.copy(av.label.position);
  av.grp.remove(av.label); av.grp.add(fresh); av.label = fresh;
}
/* Perf wave P6: box3 shares geometries (by size) and materials (by color) across its roughly 150 calls. Callers that mutate the returned material (map, roughness, envMap assignments) must pass fresh = true for a private pair */
const __boxGeoCache = {}, __boxMatCache = {};
function box3(w, h, d, color, x, y, z, parent, fresh) {
  let geo, mat;
  if (fresh) { geo = new THREE.BoxGeometry(w, h, d); mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 }); }
  else {
    const gk = w + "|" + h + "|" + d;
    geo = __boxGeoCache[gk] || (__boxGeoCache[gk] = new THREE.BoxGeometry(w, h, d));
    mat = __boxMatCache[color] || (__boxMatCache[color] = new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  }
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); (parent || T3.scene).add(m); return m;
}
function palm3(x, z, parent) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.6, 7), new THREE.MeshStandardMaterial({ color: 0x7a5c2e, roughness: 1 }));
  trunk.position.y = 1.3; g.add(trunk);
  for (let i = 0; i < 5; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.4, 5), new THREE.MeshStandardMaterial({ color: 0x3e7d3a, roughness: 1 }));
    const a = (i / 5) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.8, 2.9, Math.sin(a) * 0.8);
    leaf.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1);
    g.add(leaf);
  }
  (parent || T3.scene).add(g); return g;
}
function shrub3(x, z, parent) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.7, 12), new THREE.MeshStandardMaterial({ color: 0xE3DED2, roughness: 0.9 }));
  pot.position.y = 0.85; g.add(pot);
  const bush = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 10), new THREE.MeshStandardMaterial({ color: 0x4E7A45, roughness: 1, flatShading: true }));
  bush.position.y = 1.9; bush.castShadow = true; g.add(bush);
  (parent || T3.scene).add(g); return g;
}
function desk3(x, z, rot, parent) {
  const g = new THREE.Group(); g.position.set(x, 0.3, z); g.rotation.y = rot || 0;
  const dtp = box3(3.4, 0.18, 1.5, 0xA9805A, 0, 0.85, 0, g, true); if (window.__woodTex) dtp.material.map = window.__woodTex;
  const monM = new THREE.MeshStandardMaterial({ color: 0x11141a, emissive: 0x9FD8FF, emissiveIntensity: 0.4, roughness: 0.5 });
  const mon1 = box3(0.9, 0.7, 0.08, 0x33475c, -0.7, 1.45, -0.4, g); mon1.material = monM;
  const mon2 = box3(0.9, 0.7, 0.08, 0x33475c, 0.8, 1.45, -0.4, g); mon2.material = monM;
  box3(0.18, 0.85, 1.3, 0x6d5133, -1.5, 0.42, 0, g);
  box3(0.18, 0.85, 1.3, 0x6d5133, 1.5, 0.42, 0, g);
  (parent || T3.scene).add(g); return g;
}
function scaleSceneEnv(root) {
  if (!root || !root.traverse) return;
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((m) => { if (m && m.isMeshStandardMaterial && !m.envMap) { m.envMapIntensity = (typeof T3 !== "undefined" && T3.iblCur) || 0.32; m.userData = m.userData || {}; m.userData.__iblScaled = true; } });
  });
}
function initThree() {
  if (T3.ready || !window.THREE) return;
  const wrap = $("imm3d");
  T3.renderer = new THREE.WebGLRenderer({ antialias: true });
  T3.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, PR_CAP));
  T3.renderer.shadowMap.enabled = !PERF_MOBILE;
  T3.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  T3.renderer.outputEncoding = THREE.sRGBEncoding;
  T3.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  T3.renderer.toneMappingExposure = 1.0;
  wrap.appendChild(T3.renderer.domElement);
  T3.scene = new THREE.Scene();
  T3.scene.background = new THREE.Color(0xA9C3DC);
  T3.scene.fog = new THREE.Fog(0xDDE5EC, 260, 460);
  { // gradient sky dome: dusk blue up top, golden horizon
    const skyC = document.createElement("canvas"); skyC.width = 4; skyC.height = 256;
    const kg = skyC.getContext("2d"); const gr = kg.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "#4F8FD0"); gr.addColorStop(0.42, "#9CC3E8"); gr.addColorStop(0.62, "#DCE9F2"); gr.addColorStop(0.72, "#F5EEDD"); gr.addColorStop(1, "#D8CBB2");
    kg.fillStyle = gr; kg.fillRect(0, 0, 4, 256);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(430, 24, 16), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(skyC), side: THREE.BackSide, fog: false }));
    T3.scene.add(dome);
    // environment reflections from a tiny procedural sky cube
    const face = (top, mid, bot) => { const c = document.createElement("canvas"); c.width = c.height = 64; const g2 = c.getContext("2d"); const gg = g2.createLinearGradient(0, 0, 0, 64); gg.addColorStop(0, top); gg.addColorStop(0.55, mid); gg.addColorStop(1, bot); g2.fillStyle = gg; g2.fillRect(0, 0, 64, 64); return c; };
    const skyFace = face("#5E97CC", "#DCE9F2", "#D8CBB2"), gndFace = face("#9A8A6C", "#7A6A50", "#5C4E38");
    const cube = new THREE.CubeTexture([skyFace, skyFace, face("#8FB6DE", "#BDD6EE", "#BDD6EE"), gndFace, skyFace, skyFace]);
    cube.needsUpdate = true;
    T3.envMap = cube;
    // Night wave B1: image-based lighting via PMREM RoomEnvironment, so PBR surfaces stop reading flat
    try {
      if (THREE.PMREMGenerator && THREE.RoomEnvironment) {
        const pmrem = new THREE.PMREMGenerator(T3.renderer);
        const envRT = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04);
        T3.scene.environment = envRT.texture;
        T3.pmremEnv = envRT.texture;
        if (window.__swHealth) window.__swHealth.ibl = "waveB1";
      }
    } catch (e) { console.error("[SW] ibl", e); }
    // soft drifting clouds
    T3.clouds = [];
    const cloudC = document.createElement("canvas"); cloudC.width = 256; cloudC.height = 128;
    const cg = cloudC.getContext("2d");
    [[70, 78, 42], [120, 62, 52], [180, 76, 40], [105, 84, 46], [150, 88, 38]].forEach(([x, y, r]) => { const rg = cg.createRadialGradient(x, y, 4, x, y, r); rg.addColorStop(0, "rgba(255,255,255,.85)"); rg.addColorStop(1, "rgba(255,255,255,0)"); cg.fillStyle = rg; cg.fillRect(0, 0, 256, 128); });
    const cloudTex = new THREE.CanvasTexture(cloudC);
    for (let i = 0; i < 7; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.38 + (i % 3) * 0.08, depthWrite: false, fog: false }));
      sp.scale.set(90 + (i % 4) * 26, 34 + (i % 3) * 9, 1);
      sp.position.set(-260 + i * 82, 74 + (i % 3) * 17, -190 + (i % 4) * 55);
      T3.scene.add(sp); T3.clouds.push(sp);
    }
  }
  T3.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 600);
  T3.camera.position.set(0, 16, 24);
  T3.camTarget = new THREE.Vector3(0, 1.5, 0);
  T3.yaw = 0; T3.pitch = 0.36; T3.dist = 17; T3.lastOrbit = 0; T3.camSnap = true;
  const hemi = new THREE.HemisphereLight(0xDCEBFF, 0xB8A88F, 0.55); T3.scene.add(hemi); T3.hemi = hemi;
  const sun = new THREE.DirectionalLight(0xFFF4E4, 0.88); sun.position.set(48, 78, 30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(PERF_MOBILE ? 1024 : 2048, PERF_MOBILE ? 1024 : 2048);
  sun.shadow.camera.left = -85; sun.shadow.camera.right = 85; sun.shadow.camera.top = 85; sun.shadow.camera.bottom = -85;
  sun.shadow.camera.far = 340; sun.shadow.bias = -0.0004;
  T3.scene.add(sun);
  // Night wave B2: keep a handle on the sun so the render loop can track the player with it
  T3.sun = sun; T3.scene.add(sun.target);
  if (window.__swHealth) window.__swHealth.b2 = "waveB2-sun-follow";
  const fill = new THREE.DirectionalLight(0xBFD6FF, 0.22); fill.position.set(-40, 30, -50); T3.scene.add(fill); T3.fill = fill;
  T3.iblCur = 0.32;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: SW3.ground, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.35; T3.scene.add(ground);
  box3(114, 0.6, 74, SW3.plinth, 0, -0.05, 0);
  // The world around the campus: Diablo Range hills, Tasman Drive, the VTA light rail, the front entrance
  [[-120, -165, 90, 16], [-30, -185, 120, 22], [70, -170, 100, 15], [150, -150, 80, 12], [-180, -120, 80, 11]].forEach(([hx, hz, hw, hh]) => {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ color: 0x7E9070, roughness: 1 }));
    hill.scale.set(hw, hh, 26); hill.position.set(hx, -2, hz); T3.scene.add(hill);
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(420, 11), new THREE.MeshStandardMaterial({ color: 0x2c3440, roughness: 1 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, -0.3, 56); road.receiveShadow = true; T3.scene.add(road);
  for (let dx = -200; dx <= 200; dx += 10) box3(4.5, 0.04, 0.5, 0xf2d13c, dx, -0.26, 56);
  box3(420, 0.1, 0.28, 0xb9c2cc, 0, -0.22, 46.4);
  box3(420, 0.1, 0.28, 0xb9c2cc, 0, -0.22, 49.6);
  const tram = new THREE.Group();
  const tramBody = box3(11, 2.9, 2.7, 0xc8cfd8, 0, 1.75, 0, tram);
  box3(11.05, 0.7, 2.75, 0xF26522, 0, 0.95, 0, tram);
  box3(9.6, 0.9, 2.78, 0x22385c, 0, 2.25, 0, tram);
  tramBody.castShadow = true;
  tram.position.set(-60, 0, 48);
  T3.scene.add(tram); T3.tram = tram;
  const plaza = box3(34, 0.3, 9, 0xd8dee8, 0, -0.18, 41.5); plaza.receiveShadow = true;
  const signC = document.createElement("canvas"); signC.width = 1024; signC.height = 128;
  const sg2 = signC.getContext("2d");
  sg2.fillStyle = "#0F2040"; sg2.beginPath(); sg2.roundRect(2, 2, 1020, 124, 15); sg2.fill();
  sg2.strokeStyle = "#e3a008"; sg2.lineWidth = 3; sg2.beginPath(); sg2.roundRect(7, 7, 1010, 114, 12); sg2.stroke();
  sg2.fillStyle = "#f5c542"; sg2.font = "800 52px system-ui, sans-serif"; sg2.textAlign = "center";
  sg2.fillText("UNIVERSITY OF SILICON VALLEY", 512, 76);
  sg2.fillStyle = "#dbe7f5"; sg2.font = "600 26px system-ui, sans-serif";
  sg2.fillText("90 E. Tasman Drive  ·  Home of the Dragons", 512, 111);
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(signC), transparent: true, depthWrite: false }));
  sign.scale.set(34, 4.25, 1); sign.position.set(0, 7.6, 41.5); T3.scene.add(sign);
  box3(0.6, 6.4, 0.6, 0x33475c, -15, 3.2, 41.5);
  box3(0.6, 6.4, 0.6, 0x33475c, 15, 3.2, 41.5);
  const floorTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(60,55,45,0.16)"; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); } for (let b = 0; b < 5; b++) { const bx = Math.random() * w, by = Math.random() * h, br = 90 + Math.random() * 80; const bg = g.createRadialGradient(bx, by, 4, bx, by, br); const dark = b < 4; bg.addColorStop(0, dark ? "rgba(0,0,0,0.028)" : "rgba(255,255,255,0.03)"); bg.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = bg; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); } for (let i = 0; i < 900; i++) { g.fillStyle = "rgba(0,0,0,0.045)"; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } for (let i = 0; i < 350; i++) { g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  const woodTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#A9805A"; g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { g.strokeStyle = "rgba(70,45,20,0.10)"; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); const y0 = Math.random() * h; g.moveTo(0, y0); for (let x = 0; x <= w; x += 16) g.lineTo(x, y0 + Math.sin(x / 30 + i) * 2); g.stroke(); } for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(60,38,16,0.16)"; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 7, 4, 0.4, 0, 7); g.fill(); } });
  woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping; window.__woodTex = woodTex; T3.woodTex = woodTex;
  IMM_ZONES.forEach((z) => {
    const cx = w2uX(z.x + z.w / 2), cz = w2uZ(z.y + z.h / 2), w = z.w / 20, d = z.h / 20, col = ZONE3_COLORS[z.id];
    const pad3 = box3(w, 0.5, d, ZONE3_FLOORS[z.id], cx, 0.25, cz, null, true); pad3.receiveShadow = true; const ft = floorTex.clone(); ft.needsUpdate = true; ft.repeat.set(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(d / 4))); pad3.material.map = ft; pad3.material.roughness = 0.92; pad3.material.envMap = T3.envMap; pad3.material.envMapIntensity = 0.25;
    box3(w + 0.8, 0.28, d + 0.8, SW3.slate, cx, 0.1, cz);
    const wallM = new THREE.MeshStandardMaterial({ color: SW3.wall, roughness: 0.96, bumpMap: avTex("fabric"), bumpScale: 0.008 });
    const mkWall = (ww, xx, zz, alongZ) => { const m = new THREE.Mesh(new THREE.BoxGeometry(alongZ ? 0.3 : ww, 3.1, alongZ ? ww : 0.3), wallM); m.position.set(xx, 1.8, zz); T3.scene.add(m); };
    mkWall(w, cx, cz - d / 2, false);
    mkWall(d * 0.55, cx - w / 2, cz - d * 0.22, true);
    mkWall(d * 0.55, cx + w / 2, cz - d * 0.22, true);
    const led = box3(w, 0.07, 0.1, SW3.led, cx, 3.02, cz - d / 2 + 0.18); led.material = new THREE.MeshStandardMaterial({ color: 0x0B1B33, emissive: SW3.led, emissiveIntensity: 0, roughness: 0.4 }); (T3.ledMats = T3.ledMats || []).push(led.material);
    const lab = labelSprite(z.name, z.sub); lab.position.set(cx, 6.2, cz - d / 2); lab.userData.hw = w / 2; lab.userData.hd = d / 2; T3.scene.add(lab); (T3.zoneLabels = T3.zoneLabels || []).push(lab);
    if (z.id === "commons") {
      const med = new THREE.Mesh(new THREE.RingGeometry(3.4, 4.4, 36), new THREE.MeshBasicMaterial({ color: 0xF26522, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
      med.rotation.x = -Math.PI / 2; med.position.set(cx, 0.53, cz); T3.scene.add(med);
      const bn1 = box3(4.6, 0.9, 1.6, SW3.wood, cx - 8, 0.95, cz + 4, T3.scene, true); bn1.material.map = woodTex;
      const bn2 = box3(4.6, 0.9, 1.6, SW3.wood, cx + 8, 0.95, cz + 4, T3.scene, true); bn2.material.map = woodTex;
      palm3(cx - 12, cz - 5); palm3(cx + 12, cz - 5);
      // Night wave B3: Commons architecture: baseboards, a warm slatted focal wall on the north face, framed entries, and a light pergola grid under the canopy
      const bbM = new THREE.MeshStandardMaterial({ color: SW3.wallTrim, roughness: 0.8 });
      const bbN = new THREE.Mesh(new THREE.BoxGeometry(w - 0.4, 0.3, 0.07), bbM); bbN.position.set(cx, 0.66, cz - d / 2 + 0.19); T3.scene.add(bbN);
      [-1, 1].forEach((sd) => { const bbS = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, d * 0.55), bbM); bbS.position.set(cx + sd * (w / 2 - 0.19), 0.66, cz - d * 0.22); T3.scene.add(bbS); });
      const backM = new THREE.MeshStandardMaterial({ color: 0x2A3242, roughness: 0.7 });
      const backP = new THREE.Mesh(new THREE.BoxGeometry(14.6, 3.0, 0.1), backM); backP.position.set(cx, 1.78, cz - d / 2 + 0.22); backP.receiveShadow = true; T3.scene.add(backP);
      const slatG = new THREE.BoxGeometry(0.55, 3.0, 0.09);
      const slatM = new THREE.MeshStandardMaterial({ color: SW3.wood, roughness: 0.6 }); slatM.map = woodTex;
      for (let i = 0; i < 11; i++) { const sl = new THREE.Mesh(slatG, slatM); sl.position.set(cx - 6.5 + i * 1.3, 1.78, cz - d / 2 + 0.3); sl.castShadow = true; T3.scene.add(sl); }
      const glowM = new THREE.MeshStandardMaterial({ color: 0x11141a, emissive: 0xffb347, emissiveIntensity: 0.8, roughness: 0.6 });
      const glowS = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.07, 0.05), glowM); glowS.position.set(cx, 0.56, cz - d / 2 + 0.3); T3.scene.add(glowS);
      const postG = new THREE.BoxGeometry(0.3, 3.1, 0.3);
      const postM = new THREE.MeshStandardMaterial({ color: SW3.woodDark, roughness: 0.55 }); postM.map = woodTex;
      const frameAt = (fx, fz, alongZ, span) => {
        [-1, 1].forEach((sd) => { const p = new THREE.Mesh(postG, postM); p.position.set(fx + (alongZ ? 0 : sd * span / 2), 1.8, fz + (alongZ ? sd * span / 2 : 0)); p.castShadow = true; T3.scene.add(p); });
        const lin = new THREE.Mesh(new THREE.BoxGeometry(alongZ ? 0.34 : span + 0.34, 0.36, alongZ ? span + 0.34 : 0.34), postM);
        lin.position.set(fx, 3.42, fz); lin.castShadow = true; T3.scene.add(lin);
      };
      frameAt(cx, cz + d / 2 - 0.15, false, 11);
      frameAt(cx - w / 2 + 0.15, cz + d * 0.28, true, 5.4);
      frameAt(cx + w / 2 - 0.15, cz + d * 0.28, true, 5.4);
      const pgM = new THREE.MeshStandardMaterial({ color: SW3.wall, roughness: 0.55 });
      const pgX = new THREE.BoxGeometry(24.4, 0.3, 0.34), pgZ = new THREE.BoxGeometry(0.34, 0.3, 16.4);
      [-6, -3, 0, 3, 6].forEach((pz) => { const bm2 = new THREE.Mesh(pgX, pgM); bm2.position.set(cx, 8.55, cz + pz); bm2.castShadow = true; T3.scene.add(bm2); });
      [-9, -3, 3, 9].forEach((px) => { const bm3 = new THREE.Mesh(pgZ, pgM); bm3.position.set(cx + px, 8.9, cz); bm3.castShadow = true; T3.scene.add(bm3); });
    }
    if (z.id === "studioA" || z.id === "studioB") { desk3(cx - 7, cz + 2, 0.2); desk3(cx + 6, cz + 3, -0.3); desk3(cx, cz - 4, 3.14); }
    if (z.id === "studioA") shrub3(cx + w / 2 - 3, cz - d / 2 + 3);
    if (z.id === "studioB") palm3(cx + w / 2 - 3, cz - d / 2 + 3);
    if (z.id === "simlab") { box3(7, 1.6, 2.2, 0x33475c, cx - 6, 1.1, cz); box3(7, 1.6, 2.2, 0x33475c, cx + 6, 1.1, cz); }
    if (z.id === "critique") { box3(4.4, 3.0, 0.25, 0xf4f6fa, cx - 6, 1.8, cz - 2); shrub3(cx + 5, cz + 2); }
    /* Wave C3 completion: the Defense zone-build table slab and slate podiums are retired too (the dressing-pass table went in C3); the Quaternius desks and chairs placed by the GLB wave are the room's only board table now */
    if (z.id === "library") { for (let i = 0; i < 3; i++) { const sh3 = box3(4.6, 3.1, 0.9, SW3.wood, cx - 6 + i * 6, 1.8, cz - 3, null, true); sh3.material.map = woodTex; } }
    if (z.id === "gallery") { const glassM = new THREE.MeshStandardMaterial({ color: SW3.glass, transparent: true, opacity: 0.3, roughness: 0.08, metalness: 0.1, envMap: T3.envMap, envMapIntensity: 1.2 }); [-5, 5].forEach((ox) => { const gp = new THREE.Mesh(new THREE.BoxGeometry(5, 3.4, 0.18), glassM); gp.position.set(cx + ox, 2.0, cz - 4); T3.scene.add(gp); }); box3(1.2, 1.5, 1.2, 0xd9dee8, cx, 1.0, cz + 3); }
  });
  // Dressing: the rooms look worked in, not staged
  function canvasTex(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return new THREE.CanvasTexture(c); }
  function screenPlane(w, h, tex, x, y, z, tilt) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: 0x05070a, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1.0, roughness: 0.32, metalness: 0.1, envMap: T3.envMap, envMapIntensity: 0.5 }));
    m.position.set(x, y, z); if (tilt) m.rotation.x = tilt;
    T3.scene.add(m); return m;
  }
  const termTex = canvasTex(512, 288, (g, w, h) => {
    g.fillStyle = "#0a1420"; g.fillRect(0, 0, w, h);
    g.font = "600 19px monospace"; let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let r = 0; r < 11; r++) { g.fillStyle = ["#39d98a", "#7cc7ff", "#ffb98a", "#e6eef9"][r % 4]; if (r % 3 === 0) { g.fillText("> agent: pressure-test the claim", 14, 30 + r * 24); } else if (r % 3 === 1) { g.fillText("$ run sim --round " + (r + 2), 14, 30 + r * 24); } let bx = 200 + rnd() * 50; const bars = 3 + Math.floor(rnd() * 3); g.globalAlpha = 0.85; for (let b = 0; b < bars; b++) { const bw = 26 + rnd() * 62; g.beginPath(); g.roundRect(bx, 30 + r * 24 - 13, bw, 9, 4); g.fill(); bx += bw + 12; if (bx > w - 40) break; } g.globalAlpha = 1; }
  });
  const boardTex = canvasTex(768, 384, (g, w, h) => {
    g.fillStyle = "#fdfefe"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#c9cfd8"; g.lineWidth = 3; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = "#0F2040"; g.font = "800 40px system-ui"; g.fillText("BOARD MEETING", 36, 62);
    g.font = "600 27px system-ui"; g.fillStyle = "#33475c";
    g.fillText("Shipped this week: the landing page is live.", 36, 118);
    g.fillText("Evidence: 14 real conversations, 3 contradict us.", 36, 160);
    g.fillText("Decision: narrow the beachhead. Defend Friday.", 36, 202);
    ["#F2CE84", "#E8A7BF", "#A9CDB4", "#A9C3E4"].forEach((col, i) => { g.fillStyle = col; g.fillRect(40 + i * 120, 250, 92, 92); g.fillStyle = "#5a4632"; g.font = "600 17px system-ui"; g.fillText(["ASK", "PROOF", "PIVOT?", "DEMO"][i], 52 + i * 120, 290); });
  });
  const artTexA = canvasTex(384, 288, (g, w, h) => { g.fillStyle = "#16263F"; g.fillRect(0, 0, w, h); g.globalAlpha = 0.55; [["#E8763A", 0.34, 0.40, 120], ["#3FA7A0", 0.62, 0.34, 96], ["#E3A008", 0.50, 0.52, 74]].forEach(([cc, fx, fy, rr]) => { g.strokeStyle = cc; g.lineWidth = 17; g.beginPath(); g.arc(w * fx, h * fy, rr, 0, 7); g.stroke(); }); g.globalAlpha = 0.85; g.fillStyle = "#F4EEE2"; g.fillRect(0, h * 0.68, w, 9); g.globalAlpha = 0.04; g.fillStyle = "#ffffff"; for (let i = 0; i < 400; i++) g.fillRect(Math.random() * w, Math.random() * h, 1.4, 1.4); g.globalAlpha = 1; });
  const artTexB = canvasTex(384, 288, (g, w, h) => { g.fillStyle = "#0F2040"; g.fillRect(0, 0, w, h); g.strokeStyle = "#39d98a"; g.lineWidth = 5; g.beginPath(); for (let x = 0; x <= w; x += 8) { const y = h / 2 + Math.sin(x / 34) * 52 * Math.sin(x / 130); x === 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); g.fillStyle = "#e3a008"; g.font = "800 30px system-ui"; g.fillText("SIGNAL / NOISE", 28, 48); });
  const ledStripMat = new THREE.MeshStandardMaterial({ color: 0x0B1B33, emissive: SW3.led, emissiveIntensity: 2.3, roughness: 0.4 });
  const zoneC = (id) => { const z = IMM_ZONES.find((x) => x.id === id); return { cx: w2uX(z.x + z.w / 2), cz: w2uZ(z.y + z.h / 2), w: z.w / 20, d: z.h / 20 }; };
  { const s = zoneC("simlab");
    screenPlane(5.8, 3.2, termTex, s.cx - 6, 2.6, s.cz - 1.4, -0.32);
    screenPlane(5.8, 3.2, termTex, s.cx + 6, 2.6, s.cz - 1.4, -0.32); }
  { const s = zoneC("studioA");
    screenPlane(9.5, 4.6, boardTex, s.cx + s.w / 2 - 0.45, 2.9, s.cz, -Math.PI / 2); }
  { const s = zoneC("studioB");
    for (let i = 0; i < 3; i++) {
      const cab = box3(1.6, 3.6, 1.4, 0x232a35, s.cx + s.w / 2 - 2.2, 2.1, s.cz - 6 + i * 5.5);
      cab.castShadow = true;
      const cst = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.2, 0.06), ledStripMat); cst.position.set(s.cx + s.w / 2 - 2.95, 2.1, s.cz - 6 + i * 5.5 - 0.72); T3.scene.add(cst);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.5), new THREE.MeshStandardMaterial({ color: 0x05070a, emissive: 0xffffff, emissiveMap: (i % 2 ? artTexB : artTexA), emissiveIntensity: 1.0, roughness: 0.32, metalness: 0.1, envMap: T3.envMap, envMapIntensity: 0.5 }));
      scr.position.set(s.cx + s.w / 2 - 3.05, 2.9, s.cz - 6 + i * 5.5); scr.rotation.y = -Math.PI / 2; scr.rotation.x = -0.18;
      T3.scene.add(scr);
    } }
  { const s = zoneC("library");
    const bookCols = [0xB5503C, 0xD9A03C, 0x3E7C7B, 0x6E87AC, 0xE8763A, 0x7A6A9E, 0x4C9A6E, 0x46536B];
    for (let sh = 0; sh < 3; sh++) for (let row = 0; row < 2; row++) for (let b = 0; b < 8; b++) {
      box3(0.34, 0.95 + (b % 3) * 0.12, 0.5, bookCols[(sh * 7 + row * 3 + b) % 8], s.cx - 7.6 + sh * 6 + b * 0.44, 1.55 + row * 1.25, s.cz - 3);
    } }
  { const s = zoneC("gallery");
    screenPlane(4.2, 2.7, artTexA, s.cx - 5, 2.05, s.cz - 4 + 0.18, 0);
    screenPlane(4.2, 2.7, artTexB, s.cx + 5, 2.05, s.cz - 4 + 0.18, 0); }
  T3.portals = [];
  IMM_PORTALS.forEach((p) => {
    const cx = w2uX(p.x + p.w / 2), cz = w2uZ(p.y + p.h / 2), alongZ = p.h > p.w;
    const span = (alongZ ? p.h : p.w) / 20;
    const g = new THREE.Group(); g.position.set(cx, 0, cz);
    const postG = new THREE.BoxGeometry(0.55, 4.6, 0.55);
    const pm = new THREE.MeshStandardMaterial({ color: SW3.wall, metalness: 0.3, roughness: 0.4 });
    const p1 = new THREE.Mesh(postG, pm), p2 = new THREE.Mesh(postG, pm);
    if (alongZ) { p1.position.set(0, 2.3, -span / 2); p2.position.set(0, 2.3, span / 2); }
    else { p1.position.set(-span / 2, 2.3, 0); p2.position.set(span / 2, 2.3, 0); }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(alongZ ? 0.55 : span + 0.6, 0.6, alongZ ? span + 0.6 : 0.55), pm);
    beam.position.y = 4.7;
    if (!T3.__curtainAlpha) { const ac = document.createElement("canvas"); ac.width = 64; ac.height = 256; const ag = ac.getContext("2d"); const agr = ag.createLinearGradient(0, 0, 0, 256); agr.addColorStop(0, "rgba(255,255,255,1)"); agr.addColorStop(0.75, "rgba(255,255,255,0.35)"); agr.addColorStop(1, "rgba(255,255,255,0.12)"); ag.fillStyle = agr; ag.fillRect(0, 0, 64, 256); T3.__curtainAlpha = new THREE.CanvasTexture(ac); }
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(span, 4.4), new THREE.MeshBasicMaterial({ color: 0xF26522, transparent: true, opacity: 0.11, alphaMap: T3.__curtainAlpha, side: THREE.DoubleSide, depthWrite: false }));
    const strip = new THREE.Mesh(new THREE.BoxGeometry(alongZ ? 0.12 : span, 0.06, alongZ ? span : 0.12), new THREE.MeshStandardMaterial({ color: 0x0B1B33, emissive: SW3.led, emissiveIntensity: 2.3, roughness: 0.4 }));
    strip.position.y = 4.32;
    curtain.position.y = 2.2; if (alongZ) curtain.rotation.y = Math.PI / 2;
    g.add(p1, p2, beam, curtain, strip);
    T3.scene.add(g);
    T3.portals.push({ pm, curtain });
    const lab = labelSprite(p.name); lab.position.set(cx, 6.4, cz); T3.scene.add(lab); (T3.zoneLabels = T3.zoneLabels || []).push(lab);
  });
  // ---- The graphics push: architecture, vegetation, water, air (all guarded; the core scene stands without it) ----
  try {
    if (!PERF_MOBILE && THREE.EffectComposer && THREE.RenderPass && THREE.UnrealBloomPass && THREE.ShaderPass && THREE.FXAAShader) {
      T3.composer = new THREE.EffectComposer(T3.renderer);
      T3.composer.addPass(new THREE.RenderPass(T3.scene, T3.camera));
      T3.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(1280, 720), 0.38, 0.55, 0.85);
      T3.composer.addPass(T3.bloom);
      T3.fxaa = new THREE.ShaderPass(THREE.FXAAShader);
      T3.composer.addPass(T3.fxaa);
    }
  } catch (e) { T3.composer = null; }
  try {
    // Commons canopy: four columns, a floating roof, a warm underglow for golden hour
    [[-13, -8], [13, -8], [-13, 8], [13, 8]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 9, 10), new THREE.MeshStandardMaterial({ color: SW3.metal, roughness: 0.35, metalness: 0.8, envMap: T3.envMap, envMapIntensity: 0.9 }));
      col.position.set(px, 4.5, pz); col.castShadow = true; T3.scene.add(col);
    });
    const beamM = new THREE.MeshStandardMaterial({ color: SW3.wall, roughness: 0.5, metalness: 0.2, envMap: T3.envMap, envMapIntensity: 0.6 });
    [[0, -8, 24.8, 0.8], [0, 8, 24.8, 0.8], [-12, 0, 0.8, 16.8], [12, 0, 0.8, 16.8]].forEach(([bx, bz, bw, bd]) => { const bm = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.7, bd), beamM); bm.position.set(bx, 9.4, bz); bm.castShadow = true; T3.scene.add(bm); });
    const canopyGlass = new THREE.Mesh(new THREE.BoxGeometry(24, 0.15, 16), new THREE.MeshStandardMaterial({ color: SW3.glass, transparent: true, opacity: 0.3, roughness: 0.08, metalness: 0.1, envMap: T3.envMap, envMapIntensity: 1.2 }));
    canopyGlass.position.set(0, 9.4, 0); T3.scene.add(canopyGlass);
    const ledM2 = new THREE.MeshStandardMaterial({ color: 0x0B1B33, emissive: SW3.led, emissiveIntensity: 2.3, roughness: 0.4 });
    [[0, -7.6, 23.6, 0.1], [0, 7.6, 23.6, 0.1], [-11.6, 0, 0.1, 15.2], [11.6, 0, 0.1, 15.2]].forEach(([bx, bz, bw, bd]) => { const sm = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.06, bd), ledM2); sm.position.set(bx, 9.0, bz); T3.scene.add(sm); });
    const skyDisc = new THREE.Mesh(new THREE.CircleGeometry(5, 26), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xFFF3D6, emissiveIntensity: 0.5 }));
    skyDisc.rotation.x = Math.PI / 2; skyDisc.position.set(0, 9.28, 0); T3.scene.add(skyDisc);
    // The glass tower behind Faculty Row, windows lighting up for the evening
    const facC = document.createElement("canvas"); facC.width = 1024; facC.height = 256;
    const fg = facC.getContext("2d");
    fg.fillStyle = "#1c2f4d"; fg.fillRect(0, 0, 1024, 256);
    let fseed = 13; const frnd = () => { fseed = (fseed * 16807) % 2147483647; return fseed / 2147483647; };
    for (let r2 = 0; r2 < 6; r2++) for (let c2 = 0; c2 < 24; c2++) {
      const lit = frnd();
      fg.fillStyle = lit > 0.78 ? "#ffd9a0" : lit > 0.6 ? "#9db8d9" : "#2c4568";
      fg.fillRect(14 + c2 * 42, 14 + r2 * 40, 30, 26);
    }
    const facTex = new THREE.CanvasTexture(facC);
    const emC = document.createElement("canvas"); emC.width = 512; emC.height = 128;
    const eg = emC.getContext("2d"); eg.fillStyle = "#000000"; eg.fillRect(0, 0, 512, 128);
    let eseed = 13; const ernd = () => { eseed = (eseed * 16807) % 2147483647; return eseed / 2147483647; };
    for (let r3 = 0; r3 < 6; r3++) for (let c3 = 0; c3 < 24; c3++) { const lit2 = ernd(); if (lit2 > 0.6) { eg.fillStyle = lit2 > 0.78 ? "#FFD9A0" : "#46648C"; eg.fillRect(7 + c3 * 21, 7 + r3 * 20, 15, 13); } }
    const emTex = new THREE.CanvasTexture(emC);
    const towerSide = new THREE.MeshStandardMaterial({ color: 0x22385c, roughness: 0.7, metalness: 0.2, envMap: T3.envMap, envMapIntensity: 0.5 });
    const towerFace = new THREE.MeshStandardMaterial({ map: facTex, emissive: 0xffffff, emissiveMap: emTex, emissiveIntensity: 0.9, roughness: 0.35, metalness: 0.3, envMap: T3.envMap, envMapIntensity: 0.8 });
    const tower = new THREE.Mesh(new THREE.BoxGeometry(92, 17, 14), [towerSide, towerSide, towerSide, towerSide, towerFace, towerSide]);
    tower.position.set(0, 8.5, -53); T3.scene.add(tower);
    box3(92, 0.7, 0.7, 0xF26522, 0, 17.2, -46.2);
    // Trees, instanced: one draw call for trunks, one for canopies
    const treePts = [[-52, -28], [-52, 2], [-52, 30], [52, -28], [52, 2], [52, 30], [-25, 31], [25, 31], [-42, -34], [42, -34], [-58, 44], [58, 44], [-38, 34], [38, 34]];
    const dummy = new THREE.Object3D();
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.26, 1.9, 7), new THREE.MeshStandardMaterial({ color: 0x7a5c2e, roughness: 1 }), treePts.length);
    const canopies = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ roughness: 1 }), treePts.length * 2);
    treePts.forEach(([tx, tz], i) => {
      dummy.position.set(tx, 0.95, tz); dummy.scale.setScalar(1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tx, 3.3, tz); dummy.scale.setScalar(1.7 + (i % 3) * 0.3); dummy.updateMatrix();
      canopies.setMatrixAt(i * 2, dummy.matrix);
      canopies.setColorAt(i * 2, new THREE.Color().setHSL(0.29 + (i % 4) * 0.02, 0.34, 0.36 + (i % 3) * 0.04));
      dummy.position.set(tx + 0.8, 2.6, tz + 0.3); dummy.scale.setScalar(1.1); dummy.updateMatrix();
      canopies.setMatrixAt(i * 2 + 1, dummy.matrix);
      canopies.setColorAt(i * 2 + 1, new THREE.Color().setHSL(0.26 + (i % 3) * 0.02, 0.36, 0.4));
    });
    trunks.castShadow = true; canopies.castShadow = true;
    T3.scene.add(trunks); T3.scene.add(canopies);
    // Hedges along the entrance plaza
    [[-11, 37.6], [11, 37.6], [-11, 45.6], [11, 45.6]].forEach(([hx, hz]) => { const hd = box3(13, 1.05, 1.1, 0x2e4a2a, hx, 0.45, hz); hd.castShadow = true; });
    shrub3(-9.5, 38.2); shrub3(9.5, 38.2);
    // The entrance fountain: stone basin, reflective water, expanding rings
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.4, 0.9, 26), new THREE.MeshStandardMaterial({ color: 0x9aa4b2, roughness: 0.8 }));
    basin.position.set(0, 0.42, 41.5); basin.castShadow = true; T3.scene.add(basin);
    const water = new THREE.Mesh(new THREE.CircleGeometry(3.65, 26), new THREE.MeshStandardMaterial({ color: 0x3f7fbf, roughness: 0.12, metalness: 0.15, envMap: T3.envMap, envMapIntensity: 1.1, transparent: true, opacity: 0.94 }));
    water.rotation.x = -Math.PI / 2; water.position.set(0, 0.86, 41.5); T3.scene.add(water);
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.5, 8), new THREE.MeshStandardMaterial({ color: 0xbfe0ff, roughness: 0.2, transparent: true, opacity: 0.8 }));
    jet.position.set(0, 1.5, 41.5); T3.scene.add(jet);
    T3.rings = [0, 0.33, 0.66].map((off) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.06, 30), new THREE.MeshBasicMaterial({ color: 0xd8ecff, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(0, 0.9, 41.5); T3.scene.add(m);
      return { m, off };
    });
    // Dragon flame medallion inlaid in the Commons floor
    const medC = document.createElement("canvas"); medC.width = medC.height = 512;
    const mg = medC.getContext("2d");
    mg.strokeStyle = "#e3a008"; mg.lineWidth = 10;
    mg.beginPath(); mg.arc(256, 256, 238, 0, Math.PI * 2); mg.stroke();
    mg.beginPath(); mg.arc(256, 256, 148, 0, Math.PI * 2); mg.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, fx = 256 + Math.cos(a) * 193, fy = 256 + Math.sin(a) * 193;
      mg.save(); mg.translate(fx, fy); mg.rotate(a + Math.PI / 2);
      mg.fillStyle = i % 2 ? "#F26522" : "#f5c542";
      mg.beginPath(); mg.moveTo(0, -26); mg.quadraticCurveTo(13, 2, 0, 24); mg.quadraticCurveTo(-13, 2, 0, -26); mg.fill();
      mg.restore();
    }
    mg.fillStyle = "#f5c542";
    mg.beginPath(); mg.moveTo(256, 168); mg.quadraticCurveTo(282, 226, 322, 252); mg.quadraticCurveTo(282, 268, 268, 300); mg.quadraticCurveTo(256, 330, 244, 300); mg.quadraticCurveTo(230, 268, 190, 252); mg.quadraticCurveTo(230, 226, 256, 168); mg.fill();
    const med = new THREE.Mesh(new THREE.CircleGeometry(4.35, 36), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(medC), transparent: true, depthWrite: false }));
    med.rotation.x = -Math.PI / 2; med.position.set(0, 0.545, 0); T3.scene.add(med);
    // Pennant flags around the Commons
    T3.flags = [];
    const flagC = document.createElement("canvas"); flagC.width = 256; flagC.height = 96;
    const fl = flagC.getContext("2d");
    fl.fillStyle = "#0F2040"; fl.fillRect(0, 0, 256, 96);
    fl.fillStyle = "#F26522"; fl.beginPath(); fl.moveTo(28, 20); fl.quadraticCurveTo(46, 44, 62, 50); fl.quadraticCurveTo(44, 58, 40, 78); fl.quadraticCurveTo(24, 52, 28, 20); fl.fill();
    fl.fillStyle = "#fff"; fl.font = "800 44px system-ui"; fl.fillText("USV", 84, 63);
    const flagTex = new THREE.CanvasTexture(flagC);
    [[-15, -11], [15, -11], [-15, 11], [15, 11]].forEach(([px, pz], i) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 6.6, 8), new THREE.MeshStandardMaterial({ color: 0xb9c2cc, metalness: 0.7, roughness: 0.35, envMap: T3.envMap }));
      pole.position.set(px, 3.3, pz); pole.castShadow = true; T3.scene.add(pole);
      const fgeo = new THREE.PlaneGeometry(3.4, 1.15); fgeo.translate(1.7, 0, 0);
      const flag = new THREE.Mesh(fgeo, new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide }));
      flag.position.set(px, 5.8, pz); T3.scene.add(flag);
      T3.flags.push(flag);
    });
    // Golden-hour dust motes drifting in the light
    const moteGeo = new THREE.BufferGeometry();
    const mpos = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i++) { mpos[i * 3] = (Math.random() - 0.5) * 130; mpos[i * 3 + 1] = Math.random() * 16 + 0.5; mpos[i * 3 + 2] = (Math.random() - 0.5) * 85; }
    moteGeo.setAttribute("position", new THREE.BufferAttribute(mpos, 3));
    T3.motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ color: 0xFFF3D6, size: 0.32, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false }));
    T3.scene.add(T3.motes);
  } catch (e) { swFail("build:core", e); /* the core campus stands on its own */ }
  /* Perf wave P7: the sticky-note and foam canvases were painted twice, byte-identically, once in the dressing pass and once in the density pass. Paint once here and share. Foam keeps two texture objects off the one canvas because its repeat differs per wall (7 in the dressing pass, 5 in the density pass) */
  const stickyCanvas = (() => { const cv = document.createElement("canvas"); cv.width = 512; cv.height = 320; const g = cv.getContext("2d"); g.fillStyle = "#E9E4D8"; g.fillRect(0, 0, 512, 320); const cols = ["#F6D365", "#F9A8B8", "#A8D8F0", "#B8E6B8", "#F26522", "#D9C6F0", "#FDFDF5", "#FFE08A"]; for (let i = 0; i < 46; i++) { const cx2 = 26 + ((i * 83) % 430) + ((i * 31) % 26), cy2 = 24 + ((i * 97) % 248) + ((i * 29) % 24), nw = 44 + (i % 5) * 12, nh = 34 + (i % 4) * 9; g.save(); g.translate(cx2, cy2); g.rotate(((i * 41) % 41 - 20) * 0.024); g.fillStyle = "rgba(60,50,30,0.30)"; g.fillRect(-nw / 2 + 2.5, -nh / 2 + 3.5, nw, nh); g.fillStyle = cols[i % 8]; g.fillRect(-nw / 2, -nh / 2, nw, nh); g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(-nw / 2, -nh / 2, nw, 6); if (i % 3 !== 2) { g.strokeStyle = "rgba(45,45,55,0.75)"; g.lineWidth = 3.4; for (let r = 0; r < 3; r++) { g.beginPath(); g.moveTo(-nw / 2 + 6, -nh / 2 + 13 + r * 8); g.lineTo(-nw / 2 + 6 + nw * (0.45 + ((i + r) % 4) * 0.13), -nh / 2 + 13 + r * 8); g.stroke(); } } g.restore(); } return cv; })();
  const foamCanvas = (() => { const cv = document.createElement("canvas"); cv.width = cv.height = 128; const g = cv.getContext("2d"); g.fillStyle = "#1D2129"; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const mir = (x + y) % 2 === 0; const gr = mir ? g.createLinearGradient(x * 32, y * 32, x * 32 + 32, y * 32 + 32) : g.createLinearGradient(x * 32 + 32, y * 32, x * 32, y * 32 + 32); gr.addColorStop(0, "#333945"); gr.addColorStop(1, "#1D2129"); g.fillStyle = gr; g.fillRect(x * 32, y * 32, 32, 32); } g.strokeStyle = "#12151B"; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 128); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(128, i * 32); g.stroke(); } return cv; })();
  const stickyShared = new THREE.CanvasTexture(stickyCanvas);
  const foamSharedA = new THREE.CanvasTexture(foamCanvas); foamSharedA.wrapS = foamSharedA.wrapT = THREE.RepeatWrapping; foamSharedA.repeat.set(7, 1.6);
  const foamSharedB = new THREE.CanvasTexture(foamCanvas); foamSharedB.wrapS = foamSharedB.wrapT = THREE.RepeatWrapping; foamSharedB.repeat.set(5, 1.6);
  /* Realism pass: dress the rooms as the real Tasman campus spaces */
  try {
    const zc = (id) => { const z = IMM_ZONES.find((zz) => zz.id === id); return { cx: w2uX(z.x + z.w / 2), cz: w2uZ(z.y + z.h / 2), w: z.w / 20, h: z.h / 20, n: w2uZ(z.y), s: w2uZ(z.y + z.h), wE: w2uX(z.x), eE: w2uX(z.x + z.w) }; };
    const glow = (w, h, d, color, x, y, z2) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: 0x11141a, emissive: new THREE.Color(color), emissiveIntensity: 0.55, roughness: 0.6 })); m.position.set(x, y, z2); T3.scene.add(m); return m; };
    const stickyTex = stickyShared;
    const foamTex = foamSharedA;
    // The Commons as the student lounge: rug, sofa clusters, coffee tables
    try { const z = zc("commons");
      const rugTex = (() => { const cv = document.createElement("canvas"); cv.width = cv.height = 256; const g = cv.getContext("2d"); g.fillStyle = "#C0A583"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { g.fillStyle = "rgba(90,60,30,0.05)"; g.fillRect(Math.random() * 256, Math.random() * 256, 1.6, 1.6); } [[118, 5], [100, 3], [62, 3]].forEach(([rr, lw]) => { g.strokeStyle = "rgba(122,84,44,0.28)"; g.lineWidth = lw; g.beginPath(); g.arc(128, 128, rr, 0, 7); g.stroke(); }); g.fillStyle = "rgba(255,246,230,0.20)"; for (let k = 0; k < 16; k++) { const an = k / 16 * Math.PI * 2, dx = 128 + Math.cos(an) * 81, dy = 128 + Math.sin(an) * 81; g.save(); g.translate(dx, dy); g.rotate(an + Math.PI / 4); g.fillRect(-3, -3, 6, 6); g.restore(); } return new THREE.CanvasTexture(cv); })();
      const rug = new THREE.Mesh(new THREE.CircleGeometry(5.6, 26), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(z.cx, 0.53, z.cz); T3.scene.add(rug);
      [[-6.5, 2.5, 0.5], [6.5, 2.5, -0.5], [0, -6.8, 0]].forEach(([ox, oz, ry], ci) => { const g = new THREE.Group(); g.position.set(z.cx + ox, 0.5, z.cz + oz); g.rotation.y = ry; T3.scene.add(g);
        const sf1 = box3(3.6, 0.65, 1.35, SW3.slate, 0, 0.45, 0, g, true); const sf2 = box3(3.6, 1.15, 0.38, SW3.slate, 0, 0.85, -0.55, g, true);
        [sf1, sf2].forEach((m) => { m.material.bumpMap = avTex("fabric"); m.material.bumpScale = 0.03; m.material.roughness = 1.0; });
        box3(3.1, 0.16, 1.0, ci === 0 ? 0xf26522 : SW3.fabric, 0, 0.82, 0.05, g); const ct = box3(2.0, 0.44, 1.0, SW3.wood, 0, 0.24, 1.72, g, true); ct.material.map = woodTex; });
    } catch (e) { swFail("dress:commons", e); }
    // Venture Studio dressed as the Cogswell Center: sticky-note wall and standing desks
    try { const z = zc("studioA");
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(z.w * 0.66, 3.1), new THREE.MeshStandardMaterial({ map: stickyTex, roughness: 0.95 })); wall.position.set(z.cx, 1.95, z.n + 0.32); T3.scene.add(wall);
      for (let i = 0; i < 4; i++) { const x = z.cx - 9 + i * 6; box3(2.7, 0.12, 1.15, 0xf2f4f7, x, 1.06, z.cz + 2.5); const eb = box3(2.7, 0.14, 1.15, SW3.wood, x, 0.97, z.cz + 2.5, null, true); eb.material.map = woodTex; glow(1.15, 0.68, 0.06, 0x9fd8ff, x, 1.62, z.cz + 2.05); }
    } catch (e) { swFail("dress:studioA", e); }
    // Game Dev Lab: rows of glowing PC stations and a playtest screen
    try { const z = zc("studioB");
      box3(8.7, 3.4, 0.12, 0x14181F, z.cx, 2.5, z.n + 0.55);
      const sp2 = new THREE.Mesh(new THREE.PlaneGeometry(8.3, 3.0), new THREE.MeshStandardMaterial({ color: 0x05070a, emissive: 0xffffff, emissiveMap: artTexB, emissiveIntensity: 1.0, roughness: 0.32, metalness: 0.1, envMap: T3.envMap, envMapIntensity: 0.5 })); sp2.position.set(z.cx, 2.5, z.n + 0.63); T3.scene.add(sp2);
      [-3.6, 3.6].forEach((oz) => { for (let i = 0; i < 4; i++) { const x = z.cx - 8.4 + i * 5.6; box3(2.3, 0.1, 0.95, 0x3A4150, x, 0.95, z.cz + oz); glow(1.2, 0.72, 0.05, i % 2 ? 0xCFE4F7 : 0x9FD8FF, x, 1.5, z.cz + oz - 0.32); box3(0.36, 0.82, 0.72, 0x232833, x + 0.85, 0.95, z.cz + oz); const dot = glow(0.3, 0.05, 0.02, 0x2E7CF6, x + 0.85, 1.6, z.cz + oz + 0.37); dot.material.emissiveIntensity = 1.6; } });
    } catch (e) { swFail("dress:studioB", e); }
    // Simulation Lab dressed as the Dolby Atmos studio: acoustic walls, console, speaker arc
    try { const z = zc("simlab");
      const foamN = new THREE.Mesh(new THREE.PlaneGeometry(z.w * 0.84, 3.6), new THREE.MeshStandardMaterial({ map: foamTex, bumpMap: foamTex, bumpScale: 0.04, roughness: 1 })); foamN.position.set(z.cx, 2.1, z.n + 0.14); T3.scene.add(foamN);
      const foamS = foamN.clone(); foamS.rotation.y = Math.PI; foamS.position.z = z.s - 0.14; T3.scene.add(foamS);
      box3(9.2, 3.7, 0.2, 0x0d1017, z.cx, 2.3, z.n + 0.3); const cs = glow(8.4, 3.0, 0.06, 0x46586E, z.cx, 2.3, z.n + 0.45); cs.material.emissiveIntensity = 0.7;
      box3(4.4, 0.9, 1.5, 0x232833, z.cx, 1.0, z.cz + 3.4); const cst2 = glow(3.5, 0.07, 0.55, 0xffb347, z.cx, 1.5, z.cz + 3.4); cst2.material.emissiveIntensity = 0.6;
      const fl = box3(z.w * 0.8, 0.05, 0.08, SW3.led, z.cx, 0.56, z.cz); fl.material = new THREE.MeshStandardMaterial({ color: 0x0B1B33, emissive: SW3.led, emissiveIntensity: 2.3, roughness: 0.4 });
      for (let i = 0; i < 7; i++) { const a = (-70 + i * 23) * Math.PI / 180; box3(0.55, 0.8, 0.55, 0x0c0e13, z.cx + Math.sin(a) * 5.6, 1.7, z.cz - Math.cos(a) * 5.6 + 1.2); }
      [-2.4, 2.4].forEach((ox) => box3(0.5, 0.3, 0.5, 0x0c0e13, z.cx + ox, 4.6, z.cz + 0.6));
    } catch (e) { swFail("dress:simlab", e); }
    // Critique Wall: the pinboard and the long critique table
    try { const z = zc("critique");
      const pin = new THREE.Mesh(new THREE.PlaneGeometry(z.h * 0.7, 3.0), new THREE.MeshStandardMaterial({ map: stickyTex, roughness: 0.95 })); pin.rotation.y = Math.PI / 2; pin.position.set(z.wE + 0.16, 1.9, z.cz); T3.scene.add(pin);
      const ct2 = box3(7.2, 0.16, 1.7, SW3.wood, z.cx, 0.95, z.cz, null, true); ct2.material.map = woodTex;
      for (let i = 0; i < 6; i++) { box3(0.52, 0.55, 0.52, SW3.fabric, z.cx - 3 + i * 1.25, 0.8, z.cz + 1.7); box3(0.54, 0.06, 0.54, SW3.wood, z.cx - 3 + i * 1.25, 1.1, z.cz + 1.7); }
    } catch (e) { swFail("dress:critique", e); }
    // Defense Room: board table, chairs, presentation screen, seal
    try { const z = zc("defense");
      box3(7.4, 3.0, 0.12, 0x14181F, z.cx, 2.5, z.n + 0.55);
      const seal = new THREE.Mesh(new THREE.CircleGeometry(0.84, 26), new THREE.MeshStandardMaterial({ color: 0xF26522, roughness: 0.5, metalness: 0.25, emissive: 0xF26522, emissiveIntensity: 0.15 })); seal.position.set(z.cx, 4.6, z.n + 0.22); T3.scene.add(seal);
      /* Wave C3: the box3 board table and slate stools are retired; the GLB wave places two Quaternius desks and six chairs at these same coordinates and seat positions */
      const sealDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 20), new THREE.MeshStandardMaterial({ color: SW3.gold, roughness: 0.35, metalness: 0.6 })); sealDisc.rotation.x = 0; sealDisc.position.set(z.cx, 1.295, z.cz); T3.scene.add(sealDisc);
      shrub3(z.eE - 1.6, z.s - 1.6);
    } catch (e) { swFail("dress:defense", e); }
    // Learning Resource Center: reading tables, lamps, help desk
    try { const z = zc("library");
      [-3.4, 3.4].forEach((oz) => { const rt = box3(4.6, 0.15, 1.9, SW3.wood, z.cx, 0.95, z.cz + oz, null, true); rt.material.map = woodTex; [-1.5, 1.5].forEach((ox) => { box3(0.07, 0.55, 0.07, SW3.metal, z.cx + ox, 1.3, z.cz + oz); const lg = glow(0.2, 0.2, 0.2, 0xffd9a0, z.cx + ox, 1.65, z.cz + oz); lg.material.emissiveIntensity = 0.7; }); });
      box3(3.8, 1.1, 1.05, SW3.wall, z.cx, 0.55, z.s - 1.2); const hd = box3(3.9, 0.1, 1.15, SW3.wood, z.cx, 1.13, z.s - 1.2, null, true); hd.material.map = woodTex;
    } catch (e) { swFail("dress:library", e); }
    // The Gallery: plinths, glowing work, pools of light
    try { const z = zc("gallery");
      const cols = [0xE8763A, 0x3FA7A0, 0x7A6FF0];
      [-6.5, 0, 6.5].forEach((ox, i) => { box3(0.99, 0.08, 0.99, SW3.metal, z.cx + ox, 0.56, z.cz); box3(0.95, 1.1, 0.95, 0xf2f4f7, z.cx + ox, 1.05, z.cz);
        const art = new THREE.Mesh(new THREE.OctahedronGeometry(0.44), new THREE.MeshStandardMaterial({ color: 0x11141a, emissive: new THREE.Color(cols[i]), emissiveIntensity: 0.45, roughness: 0.4 })); art.position.set(z.cx + ox, 1.65, z.cz); T3.scene.add(art);
        const pool = new THREE.Mesh(new THREE.CircleGeometry(0.95, 20), new THREE.MeshBasicMaterial({ color: 0xFFE9C4, transparent: true, opacity: 0.22, depthWrite: false })); pool.rotation.x = -Math.PI / 2; pool.position.set(z.cx + ox, 0.07, z.cz); T3.scene.add(pool); });
    } catch (e) { swFail("dress:gallery", e); }
  } catch (e) { swFail("build:dressing", e); /* dressing only: the campus stands without it */ }
    const foamTexD = foamSharedB;
    const stickyTexD = stickyShared;
  /* ===== Density pass: trim, thresholds, carpets, signage, clutter (wave 2) ===== */
  try {
    const zc = (id) => { const z = IMM_ZONES.find((zz) => zz.id === id); return { cx: w2uX(z.x + z.w / 2), cz: w2uZ(z.y + z.h / 2), w: z.w / 20, h: z.h / 20, n: w2uZ(z.y), s: w2uZ(z.y + z.h), wE: w2uX(z.x), eE: w2uX(z.x + z.w) }; };
    const glowD = (w, h, d, color, x, y, z2) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: 0x11141a, emissive: new THREE.Color(color), emissiveIntensity: 0.55, roughness: 0.6 })); m.position.set(x, y, z2); T3.scene.add(m); return m; };
    /* --- shared kit --- */
    const trimGeo = new THREE.BoxGeometry(1, 1, 1);
    const trimList = [], walnutList = [], darkTrimList = [];
    const pushT = (list, x, y, z, sx, sy, sz) => list.push({ p: [x, y, z], s: [sx, sy, sz] });
    const trimRoom = (z, list, slats) => {
      pushT(list, z.cx, 0.62, z.n + 0.19, z.w - 0.4, 0.24, 0.06);
      pushT(list, z.wE + 0.19, 0.62, z.n + z.h * 0.27, 0.06, 0.24, z.h * 0.54);
      pushT(list, z.eE - 0.19, 0.62, z.n + z.h * 0.27, 0.06, 0.24, z.h * 0.54);
      pushT(list, z.cx, 3.26, z.n + 0.19, z.w - 0.4, 0.12, 0.06);
      if (slats) for (let x = z.cx - z.w / 2 + 1.6; x < z.cx + z.w / 2 - 1; x += 2.2) pushT(list, x, 1.86, z.n + 0.19, 0.09, 2.62, 0.05);
    };
    /* Perf wave P3: buildInst now actually instances. One InstancedMesh per list replaces one Mesh per piece (about 145 draw calls across the trim lists and the Defense slats) */
    const buildInst = (list, mat) => { if (!list.length) return; const im = new THREE.InstancedMesh(trimGeo, mat, list.length); const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(); list.forEach((t, i) => { P.set(t.p[0], t.p[1], t.p[2]); S.set(t.s[0], t.s[1], t.s[2]); M.compose(P, Q, S); im.setMatrixAt(i, M); }); im.instanceMatrix.needsUpdate = true; im.receiveShadow = true; T3.scene.add(im); };
    const patchTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.6, "rgba(255,255,255,0.38)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const patchMat = new THREE.MeshBasicMaterial({ map: patchTex, color: 0xFFE9C4, transparent: true, opacity: 0.15, depthWrite: false });
    const patch = (x, z, w, d, op, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat || patchMat); if (op !== undefined && !mat) { m.material = patchMat.clone(); m.material.opacity = op; } m.rotation.set(-Math.PI / 2, 0, -0.55); m.position.set(x, 0.515, z); T3.scene.add(m); return m; };
    const carpetTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = "rgba(60,50,40,0.05)"; g.fillRect((i * 37.7) % w, (i * 91.3) % h, 1.5, 1.5); } g.strokeStyle = "rgba(40,35,30,0.20)"; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); g.lineWidth = 3; g.strokeRect(30, 30, w - 60, h - 60); });
    const carpet = (x, z, w, d, tint, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: carpetTex, color: tint, roughness: 1 })); m.rotation.set(-Math.PI / 2, 0, ry || 0); m.position.set(x, 0.52, z); m.receiveShadow = true; T3.scene.add(m); return m; };
    const signTex = (name) => canvasTex(512, 128, (g, w, h) => { g.fillStyle = "#0F2040"; g.fillRect(0, 0, w, h); g.fillStyle = "#F26522"; g.fillRect(28, 22, 6, 84); g.fillStyle = "#ffffff"; g.font = "800 44px system-ui"; g.fillText(name.toUpperCase(), 52, 72); g.fillStyle = "#9db8d9"; g.font = "600 19px system-ui"; g.fillText("U N I V E R S I T Y   O F   S I L I C O N   V A L L E Y", 52, 104); });
    const sign = (id, name) => { const z = zc(id); const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshBasicMaterial({ map: signTex(name) })); m.position.set(z.cx + z.w / 4, 2.5, z.n + 0.22); T3.scene.add(m); };
    const threshold = (id, planters) => { const z = zc(id); box3(7, 0.04, 1.0, 0x3A4150, z.cx, 0.52, z.s - 0.7); if (planters) { shrub3(z.cx - 4.8, z.s - 0.7); shrub3(z.cx + 4.8, z.s - 0.7); } };
    const lapGeo = new THREE.BoxGeometry(0.92, 0.05, 0.62), lapScrGeo = new THREE.BoxGeometry(0.92, 0.6, 0.04);
    const mugGeo = new THREE.CylinderGeometry(0.07, 0.06, 0.13, 10), noteGeo = new THREE.BoxGeometry(0.55, 0.03, 0.75);
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x232833, roughness: 0.6 });
    const scrMat = new THREE.MeshStandardMaterial({ color: 0x11141a, emissive: 0x9DB8D9, emissiveIntensity: 0.5, roughness: 0.4 });
    const mugMats = [0xB5503C, 0x3E7C7B, 0xD9A03C, 0x6E87AC].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xF4F2ED, roughness: 0.95 });
    const laptop = (x, y, z) => { const b = new THREE.Mesh(lapGeo, darkMat); b.position.set(x, y + 0.03, z); T3.scene.add(b); const s = new THREE.Mesh(lapScrGeo, scrMat); s.position.set(x, y + 0.32, z - 0.3); s.rotation.x = -0.28; T3.scene.add(s); };
    const mug = (x, y, z, i) => { const m = new THREE.Mesh(mugGeo, mugMats[i % 4]); m.position.set(x, y + 0.065, z); T3.scene.add(m); };
    const notebook = (x, y, z, ry) => { const m = new THREE.Mesh(noteGeo, paperMat); m.position.set(x, y + 0.02, z); m.rotation.y = ry || 0; T3.scene.add(m); };
    const walnutMat = new THREE.MeshStandardMaterial({ color: 0x8A6A4C, map: T3.woodTex, roughness: 0.62 });
    const baffleDark = new THREE.MeshStandardMaterial({ color: 0x232833, roughness: 0.8 });
    const baffle = (z, i, mat, lenMul) => { const m = box3(z.w * (lenMul || 0.8), 0.55, 0.08, 0x232833, z.cx, 4.25, z.cz - 4.4 + i * 2.9); m.material = mat; return m; };
    const wbTex = canvasTex(256, 176, (g, w, h) => { g.fillStyle = "#FAFAF7"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(90,110,140,0.10)"; g.lineWidth = 1; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = "rgba(38,80,160,0.55)"; g.lineWidth = 3; g.beginPath(); g.moveTo(20, 130); g.bezierCurveTo(70, 60, 120, 110, 175, 45); g.stroke(); g.beginPath(); g.moveTo(24, 150); g.lineTo(110, 150); g.stroke(); g.strokeStyle = "rgba(200,60,40,0.5)"; g.beginPath(); g.moveTo(150, 150); g.lineTo(235, 60); g.lineTo(235, 150); g.closePath(); g.stroke(); });
    const posterTex = (bg, fg, label) => canvasTex(256, 340, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.globalAlpha = 0.3; g.lineWidth = 1; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.globalAlpha = 1; g.strokeStyle = fg; g.lineWidth = 5; g.beginPath(); g.arc(128, 140, 62, 0, Math.PI * 2); g.stroke(); g.strokeRect(58, 240, 140, 44); g.fillStyle = fg; g.font = "800 26px system-ui"; g.fillText(label, 62, 112); });
    /* --- Commons --- */
    try { const z = zc("commons"); trimRoom(z, trimList, true);
      carpet(z.cx - 6.5, z.cz + 2.5, 5.6, 3.8, 0xB7A67F, 0.5); carpet(z.cx + 6.5, z.cz + 2.5, 5.6, 3.8, 0xB7A67F, -0.5); carpet(z.cx, z.cz - 6.8, 5.6, 3.8, 0xB7A67F, 0);
      const bar = box3(6, 1.05, 0.9, SW3.wall, z.cx - 6.5, 1.02, z.n + 1.1); const top = box3(6.2, 0.08, 1.05, SW3.wood, z.cx - 6.5, 1.58, z.n + 1.1, null, true); top.material.map = T3.woodTex; top.material.needsUpdate = true;
      [-8.5, -6.5, -4.5].forEach((off) => { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.75, 12), new THREE.MeshStandardMaterial({ color: SW3.slate, roughness: 0.7 })); st.position.set(z.cx + off, 0.87, z.n + 2.2); st.castShadow = true; T3.scene.add(st); });
      glowD(1.5, 0.9, 0.06, 0xCFE4F7, z.cx - 7.5, 2.6, z.n + 0.22).material.emissiveIntensity = 1.0; glowD(1.5, 0.9, 0.06, 0xCFE4F7, z.cx - 5.5, 2.6, z.n + 0.22).material.emissiveIntensity = 1.0;
      for (let i = 0; i < 5; i++) mug(z.cx - 8.6 + i * 1.0, 1.62, z.n + 1.1, i);
      [-3.5, 0, 3.5].forEach((off) => { const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), darkMat); cord.position.set(z.cx + off, 8.1, z.cz); T3.scene.add(cord); const shade = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.5, 14), new THREE.MeshStandardMaterial({ color: SW3.metal, roughness: 0.4, metalness: 0.6 })); shade.position.set(z.cx + off, 6.8, z.cz); T3.scene.add(shade); const disc = new THREE.Mesh(new THREE.CircleGeometry(0.38, 16), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xFFD9A0, emissiveIntensity: 0.9 })); disc.rotation.x = Math.PI / 2; disc.position.set(z.cx + off, 6.58, z.cz); T3.scene.add(disc); });
      const bf = box3(3.6, 2.2, 0.08, SW3.woodDark, z.cx + 7.5, 2.0, z.n + 0.2, null, true); bf.material.map = T3.woodTex; bf.material.needsUpdate = true;
      const bp = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.0), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.9 })); bp.position.set(z.cx + 7.5, 2.0, z.n + 0.26); T3.scene.add(bp);
      patch(z.cx - 3, z.s - 3.4, 7, 5.5); patch(z.cx + 4, z.s - 2.6, 6, 4.5);
      sign("commons", "The Commons"); threshold("commons", false); } catch (e) { swFail("density:commons", e); }
    /* --- Venture Studio --- */
    try { const z = zc("studioA"); trimRoom(z, trimList, true);
      [-12.3, 12.3].forEach((off) => { box3(3.55, 2.45, 0.06, SW3.metal, z.cx + off, 2.0, z.n + 0.17); const wb = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.3), new THREE.MeshStandardMaterial({ map: wbTex, roughness: 0.85 })); wb.position.set(z.cx + off, 2.0, z.n + 0.21); T3.scene.add(wb); });
      for (let i = 0; i < 4; i++) { const x = z.cx - 9 + i * 6; laptop(x - 0.5, 1.12, z.cz + 2.4); mug(x + 0.8, 1.12, z.cz + 2.65, i); notebook(x + 0.45, 1.12, z.cz + 2.3, -0.3); }
      carpet(z.cx, z.cz + 2.5, 21, 5.5, 0x8E99A8, 0);
      patch(z.cx - 5, z.s - 3, 6.5, 5); patch(z.cx + 6, z.s - 2.4, 5.5, 4.5);
      sign("studioA", "Venture Studio"); threshold("studioA", true); } catch (e) { swFail("density:studioA", e); }
    /* --- Game Dev Lab --- */
    try { const z = zc("studioB"); trimRoom(z, darkTrimList, true);
      carpet(z.cx, z.cz, 19, 3.6, 0x4A5468, 0);
      [-3.6, 3.6].forEach((oz, r) => { for (let i = 0; i < 4; i++) { const x = z.cx - 8.4 + i * 5.6; box3(0.55, 0.02, 0.4, 0x14181F, x - 0.3, 1.01, z.cz + oz + 0.15); mug(x + 0.75, 1.0, z.cz + oz - 0.15, i + r * 2); } });
      [-5.5, 0, 5.5].forEach((off, i) => { box3(0.06, 2.45, 1.85, 0x14181F, z.wE + 0.18, 2.0, z.cz + off); const pp = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.3), new THREE.MeshStandardMaterial({ map: posterTex(["#274690", "#5B2A86", "#1D5C4D"][i], "#FFFFFF", ["PROTOTYPE 07", "PLAYTEST", "LEVEL UP"][i]), roughness: 0.9 })); pp.rotation.y = Math.PI / 2; pp.position.set(z.wE + 0.22, 2.0, z.cz + off); T3.scene.add(pp); });
      carpet(z.cx + 10.5, z.cz + 6.8, 5.2, 4.6, 0x5B6474, 0);
      [[9.3, SW3.fabric], [11.7, SW3.slate]].forEach((bb) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), new THREE.MeshStandardMaterial({ color: bb[1], roughness: 1 })); m.scale.set(1, 0.55, 1); m.position.set(z.cx + bb[0], 0.85, z.cz + 6.8); m.castShadow = true; T3.scene.add(m); });
      for (let i = 0; i < 4; i++) baffle(z, i, baffleDark, 0.7);
      sign("studioB", "Game Dev Lab"); threshold("studioB", true); } catch (e) { swFail("density:studioB", e); }
    /* --- Simulation Lab --- */
    try { const z = zc("simlab");
      [1, -1].forEach((sgn) => { const fm = new THREE.MeshStandardMaterial({ map: foamTexD, bumpMap: foamTexD, bumpScale: 0.04, roughness: 1 }); const fp = new THREE.Mesh(new THREE.PlaneGeometry(z.h * 0.8, 3.6), fm); fp.rotation.y = sgn * Math.PI / 2; fp.position.set(sgn > 0 ? z.wE + 0.32 : z.eE - 0.32, 2.1, z.cz); T3.scene.add(fp); });
      const standMat = new THREE.MeshStandardMaterial({ color: 0x0c0e13, roughness: 0.7 });
      const standGeo = new THREE.CylinderGeometry(0.05, 0.07, 0.8, 8), baseGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.04, 12);
      for (let i = 0; i < 7; i++) { const a = (-70 + i * 23) * Math.PI / 180, sx = z.cx + Math.sin(a) * 5.6, sz = z.cz - Math.cos(a) * 5.6 + 1.2; const st = new THREE.Mesh(standGeo, standMat); st.position.set(sx, 0.9, sz); T3.scene.add(st); const bs = new THREE.Mesh(baseGeo, standMat); bs.position.set(sx, 0.52, sz); T3.scene.add(bs); }
      const seatMat = new THREE.MeshStandardMaterial({ color: 0x1A1E27, roughness: 1 });
      for (let i = 0; i < 4; i++) { const x = z.cx - 3.3 + i * 2.2; const s1 = box3(1.5, 0.5, 1.3, 0x1A1E27, x, 0.95, z.cz + 5.6); s1.material = seatMat; const s2 = box3(1.5, 1.6, 0.35, 0x1A1E27, x, 1.55, z.cz + 6.22); s2.material = seatMat; }
      for (let i = 0; i < 8; i++) box3(0.09, 0.05, 0.3, 0x3A4150, z.cx - 1.05 + i * 0.3, 1.48, z.cz + 3.3);
      const coolMat = new THREE.MeshBasicMaterial({ map: patchTex, color: 0x9DB8D9, transparent: true, opacity: 0.10, depthWrite: false });
      patch(z.cx, z.n + 3.4, 9, 4.5, undefined, coolMat);
      for (let i = 0; i < 3; i++) { const m = box3(z.w * 0.8, 0.55, 0.08, 0x232833, z.cx, 4.25, z.cz - 3.5 + i * 3.5); m.material = baffleDark; }
      sign("simlab", "Simulation Lab"); threshold("simlab", false); } catch (e) { swFail("density:simlab", e); }
    /* --- Critique Wall --- */
    try { const z = zc("critique"); trimRoom(z, trimList, true);
      const pb = new THREE.Mesh(new THREE.PlaneGeometry(11, 2.7), new THREE.MeshStandardMaterial({ map: stickyTexD, roughness: 1 })); pb.position.set(z.cx - 6, 1.95, z.n + 0.16); T3.scene.add(pb);
      box3(11.4, 0.07, 0.07, SW3.metal, z.cx - 6, 3.42, z.n + 0.2);
      const strip = box3(0.07, 0.07, z.h * 0.7, SW3.led, z.wE + 0.32, 3.6, z.cz); strip.material = ledStripMat;
      carpet(z.cx, z.cz + 0.4, 9.5, 4.6, 0xB9AC93, 0);
      [-4, 0, 4].forEach((off) => { box3(0.52, 0.52, 0.52, SW3.fabric, z.wE + 2.2, 0.8, z.cz + off); box3(0.56, 0.07, 0.56, SW3.wood, z.wE + 2.2, 1.09, z.cz + off); });
      patch(z.cx + 4, z.s - 3, 6, 5); patch(z.cx - 7, z.s - 2.4, 5, 4);
      sign("critique", "Critique Wall"); threshold("critique", true); } catch (e) { swFail("density:critique", e); }
    /* --- Defense Room --- */
    try { const z = zc("defense");
      pushT(trimList, z.cx, 0.62, z.n + 0.19, z.w - 0.4, 0.24, 0.06); pushT(trimList, z.wE + 0.19, 0.62, z.n + z.h * 0.27, 0.06, 0.24, z.h * 0.54); pushT(trimList, z.eE - 0.19, 0.62, z.n + z.h * 0.27, 0.06, 0.24, z.h * 0.54); pushT(trimList, z.cx, 3.26, z.n + 0.19, z.w - 0.4, 0.12, 0.06);
      for (let x = z.cx - z.w / 2 + 0.9; x < z.cx + z.w / 2 - 0.5; x += 1.8) pushT(walnutList, x, 1.95, z.n + 0.2, 0.14, 2.9, 0.06);
      for (let i = 0; i < 5; i++) { const m = box3(z.w * 0.8, 0.55, 0.08, 0x8A6A4C, z.cx, 4.25, z.cz - 5.8 + i * 2.9); m.material = walnutMat; }
      carpet(z.cx, z.cz, 13, 7, 0x5E3833, 0);
      for (let x = z.cx - z.w / 2 + 1.2; x < z.cx + z.w / 2 - 0.8; x += 1.05) pushT(walnutList, x, 2.3, z.n + 0.55, 0.3, 3.6, 0.1);
      const glow2 = new THREE.Mesh(new THREE.PlaneGeometry(z.w - 2, 3.4), new THREE.MeshBasicMaterial({ color: 0xFF9A3C, transparent: true, opacity: 1.0 })); glow2.position.set(z.cx, 2.3, z.n + 0.42); T3.scene.add(glow2);
      const defLight = new THREE.PointLight(0xFF9A3C, 5, 8, 1.6); defLight.position.set(z.cx, 2.4, z.n + 1.1); T3.scene.add(defLight);
      const cred = box3(8, 0.95, 0.6, SW3.woodDark, z.cx, 0.98, z.s - 1.1, null, true); cred.material.map = T3.woodTex; cred.material.needsUpdate = true;
      const ctop = box3(8.3, 0.07, 0.75, SW3.woodDark, z.cx, 1.49, z.s - 1.1, null, true); ctop.material.map = T3.woodTex; ctop.material.needsUpdate = true;
      [-3, 0, 3].forEach((off, si) => { for (let b = 0; b < 2 + (si % 2); b++) box3(0.5, 0.07, 0.36, [0x7A4A3A, 0x2E4A6B, 0x51624A][(si + b) % 3], z.cx + off, 1.56 + b * 0.075, z.s - 1.1); });
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.24, 10), new THREE.MeshStandardMaterial({ color: SW3.wallTrim, roughness: 0.9 })); pot.position.set(z.cx + 2.2, 1.65, z.s - 1.1); T3.scene.add(pot);
      const pl = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshStandardMaterial({ color: SW3.plant, roughness: 1, flatShading: true })); pl.position.set(z.cx + 2.2, 1.95, z.s - 1.1); T3.scene.add(pl);
      patch(z.cx - 6, z.s - 2.6, 5.5, 4, 0.10);
      sign("defense", "Defense Room"); threshold("defense", false); } catch (e) { swFail("density:defense", e); }
    /* --- Library / LRC --- */
    try { const z = zc("library"); trimRoom(z, trimList, true);
      const cor = box3(15.2, 0.2, 1.05, SW3.wood, z.cx, 3.46, z.cz - 3); cor.material = walnutMat;
      [-7.35, 7.35].forEach((off) => { const ep = box3(0.12, 3.2, 0.95, SW3.wood, z.cx + off, 1.85, z.cz - 3); ep.material = walnutMat; });
      carpet(z.cx, z.cz + 0.2, 10.5, 8.5, 0xB3A284, 0);
      for (let i = 0; i < 3; i++) { const cz2 = z.cz - 4 + i * 3.4; const dv = box3(0.08, 1.5, 1.5, SW3.wood, z.eE - 1.1, 1.25, cz2); dv.material = walnutMat; const sl = box3(1.3, 0.07, 1.4, SW3.wood, z.eE - 0.75, 1.0, cz2); sl.material = walnutMat; notebook(z.eE - 0.75, 1.03, cz2 - 0.25, 0.2); mug(z.eE - 0.5, 1.03, cz2 + 0.4, i); }
      patch(z.cx - 2, z.s - 3, 5.5, 4.5); patch(z.cx + 3, z.s - 2.2, 4.5, 3.5);
      sign("library", "Resource Center"); threshold("library", true); } catch (e) { swFail("density:library", e); }
    /* --- Gallery --- */
    try { const z = zc("gallery"); trimRoom(z, trimList, true);
      box3(14, 0.09, 0.14, 0x14181F, z.cx, 4.15, z.cz);
      const headMat = new THREE.MeshStandardMaterial({ color: 0x14181F, roughness: 0.6 });
      [-6.5, 0, 6.5].forEach((off) => { const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.35, 8), headMat); stem.position.set(z.cx + off, 3.95, z.cz); T3.scene.add(stem); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.3, 10), headMat); hd.rotation.x = 0.5; hd.position.set(z.cx + off, 3.72, z.cz); T3.scene.add(hd); });
      const labelTex = canvasTex(256, 176, (g, w, h) => { g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, w, h); g.fillStyle = "#1A2233"; g.font = "800 30px system-ui"; g.fillText("Student Work", 20, 48); g.fillStyle = "#F26522"; g.fillRect(20, 66, 60, 6); g.fillStyle = "#5A6577"; g.font = "600 21px system-ui"; g.fillText("AI Integrator cohort", 20, 108); g.fillText("Mixed media, live build", 20, 140); });
      const labelMat = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.9 });
      [[z.cx - 5 + 2.75, z.cz - 4 + 0.3], [z.cx + 5 - 2.75 - 0.8, z.cz - 4 + 0.3]].forEach((lp) => { const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.58), labelMat); lb.position.set(lp[0], 1.7, lp[1]); T3.scene.add(lb); });
      const bt = box3(3.4, 0.12, 0.95, SW3.wood, z.cx, 0.98, z.cz + 3.6, null, true); bt.material.map = T3.woodTex; bt.material.needsUpdate = true;
      [-1.4, 1.4].forEach((off) => box3(0.12, 0.42, 0.8, SW3.metal, z.cx + off, 0.71, z.cz + 3.6));
      const inlay = new THREE.Mesh(new THREE.PlaneGeometry(2.4, z.h * 0.78), new THREE.MeshStandardMaterial({ color: 0xE2DED4, roughness: 0.9 })); inlay.rotation.x = -Math.PI / 2; inlay.position.set(z.cx, 0.515, z.cz); inlay.receiveShadow = true; T3.scene.add(inlay);
      patch(z.cx + 2, z.s - 2.6, 5, 4);
      sign("gallery", "The Gallery"); threshold("gallery", true); } catch (e) { swFail("density:gallery", e); }
    try { const z = zc("defense"); const glow = new THREE.Mesh(new THREE.PlaneGeometry(z.w - 1.5, 3.3), new THREE.MeshBasicMaterial({ color: 0xFF9A3C, transparent: true, opacity: 0.35 })); glow.position.set(z.cx, 1.95, z.n + 0.1); T3.scene.add(glow); } catch (e) { swFail("density:defense", e); }
    /* --- build the trim --- */
    buildInst(trimList, new THREE.MeshStandardMaterial({ color: SW3.wallTrim, roughness: 0.9 }));
    buildInst(walnutList, walnutMat);
    buildInst(darkTrimList, new THREE.MeshStandardMaterial({ color: 0x2A3040, roughness: 0.85 }));
  } catch (e) { swFail("build:density", e); /* density only: the campus stands without it */ }
  /* ===== Seat registry (sitting) ===== */
  try {
    const zcS = (id) => { const z = IMM_ZONES.find((zz) => zz.id === id); return { cx: w2uX(z.x + z.w / 2), cz: w2uZ(z.y + z.h / 2), w: z.w / 20, h: z.h / 20, n: w2uZ(z.y), s: w2uZ(z.y + z.h), wE: w2uX(z.x), eE: w2uX(z.x + z.w) }; };
    const S = [];
    const C = zcS("commons");
    [[-6.5, 2.5, 0.5], [6.5, 2.5, -0.5], [0, -6.8, 0]].forEach(([ox, oz, ry]) => {
      S.push({ x: C.cx + ox, z: C.cz + oz + 0.15, ry, hip: 0.93 });
      S.push({ x: C.cx + ox + 2.7 * Math.cos(ry) + 1.1 * Math.sin(ry), z: C.cz + oz - 2.7 * Math.sin(ry) + 1.1 * Math.cos(ry), ry: ry - 0.7, hip: 0.93 });
    });
    S.push({ x: C.cx - 7, z: C.s - 1.8, ry: Math.PI, hip: 1.0 }, { x: C.cx + 7, z: C.s - 1.8, ry: Math.PI, hip: 1.0 });
    const L = zcS("library");
    S.push({ x: L.cx - 5.5, z: L.s - 2.5, ry: Math.PI, hip: 0.93 }, { x: L.cx + 5.5, z: L.s - 2.5, ry: Math.PI, hip: 0.93 });
    const SL = zcS("simlab");
    for (let i = 0; i < 4; i++) S.push({ x: SL.cx - 3.3 + i * 2.2, z: SL.cz + 5.6, ry: Math.PI, hip: 1.2 });
    const D = zcS("defense");
    [-3.2, 0, 3.2].forEach((ox) => { S.push({ x: D.cx + ox, z: D.cz - 2.1, ry: 0, hip: 1.08 }); S.push({ x: D.cx + ox, z: D.cz + 2.1, ry: Math.PI, hip: 1.08 }); });
    const G = zcS("gallery");
    S.push({ x: G.cx - 0.8, z: G.cz + 3.6, ry: Math.PI, hip: 1.06 }, { x: G.cx + 0.8, z: G.cz + 3.6, ry: Math.PI, hip: 1.06 });
    const R = zcS("critique");
    [-2.6, 0, 2.6].forEach((oz) => S.push({ x: R.cx + 3.8, z: R.cz + oz, ry: -Math.PI / 2, hip: 0.95 }));
    S.push({ x: L.cx - 1.2, z: L.s - 5.35, ry: 0, hip: 0.95 }, { x: L.cx + 1.2, z: L.s - 3.35, ry: Math.PI, hip: 0.95 });
    const V = zcS("studioA");
    [[-7, 2], [6, 3], [0, -4]].forEach(([ox, oz]) => S.push({ x: V.cx + ox, z: V.cz + oz + 1.15, ry: Math.PI, hip: 0.95 }));
    const GD = zcS("studioB");
    [-3.6, 3.6].forEach((oz) => { for (let i = 0; i < 4; i++) S.push({ x: GD.cx - 8.4 + i * 5.6, z: GD.cz + oz + (oz < 0 ? -1.15 : 1.15), ry: oz < 0 ? 0 : Math.PI, hip: 0.95 }); });
    T3.seats = S;
  } catch (e) { swFail("build:seats", e); /* seats are an upgrade: walking stands without them */ }
  /* ===== GLB asset pass: real modeled assets (CC0: Kenney kits + Quaternius) ===== */
  try {
    if (THREE.GLTFLoader) {
      const zcG = (id) => { const z = IMM_ZONES.find((zz) => zz.id === id); return { cx: w2uX(z.x + z.w / 2), cz: w2uZ(z.y + z.h / 2), w: z.w / 20, h: z.h / 20, n: w2uZ(z.y), s: w2uZ(z.y + z.h), wE: w2uX(z.x), eE: w2uX(z.x + z.w) }; };
      const loader = new THREE.GLTFLoader();
      const cache = {};
      const decodeGLB = (b64) => { const bin = atob(b64); const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i); return buf.buffer; };
    const loadG = (name) => { if (!cache[name]) cache[name] = Promise.all([ensureModels(), ensurePilot()]).then(() => new Promise((res, rej) => { const emb = (window.GLB_MODELS && window.GLB_MODELS[name]) || (name === "avatar-pilot.glb" ? window.GLB_PILOT : null); if (emb) { try { loader.parse(decodeGLB(emb), "", res, rej); } catch (e) { rej(e); } } else loader.load("assets/" + name, res, undefined, rej); })); return cache[name]; };
      const dress = (m) => { m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return m; };
      const place = (name, x, y, z, ry, s) => loadG(name).then((gltf) => { const m = dress(gltf.scene.clone(true)); m.position.set(x, y, z); m.rotation.y = ry || 0; m.scale.setScalar(s || 2); T3.scene.add(m); return m; }).catch((e) => swFail("glb:" + name, e));
      const Z = {}; ["commons", "studioA", "studioB", "library", "gallery"].forEach((id) => Z[id] = zcG(id));
      // Commons sofa clusters: modeled furniture swaps in, primitives retire on arrival. Wave C3: Quaternius CC0 hero set at the asset plan's per-model scales (never the Kenney blanket)
      [[-6.5, 2.5, 0.5], [6.5, 2.5, -0.5], [0, -6.8, 0]].forEach(([ox, oz, ry], ci) => {
        const gx = Z.commons.cx + ox, gz = Z.commons.cz + oz;
        const prim = T3.scene.children.find((c) => c.isGroup && Math.abs(c.position.x - gx) < 0.1 && Math.abs(c.position.z - gz) < 0.1);
        const grp = new THREE.Group(); grp.position.set(gx, 0.5, gz); grp.rotation.y = ry; T3.scene.add(grp);
        const addTo = (name, lx, lz, lry, s, hidePrim, yOff) => loadG(name).then((gltf) => { const m = dress(gltf.scene.clone(true)); m.position.set(lx, yOff || 0, lz); m.rotation.y = lry || 0; m.scale.setScalar(s || 2); grp.add(m); if (hidePrim && prim) prim.visible = false; }).catch((e) => swFail("glb:" + name, e));
        if (ci === 2) addTo("q-sofa.glb", 0, 0, 0, 0.59, true, 0.02); else addTo("q-couch.glb", 0, 0, 0, 0.45, true);
        addTo("coffee-table.glb", 0, 1.72, 0, 2); addTo("q-couch-small.glb", 2.7, 1.1, -0.7, 0.45);
      });
      // The greeter: a rigged, idle-animated modeled character at the Commons door
      loadG("avatar-pilot.glb").then((gltf) => { const m = dress(gltf.scene); m.scale.setScalar(1.75 / 2.85); m.position.set(Z.commons.cx + 3.5, 0.5, Z.commons.s - 2.4); m.rotation.y = Math.PI; T3.scene.add(m); if (gltf.animations && gltf.animations.length) { const mx = new THREE.AnimationMixer(m); const idle = gltf.animations.find((c) => /idle/i.test(c.name)) || gltf.animations[0]; mx.clipAction(idle).play(); T3.mixer = mx; } }).catch((e) => swFail("glb:avatar-pilot", e));
      // Plaza hero trees and bushes on the campus grounds
      place("tree-oak.glb", -25, -0.03, 18, 0.4, 3.2); place("tree-pine.glb", 28, -0.03, 24, 2.1, 3.0);
      place("tree-oak.glb", -57, -0.03, -18, 1.2, 3.4); place("tree-pine.glb", 57, -0.03, -20, 5.3, 2.8);
      [[-14, 36], [16, -12], [-38, 20], [38, 20], [24, 36], [-20, -24]].forEach(([bx, bz], i) => place("bush.glb", bx, -0.03, bz, i * 1.1, 2.6));
      // Commons lamps, benches, round table
      place("floor-lamp.glb", Z.commons.cx - 10.8, 0.5, Z.commons.cz - 6.5, 0, 2); place("floor-lamp.glb", Z.commons.cx + 10.8, 0.5, Z.commons.cz - 6.5, 0, 2);
      place("bench.glb", Z.commons.cx - 7, 0.5, Z.commons.s - 1.8, Math.PI, 2); place("bench.glb", Z.commons.cx + 7, 0.5, Z.commons.s - 1.8, Math.PI, 2);
      place("round-table.glb", Z.commons.cx, 0.5, Z.commons.cz - 4.4, 0, 2.6);
      // Library armchairs and a west-wall shelf run (Wave C3: Quaternius set)
      place("q-couch-small.glb", Z.library.cx - 5.5, 0.5, Z.library.s - 2.5, Math.PI, 0.45); place("q-couch-small.glb", Z.library.cx + 5.5, 0.5, Z.library.s - 2.5, Math.PI, 0.45);
      for (let i = 0; i < 3; i++) place("q-bookcase.glb", Z.library.wE + 0.75, 0.5, Z.library.cz - 4 + i * 3.4, Math.PI / 2, 0.56);
      // Modeled chairs at the Venture desk stations and every Game Dev station (Wave C3: one chair language campus-wide)
      [[-7, 2], [6, 3], [0, -4]].forEach(([ox, oz]) => place("q-office-chair.glb", Z.studioA.cx + ox, 0.5, Z.studioA.cz + oz + 1.15, Math.PI, 0.93));
      [-3.6, 3.6].forEach((oz) => { for (let i = 0; i < 4; i++) place("q-office-chair.glb", Z.studioB.cx - 8.4 + i * 5.6, 0.5, Z.studioB.cz + oz + (oz < 0 ? -1.15 : 1.15), oz < 0 ? 0 : Math.PI, 0.93); });
      // Gallery entry plants
      place("potted-plant.glb", Z.gallery.wE + 1.6, 0.5, Z.gallery.s - 1.6, 0, 2); place("potted-plant.glb", Z.gallery.eE - 1.6, 0.5, Z.gallery.s - 1.6, 0, 2);
    }
  } catch (e) { swFail("build:glbwave1", e); /* modeled assets are an upgrade layer: the primitives stand without them */ }
  /* ===== GLB wave 2: kitchenette, screens, reading table, grounds ===== */
  try {
    if (THREE.GLTFLoader) {
      const zcW = (id) => { const z = IMM_ZONES.find((zz) => zz.id === id); return { cx: w2uX(z.x + z.w / 2), cz: w2uZ(z.y + z.h / 2), w: z.w / 20, h: z.h / 20, n: w2uZ(z.y), s: w2uZ(z.y + z.h), wE: w2uX(z.x), eE: w2uX(z.x + z.w) }; };
      const C = zcW("commons"), V = zcW("studioA"), G = zcW("studioB"), L = zcW("library"), R = zcW("critique"), D = zcW("defense");
      const loader2 = new THREE.GLTFLoader();
      const dec2 = (b64) => { const bin = atob(b64); const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i); return buf.buffer; };
      const cache2 = {};
      const load2 = (name) => { if (!cache2[name]) cache2[name] = ensureModels().then(() => new Promise((res, rej) => { const emb = window.GLB_MODELS && window.GLB_MODELS[name]; if (emb) { try { loader2.parse(dec2(emb), "", res, rej); } catch (e) { rej(e); } } else rej(new Error("not embedded")); })); return cache2[name]; };
      const place2 = (name, x, y, z, ry, s) => load2(name).then((gltf) => { const m = gltf.scene.clone(true); m.position.set(x, y, z); m.rotation.y = ry || 0; m.scale.setScalar(s || 2); m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); T3.scene.add(m); return m; }).catch((e) => swFail("glb2:" + name, e));
      /* Wave C3: the residential kitchenette is retired (it read apartment, not campus). The coffee moment survives as a coffee bar: one Quaternius desk on the north wall with the existing machine on top */
      place2("q-desk.glb", C.cx + 2.9, 0.5, C.n + 0.85, 0, 0.85);
      place2("k2-kitchenCoffeeMachine.glb", C.cx + 2.9, 1.28, C.n + 0.85, 0, 2);
      place2("k2-sideTable.glb", C.cx - 2.6, 0.5, C.cz - 6.6, 0, 2); place2("k2-sideTable.glb", C.cx + 2.6, 0.5, C.cz - 6.6, 0, 2);
      load2("k2-ceilingFan.glb").then((gltf) => { const fan = gltf.scene; fan.position.set(C.cx, 8.55, C.cz); fan.scale.setScalar(3); fan.traverse((o) => { if (o.isMesh) o.castShadow = true; }); T3.scene.add(fan); (T3.fans = T3.fans || []).push(fan); }).catch((e) => swFail("glb2:k2-ceilingFan", e));
      place2("q-desk.glb", V.cx - 6, 0.5, V.cz - 5.5, 0, 0.85); place2("q-desk.glb", V.cx + 5, 0.5, V.cz - 5.5, 0, 0.85);
      /* Wave C3: Defense Room gets its first modeled furniture: two bookcases flanking the slat wall from the side walls, and chairs at the six registered seats (the box3 table and stools retire in the dressing pass) */
      place2("q-bookcase.glb", D.wE + 0.6, 0.5, D.n + 1.3, Math.PI / 2, 0.56); place2("q-bookcase.glb", D.eE - 0.6, 0.5, D.n + 1.3, -Math.PI / 2, 0.56);
      [-3.2, 0, 3.2].forEach((ox) => { place2("q-chair.glb", D.cx + ox, 0.5, D.cz - 2.1, 0, 0.54); place2("q-chair.glb", D.cx + ox, 0.5, D.cz + 2.1, Math.PI, 0.54); });
      place2("q-desk.glb", D.cx - 0.78, 0.5, D.cz, 0, 0.85); place2("q-desk.glb", D.cx + 0.78, 0.5, D.cz, 0, 0.85);
      place2("desk-lamp.glb", V.cx - 6.7, 2.0, V.cz - 5.7, 0, 2); place2("desk-lamp.glb", V.cx + 4.3, 2.0, V.cz - 5.7, 0, 2);
      place2("k2-radio.glb", V.cx + 5.6, 2.0, V.cz - 5.6, 0.6, 2);
      place2("k2-plantSmall1.glb", V.cx - 5.2, 2.0, V.cz - 5.8, 0, 2); place2("k2-plantSmall1.glb", V.cx + 5.9, 2.0, V.cz - 5.3, 0, 2);
      const tvp = box3(0.12, 3.4, 4.6, 0xC8A97A, G.eE - 0.35, 1.9, G.cz + 6.8); place2("k2-televisionModern.glb", G.eE - 0.75, 1.7, G.cz + 6.8, -Math.PI / 2, 2.6);
      /* Wave C3: one merged Quaternius computer per Game Dev station replaces the screen and keyboard pair */
      [-3.6, 3.6].forEach((oz) => { for (let i = 0; i < 4; i++) { const x = G.cx - 8.4 + i * 5.6, north = oz < 0; place2("q-computer.glb", x - 0.3, 1.02, G.cz + oz + (north ? 0.25 : -0.25), north ? Math.PI : 0, 0.55); } });
      place2("k2-table.glb", L.cx, 0.5, L.s - 4.5, 0, 2);
      place2("q-chair.glb", L.cx - 1.2, 0.5, L.s - 5.35, 0, 0.54); place2("q-chair.glb", L.cx + 1.2, 0.5, L.s - 3.35, Math.PI, 0.54);
      place2("desk-lamp.glb", L.cx + 0.8, 2.0, L.s - 4.6, 0, 2);
      [-2.6, 0, 2.6].forEach((oz) => place2("q-chair.glb", R.cx + 3.8, 0.5, R.cz + oz, -Math.PI / 2, 0.54));
      ["k2-flower_redA.glb", "k2-flower_yellowA.glb", "k2-flower_purpleA.glb"].forEach((f, ci) => { for (let k = 0; k < 4; k++) { const an = (ci * 4 + k) / 12 * Math.PI * 2 + 0.3; place2(f, Math.cos(an) * 4.3, 0.0, 41.5 + Math.sin(an) * 4.3, an, 3.6); } });
      [[-20, 20], [18, 24], [-44, -8], [46, 20], [-20, -34], [19, -34], [8, 36], [-8, 36]].forEach(([gx, gz], gi) => place2("k2-grass_large.glb", gx, -0.03, gz, gi * 0.8, 2));
      place2("k2-rock_largeA.glb", -32, -0.03, 36, 0.7, 2.2); place2("k2-rock_smallA.glb", 30, -0.03, 40, 0, 2); place2("k2-rock_smallA.glb", -24, -0.03, -34, 2, 2);
      try { setupClassroom(); } catch (e) { console.error("[SW] classroom setup", e); }
    }
  } catch (e) { swFail("build:glbwave2", e); /* wave 2 is decoration: the campus stands without it */ }



  T3.youAv = makeAvatar3(you.style || 0, you.name || "You", true, you.build || "male", you.role === "Faculty" ? "Faculty" : you.role === "Guest" ? "Guest" : null);
  T3.scene.add(T3.youAv.grp);
  T3.ray = new THREE.Raycaster();
  T3.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const cvs = T3.renderer.domElement;
  let dragStart = null, orbiting = false;
  cvs.addEventListener("pointerdown", (e) => { dragStart = { x: e.clientX, y: e.clientY }; orbiting = false; });
  cvs.addEventListener("pointermove", (e) => {
    if (!dragStart) return;
    const dx = e.clientX - dragStart.x, dy = e.clientY - dragStart.y;
    if (!orbiting && Math.hypot(dx, dy) < 6) return;
    if (!orbiting) { orbiting = true; dragStart = { x: e.clientX, y: e.clientY }; return; }
    T3.yaw -= dx * 0.0075;
    T3.pitch = Math.max(0.14, Math.min(1.15, T3.pitch + dy * 0.0045));
    T3.lastOrbit = performance.now();
    dragStart = { x: e.clientX, y: e.clientY };
  });
  cvs.addEventListener("pointerup", (e) => {
    const wasOrbit = orbiting; dragStart = null; orbiting = false;
    if (wasOrbit) return;
    const r = cvs.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1, ny = -((e.clientY - r.top) / r.height) * 2 + 1;
    T3.ray.setFromCamera({ x: nx, y: ny }, T3.camera);
    const hitList = (T3.hallDoorHit || []).concat(T3.hallFixedHit || []);
    if (hitList.length) { const hits = T3.ray.intersectObjects(hitList, false); if (hits.length && hits[0].object.userData.hallDoor) { openHallDoor(hits[0].object.userData.hallDoor); return; } }
    const pt = new THREE.Vector3();
    if (T3.ray.ray.intersectPlane(T3.floorPlane, pt)) {
      IMM.tx = Math.max(50, Math.min(WORLD_W - 50, pt.x * 20 + 1100));
      IMM.ty = Math.max(50, Math.min(WORLD_H - 50, pt.z * 20 + 700));
    }
  });
  cvs.addEventListener("wheel", (e) => { e.preventDefault(); T3.dist = Math.max(11, Math.min(46, T3.dist + e.deltaY * 0.03)); T3.lastOrbit = performance.now(); }, { passive: false });
  window.addEventListener("resize", resizeThree);
  try { scaleSceneEnv(T3.scene); } catch (e) {}
  try { buildHallway(); } catch (e) { swFail("build:hallway", e); }
  T3.ready = true;
  requestAnimationFrame(threeLoop);
}
/* ===== Faculty Row wave: the enterable hallway + Greg's office interior =====
   Greg's request (Nov 29, live use): clicking Faculty Row in 3D puts him in an actual hallway with doors on both sides, faculty names on the doors, and that hallway is the space he enters to reach the information.
   Corridor: the CC0 university kit (3dassets.dev). Greg's office: the Martel vintage office GLB (CC-BY), the one hero office, not cloned. The Rooze hallway GLB was censused and rejected for this role: it is a whole office floorplate merged by material, with no separable corridor (see the night log). Doors come from the same OFFICES data as the 2D row, deduped by normalized name; door interaction reuses the existing office panel, and Greg's door steps into the modeled office. */
const HALL = { cx: 29.1, wallW: 27.3, wallE: 30.9, bays: 15, bay0: 16.6, officePos: { x: 40, z: 23.7 }, officeScale: 1.6 };
const normName = (n) => String(n || "").replace(/^(Prof\.|Dr\.)\s+/i, "").trim().toLowerCase();
function hallOffices() {
  const seen = new Set(); const out = [];
  OFFICES.concat(myOffice ? [myOffice] : []).forEach((o) => { const k = normName(o.name); if (!seen.has(k)) { seen.add(k); out.push(o); } });
  return out;
}
function hallPlate(name, sub, wide) {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 144;
  const g = cv.getContext("2d");
  g.fillStyle = "#0F2040"; g.beginPath(); g.roundRect(0, 0, 512, 144, 18); g.fill();
  g.fillStyle = "#F26522"; g.fillRect(28, 28, 10, 88);
  const fit = (txt, px, weight) => { let s = px; g.font = weight + " " + s + "px system-ui, sans-serif"; while (g.measureText(txt).width > 424 && s > 20) { s -= 4; g.font = weight + " " + s + "px system-ui, sans-serif"; } };
  g.textAlign = "left";
  g.fillStyle = "#FFFFFF"; fit(name, 54, "800"); g.fillText(name, 58, sub ? 66 : 90);
  if (sub) { g.fillStyle = "#BFD0E4"; fit(sub, 38, "600"); g.fillText(sub, 58, 120); }
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4;
  const w = wide || 1.14;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.28125), new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 }));
}
const kitCache = {};
function loadKit(key) {
  return new Promise((res, rej) => {
    if (kitCache[key]) { res(kitCache[key]); return; }
    if (!window.HALL_KIT || !window.HALL_KIT[key]) { rej(new Error("kit missing " + key)); return; }
    const bin = Uint8Array.from(atob(window.HALL_KIT[key]), (c) => c.charCodeAt(0));
    new THREE.GLTFLoader().parse(bin.buffer, "", (g) => { kitCache[key] = g.scene; res(g.scene); }, (e) => rej(e));
  });
}
async function putKit(key, x, y, z, ry, parent) {
  const s = await loadKit(key);
  const m = s.clone(true);
  m.position.set(x, y, z); m.rotation.y = ry || 0;
  m.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
  (parent || T3.scene).add(m);
  return m;
}
function buildHallDoors() {
  if (!T3.hallBuilt) return;
  const token = (T3.hallToken = (T3.hallToken || 0) + 1);
  const preserved = (T3.hallDoors || []).filter((d) => d.exit || d.twin);
  if (T3.hallDoorGroup) T3.scene.remove(T3.hallDoorGroup);
  const grp = new THREE.Group(); T3.hallDoorGroup = grp; T3.scene.add(grp);
  T3.hallDoors = preserved.slice(); T3.hallDoorHit = [];
  const offs = hallOffices();
  const greg = offs.find((o) => normName(o.name) === "greg lucas");
  const others = offs.filter((o) => o !== greg);
  const assign = new Map();
  if (greg) assign.set("E0", greg);
  const seq = [];
  for (let b = 0; b < 8; b++) { seq.push("W" + b); seq.push("E" + (b + 1)); }
  if (!greg) seq.unshift("E0");
  others.forEach((o, i) => { if (seq[i]) assign.set(seq[i], o); });
  const y0 = 0.5;
  const sides = [
    { s: "W", x: HALL.wallW, ry: Math.PI / 2, plateX: HALL.wallW + 0.13, proxX: 1664 },
    { s: "E", x: HALL.wallE, ry: -Math.PI / 2, plateX: HALL.wallE - 0.13, proxX: 1700 },
  ];
  sides.forEach((sd) => {
    for (let b = 0; b < HALL.bays; b++) {
      const z = HALL.bay0 + b * 1.2;
      const o = assign.get(sd.s + b);
      if (o) {
        putKit("door", sd.x, y0 + 1.4, z, sd.ry, grp).then((m) => {
          if (token !== T3.hallToken) return;
          const rec = { office: o, name: o.name, greg: normName(o.name) === "greg lucas", immX: sd.proxX, immY: z * 20 + 700 };
          m.traverse((oo) => { if (oo.isMesh) { oo.userData.hallDoor = rec; T3.hallDoorHit.push(oo); } });
          T3.hallDoors.push(rec);
          const plate = hallPlate(o.name, o.title || "Faculty office");
          plate.position.set(sd.plateX, y0 + 2.32, z); plate.rotation.y = sd.ry; grp.add(plate);
        }).catch((e) => swFail("hall:door", e));
      } else {
        putKit((b + (sd.s === "E" ? 1 : 0)) % 2 ? "glazed" : "acoustic", sd.x, y0 + 1.4, z, sd.ry, grp).catch((e) => swFail("hall:wall", e));
      }
    }
  });
}
function buildHallStructure() {
  if (T3.hallBuilt) return; T3.hallBuilt = true;
  const y0 = 0.5;
  window.__swHallWalls = [
    { x1: 1646, y1: 1010, x2: 1646, y2: 1380 }, { x1: 1718, y1: 1010, x2: 1718, y2: 1380 },
    { x1: 1864, y1: 1130, x2: 1936, y2: 1130 }, { x1: 1864, y1: 1224, x2: 1936, y2: 1224 },
    { x1: 1864, y1: 1130, x2: 1864, y2: 1224 }, { x1: 1936, y1: 1130, x2: 1936, y2: 1224 },
  ];
  for (let i = 0; i < 8; i++) putKit("floor", HALL.cx, y0 + 0.03, 17.2 + i * 2.4, 0).catch((e) => swFail("hall:floor", e));
  const runner = box3(1.7, 0.04, 16.4, SW3.navy, HALL.cx, y0 + 0.055, 25.0); runner.receiveShadow = true;
  [27.9, 29.1, 30.3].forEach((x) => putKit("acoustic", x, y0 + 1.4, 15.9, 0).catch((e) => swFail("hall:cap", e)));
  const sign = hallPlate("Faculty Row", "Offices · office hours · digital twins", 1.9);
  sign.position.set(HALL.cx, y0 + 2.3, 16.06); T3.scene.add(sign);
  putKit("bench", 27.59, y0 + 0.22, 26.0, Math.PI / 2).catch((e) => swFail("hall:bench", e));
  putKit("board", 30.8, y0 + 1.7, 27.4, -Math.PI / 2).catch((e) => swFail("hall:board", e));
  putKit("locker", 30.59, y0 + 0.85, 32.6, -Math.PI / 2).catch((e) => swFail("hall:locker", e));
  [2, 5, 8, 11, 14].forEach((b) => putKit("light", HALL.cx, y0 + 2.52, HALL.bay0 + b * 1.2, 0).catch((e) => swFail("hall:light", e)));
  buildHallDoors();
  window.__swHallRefresh = () => buildHallDoors();
  if (window.__swHealth) window.__swHealth.hallway = "built";
}
function buildGregOffice() {
  if (T3.officeBuilt) return; T3.officeBuilt = true;
  const bin = Uint8Array.from(atob(window.GLB_OFFICE), (c) => c.charCodeAt(0));
  if (!(bin[0] === 0x67 && bin[1] === 0x6c && bin[2] === 0x54 && bin[3] === 0x46)) { swFail("build:office", new Error("office asset is not a GLB")); return; }
  new THREE.GLTFLoader().parse(bin.buffer, "", (gltf) => {
    const m = gltf.scene;
    m.scale.setScalar(HALL.officeScale);
    m.position.set(HALL.officePos.x, 0.5, HALL.officePos.z);
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    T3.scene.add(m);
    T3.officeReady = true;
    const exitRec = { exit: true, name: "Hallway", immX: 1904, immY: 1210 };
    (T3.hallDoors = T3.hallDoors || []).push(exitRec);
    m.traverse((o) => { if (o.isMesh && /^(Door|DoorFrame)_/.test(o.name || "")) { o.userData.hallDoor = exitRec; (T3.hallFixedHit = T3.hallFixedHit || []).push(o); } });
    /* The twin demo slot: plinth + plate by the desk. The figure itself arrives as its own handoff (MetaPerson GLB; fallback per Greg's ruling: the campus-style figure with his photo face). It is NOT a presence avatar: never registered in T3.avatars or the room tally */
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.07, 24), new THREE.MeshStandardMaterial({ color: SW3.slate, roughness: 0.6 }));
    plinth.position.set(40.88, 0.54, 22.26); T3.scene.add(plinth);
    const plate = hallPlate("Prof. Greg Lucas", "Digital Twin · demo");
    plate.position.set(40.88, 2.02, 21.52); T3.scene.add(plate);
    const twinRec = { twin: true, name: "Prof. Greg Lucas", immX: 1918, immY: 1145 };
    plinth.userData.hallDoor = twinRec; plate.userData.hallDoor = twinRec;
    (T3.hallFixedHit = T3.hallFixedHit || []).push(plinth, plate);
    T3.hallDoors.push(twinRec);
    T3.twinSpot = { x: 40.88, z: 22.26 };
    /* Greg's portrait on the east wall, part of the twin demo dressing */
    if (window.OFFICE_PORTRAIT) {
      new THREE.TextureLoader().load("data:image/jpeg;base64," + window.OFFICE_PORTRAIT, (tex) => {
        const fr = box3(0.06, 1.39, 0.97, SW3.woodDark, 41.6, 2.82, 23.22);
        const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.27), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
        pic.position.set(41.56, 2.82, 23.22); pic.rotation.y = -Math.PI / 2; T3.scene.add(pic);
      }, undefined, (e) => swFail("build:portrait", e));
    }
    if (window.__swHealth) window.__swHealth.office = "built";
  }, (e) => swFail("build:office", e));
}
function buildHallway() {
  if (window.HALL_KIT) { try { buildHallStructure(); } catch (e) { swFail("build:hallway", e); } }
  else { const s = document.createElement("script"); s.src = "assets-hallway.js"; s.onload = () => { try { buildHallStructure(); } catch (e) { swFail("build:hallway", e); } }; s.onerror = () => swFail("build:hallway-asset", new Error("assets-hallway.js")); document.head.appendChild(s); }
  if (window.GLB_OFFICE) { try { buildGregOffice(); } catch (e) { swFail("build:office", e); } }
  else { const s2 = document.createElement("script"); s2.src = "assets-office.js"; s2.onload = () => { const s3 = document.createElement("script"); s3.src = "assets-office2.js"; s3.onload = () => { try { buildGregOffice(); } catch (e) { swFail("build:office", e); } }; s3.onerror = () => swFail("build:office-asset", new Error("assets-office2.js")); document.head.appendChild(s3); }; s2.onerror = () => swFail("build:office-asset", new Error("assets-office.js")); document.head.appendChild(s2); }
}
function resizeThree() {
  if (!T3.ready) return;
  const wrap = $("imm3d");
  const w = wrap.clientWidth || window.innerWidth, h = wrap.clientHeight || window.innerHeight;
  T3.renderer.setSize(w, h);
  T3.camera.aspect = w / h;
  T3.camera.updateProjectionMatrix();
  if (T3.composer) { T3.composer.setSize(w, h); if (T3.fxaa) { const pr = T3.renderer.getPixelRatio(); T3.fxaa.material.uniforms["resolution"].value.set(1 / (w * pr), 1 / (h * pr)); } }
}
function angLerp(cur, target, k) { let d = (target - cur) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return cur + d * k; }
function sitPose(av, on) {
  if (!av || !av.legL) return;
  if (on) {
    av.legL.rotation.x = -1.1; av.legR.rotation.x = -1.1;
    av.armL.rotation.x = -0.35; av.armR.rotation.x = -0.35;
    if (av.shoeL) { av.shoeL.position.set(-0.2, 0.55, 0.95); av.shoeL.rotation.x = -0.35; av.shoeR.position.set(0.2, 0.55, 0.95); av.shoeR.rotation.x = -0.35; }
    if (av.soleL) { av.soleL.position.set(-0.2, 0.53, 0.95); av.soleL.rotation.x = -0.35; av.soleR.position.set(0.2, 0.53, 0.95); av.soleR.rotation.x = -0.35; }
    av.grp.scale.y = 1;
  } else {
    av.legL.rotation.x = 0; av.legR.rotation.x = 0; av.armL.rotation.x = 0; av.armR.rotation.x = 0;
    if (av.shoeL) { av.shoeL.position.set(-0.2, 0.07, 0.08); av.shoeL.rotation.x = 0; av.shoeR.position.set(0.2, 0.07, 0.08); av.shoeR.rotation.x = 0; }
    if (av.soleL) { av.soleL.position.set(-0.2, 0.045, 0.08); av.soleL.rotation.x = 0; av.soleR.position.set(0.2, 0.045, 0.08); av.soleR.rotation.x = 0; }
  }
}
function swingWalk(av, moving, dt) {
  av.phase += dt * (moving ? 9 : 1.2);
  const s = moving ? Math.sin(av.phase) * 0.48 : 0;
  av.legL.rotation.x = s; av.legR.rotation.x = -s;
  av.armL.rotation.x = -s * 0.55; av.armR.rotation.x = s * 0.55;
  av.grp.scale.y = moving ? 1 : 1 + Math.sin(av.phase * 2) * 0.006;
}
function lerpK(k60, dt) { return 1 - Math.pow(1 - k60, dt * 60); }
function threeLoop(t) {
  requestAnimationFrame(threeLoop);
  if (!T3.ready || !IMM.open || IMM.mode !== "3d") return;
  const wrap = $("imm3d");
  if (wrap.clientWidth && T3.renderer.domElement.width !== Math.round(wrap.clientWidth * Math.min(window.devicePixelRatio || 1, PR_CAP))) resizeThree();
  const dt = Math.min(0.05, (t - (T3.lastT || t)) / 1000 || 0.016); T3.lastT = t;
  if (T3.mixer) T3.mixer.update(dt);
  T3.frame++;
  if (T3.frame % 180 === 0) { try { scaleSceneEnv(T3.scene); } catch (e) {} }
  const yx = w2uX(IMM.x), yz = w2uZ(IMM.y);
  // Night wave B2 + Wave C2: the sun follows the player in walk view with a tight 34-unit shadow box (Overview keeps the campus-wide box), and the whole rig (sun color, offset and intensity, hemisphere, fill, IBL scalar, sky, fog, exposure, bloom, LED strips) lerps toward the active LIGHT3 phase preset. Per-view exposure and bloom now come from the preset, which keeps the Overview washout fix without darkening walk view.
  const over2 = IMM.view !== "walk";
  const L3 = LIGHT3[phase3] || LIGHT3.midday;
  const lk = lerpK(0.05, dt);
  T3.__cT = T3.__cT || new THREE.Color(); T3.__vT = T3.__vT || new THREE.Vector3();
  if (T3.sun) {
    const mode2 = over2 ? "over" : "walk";
    if (T3.__sunMode !== mode2) {
      T3.__sunMode = mode2;
      const sc2 = T3.sun.shadow.camera, half2 = over2 ? 85 : 17;
      sc2.left = -half2; sc2.right = half2; sc2.top = half2; sc2.bottom = -half2; sc2.updateProjectionMatrix();
    }
    T3.__sunOff = T3.__sunOff || new THREE.Vector3(48, 78, 30);
    T3.__sunOff.lerp(T3.__vT.set(L3.off[0], L3.off[1], L3.off[2]), lk);
    if (over2) { T3.sun.position.copy(T3.__sunOff); T3.sun.target.position.set(0, 0, 0); }
    else { T3.sun.position.set(yx + T3.__sunOff.x, T3.__sunOff.y, yz + T3.__sunOff.z); T3.sun.target.position.set(yx, 0, yz); }
    T3.sun.target.updateMatrixWorld();
    T3.sun.color.lerp(T3.__cT.set(L3.sun), lk);
    T3.sun.intensity += (L3.sunI - T3.sun.intensity) * lk;
  }
  if (T3.hemi) T3.hemi.intensity += (L3.hemi - T3.hemi.intensity) * lk;
  if (T3.fill) T3.fill.intensity += (L3.fill - T3.fill.intensity) * lk;
  T3.iblCur = (T3.iblCur == null ? 0.32 : T3.iblCur) + (L3.ibl - (T3.iblCur == null ? 0.32 : T3.iblCur)) * lk;
  if (T3.scene.background && T3.scene.background.isColor) T3.scene.background.lerp(T3.__cT.set(L3.sky), lk);
  if (T3.scene.fog) { T3.scene.fog.color.lerp(T3.__cT.set(L3.fog), lk); T3.scene.fog.near += (L3.fogNear - T3.scene.fog.near) * lk; }
  if (T3.ledMats) T3.ledMats.forEach((m) => { m.emissiveIntensity += (L3.led - m.emissiveIntensity) * lk; });
  const wantExp = over2 ? L3.expO : L3.expW;
  if (Math.abs(T3.renderer.toneMappingExposure - wantExp) > 0.005) T3.renderer.toneMappingExposure += (wantExp - T3.renderer.toneMappingExposure) * lk;
  if (T3.bloom) { const wb2 = over2 ? L3.bloomO : L3.bloomW; if (Math.abs(T3.bloom.strength - wb2) > 0.005) T3.bloom.strength += (wb2 - T3.bloom.strength) * lk; }
  /* Zone pill fading lives further down threeLoop, next to the portal curtains: one rule only (look spec 4.2), so the two never fight over the same opacity */
  setAvatar3Photo(T3.youAv, you.photo || null);
  const moving = !!IMM.moving && !IMM.sitting;
  if (IMM.sitting) { T3.youAv.grp.rotation.y = IMM.sitting.ry; sitPose(T3.youAv, true); }
  else if (moving) T3.youAv.grp.rotation.y = angLerp(T3.youAv.grp.rotation.y, Math.atan2(IMM.dirX || 0, IMM.dirY || 0), lerpK(0.16, dt));
  if (!IMM.sitting) swingWalk(T3.youAv, moving, dt);
  T3.youAv.grp.position.set(yx, IMM.sitting ? IMM.sitting.hip - 0.97 : 0.5 + (moving ? Math.abs(Math.sin(T3.youAv.phase)) * 0.045 : 0), yz);
  setAvatarName(T3.youAv, you.name || "You");
  setBadge(T3.youAv, "mic", !!you.mic, !!you.speaking);
  setBadge(T3.youAv, "cam", !!you.cam);
  if (T3.frame % 20 === 0) {
    const seen = new Set();
    document.querySelectorAll(".person.remote").forEach((el) => {
      seen.add(el);
      let av = T3.remoteMeshes.get(el);
      if (!av) {
        const nm = (el.querySelector(".pname") || {}).textContent || "Dragon";
        av = makeAvatar3(parseInt(el.dataset.style || "0", 10) || 0, nm, false, el.dataset.build || "male", el.dataset.role === "Faculty" ? "Faculty" : el.dataset.role === "Guest" ? "Guest" : null);
        av.grp.position.set(w2uX(parseFloat(el.style.left) / 100 * WORLD_W || 1100), 0.5, w2uZ(parseFloat(el.style.top) / 100 * WORLD_H || 700));
        T3.scene.add(av.grp);
        T3.remoteMeshes.set(el, av);
      }
      setAvatar3Photo(av, el.dataset.photo || null);
      av.tx = w2uX((parseFloat(el.style.left) || 50) / 100 * WORLD_W);
      av.tz = w2uZ((parseFloat(el.style.top) || 50) / 100 * WORLD_H);
      setBadge(av, "mic", el.dataset.mic === "1", el.dataset.speaking === "1");
      setBadge(av, "cam", el.dataset.cam === "1");
    });
    T3.remoteMeshes.forEach((av, el) => { if (!seen.has(el)) { T3.scene.remove(av.grp); T3.remoteMeshes.delete(el); } });
  }
  T3.remoteMeshes.forEach((av, el) => {
    if (av.tx === undefined) return;
    const dx = av.tx - av.grp.position.x, dz = av.tz - av.grp.position.z;
    const rk = lerpK(0.1, dt); av.grp.position.x += dx * rk; av.grp.position.z += dz * rk;
    if (el.dataset.sit === "1") { sitPose(av, true); av.wasSit = true; av.grp.position.y = (parseFloat(el.dataset.sitY) || 0.95) - 0.97; return; }
    if (av.wasSit) { sitPose(av, false); av.wasSit = false; }
    if (Math.hypot(dx, dz) > 0.3) av.grp.rotation.y = angLerp(av.grp.rotation.y, Math.atan2(dx, dz), lerpK(0.15, dt));
    swingWalk(av, Math.hypot(dx, dz) > 0.25, dt);
    av.grp.position.y = 0.5 + (Math.hypot(dx, dz) > 0.25 ? Math.abs(Math.sin(av.phase)) * 0.045 : 0);
  });
  T3.portals.forEach((p, i) => { if (IMM.dwellIdx === i) { p.curtain.material.opacity = 0.13 + ((IMM.dwellMs || 0) / 1700) * 0.52; return; } const pulse = 1.05 + Math.sin(t / 480 + i) * 0.45; p.curtain.material.opacity = 0.11 + (pulse - 0.6) * 0.075; });
  /* Look spec 4.2 fade rule, the single writer of zone pill opacity: full when the player is inside the pad or within 12 units of it, 45 percent otherwise, 35 percent in Overview (the minimap carries names there). This replaces the older camera-distance fade, which fought the spec rule frame by frame */
  if (T3.frame % 15 === 0 && T3.zoneLabels) { const px2 = T3.youAv ? T3.youAv.grp.position.x : 0, pz2 = T3.youAv ? T3.youAv.grp.position.z : 0, over3 = IMM.view !== "walk"; T3.zoneLabels.forEach((l) => { let op = 0.45; if (over3) op = 0.35; else { const dx2 = Math.max(0, Math.abs(px2 - l.position.x) - (l.userData.hw || 0)), dz2 = Math.max(0, Math.abs(pz2 - l.position.z) - (l.userData.hd || 0)); if (Math.hypot(dx2, dz2) <= 12) op = 1; } l.material.opacity = op; }); }
  if (T3.clouds) T3.clouds.forEach((c, i) => { c.position.x += (0.01 + i * 0.0013) * dt * 60; if (c.position.x > 320) c.position.x = -320; });
  if (T3.rings) T3.rings.forEach((r) => { const s = ((t / 1700 + r.off) % 1); r.m.scale.setScalar(0.4 + s * 2.7); r.m.material.opacity = 0.5 * (1 - s); });
  if (T3.flags) T3.flags.forEach((f, i) => { f.rotation.y = Math.sin(t / 650 + i * 1.7) * 0.3; });
  if (T3.fans) T3.fans.forEach((f) => { f.rotation.y += dt * 0.9; });
  if (T3.motes) { T3.motes.rotation.y = t * 0.000012; T3.motes.position.y = Math.sin(t / 2600) * 0.6; }
  if (T3.tram) T3.tram.position.x = Math.sin(t / 11000) * 135;
  if (IMM.view === "walk") {
    if (moving && performance.now() - (T3.lastOrbit || 0) > 2500) {
      T3.yaw = angLerp(T3.yaw, Math.atan2(IMM.dirX || 0, IMM.dirY || 0) + Math.PI, lerpK(0.035, dt));
    }
    const cp = Math.cos(T3.pitch), sp = Math.sin(T3.pitch);
    const wantFov = (!T3.overview && IMM.sprinting) ? 61 : 55;
    if (Math.abs(T3.camera.fov - wantFov) > 0.05) { T3.camera.fov += (wantFov - T3.camera.fov) * 0.08; T3.camera.updateProjectionMatrix(); }
    const camPos = new THREE.Vector3(yx + Math.sin(T3.yaw) * cp * T3.dist, sp * T3.dist + 1.6, yz + Math.cos(T3.yaw) * cp * T3.dist);
    if (T3.camSnap) { T3.camera.position.copy(camPos); T3.camTarget.set(yx, 1.6, yz); T3.camSnap = false; }
    else { T3.camera.position.lerp(camPos, lerpK(0.075, dt)); T3.camTarget.lerp(new THREE.Vector3(yx, 1.6, yz), lerpK(0.12, dt)); }
  } else {
    T3.camera.position.lerp(new THREE.Vector3(0, 108, 42), lerpK(0.05, dt));
    T3.camTarget.lerp(new THREE.Vector3(0, 0, 0), lerpK(0.07, dt));
  }
  T3.camera.lookAt(T3.camTarget);
  if (T3.composer) T3.composer.render(); else T3.renderer.render(T3.scene, T3.camera);
}


/* ===== Night wave: panel scroll-reveal (JS applies the hidden state, so no-JS never blanks) ===== */
try {
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
    const rvIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("rv-in"); rvIO.unobserve(e.target); } }), { threshold: 0.08 });
    document.querySelectorAll("main .panel").forEach((p) => { p.classList.add("rv"); rvIO.observe(p); });
  }
} catch (e) {}
