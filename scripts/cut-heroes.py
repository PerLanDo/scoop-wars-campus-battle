"""Turns the character design sheets into animatable 3D parts.

The front and back views of each sheet are cut into head, torso, hips, arms, legs, weapon and
back gear. Every cut-out is inflated into a rounded solid with the front view painted on the front
and the back view on the back, then stored relative to the bone that moves it.
Usage: pip install numpy scipy opencv-python-headless && python3 scripts/cut-heroes.py [ccs coe ...]
Reads assets/sheets/, writes client/public/assets/rig-<college>-<m|f>.{bin,webp}.
All coordinates are pixels of the 1344x756 sheets.
"""
import glob, os, struct, sys
import cv2, numpy as np
from scipy import sparse
from scipy.ndimage import distance_transform_edt, gaussian_filter1d
from scipy.sparse.linalg import spsolve
from scipy.spatial import Delaunay

BONES = ['hips', 'chest', 'head', 'eyes', 'armR', 'foreR', 'armL', 'foreL', 'thighR', 'shinR', 'thighL', 'shinL', 'gunR', 'gunL', 'back']
ATLAS = 512
X2 = 2  # work at twice the sheet resolution

# Body landmarks. Pairs are (distance from the centre line, y): s shoulder seam, a armpit, w jacket hem.
# crotch, knee, sole are heights. arm: shoulder, elbow, fingertips of the arm on the right of the front view.
L = {
 'ccs-m': dict(f=167, b=862, chin=297, s=(56, 318), a=(66, 395), w=(70, 447), crotch=490, knee=553, sole=684, arm=[(238, 335), (258, 400), (268, 492)]),
 'ccs-f': dict(f=188, b=913, chin=303, s=(52, 330), a=(60, 395), w=(66, 442), crotch=480, knee=548, sole=677, arm=[(248, 345), (268, 400), (282, 488)],
    hair=[[(232, 262), (292, 262), (292, 318), (262, 335), (240, 300)]]),
 'coe-m': dict(f=240, b=963, chin=272, s=(74, 306), a=(60, 372), w=(62, 420), crotch=470, knee=545, sole=688, arm=[(312, 320), (332, 385), (322, 490)]),
 'coe-f': dict(f=160, b=839, chin=277, s=(72, 312), a=(50, 372), w=(54, 422), crotch=478, knee=548, sole=692, reach=73, arm=[(222, 325), (244, 385), (256, 488)]),
 'csm-m': dict(f=152, b=905, chin=290, s=(48, 305), a=(50, 380), w=(50, 405), wb=445, crotch=510, knee=550, sole=672, legs='old'),
 'csm-f': dict(f=163, b=890, chin=336, s=(45, 350), a=(45, 415), w=(46, 432), wb=475, crotch=530, knee=570, sole=675, legs='old', bob=0),
 'ceba-m': dict(f=162, b=830, chin=285, s=(60, 300), a=(58, 365), w=(52, 435), crotch=488, knee=552, sole=703, arm=[(228, 310), (248, 380), (258, 495)]),
 'ceba-f': dict(f=186, b=868, chin=272, s=(50, 295), a=(48, 350), w=(50, 402), crotch=462, knee=535, sole=681, arm=[(240, 305), (262, 370), (280, 478)], bob=10),
 'ced-m': dict(f=179, b=895, chin=270, s=(56, 290), a=(54, 370), w=(54, 434), crotch=482, knee=553, sole=703, reach=72, skip=[(234, 380), (330, 380), (330, 470), (290, 470), (250, 461), (234, 461)], back_arm=[(965, 305), (980, 375), (985, 497)]),
 'ced-f': dict(f=174, b=882, chin=272, s=(50, 290), a=(48, 365), w=(52, 427), crotch=475, knee=550, sole=701, reach=68, skip=[(223, 380), (330, 380), (330, 470), (290, 470), (244, 457), (223, 457)], back_arm=[(946, 300), (962, 370), (970, 490)],
    hair=[[(90, 232), (142, 232), (142, 285), (100, 312)]]),
 'cass-m': dict(f=202, b=915, chin=262, s=(62, 300), a=(62, 390), w=(66, 446), crotch=490, knee=555, sole=705, arm=[(275, 305), (298, 385), (300, 495)]),
 'cass-f': dict(f=201, b=874, chin=262, s=(55, 300), a=(60, 385), w=(62, 436), crotch=485, knee=550, sole=701, arms_from='cass-m',
    hair=[[(95, 268), (150, 232), (152, 258), (118, 326), (95, 326)], [(307, 268), (252, 232), (250, 258), (284, 326), (307, 326)]]),
 'chs-m': dict(f=148, b=846, chin=248, s=(50, 285), a=(56, 360), w=(62, 452), crotch=490, knee=553, sole=698, back_arm=[(915, 300), (930, 375), (940, 490)],
    hide=[(60, 312), (110, 325), (150, 330), (190, 350), (290, 440), (300, 475), (180, 458), (120, 425), (60, 405)]),
 'chs-f': dict(f=156, b=859, chin=252, s=(48, 285), a=(50, 360), w=(56, 442), crotch=480, knee=545, sole=690, arms_from='chs-m', legs_from='chs-m',
    hide=[(60, 318), (95, 312), (150, 345), (200, 365), (300, 440), (300, 468), (190, 447), (130, 428), (85, 404), (55, 385)]),
}
# Things worn on the back, cut from the back view: (bone, outline)
GEAR = {
 'coe-m': [('pack', [(918, 292), (1010, 292), (1018, 345), (1010, 397), (916, 397), (912, 345)])],
 'csm-m': [('pack', [(806, 262), (830, 245), (858, 255), (862, 275), (905, 285), (935, 305), (925, 390), (942, 385), (945, 415), (905, 428), (880, 415), (815, 425), (808, 380), (806, 300)]),
           ('skirt', [(848, 395), (958, 395), (998, 520), (985, 558), (905, 542), (889, 490), (868, 538), (812, 532), (835, 470)])],
 'csm-f': [('pack', [(803, 325), (830, 308), (855, 318), (858, 335), (905, 350), (918, 370), (912, 420), (920, 450), (900, 468), (880, 450), (835, 455), (808, 445)]),
           ('skirt', [(835, 440), (945, 440), (974, 545), (962, 562), (890, 554), (869, 515), (850, 550), (801, 545), (820, 500)])],
 'ced-m': [('cape', [(865, 270), (880, 285), (862, 330), (858, 463), (755, 433), (790, 370), (800, 310), (830, 275)])],
 'ced-f': [('cape', [(848, 285), (850, 350), (850, 461), (746, 429), (780, 370), (795, 310), (825, 285)])],
 'chs-m': [('pack', [(815, 262), (830, 235), (862, 228), (892, 240), (893, 290), (885, 300), (888, 350), (895, 375), (885, 408), (855, 412), (845, 400), (818, 390)])],
 'chs-f': [('pack', [(826, 270), (822, 240), (850, 231), (882, 250), (890, 280), (886, 370), (906, 385), (895, 406), (830, 406), (817, 385), (835, 370)])],
}
# Weapons from the sheets' weapon panels: sheet, outline, grip, stock end, muzzle, length in world units
GUN = {
 'ccs': ('ccs-m', [(1046, 376), (1186, 376), (1186, 432), (1096, 436), (1090, 468), (1046, 468)], (1067, 440), (1060, 405), (1180, 402), .66),
 'coe': ('coe-f', [(1003, 418), (1060, 390), (1095, 393), (1108, 375), (1145, 355), (1298, 360), (1298, 450), (1262, 508), (1160, 512), (1150, 472), (1095, 442)], (1238, 475), (1285, 410), (1005, 419), 1.3),
 'csm': ('csm-f', [(1078, 386), (1298, 386), (1298, 512), (1078, 512)], (1092, 440), (1100, 445), (1290, 468), 1.15),
 'ceba': ('ceba-f', [(1044, 392), (1292, 392), (1292, 511), (1200, 511), (1190, 482), (1044, 482)], (1236, 480), (1285, 430), (1050, 425), 1.15),
 'ced': ('ced-f', [(1042, 418), (1299, 418), (1299, 510), (1042, 510)], (1106, 488), (1050, 465), (1295, 460), 1.5),
 'cass': ('cass-m', [(1104, 372), (1290, 372), (1290, 512), (1104, 512)], (1252, 485), (1285, 422), (1110, 432), .98),
 'chs': ('chs-f', [(1024, 382), (1306, 382), (1306, 486), (1024, 486)], (1094, 462), (1030, 425), (1300, 421), 1.3),
}
# CSM's cannon hides arms and thighs on the sheet, so those come from the first painting.
CSM_LIMBS = dict(
    thighR=([(298,655),(360,690),(392,730),(385,800),(290,800),(295,730)], (338,665), (325,790)),
    shinR=([(288,780),(385,780),(380,820),(358,855),(362,880),(368,945),(330,955),(280,972),(220,965),(220,940),(270,890),(278,860),(300,850),(290,820)], (330,785), 970),
    shinL=([(490,780),(570,780),(580,830),(577,865),(600,875),(605,920),(638,960),(636,992),(590,998),(545,980),(522,960),(525,870),(520,850),(490,820)], (530,785), 995),
    arm=([(330,360),(300,380),(245,460),(245,485),(290,498),(325,470),(335,400)], (325,385), (272,480)),
    fore=([(248,470),(320,480),(340,560),(310,590),(275,570),(250,520)], (278,472), (312,565)),
)

def poly_mask(shape, poly):
    m = np.zeros(shape[:2], np.uint8)
    cv2.fillPoly(m, [np.array(poly, np.float32).round().astype(np.int32)], 255)
    return m

def biggest(m):
    n, lab, st, _ = cv2.connectedComponentsWithStats((m > 127).astype(np.uint8), connectivity=4)
    return np.zeros_like(m) if n < 2 else ((lab == 1 + np.argmax(st[1:, 4])) * 255).astype(np.uint8)

def bleed(rgb, mask):
    """Extends colors past the outline so texture filtering never picks up background."""
    i = distance_transform_edt(mask < 128, return_distances=False, return_indices=True)
    return rgb[i[0], i[1]]

def inflate(mask, zmax, ends=(0, 0)):
    """Height of a membrane held at the outline and pushed up from below."""
    top, bot = ends; H = mask.shape[0]
    if top or bot:  # carry the outline past the cut so the solid does not pinch shut there
        rows = np.nonzero(mask.max(1))[0]; a, b = rows[0] + 6, rows[-1] - 6; e = 60
        body = mask[(a if top else 0):(b if bot else H)]
        big = np.vstack(([np.repeat(mask[a:a + 1], e + a, 0)] if top else []) + [body] + ([np.repeat(mask[b:b + 1], e + H - b, 0)] if bot else []))
        off = e if top else 0; h = inflate(big, zmax)[off:off + H]
        # then round the cut end off into a dome, which keeps a bent joint closed
        y = np.arange(H); d = np.minimum(y - rows[0] if top else 1e9, rows[-1] - y if bot else 1e9); c = min(26, len(rows) * .22)
        return h * np.sqrt(1 - (1 - np.clip(d / c, 0, 1)) ** 2)[:, None]
    k = min(1, 90 / max(mask.shape)); small = cv2.resize(mask, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) > 127
    small = np.pad(small, 1); idx = -np.ones(small.shape, int); ys, xs = np.nonzero(small); n = len(ys); idx[ys, xs] = np.arange(n)
    r, c = [], []
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
        j = idx[ys + dy, xs + dx]; ok = j >= 0; r.append(np.arange(n)[ok]); c.append(j[ok])
    r, c = np.concatenate(r), np.concatenate(c)
    A = sparse.csr_matrix((-np.ones(len(r)), (r, c)), (n, n)) + sparse.eye(n) * 4
    h = np.zeros(small.shape); h[ys, xs] = np.sqrt(np.maximum(spsolve(A.tocsc(), np.ones(n)), 0))
    h = cv2.resize(h[1:-1, 1:-1].astype(np.float32), mask.shape[::-1], interpolation=cv2.INTER_LINEAR)
    return h / h.max() * zmax

class Rig:
    def __init__(s): s.parts = []
    def add(s, bone, rgb, mask, M, zmax, res=0.7, step=15, back=None, zshift=None, plane='xy', ends=(0, 0)):
        """M maps painting pixels to (x, y) in bone space."""
        ys, xs = np.nonzero(mask); x0, y0, x1, y1 = xs.min() - 2, ys.min() - 2, xs.max() + 3, ys.max() + 3
        x0, y0 = max(0, x0), max(0, y0)
        crop, m = bleed(rgb, mask)[y0:y1, x0:x1], mask[y0:y1, x0:x1]
        z = inflate(m, zmax, ends)
        cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); c = max(cs, key=len)
        c = cv2.approxPolyDP(c, 1.3, True)[:, 0].astype(float)
        ring = []
        for a, b in zip(c, np.roll(c, -1, 0)):
            q = max(1, int(np.hypot(*(b - a)) // step)); ring += [a + (b - a) * t / q for t in range(q)]
        ring = np.array(ring); d = cv2.distanceTransform(m, cv2.DIST_L2, 5)
        inner = [(x + (step / 2 if (j % 2) else 0), y) for j, y in enumerate(np.arange(step / 2, m.shape[0], step * .87)) for x in np.arange(step / 2, m.shape[1], step)]
        inner = [p for p in inner if p[0] < m.shape[1] and p[1] < m.shape[0] and d[int(p[1]), int(p[0])] > step * .42]
        # a second ring just inside the outline keeps the rim round
        P = np.vstack([ring, np.array(inner).reshape(-1, 2)]); tri = Delaunay(P).simplices
        g = P[tri].mean(1).astype(int); tri = tri[m[g[:, 1], g[:, 0]] > 127]
        zz = np.concatenate([np.zeros(len(ring)), [z[int(p[1]), int(p[0])] for p in inner]])
        s.parts.append(dict(bone=BONES.index(bone), P=P, tri=tri, z=zz, crop=crop, back=back[y0:y1, x0:x1] if back is not None else None, off=(x0, y0), M=M, res=res, zshift=zshift, plane=plane))
    def write(s, path):
        # shelf-pack every texture into one square atlas
        tiles = []
        for p in s.parts:
            for key in ('crop', 'back'):
                if p[key] is not None:
                    k = p['res'] * (.45 if key == 'back' else 1); t = cv2.resize(p[key], None, fx=k, fy=k, interpolation=cv2.INTER_AREA); tiles.append([p, key, t, None])
        def pack(k):
            x = y = row = 0; out = []
            for t in sorted(tiles, key=lambda t: -t[2].shape[0]):
                h, w = int(np.ceil(t[2].shape[0] * k)) + 2, int(np.ceil(t[2].shape[1] * k)) + 2
                if x + w > ATLAS: x, y, row = 0, y + row, 0
                if y + h > ATLAS or w > ATLAS: return None
                out.append((t, x, y, w - 2, h - 2)); x += w; row = max(row, h)
            return out
        k = 1.6
        while not (lay := pack(k)): k *= .97
        atlas = np.zeros((ATLAS, ATLAS, 3), np.uint8)
        for t, x, y, w, h in lay:
            img = cv2.copyMakeBorder(cv2.resize(t[2], (w, h), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC), 1, 1, 1, 1, cv2.BORDER_REPLICATE)
            atlas[y:y + h + 2, x:x + w + 2] = img; t[0][t[1] + '_at'] = (x + 1, y + 1, w, h)
        V, T, B, I = [], [], [], []
        for p in s.parts:
            H, W = p['crop'].shape[:2]; n = len(p['P'])
            src = np.c_[p['P'] + p['off'], np.ones(n)]; xy = src @ p['M'].T
            for side in (1, -1):
                at = p.get('back_at' if side < 0 and p['back'] is not None else 'crop_at'); base = sum(map(len, V))
                z = p['z'] * side + (p['zshift'](xy) if p['zshift'] else 0)
                # weapons lie in the plane that points forward: painting x runs along +z
                V.append(np.c_[xy, z] if p['plane'] == 'xy' else np.c_[-z + 0, xy[:, 1], xy[:, 0]])
                T.append(np.c_[(at[0] + p['P'][:, 0] / W * at[2]) / ATLAS, (at[1] + p['P'][:, 1] / H * at[3]) / ATLAS]); B.append(np.full(n, p['bone']))
                q = V[-1][p['tri']]; nrm = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]).sum(0); want = nrm[2] * side if p['plane'] == 'xy' else -nrm[0] * side
                I.append((p['tri'] if want > 0 else p['tri'][:, ::-1]) + base)
        V, T, B, I = np.vstack(V), np.vstack(T), np.concatenate(B), np.vstack(I)
        with open(path + '.bin', 'wb') as f:
            f.write(struct.pack('<II', len(V), len(I) * 3)); f.write((V * 8000).round().clip(-32767, 32767).astype('<i2').tobytes())
            f.write((T * 65535).round().clip(0, 65535).astype('<u2').tobytes()); f.write(I.astype('<u2').tobytes()); f.write(B.astype('u1').tobytes())
        cv2.imwrite(path + '.webp', atlas, [cv2.IMWRITE_WEBP_QUALITY, 88])
        return len(V), len(I), round(k, 2)

def place(px, at, sx, sy):
    """Painting point px lands on `at` (bone space); sx < 0 for things seen from behind."""
    return np.array([[sx, 0, at[0] - sx * px[0]], [0, -sy, at[1] + sy * px[1]]])

def along(p0, p1, length, width, flip=1):
    """Rotates a limb so p0 sits on the joint and p1 hangs `length` below it."""
    d = np.subtract(p1, p0).astype(float); n = np.hypot(*d); d /= n; across = np.array([d[1], -d[0]])
    if across[0] < 0: across = -across
    A = np.array([across * width * flip, -d * length / n]); return np.c_[A, -A @ np.array(p0, float)]

def figure_mask(im, name):
    """Everything on the page that is not connected to the light background."""
    f = im.astype(int); mn, mx = f.min(2), f.max(2); yy = np.arange(im.shape[0])[:, None]
    bg = (mn > 178) & (mx - mn < 40) | (yy > 640) & (mn > 120) & (mx - mn < 24)
    if name == 'coe-m': bg |= (yy > 645) & (mn > 75) & (mx - mn < 16)
    if name == 'chs-f': bg |= (yy > 650) & (mn > 95) & (mx > 225)
    if name.startswith('cass'): bg |= (f[:, :, 1] > 225) & (f[:, :, 0] > 175) & (f[:, :, 2] > 160)
    _, lab = cv2.connectedComponents(bg.astype(np.uint8), connectivity=4)
    page = np.bincount(lab[110:700, 20:1040][bg[110:700, 20:1040]]).argmax(); out = lab == page
    if name == 'chs-f':  # the gap between white trousers is closed off by the floor ring
        for x, y in ((160, 600), (853, 600)): out |= lab == np.bincount(lab[y - 8:y + 8, x - 6:x + 6][bg[y - 8:y + 8, x - 6:x + 6]]).argmax()
    return np.where(out, 0, 255).astype(np.uint8)

def panel_mask(im, poly):
    f = im.astype(int); bg = ((f.min(2) > 185) & (f.max(2) - f.min(2) < 32)).astype(np.uint8); area = poly_mask(im.shape, poly); bg[area == 0] = 0
    _, lab, st, _ = cv2.connectedComponentsWithStats(bg, connectivity=4)
    out = np.isin(lab, 1 + np.nonzero(st[1:, 4] > 260)[0]); return np.where(out, 0, area).astype(np.uint8)

_sheets = {}
def sheet(name):
    if name not in _sheets:
        im = cv2.imread(f'assets/sheets/{name}.jpg'); up = lambda i, how: cv2.resize(i, None, fx=X2, fy=X2, interpolation=how)
        m = cv2.GaussianBlur(up(figure_mask(im, name), cv2.INTER_CUBIC), (0, 0), 1.2)
        _sheets[name] = up(im, cv2.INTER_LANCZOS4), cv2.erode(((m > 170) * 255).astype(np.uint8), np.ones((3, 3), np.uint8))
    return _sheets[name]

def cut(mask, poly): return biggest(cv2.bitwise_and(mask, poly_mask(mask.shape, np.array(poly) * X2)))

def wrap(img, bm, fm, mirror=True):
    """Redraws the back view inside the front view's outline, row by row, mirrored to match."""
    def spans(m):
        ys = np.nonzero(m.max(1))[0]; y = np.arange(ys[0], ys[-1] + 1); a = m[y] > 0
        l, r = a.argmax(1).astype(float), (a.shape[1] - 1 - a[:, ::-1].argmax(1)).astype(float); return y, gaussian_filter1d(l, 7), gaussian_filter1d(r, 7)
    fy, fl, fr = spans(fm); by, bl, br = spans(bm); src = bleed(img, bm); H, W = fm.shape
    t = np.clip((np.arange(H) - fy[0]) / (len(fy) - 1), 0, 1); q = t * (len(by) - 1); rows = np.arange(len(by)); i = np.clip(np.arange(H) - fy[0], 0, len(fy) - 1)
    l, r = np.interp(q, rows, bl), np.interp(q, rows, br); u = np.clip((np.arange(W)[None] - fl[i][:, None]) / np.maximum(fr[i] - fl[i], 1)[:, None], .05, .95)
    x = (r[:, None] - u * (r - l)[:, None]) if mirror else (l[:, None] + u * (r - l)[:, None])
    return cv2.remap(src, x.astype(np.float32), np.repeat((q + by[0])[:, None], W, 1).astype(np.float32), cv2.INTER_LINEAR)

def scaled(M): return np.c_[M[:, :2] / X2, M[:, 2]]  # sheet pixels -> working pixels

def build(name):
    cid, female = name[:-2], name[-1] == 'f'; l = L[name]; img, mask = sheet(name); rig = Rig(); F, B, chin = l['f'], l['b'], l['chin']
    (sx, sy), (ax, ay), (wx, wy) = l['s'], l['a'], l['w']; wb = l.get('wb', wy)
    sym = lambda c, pts: [(c + x, y) for x, y in pts] + [(c - x, y) for x, y in pts[::-1]]
    # head
    bob = l.get('bob'); jaw = [(74, 100), (74, chin + bob), (32, chin - 8), (14, chin + 1)] if bob is not None else [(62, 100), (62, chin - 30), (40, chin - 18), (16, chin + 1)]
    area = poly_mask(mask.shape, np.array(sym(F, jaw)) * X2)
    for h in l.get('hair', []): area = cv2.bitwise_or(area, poly_mask(mask.shape, np.array(h) * X2))
    fm = biggest(cv2.erode(cv2.bitwise_and(mask, area), np.ones((9, 9), np.uint8))); nape = chin + (bob if bob is not None else -10)
    bm = cut(mask, sym(B, [(74 if bob is not None else 62, 100), (74 if bob is not None else 62, nape), (0, nape)]))
    if l.get('hair'):  # only the skull is wrapped; loose hair keeps its own painting
        skull = cut(mask, sym(F, jaw)); back = wrap(img, bm, skull); loose = cv2.bitwise_and(fm, 255 - cv2.dilate(skull, np.ones((9, 9), np.uint8))); back[loose > 0] = img[loose > 0]
    else: back = wrap(img, bm, fm)
    rig.add('head', img, fm, scaled(place((F, chin), (0, -.03), .0066, .0066)), .42, res=1, step=17, back=back)
    # torso
    neck = [(12, chin), (38, chin - 14)]
    fm = cut(mask, sym(F, neck + [(sx, sy), (ax, ay), (wx, wy)])); bm = cut(mask, sym(B, [(38, chin - 10), (sx, sy), (ax, ay), (wx, wb)])); front = img.copy()
    if 'hide' in l:  # the rifle covers the scrubs; paint plain cloth and the blue placket behind it
        hm = cv2.bitwise_and(poly_mask(mask.shape, np.array(l['hide']) * X2), poly_mask(mask.shape, np.array(sym(F, [(sx, sy), (ax, ay), (wx, wy)])) * X2)); fm = cv2.bitwise_or(fm, hm)
        xs = np.abs(np.arange(mask.shape[1]) / X2 - F); cloth = np.array([238, 232, 226]) * (1 - .16 * np.clip(xs / 60, 0, 1) ** 2)[:, None]; cloth[xs < 3] = (196, 138, 52)
        front[hm > 0] = np.broadcast_to(cloth[None], front.shape)[hm > 0]; soft = cv2.GaussianBlur(front, (0, 0), 2); edge = cv2.morphologyEx(hm, cv2.MORPH_GRADIENT, np.ones((7, 7), np.uint8)); front[edge > 0] = soft[edge > 0]
    ty = .92 / (wy - chin); rig.add('chest', front, fm, scaled(place((F, wy), (0, -.2), .0058, ty)), .3, res=.8, step=20, back=wrap(img, bm, fm), ends=(0, 1))
    # hips and legs
    if l.get('legs') == 'old':
        src = cv2.imread(glob.glob('assets/characters/6.3_*Controller.png')[0], cv2.IMREAD_UNCHANGED); im, a = src[:, :, :3], ((src[:, :, 3] > 215) * 255).astype(np.uint8)
        piece = lambda p: biggest(cv2.bitwise_and(poly_mask(a.shape, p), a)); c = CSM_LIMBS
        for s, sd in (('R', -1), ('L', 1)):
            p, a0, a1 = c['thighR']; rig.add('thigh' + s, im, piece(p), along(a0, a1, .42, .0036, -sd), .17, res=.55, step=20, ends=(1, 1))
            p, a0, sole = c['shin' + s]; rig.add('shin' + s, im, piece(p), place(a0, (0, .02), .0034, .53 / (sole - a0[1])), .16, res=.65, step=18, zshift=shoe, ends=(1, 0))
            for bone, z in (('arm', .15), ('fore', .14)):
                p, a0, a1 = c[bone]; rig.add(bone + s, im, piece(p), along(a0, a1, .42, .0034, -sd), z, res=.55, step=18, ends=(bone == 'fore', bone == 'arm'))
    else:
        if 'legs_from' in l:
            l = L[l['legs_from']]; img, mask = sheet(L[name]['legs_from']); F, B, (wx, wy) = l['f'], l['b'], l['w']; wb = wy
        if 'skip' in l: mask = cv2.bitwise_and(mask, 255 - poly_mask(mask.shape, np.array(l['skip']) * X2))  # hanging cape
        crotch, knee, sole = l['crotch'], l['knee'], l['sole']
        fm = cut(mask, sym(F, [(60, wy - 4), (60, crotch - 18), (20, crotch + 2)])); bm = cut(mask, sym(B, [(60, wb - 4), (60, crotch - 18), (20, crotch + 2)]))
        rig.add('hips', img, fm, scaled(place((F, wy), (0, .06), .0056, .0047)), .25, res=.6, step=20, back=wrap(img, bm, fm), ends=(1, 1))
        for bone, top, bottom, reach in (('thigh', wy + 8, knee + 15, l.get('reach', 78)), ('shin', knee - 18, sole + 4, 112)):
            box = [(2, top), (reach, top), (reach, bottom), (2, bottom)]
            fm, bm = cut(mask, [(F + x, y) for x, y in box]), cut(mask, [(B - x, y) for x, y in box]); back = wrap(img, bm, fm)
            for s, sd in (('R', -1), ('L', 1)):
                if bone == 'thigh': rig.add('thighL' if sd > 0 else 'thighR', img, fm, scaled(along((F + 35, wy + 30), (F + 42, knee), .42, .0056, sd)), .18, res=.55, step=20, back=back, ends=(1, 1))
                else: rig.add('shin' + s, img, fm, scaled(place((F + 42, knee), (0, .02), .0054, .53 / (sole - knee)) * np.array([[sd], [1]])), .17, res=.65, step=18, back=back, zshift=shoe, ends=(1, 0))
        # arms: one clean arm, seen from both sides when the sheet shows it
        n = L[name].get('arms_from', name); a = L[n]; im, mk = sheet(n); C = a['f'] if 'arm' in a else a['b']; p0, el, tip = a.get('arm') or a['back_arm']; (sx, sy), (ax, ay), _ = a['s'], a['a'], a['w']
        hand = tuple(np.add(tip, np.subtract(el, tip) * .16))
        for bone, poly, q0, q1, z in (
            ('arm', [(ax - 12, el[1] - 20), (sx - 20, sy - 14), (sx + 60, sy - 12), (sx + 80, el[1] + 14), (ax, el[1] + 14)], p0, el, .155),
            ('fore', [(ax, el[1] - 15), (sx + 82, el[1] - 15), (sx + 90, tip[1] + 3), (80, tip[1] + 3), (80, el[1] + 45), (ax + 6, el[1] + 30)], el, hand, .14)):
            fm = cut(mk, [(C + x, y) for x, y in poly]); back = wrap(im, cut(mk, [(a['b'] - x, y) for x, y in poly]), fm) if 'arm' in a else None
            for s, sd in (('R', -1), ('L', 1)): rig.add(bone + s, im, fm, scaled(along(q0, q1, .42, .0056, sd)), z, res=.6, step=17, back=back, ends=(1, bone == 'arm'))
    l = L[name]; img, mask = sheet(name); B, wb = l['b'], l.get('wb', l['w'][1])
    # back gear, seen from behind
    for kind, poly in GEAR.get(name, []):
        m = cut(mask, poly); by = .92 / (wb - chin); base = -.2
        if kind == 'pack': rig.add('chest', img, m, scaled(place((B, wb), (0, base), -.0058, by)), .17, res=.8, step=17, zshift=lambda q: np.full(len(q), -.37))
        if kind == 'cape': rig.add('back', img, m, scaled(place((B, wb), (0, base - .55), -.0062, by * 1.08)), .05, res=.7, step=20, zshift=lambda q: np.full(len(q), -.09))
        if kind == 'skirt': rig.add('hips', img, m, scaled(place((B, wb), (0, base + .2), -.0058, .0052)), .04, res=.7, step=17, zshift=lambda q: -.27 + q[:, 0] ** 2 * .9)
    # weapon, seen from the side
    src, poly, grip, b0, b1, length = GUN[cid]; im = cv2.imread(f'assets/sheets/{src}.jpg'); m = biggest(panel_mask(im, poly))
    im = cv2.resize(im, None, fx=X2, fy=X2, interpolation=cv2.INTER_LANCZOS4); m = ((cv2.GaussianBlur(cv2.resize(m, None, fx=X2, fy=X2, interpolation=cv2.INTER_CUBIC), (0, 0), 1.2) > 150) * 255).astype(np.uint8)
    d = np.subtract(b1, b0).astype(float); n = np.hypot(*d); d /= n; up = np.array([d[1], -d[0]]); up = up if up[1] < 0 else -up
    A = np.array([d, up]) * length / n; M = scaled(np.c_[A, -A @ np.array(grip, float)])
    for b in (['gunR', 'gunL'] if cid == 'ccs' else ['gunR']): rig.add(b, im, biggest(m), M, .11, res=.8, step=17, plane='zy')
    return rig.write(f'client/public/assets/rig-{name}')

def shoe(q): return np.clip((-q[:, 1] - .28) * .6, 0, .12)  # push shoes forward so they read from the side

if __name__ == '__main__':
    os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    for name in L:
        if len(sys.argv) < 2 or name[:-2] in sys.argv[1:]: print(name, *build(name))
