"""Sheet above sculpt in four views, plus the sheet's outline drawn over the sculpt and overlap per body region.
python3 scripts/sculpt/tools/compare.py ccs-m <outdir> --centers 167 440 632 862 [--half 160] [--y0 128] [--flip-side]
Centers are the body's middle x in the front, 3/4, side and back views. Needs the Vite server on port 5199 (see shots.cjs)."""
import argparse, subprocess, sys
from importlib.machinery import SourceFileLoader
import cv2, numpy as np
sys.dont_write_bytecode = True
a = argparse.ArgumentParser(); a.add_argument('name'); a.add_argument('out'); a.add_argument('--centers', type=int, nargs=4, required=True); a.add_argument('--half', type=int, default=160); a.add_argument('--y0', type=int, default=128); a.add_argument('--flip-side', action='store_true', help="the sheet's side view faces left"); a = a.parse_args()
H, hw = 564, a.half; mid = a.y0 + H // 2; q = f'sculpt.html?m={a.name}&h={H * 2}&zoom=2&y={mid}'
subprocess.run(['node', 'scripts/sculpt/tools/shots.cjs', a.out, q + '&yaw=0,3.14159', q + '&yaw=0.6,1.5708'], check=True)
s0, s1 = (cv2.imread(f'{a.out}/shot{i}.png') for i in (0, 1)); bg = s0[2, 2].astype(int)
cell = lambda im, i: im[:, 350 + i * 700 - hw * 2:350 + i * 700 + hw * 2]
views = [('FRONT', cell(s0, 0)), ('3/4', cell(s1, 0)), ('SIDE', cell(s1, 1)), ('BACK', cell(s0, 1))]
sheet = cv2.imread(f'assets/sheets/{a.name}.jpg'); mask = SourceFileLoader('ch', 'scripts/cut-heroes.py').load_module().figure_mask(sheet, a.name)
pad = lambda im, v: cv2.copyMakeBorder(im, 0, 0, hw, hw, cv2.BORDER_CONSTANT, value=v)
sheet, mask, top, low, over = pad(sheet, tuple(int(v) for v in bg)), pad(mask, 0), [], [], []
for (n, r), c in zip(views, a.centers):
    p, m = (cv2.resize(i[a.y0:a.y0 + H, c:c + 2 * hw], None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC) for i in (sheet, mask))
    if n == 'SIDE' and a.flip_side: p, m = p[:, ::-1].copy(), m[:, ::-1].copy()
    m = m > 127; k, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8)); m = lab == 1 + st[1:, 4].argmax() if k > 1 else m  # drop slices of the neighbouring view
    b = np.abs(r.astype(int) - bg).sum(2) > 14; o = r.copy(); cs, _ = cv2.findContours(m.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); cv2.drawContours(o, cs, -1, (40, 40, 230), 2, cv2.LINE_AA)
    if n != '3/4': print(n, ', '.join(f'{t} {100 * (m[u:v] & b[u:v]).sum() / max(1, (m[u:v] | b[u:v]).sum()):.0f}%' for t, u, v in (('upper third', 0, 2 * H // 3), ('middle', 2 * H // 3, 4 * H // 3), ('lower', 4 * H // 3, 2 * H))))
    for im, t in ((p, 'SHEET ' + n), (r := r.copy(), 'SCULPT ' + n)): cv2.putText(im, t, (14, 34), 0, .8, (60, 50, 40), 2, cv2.LINE_AA)
    top.append(p); low.append(r); over.append(o)
cv2.imwrite(f'{a.out}/{a.name}-comparison.png', np.vstack([np.hstack(top), np.hstack(low)])); cv2.imwrite(f'{a.out}/{a.name}-outline.png', np.hstack(over))
