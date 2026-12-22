# Sharper Faces

The sheets are 1344x756, so a face is only about 75 pixels wide and looks soft on the 3D head. The Drive folder `08_Face_Upgrade` holds the Gemini prompt and one reference image per fighter. The user generates sharper versions there as `<id>_face.png`, plus `<id>_clean.png` (no eyewear) for CCS and CSM.

Each reference is a 192x192 square cut from the front view, enlarged 6x. A result covers the same square, so it can stand in for that part of the sheet. Sheet pixels `[x0, y0, x1, y1]`:

| Fighter | Square |
| :--- | :--- |
| `ccs-m` | `[71, 126, 263, 318]` |
| `ccs-f` | `[92, 129, 284, 321]` |
| `coe-m` | `[144, 137, 336, 329]` |
| `coe-f` | `[64, 135, 256, 327]` |
| `csm-m` | `[56, 125, 248, 317]` |
| `csm-f` | `[67, 195, 259, 387]` |
| `ceba-m` | `[66, 130, 258, 322]` |
| `ceba-f` | `[90, 120, 282, 312]` |
| `ced-m` | `[84, 146, 276, 338]` |
| `ced-f` | `[78, 143, 270, 335]` |
| `cass-m` | `[106, 118, 298, 310]` |
| `cass-f` | `[105, 131, 297, 323]` |
| `chs-m` | `[52, 130, 244, 322]` |
| `chs-f` | `[60, 142, 252, 334]` |

**Status:** `ced-m` is done and is the example to copy. The other 13 wait for their images.

**Adding a face:**
1. `python3 scripts/sculpt/tools/face.py <id> <image> check.png` lines the image up with the sheet, writes `assets/faces/<id>.jpg` and reports the shift. Look at `check.png`: the green sheet outline must sit on the eyes, nose, mouth and chin. The tool corrects small shifts, sizes and tilts; reject turned heads and redrawn faces.
2. In `scripts/sculpt/<id>.ts` add `hd: true` to the `front` paint of the face (scale 9) and of the hair (scale 6). `hd` keeps the outline and fade from the sheet and only swaps in the sharper pixels.
3. Rebuild with `npm run sculpt <id>` and compare front and 3/4 views at zoom 3.6. The webp must stay under about 450 KB.

CCS and CSM: the face under the eyewear needs `<id>_clean.png`, and the hair can use `<id>_face.png`. The tool and `hd` handle one image per fighter so far, so extend them when those arrive.
