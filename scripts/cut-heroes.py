"""Turns the painted characters into animatable 3D parts.

Each painting is cut into head, torso, arms, legs and weapon. Every cut-out is inflated into a
rounded solid that keeps the painted pixels, then stored relative to the bone that moves it.
Usage: pip install numpy scipy opencv-python-headless && python3 scripts/cut-heroes.py
Writes client/public/assets/rig-<college>-<m|f>.{bin,webp}. Coordinates are painting pixels.
"""
import glob, json, os, struct, sys
import cv2, numpy as np
from scipy import sparse
from scipy.ndimage import distance_transform_edt
from scipy.sparse.linalg import spsolve
from scipy.spatial import Delaunay

U = 0.0034  # world units per painting pixel
BONES = ['hips', 'chest', 'head', 'eyes', 'armR', 'foreR', 'armL', 'foreL', 'thighR', 'shinR', 'thighL', 'shinL', 'gunR', 'gunL', 'back']
ATLAS = 512

# head: (male polygon, female polygon). Limbs: (polygon, joint, end). Sole: y of the shoe's underside.
H = {
 'ccs': dict(
  head=[[(270,110),(570,110),(570,345),(520,352),(500,368),(478,385),(455,400),(428,413),(400,408),(372,388),(350,362),(325,362),(270,330)],
        [(280,85),(670,85),(670,255),(600,300),(592,385),(560,385),(530,375),(512,362),(500,368),(478,385),(455,400),(428,413),(400,408),(375,390),(355,395),(345,405),(325,400),(315,360),(280,300)]],
  chin=(425,412), torso=[(345,375),(515,355),(550,400),(553,640),(330,640),(330,430)], hide=[], jacket=(500,580),
  thighR=([(335,640),(430,640),(428,715),(390,760),(385,790),(280,790),(285,740),(290,700),(300,655)],(370,650),(325,785)),
  shinR=([(278,775),(385,775),(388,800),(365,845),(375,870),(372,940),(345,955),(290,970),(225,968),(215,945),(225,915),(280,870),(285,840)],(325,780),965),
  thighL=([(430,640),(535,640),(572,680),(575,780),(490,800),(470,760),(430,715)],(490,650),(528,785)),
  shinL=([(485,775),(578,770),(598,820),(590,860),(612,870),(615,920),(645,960),(645,990),(610,1000),(560,998),(535,965),(528,920),(525,870),(500,850),(490,810)],(530,780),995),
  arm=([(335,440),(345,480),(335,560),(300,585),(240,575),(230,530),(265,480),(320,440)],(345,480),(262,550)), fore=([(208,505),(270,465),(300,510),(300,580),(250,578),(218,540)],(272,560),(222,455)), side=-1,
  gun=([(595,310),(745,250),(790,270),(800,350),(785,405),(700,415),(690,480),(665,508),(605,490),(600,400)],(645,440),(600,345),(800,322)), dual=True),
 'coe': dict(
  head=[[(330,90),(535,90),(535,270),(505,275),(487,290),(465,305),(437,314),(410,305),(390,285),(383,262),(366,250),(345,225)],
        [(340,65),(550,65),(550,205),(522,215),(520,262),(502,262),(490,285),(465,303),(437,309),(410,300),(392,283),(384,300),(372,300),(366,250),(345,225)]],
  chin=(437,312), torso=[(388,285),(512,275),(530,300),(570,375),(566,500),(542,585),(325,580),(322,480),(325,375),(340,320),(388,305)], hide=[], jacket=(480,520),
  thighR=([(325,590),(425,590),(428,670),(410,740),(405,775),(305,775),(300,650)],(370,600),(345,770)),
  shinR=([(305,760),(405,760),(410,810),(395,850),(390,955),(330,965),(265,978),(240,965),(243,930),(290,900),(300,850),(305,800)],(350,770),970),
  thighL=([(425,590),(560,575),(568,720),(555,780),(492,790),(465,740),(428,670)],(500,600),(522,775)),
  shinL=([(485,765),(560,760),(588,800),(590,870),(605,920),(630,950),(630,998),(560,1000),(520,970),(515,930),(512,890),(500,850),(483,820)],(525,770),998),
  arm=([(545,375),(600,345),(660,450),(665,500),(580,500),(550,440)],(575,375),(622,485)), fore=([(575,470),(668,470),(672,560),(660,600),(660,670),(620,680),(565,650),(575,590),(580,560)],(622,480),(615,645)), side=1,
  gun=([(70,115),(160,125),(215,150),(270,160),(330,205),(385,270),(385,300),(330,320),(310,350),(270,350),(265,395),(215,435),(180,415),(180,350),(175,290),(140,300),(140,250),(100,200)],(225,370),(370,300),(75,125))),
 'csm': dict(
  head=[[(300,70),(545,70),(545,270),(530,288),(505,292),(490,312),(465,335),(435,347),(405,338),(378,315),(362,290),(330,285),(300,230)],
        [(275,85),(585,85),(585,262),(565,275),(562,335),(545,345),(515,335),(500,318),(480,325),(460,338),(430,344),(403,335),(385,318),(365,320),(355,345),(325,345),(290,310),(275,250)]],
  chin=(433,346), torso=[(335,335),(395,315),(480,300),(520,315),(545,360),(545,490),(490,515),(460,545),(330,545),(325,460),(330,370)], hide=[], jacket=(548,392),
  thighR=([(298,655),(360,690),(392,730),(385,800),(290,800),(295,730)],(338,665),(325,790)),
  shinR=([(288,780),(385,780),(380,820),(358,855),(362,880),(368,945),(330,955),(280,972),(220,965),(220,940),(270,890),(278,860),(300,850),(290,820)],(330,785),970),
  thighL='mirror',
  shinL=([(490,780),(570,780),(580,830),(577,865),(600,875),(605,920),(638,960),(636,992),(590,998),(545,980),(522,960),(525,870),(520,850),(490,820)],(530,785),995),
  arm=([(330,360),(300,380),(245,460),(245,485),(290,498),(325,470),(335,400)],(325,385),(272,480)), fore=([(248,470),(320,480),(340,560),(310,590),(275,570),(250,520)],(278,472),(312,565)), side=-1,
  gun=([(250,570),(300,600),(320,560),(350,525),(395,550),(440,545),(470,520),(490,520),(490,575),(570,585),(640,600),(690,600),(728,650),(728,740),(680,775),(620,760),(540,720),(430,720),(400,725),(360,700),(320,660),(285,640),(250,620)],(335,560),(290,610),(700,695))),
 'ceba': dict(
  head=[[(325,100),(555,100),(555,290),(520,296),(505,318),(480,345),(448,360),(415,350),(390,320),(370,300),(355,285),(325,240)],
        [(325,110),(600,110),(600,375),(575,372),(568,345),(545,325),(515,325),(500,322),(478,342),(450,352),(420,345),(400,335),(395,350),(380,375),(355,382),(338,370),(325,290)]],
  chin=(446,358), torso=[(378,350),(520,312),(578,350),(560,420),(558,560),(530,575),(530,620),(360,610),(362,550),(352,480),(362,400)], hide=[], jacket=(500,530),
  thighR=([(355,610),(435,615),(435,690),(412,730),(405,790),(322,790),(318,720),(316,690),(322,650),(350,640)],(385,620),(345,780)),
  shinR=([(322,775),(410,770),(412,810),(388,860),(390,900),(396,955),(350,968),(280,985),(238,978),(236,955),(290,920),(310,860),(330,850),(322,800)],(350,775),980),
  thighL=([(435,615),(530,610),(545,660),(570,690),(565,750),(555,795),(505,800),(475,760),(435,690)],(490,620),(530,785)),
  shinL=([(495,775),(565,765),(588,810),(580,870),(600,880),(605,930),(638,980),(636,1008),(580,1015),(545,990),(530,960),(528,890),(525,865),(495,830)],(530,780),1010),
  arm=([(560,385),(600,375),(640,470),(645,505),(575,510),(550,430)],(582,395),(610,500)), fore=([(565,490),(662,490),(658,550),(652,600),(652,680),(610,688),(565,660),(575,600),(590,570),(565,530)],(612,500),(610,650)), side=1,
  gun=([(85,215),(120,195),(145,178),(185,178),(265,265),(330,320),(362,410),(350,470),(318,480),(312,410),(300,440),(300,500),(265,508),(215,495),(215,440),(215,400),(210,380),(125,330),(118,285),(85,250)],(255,450),(265,320),(115,215))),
 'ced': dict(
  head=[[(295,100),(495,100),(495,245),(478,245),(476,270),(465,298),(440,312),(415,325),(385,312),(362,290),(350,285),(325,285),(320,230),(295,200)],
        [(190,85),(505,85),(505,245),(478,245),(476,270),(465,298),(440,308),(415,318),(385,305),(362,285),(350,295),(335,292),(330,312),(275,325),(268,360),(245,385),(190,380)]],
  fill=[(448,244),(500,244),(500,302),(448,302)], chin=(412,322), torso=[(332,285),(500,300),(520,400),(515,600),(328,592),(332,480),(325,400),(325,330)],
  hide=[(300,318),(405,310),(440,290),(540,290),(540,400),(470,410),(440,440),(395,440),(340,425),(300,410)], jacket=(430,560),
  thighR=([(330,595),(420,600),(420,660),(385,720),(372,780),(292,780),(295,700),(292,680),(305,630)],(370,610),(320,775)),
  shinR=([(292,765),(372,765),(375,800),(362,850),(358,900),(356,945),(310,955),(275,965),(235,955),(235,930),(280,890),(288,850),(290,800)],(325,765),962),
  thighL=([(420,600),(515,598),(545,640),(555,700),(550,780),(500,790),(470,740),(420,660)],(480,610),(525,775)),
  shinL=([(497,760),(560,755),(585,810),(585,855),(595,900),(630,950),(630,995),(570,1000),(535,965),(530,900),(520,870),(510,855),(497,800)],(528,765),998),
  arm=([(330,320),(285,335),(225,420),(230,455),(270,465),(330,420),(325,370)],(315,355),(250,440)), fore=([(228,425),(270,380),(350,365),(385,360),(435,375),(430,425),(390,425),(340,415),(275,465),(232,455)],(252,432),(410,395)), side=-1,
  gun=([(312,345),(335,325),(400,330),(440,310),(470,295),(455,282),(455,255),(500,245),(570,245),(570,295),(530,300),(560,308),(700,305),(750,297),(760,325),(795,345),(760,378),(625,380),(590,385),(510,372),(475,390),(440,360),(330,370),(312,370)],(440,380),(320,350),(795,345))),
 'cass': dict(
  head=[[(345,90),(562,90),(562,262),(535,272),(512,268),(500,285),(475,303),(450,312),(425,300),(405,285),(372,285),(366,240),(362,205),(345,200)],
        [(340,85),(590,85),(590,180),(562,190),(562,262),(590,285),(650,310),(690,350),(690,425),(640,425),(628,362),(595,330),(555,290),(530,272),(512,275),(500,290),(478,305),(450,314),(425,300),(408,288),(395,300),(372,300),(366,285),(366,215),(340,180)]],
  chin=(448,311), torso=[(372,300),(510,280),(575,310),(600,440),(605,590),(565,625),(470,610),(355,600),(335,580),(345,500),(372,440)],
  hide=[(330,400),(440,403),(490,365),(530,335),(610,330),(610,480),(540,505),(440,522),(330,490)], jacket=(560,580),
  thighR=([(340,605),(440,620),(445,680),(410,730),(390,790),(288,790),(290,720),(300,670),(320,620)],(375,620),(335,775)),
  shinR=([(288,765),(395,765),(385,800),(365,840),(375,880),(375,935),(330,945),(280,965),(220,960),(218,930),(270,890),(285,840),(300,820),(290,790)],(340,770),962),
  thighL=([(440,620),(560,615),(600,650),(605,720),(612,770),(520,790),(485,740),(445,680)],(510,630),(565,775)),
  shinL=([(508,765),(612,755),(618,780),(608,850),(635,865),(638,910),(658,950),(655,985),(610,993),(570,985),(558,940),(555,870),(560,850),(520,810)],(565,770),990),
  arm=([(530,340),(590,345),(600,430),(540,480),(470,510),(455,480),(500,400)],(560,370),(495,480)), fore=([(495,480),(470,515),(350,480),(345,450),(268,405),(275,395),(325,370),(360,410),(440,408),(500,430)],(485,470),(315,405)), side=1,
  gun=([(118,290),(150,230),(190,203),(230,215),(285,270),(340,290),(362,350),(350,400),(290,410),(290,515),(250,518),(200,480),(195,410),(178,400),(180,375),(150,380),(120,365)],(270,455),(350,370),(170,280))),
 'chs': dict(
  head=[[(330,65),(525,65),(525,230),(500,245),(487,262),(462,282),(430,291),(400,283),(380,262),(372,248),(355,235),(330,170)],
        [(325,75),(555,75),(555,262),(520,262),(503,262),(487,265),(462,278),(428,288),(402,280),(385,265),(375,288),(358,280),(350,220),(325,190)]],
  chin=(428,289), torso=[(355,285),(385,262),(512,255),(540,300),(540,480),(535,640),(318,635),(318,330)],
  hide=[(250,405),(300,400),(385,440),(395,410),(420,410),(480,445),(640,550),(600,690),(440,645),(330,632),(280,560),(320,500)], jacket=(330,440),
  thighR=([(318,630),(425,640),(425,690),(410,750),(405,800),(305,805),(298,720),(305,650)],(370,645),(340,795)),
  shinR=([(305,790),(408,790),(412,830),(395,880),(402,920),(402,975),(340,985),(280,1000),(242,992),(242,965),(300,920),(310,870),(310,830)],(350,795),995),
  thighL=([(425,640),(560,645),(568,720),(560,800),(485,810),(450,740),(425,690)],(495,650),(520,795)),
  shinL=([(478,790),(565,780),(592,850),(590,900),(600,940),(625,985),(622,1025),(560,1030),(525,1000),(515,960),(510,890),(492,870),(485,830)],(525,795),1027),
  arm=([(320,330),(290,345),(245,410),(225,480),(235,510),(285,480),(320,400)],(310,350),(250,488)), fore=([(225,480),(275,455),(290,495),(350,505),(385,545),(345,585),(300,570),(240,520)],(250,485),(345,548)), side=-1,
  gun=([(258,445),(265,415),(300,410),(345,440),(395,450),(400,418),(415,420),(420,450),(480,475),(560,515),(630,550),(635,600),(680,630),(735,695),(690,678),(645,650),(600,640),(595,678),(560,668),(470,610),(450,580),(420,585),(390,610),(360,615),(330,620),(295,595),(300,570),(345,590),(380,555),(345,490),(270,485)],(350,545),(280,440),(735,695))),
}

def poly_mask(shape, poly):
    m = np.zeros(shape[:2], np.uint8)
    cv2.fillPoly(m, [np.array(poly, np.int32)], 255)
    return m

def biggest(m):
    n, lab, st, _ = cv2.connectedComponentsWithStats((m > 127).astype(np.uint8), connectivity=4)
    return np.zeros_like(m) if n < 2 else ((lab == 1 + np.argmax(st[1:, 4])) * 255).astype(np.uint8)

def bleed(rgb, mask):
    """Extends colors past the outline so texture filtering never picks up background."""
    i = distance_transform_edt(mask < 128, return_distances=False, return_indices=True)
    return rgb[i[0], i[1]]

def inflate(mask, zmax):
    """Height of a membrane held at the outline and pushed up from below."""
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
    def add(s, bone, rgb, mask, M, zmax, res=0.7, step=15, back=None, zshift=None, plane='xy'):
        """M maps painting pixels to (x, y) in bone space."""
        ys, xs = np.nonzero(mask); x0, y0, x1, y1 = xs.min() - 2, ys.min() - 2, xs.max() + 3, ys.max() + 3
        x0, y0 = max(0, x0), max(0, y0)
        crop, m = bleed(rgb, mask)[y0:y1, x0:x1], mask[y0:y1, x0:x1]
        z = inflate(m, zmax)
        cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); c = max(cs, key=len)
        c = cv2.approxPolyDP(c, 1.3, True)[:, 0].astype(float)
        ring = []
        for a, b in zip(c, np.roll(c, -1, 0)):
            q = max(1, int(np.hypot(*(b - a)) // step)); ring += [a + (b - a) * t / q for t in range(q)]
        ring = np.array(ring); d = cv2.distanceTransform(m, cv2.DIST_L2, 5)
        inner = [(x + (step / 2 if (j % 2) else 0), y) for j, y in enumerate(np.arange(step / 2, m.shape[0], step * .87)) for x in np.arange(step / 2, m.shape[1], step)]
        inner = [p for p in inner if p[0] < m.shape[1] and d[int(p[1]), int(p[0])] > step * .42]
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

def place(px, at=(0, 0), sx=U, sy=U): return np.array([[sx, 0, at[0] - sx * px[0]], [0, -sy, at[1] + sy * px[1]]])
def along(p0, p1, length, width=U, flip=1):
    """Rotates a limb so p0 sits on the joint and p1 hangs `length` below it."""
    d = np.subtract(p1, p0).astype(float); L = np.hypot(*d); d /= L; n = np.array([-d[1], d[0]]) * -1
    k = length / L
    if n[0] < 0: n = -n
    A = np.array([n * width * flip, -d * k]); return np.c_[A, -A @ np.array(p0, float)]

def build(cid, female, files):
    h = H[cid]; rig = Rig()
    def load(f):
        im = cv2.imread(f, cv2.IMREAD_UNCHANGED); return im[:, :, :3], ((im[:, :, 3] > 215) * 255).astype(np.uint8)
    body, balpha = load(files[0]); own, oalpha = load(files[1] if female else files[0])
    ero = lambda m: cv2.erode(m, np.ones((3, 3), np.uint8))
    cut = lambda poly, a: ero(biggest(cv2.bitwise_and(poly_mask(a.shape, poly), a)))
    # head
    hp = h['head'][female]; img, a = own.copy(), oalpha.copy()
    if 'fill' in h:  # part of the cheek is hidden behind the rifle scope
        f = poly_mask(a.shape, h['fill']); x0 = h['fill'][0][0]
        for y in range(h['fill'][0][1], h['fill'][2][1]): img[y, x0:x0 + 60] = img[y, x0 - 3]
        a = cv2.bitwise_or(a, f)
    m = cut(hp, a); ys, _ = np.nonzero(m); top, chin = ys.min(), h['chin'][1]
    # the back of the head is the painted hair, stretched down over the face
    hair = bleed(img, m); H0, W0 = img.shape[:2]
    yy, xx = np.mgrid[0:H0, 0:W0].astype(np.float32); cut_y = top + (chin - top) * .36
    ymap = np.where(yy < top + 12, yy, top + 12 + (yy - top - 12) * (cut_y - top - 12) / (chin + 20 - top)).astype(np.float32)
    back = cv2.remap(hair, xx, ymap, cv2.INTER_LINEAR)
    lum = back.max(2).astype(np.float32); med = np.median(back[m > 0][lum[m > 0] < 95], axis=0) if (lum[m > 0] < 95).any() else np.array([25, 22, 28])
    keep = (lum < 105)[..., None]; back = np.where(keep, back, med * (.8 + .4 * (lum[..., None] / 255))).astype(np.uint8)
    rig.add('head', img, m, place((h['chin'][0], chin), (0, -.03)), .4, res=1, step=17, back=back)
    # torso
    tm = cv2.bitwise_and(poly_mask(oalpha.shape, h['torso']), oalpha); tm = cv2.bitwise_and(tm, 255 - cv2.erode(poly_mask(oalpha.shape, h['head'][female]), np.ones((9, 9), np.uint8)))
    timg = own.copy()
    if h['hide']:
        hm = poly_mask(oalpha.shape, h['hide']); tm = cv2.bitwise_or(tm, cv2.bitwise_and(hm, poly_mask(oalpha.shape, h['torso'])))
        outside = cv2.bitwise_and(255 - tm, 255); timg = bleed(timg, cv2.bitwise_and(tm, 255 - hm)); timg = cv2.inpaint(timg, hm, 9, cv2.INPAINT_TELEA)
        soft = cv2.GaussianBlur(timg, (0, 0), 7); timg = np.where(hm[..., None] > 0, soft, timg)
    tm = ero(biggest(tm)); ys, xs = np.nonzero(tm); jx, jy = h['jacket']
    col = own[jy - 12:jy + 12, jx - 12:jx + 12].reshape(-1, 3); col = np.median(col, axis=0)
    shade = 1.12 - .35 * (np.arange(H0) - ys.min()).clip(0, 400)[:, None, None] / (ys.max() - ys.min())
    tback = np.broadcast_to((col * shade), own.shape).clip(0, 255).astype(np.uint8)
    cx, sy = (np.percentile(xs, 4) + np.percentile(xs, 96)) / 2, .9 / (ys.max() - chin)
    width = U * min(1.12, .86 / U / (np.percentile(xs, 98) - np.percentile(xs, 2)))
    rig.add('chest', timg, tm, place((cx, ys.max()), (0, -.2), width, sy), .3, res=.8, step=20, back=tback)
    # legs
    for s, x in (('R', -1), ('L', 1)):
        src, flip = h['thigh' + s], 1
        if src == 'mirror': src, flip = h['thighR'], -1
        p, a0, a1 = src; rig.add('thigh' + s, body, cut(p, balpha), along(a0, a1, .42, U * 1.05, flip), .19, res=.55, step=20)
        p, a0, sole = h['shin' + s]
        # shoes are painted turned outward; push them forward so they also read from the side
        rig.add('shin' + s, body, cut(p, balpha), place(a0, (0, .02), U, .53 / (sole - a0[1])), .17, res=.65, step=18, zshift=lambda q: np.clip((-q[:, 1] - .28) * .6, 0, .12))
    # one clean arm serves both sides
    for s, sd in (('R', -1), ('L', 1)):
        f = 1 if h['side'] == sd else -1
        for bone, key, z, w in (('arm', 'arm', .155, 1.0), ('fore', 'fore', .15, .95)):
            p, a0, a1 = h[key]; rig.add(bone + s, body, cut(p, balpha), along(a0, a1, .42, U * w, f), z, res=.55, step=18)
    # weapon, seen from the side in every painting
    p, grip, b0, b1 = h['gun']; d = np.subtract(b1, b0).astype(float); d /= np.hypot(*d); up = np.array([d[1], -d[0]]); up = up if up[1] < 0 else -up
    A = np.array([d * U, up * U]); M = np.c_[A, -A @ np.array(grip, float)]
    for b in (['gunR', 'gunL'] if h.get('dual') else ['gunR']): rig.add(b, body, cut(p, balpha), M, .14, res=.8, step=18, plane='zy')
    return rig.write(f'client/public/assets/rig-{cid}-{"f" if female else "m"}')

if __name__ == '__main__':
    os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    for i, cid in enumerate(H):
        if len(sys.argv) > 1 and cid not in sys.argv[1:]: continue
        files = sorted(glob.glob(f'assets/characters/6.{i + 1}_*.png'), key=lambda f: 'Female' in f)
        for female in (0, 1): print(cid, 'fm'[1 - female], *build(cid, female, files))
