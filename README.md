# The Studio World

A coded prototype of online education reinvented as a place, built for the University of Silicon Valley as the Phase 3 learning layer concept in Operation Dragonfire.

Not a message board and not an LMS. A persistent 2D campus where:

- Students pick their own avatar and walk a living floor of studios, galleries, critique walls, and defense rooms
- Other students and faculty appear as avatars walking around, with live mic and camera state shown as icons above each avatar's head
- Your own mic and camera toggles are real: the camera toggle uses your actual webcam and pins the live feed above your avatar (with an honest simulated fallback when permission is unavailable)
- Crews work from a shared Studio Board (Building, In Critique, Ready to Defend)
- A daily Heartbeat of live moments (standup, critique hour, build night, public defense) gives the asynchronous river a synchronous pulse
- Student work lives in a public Gallery with jury notes instead of a private gradebook
- Agents carry the processing; humans keep judgment, critique, gates, and defenses. Faculty are instructors of record

## Office boards and notebooks

Every faculty/staff office also carries a **board** (Trello-style: Plan, In progress, Shared with class) whose cards can carry file attachments, and a **notebook** (OneNote-style: sections and pages the owner writes and edits). Both live in the database (`board_cards`, `notebook_pages`) with owner-only write access enforced by row-level security; students read. Files on cards and shelves upload to the `shelf-files` storage bucket.

## Camera

The Camera toggle uses the real webcam (`getUserMedia`, front camera, mirrored self-view) and pins the live feed above the user's avatar. The camera state turns on only when the stream actually starts; failures explain themselves (in-app browsers block camera access, so the note directs the user to Safari or Chrome). Classmates see the camera-on badge through presence today; shared video feeds are the WebRTC provider step noted below.

## Gamification: streaks, Sparks, badges

Presence and real work earn **Sparks**: daily check-in 10 (a partial unique index in the database makes a second same-day check-in impossible), crew notes and shared work 5 (cap 3/day), work sessions 10 (cap 1/day), camera on, office visits, and meeting requests 5 each (cap 1/day). Login **streaks** are computed from `user_activity` days; badges unlock at streak milestones (3/7/14/30) and for first-time actions; ranks climb Newcomer, Apprentice (100), Journeyman (300), Master Builder (700), Studio Fellow (1500). A weekly leaderboard lists real accounts only. Tables: `user_activity`, `points_events`, `achievements`, all RLS-scoped.

## Observatory, tour, and guest doors

Faculty and staff get **the Observatory**: live counts (people on the floor, check-ins, Sparks, sessions, notes), the human request queue with waiting times, streak leaders, and the official Dragonfire growth curve. A **90-second tour** button walks any visitor through the campus with narration while their avatar leads. The gate has two **guest doors**: prospective students enter as a Future Dragon to look around; veterans enter through a human-first door that opens the human contact modal immediately, by rule.

## Entrepreneurship Studio

Ten chartered industry advisors (SaaS, consumer products, food and hospitality, health tech, fintech, games, education and impact, hardware, AI products, PropTech) pressure-test student ventures with a structured local feedback engine: industry lens, strengths, signal checks on the student's own description, the hard question, the industry's classic trap, and a seven-day test. Advisors are labeled synthetic, try the live model endpoint when configured, and fall back to the local engine.

## Classrooms

Two themed rooms (Mission Control, Pixel Arcade) with live seat picking over realtime presence (seats free when a student leaves), an instructor stage (faculty presence), and a big screen whose YouTube video is stored in `classroom_state` (faculty-only writes, realtime updates). Screen sharing arrives with the WebRTC streaming layer.

## The twin, and Muse

A public website cannot plug into a personal Muse agent: Muse is the owner's personal agent, not a public endpoint. The Studio World pattern instead puts Muse in the loop two ways. First, the twin's local brain is an authored knowledge pack (course facts, policies, frameworks) that runs with no API key. Second, when a question passes the twin's charter, the student can route it to a **twin inbox** in the office (`twin_questions`): the human layer answers there, with Muse drafting alongside the professor in chat. Fully live generative answers remain available by adding `ANTHROPIC_API_KEY` to the Vercel project, which the endpoint and every advisor already try first.

## Production architecture

- **Auth:** Supabase Auth (project `usv-studio-world`, West US). Email confirmation is ON: new accounts confirm by email before first login. A database trigger creates a profile for every signup, and an office for every faculty signup.
- **Data:** Postgres tables `profiles`, `offices`, `resources`, `studios`, `notes`, `meeting_requests`, all behind row-level security (students cannot reassign studios; only faculty can; users write only their own rows). Schema of record: `supabase-schema.sql`.
- **Presence:** Supabase Realtime presence channel `campus-floor-v1`. Signed-in users see each other's real avatars move on the floor, with mic and camera state, badged REAL. Simulated classmates remain as ambient population and are labeled as such in the UI copy.
- **Files:** shelf uploads go to the public `shelf-files` storage bucket (authenticated upload, public read).
- **Twins:** `api/twin.js` is a Vercel serverless endpoint that runs each office twin on a real model under the faculty charter in the system prompt. It activates when `ANTHROPIC_API_KEY` is set in the Vercel project environment; until then it returns 501 and the site uses the built-in chartered twin answers, so the office never goes dark.
- **Known remaining step for full media:** live peer audio/video streams between users need a WebRTC provider (Daily, LiveKit, or Twilio). Presence, mic, and camera state are already real; the streams are the one provider decision left.

## Run it

Open `index.html` in any browser, or visit the live deployment. No build step: three files (`index.html`, `styles.css`, `app.js`) plus the Supabase JS client from CDN.

## Accounts

Registration and login are real, backed by a Supabase project (`usv-studio-world`, West US). Users register with a name, email, and password; the name rides above their avatar, sessions persist on the device, and password reset works by email. Email confirmation is currently OFF in the prototype so registering logs you straight in. Simulated classmates populate the floor; real users may be the only real people present, which is expected at this stage.

## Inside the offices

Every office holds the faculty member's **digital twin**: a chatbot chartered on their expertise, their late policy, and their teaching style, on duty at any hour (and explicitly labeled a twin; grades, exceptions, and judgment always route to the human). Students can also **request a meeting with the human** from inside the office. Each office has a **resource shelf** for lecture notes, presentations, videos, and readings; faculty who register can add to their own shelf from inside their office.

## Crew Studios (group workrooms)

Groups are crews, and crews get rooms. Four Crew Studios (Tasman, Diablo, Palm, Mission) can be assigned by a faculty member to a crew; the room then holds the crew's table (members with rotating roles), their work from the Studio Board, a start-a-session presence state, and a persistent notes board, the crew's shared memory. One studio starts unassigned, ready for the next group.

## The Whole University

All thirteen departments have spaces: Admissions and Enrollment, Registrar, Academics, Student Success, Career Success, Alumni Engagement, Finance and Financial Aid, Events and Credit Accelerator, Library and Learning Resources, Recruiting and Public Relations, IT and Enterprise Architecture, HR and Faculty Affairs, and the Innovation Office. Each room names its agent crew (processing), its human gavel (judgment), and answers front-desk questions.

## Faculty Row

Registration asks one extra question: student, or faculty/staff. Faculty and staff accounts get an office on Faculty Row, a hallway of offices off the Commons with their name on the door. Students walk the row, read nameplates, step into open offices for office hours, or knock and leave a note at a closed door. Sample offices for the founding faculty are seeded; a real office is added the moment a faculty member registers. All other activity is simulated in the browser except your own camera. No real student data.

## Context

Grounded in USV's real mix (285 of 477 students exclusively online, IPEDS 2024-25) and in the design doctrine written as Part 4B, "The Online Campus, Reinvented," of the Operation Dragonfire playbook.

## The 3D campus and the golden-hour grade

Enter the Campus defaults to a full 3D world (Three.js): a third-person avatar built from the same style palette as the 2D picker, a drag-to-orbit and scroll-to-zoom camera, and an Overview camera for the diorama shot. The scene is graded for golden hour: a gradient sky dome with drifting clouds, a low warm sun casting long soft shadows, environment reflections, and bloom post-processing (guarded, with a plain-render fallback). The campus has architecture now: a canopy with a warm underglow over the Commons, a glass tower with lit windows behind Faculty Row, instanced trees, hedges, an entrance fountain with expanding rings on the Tasman Drive plaza, a VTA light rail that rolls past, a dragon-flame medallion inlaid in the Commons floor, and USV pennant flags. Avatars turn to face their walking direction and carry live mic and camera badges. The 2D map remains one tap away as the low-power fallback.

## Enter the Campus (immersive mode)

The overview page is the map; the campus itself is a place. **Enter the Campus** (hero button) drops you into a full-screen 2,200 by 1,400 world: you spawn in the Commons, the camera follows your avatar, and you walk by clicking or tapping anywhere (arrow keys and WASD work too). Eight rooms are laid out as real space: Venture Studio, Simulation Lab, Game Dev Lab, the Commons, Critique Wall, Defense Room, Learning Resource Center, and the Gallery. Glowing doors on the four edges lead inside Faculty Row, the Entrepreneurship Studio, the Classrooms, and the Departments; walking up to a door and pausing opens it, and the working rooms (offices, classrooms, advisors, crew studios, gallery, observatory) present as interior sheets over the floor, exactly as they function on the overview page. The 90-second tour now runs inside the campus: your avatar walks the route and the doors open on cue, with no page scrolling. There are no simulated people anywhere: every person on either floor is a real, signed-in account, and the presence pill counts real people only.


## Credits

- The Classroom 3D set: "classroom" by Jonathan Granskog, via Poly Pizza, licensed CC-BY 4.0 (attribution here and in the Classrooms panel).
- Furniture and props: Kenney (CC0) and the k2 kit (CC0).
- Faculty Row hallway kit: "University Lecture Hall and Campus" by 3D Assets (3dassets.dev), CC0 1.0.
- Greg's office in Faculty Row: This work is based on "Vintage Office - Interior Scene" (https://sketchfab.com/3d-models/vintage-office-interior-scene-bfc0db441e454c4e89ae7b90b21737c1) by Aurélien Martel (https://sketchfab.com/aurelien_martel) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- Model on file, not currently placed: This work is based on "Office Hallway" (https://sketchfab.com/3d-models/office-hallway-1caff84f3315447088973bcf187234ee) by Kyle Rooze (https://sketchfab.com/KyleRooze) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- The Cogswell Center board room: This work is based on "Conference room - 3D" (https://sketchfab.com/3d-models/conference-room-3d-bdaa8e9990884bba9a0b0a9479e83612) by astroboy73 (https://sketchfab.com/vijibalaji2003) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- The Convening Room, attached to the Cogswell Center: "Super Minimal Round Auditorium" by BIUM (studiobium), licensed under CC-BY-4.0, https://sketchfab.com/3d-models/super-minimal-round-auditorium-6b1607490dfc486a95e58d5c84191099 (the download itself carried no license file; credit and URL recorded from the download handoff).
- Staged as a candidate seminar room: This work is based on "MEETING ROOM" (https://sketchfab.com/3d-models/meeting-room-f0c870c6c73e43c48a139c93a780b363) by indu.archi25 (https://sketchfab.com/indu.archi25) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
