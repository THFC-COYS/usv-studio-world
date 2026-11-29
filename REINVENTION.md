# Studio World Reinvention: Three Spaces, Reliability First

Ordered by Greg, 2026-11-29, after getting stuck in the Cogswell Center on the
live site: "Reinvent the whole platform. We just need the classroom space, we
need the common space, and then the faculty spaces. Let's just start with that."

## The decision: a clean break, not surgery

The old experience layer (app.js, 343 KB, nine-plus zones of accreted waves)
failed in ways that were structural, not local: a second furniture table nobody
remembered killed the boot path; a GLB header that lied by 44 bytes produced an
eternal "still loading"; room shells registered collision in one wave and
cameras in another, so stepping into a room teleported the avatar and left the
camera outside the roof. Patching that file again would keep the failure class.
The new experience is a fresh build in the same repo and source tree:

- `index.html` (new) is the front door. It loads Supabase, three.js r128, and
  `world.js`. It does not load `app.js` or `styles.css`.
- `world.js` + `world.css` are the entire new experience, written against the
  reliability rules below.
- `app.js` and `styles.css` stay in the repo, unreferenced and untouched:
  retired, not deleted, per the standing rule. Their content is also in git
  history.

## The three spaces (and only three)

1. **The Commons** — the social heart. See and be seen: the greeter at the
   door, sofa clusters, student work on the north wall (the gallery hang), the
   reading corner, one coffee point, the dragon medallion as the single focal
   point. Generous empty floor everywhere else.
2. **The Classrooms** — The Classroom in 3D (the verified Granskog room:
   whiteboard reading "MISSION CONTROL · ENT 595" with the week rhythm, rows
   of stations, teacher desk, registered seats; arrival lands facing the
   board) plus the two sheet classrooms, Mission Control and Pixel Arcade,
   with seat presence, the faculty screen, and the stocked class board.
3. **Faculty Spaces (Faculty Row)** — a hallway with named doors on both
   sides. Every door opens the office panel: board, resource shelf, notebook,
   digital twin, meeting request. Greg's door steps into the modeled office
   (the Martel GLB) with the twin demo slot reserved by the desk.

The zone rectangles, spawns, and facings for the three spaces are the proven
ones from the previous build (Commons 850/520/500/360, Classroom 90/1010/
620/320 spawn 400,1245 facing north, Faculty 1620/1000/440/390 spawn
1682,1352 facing north), so every tuned teleport and the classroom/office
placement math carries over unchanged.

## What was cut, and why

- **The Cogswell Center** — out entirely, per Greg's order. With it go the
  board room GLB, the crew studios, the critique wall, and the defense
  machinery: the exact rooms that wedged, mis-camera'd, and swallowed a day
  of fix waves.
- **The Convening Room, the Observatory, Departments and Industry Advisors
  as places, the Gallery, the LRC, Sim Lab, Game Dev Lab** — already cut as
  destinations in the reduction; they do not come back. Departments and
  advisors survive only as ideas inside panels if ever needed, not as rooms.
- **Room chat and mesh voice** — not in the Dec 9 demo path, never tested
  with two humans; presence (seeing named people, sitting with them) is the
  belonging signal the demo needs. Deferred, not deleted from history.
- **Gamification (Sparks, achievements), the tour, the minimap** — the 2D
  mode is the map; points and tours are not the demo path.
- **The hallway GLB kit and all other staged models** — the hallway is
  code-built. Only two GLBs ship, both proven in live walks: the classroom
  and Greg's office.

## The reliability rules (the design brief)

1. **No silent failure, ever.** Every subsystem builds inside its own guard;
   a failure records into `window.__swHealth` via `swFail` and the campus
   keeps booting. The gate's buttons are wired before any world code runs,
   so the front door can never be killed by a room.
2. **Every load has a timeout and an honest fallback.** The classroom GLB
   gets a 15-second watchdog: on failure or timeout the room opens as a
   clean procedural shell with the same whiteboard, stations, and seats.
   The office GLB carries the header-length guard and 30-second watchdog
   from fix wave 2, plus a state machine (decoding/parsing/ready/failed);
   a failed office still opens its panel. Nothing in the building says
   "still loading" forever.
3. **Collision is simple and total.** Walls are axis-aligned boxes in one
   list; movement resolves per axis (try x, then y), so a walker slides
   along walls and can never wedge into geometry. Doors are gaps at least
   80 px wide. Furniture collision is limited to a few large pieces. The
   pure core (zones, wall list, collision, 2D fit) is extracted and tested
   in node before every push.
4. **Arrivals face the room.** Every teleport sets position, target, and
   camera yaw in the same call.
5. **2D is a first-class mode.** Same three spaces, same names, fitted to
   the viewport with the proven reserve math (64 px top, 232 px bottom
   dock on wide screens) so every card is visible and clickable at
   1920x999. Panels are the same panels in both modes.
6. **The demo path is the spec.** Enter, Commons, a classroom, a faculty
   office, twin panel. Anything that does not serve that path or the three
   spaces' belonging jobs does not ship in this build.

## What was reused (proven, not reinvented)

- Supabase project, schema, and auth flow (same URL, anon key, profiles,
  offices, resources, board_cards, notebook_pages, meeting_requests,
  twin_questions, classroom_state tables).
- Presence on the `campus-floor-v1` realtime channel; classroom seat
  presence on `classroom-<id>` channels; classroom screen state from
  `classroom_state` with its realtime subscription.
- The office system: OFFICES, OFFICE_EXTRAS, the authored `twinReply`
  knowledge packs (verbatim), the twin endpoint `/api/twin` with the
  authored fallback, meeting requests, twin inbox routing.
- The class board on the `resources` table (`classroom:<id>`, Syllabus
  sorts first, `file:` downloads from CLASS_FILES in assets-materials.js).
- The two proven GLB asset files, byte for byte: assets-classroom.js and
  assets-office.js + assets-office2.js (with the repaired office header,
  sha256 683b5a4d...). The classroom's south-wall removal, floor grounding,
  scale-to-zone placement, cyan desaturation, and whiteboard/stations
  dressing are ported from the verified build.
- Walk speeds, unchanged: WASD 4.8, sprint 8.16, click-to-walk cap 4.48,
  floor 1.12 (IMM px per 60 fps frame, delta-timed).
- Greg's twin slot in his office: plinth and plate reserved by the desk;
  the figure itself (MetaPerson GLB, or the photo-face fallback per his
  standing ruling) arrives as its own handoff and blocks nothing.

## Standing rules kept

Bright, minimal, techy finish inside the Spatial-reimagined look; presence
and belonging as the test for every object; name plates and student work are
protected people-signals; one focal point per space; no dark cyberpunk, no
saturated game colors, no clutter.
