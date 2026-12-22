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

Before using a result, lay it over the reference: eyes, nose, mouth, chin and hair outline must line up. Correct small shifts by scaling and moving it; reject turned heads. Test `ced-m` first.
