"""Enlarges part of a design sheet with a pixel grid, for reading coordinates.
python3 scripts/sculpt/tools/grid.py coe-m out.png x0 x1 y0 y1 [zoom]"""
import sys, cv2
name, out, x0, x1, y0, y1 = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:7]); k = int(sys.argv[7]) if len(sys.argv) > 7 else 5
c = cv2.resize(cv2.imread(f'assets/sheets/{name}.jpg')[y0:y1, x0:x1], None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
for x in range((x0 + 19) // 20 * 20, x1, 20):
    cv2.line(c, ((x - x0) * k, 0), ((x - x0) * k, c.shape[0]), (0, 0, 200) if x % 100 == 0 else (150, 150, 235), 1); cv2.putText(c, str(x), ((x - x0) * k + 2, 12), 0, .42, (0, 0, 200), 1)
for y in range((y0 + 19) // 20 * 20, y1, 20):
    cv2.line(c, (0, (y - y0) * k), (c.shape[1], (y - y0) * k), (0, 0, 200) if y % 100 == 0 else (150, 150, 235), 1); cv2.putText(c, str(y), (2, (y - y0) * k - 2), 0, .42, (0, 0, 200), 1)
cv2.imwrite(out, c)
