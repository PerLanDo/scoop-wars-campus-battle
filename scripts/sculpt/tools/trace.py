"""Measures the figure on a design sheet: the outline's x ranges per row in the front, side and back views.
python3 scripts/sculpt/tools/trace.py ced-m --centers 179 671 895 [--half 130] [--step 10]
Each row lists every solid run as start-end. In the front view, runs left and right of the center are the hero's right and left limbs."""
import argparse, sys
from importlib.machinery import SourceFileLoader
import cv2, numpy as np
sys.dont_write_bytecode = True
a = argparse.ArgumentParser(); a.add_argument('name'); a.add_argument('--centers', type=int, nargs=3, required=True, help='front, side, back'); a.add_argument('--half', type=int, default=130); a.add_argument('--step', type=int, default=10); a = a.parse_args()
m = SourceFileLoader('ch', 'scripts/cut-heroes.py').load_module().figure_mask(cv2.imread(f'assets/sheets/{a.name}.jpg'), a.name) > 0
def runs(y, c):
    x0 = max(0, c - a.half); r = np.diff(np.r_[0, m[y, x0:c + a.half].astype(int), 0]); return ' '.join(f'{x0 + s}-{x0 + e - 1}' for s, e in zip(np.nonzero(r == 1)[0], np.nonzero(r == -1)[0]) if e - s > 3)
print('y    front | side | back')
for y in range(130, 712, a.step): print(y, ' | '.join(runs(y, c) for c in a.centers))
