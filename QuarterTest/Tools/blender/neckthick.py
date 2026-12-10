# 首だけを太くする：首の軸（首の関節→頭の関節の線）から水平に外へ S 倍。上下の端（肩との境・あごの下）と、軸から遠い所（えり・髪）はなめらかに 1 倍へ戻す。
# 頂点の位置だけをその場で書き換える（数・並び・重み・絵・骨・動きはそのまま）。髪（暗い色）の頂点は動かさない。
# 使い方: blender -b --factory-startup -P neckthick.py -- in.glb out.glb S [y0=0.730 y1=0.746 y2=0.768 y3=0.782 r0=0.030 r1=0.045]
#   高さ y0〜y1 で効きはじめ、y2〜y3 で消える。軸からの距離 r0 までは全部効き、r1 で 0。
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import glbio
a = sys.argv[sys.argv.index('--') + 1:]; src, dst, S = a[0], a[1], float(a[2])
y0, y1, y2, y3, r0, r1 = [float(a[i]) if len(a) > i else d for i, d in ((3, 0.730), (4, 0.746), (5, 0.768), (6, 0.782), (7, 0.030), (8, 0.045))]
b, j, base = glbio.load(src)
prims = [p for m in j['meshes'] for p in m['primitives'] if 'JOINTS_0' in p['attributes']]; p = max(prims, key=lambda p: j['accessors'][p['attributes']['POSITION']]['count']); A = p['attributes']
P, poff = glbio.acc(b, j, base, A['POSITION']); uv, _ = glbio.acc(b, j, base, A['TEXCOORD_0'])
sk = j['skins'][0]; ib = glbio.acc(b, j, base, sk['inverseBindMatrices'])[0].reshape(-1, 4, 4); nm = [j['nodes'][n]['name'].split(':')[-1].lower() for n in sk['joints']]
jp = lambda n: np.linalg.inv(ib[nm.index(n)].T)[:3, 3]; nk, hd = jp('neck'), jp('head')
ti = j['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index']; px = glbio.image(b, j, base, j['textures'][ti]['source']); lum = glbio.sample(px, uv).mean(1)
key = np.round(P / 1e-5).astype(np.int64); _, wid = np.unique(key, axis=0, return_inverse=True); wid = wid.ravel(); dk = np.ones(wid.max() + 1, bool); np.logical_and.at(dk, wid, lum < 0.45); dark = dk[wid]   # 同じ位置の頂点がみな暗い所だけ髪とみなす（肌と髪の境の頂点は肌と一緒に動かす。片方だけ残すと首にへこみができる）
ss = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
Pn = np.array(P, dtype=np.float64); t = (Pn[:, 1] - nk[1]) / (hd[1] - nk[1]); ax = nk[None, :] + (hd - nk)[None, :] * t[:, None]
dx, dz = Pn[:, 0] - ax[:, 0], Pn[:, 2] - ax[:, 2]; r = np.hypot(dx, dz)
wy = ss((Pn[:, 1] - y0) / (y1 - y0)) * (1 - ss((Pn[:, 1] - y2) / (y3 - y2))); wr = 1 - ss((r - r0) / (r1 - r0)); w = wy * wr * (~dark)
k = 1 + (S - 1) * w; m = w > 1e-4
# 太くした首が、動かさなかった外側の面（r1 より外）を追いこさないよう、動かした後の距離を r1 の少し内側までに抑える
rn = np.minimum(r * k, np.maximum(r, r1 - 0.002)); k = np.where(r > 1e-6, rn / np.maximum(r, 1e-6), 1)
Pn[m, 0] = ax[m, 0] + dx[m] * k[m]; Pn[m, 2] = ax[m, 2] + dz[m] * k[m]
print('動かした頂点', int(m.sum()), '最大の移動 %.1fmm' % (np.abs(Pn - P).max() * 1000), '暗い色で外した頂点', int((wy * wr > 1e-4).sum() - m.sum()))
out = Pn.astype(np.float32); b[poff:poff + out.nbytes] = out.tobytes()
open(dst, 'wb').write(bytes(b)); print('SAVED', dst, len(b))
