"""Lines a sharper face up with its design sheet: python3 scripts/sculpt/tools/face.py <id> <image> [check.png]

For the face without eyewear use <id>_clean, after <id>: it is lined up with the finished <id>.
Writes assets/faces/<id>.jpg, 1536x1536, covering the 192x192 sheet square in assets/faces/boxes.json.
Prints how far the image had to move and how well the face matches (1 is perfect).
"""
import json, sys
import cv2, numpy as np

id_, src = sys.argv[1:3]
who, clean = id_.split('_')[0], id_.endswith('_clean')
x0, y0, x1, y1 = json.load(open('assets/faces/boxes.json'))[who]
N, ref = 768, cv2.imread(f'assets/faces/{who}.jpg') if clean else cv2.imread(f'assets/sheets/{who}.jpg')[y0:y1, x0:x1]
hi = cv2.imread(src); h, w = hi.shape[:2]
if h != w: sys.exit(f'FAIL: the image is {w}x{h}, it must be square')
a = cv2.resize(ref, (N, N), interpolation=cv2.INTER_AREA if clean else cv2.INTER_CUBIC); b = cv2.resize(hi, (N, N), interpolation=cv2.INTER_AREA)
soft = lambda i: cv2.GaussianBlur(cv2.cvtColor(i, cv2.COLOR_BGR2GRAY), (0, 0), 5).astype(np.float32)
mask = np.zeros((N, N), np.uint8); cv2.ellipse(mask, (N // 2, int(N * .42)), (int(N * .24), int(N * .3)), 0, 0, 360, 255, -1)  # head only
m = np.eye(2, 3, dtype=np.float32)
score, m = cv2.findTransformECC(soft(a), soft(b), m, cv2.MOTION_AFFINE, (3, 200, 1e-6), mask, 5)
size = np.sqrt(abs(np.linalg.det(m[:, :2]))); turn = np.degrees(np.arctan2(m[1, 0], m[0, 0])); c = m @ [N / 2, N * .45, 1] - [N / 2, N * .45]
print(f'{id_}: match {score:.3f}, moved {np.hypot(*c) * 192 / N:.1f} sheet px, resized {100 * (size - 1):+.1f}%, turned {turn:+.1f} deg')
O = 1536; k = np.diag([w / N, w / N, 1]) @ np.vstack([m, [0, 0, 1]]) @ np.diag([N / O, N / O, 1])
out = cv2.warpAffine(hi, k[:2], (O, O), flags=cv2.INTER_AREA | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
cv2.imwrite(f'assets/faces/{id_}.jpg', out, [cv2.IMWRITE_JPEG_QUALITY, 92])
if len(sys.argv) > 3:
    v = cv2.resize(out, (N, N), interpolation=cv2.INTER_AREA); s = slice(int(N * .08), int(N * .72)), slice(int(N * .18), int(N * .82))
    e = v.copy(); e[cv2.Canny(cv2.cvtColor(a, cv2.COLOR_BGR2GRAY), 60, 140) > 0] = (0, 255, 0)
    cv2.imwrite(sys.argv[3], np.hstack([a[s], v[s], e[s]]))
