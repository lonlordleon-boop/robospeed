# 素の形を水平に輪切りにして、首の軸（首の関節と頭の関節を結ぶ線）から一番内側の面までの距離を方角ごとに出す → 首の幅・厚み
# 使い方: blender -b --factory-startup -P necksec.py -- a.glb b.glb ...
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import glbio
for src in sys.argv[sys.argv.index('--') + 1:]:
    b, j, base = glbio.load(src)
    prims = [p for m in j['meshes'] for p in m['primitives'] if 'JOINTS_0' in p['attributes']]; p = max(prims, key=lambda p: j['accessors'][p['attributes']['POSITION']]['count'])
    P = glbio.acc(b, j, base, p['attributes']['POSITION'])[0].astype(np.float64); I = glbio.acc(b, j, base, p['indices'])[0].ravel().astype(np.int64).reshape(-1, 3)
    sk = j['skins'][0]; ib = glbio.acc(b, j, base, sk['inverseBindMatrices'])[0].reshape(-1, 4, 4); nm = [j['nodes'][n]['name'].split(':')[-1].lower() for n in sk['joints']]
    jp = lambda n: np.linalg.inv(ib[nm.index(n)].T)[:3, 3]; nk, hd = jp('neck'), jp('head')
    print('SEC %s 首の関節 %s 頭の関節 %s' % (os.path.basename(src), np.round(nk, 3), np.round(hd, 3)))
    T = P[I]
    for y in np.arange(nk[1] - 0.008, hd[1] + 0.004, 0.004):
        t = (y - nk[1]) / (hd[1] - nk[1]); ax = nk + (hd - nk) * t
        d = T[:, :, 1] - y; pts = []
        for a, c in ((0, 1), (1, 2), (2, 0)):
            m = (d[:, a] * d[:, c] < 0); f = d[m, a] / (d[m, a] - d[m, c]); pts.append(T[m, a] + (T[m, c] - T[m, a]) * f[:, None])
        q = np.concatenate(pts); dx, dz = q[:, 0] - ax[0], q[:, 2] - ax[2]; r = np.hypot(dx, dz); an = np.arctan2(dx, dz)   # 0 = 前, ±90° = 左右, 180° = 後ろ
        def inner(lo, hi):
            m = (np.degrees(an) >= lo) & (np.degrees(an) < hi) if lo < hi else ((np.degrees(an) >= lo) | (np.degrees(an) < hi)); return r[m].min() * 100 if m.any() else float('nan')
        fr, le, ri, bk = inner(-20, 20), inner(70, 110), inner(-110, -70), inner(160, -160)
        print('SEC   高さ %.3f  幅 %4.1fcm（左 %.1f 右 %.1f）  厚み %4.1fcm（前 %.1f 後ろ %.1f）' % (y, le + ri, le, ri, fr + bk, fr, bk))
