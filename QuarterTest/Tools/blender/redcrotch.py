# -*- coding: utf-8 -*-
"""股下（内もも・ショートパンツの裾の内側・股）に塗られた赤を、まわりの肌・デニムの色で塗り直す。形・骨・動きはそのまま、絵だけ。
   Meshy-7 の幼稚園の元気少女（叫んでる絵 1 枚から T ポーズで作った版、2026年9月29日）で、絵に描かれていなかった股下を
   Meshy が T シャツのしまの赤で埋めていた（「股下が赤いのはアカン！」）。形だけで描くとひもなどは無く、絵の塗りだけの問題。
   1) 箱（股の高さ ZLO〜ZHI・左右 ±XW）の面ごとに、UV の三角形の中の画素のうち赤（色相 0.95〜0.05・鮮やかさ ≥ SMIN・明るさ ≥ 0.45）の割合を数え、
      FR 以上の面を「赤い面」とする
   2) 赤い面ごとに、まわり（辺でつながる面を広げて）の赤くない面が肌かデニムかを多数決で決め、その近く（DN 以内）の同じ種類の面の色の中央値で塗る
      肌：色相 0.0〜0.12・鮮やかさ < 0.45・明るさ > 0.55 ／ デニム：青が赤より 0.08 以上強い
   3) 塗るのは赤い画素だけ（線・陰の画素は残す）。境目のにじみを消すため、赤い面の UV を 2 画素ふくらませて塗る
   --check 絵.png：赤い面を緑（肌で塗る）・青（デニムで塗る）に塗った確認用の絵も書く
   実行: blender -b --factory-startup -P redcrotch.py -- 入力.glb 出力の絵.png [ZLO 0.12] [ZHI 0.32] [XW 0.13] [--check 確認.png]"""
import bpy, sys, colorsys, numpy as np
from collections import deque
a = sys.argv[sys.argv.index("--")+1:]
CHK = None
STAT = '--stat' in a   # 肌・デニム・赤い面の「脚の骨からの距離」と高さを出す（分け方を決めるため）
if STAT: a.remove('--stat')
if '--check' in a: i = a.index('--check'); CHK = a[i+1]; a = a[:i] + a[i+2:]
SRC, OUT = a[0], a[1]
ZLO = float(a[2]) if len(a) > 2 else 0.12
ZHI = float(a[3]) if len(a) > 3 else 0.32
XW = float(a[4]) if len(a) > 4 else 0.13
SMIN, FR, DN = 0.30, 0.15, 0.05   # SMIN 0.40 では裾のふちの小さな赤い点が残った
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC)
for o in bpy.data.objects:
    if o.animation_data: o.animation_data.action = None
    if o.type == 'ARMATURE':
        for pb in o.pose.bones: pb.location = (0,0,0); pb.rotation_quaternion = (1,0,0,0); pb.rotation_euler = (0,0,0); pb.scale = (1,1,1)
bpy.context.view_layer.update()
me = next(o for o in bpy.data.objects if o.type == 'MESH'); m = me.data
img = next(n.image for n in me.active_material.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image)
W, H = img.size; px = np.array(img.pixels[:], np.float32).reshape(H, W, 4)
uvl = m.uv_layers.active.data
rgb = px[..., :3]; mx = rgb.max(2); mn = rgb.min(2); sat = np.where(mx > 1e-6, (mx - mn) / np.maximum(mx, 1e-6), 0)
# 色相が赤か（r が一番強く、g と b の差が小さい）
hue = np.zeros((H, W), np.float32)
for c in range(1):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    d = np.maximum(mx - mn, 1e-6)
    hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6.0
# 明るさ 0.25 未満は赤とみなさない。0.45 にすると裾のふちの濃い赤の点が残った。ひざの線は下で面ごと守る（高さでひざを外すと、内ももの下の赤いすじが残った）
RED = ((hue > 0.95) | (hue < 0.05)) & (sat >= SMIN) & (mx >= 0.25)
def tri_pixels(uvs, grow=0.0):
    # UV の三角形（grow 画素ふくらませる）に入る画素の (行, 列)
    P = np.array([(u * W, v * H) for u, v in uvs]); c = P.mean(0)
    if grow: P = c + (P - c) * (1 + grow / max(np.linalg.norm(P - c, axis=1).max(), 1e-6))
    x0, y0 = np.floor(P.min(0)).astype(int); x1, y1 = np.ceil(P.max(0)).astype(int)
    x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, W - 1), min(y1, H - 1)
    if x1 < x0 or y1 < y0: return np.zeros(0, int), np.zeros(0, int)
    xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
    (ax, ay), (bx, by), (cx, cy) = P
    den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(den) < 1e-9: return np.zeros(0, int), np.zeros(0, int)
    l1 = ((by - cy) * (xs - cx) + (cx - bx) * (ys - cy)) / den; l2 = ((cy - ay) * (xs - cx) + (ax - cx) * (ys - cy)) / den; l3 = 1 - l1 - l2
    ins = (l1 >= -1e-6) & (l2 >= -1e-6) & (l3 >= -1e-6)
    return (ys[ins] - 0.5).astype(int), (xs[ins] - 0.5).astype(int)
cen = np.array([tuple(me.matrix_world @ p.center) for p in m.polygons])
inbox = (np.abs(cen[:, 0]) < XW) & (cen[:, 2] > ZLO) & (cen[:, 2] < ZHI)
fuv = {p.index: [uvl[li].uv[:] for li in p.loop_indices] for p in m.polygons if inbox[p.index]}
# ひざの「- -」の線（明るめの赤茶で描かれている）は触らない。赤とみなされて細く削られ、線の形が「o」に変わった。
# 線はひざの前面、股下の赤は内もも。ひざの高さ（KNEEZ より下）で前を向いた面（法線の前向き成分 > 0.5。Blender は -y が前）の
# 画素（UV を 3 画素ふくらませた範囲）は、どの面を塗る時も赤とみなさない
KNEEZ = 0.17   # ひざの線の面は高さ 0.14〜0.16。0.20 にしたら裾のすぐ下（0.19〜0.20）の太ももの前の赤い点まで守って残った
keep = set(); guard = np.zeros((H, W), bool)
for fi, uvs in list(fuv.items()):
    nrm = me.matrix_world.to_3x3() @ m.polygons[fi].normal
    if cen[fi][2] < KNEEZ and -nrm.y / max(nrm.length, 1e-9) > 0.5:
        keep.add(fi); del fuv[fi]
        r_, c_ = tri_pixels(uvs, grow=3.0); guard[r_, c_] = True
if STAT:
    for fi in keep:
        r_, c_ = tri_pixels([uvl[li].uv[:] for li in m.polygons[fi].loop_indices])
        s_ = RED[r_, c_]
        if s_.sum() >= 5:
            cc = rgb[r_[s_], c_[s_]]; vv = cc.max(1); ss = (cc.max(1) - cc.min(1)) / np.maximum(cc.max(1), 1e-6)
            print("RC ひざの前の面 %d 高さ %.3f 赤い画素 %d 明るさ %.2f〜%.2f 鮮やかさ %.2f〜%.2f" % (fi, cen[fi][2], s_.sum(), vv.min(), vv.max(), ss.min(), ss.max()))
RED = RED & ~guard
print("RC ひざの前の面 %d は触らない" % len(keep))
red = set(); fcol = {}
for fi, uvs in fuv.items():
    r_, c_ = tri_pixels(uvs)
    if len(r_) == 0: continue
    fr = RED[r_, c_].mean(); col = np.median(rgb[r_, c_][~RED[r_, c_]], 0) if (~RED[r_, c_]).any() else None
    if fr >= FR: red.add(fi)
    elif col is not None: fcol[fi] = col
def kind(c):
    h, s, v = colorsys.rgb_to_hsv(*c)
    if (h < 0.12 or h > 0.97) and s < 0.45 and v > 0.55: return 'skin'
    if c[2] - c[0] > 0.08: return 'denim'
    return None
# 辺でつながる面（同じ位置の頂点はつながっているとみなす）
key = {}
for v in m.vertices: key[v.index] = tuple(np.round(np.array(v.co), 5))
vf = {}
for p in m.polygons:
    for v in p.vertices: vf.setdefault(key[v], []).append(p.index)
def nbrs(fi): return {g for v in m.polygons[fi].vertices for g in vf[key[v]] if g != fi}
# 肌か布かは「脚の骨からの距離」で見分ける。はじめは辺でつながる赤くない面の多数決にしたら、裾のすぐ下の太ももの肌まで
# 裾（デニム）の面の票が多く、青で塗る側に分かれた。布（裾・裏地）は肌より脚の骨から外にある。
# 近く（DN 以内）の赤くない面のうち、「脚の骨からの距離の差 × 3 ＋ 3次元の距離」が小さい 8 面で多数決する
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
def bh(n): return np.array(arm.matrix_world @ arm.data.bones[n].head_local)
SEG = [(bh(s + 'UpLeg'), bh(s + 'Leg')) for s in ('Left', 'Right')]
def legd(p):
    best = 9.0
    for h, t in SEG:
        v = t - h; f = np.clip(np.dot(p - h, v) / np.dot(v, v), 0, 1); best = min(best, np.linalg.norm(p - (h + v * f)))
    return best
known = [(g, kind(c), c) for g, c in fcol.items()]
known = [(g, k, c) for g, k, c in known if k]
KG = np.array([g for g, _, _ in known]); KD = np.array([legd(cen[g]) for g in KG]); KC = np.array([cen[g] for g in KG])
if STAT:
    for nm, sel in (('肌', [j for j in range(len(KG)) if known[j][1] == 'skin']), ('デニム', [j for j in range(len(KG)) if known[j][1] == 'denim'])):
        print("RC 脚の骨からの距離 %s：" % nm, np.round(np.percentile(KD[sel], [5, 25, 50, 75, 95]), 3), " 高さ", np.round(np.percentile(KC[sel][:, 2], [5, 50, 95]), 3))
    rd = np.array([legd(cen[f]) for f in red]); rz = np.array([cen[f][2] for f in red])
    print("RC 赤い面の脚の骨からの距離：", np.round(np.percentile(rd, [5, 25, 50, 75, 95]), 3), " 高さ", np.round(np.percentile(rz, [5, 50, 95]), 3))
# 測ると（--stat）、赤い面は脚の骨から 3.1〜5.1cm（太ももの面）、デニムは 4.3〜8.1cm（真ん中 6.1cm）。
# 多数決でも、太ももの肌に沿ったデニムの裏の面の票で青に分かれたので、SKINR より内側の赤い面は肌と決める（ショートパンツの中の太ももも肌）。
# 肌の色は、近く（DN 以内）で高さの差 3cm 以内の肌の面の中央値
SKINR = 0.052
plan = {}
for fi in red:
    d3 = np.linalg.norm(KC - cen[fi], axis=1); near = np.where(d3 < DN)[0]
    if len(near) == 0: continue
    if legd(cen[fi]) < SKINR:
        sk = [j for j in near if known[j][1] == 'skin' and abs(KC[j][2] - cen[fi][2]) < 0.03] or [j for j in near if known[j][1] == 'skin']
        if sk: plan[fi] = ('skin', np.median(np.array([known[j][2] for j in sk]), 0)); continue
    score = np.abs(KD[near] - legd(cen[fi])) * 3 + d3[near]
    top = near[np.argsort(score)[:8]]
    votes = {'skin': [], 'denim': []}
    for j in top: votes[known[j][1]].append(known[j][2])
    k = max(votes, key=lambda x: len(votes[x]))
    plan[fi] = (k, np.median(np.array(votes[k]), 0))
print("RC 箱の中の面 %d・赤い面 %d（肌で塗る %d・デニムで塗る %d・色が決まらない %d）" % (
    inbox.sum(), len(red), sum(1 for k, _ in plan.values() if k == 'skin'), sum(1 for k, _ in plan.values() if k == 'denim'), len(red) - len(plan)))
new = px.copy(); npx = 0
for fi, (k, col) in plan.items():
    r_, c_ = tri_pixels(fuv[fi], grow=2.0)
    sel = RED[r_, c_]
    new[r_[sel], c_[sel], :3] = col; npx += sel.sum()
# 2回目：赤い画素が少しだけ乗った面（赤の割合 FR 未満。裾のふちの点々・内ももの細い縦の線）は、その面の赤くない画素の中央値で赤い画素だけ塗る。
# T シャツのしまを拾わないよう、高さは ZHI2 まで（T シャツの裾は 0.33 より上）
ZHI2 = min(ZHI, 0.30); n2 = 0
for fi, col in fcol.items():
    if fi in plan or cen[fi][2] >= ZHI2: continue
    r_, c_ = tri_pixels(fuv[fi], grow=1.0)
    sel = RED[r_, c_]
    if sel.any(): new[r_[sel], c_[sel], :3] = col; npx += sel.sum(); n2 += 1
print("RC 赤が少しだけ乗った面 %d も塗った" % n2)
print("RC 塗り直した画素 %d" % npx)
img.pixels = new.ravel(); img.filepath_raw = OUT; img.file_format = 'PNG'; img.save()
print("RC 書き出し", OUT)
if CHK:
    chk = new.copy()
    for fi, (k, col) in plan.items():
        r_, c_ = tri_pixels(fuv[fi]); chk[r_, c_, :3] = (0.1, 0.9, 0.1) if k == 'skin' else (0.1, 0.3, 1.0)
    for fi in red - set(plan):
        r_, c_ = tri_pixels(fuv[fi]); chk[r_, c_, :3] = (1.0, 0.0, 1.0)
    img.pixels = chk.ravel(); img.filepath_raw = CHK; img.save()
    print("RC 確認の絵", CHK)
