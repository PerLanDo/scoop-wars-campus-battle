# Agent Handoff — SCOOP WARS: Campus Battle

> **Last Updated:** December 22, 2026 (PHT)  
> **Repository:** `PerLanDo/scoop-wars-campus-battle` (`main` branch)  
> **Live Prototype Preview (GitHub Pages):** https://perlando.github.io/scoop-wars-campus-battle/  
> **Official Final Assets (Google Drive):** https://drive.google.com/drive/folders/1aJ8xyExAKhk53S8CKyOqRX6jRXua14WU *(all 31 finalized PNG/JPG assets synced to `assets/`)*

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

### Not Started Yet (Where You Continue!)
- [ ] **Real WebGL2 Engine (Three.js + Vite):** Current `index.html` is a 2D `<canvas>` UI prototype. It MUST be upgraded to a real **WebGL2 (`THREE.WebGLRenderer`)** 3D game to satisfy ITE 183 Lab 4.
- [ ] **Real-Time Multiplayer Backend (Node.js + Socket.IO):** Currently simulated with AI bots. Needs live WebSocket rooms, player sync, server-side combat/Scoop/territory state, and optional AI bot fill when fewer than 7 humans join.
- [ ] **Asset Integration & Optimization:** Wire all 31 finalized assets into the Splash, Lobby, HUD, and Three.js 3D scene (and compress/resize web copies so mobile loads quickly—raw `assets/` is ~53.3 MB of high-res transparent PNGs/JPGs).
- [ ] **Public Deployment & Playtest:** Deploy the Node + Vite build (e.g., Render, Railway, or Fly.io) so all teammates can join one HTTPS link for the group demo video.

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

## 5. Recommended Target Architecture

```text
scoop-wars-campus-battle/
├── client/                      # Vite + Three.js (WebGL2) + Tailwind frontend
│   ├── public/assets/           # Optimized WebP/PNG copies of assets/ for fast mobile load
│   ├── src/
│   │   ├── config/colleges.ts   # Single source of truth for all 7 colleges & stats
│   │   ├── net/socket.ts        # Socket.IO client (rooms, input send, state interpolation)
│   │   ├── ui/                  # SplashScreen, LobbyUI, BattleHUD, PodiumModal, MobileControls
│   │   └── game/
│   │       ├── Engine.ts        # Three.js WebGL2Renderer, isometric camera, lighting, resize
│   │       ├── CampusScene.ts   # Sunlit ground, radial walkways, Silahis Tower, 7 glowing domes
│   │       ├── Entities.ts      # Player 3D avatars/billboards, projectiles, Golden Scoops
│   │       └── Effects.ts       # Flying newspaper particles, shockwaves, floating dmg numbers
├── server/                      # Node.js + Express + Socket.IO authoritative game server
│   ├── index.ts                 # Serves built client/dist + Socket.IO endpoints
│   ├── RoomManager.ts           # Create/join room codes (#SCOOP-XXXX), ready states, host start
│   └── GameSimulation.ts        # 20–30 Hz tick loop: movement, shooting, HP, Scoops, bots, timer
├── prototype/index.html         # Preserved original 16:9 UI prototype
├── assets/                      # Full-res master generated assets (31 files)
├── docs/BRAND_BOOK.md           # Official Brand Book v2.0
└── HANDOFF.md                   # This file
```

---

## 6. Step-by-Step Next Tasks (Continue From Here)

### Phase 1 — Project Scaffold & Asset Optimization (Priority 1)
1. Initialize `package.json` with a clean workspace or single-repo setup:
   - Client: `vite`, `three`, `socket.io-client`
   - Server: `express`, `socket.io`, `cors` (serve `client/dist` from Express in production so frontend + WebSockets share one URL/port).
2. Create an asset optimization script (e.g., using `sharp` or Python `Pillow`) to generate lightweight web-ready copies in `client/public/assets/` (e.g., max 512px for crests/characters/territories, 1280px WebP/JPG for splash & map) while keeping originals untouched in `assets/`.

### Phase 2 — Splash Screen & Multiplayer Lobby UI (Priority 2)
3. Build the **16:9 Splash / Title Screen** using `4.3_Splash_Key_Art_16x9.jpg` and `4.1_Official_Game_Logo.png` with a **"TAP TO ENTER CAMPUS"** button (which also unlocks Web Audio + offers Fullscreen Landscape on mobile).
4. Upgrade the **16:9 Sci-Fi Lobby** from `prototype/index.html` to use:
   - Real `5.1`–`5.8` crests in the 7-college carousel and party strip.
   - Real `6.1`–`6.7` transparent hero PNGs floating over an animated Three.js/CSS holographic pedestal.
   - Authentic Brand Book v2.0 colors & taglines.
   - Real Socket.IO room creation (`CREATE ROOM`), room code join (`JOIN ROOM #XXXX`), college selection, Ready toggle, and Host **`JOIN BATTLE`** start trigger (with an **"Fill empty slots with AI Bots"** toggle so 2–4 teammates can still play a lively 7-college match!).

### Phase 3 — Real WebGL2 3D Campus Arena (Priority 3)
5. Build `Engine.ts` with `THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })` — verify **WebGL2** context (`renderer.capabilities.isWebGL2 === true`).
6. Build `CampusScene.ts` matching `9.1_Full_Campus_Map_Isometric_16x9.jpg`:
   - Sunlit grass plane + radial sandstone walkways + outer ring road + low-poly trees/hedges/cover walls.
   - Central **Silahis Broadcast Tower** (`7.8_Landmark_Silahis_Broadcast_Tower.png` textured 3D landmark / procedural 3D tower with glowing rotating beacon).
   - **7 College Territories** placed around the ring, each with its textured 3D stronghold (`7.1`–`7.7`), college flag crest (`5.2`–`5.8`), and a **translucent glowing 3D `SphereGeometry` energy dome** whose radius physically scales up as that college publishes Scoops!
7. Render **Fighters** (3D base ring + camera-facing sprite/3D rig using `6.1`–`6.7` + floating HP bar + nameplate + golden Scoop overhead indicator), **glowing 3D projectiles**, **flying newspaper page particles**, and **shockwave rings**.

### Phase 4 — Authoritative Multiplayer Loop (Priority 4)
8. Implement `server/GameSimulation.ts` at **20–30 ticks/sec**:
   - Process client inputs (`moveX`, `moveY`, `aimX`, `aimY`, `firing`, `dash`, `ultimate`).
   - Run server-side collision detection, HP damage, home-dome healing, eliminations (`OUT OF PRINT!`), Scoop drops/pickups/publishes, and 2-minute match timer (`LOBBY → COUNTDOWN → PLAYING → PODIUM`).
   - Broadcast state snapshots + `silahis:news` events for the live bottom ticker.
   - Add client-side linear interpolation (`lerp`) so remote players move smoothly at 60 FPS even on mobile data.

### Phase 5 — Controls, Polish & Deployment (Priority 5)
9. Keep **dual-thumb multi-touch controls** (left joystick + right `FIRE` / `DASH` / `SPECIAL ISSUE`) AND add **desktop `WASD` + Mouse aim/click**.
10. Add lightweight procedural Web Audio SFX (laser pew, rocket boom, newspaper rustle on publish, Silahis chime) with a mute button.
11. Deploy to a public Node host (Render / Railway / Fly.io), test with multiple devices simultaneously, update `README.md` with local run instructions & architecture diagram, and prepare for the **Dec 31** MOLE submission!

---

## 7. Known Gotchas & Lessons Learned

* **Mobile WebView / Iframe Height Collapse:** Never wrap the top-level stage in `position: fixed; height: 100dvh` without a normal-flow fallback—mobile preview frames can report `0px` viewport height. Use the normal-flow `stageWrap` + `scale()` pattern proven in `prototype/index.html`.
* **Older Mobile WebViews:** Keep the `CanvasRenderingContext2D.prototype.roundRect` polyfill if drawing 2D HUD overlays.
* **Three.js Texture Memory on Mobile:** Always resize/compress the 31 assets before loading them as WebGL2 textures so phones don't stutter or run out of GPU memory.
* **GitHub Pages Entry:** Remember that root `index.html` currently serves the static prototype on GitHub Pages (`https://perlando.github.io/scoop-wars-campus-battle/`). Keep `prototype/index.html` intact as a fallback reference when moving to the Vite + Express production structure.

---

## 8. Handoff Maintenance Rule (For All Agents)

* **Keep `HANDOFF.md` current:** Whenever you complete a milestone, add/change architecture, update assets, or discover a new gotcha, update `HANDOFF.md` (timestamp, latest commit hash, checked-off tasks, and updated next steps) before finishing your turn and push it to GitHub alongside your changes.

