# 腕の付け根より内側（えり元・胸）の頂点から腕の骨の重みを減らし、その分を背骨（高い所は同じ側の肩の骨にもできる）へ移す。
# 腕を下ろす・振るたびに、えり元が腕の付け根を軸に外へ回されて引きのばされるのを止める。
# 形・絵・骨・動きは変えない（JOINTS_0 / WEIGHTS_0 だけその場で書き換える）。
# 使い方: blender -b --factory-startup -P collarweights.py -- in.glb out.glb [x0=0.04 x1=0.09 ylo=9 yhi=10 hair=1 hairy=0.90 sx0=0 sx1=0]
#   x0 より内側は腕の重み 0、x1 より外は元のまま（間はなめらかに）。
#   移す先は高さ yhi より上が肩、ylo より下が背骨（ylo=9 なら全部背骨）。
#   sx1 > 0 のとき、肩の骨の重みも同じように減らして背骨へ（sx0 より内側は 0、sx1 より外は元のまま）。待機などで肩の骨が上がるとき、えり元がこぶのように持ち上がるのを止める。
#   hair=1 のとき髪（高さ hairy より上の黒い色の頂点から、黒い色の頂点だけを伝ってつながる所）は変えない。
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import glbio
a = sys.argv[sys.argv.index('--') + 1:]; src, dst = a[0], a[1]
x0, x1, ylo, yhi, usehair, hairy, sx0, sx1 = [float(a[i]) if len(a) > i else d for i, d in ((2, 0.04), (3, 0.09), (4, 9.0), (5, 10.0), (6, 1), (7, 0.90), (8, 0.0), (9, 0.0))]
b, j, base = glbio.load(src)
prims = [p for m in j['meshes'] for p in m['primitives'] if 'JOINTS_0' in p['attributes']]; p = max(prims, key=lambda p: j['accessors'][p['attributes']['POSITION']]['count']); A = p['attributes']
pos, _ = glbio.acc(b, j, base, A['POSITION']); J, joff = glbio.acc(b, j, base, A['JOINTS_0']); W, woff = glbio.acc(b, j, base, A['WEIGHTS_0'])
assert W.dtype == np.float32
names = [j['nodes'][n]['name'].split(':')[-1] for n in j['skins'][0]['joints']]; N = len(pos)
Wf = np.zeros((N, len(names)), np.float64)
for k in range(4): np.add.at(Wf, (np.arange(N), J[:, k]), W[:, k])
Wf /= np.maximum(Wf.sum(1, keepdims=True), 1e-12); Wn = Wf.copy()
ss = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
spine = names.index('Spine'); up = ss((pos[:, 1] - ylo) / (yhi - ylo))      # 1 = 肩へ、0 = 背骨へ
keep = np.zeros(N, bool); darklum = float(a[10]) if len(a) > 10 else 0.45
if usehair:
    uv, _ = glbio.acc(b, j, base, A['TEXCOORD_0']); idx, _ = glbio.acc(b, j, base, p['indices'])
    ti = j['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index']; px = glbio.image(b, j, base, j['textures'][ti]['source'])
    dark = glbio.sample(px, uv).mean(1) < darklum
    key = np.round(pos / 1e-5).astype(np.int64); _, wid = np.unique(key, axis=0, return_inverse=True); wid = wid.ravel(); NW = wid.max() + 1
    wd = np.zeros(NW, bool); np.logical_or.at(wd, wid, dark); wy = np.zeros(NW); np.maximum.at(wy, wid, pos[:, 1])
    tri = wid[idx.ravel().astype(np.int64)].reshape(-1, 3); e = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]); e = e[wd[e[:, 0]] & wd[e[:, 1]]]
    seen = wd & (wy > hairy)
    while True:
        nw = seen.copy(); nw[e[seen[e[:, 0]], 1]] = True; nw[e[seen[e[:, 1]], 0]] = True
        if nw.sum() == seen.sum(): break
        seen = nw
    keep = seen[wid]; print('髪の頂点（変えない）', int(keep.sum()), '黒い色の頂点', int(dark.sum()))
chg = np.zeros(N, bool)
for side, sg in (('Left', 1.0), ('Right', -1.0)):
    arm = [i for i, n in enumerate(names) if n.startswith(side) and ('Arm' in n or 'Hand' in n)]; sh = names.index(side + 'Shoulder')
    f = ss((pos[:, 0] * sg - x0) / (x1 - x0)); aw = Wf[:, arm].sum(1); m = (aw > 1e-6) & (f < 1) & ~keep
    take = aw * (1 - f)
    Wn[np.ix_(m, arm)] = Wf[np.ix_(m, arm)] * f[m, None]; Wn[m, sh] += (take * up)[m]; Wn[m, spine] += (take * (1 - up))[m]; chg |= m
    if sx1 > 0:
        g = ss((pos[:, 0] * sg - sx0) / (sx1 - sx0)); sw = Wn[:, sh].copy(); m2 = (sw > 1e-6) & (g < 1) & ~keep
        Wn[m2, sh] = (sw * g)[m2]; Wn[m2, spine] += (sw * (1 - g))[m2]; chg |= m2
        print(side, '肩の骨の重みも減らす頂点', int(m2.sum()), '移す重みの合計 %.1f' % (sw * (1 - g))[m2].sum())
    print(side, '腕の骨', [names[i] for i in arm], '変える頂点', int(m.sum()), '移す重みの合計 %.1f（最大 %.2f）' % (take[m].sum(), take[m].max()), '高さ %.3f〜%.3f' % (pos[m, 1].min(), pos[m, 1].max()))
t = np.where(chg)[0]; order = np.argsort(-Wn[t], axis=1)[:, :4]; ww = np.take_along_axis(Wn[t], order, 1); lost = 1 - ww.sum(1); ww /= ww.sum(1, keepdims=True)
order[ww == 0] = 0; Jn = np.array(J); Wo = np.array(W); Jn[t] = order.astype(J.dtype); Wo[t] = ww.astype(np.float32)
print('5 本目以降で捨てた重み 最大 %.3f' % lost.max())
b[joff:joff + Jn.nbytes] = Jn.tobytes(); b[woff:woff + Wo.nbytes] = Wo.tobytes()
open(dst, 'wb').write(bytes(b)); print('SAVED', dst, len(b), 'changed verts', len(t), 'of', N)
