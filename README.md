# SCOOP WARS: Campus Battle

**ITE 183 — Web Systems and Technologies (Lab 4: In-Browser Graphics & Multiplayer Loop)**

An in-browser **WebGL2 multiplayer 3D campus territory shooter** inspired by MSU-IIT's **7 Colleges**, their **official college student publications**, and **Silahis** (MSU-IIT's official institute-wide publication).

---

## The 7 Colleges & Campus Publications

| College | Full Name | Campus Publication | Weapon | Special Issue Ultimate |
| :--- | :--- | :--- | :--- | :--- |
| **CCS** | College of Computer Studies | **The Motherboard** | Twin Cyan Blaster | EMP Barrage |
| **COE** | College of Engineering | **Thu'um** | Plasma Gear Launcher | Shockwave Slam |
| **CSM** | College of Science and Mathematics | **Ad Infinitum** | Quantum Lab Cannon | Gravity Nova |
| **CEBA** | College of Economics, Business, and Accountancy | **Sindaw** | Golden Spread Shot | Market Overdrive |
| **CED** | College of Education | **Sidlak** | Sidlak Light Rifle | Beacon Flash |
| **CASS** | College of Arts and Social Sciences | **CASSayuran** | Sonic Ink Amplifier | Spotlight Burst |
| **CHS** | College of Health Sciences (Nursing) | **The Caduceus** | Bio-Dart Injector | Vital Shield |

* **Center Landmark & Live Feed:** **Silahis Broadcast Tower** — spawns Golden Scoop Orbs and broadcasts live eliminations, Scoop steals, and territory lead changes.

## How to play

Grab a **Golden Scoop** and carry it home to **publish** it: 100 points, and your dome grows. Knocking out a rival gives 25 points and makes them drop their Scoop. Standing in your own dome heals you. The highest score when time runs out wins.

| | Phone | Laptop |
| :--- | :--- | :--- |
| Move | Left stick | `WASD` |
| Aim and shoot | Fire button (aims by itself) | Mouse, or `Space` to aim by itself |
| Dash | Dash button | `Shift` |
| Special Issue (when full) | Special button | `E` |

Up to 7 players per room, with bots in the empty seats. Six power-ups appear around the campus: shield, damage, bullet speed, sprint, armor and special charge.

---

## Play it online

**https://scoop-wars.onrender.com** (the first load can take about a minute while the free server wakes up)

## Play it locally

Needs Node.js 20 or newer.

```bash
npm install
npm run build
npm start          # http://localhost:3000
```

Phones on the same Wi-Fi can join at `http://<your-laptop-ip>:3000`. For development with live reload, use `npm run dev` and open `http://localhost:5173`.

| Command | What it does |
| :--- | :--- |
| `npm test` | Tests the game rules, including full bot matches |
| `npm run typecheck` | Checks types across client, server and shared code |
| `npm run assets` | Rebuilds the small WebP art from the masters in `assets/` |
| `python3 scripts/cut-heroes.py` | Rebuilds the 14 animated fighters from `assets/sheets/` (needs `numpy scipy opencv-python-headless`) |
| `npm run sculpt` | Rebuilds the sculpted fighters (see `docs/SCULPTING.md`) |
| `npm run apk` | Builds the offline Android app, one player against bots (needs Java 17+ and an Android SDK in `ANDROID_HOME`) |
| `MATCH_SECONDS=30 npm start` | Runs short matches for testing |

## How it works

```mermaid
flowchart LR
  I[Touch / WASD + mouse] --> P[Client prediction]
  P --> R[Three.js WebGL2 renderer]
  P -- "input, 30 per second" --> S[Room + GameSimulation<br/>30 ticks per second]
  S -- "snapshots + events" --> C[Reconcile own fighter<br/>interpolate rivals]
  C --> R
```

* **WebGL2:** `client/src/game/` renders a Three.js scene with a custom shader for the territory domes, instanced particles, 14 jointed 3D fighters animated in code, and automatic resolution scaling for slower phones.
* **Real-time multiplayer:** `server/` runs every match over Socket.IO WebSockets. Browsers only send inputs; the server decides movement, hits, Scoops and scores.
* **Shared rules:** `shared/` holds the colleges, map and movement code used by both sides.
* **Leaderboard:** the server records finished matches. On a free host the record is lost when the server sleeps or restarts.
* **Drop-outs:** a bot takes over a disconnected player, who gets their fighter back on reconnecting.

## Deploy

GitHub Pages cannot run the multiplayer server, so the game needs a Node.js host. `render.yaml` is ready for [Render](https://render.com): choose **New > Blueprint** and select this repository. Free instances sleep when idle, so open the link a minute before a demo.

The original 2D prototype is kept in `prototype/index.html`.
