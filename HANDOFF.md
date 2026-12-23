# Agent Handoff — SCOOP WARS: Campus Battle

> **Last Updated:** December 22, 2026 (PHT)  
> **Repository:** `PerLanDo/scoop-wars-campus-battle`  
> **Working branch:** `claude/nifty-lamport-s8a36b` (merged into `main` up to PR #6; see section 0 for what waits for approval)  
> **Live game:** https://scoop-wars.onrender.com, running the latest commit on the working branch without `[skip render]`  
> **Live Prototype Preview (GitHub Pages):** https://perlando.github.io/scoop-wars-campus-battle/  
> **Official Final Assets (Google Drive):** https://drive.google.com/drive/folders/1aJ8xyExAKhk53S8CKyOqRX6jRXua14WU *(all 31 finalized PNG/JPG assets synced to `assets/`)*

---

## 0. Start Here: Current State

| | State on December 23 |
| :--- | :--- |
| **Live site and `main`** | Everything through section 0g (In-Game Settings with Audio/Graphics/Controls + live Campus Leaderboard with Top Reporters & 7-College War) |
| **On the working branch only** | Final review fixes, section 0h. **Waiting for the user's OK to go live** |
| **Checked** | Type check (`0` errors), production + Brotli build, **22/22 unit tests** (including `LeaderboardStore` recording & disk persistence), Playwright E2E verification across Settings tabs, DOM flags, persistence, Reset Defaults, in-battle Settings, live match recording, and Leaderboard tabs (`0` console/page errors) |
| **Never checked** | Real phones: frame rate, ping, installing the APK, how the new sounds/BGM feel on speakers. This machine has no graphics card or phone, and no one has listened to the Web Audio output on a real device |

**Next steps, in order:**
1. Try the live game on real phones (`https://scoop-wars.onrender.com`) and the offline APK (`dist/scoop-wars-offline.apk`) over mobile data, and report the fps, ping, and audio feel. Fix anything that shows up.
2. Record the demo video on the **website** (the offline app has no multiplayer) and submit on MOLE before December 31, 11:59 PM PHT.

**Rules while working:**
- Put `[skip render]` in every commit message until the user approves going live. Any push to this branch without it redeploys the live game and ends running matches. Merging to `main` does not redeploy.
- Do not use paid generation services without the user's clear approval.
- Never commit API keys or `android/release.keystore`. The Render key is not in this repo; ask the user if you need one.
- The user wants short, direct, honest answers: say what is weak and suggest something better.

---

## 0a. Sculpted Fighters (approved and live)

All 14 are sculpted from their own design sheets, within budget (battle ~8.3k–10.8k triangles, close-up 39.5k–56.9k, vertices 27k–40.9k < 65,535). `?painted` on the website shows the old ones. To change one, read `docs/SCULPTING.md` section 0 and `docs/SCULPT_BRIEF.md`; section 8 there describes going back.

**Sharper faces:** all 14 are in, made by the user with Gemini. See `docs/FACE_UPGRADE.md`.

**Known differences from the sheets (small):**
- [x] **ccs:** ~~paint seams in the bangs of `ccs-f` up close~~ *(smoothed `hairline` & `blend(3.2, capHair, ...)` in section 0e)*; shoes simpler than drawn.
- [ ] **coe:** launcher is held at the hip, not on the shoulder, so the face stays visible; `coe-f` wears the pack her back view omits.
- [x] **csm:** ~~purple streak of `csm-f` is thinner than drawn~~ *(widened and raised cleanly in section 0e)*; hair ends slightly jagged up close.
- [ ] **ceba:** hair flatter than drawn; lens rims slightly ragged; blocky soles.
- [x] **ced:** ~~`ced-m` collar lacks clean gold trim~~ *(replaced with conformal proud lapel V-edge gold trim in section 0e)*; boots show paint seams.
- [ ] **cass:** hands are closed fists; braids of `cass-f` hang in front, the sheet flares them out.
- [ ] **chs:** boots simpler than drawn; faint patch on the inner thigh of `chs-f`.

**Shared files:** `coe-m` uses `coe-f.ts`; `csm-f`, `chs-f`, `cass-f` and `ccs-f` use the male file of their college; all 14 share `scripts/sculpt/parts.ts` (`refinedEar`, `connectNeck`, `neckRings`, `jawShade`). Rebuild both genders after editing shared files. The type check does not cover `scripts/`, so always run the build too.

**Speed (December 22, after the rebuild):** median frame work with a 6x slowed CPU was 17.3 and 15.1 ms with sculpts, 15.1 and 15.5 ms without; the slowest 5% took 37 to 43 ms against 35 to 36 ms. Sculpts draw about 26% more triangles. The 14 battle models total 3.4 MB. This machine has no graphics card, so a real phone still has to confirm it.

---

## 0b. Look, Lobby and Loading Update (December 22, approved and live)

- **Loading:** `npm run build` also writes Brotli copies (`scripts/compress.mjs`, served by `server/files.ts`). Art links carry `?v=<hash>` and are cached for good. `preloadFighters` fetches all 14 battle models from the title screen on; the close-up replaces the battle model shortly after. On a 4 Mbps, 120 ms link a pick took 3.2 to 4.3 s before and 0.5 to 0.6 s after.
- **Lobby:** seats and college cards are one row. Picks show at once and the server confirms them. **Card art comes from Gemini:** see `docs/CARD_ART.md`. All 14 are in; `scripts/cards.mjs` adds or replaces one.
- **Campus:** textured ground, trees and glass live in `Surfaces.ts`. `fine` is the first detail the engine drops on a slow device.
- **Shooting:** all flashes, trails, sparks and smoke are one batch in `Sprites.ts`.
- **Sculpt art:** `npm run sculpt` also writes the half-size `-far.webp`.
- **Cost:** game code takes the same time as before, but drawing takes about 25% longer on this machine, which has no graphics card. Confirm on a real phone.

---

## 0c. Slow-Network Update (December 22, approved and live)

* **Wire format:** `shared/wire.ts` packs snapshots (30 a second) into binary, about 8 KB/s per player instead of 54. A new `FighterSnap` or `GameEvent` field must be added to `pack` and `unpack`; `test/network.test.ts` fails otherwise. Names and looks travel in `RoomInfo.roster`.
* **Rivals' timing:** `client/src/game/Timeline.ts` draws rivals 70-400 ms in the past, depending on how unevenly snapshots arrive.
* **Downloads:** battle models load in turn (`inTurn` in `Hero.ts`). `onlyFighters` stops everything the current match does not need.
* **Drawing:** the lawn and paths draw after the scenery, and `Engine.adapt` reacts within a second.
* **Measured** at 400 kbps with signal drops: typical ping 1845 to 175 ms, time behind the match 1.7-2.9 s to 0.1-0.4 s. Not yet tested on real phones.

---

## 0d. Instant Shooting and Offline Android App (December 22, approved and live)

* **Shooting:** `Battle.shoot` shows our own shot in the frame of the tap; the server still decides all damage, and its shot is matched to ours when it arrives (`own`). `Input.press` and `want` in `GameSimulation` keep very quick or slightly early taps from being lost.
* **Measured** on a simulated slow link (about 450 ms ping), 10 taps each: a normal tap showed its shot after about 460 ms before, in the next frame now. Taps shorter than one frame fired 0 of 10 before, 10 of 10 now.
* **Known limit:** on a slow connection a shot can look like a hit and do no damage, because the server has the final say.
* **Feedback:** recoil, camera kick, shells, hit markers, and a layered sound per weapon in `audio.ts`.
* **Offline app:** `npm run apk` (needs `ANDROID_HOME`) builds `dist/scoop-wars-offline.apk`. It is the same game, built with `--mode offline`, where `client/src/connection/offline.ts` runs `RoomManager` and the bots inside the app. One player against six bots; group play still needs the website.
* **Signing key:** `android/release.keystore` is not in git. An APK signed with another key only installs after the old app is removed. The user was sent the key on December 22; ask for it before building an update.
* **Building it:** install Java 17+ and an Android SDK with build-tools 35 and platform 35. The app has no permissions, targets Android 7 or newer, and does not work on iPhones.

---

## 0e. Refined Ears & Necks + MLBB Lobby, Animations, VFX & Audio (December 22, approved and live)

* **Refined 14 Sculpt Anatomy (`scripts/sculpt/parts.ts`, all 14 `scripts/sculpt/*.ts`):**
  * Added shared `refinedEar()` (swept-back pinna, raised curved helix rim, carved concha bowl & upper fossa, antihelix ridge, front tragus nub, tapered earlobe, skull-root fillet) across all 10 exposed-ear fighters (`coe-m/f`, `csm-m/f`, `ceba-m/f`, `ced-m/f`, `chs-m/f`) and tightened flush ear-cup seating for `ccs-m/f` and `cass-m/f`.
  * Added shared `connectNeck()`, `neckRings()`, and `jawShade()` — eliminated the disconnected jaw-to-neck cylinder seam across all 14 fighters with smooth 4–5 ring anatomical necks, `chest`→`head` blended skinning weights, and warm under-chin shading while preserving all 14 HD Gemini faces.
  * Polished `ccs-f` forehead bangs seam, `csm-f` purple hair streak, and `ced-m` gold collar V-trim; fixed outer eyebrow clipping on `ceba-f`, `ced-f`, `csm-f`, `cass-f`, `coe-f`, `chs-m`, and `chs-f`, and straightened/centered `chs-f`'s 3/4-turned face & eye sockets. All 14 `.bin`, `-far.bin`, `.webp`, `-far.webp` rebuilt within budget (39.5k–56.9k close-up tris, 8.3k–10.8k `-far` tris).
* **MLBB-Style Lobby Picking, Always-Moving Animations & 360° Drag (`Hero.ts`, `Showcase.ts`, `screens.ts`, `main.ts`, `style.css`):**
  * Continuous always-moving idle animation with 7 distinct college idle personalities + periodic micro-flourishes (`Hero.ts`), plus `hero.intro()` (1.25s drop-in landing, 360° flourish, weapon brandish) and `hero.salute()` (0.8s Ready-Up lock-in salute).
  * Holographic pedestal in `Showcase.ts` with slowly rotating glowing 3D college emblem (`EMBLEMS[i]`), dual counter-rotating neon rings, pick-switch entrance burst (shockwave rings, light pillar, spiral sparks, camera zoom punch), **360° touch/mouse drag-to-rotate** with smooth inertia, and Ready-Up `lockIn()` golden burst.
  * Animated MLBB Hero Callout Strip (`.hero-callout`) and `↻ Drag to rotate 360°` hint pill over `.lobby .hero`.
* **MLBB Combat VFX, Kill-Streak Announcer, Death & Victory Spectacle (`Battle.ts`, `Effects.ts`, `hud.ts`, `Showcase.ts`, `screens.ts`):**
  * Pure client-side kill-streak & 5s multi-kill announcer (`FIRST BLOOD!`, `DOUBLE SCOOP!`, `TRIPLE EDITION!`, `UNSTOPPABLE!`, `SHUT DOWN!`, `KILLING SPREE!`, `RAMPAGE!`) with glowing winged `#mlbbAnnounce` banner (`shared/` and `server/` untouched).
  * Dramatic 3D `Effects.death()` burst (dual shockwave rings, vertical shatter beam, spinning 3D emblem, 22 papers, 30 sparks, scorch), self-KO crimson vignette (`#koFlash`) + heavy shake, plus `healPulse()`, `dashTrail()`, `scoopAura()`, and `#bUlt.just-ready` shock ring.
  * Match-end animated **VICTORY! / TOP 3 FINISH! / DEFEAT** winged crest (`.podium-crest`), rotating golden #1 champion halo & starburst, rank-differentiated continuous podium celebrations, and periodic 3D podium fireworks.
* **Expanded Procedural Web Audio & Dynamic BGM (`client/src/audio.ts`, `client/src/main.ts`):**
  * Added zero-download Web Audio synthesis: `heroPick(college)` (7 unique college stingers), `lockIn()`, `ult(college)` (7 unique Special Issue sounds), escalating `kill(streak)`, `announce(tier)`, `death()`, `victory()`, `defeat()`, `respawn()`, `ultReady()`, `healPulse()`, `firework()`, and `countdownTick(urgent)`.
  * Added dynamic procedural background music (`bgm`) with adaptive tracks for `lobby` (114 BPM heroic synth), `battle` (134 BPM driving arena groove), `podium` (122 BPM victory loop), and `defeat` (94 BPM cool-down), muted via the existing sound toggle and auto-suspended when the tab is hidden.

---

## 0f. Arena Power-Ups, Loading Screens, Saved Career Data & Finish Climax (December 22, approved and live)

* **6 Arena Power-Up Orbs (`shared/powers.ts`, `shared/protocol.ts`, `shared/wire.ts`, `server/GameSimulation.ts`, `server/bot.ts`):**
  * Up to 4 glowing 3D power-up crystals (`PowerView` in `Entities.ts`) spawn around the mid-outer campus ring (`r = 16.5..24`) and appear as colored diamond gems on the minimap:
    1. **Aegis Barrier (`shield`, 8s):** Cyan energy dome absorbing 65% incoming damage.
    2. **Weapon Overcharge (`power`, 8s):** +55% weapon damage (`1.55×`).
    3. **Hyper Velocity (`rapid`, 8s):** **2× bullet speed**, faster fire rate (`0.72×` fireCd), and +25% reach (predicted client-side in `Battle.shoot`).
    4. **Turbo Sprint (`haste`, 8s):** +42% faster walk speed and 2× faster dash recharge.
    5. **Iron Press (`armor`, 9s):** 50% enemy bullet resistance, slow immunity, and +750 instant HP.
    6. **Breaking Surge (`ult`, instant):** +45% Special Issue charge and +1200 instant HP.
  * Wire format updated (`FLAGS` packed as `u16`, `s.p` packed compactly; `test/network.test.ts` confirms average snapshot stays `< 400` bytes; `test/simulation.test.ts` adds test #20 verifying all power-up multipliers).
  * Active buffs render as glowing HUD pills (`.buffs`), 3D fighter aura rings/domes (`FighterView`), ambient buff particles (`Effects.buffAura`), pickup bursts (`Effects.powerPickup`), and unique pickup SFX (`sfx.powerUp`).
* **Start-Up & Match-Start Loading Screens (`client/src/ui/screens.ts`, `client/src/main.ts`, `client/src/style.css`):**
  * **Boot Loader (`showBootLoader`):** Animated logo, dual spinning crest rings, live progress bar (`0% -> 100%`), and rotating Press Tips while WebGL2 & campus assets initialize.
  * **Match Loader (`showMatchLoader`):** MLBB-style 7-college VS roster loading overlay with portraits, crests, player/bot names, `"YOU"` badge, progress bar, and power-up tips when starting a match.
* **Persistent Saved Career Data & Creative UI (`client/src/stats.ts`, `client/src/ui/screens.ts`):**
  * Saves lifetime stats in `localStorage` (`scoop_wars_career_v1`): **Hours/Time Played**, **Characters Played (`X / 14`)**, **Matches & Win Rate**, **Total KOs**, **Deaths & K/D Ratio**, **Best Kill Streak**, **Scoops Published**, **Power-Ups Grabbed**, **Highest Score**, and **Favorite Fighter**.
  * Added glassmorphic **Press Pass Career Strip** on the Main Menu, **Career** & **Power-Ups** buttons in the Lobby header, and a tabbed **Press Dossier** modal (*Overview*, *14 Fighters*, *Power-Ups*).
* **Final-10s Tension & Match-Finish Climax Animation (`Battle.ts`, `hud.ts`, `Effects.ts`, `audio.ts`, `main.ts`):**
  * Pulsing crimson/gold arena vignette (`#finalVignette.climax`), giant slam countdown numerals (`5..1`), and intense 148 BPM battle BGM (`bgm.setIntense(true)`) during the final 10 seconds, followed by a dramatic `"PRESS DEADLINE!"` full-screen finish splash (`#finishSplash`), golden `Effects.finishBurst`, and `sfx.matchFinish()` gong before revealing the Podium.

---

## 0g. In-Game Settings & Campus Leaderboard (December 23, approved and live)

* **Comprehensive In-Game Settings (`client/src/settings.ts`, `audio.ts`, `Engine.ts`, `Input.ts`, `Battle.ts`, `hud.ts`, `screens.ts`, `style.css`):**
  * Persisted in `localStorage` (`scoop_wars_settings_v1`) and accessible from **Main Menu** (`#openSettings`), **Lobby Header** (`#settings`), and **In-Battle HUD** (`.hud .cfg` gear icon).
  * **Audio:** Master Sound toggle (synced live with `.snd` buttons), independent **BGM Volume (0–100%)**, **SFX Volume (0–100%)**, and **Test Sound** preview button via separate `bgmGain` and `sfxGain` Web Audio nodes.
  * **Graphics:** **Graphics Quality** (`Auto` / `High` / `Medium` / `Low`) controlling pixel ratio, shadows, campus detail, and adaptive tier; **Show FPS & Ping** (`html.hide-perf`); **Camera Shake & Recoil**; and **Reduced Flash & Motion** (`html.calm-fx`).
  * **Controls:** **Auto-Aim Assist**, **Touch Controls Size** (`Compact` / `Normal` / `Large` via `data-ctrl-size`), **Left-Handed Layout** (`html.left-hand` swapping joystick and action cluster), **Haptic Vibration** (`navigator.vibrate` on strong hits, KOs, deaths, power-ups, ult ready), **Player Display Name**, and **Reset Defaults**.
* **Campus Leaderboard (`shared/leaderboard.ts`, `server/Leaderboard.ts`, `server/RoomManager.ts`, `server/index.ts`, `client/src/leaderboard.ts`, `screens.ts`, `style.css`, `test/leaderboard.test.ts`):**
  * **Authoritative Server Recording:** `RoomManager` invokes an optional `onMatchEnd(sim)` callback on podium transition (keeping `RoomManager.ts` browser-safe for `offline.ts`); `LeaderboardStore` records human player rankings and all 7 colleges' standings to `data/leaderboard.json` (gitignored) and serves `GET /api/leaderboard`.
  * **Offline Fallback:** In offline APK mode or if unreachable, `client/src/leaderboard.ts` gracefully builds local standings from `localStorage` career data.
  * **UI (`openLeaderboard`):** Accessible from **Main Menu** (`#openLeaderboard`), **Lobby Header** (`#leaderboard`), and **Podium Screen** (`#podiumLb`) with **Top Reporters** (Top-3 Gold/Silver/Bronze cards, sortable by Score / Wins / Elims / Best Match, highlighted `YOU` row + pinned Your Standing bar) and **7-College War** (all 7 campus publications ranked with color-coded dominance bars, Wins, Scoops, KOs, and Total Score).

---

## 0h. Final Review (December 24 PHT, NOT on the live site, waiting for the user)

* **Last 10 seconds:** the red glow covered the whole phone screen; it now stays at the edges.
* **Phone lobby:** labels covered the fighter's head and legs. The callout is now two short lines, and the results buttons stay on one line.
* **Leaderboard:** Render's free disk is wiped whenever the server sleeps or restarts, so `data/leaderboard.json` does **not** last there. The page now says so, and shows the player's own record while the server has none. A lasting board needs a paid disk or an outside database. Scores built on the device use the real points (100 and 25), and the server keeps at most 200 names.
* **Rejoining** mid-match no longer announces a false "First Blood".
* **Speed:** sections 0e to 0g cost nothing measurable: about 1 ms of game code a frame and 46 draw calls, same as before them. A tap still shows its shot in the next frame.
* **Test scripts** must wait for `.loader` to disappear before clicking `#enter`.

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
- [x] **Sculpted fighters:** all 14 are live, see section 0.
- [x] **Look, lobby and loading update:** live, see section 0b.
- [x] **Card art:** 14 Gemini pictures from the user, see `docs/CARD_ART.md`.
- [x] **Slow-network update:** live, see section 0c.
- [x] **Merged to `main`** on December 22 (up to PR #6 on December 23).
- [ ] **Put the final review fixes live and merge them.** Waiting for the user, see section 0h.
- [ ] **Try the offline Android app on a real phone.** The APK is built and signed but was never installed.
- [ ] **Switch the Render service's branch to `main`.** It still deploys from `claude/nifty-lamport-s8a36b`.
- [ ] **Playtest on real phones over mobile data.** Only emulated phones have been tested; frame rate and latency on real hardware are unknown.
- [ ] **Balance with real players.** Bots favor CHS and CSM; tune numbers in `shared/colleges.ts`.
- [ ] **Record the group demo video** and submit on MOLE.

### Decisions Worth Knowing
- One root `package.json` instead of workspaces; `shared/` is imported by both client and server.
- One fighter per college, so 7 players per room. Late joiners take over a bot.
- Rooms live in server memory: run a single instance, and restarting the server ends all matches.
- The prototype's Shop was a mock-up with no function, so it was left out. Lobby stats come from the real weapon numbers.
- Painted fighters (the old ones, shown with `?painted`): each is one skinned mesh (about 5,900 triangles, one 512 px texture). `cut-heroes.py` cuts the sheet's front and back views into body parts and inflates them; body landmarks per character are in its `L` table. `Hero.ts` computes all movement in code, so there are no animation files.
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
shared/wire.ts              Compact form of snapshots and commands
server/index.ts             Express + Socket.IO; serves dist/client
server/RoomManager.ts       Rooms, seats, host, reconnecting, input validation
server/GameSimulation.ts    30 Hz match rules
server/bot.ts               Bot behavior
server/files.ts             Serves the built client, compressed
client/src/connection/      online.ts (Socket.IO) or offline.ts (server inside the app), chosen by the build mode
client/src/main.ts          Screen routing and render loop
client/src/stage.ts         16:9 stage scaling
client/src/ui/              Menus, lobby, podium (screens.ts), battle overlay (hud.ts)
client/src/game/            Engine, CampusScene, Buildings, Hero (fighter + animation), looks (weapon holds),
                            Showcase (lobby and podium stage), Entities, Effects, Sprites, Surfaces, Input, Timeline (smooths
                            uneven snapshots), Battle (prediction, own shots, events)
client/src/game/sculpt.ts   Loader and material for sculpted fighters (default; ?painted shows the painted ones)
client/lab.html             Fighter pose viewer, development only
client/sculpt.html          Sculpt viewer in the sheet's resting pose, development only
test/simulation.test.ts     Rule tests
test/network.test.ts        Compact messages and timing tests
android/                    Offline Android app: build.sh, manifest, one Java class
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
* **Game skills:** `.agents/skills/` holds the router and 15 skills from `gamedev-skills/awesome-gamedev-agent-skills` (Apache-2.0, commit `2edd54a`). `.claude/skills` is a link to the same folder, because Claude Code does not read `.agents/skills/`. The other 66 skills cover Godot, Unity, Unreal and other engines and were left out on purpose.
* **Match tools:** they test the sculpted fighters by default; add `?painted` to the address to test the painted ones.
* **Live game sleeps:** Render's free plan stops the server when idle. The first visit can show a 502 error for up to about 30 seconds. Open the link a minute before a demo or a grading session.
* **Testing a build:** run `node dist/server.js` after `npm run build`. `tsx server/index.ts` alone does not serve the client. Restart it after every build: it lists the compressed files only at startup. Set `MATCH_SECONDS=12` for a quick match.
* **Change movement only in `shared/world.ts`.** If client and server movement differ, players will see their fighter snap back.
* **GitHub Pages Entry:** Remember that root `index.html` currently serves the static prototype on GitHub Pages (`https://perlando.github.io/scoop-wars-campus-battle/`). Keep `prototype/index.html` intact as a fallback reference when moving to the Vite + Express production structure.

---

## 7. Handoff Maintenance Rule (For All Agents)

* **Keep `HANDOFF.md` current:** Whenever you complete a milestone, add/change architecture, update assets, or discover a new gotcha, update `HANDOFF.md` (timestamp, latest commit hash, checked-off tasks, and updated next steps) before finishing your turn and push it to GitHub alongside your changes.

