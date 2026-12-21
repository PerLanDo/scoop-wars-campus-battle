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

---

## Current Status

* **`prototype/index.html`** — Interactive **16:9 Landscape** mobile-optimized two-screen UI prototype (Lobby + Sunlit Isometric Battle Arena with dual-thumb multi-touch controls).
* **Next Milestone:** Full **Three.js (WebGL2)** 3D engine + **Node.js / Socket.IO** real-time multiplayer server.

## Quick Preview (Prototype)

Open `prototype/index.html` in a browser (rotate mobile phone to **landscape** for the full 16:9 widescreen experience) or serve locally:

```bash
npx serve prototype
```
