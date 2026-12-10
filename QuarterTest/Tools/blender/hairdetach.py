# 髪を腕から切り離す：
#  1) 髪（頭の髪から髪の色を伝ってつながる頂点）から腕・肩の骨の重みを外し、その分を頭の骨へ
#  2) 髪と、腕で動く頂点（袖）とをつなぐ面を取り除く
#  3) 開いた穴（袖側・髪側）をふさぐ（ふちの頂点を写し、まん中に頂点を足す。色はふちの近くの 1 点の色）
# 使い方: blender -b --factory-startup -P detach.py -- in.glb out.glb [dry]
import bpy, sys, numpy as np, os, json, struct
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import glbio
a = sys.argv[sys.argv.index('--') + 1:]; src, dst = a[0], a[1]; DRY = len(a) > 2 and a[2] == 'dry'
b, j, base = glbio.load(src); p = j['meshes'][0]['primitives'][0]; A = p['attributes']
pos = np.array(glbio.acc(b, j, base, A['POSITION'])[0]); nor = np.array(glbio.acc(b, j, base, A['NORMAL'])[0]); uv = np.array(glbio.acc(b, j, base, A['TEXCOORD_0'])[0])
J = np.array(glbio.acc(b, j, base, A['JOINTS_0'])[0]); W = np.array(glbio.acc(b, j, base, A['WEIGHTS_0'])[0]); idx = np.array(glbio.acc(b, j, base, p['indices'])[0])
names = [j['nodes'][n]['name'] for n in j['skins'][0]['joints']]; NJ = len(names)
ARM = [i for i, n in enumerate(names) if ('Shoulder' in n or 'Arm' in n or 'Hand' in n or n.startswith('Bone_'))]
HEADS = [i for i, n in enumerate(names) if ('Head' in n or 'head' in n or 'Neck' in n)]; HEAD = names.index('mixamorig:Head')
ti = j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']; px = glbio.image(b, j, base, j['textures'][ti]['source'])
col = glbio.sample(px, uv); r, g, bl = col[:, 0], col[:, 1], col[:, 2]
hc = (r > 0.55) & (g / np.maximum(r, 1e-6) > 0.52) & (g / np.maximum(r, 1e-6) < 0.92) & (r - bl > 0.25)
N = len(pos)
key = np.round(pos / 1e-5).astype(np.int64); _, wid = np.unique(key, axis=0, return_inverse=True); wid = wid.ravel(); NW = wid.max() + 1
whc = np.zeros(NW, bool); np.logical_or.at(whc, wid, hc)
tri = idx.ravel().astype(np.int64).reshape(-1, 3); wtri = wid[tri]
e = np.concatenate([wtri[:, [0, 1]], wtri[:, [1, 2]], wtri[:, [2, 0]]]); eh = e[whc[e[:, 0]] & whc[e[:, 1]]]
wy = np.zeros(NW); np.maximum.at(wy, wid, pos[:, 1])
seen = whc & (wy > 1.12)
while True:
    nw = seen.copy(); nw[eh[seen[eh[:, 0]], 1]] = True; nw[eh[seen[eh[:, 1]], 0]] = True
    if nw.sum() == seen.sum(): break
    seen = nw
hair = seen[wid]
# 袖に埋もれた毛先のかけら（髪の色だが、髪の色を伝っては頭の髪につながらない頂点）も髪に入れる。場所は、つながった髪の毛先から 2cm 以内に限る（手・金のボタン・ハートを拾わない）
isl = hc & ~hair & (np.abs(pos[:, 0]) > 0.10) & (np.abs(pos[:, 0]) < 0.30) & (pos[:, 1] > 0.74) & (pos[:, 1] < 0.97)
hp = pos[hair & (pos[:, 1] < 0.97)]; ii = np.where(isl)[0]
near = np.array([((hp - pos[i_]) ** 2).sum(1).min() < 0.02 ** 2 for i_ in ii], bool) if len(ii) else np.zeros(0, bool)
print('DT 0) 頭の髪につながる髪の頂点 %d、袖に埋もれた毛先のかけら %d（候補 %d）' % (hair.sum(), near.sum(), len(ii)))
hair = hair.copy(); hair[ii[near]] = True
hw = np.zeros(NW, bool); np.logical_or.at(hw, wid, hair); hair = hw[wid]
Wf = np.zeros((N, NJ), np.float64)
for k in range(4): np.add.at(Wf, (np.arange(N), J[:, k]), W[:, k])
armw = Wf[:, ARM].sum(1); headw = Wf[:, HEADS].sum(1)
# 1) 重み
HEADY = 0.97   # これより上にあるもの（シュシュ・髪留め・耳・顔）は髪でなくても腕の重みを外す（腕はここまで届かない。素の姿勢の袖の上の端は 0.94m）
up = (~hair) & (pos[:, 1] > HEADY) & (armw > 0); print('DT 1) 髪でない高さ %.2fm より上の頂点で腕の重みが付いていた %d（最大 %.2f）' % (HEADY, up.sum(), armw[up].max() if up.sum() else 0))
tgt = (hair | up) & (armw > 0); Wn = Wf.copy(); Wn[np.ix_(tgt, ARM)] = 0; Wn[tgt, HEAD] += armw[tgt]
print('DT 1) 髪の頂点 %d、うち腕の重みを外した頂点 %d（重み 0.5 より上 %d）' % (hair.sum(), tgt.sum(), (tgt & (armw > 0.5)).sum()))
# 2) 髪と袖をつなぐ面
th = hair[tri]; nh = th.sum(1); mixed = (nh > 0) & (nh < 3)
ta = np.where(~th, armw[tri], 0).max(1)
tors = np.where(~th, 1 - armw[tri] - headw[tri], 0).max(1)
bridge = mixed & (ta > 0.3)
c = pos[tri].mean(1)
# 2') つなぐ面は髪の側に残す：その面が使う袖の頂点を写し、写しには頭の重みを付ける（面は髪と一緒に動き、伸びない）
import mathutils
from mathutils import Vector
newP, newN, newUV, newW, newJown, newT = [], [], [], [], [], []
tri2 = tri.copy(); dup = {}
bt = np.where(bridge)[0]
hw_mean = Wn[np.unique(tri[bt][hair[tri[bt]]])].mean(0)
for t in bt:
    hv = [v for v in tri[t] if hair[v]]; wm = Wn[hv].mean(0)
    for q in range(3):
        v = int(tri[t, q])
        if v not in dup: dup[v] = N + len(newP); newP.append(pos[v].astype(np.float64)); newN.append(nor[v].astype(np.float64)); newUV.append(uv[v]); newW.append(Wn[v] if hair[v] else wm)
        tri2[t, q] = dup[v]
print('DT 2) 髪とほかが混ざる面 %d：袖とつながる面 %d（左 %d・右 %d）を髪の側へ。写した袖の頂点 %d。腕の重み 0.05〜0.3 の頂点とつながる面 %d' % (mixed.sum(), bridge.sum(), (bridge & (c[:, 0] > 0)).sum(), (bridge & (c[:, 0] < 0)).sum(), len(dup), (mixed & ~bridge & (ta > 0.05)).sum()))
# 3) 袖に開いた穴に、袖の丸みに沿った当て布（袖の色・腕の重み）。髪の側の穴にも同じ形の当て布（髪の色・頭の重み・裏向き）
par = {}
for i_, n_ in enumerate(j['nodes']):
    for c_ in n_.get('children', []): par[c_] = i_
def wposn(name):
    i_ = [k for k, n_ in enumerate(j['nodes']) if n_['name'] == name][0]; M = mathutils.Matrix.Identity(4)
    while i_ is not None:
        n_ = j['nodes'][i_]; t_ = n_.get('translation', [0, 0, 0]); r_ = n_.get('rotation', [0, 0, 0, 1]); s_ = n_.get('scale', [1, 1, 1])
        M = mathutils.Matrix.LocRotScale(Vector(t_), mathutils.Quaternion((r_[3], r_[0], r_[1], r_[2])), Vector(s_)) @ M; i_ = par.get(i_)
    return np.array(M.translation)
def pick_uv(vs, want_hair):
    h, w = px.shape[:2]; cs = glbio.sample(px, uv[vs]); med = np.median(cs, 0); best = None
    for v in vs:
        x = int(np.clip((uv[v, 0] % 1) * w, 6, w - 7)); y = int(np.clip((1 - uv[v, 1] % 1) * h, 6, h - 7)); pt = px[y - 6:y + 7, x - 6:x + 7, :3].reshape(-1, 3)
        sc = pt.std(0).sum() * 3 + np.abs(pt.mean(0) - med).sum()
        if best is None or sc < best[0]: best = (sc, v)
    return uv[best[1]].copy(), glbio.sample(px, uv[[best[1]]])[0]
TH, TW = px.shape[:2]; paint = np.zeros((TH, TW), np.uint8); paint_uv = {}
def raster(tris_idx, val, test):
    n_ = 0
    for t_ in tris_idx:
        U = uv[tri[t_]].astype(np.float64); X = U[:, 0] * TW; Y = (1 - U[:, 1]) * TH
        xa, xb = int(np.floor(X.min())) - 1, int(np.ceil(X.max())) + 1; ya, yb = int(np.floor(Y.min())) - 1, int(np.ceil(Y.max())) + 1
        if xb - xa > 400 or yb - ya > 400: continue
        xs, ys = np.meshgrid(np.arange(xa, xb + 1), np.arange(ya, yb + 1)); xs = np.clip(xs, 0, TW - 1); ys = np.clip(ys, 0, TH - 1)
        den = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2])
        if abs(den) < 1e-9: continue
        l0 = ((Y[1] - Y[2]) * (xs + 0.5 - X[2]) + (X[2] - X[1]) * (ys + 0.5 - Y[2])) / den; l1 = ((Y[2] - Y[0]) * (xs + 0.5 - X[2]) + (X[0] - X[2]) * (ys + 0.5 - Y[2])) / den; l2 = 1 - l0 - l1
        e_ = 1.5 / max(np.sqrt(abs(den)), 1e-6); ins = (l0 > -e_) & (l1 > -e_) & (l2 > -e_)
        cc = px[ys, xs, :3]; m_ = ins & test(cc); paint[ys[m_], xs[m_]] = val; n_ += int(m_.sum())
    return n_
hairlike = lambda cc: (cc[..., 1] / np.maximum(cc[..., 0], 1e-6) > 0.15)      # きれいな赤（緑が赤の 0.15 倍より下）でない画素。髪の色・髪と赤の混ざった色。袖口の白い線の近くの面は下で外す
redlike = lambda cc: (cc[..., 1] / np.maximum(cc[..., 0], 1e-6) < 0.50)
bary = np.array([(i_ / 7.0, k_ / 7.0, 1 - i_ / 7.0 - k_ / 7.0) for i_ in range(8) for k_ in range(8 - i_)])
G = 0.005; MARG = 0.025; INSET = 0.0015
alltri_nh = (nh == 0)
for sgn, an, hn in ((1, 'mixamorig:LeftArm', 'mixamorig:LeftHand'), (-1, 'mixamorig:RightArm', 'mixamorig:RightHand')):
    a0, a1 = wposn(an), wposn(hn); u = (a1 - a0) / np.linalg.norm(a1 - a0)
    bs = bt[c[bt, 0] * sgn > 0]
    if not len(bs): continue
    bsv = np.unique(tri[bs][~hair[tri[bs]]]); bhv = np.unique(tri[bs][hair[tri[bs]]])       # つなぐ面の袖の頂点・髪の頂点
    rv0 = pos[bsv] - a0; rv0 = rv0 - np.outer(rv0 @ u, u); f1 = rv0.mean(0); f1 /= np.linalg.norm(f1); f2 = np.cross(u, f1); rm = np.linalg.norm(rv0, axis=1).mean()
    def prm(P):
        d = P - a0; s = d @ u; rv = d - np.outer(s, u); return s, np.arctan2(rv @ f2, rv @ f1) * rm, np.linalg.norm(rv, axis=1)
    sb, tb, rb = prm(pos[bsv].astype(np.float64))
    s0, s1, t0, t1 = sb.min() - MARG, sb.max() + MARG, tb.min() - MARG, tb.max() + MARG
    nx, ny = int(np.ceil((s1 - s0) / G)), int(np.ceil((t1 - t0) / G))
    # 残った袖の面（髪の頂点を持たず、腕で動く面）を細かい点にして、格子のどの升が覆われているか
    st = np.where(alltri_nh & (armw[tri].mean(1) > 0.5) & (c[:, 0] * sgn > 0))[0]
    SP = (pos[tri[st]].astype(np.float64)[:, None, :, :] * bary[None, :, :, None]).sum(2).reshape(-1, 3)
    ss, tt, rr = prm(SP); ok = (ss >= s0) & (ss < s1) & (tt >= t0) & (tt < t1) & (np.abs(tt / rm) < 1.6); ss, tt, rr = ss[ok], tt[ok], rr[ok]
    cov = np.zeros((nx, ny), bool); cov[((ss - s0) / G).astype(int), ((tt - t0) / G).astype(int)] = True
    BP = (pos[tri[bs]].astype(np.float64)[:, None, :, :] * bary[None, :, :, None]).sum(2).reshape(-1, 3)
    s2, t2, r2 = prm(BP); ok2 = (s2 >= s0) & (s2 < s1) & (t2 >= t0) & (t2 < t1); seed = np.zeros((nx, ny), bool); seed[((s2[ok2] - s0) / G).astype(int), ((t2[ok2] - t0) / G).astype(int)] = True
    hole = seed & ~cov
    while True:
        gnew = hole.copy(); gnew[1:] |= hole[:-1]; gnew[:-1] |= hole[1:]; gnew[:, 1:] |= hole[:, :-1]; gnew[:, :-1] |= hole[:, 1:]; gnew &= ~cov
        if gnew.sum() == hole.sum(): break
        hole = gnew
    leak = hole[0].any() or hole[-1].any() or hole[:, 0].any() or hole[:, -1].any()
    def dil(m, k):
        for _ in range(k):
            g2 = m.copy(); g2[1:] |= m[:-1]; g2[:-1] |= m[1:]; g2[:, 1:] |= m[:, :-1]; g2[:, :-1] |= m[:, 1:]; g2[1:, 1:] |= m[:-1, :-1]; g2[:-1, :-1] |= m[1:, 1:]; g2[1:, :-1] |= m[:-1, 1:]; g2[:-1, 1:] |= m[1:, :-1]; m = g2
        return m
    # 髪の側の当て布：つなぐ面（髪の側に残した）が覆っていない升だけ。4 升より小さい飛び地は捨て、まわりへ 1 升広げてつなぐ面の下に差し込む
    hh = hole & ~seed; lab = np.zeros((nx, ny), int); nl = 0
    for ix, iy in zip(*np.where(hh)):
        if lab[ix, iy]: continue
        nl += 1; stack = [(ix, iy)]; lab[ix, iy] = nl
        while stack:
            x_, y_ = stack.pop()
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                xx, yy = x_ + dx, y_ + dy
                if 0 <= xx < nx and 0 <= yy < ny and hh[xx, yy] and not lab[xx, yy]: lab[xx, yy] = nl; stack.append((xx, yy))
    big = [k_ for k_ in range(1, nl + 1) if (lab == k_).sum() >= 4]; hairhole = dil(np.isin(lab, big), 1) & hole
    # 袖の頂点（重みを写す元）
    sv = np.unique(tri[st]); sv_s, sv_t, sv_r = prm(pos[sv].astype(np.float64))
    hair_uv0, _hc = pick_uv(bhv, True)
    for v_ in np.unique(tri[bs]): newUV[dup[int(v_)] - N] = hair_uv0      # つなぐ面は髪の色 1 点（元の絵は髪と袖の境目で赤が混ざる）
    red_uv, red_c = pick_uv(sv[(sv_s >= s0) & (sv_s < s1) & (sv_t >= t0) & (sv_t < t1) & ~hc[sv]], False); hair_uv, hair_c = pick_uv(bhv, True)
    for kind, cells, off, uvc in (('袖', dil(hole, 2), -INSET, red_uv),):
        cells = cells.copy(); cells[0] = cells[-1] = False; cells[:, 0] = cells[:, -1] = False
        node = {}; cnt = 0
        def nid(ix, iy):
            if (ix, iy) in node: return node[(ix, iy)]
            s_, t_ = s0 + ix * G, t0 + iy * G
            d2 = (ss - s_) ** 2 + (tt - t_) ** 2; k_ = np.argpartition(d2, 24)[:24]; w_ = 1 / np.maximum(d2[k_], 1e-10); rho = (w_ * rr[k_]).sum() / w_.sum() + off
            nearm = d2 < (G * 1.5) ** 2
            if nearm.any(): rho = min(rho, rr[nearm].min() - 0.001)      # 袖の面がすぐそばにある所では、その一番低い所より 1mm 下へ（編み目のでこぼこから当て布の角が出ないように）
            th = t_ / rm; rad = f1 * np.cos(th) + f2 * np.sin(th); P_ = a0 + u * s_ + rad * rho
            if kind == '袖':
                d2v = (sv_s - s_) ** 2 + (sv_t - t_) ** 2; kv = np.argpartition(d2v, 8)[:8]; wv = 1 / np.maximum(d2v[kv], 1e-10); Wv = (wv[:, None] * Wn[sv[kv]]).sum(0) / wv.sum(); nrm = rad
            else: Wv = hw_mean; nrm = -rad
            node[(ix, iy)] = N + len(newP); newP.append(P_); newN.append(nrm); newUV.append(uvc); newW.append(Wv); return node[(ix, iy)]
        for ix, iy in zip(*np.where(cells)):
            q00, q10, q11, q01 = nid(ix, iy), nid(ix + 1, iy), nid(ix + 1, iy + 1), nid(ix, iy + 1)
            # s は u の向き、t は f2 の向き。u × f2 = −f1… 向きは下で法線と比べて決める
            fs = [(q00, q10, q11), (q00, q11, q01)]
            Pq = [np.array(newP[q - N]) for q in fs[0]]; fnn = np.cross(Pq[1] - Pq[0], Pq[2] - Pq[0])
            if (fnn * np.array(newN[q00 - N])).sum() < 0: fs = [(f_[0], f_[2], f_[1]) for f_ in fs]
            newT += fs; cnt += 2
        print('DT 3) %s腕 %s の当て布：升 %d（%.1fcm²）・面 %d・穴の升 %d%s・袖の太さ（軸からの平均）%.1fcm・色 %s' % ('左' if sgn > 0 else '右', kind, cells.sum(), cells.sum() * G * G * 1e4, cnt, hole.sum(), '【枠の端まで穴が続いている】' if leak else '', rm * 100, np.round(red_c if kind == '袖' else hair_c, 2)))
    # 絵：袖に残った髪の色の画素を袖の色に、毛先に残った袖の色の画素を髪の色に
    vin = (sv_s >= s0) & (sv_s < s1) & (sv_t >= t0) & (sv_t < t1); vflag = np.zeros(N, bool); vflag[sv[vin]] = True
    k1 = 1 if sgn > 0 else 3; stp = st[vflag[tri[st]].any(1) & (np.abs(pos[tri[st]][:, :, 0]).max(1) < 0.275)]; n1 = raster(stp, k1, hairlike); paint_uv[k1] = red_uv
    hpos = pos[bhv]; hflag = np.zeros(N, bool); hv_all = np.where(hair & (pos[:, 0] * sgn > 0) & (pos[:, 1] < 0.97))[0]
    hflag[hv_all[np.array([((hpos - pos[i_]) ** 2).sum(1).min() < 0.03 ** 2 for i_ in hv_all], bool)]] = True
    ht = np.where((nh == 3) & hflag[tri].any(1))[0]; n2 = raster(ht, k1 + 1, redlike); paint_uv[k1 + 1] = hair_uv0
    print('DT 4) %s腕 絵の塗り直し：袖の面 %d 枚の中の髪の色 %d 画素 → 袖の色、毛先の面 %d 枚の中の袖の色 %d 画素 → 髪の色' % ('左' if sgn > 0 else '右', len(stp), n1, len(ht), n2))
    # 穴の形を文字で
    print('\n'.join('     ' + ''.join('#' if hole[ix, iy] else ('.' if cov[ix, iy] else ('b' if seed[ix, iy] else ' ')) for ix in range(nx)) for iy in range(ny)))
tk = tri2
if DRY: sys.exit()
# 書き出し
NP = np.concatenate([pos, np.array(newP, np.float32).reshape(-1, 3)]).astype(np.float32)
nn = np.array(newN, np.float32).reshape(-1, 3); nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
NNm = np.concatenate([nor, nn]).astype(np.float32); NUV = np.concatenate([uv, np.array(newUV, np.float32).reshape(-1, 2)]).astype(np.float32)
Wall = np.concatenate([Wn, np.array(newW).reshape(-1, NJ)])
ch = np.ones(len(Wall), bool); ch[:N] = tgt
Jo = np.concatenate([J, np.zeros((len(Wall) - N, 4), J.dtype)]); Wo = np.concatenate([W, np.zeros((len(Wall) - N, 4), np.float32)])
t_ = np.where(ch)[0]; order = np.argsort(-Wall[t_], axis=1)[:, :4]; ww = np.take_along_axis(Wall[t_], order, 1); ww /= ww.sum(1, keepdims=True); order[ww == 0] = 0
Jo[t_] = order.astype(J.dtype); Wo[t_] = ww.astype(np.float32)
NT = np.concatenate([tk, np.array(newT, np.int64).reshape(-1, 3)]); NI = NT.ravel().astype(idx.dtype)
assert NT.max() < np.iinfo(idx.dtype).max
print('DT 足した面 %d・足した頂点 %d' % (len(newT), len(NP) - N))
def repaint(pix):
    o_ = pix.copy()
    for k_, uvp in paint_uv.items():
        x_ = int(np.clip((uvp[0] % 1) * TW, 0, TW - 1)); y_ = int(np.clip((1 - uvp[1] % 1) * TH, 0, TH - 1)); o_[paint == k_, :3] = pix[y_, x_, :3]
    return o_
def save_png(pix, path):
    im_ = bpy.data.images.new('rp', TW, TH, alpha=True); im_.pixels = pix.ravel(); im_.filepath_raw = path; im_.file_format = 'PNG'; im_.save(); bpy.data.images.remove(im_)
import tempfile
tmp_png = os.path.join(tempfile.gettempdir(), 'detach_base.png'); save_png(repaint(px), tmp_png)
for pair in a[2:]:
    if '=' not in pair: continue
    pi, po = pair.split('='); bi = bpy.data.images.load(pi); pxx = np.array(bi.pixels[:], np.float32).reshape(TH, TW, 4); save_png(repaint(pxx), po); print('DT 絵', po)
data = {A['POSITION']: NP, A['NORMAL']: NNm, A['TEXCOORD_0']: NUV, A['JOINTS_0']: Jo, A['WEIGHTS_0']: Wo, p['indices']: NI.reshape(-1, 1)}
bvnew = {}
for ak, arr in data.items():
    ac = j['accessors'][ak]; assert ac.get('byteOffset', 0) == 0; bvi = ac['bufferView']
    assert sum(1 for x in j['accessors'] if x.get('bufferView') == bvi) == 1
    bvnew[bvi] = np.ascontiguousarray(arr).tobytes(); ac['count'] = len(arr)
imgbv = j['images'][j['textures'][ti]['source']]['bufferView']; bvnew[imgbv] = open(tmp_png, 'rb').read()
j['accessors'][A['POSITION']]['min'] = NP.min(0).tolist(); j['accessors'][A['POSITION']]['max'] = NP.max(0).tolist()
out = bytearray()
for i, bv in enumerate(j['bufferViews']):
    d_ = bvnew[i] if i in bvnew else bytes(b[base + bv.get('byteOffset', 0): base + bv.get('byteOffset', 0) + bv['byteLength']])
    while len(out) % 4: out.append(0)
    bv['byteOffset'] = len(out); bv['byteLength'] = len(d_); out += d_
while len(out) % 4: out.append(0)
j['buffers'][0]['byteLength'] = len(out)
js = json.dumps(j, ensure_ascii=False, separators=(',', ':')).encode('utf8'); js += b' ' * ((4 - len(js) % 4) % 4)
glb = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(out)) + b'BIN\x00' + bytes(out)
open(dst, 'wb').write(glb); print('DT SAVED', dst, len(glb), '三角形', len(NT), '頂点', len(NP))
