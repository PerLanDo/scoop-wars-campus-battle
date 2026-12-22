# Agent Handoff — SCOOP WARS: Campus Battle

> **Last Updated:** December 22, 2026 (PHT)  
> **Repository:** `PerLanDo/scoop-wars-campus-battle`  
> **Working branch:** `claude/nifty-lamport-s8a36b` (not merged; `main` does not have the game yet)  
> **Live game:** https://scoop-wars.onrender.com, running commit `9f2d50e`  
> **Live Prototype Preview (GitHub Pages):** https://perlando.github.io/scoop-wars-campus-battle/  
> **Official Final Assets (Google Drive):** https://drive.google.com/drive/folders/1aJ8xyExAKhk53S8CKyOqRX6jRXua14WU *(all 31 finalized PNG/JPG assets synced to `assets/`)*

---

## 0. Start Here: Work in Progress

**Task:** the user asked for truly sculpted 3D fighters in Three.js that match the design sheets as closely as possible, replacing the current painted ones.

| | |
| :--- | :--- |
| **Done** | **All 14 fighters rebuilt to `ccs-m`-grade sheet fidelity (7 males + 7 females)**, verified side-by-side against their design sheets with `compare.py` and in weapon poses (`lab.html`), plus **Awesome GameDev Agent Skills** (`router` + 15 Three.js/3D visual/asset/playtest skills) installed in `.agents/skills/` with `AGENTS.md` and `GEMINI.md` |
| **Not done** | Flipping `sculpted.on = true` in `client/src/game/looks.ts` and pushing without `[skip render]` to deploy live (waiting on user approval) |
| **Live game** | Unchanged (still on painted fighters until user approves). All 14 sculpts are testable locally or with `?sculpt` once deployed |
| **How to continue** | Once the user approves the 14-fighter Sheet-vs-Sculpt preview, set `sculpted.on = true` in `client/src/game/looks.ts`, test a full match (`npm run typecheck && npm test && npm run build`), and push **without** `[skip render]` to deploy to Render |

**Waiting on the user:** all 14 upgraded sculpted fighters (`ccs-m/f`, `coe-m/f`, `csm-m/f`, `ceba-m/f`, `ced-m/f`, `cass-m/f`, `chs-m/f`) are built, visually checked against their turnaround sheets (`compare.py`), verified in combat weapon poses (`lab.html`), and pushed with `[skip render]`. Shown via live mobile preview (`all_14_sculpts_preview.html`, 14/14 upgraded). **Confirm approval (or request tweaks on any fighter) before flipping `sculpted.on = true` and deploying live.**

**Upgraded triangle & asset summary (all well within the 65,535 vertex cap and ~10k battle budget):**
- **Males (close-up / `-far` battle):** `ccs-m` 64.0k / 10.6k, `coe-m` 43.2k / 8.9k, `csm-m` 35.1k / 6.2k, `ceba-m` 50.1k / 9.7k, `ced-m` 53.9k / 10.0k, `cass-m` 52.9k / 8.7k, `chs-m` 40.0k / 7.0k.
- **Females (close-up / `-far` battle):** `ccs-f` 49.7k / 9.1k, `coe-f` 44.1k / 8.7k, `csm-f` 31.9k / 5.6k, `ceba-f` 47.3k / 8.0k, `ced-f` 55.4k / 10.1k, `cass-f` 56.8k / 8.9k, `chs-f` 44.9k / 7.8k.

**Recommended cutoff: December 26.** All 14 are upgraded and verified ahead of schedule!

**Honest minor weak points to know before deploying:**
- `csm-m` and `csm-f` white lab coat tails stay slightly straighter than the flared illustrated pose on the sheet (intentional so legs don't clip while sprinting in `lab.html`).
- Real-phone FPS with all 14 upgraded `-far` battle models (~6k–10.6k tris each) in a live Render match should be verified right after flipping `sculpted.on = true`.

**Rules while working:**
- Put `[skip render]` in every commit message. Any push to this branch without it redeploys the live game and ends running matches.
- Leave `shared/` and `server/` alone. This task is visual only.
- Do not use paid image-to-3D services without the user's clear approval.
- Never commit API keys. The Render key is not in this repo; ask the user if you need one.
- The user wants short, direct, honest answers: say what is weak and suggest something better.

---

## 1. Project Context & Non-Negotiable Course Requirements

This project is the final requirement for **ITE 183 — Web Systems and Technologies (Requirement 1: Lab 4 — In-Browser Graphics & Multiplayer Loop)** at **MSU-IIT**.

* **Hard Deadline:** **December 31, 2026 (Thursday) @ 11:59 PM PHT** via MOLE.
* **Mandatory Tech Requirements:**
  1. **Must run in the browser using WebGL or WebGL2** *(target stack: **Three.js** on WebGL2 + Vite)*.
  2. **Must accept real-time multiplayer connections** *(target stack: **Node.js + Socket.IO** room-based authoritative server)*.
* **Demo Video Rules:** Direct screen recording of live gameplay with **all group members participating** (or stand-ins if unavailable).
* **MOLE Deliverables:** Public GitHub repository URL (`https://github.com/PerLanDo/scoop-wars-campus-battle`) + demo video link.

---

## 2. User Preferences & UX Constraints (Read Before Coding!)

1. **Mobile-First 16:9 Landscape Experience:** The user primarily tests on a **mobile phone**. All screens (Splash, Lobby, Battle Arena, Podium) MUST work cleanly in **16:9 full-screen landscape** (`960×540` / `16:9` scaled viewport) with **dual-thumb multi-touch controls** (left analog joystick + right triangular `SPECIAL ISSUE` / `DASH` / `FIRE` arc) AND **PC controls** (`WASD` + Mouse aim/shoot + `Shift` Dash + `E` Special Issue) so teammates can join from either phones or laptops.
2. **Authentic MSU-IIT Branding:** The game integrates all **7 MSU-IIT colleges**, their **7 official college student publications**, and **Silahis** (MSU-IIT's flagship student publication) using their **real-world brand colors, logos, and taglines** (verified from official Facebook pages and documented in `docs/BRAND_BOOK.md`).
3. **Gameplay Genre — Territory War + Arena Shooter ("Scoop Wars: Campus Battle"):**
   * All 7 colleges have a fortified home territory with a **glowing energy dome** around the central **Silahis Broadcast Tower**.
   * Players fight with unique college weapons, **eliminate rivals** (`OUT OF PRINT!`) to make them drop **Golden Scoop Orbs**, heal inside their own dome, and carry Scoops home to **PUBLISH** — expanding their glowing territory dome, scoring points, and triggering live **Silahis Breaking News** ticker headlines.

---

## 3. Current Status & What Is Already Done

### Completed Milestones
- [x] **Game Concept Locked:** *SCOOP WARS: Campus Battle* (Territory Capture + Arena Shooter + 7 Publications + Silahis Broadcast Tower).
- [x] **Interactive 16:9 Landscape UI Prototype Built & Deployed:**
  - `index.html` and `prototype/index.html` — Playable 2D-canvas + Tailwind prototype demonstrating the exact **Lobby** (3-column holographic layout, room code copy, 7/7 party strip, class perks, weapon stats, 7-college carousel, Shop/Chat/Friends drawers) and **Battle Arena** (sunlit campus, 7 domes, Silahis Tower, auto-aim shooting, dual-thumb multi-touch controls, damage popups, flying newspaper particles, Silahis live ticker, and match-end podium).
  - Hosted live via GitHub Pages at `https://perlando.github.io/scoop-wars-campus-battle/`.
- [x] **Authentic Brand Book v2.0 Written:** `docs/BRAND_BOOK.md` contains the verified MSU-IIT publication color matrix, readability trims, typography, and all 30 Gemini image prompts.
- [x] **All 31 High-Res Game Assets Generated & Committed (`assets/`):**
  - `assets/brand/` — `4.1_Official_Game_Logo.png`, `4.2_App_Icon_1x1.jpg`, `4.3_Splash_Key_Art_16x9.jpg`
  - `assets/emblems/` — `5.1_Crest_Silahis.png` through `5.8_Crest_CHS_The_Caduceus.png` (8 transparent PNGs)
  - `assets/characters/` — `6.1_Character_CCS_Tech_Striker.png` through `6.7_Character_CHS_Combat_Medic.png` (7 transparent PNGs)
  - `assets/territories/` — `7.1_Territory_CCS_The_Motherboard_Hub.png` through `7.8_Landmark_Silahis_Broadcast_Tower.png` (8 transparent PNGs)
  - `assets/environment/` — `8.1_Campus_Environment_Props_Sheet.png`, `8.2_Collectibles_and_Pickups_Sheet.png`, `8.3_Combat_VFX_Sheet_7_Colleges.png`
  - `assets/map/` — `9.1_Full_Campus_Map_Isometric_16x9.jpg`, `9.2_TopDown_Tactical_Minimap_16x9.jpg`

### Built on branch `claude/nifty-lamport-s8a36b`
- [x] **WebGL2 engine (Three.js + Vite)** in `client/`.
- [x] **Authoritative multiplayer server (Express + Socket.IO)** in `server/`: room codes, invite links, ready/host flow, chat, bots, reconnecting.
- [x] **Asset optimization:** `npm run assets` turns the masters into small WebP files in `client/public/assets/` (committed).
- [x] **14 animated 3D fighters** (male and female per college), cut from the design sheets in `assets/sheets/` by `scripts/cut-heroes.py`. The lobby picker is looks only and never affects the rules.
- [x] **3D arena, buildings, HUD, lobby stage and podium.**
- [x] **Splash, menu, lobby, HUD, touch + desktop controls, podium, procedural sound.**
- [x] **Automated checks:** `npm test`, plus a two-browser match (laptop + emulated phone) covering refresh/rejoin and return to lobby.

### Still To Do
- [x] **Deployed:** https://scoop-wars.onrender.com (Render service `scoop-wars`, free plan, Singapore). It auto-deploys on every push to `claude/nifty-lamport-s8a36b`, which ends running matches; put `[skip render]` in a commit message to avoid that.
- [ ] **Sculpted fighters:** 1 of 14 done, see section 0.
- [ ] **Merge to `main`**, then switch the Render service's branch to `main`.
- [ ] **Playtest on real phones over mobile data.** Only emulated phones have been tested; frame rate and latency on real hardware are unknown.
- [ ] **Balance with real players.** Bots favor CHS and CSM; tune numbers in `shared/colleges.ts`.
- [ ] **Record the group demo video** and submit on MOLE.

### Decisions Worth Knowing
- One root `package.json` instead of workspaces; `shared/` is imported by both client and server.
- One fighter per college, so 7 players per room. Late joiners take over a bot.
- Rooms live in server memory: run a single instance, and restarting the server ends all matches.
- The prototype's Shop was a mock-up with no function, so it was left out. Lobby stats come from the real weapon numbers.
- Painted fighters (the live ones): each is one skinned mesh (about 5,900 triangles, one 512 px texture). `cut-heroes.py` cuts the sheet's front and back views into body parts and inflates them; body landmarks per character are in its `L` table. `Hero.ts` computes all movement in code, so there are no animation files.
- `BONES` in `cut-heroes.py` must stay in the same order as `SKELETON` in `Hero.ts`.
- Tune fighters with `npx vite client` and `/lab.html` (`?i=0..6`, `&f` for female, `&back`, `view=game`, `zoom=`). It shows the sculpted version where one exists; add `&flat` for the painted one.
- CSM's arms and legs come from the first painting because the cannon hides them on the sheet. The cloth behind the CHS rifle is painted in.
- Buildings, domes, scenery, shots and effects are real geometry.
- `glow` colors in `shared/colleges.ts` are brightened from the brand primaries so all 7 stay distinct in battle.

---

## 4. Authentic 7-College & Publication Spec Sheet

> **Important:** Note that `prototype/index.html` still uses the pre-v2.0 prototype colors (`#06b6d4` CCS, `#f97316` COE, `#10b981` CSM, `#a855f7` CASS). **The real WebGL2 game MUST use the authentic Brand Book v2.0 colors below!**

| Code | College | Official Publication | Primary Color | Readability Trim | Role & Weapon | Special Issue Ultimate | Asset Files |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **CCS** | College of Computer Studies | **The Motherboard** | Electric Cobalt `#0038FF` | Neon Blue `#38BDF8` | Tech Striker · *Twin Cyan Blaster* (rapid dual shots) | **EMP Barrage** (AoE dmg + slow) | `5.2_Crest_CCS...`, `6.1_Character_CCS...`, `7.1_Territory_CCS...` |
| **COE** | College of Engineering | **The Thu'um Publication** | Crimson Burgundy `#9B0A1A` | Blueprint White `#F1F5F9` + Ember `#EF4444` | Heavy Breaker · *Plasma Gear Launcher* (splash rocket) | **Shockwave Slam** (knockback + drop Scoop) | `5.3_Crest_COE...`, `6.2_Character_COE...`, `7.2_Territory_COE...` |
| **CSM** | College of Science & Mathematics | **Ad Infinitum** | Royal Violet `#6B21A8` | Luminous Lavender `#C084FC` | Quantum Controller · *Quantum Lab Cannon* (slowing orbs) | **Gravity Nova** (pulls Scoops + slows rivals) | `5.4_Crest_CSM...`, `6.3_Character_CSM...`, `7.3_Territory_CSM...` |
| **CEBA** | College of Economics, Business & Accountancy | **Sindaw** | Sunlit Gold `#EAB308` | Warm Cream `#FEF9C3` | Market Raider · *Golden Spread Shot* (3-way fan) | **Market Overdrive** (4.5s speed + rapid fire) | `5.5_Crest_CEBA...`, `6.4_Character_CEBA...`, `7.4_Territory_CEBA...` |
| **CED** | College of Education | **Sidlak** | Midnight Navy `#0F3D7A` | Starlight White `#FFFFFF` / `#93C5FD` | Beacon Marksman · *Sidlak Light Rifle* (long-range sniper) | **Beacon Flash** (radial stun + dmg) | `5.6_Crest_CED...`, `6.5_Character_CED...`, `7.5_Territory_CED...` |
| **CASS** | College of Arts & Social Sciences | **CASSayuran** | Forest Emerald `#166534` | Bright Leaf `#22C55E` + White | Sonic Trickster · *Sonic Ink Amplifier* (piercing wave) | **Spotlight Burst** (360° piercing ring) | `5.7_Crest_CASS...`, `6.6_Character_CASS...`, `7.6_Territory_CASS...` |
| **CHS** | College of Health Sciences (Nursing) | **The Caduceus** | Medical Azure `#0284C7` | **Hospital White Primary** `#FFFFFF` | Combat Medic · *Bio-Dart Injector* (lifesteal darts) | **Vital Shield** (+1800 HP + 4.2s shield) | `5.8_Crest_CHS...`, `6.7_Character_CHS...`, `7.7_Territory_CHS...` |
| **Center** | MSU-IIT Flagship | **Silahis** | MSU-IIT Maroon `#8B0000` | Broadcast Gold `#F59E0B` + White | Central Broadcast Tower (spawns Golden Scoops + live ticker) | — | `5.1_Crest_Silahis...`, `7.8_Landmark_Silahis...` |

---

## 5. Architecture

```text
shared/colleges.ts          All college data and weapon stats
shared/world.ts             Map layout, movement, collision (used by server AND client prediction)
shared/protocol.ts          Socket message types
server/index.ts             Express + Socket.IO; serves dist/client
server/RoomManager.ts       Rooms, seats, host, reconnecting, input validation
server/GameSimulation.ts    30 Hz match rules
server/bot.ts               Bot behavior
client/src/main.ts          Screen routing and render loop
client/src/stage.ts         16:9 stage scaling
client/src/ui/              Menus, lobby, podium (screens.ts), battle overlay (hud.ts)
client/src/game/            Engine, CampusScene, Buildings, Hero (fighter + animation), looks (weapon holds),
                            Showcase (lobby and podium stage), Entities, Effects, Input, Battle (prediction + events)
client/src/game/sculpt.ts   Loader and material for sculpted fighters (off unless the address has ?sculpt)
client/lab.html             Fighter pose viewer, development only
client/sculpt.html          Sculpt viewer in the sheet's resting pose, development only
test/simulation.test.ts     Rule tests
scripts/optimize-assets.mjs Master art to WebP
scripts/cut-heroes.py       Design sheets to painted 3D fighters
scripts/sculpt/             Sculpted fighters as code, their build and checking tools
docs/SCULPTING.md           How to sculpt a fighter
```

---

## 6. Known Gotchas & Lessons Learned

* **Mobile WebView / Iframe Height Collapse:** Never wrap the top-level stage in `position: fixed; height: 100dvh` without a normal-flow fallback—mobile preview frames can report `0px` viewport height. Use the normal-flow `stageWrap` + `scale()` pattern proven in `prototype/index.html`.
* **Older Mobile WebViews:** Keep the `CanvasRenderingContext2D.prototype.roundRect` polyfill if drawing 2D HUD overlays.
* **Three.js Texture Memory on Mobile:** Always resize/compress the 31 assets before loading them as WebGL2 textures so phones don't stutter or run out of GPU memory.
* **Testing a build:** run `node dist/server.js` after `npm run build`. `tsx server/index.ts` alone does not serve the client.
* **Change movement only in `shared/world.ts`.** If client and server movement differ, players will see their fighter snap back.
* **GitHub Pages Entry:** Remember that root `index.html` currently serves the static prototype on GitHub Pages (`https://perlando.github.io/scoop-wars-campus-battle/`). Keep `prototype/index.html` intact as a fallback reference when moving to the Vite + Express production structure.

---

## 7. Handoff Maintenance Rule (For All Agents)

* **Keep `HANDOFF.md` current:** Whenever you complete a milestone, add/change architecture, update assets, or discover a new gotcha, update `HANDOFF.md` (timestamp, latest commit hash, checked-off tasks, and updated next steps) before finishing your turn and push it to GitHub alongside your changes.

