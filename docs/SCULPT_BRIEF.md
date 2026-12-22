# Brief: rebuild sculpted fighters from their design sheets

Give one agent per college this brief plus its fighter ids, centers (`docs/SCULPTING.md` section 6) and its lines of the fix list in `HANDOFF.md`. Replace `<tmp>` with a scratch folder.

Repo: this one (TypeScript, Three.js). The user asked: "fix the sculpted fighter ... also fix the face, use the images as reference". The fighters must look like their design sheets, above all the FACE. Today all of them share one generic head/body and look wrong.

READ FIRST, in this order: docs/SCULPTING.md section 0 (the method; then 2, 4, 5 for toolkit and checks), scripts/sculpt/ced-m.ts (the approved reference, already rebuilt with this method), scripts/sculpt/sheet.ts, scripts/sculpt/sdf.ts, then your fighters' current files (reuse their weapon and gear code where it is good). That is the quality bar; beat it if you can.

STEPS for each fighter
1. View the sheet assets/sheets/<id>.jpg (front, 3/4, side, back, FACE, WEAPON, DETAIL panels). Enlarge head front+side at 6-7x and body front/side/back at 4x with tools/grid.py, and run tools/trace.py for widths. Read numbers from the grids; never guess.
2. Rewrite scripts/sculpt/<id>.ts (keep the default export's shape) with measured geometry and sheet paint.
3. Update that fighter's entry in SCULPTS in client/src/game/looks.ts (only that entry): center, sole, axis, scale, all joints; hold/gripL so the right hand holds the grip and, for two-handed weapons, the left hand really touches the weapon. scale = 2.85 / (sole - top of head hair, ignoring ponytails/buns).
4. Build, look, fix, repeat: usually 3-6 rounds. Judge like an art director: compare with the sheet side by side, and list differences honestly each round.

CHECKS for each fighter before you finish
- sculpt.html full body at 4 angles, and head close-up (&yaw=0,0.6,1.57,3.14&zoom=3.6&y=<face y>), plus the -far version (&far).
- lab.html?i=<college> (add &f for female): every pose. Hands on weapon, no gear flying off, celebration pose not hiding the face, nothing torn at elbows/knees.
- No streaks of repeated paint, no ink scraps from neighbouring garments, no doubled eyes/emblems, no ragged patches where trims sink into the surface, no floating or missing pieces, no long neck.
- Budget: battle (-far) at most 10,500 triangles, close-up at most 60,000, webp under about 450 KB.
- npx tsc --noEmit -p . has no errors in your files.

RULES
- Edit ONLY: scripts/sculpt/<your ids>.ts and your entries in looks.ts (small exact edits; others edit the same file at the same time, so re-read before editing and never rewrite the whole file). Building also rewrites client/public/assets/sculpt-<your ids>*. Do NOT edit parts.ts, sdf.ts, mesh.ts, sheet.ts, Hero.ts, sculpt.ts, docs or other fighters. If shared code blocks you, work around it in your file and say so in your report.
- No git commands that change anything (no add, commit, stash, checkout, push). The lead commits.
- Four CPU cores are shared by eight agents. Always build with: flock <tmp>/build.lock npm run sculpt <id>   (one id at a time, about 15 s plus waiting). Take screenshots with: flock <tmp>/shot.lock node scripts/sculpt/tools/shots.cjs <your dir> 'sculpt.html?m=<id>&h=700' ... The lead runs `npx vite client --port 5199 --strictPort`; do not start or stop servers.
- Put temporary files only in <tmp>/<your college>/.
- Do not spawn agents. Do not use the network.
- Dark sunglasses are not `glass`: use a plain dark part with rough 0.1. `glass: true` is only for see-through visors and lenses.

At the end write <your dir>/<id>-final.png for each fighter: sheet row (crop of the four views) above the sculpt's four views above the four head close-ups. LOOK at it. Report back in under 150 words per fighter: what matches, what still differs from the sheet (be honest), triangles, any shared-code problem.
