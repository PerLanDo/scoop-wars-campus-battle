# Lobby Card Art

The seven college cards in the lobby show illustrated portraits made with Gemini, not pictures of the 3D models. A card without art shows its college crest. The male/female buttons and the battle portrait use a face crop of the same art.

**Status:** all 14 are in (December 22). `card_ccs-f` has a ponytail, while the 3D fighter has short hair.

Name results `card_<id>.png` (`card_ccs-m.png`, `card_ccs-f.png`, ...), put them in one folder, then run `node scripts/cards.mjs <folder>` and build.

Cards are 4:3 or a little narrower. The college name and crest sit on the left, and a name strip covers the bottom fifth.

## Prompt

Use one new Gemini chat per college. Attach that fighter's character sheet, paste the prompt, and fill in the last line from the table.

```text
Use the attached character sheet as the only reference for who this person is. Create a brand-new character portrait for a game's character-select card. Do not copy, crop or trace the sheet, and do not make it look like a 3D game model or a screenshot.

STYLE: premium hero-shooter key art, semi-realistic digital painting with cinematic lighting. Realistic skin, individual hair strands, real fabric, leather and metal. Crisp focus on the eyes. Same painterly finish for every character in this set.

SAME PERSON: keep the face shape, skin tone, hairstyle, hair color, eyewear, outfit, outfit colors and accessories from the sheet. Young adult Filipino college student, about 20 years old.

FRAMING: landscape 4:3 image. Head and shoulders to mid-chest, body turned slightly to the left, eyes looking at the camera. Place the person in the RIGHT 60% of the image, with the face centered about two thirds of the way across. Leave a little space above the hair. Do not crop the head. Face about 45% of the image height. Keep the chin above the bottom quarter of the image, because a name bar covers that part.

LEFT SIDE: keep the left third calm, darker and free of detail, because the game puts a name there.

LIGHTING: soft warm key light from the upper left, strong rim light in the college color along the hair and shoulders, gentle shadow side.

BACKGROUND: blurred, out-of-focus university campus at dusk, tinted with the college color, with a soft glow behind the shoulders. No other people.

DO NOT ADD: text, letters, numbers, logos that are not on the sheet, watermark, border, frame, card design, buttons, weapons, hands near the face, extra people.

OUTPUT: one image, 4:3 landscape, at least 1600 x 1200.

THIS CHARACTER: [paste the line from the table]
```

| File | Line to paste |
| :--- | :--- |
| `card_ccs-m.png` | Male, Computer Studies. College color electric blue #0038FF with cyan glow. Glowing cyan visor and headset, blue tech jacket. Expression: confident, playful grin. |
| `card_ccs-f.png` | Female, Computer Studies. College color electric blue #0038FF with cyan glow. Glowing cyan visor and headset, blue tech jacket. Expression: bright, daring smile. |
| `card_coe-m.png` | Male, Engineering. College color deep red #9B0A1A with ember orange glow. Brass goggles on the forehead, red armored jacket. Expression: bold, fearless grin. |
| `card_coe-f.png` | Female, Engineering. College color deep red #9B0A1A with ember orange glow. Brass goggles on the forehead, hair tied up, red armored jacket. Expression: tough, confident smile. |
| `card_csm-m.png` | Male, Science and Mathematics. College color violet #6B21A8 with purple glow. Purple glasses, white lab coat. Expression: calm, clever half-smile. |
| `card_csm-f.png` | Female, Science and Mathematics. College color violet #6B21A8 with purple glow. Purple glasses, short dark hair with a purple streak, white lab coat. Expression: curious, knowing smile. |
| `card_ceba-m.png` | Male, Business and Accountancy. College color gold #EAB308 with warm golden glow. Gold-rimmed aviator sunglasses, white and gold jacket. Expression: cool, self-assured smirk. |
| `card_ceba-f.png` | Female, Business and Accountancy. College color gold #EAB308 with warm golden glow. Gold-rimmed sunglasses, long wavy dark hair, white and gold jacket. Expression: cool, elegant smirk. |
| `card_ced-m.png` | Male, Education. College color navy #0F3D7A with pale starlight glow. White and navy coat with a glowing star at the chest. Expression: focused, steady, kind. |
| `card_ced-f.png` | Female, Education. College color navy #0F3D7A with pale starlight glow. High ponytail, white and navy coat with a glowing star at the chest. Expression: focused, determined. |
| `card_cass-m.png` | Male, Arts and Social Sciences. College color green #166534 with bright green glow. Green headphones, green and white hooded jacket. Expression: mischievous grin. |
| `card_cass-f.png` | Female, Arts and Social Sciences. College color green #166534 with bright green glow. Green headphones, hair buns with braids, green and white hooded jacket. Expression: big, lively smile. |
| `card_chs-m.png` | Male, Health Sciences. College color sky blue #0284C7 with aqua glow. White and blue medic jacket, stethoscope. Expression: calm, reassuring smile. |
| `card_chs-f.png` | Female, Health Sciences. College color sky blue #0284C7 with aqua glow. Short dark hair, white and blue medic jacket, stethoscope. Expression: calm, caring, alert. |

To keep the set consistent, attach the first result you like to every later request and add: `Match the painting style, lighting and framing of this finished card, but not the person.`

Reject a result if it has text, a cropped head, the face on the left, a covered face, or looks like a 3D render.
