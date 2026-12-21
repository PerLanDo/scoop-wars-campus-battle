# SCOOP WARS: Campus Battle — Official Brand Book & Gemini Asset Prompt Pack

> **Course:** ITE 183 · Web Systems and Technologies (Lab 4)  
> **Concept:** 16:9 Landscape WebGL2 Multiplayer Campus Territory Shooter  
> **Universe:** MSU-IIT's 7 Colleges, 7 College Publications & **Silahis**

---

## 1. Brand Core & World Identity

* **Game Title:** `SCOOP WARS: CAMPUS BATTLE`
* **Tagline:** *"Own the Turf. Break the Story."*
* **Genre:** Stylized 3D Isometric Arena Shooter × Territory Capture (16:9 Widescreen)
* **Visual Pillars:**
  1. **Crisp Stylized 3D Charm** — Chunky, readable chibi-hero proportions and low-poly/hand-painted PBR buildings (inspired by *Brawl Stars*, *Clash*, and *Valorant Mobile*) that stay razor-sharp on mobile screens and translate cleanly into **Three.js / WebGL2**.
  2. **Daylight Battle vs. Cyber Newsroom Contrast** — The **Lobby** feels like a sleek futuristic broadcast studio (deep cyber navy + glowing holographic panels), while the **Battle Arena** bursts with sunlit daylight campus grass, sandstone plazas, and luminous college energy domes.
  3. **Instant Color Readability** — Every college has one unmistakable jewel-tone color, one silhouette emblem, one building architecture, and one publication identity.

---

## 2. Official Color Palette System

### Core Brand & Arena Colors
* **Cyber Studio Navy (Lobby BG):** `#06101F` / `#0B1C35`
* **Holo UI Cyan (Lobby Borders):** `#38BDF8`
* **Silahis Broadcast Gold (Center / Scoops / CTA):** `#F59E0B` · Highlight `#FDE047`
* **Sunlit Campus Grass:** `#6DA642` · Highlight `#85BD52`
* **Sandstone Campus Walkways:** `#D6C7A9` · Shadow `#B7A685`
* **Battle HUD Dark Glass:** `#0F172A` (90% opacity)

### The 7 Colleges & Publications Palette

| College | Publication | Primary Hex | Shadow Hex | Glow Accent | Signature Silhouette |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **CCS** | *The Motherboard* | `#06B6D4` | `#0E7490` | `#67E8F9` | Microchip & Circuit Spires |
| **COE** | *Thu'um* | `#F97316` | `#C2410C` | `#FDBA74` | Dragon Gear & Industrial Forge |
| **CSM** | *Ad Infinitum* | `#10B981` | `#047857` | `#6EE7B7` | Infinity Atom & Crystal Observatory |
| **CEBA** | *Sindaw* | `#EAB308` | `#A16207` | `#FEF08A` | Eternal Torch & Modern Commerce Tower |
| **CED** | *Sidlak* | `#3B82F6` | `#1D4ED8` | `#93C5FD` | Rising Sun Book & Columned Hall |
| **CASS** | *CASSayuran* | `#A855F7` | `#7E22CE` | `#D8B4FE` | Theater Mask Scroll & Amphitheater |
| **CHS** | *The Caduceus* | `#14B8A6` | `#0F766E` | `#5EEAD4` | Winged Caduceus & Medical Citadel |

---

## 3. Typography & UI Guidelines

* **Display / Logo / Headers:** Bold geometric sci-fi sans (e.g., *Rajdhani Bold*, *Exo 2 Black*, or *Orbitron ExtraBold*), ALL-CAPS with subtle metallic/cyan glow.
* **UI Labels & Ticker:** Clean high-legibility geometric sans (*Inter* / *Plus Jakarta Sans*), minimum `12px` on mobile.
* **Numbers (HP, Timers, Damage):** Bold tabular monospace (`4500 / 4500 HP`, `02:00`, `-420`).
* **Aspect Ratio:** Locked **16:9 landscape** (`1920×1080` / `960×540` virtual stage) with dual-thumb layout (left joystick, right triangular `SPECIAL ISSUE` / `DASH` / `FIRE` arc).

---

## 4. Master Style Anchor (Consistency Tip for Gemini)

Every prompt below shares the same art-direction DNA so all generated assets look like **one unified game**:
> Stylized 3D mobile game art (*Brawl Stars* / *Supercell* / *Overwatch* chibi-hero aesthetic), clean low-poly hand-painted PBR textures, bold readable silhouettes, crisp rim lighting, vibrant saturated colors, **no realistic humans, no cluttered backgrounds, no phone bezels**.

> [!TIP]
> **How to use these prompts on your phone:** Tap **Copy** on any code block below and paste it directly into Gemini! Once you generate your favorites, save them and send them back to me—I'll organize them into the repo and integrate them into the real WebGL2 game.

---

## 5. Brand Logo, Icon & Key Art Prompts (3 Prompts)

### 5.1 Official Game Logo (Transparent / Dark Backdrop)
```text
Professional stylized 3D mobile esports game title logo reading "SCOOP WARS:" on top in bold beveled metallic gold 3D letters and "CAMPUS BATTLE" below in gleaming cyber-cyan and white 3D letters, framed by sleek angled dark-navy armored wings, a tiny golden broadcast lightning spark, and a glowing newspaper scroll emblem behind the text. Clean centered composition isolated on a solid pitch-black #000000 background for easy background removal, crisp vector-like 3D game rendering, vibrant glow, ultra sharp typography, no extra text, no clutter.
```

### 5.2 Square App Icon / Favicon (1:1)
```text
Vibrant stylized 3D mobile game app icon (1:1 square), featuring a glowing golden campus broadcast tower silhouette behind a dynamic stylized chibi cyber-student hero visor shining electric cyan, holding a radiant golden Scoop energy orb with flying stylized white newspaper pages and colorful neon sparks (cyan, orange, emerald, gold, blue, purple, teal) bursting outward. Bold readable game icon composition, glossy Supercell / Brawl Stars 3D mobile game style, rounded badge feel, NO text, no phone frame.
```

### 5.3 Wide 16:9 Splash / Loading Screen Key Art
```text
Epic stylized 3D mobile game loading screen key art in 16:9 widescreen landscape (no UI, no HUD, no text). Seven heroic stylized 3D chibi-proportion university student fighters in colorful college tactical jackets stand in dramatic dynamic action poses charging toward the center where a massive glowing golden broadcast tower rises over a sunlit futuristic university campus plaza: cyan tech fighter with dual laser blasters (CCS), orange armored engineer with plasma gear launcher (COE), emerald scientist with glowing quantum cannon (CSM), gold business raider with triple spread carbine (CEBA), royal blue marksman with glowing light rifle (CED), violet stage artist with sonic wave emitter (CASS), and mint-teal combat medic with bio-dart injector (CHS). Glowing golden Scoop orbs and stylized white newspaper sheets swirl through the sunlit sky with energetic neon energy trails. Brawl Stars / Overwatch stylized 3D cinematic key art, bright vibrant lighting, crisp silhouettes.
```

---

## 6. Faction Crest Emblems (8 Prompts — 1:1 Icons)

Generate these for the **Lobby Carousel**, **Top Territory Dominance Bar**, and **In-Game Flags**.

### 6.1 CCS — *The Motherboard* Crest
```text
Stylized 3D mobile game faction emblem badge (1:1 square) for "CCS · The Motherboard": a glowing electric cyan (#06B6D4) futuristic microchip core with radiating circuit board traces inside a sleek beveled dark-navy hexagonal shield with metallic silver trim. Glossy 3D esports game icon style, vibrant neon cyan inner glow, isolated centered on a solid dark #050B14 background, crisp clean edges, NO text.
```

### 6.2 COE — *Thu'um* Crest
```text
Stylized 3D mobile game faction emblem badge (1:1 square) for "COE · Thu'um": a fierce stylized roaring fiery-orange (#F97316) mechanical dragon head framed inside a heavy glowing industrial gear cog within a beveled dark-bronze hexagonal shield. Glossy 3D esports game icon style, warm forge glow, isolated centered on a solid dark #050B14 background, crisp clean edges, NO text.
```

### 6.3 CSM — *Ad Infinitum* Crest
```text
Stylized 3D mobile game faction emblem badge (1:1 square) for "CSM · Ad Infinitum": a luminous emerald green (#10B981) glowing infinity symbol intertwined with orbiting atomic rings and a central crystal diamond inside a beveled dark-forest hexagonal shield. Glossy 3D esports game icon style, vibrant emerald glow, isolated centered on a solid dark #050B14 background, crisp clean edges, NO text.
```

### 6.4 CEBA — *Sindaw* Crest
```text
Stylized 3D mobile game faction emblem badge (1:1 square) for "CEBA · Sindaw": a radiant sovereign gold (#EAB308) blazing torch flame rising from a sleek laurel wreath and golden coin crest inside a beveled dark-amber hexagonal shield. Glossy 3D esports game icon style, bright golden glow, isolated centered on a solid dark #050B14 background, crisp clean edges, NO text.
```

### 6.5 CED — *Sidlak* Crest
```text
Stylized 3D mobile game faction emblem badge (1:1 square) for "CED · Sidlak": a radiant royal blue and bright sky-blue (#3B82F6) rising sun with sharp light rays emerging above an open glowing book inside a beveled deep-navy hexagonal shield. Glossy 3D esports game icon style, crisp luminous blue glow, isolated centered on a solid dark #050B14 background, crisp clean edges, NO text.
```

### 6.6 CASS — *CASSayuran* Crest
```text
Stylized 3D mobile game faction emblem badge (1:1 square) for "CASS · CASSayuran": a vibrant royal purple (#A855F7) stylized comedy-tragedy theater mask paired with a glowing feather quill and rolled parchment scroll inside a beveled dark-violet hexagonal shield. Glossy 3D esports game icon style, rich violet glow, isolated centered on a solid dark #050B14 background, crisp clean edges, NO text.
```

### 6.7 CHS (Nursing) — *The Caduceus* Crest
```text
Stylized 3D mobile game faction emblem badge (1:1 square) for "CHS · The Caduceus": a glowing mint-teal and crisp white (#14B8A6) winged medical caduceus staff set over a radiant medical cross inside a beveled dark-teal hexagonal shield. Glossy 3D esports game icon style, clean luminous teal glow, isolated centered on a solid dark #050B14 background, crisp clean edges, NO text.
```

### 6.8 Silahis — Central Broadcast Crest (Bonus)
```text
Stylized 3D mobile game emblem badge (1:1 square) for "Silahis": radiant golden sunbeams (#F59E0B and #FDE047) breaking through stylized clouds behind a sleek golden broadcast antenna tower and rolled front-page newspaper scroll inside a royal dark-gold circular crest. Glossy 3D esports game icon style, isolated centered on a solid dark #050B14 background, NO text.
```

---

## 7. Playable Game Characters (7 Prompts — Hero Showcases)

Generate these for the **Lobby Hero Pedestal**, **HUD Avatar Portraits**, and **3D Character Modeling References**.

### 7.1 CCS Fighter — Tech Striker (*The Motherboard*)
```text
Stylized 3D mobile game character design render (3:4 portrait, Brawl Stars / Overwatch chibi-hero proportions). Full-body heroic Filipino college student character representing CCS (College of Computer Studies): spiky dark hair, glowing electric cyan (#06B6D4) futuristic tech visor, sleek cyan-and-white varsity cyber hoodie with circuit patterns, dark tactical joggers, glowing cyan sneakers, confidently wielding twin glowing cyan plasma laser blasters with muzzle energy sparks. Standing on a sleek glowing hexagonal cyan holographic pedestal, centered full body, clean dark navy studio gradient background (#071120) with subtle cyan rim lighting, crisp stylized 3D PBR game art, NO text, no UI.
```

### 7.2 COE Fighter — Heavy Breaker (*Thu'um*)
```text
Stylized 3D mobile game character design render (3:4 portrait, Brawl Stars / Overwatch chibi-hero proportions). Full-body heroic Filipino college student character representing COE (College of Engineering): sturdy athletic build, orange-lensed brass engineering goggles pushed up on forehead, fiery orange (#F97316) and gunmetal-grey industrial armored varsity jacket with gear shoulder pads, heavy work boots, wielding a chunky glowing orange Plasma Gear Rocket Launcher over one shoulder with glowing molten gear core. Standing on a glowing hexagonal orange holographic pedestal, centered full body, clean dark navy studio gradient background (#071120) with warm orange rim lighting, crisp stylized 3D PBR game art, NO text, no UI.
```

### 7.3 CSM Fighter — Quantum Controller (*Ad Infinitum*)
```text
Stylized 3D mobile game character design render (3:4 portrait, Brawl Stars / Overwatch chibi-hero proportions). Full-body heroic Filipino college student character representing CSM (College of Science and Mathematics): smart confident look, sleek emerald-tinted lab glasses, crisp white short lab coat worn stylishly over an emerald green (#10B981) tactical vest, glowing green crystal vial pack on back, holding a futuristic emerald Quantum Lab Cannon with a swirling glowing green orb inside its chamber. Standing on a glowing hexagonal emerald holographic pedestal, centered full body, clean dark navy studio gradient background (#071120) with emerald rim lighting, crisp stylized 3D PBR game art, NO text, no UI.
```

### 7.4 CEBA Fighter — Market Raider (*Sindaw*)
```text
Stylized 3D mobile game character design render (3:4 portrait, Brawl Stars / Overwatch chibi-hero proportions). Full-body heroic Filipino college student character representing CEBA (College of Economics, Business, and Accountancy): sharp charismatic style, sleek gold-rimmed shades, stylish dark-navy and sovereign gold (#EAB308) cropped blazer-hoodie with glowing golden flame lapel pin, slick gold-accented sneakers, wielding a sleek triple-barrel Golden Spread-Shot Carbine emitting warm golden sparks. Standing on a glowing hexagonal gold holographic pedestal, centered full body, clean dark navy studio gradient background (#071120) with golden rim lighting, crisp stylized 3D PBR game art, NO text, no UI.
```

### 7.5 CED Fighter — Beacon Marksman (*Sidlak*)
```text
Stylized 3D mobile game character design render (3:4 portrait, Brawl Stars / Overwatch chibi-hero proportions). Full-body heroic Filipino college student character representing CED (College of Education): bright inspiring expression, glowing sky-blue tactical headband, royal blue (#3B82F6) and white scholar-hero jacket with a short fluttering golden-trimmed half-cape and a floating mini holo-book at the belt, aiming a sleek long-barrel royal blue Sidlak Light Rifle with a radiant sun-prism scope. Standing on a glowing hexagonal blue holographic pedestal, centered full body, clean dark navy studio gradient background (#071120) with bright blue rim lighting, crisp stylized 3D PBR game art, NO text, no UI.
```

### 7.6 CASS Fighter — Sonic Trickster (*CASSayuran*)
```text
Stylized 3D mobile game character design render (3:4 portrait, Brawl Stars / Overwatch chibi-hero proportions). Full-body heroic Filipino college student character representing CASS (College of Arts and Social Sciences): expressive creative rebel vibe, glowing violet holographic headphones, vibrant purple (#A855F7) and black avant-garde asymmetric jacket with artistic ink-splash accents and a small glowing quill badge, wielding a stylized purple Sonic Ink Amplifier blaster radiating glowing purple soundwave rings. Standing on a glowing hexagonal violet holographic pedestal, centered full body, clean dark navy studio gradient background (#071120) with neon purple rim lighting, crisp stylized 3D PBR game art, NO text, no UI.
```

### 7.7 CHS (Nursing) Fighter — Combat Medic (*The Caduceus*)
```text
Stylized 3D mobile game character design render (3:4 portrait, Brawl Stars / Overwatch chibi-hero proportions). Full-body heroic Filipino college student character representing CHS (College of Health Sciences / Nursing): calm heroic expression, sleek mint-teal (#14B8A6) and crisp white tactical medical-scrubs jacket with a glowing winged caduceus shoulder patch, luminous teal healing canister backpack, wielding a futuristic mint-and-white Bio-Dart Injector Launcher with glowing healing energy coils. Standing on a glowing hexagonal mint-teal holographic pedestal, centered full body, clean dark navy studio gradient background (#071120) with mint-teal rim lighting, crisp stylized 3D PBR game art, NO text, no UI.
```

---

## 8. The 7 College Territories & Silahis Landmark (8 Prompts — 3D Isometric Assets)

Every building uses the exact same **isometric 3D daylight diorama camera angle** so they match when placed together on the campus map!

### 8.1 CCS Territory — *The Motherboard* Cyber Hub
```text
Stylized 3D isometric low-poly mobile game building asset (1:1), bright daylight lighting, isolated on a clean neutral soft-green grass hex pad with white background outside. A futuristic dark-metallic university computer studies hall glowing with electric cyan (#06B6D4) circuit-board lines, holographic server spires, a glowing cyan microchip rooftop beacon, and a translucent shimmering cyan spherical energy territory dome arching over the building. Crisp Brawl Stars / Clash stylized 3D PBR game art, clean readable geometry, NO text, no UI.
```

### 8.2 COE Territory — *Thu'um* Gear Foundry
```text
Stylized 3D isometric low-poly mobile game building asset (1:1), bright daylight lighting, isolated on a clean neutral soft-green grass hex pad with white background outside. A stylized brick-and-steel university engineering hall featuring giant rotating bronze and fiery orange (#F97316) mechanical gears on the roof, glowing orange furnace vents, solar panels, smokestacks, and a translucent shimmering orange spherical energy territory dome arching over the building. Crisp stylized 3D PBR game art, clean readable geometry, NO text, no UI.
```

### 8.3 CSM Territory — *Ad Infinitum* Crystal Observatory
```text
Stylized 3D isometric low-poly mobile game building asset (1:1), bright daylight lighting, isolated on a clean neutral soft-green grass hex pad with white background outside. A sleek white-and-glass university science and mathematics hall crowned with a shimmering emerald green (#10B981) geodesic observatory dome, glowing emerald crystal spires flanking the entrance, and a translucent shimmering emerald spherical energy territory dome arching over the building. Crisp stylized 3D PBR game art, clean readable geometry, NO text, no UI.
```

### 8.4 CEBA Territory — *Sindaw* Commerce Tower
```text
Stylized 3D isometric low-poly mobile game building asset (1:1), bright daylight lighting, isolated on a clean neutral soft-green grass hex pad with white background outside. A sleek modern multi-tiered university business and accountancy tower with warm cream sandstone walls, reflective sovereign gold (#EAB308) glass panels, a stylized golden flame sculpture on the roof, and a translucent shimmering gold spherical energy territory dome arching over the building. Crisp stylized 3D PBR game art, clean readable geometry, NO text, no UI.
```

### 8.5 CED Territory — *Sidlak* Academic Hall
```text
Stylized 3D isometric low-poly mobile game building asset (1:1), bright daylight lighting, isolated on a clean neutral soft-green grass hex pad with white background outside. A grand classical university education hall with crisp white columns, wide stone entrance steps, a vibrant royal blue (#3B82F6) pitched roof topped with a glowing sky-blue sun-and-book monument, and a translucent shimmering royal blue spherical energy territory dome arching over the building. Crisp stylized 3D PBR game art, clean readable geometry, NO text, no UI.
```

### 8.6 CASS Territory — *CASSayuran* Grand Amphitheater
```text
Stylized 3D isometric low-poly mobile game building asset (1:1), bright daylight lighting, isolated on a clean neutral soft-green grass hex pad with white background outside. A stylized open-air university arts and social sciences semicircular stone amphitheater with vibrant purple (#A855F7) awnings, a glowing holographic purple center stage screen, classical arches, and a translucent shimmering violet spherical energy territory dome arching over the building. Crisp stylized 3D PBR game art, clean readable geometry, NO text, no UI.
```

### 8.7 CHS Territory — *The Caduceus* Medical Citadel
```text
Stylized 3D isometric low-poly mobile game building asset (1:1), bright daylight lighting, isolated on a clean neutral soft-green grass hex pad with white background outside. A bright clean modern university nursing and health sciences hall with crisp white walls, mint-teal (#14B8A6) glass accents, a prominent glowing mint-teal medical cross and winged caduceus rooftop emblem, and a translucent shimmering mint-teal spherical energy territory dome arching over the building. Crisp stylized 3D PBR game art, clean readable geometry, NO text, no UI.
```

### 8.8 Central Landmark — *Silahis* Broadcast Tower & Plaza
```text
Stylized 3D isometric low-poly mobile game centerpiece landmark (1:1), bright daylight lighting, isolated on a clean circular beige sandstone plaza with white background outside. A tall gleaming golden metallic lattice broadcast antenna tower crowned with white satellite dishes, a radiant sunlit golden glowing beacon tip sending out subtle golden signal rings, and a bold golden-and-cream wraparound signboard reading "SILAHIS" near the middle of the tower. Crisp Brawl Stars stylized 3D PBR game art, clean geometry, no HUD.
```

---

## 9. Environment Props, Collectibles & VFX Kit (3 Prompts)

### 9.1 Campus Environment Props Sheet (3D Low-Poly Kit)
```text
Stylized 3D isometric low-poly game environment props asset sheet arranged neatly on a clean solid white background, bright cheerful daylight lighting, matching Brawl Stars / Clash stylized 3D art style. Includes: 3 stylized green campus trees (round low-poly foliage), manicured rectangular garden hedges with tiny pink/yellow flowers, a wooden-and-iron campus park bench, a classic campus lamp post, a low-poly stone water fountain, a sandstone plaza tile swatch, and a mini college newspaper kiosk stand. Clean separated items, consistent lighting, NO text.
```

### 9.2 In-Game Collectibles & Pickups Sheet
```text
Stylized 3D mobile game collectibles and power-up items sheet arranged neatly on a clean solid dark-navy #071120 background, glowing vibrant game art style. Includes: (1) a radiant Golden Scoop energy orb with swirling star sparkles, (2) a glowing flying front-page newspaper stack with golden ribbon, (3) a glowing green medical HP heal pickup cube, (4) a glowing cyan speed-boost chevron pad, and (5) a glowing golden trophy crown for the winning college. Glossy stylized 3D PBR icons, crisp silhouettes, NO text.
```

### 9.3 Combat Projectiles & Special Issue VFX Sheet
```text
Stylized 3D mobile arena shooter VFX sprite & particle reference sheet neatly arranged on a solid pitch-black #000000 background for easy additive blending. Shows 7 distinct vibrant glowing combat effects: (1) twin electric cyan binary laser bolts, (2) fiery orange mechanical gear rocket explosion with sparks, (3) swirling emerald green quantum gravity vortex ring, (4) triple golden energy spread-shot fan, (5) piercing royal blue radiant light beam & flash ring, (6) curved neon purple sonic ink soundwave arcs, and (7) shimmering mint-teal hexagonal bio-shield barrier with cross particles. Clean vibrant game VFX art, NO text.
```

---

## 10. The Whole Campus Map (2 Prompts — 16:9 Master References)

### 10.1 Full 16:9 Isometric 3D Panoramic Campus Map (Clean Beauty Render — No UI)
```text
Stunning stylized 3D isometric panoramic overview of a complete university campus multiplayer battle arena in 16:9 widescreen landscape (NO UI, NO HUD, NO text overlays, NO phone frame). Lush bright sunlit green campus grass grounds crisscrossed by clean beige-sandstone radial walkways and an outer ring road lined with stylized low-poly trees, manicured hedges, park benches, lamp posts, and flower planters. At the exact center stands a circular sandstone plaza with the tall gleaming golden lattice SILAHIS Broadcast Tower glowing at its tip. Surrounding the center in a balanced 7-point ring are all 7 distinct stylized 3D college strongholds, each encased in its own shimmering translucent energy dome: top-left cyan futuristic tech hub (CCS), top-center orange gear foundry (COE), top-right emerald crystal observatory (CSM), right gold modern business tower (CEBA), bottom-right royal blue columned academic hall (CED), bottom-left violet open-air amphitheater (CASS), and left mint-teal medical hall (CHS). Bright sunny daylight shadows, Brawl Stars / Clash stylized 3D game world aesthetic, ultra clean level design.
```

### 10.2 Top-Down 16:9 Tactical Minimap & Level Design Blueprint
```text
Clean top-down 90-degree flat-angled 2.5D tactical game minimap blueprint in 16:9 widescreen landscape for a 7-faction campus arena shooter (no HUD buttons). Shows a symmetrical stylized university campus layout: bright grass grounds, crisp beige circular central plaza with a golden star marker at the exact center (Silahis Tower), 7 clean radial stone lanes plus an outer ring path connecting 7 color-coded circular college territory bases around the perimeter (top-left cyan, top-center orange, top-right emerald, right gold, bottom-right royal blue, bottom-left purple, left mint-teal), with strategic symmetrically placed green hedge walls for combat cover around mid-map. Clean crisp esports game minimap style, high contrast, easy to read as a level-design coordinate map.
```

---

## 11. Suggested Asset Generation Order & Repo Folders

Generate in this order so we can plug assets into your real **Three.js (WebGL2) + Socket.IO** game step-by-step without slowing down for the **Dec 31** deadline:

1. **Batch 1 — Brand & Map First (5 images):** Logo (`5.1`), Splash Key Art (`5.3`), Whole 3D Campus Map (`10.1`), Tactical Minimap (`10.2`), Silahis Tower (`8.8`).
2. **Batch 2 — The 7 College Emblems (7–8 images):** `6.1`–`6.8` *(used directly in Lobby cards, HUD dominance bar, and 3D base flags!)*.
3. **Batch 3 — The 7 Playable Characters (7 images):** `7.1`–`7.7` *(used directly as Lobby hero portraits, HUD avatars, and 3D character references!)*.
4. **Batch 4 — The 7 Territory Buildings & Props (10 images):** `8.1`–`8.7` + `9.1`–`9.3` *(used as 3D building design guides + collectible/VFX textures!)*.

### Target Folders in `PerLanDo/scoop-wars-campus-battle`
```text
assets/
├── brand/        # logo.png, app-icon.png, key-art.png
├── emblems/      # ccs.png, coe.png, csm.png, ceba.png, ced.png, cass.png, chs.png, silahis.png
├── characters/   # ccs-hero.png ... chs-hero.png
├── territories/  # ccs-base.png ... chs-base.png, silahis-tower.png
├── environment/  # props-kit.png, collectibles.png, vfx-sheet.png
└── map/          # campus-map-3d.png, campus-minimap.png
```
