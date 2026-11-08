# -*- coding: utf-8 -*-
"""眼鏡の縁の絵を塗る。形・骨・重み・動きはそのまま、絵だけ。
   秀才少女（小学生編）は、眼鏡が顔と 1 つにつながった形で生成され、貼り直しで縁が肌に近いクリーム色になった（三面図は茶色の細い縁）。
   色では肌と分けられないので、形で選ぶ：目の高さの箱の中の明るい面のうち、面の真ん中から頭の真ん中 HC へ光線を飛ばすと、
   すぐ後ろ（NEAR〜FAR）に別の面（顔の肌）がある面＝顔の前に浮いた縁。前髪（暗い面）は入れない。
   塗る色は COL（0〜1 の RGB）。面の中の画素だけ塗る（絵の切れ目のすき間には広げない）。
   --check で、選んだ面を赤にして頭を 4 方向から描く（絵は書かない）。**塗る前に必ず描いて見る**
   --mask で、塗る画素だけ白いマスクの絵を書く
   実行: blender -b --factory-startup -P glassespaint.py -- 入力.glb 出力.png 箱x0,x1,y0,y1,z0,z1 HCx,y,z [--near 0.002] [--far 0.03]
         [--col 0.36,0.22,0.14] [--vmin 0.5] [--check 絵.png] [--mask マスク.png]
   ※ この選び方（今の絵の明るい面＋頭の真ん中への光線）は、秀才少女で瞳まで選び、下側の縁は選べなかった。

   --raw 生成直後.glb（2026年9月28日、秀才少女）：生成直後のモデルは縁が上下とも茶色の形で付いていて、貼り直し（Meshy）は形も UV も
   変えない（面の UV が今のモデルと全部同じなのを確かめてから使う）。そこで、
     1) 生成直後の絵で茶色（赤みの色相 -0.1〜0.12・鮮やかさ 0.3 以上・明るさ 0.7 以下）で、箱（生成直後の座標）の中の面のうち、
        後ろ（頭の中へ +y）へ光線を飛ばすと NEAR〜FAR に別の面がある面（顔の前に浮いた縁）
     2) 左右の輪に円を当てはめ、円の真ん中から RIN 以内（瞳）を外す。光線で取れない下側の内側の縁は、茶色で円から A0〜A1 の面を足す
     3) 選んだ面の画素に、生成直後の絵の同じ画素をそのまま写す（茶色の縁の絵が戻る）
   このとき HC は使わない（- でよい）。--faces 面.json で選んだ面（生成直後の面の番号）を書き出す（map/chars/masks/ に残す）
   --mirror（--mtol 0.0025）：選んだ面を左右の輪の真ん中で鏡に写し、反対側で選び漏れた面を足す（生成直後の絵で片側だけ茶色でない所）。
     足した面は生成直後の縁の色で、今の明るさの差を 6 割残して塗る。--checktex 絵.png で、選んだ面を赤・足した面を緑にした絵（テクスチャ）を書く
   --grow N：選んだ面から PROX（4mm）以内の「細い棒の面」（面の向きの反対へ THIN 以内で裏から抜ける）を N 回足す（右のつる・ちょうつがい）
   --fin：ちょうつがいから下へ垂れたひれ（輪の正面より後ろ・下の角が輪の真ん中より 2cm 以上下）を肌の色 FINCOL で塗る（「眼鏡の横の黒い線」）
   実行: … -- 入力.glb 出力.png 箱 - --raw 生成直後.glb [--rin 0.022] [--a0 0.029] [--a1 0.047] [--mirror] [--faces 面.json] [--check 絵.png] [--checktex 絵.png]"""
import bpy, bmesh, sys, os, math, colorsys, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index("--")+1:]
def opt(name, default):
    global a
    if name in a: i = a.index(name); v = a[i+1]; a = a[:i] + a[i+2:]; return v
    return default
NEAR = float(opt('--near', 0.002)); FAR = float(opt('--far', 0.03)); VMIN = float(opt('--vmin', 0.5))
COL = [float(x) for x in opt('--col', '0.36,0.22,0.14').split(',')]
CHECK = opt('--check', None); MASK = opt('--mask', None); CHECKTEX = opt('--checktex', None)
MIRROR = '--mirror' in a
if MIRROR: a.remove('--mirror')
MTOL = float(opt('--mtol', 0.0025)); GROW = int(opt('--grow', 0)); GVMIN = float(opt('--gvmin', 0.25)); PROX = float(opt('--prox', 0.004)); THIN = float(opt('--thin', 0.012)); GRIN = float(opt('--grin', 0.030)); GBAND = float(opt('--gband', 0.006))
FIN = '--fin' in a
if FIN: a.remove('--fin')
FINY = float(opt('--finy', -0.13)); FINZ = float(opt('--finz', 0.02)); FINCOL = [float(x) for x in opt('--fincol', '0.988,0.898,0.843').split(',')]
RAW = opt('--raw', None); RIN = float(opt('--rin', 0.022)); A0 = float(opt('--a0', 0.029)); A1 = float(opt('--a1', 0.047)); FACES = opt('--faces', None)
SRC, OUT = a[0], a[1]; BOX = [float(x) for x in a[2].split(',')]; HC = None if a[3] == '-' else Vector([float(x) for x in a[3].split(',')])
def loadmesh(f):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f); bpy.context.view_layer.update()
    ar = next((o for o in bpy.data.objects if o.type == 'ARMATURE'), None)
    if ar and ar.animation_data:
        for t in list(ar.animation_data.nla_tracks): t.mute = True
        ar.animation_data.action = None
    if ar:
        for pb in ar.pose.bones: pb.matrix_basis.identity()
    bpy.context.view_layer.update()
    return next(o for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('Icosphere'))
rawuv = None
if RAW:
    rme = loadmesh(RAW); rm = rme.data
    rimg = next(n.image for n in rme.active_material.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image)
    RW, RH = rimg.size; rpx = np.array(rimg.pixels[:], np.float32).reshape(RH, RW, 4); ruvl = rm.uv_layers.active.data
    rbm = bmesh.new(); rbm.from_mesh(rm); rbm.transform(rme.matrix_world); rbm.faces.ensure_lookup_table(); rtree = BVHTree.FromBMesh(rbm)
    rawuv = [np.array([ruvl[li].uv[:] for li in p.loop_indices]) for p in rm.polygons]
    rcen = np.array([tuple(f.calc_center_median()) for f in rbm.faces])
    def brown(p):
        uv = rawuv[p.index].mean(0); r, g, b = rpx[int(np.clip(uv[1], 0, .9999) * RH), int(np.clip(uv[0], 0, .9999) * RW), :3]
        h, s, v = colorsys.rgb_to_hsv(r, g, b); h = h - 1 if h > 0.9 else h
        return -0.1 < h < 0.12 and s > 0.3 and v < 0.7
    inbox = lambda c: BOX[0] <= c[0] <= BOX[1] and BOX[2] <= c[1] <= BOX[3] and BOX[4] <= c[2] <= BOX[5]
    cand = [p.index for p in rm.polygons if inbox(rcen[p.index]) and brown(p)]
    ray = []
    for fi in cand:
        c = rbm.faces[fi].calc_center_median(); d = Vector((0, 1, 0)); h = rtree.ray_cast(c + d * 0.0003, d, FAR)
        if h[0] is not None and (h[0] - c).length >= NEAR: ray.append(fi)
    rings = []
    for side in (-1, 1):
        s = [fi for fi in ray if np.sign(rcen[fi, 0]) == side and 0.02 < abs(rcen[fi, 0]) < 0.10]
        x = rcen[s, 0]; z = rcen[s, 2]
        for it in range(3):
            A = np.c_[2 * x, 2 * z, np.ones_like(x)]; cx, cz, cc = np.linalg.lstsq(A, x * x + z * z, rcond=None)[0]; r = math.sqrt(cc + cx * cx + cz * cz)
            k = np.abs(np.hypot(x - cx, z - cz) - r) < 0.008; x, z = x[k], z[k]
        rings.append((cx, cz, r)); print("GP 輪 %s 真ん中 x %.4f z %.4f 半径 %.4f" % ("右" if side < 0 else "左", cx, cz, r))
    dmin = lambda fi: min(math.hypot(rcen[fi, 0] - cx, rcen[fi, 2] - cz) for cx, cz, r in rings)
    sel = sorted(set(fi for fi in ray if dmin(fi) > RIN) | set(fi for fi in cand if A0 < dmin(fi) < A1))
    print("GP 生成直後で選んだ面", len(sel), "（光線", len(ray), "・茶色", len(cand), "）")
    mir = []
    if MIRROR:
        # 左右そろえ：秀才少女は生成直後の絵で右のつる・ちょうつがいが茶色でなく、右だけ選べずクリーム色のまま残った
        # （「反対側は塗られていることから、左右対称に出来ないか」）。選んだ面の真ん中を左右の輪の真ん中の間で鏡に写し、
        # 近い面（MTOL 以内・3 つまで）のうち、後ろへの光線の決まり（顔の前に浮いている）を満たす面を足す
        from mathutils.kdtree import KDTree
        mx = (rings[0][0] + rings[1][0]) / 2; rkd = KDTree(len(rcen))
        for i, c in enumerate(rcen): rkd.insert(Vector(c), i)
        rkd.balance(); ss = set(sel); add = set()
        for fi in sel:
            p = Vector(rcen[fi]); p.x = 2 * mx - p.x
            for co, j, d in rkd.find_n(p, 3):
                if d > MTOL or j in ss or j in add: continue
                c = rbm.faces[j].calc_center_median(); dd = Vector((0, 1, 0)); h = rtree.ray_cast(c + dd * 0.0003, dd, FAR)
                if h[0] is not None and (h[0] - c).length >= NEAR and dmin(j) > RIN: add.add(j)
        mir = sorted(add); print("GP 鏡に写して足した面", len(mir), "（左右の真ん中 x %.4f）" % mx)
    if GROW:
        # 広げる：鏡だけでは右のつるの側面・ちょうつがいの下が残った（生成の形が左右で少し違い、鏡の位置に面が無い）。
        # 選んだ面から、頂点（同じ位置の頂点はつなぐ）を共有する面へ GROW 回広げ、後ろへの光線の決まりを満たし
        # 瞳（RIN 以内）でない面だけ足す。肌の面は後ろへの光線が頭の奥まで届くので入らない。
        # 横の髪・まつげも顔の前に浮いていて広がったので、生成直後の絵で暗い面（明るさ < GVMIN）は入れない
        def rval(j):
            uv = rawuv[j].mean(0); return rpx[int(np.clip(uv[1], 0, .9999) * RH), int(np.clip(uv[0], 0, .9999) * RW), :3].max()
        key = {}; vid = [key.setdefault(tuple(np.round(tuple(v.co), 5)), len(key)) for v in rbm.verts]
        vf = {}
        for f in rbm.faces:
            for v in f.verts: vf.setdefault(vid[v.index], []).append(f.index)
        # ※ 頂点のつながりで広げると、ほおの肌・まぶたへ広がり、右のちょうつがいのクリーム色の面には届かなかった。
        #   クリーム色の面は縁の表の面で、面の向きの反対へ 7〜9mm 行くと縁の裏の面から抜ける（細い棒）。そこで、
        #   選んだ面から PROX 以内にあり、面の向きの反対への光線が THIN 以内で裏から抜ける面（細い棒の表面）を足す。
        #   肌の面は光線が頭の反対側まで行くので入らない。足した面のまわりへ GROW 回くり返す
        def thin(j):
            f = rbm.faces[j]; n = f.normal
            if n.length < 0.5: return False
            c = f.calc_center_median(); d = -n; h = rtree.ray_cast(c + d * 0.0002, d, THIN)
            return h[0] is not None and h[1].dot(d) > 0 and (h[0] - c).length >= 0.0005
        rbm.normal_update(); have = set(sel) | set(mir); add = set(); tested = set(); mid_ = (rings[0][0] + rings[1][0]) / 2
        for it in range(GROW):
            sb = bmesh.new(); vm = {}
            for fi in have | add:
                vs = []
                for v in rbm.faces[fi].verts:
                    if v.index not in vm: vm[v.index] = sb.verts.new(v.co)
                    vs.append(vm[v.index])
                try: sb.faces.new(vs)
                except ValueError: pass
            stree = BVHTree.FromBMesh(sb); sb.free(); nxt = set()
            for j in range(len(rbm.faces)):
                if j in have or j in add or j in tested: continue
                c = rbm.faces[j].calc_center_median()
                if not inbox(c): continue
                hit = stree.find_nearest(c, PROX)
                if hit[0] is None: continue
                tested.add(j)
                # 足してよいのは、輪の帯（半径 ±GBAND）か、つる・ちょうつがいの高さ（輪の真ん中 ±半径の半分）で輪の横（真ん中から半径の 0.8 倍より外）の面だけ。
                # 限らないと、右の輪の上に飛び出た三角・輪の内側の面まで茶色になり、「右眉の上に眼鏡の色があって三角に尖って見える」と言われた
                cx_, cz_, r_ = min(rings, key=lambda q: math.hypot(rcen[j, 0] - q[0], rcen[j, 2] - q[1]))
                dj = math.hypot(rcen[j, 0] - cx_, rcen[j, 2] - cz_)
                outer = (rcen[j, 0] - cx_) * (cx_ - mid_) > 0 and rcen[j, 2] < cz_ + 0.3 * r_   # 輪の外側（鼻と反対側）で上の方でない
                okpos = (outer and -0.002 <= dj - r_ <= GBAND) or (abs(rcen[j, 2] - cz_) < 0.5 * r_ and abs(rcen[j, 0] - cx_) > 0.8 * r_)
                if okpos and dmin(j) > GRIN and rval(j) >= GVMIN and thin(j): nxt.add(j)   # 輪の内側（まぶた・まつげ）は入れない
            add |= nxt
            if not nxt: break
        mir = sorted(set(mir) | add); print("GP 広げて足した面", len(add), "（%d 回）" % (it + 1))
    fins = []
    if FIN:
        # ひれ：ちょうつがいから下へ垂れた薄い形（生成から付いていた）。茶色を写すと黒く見えた（「眼鏡の横の黒い線」）。
        # 眼鏡ではないので、輪の正面より後ろ（奥行き > FINY）・顔の真ん中から 7cm 以上外で、面のいちばん下の角が
        # 輪の真ん中より FINZ 以上下にある面を、肌の色 FINCOL で塗る。ひれはちょうつがいから垂れた 4〜5cm の細長い三角 1 枚で、
        # 面の真ん中はちょうつがいの高さにあるので、下の角で見る。「輪の外」で決めると、右の輪は丸くなく下の外側が円から
        # はみ出していて、本当の縁まで選んだ
        mid = (rings[0][0] + rings[1][0]) / 2
        def isfin(fi):
            cx, cz, r = min(rings, key=lambda q: abs(rcen[fi, 0] - q[0]))
            zlow = min(v.co.z for v in rbm.faces[fi].verts)
            return rcen[fi, 1] > FINY and abs(rcen[fi, 0] - mid) > 0.07 and zlow < cz - FINZ
        fins = sorted(fi for fi in set(sel) | set(mir) if isfin(fi)); fs = set(fins)
        sel = [fi for fi in sel if fi not in fs]; mir = [fi for fi in mir if fi not in fs]
        print("GP ひれ（肌の色で塗る面）", len(fins))
    if FACES:
        import json; json.dump(sel, open(FACES, "w")); print("GP 面", FACES)
        if mir: json.dump(mir, open(FACES.replace(".json", "_mirror.json"), "w")); print("GP 鏡で足した面", FACES.replace(".json", "_mirror.json"))
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC); bpy.context.view_layer.update()
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
if arm.animation_data:
    for t in list(arm.animation_data.nla_tracks): t.mute = True
    arm.animation_data.action = None
for pb in arm.pose.bones: pb.matrix_basis.identity()
bpy.context.view_layer.update()
me = next(o for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('Icosphere')); m = me.data; MW = me.matrix_world
img = next(n.image for n in me.active_material.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image)
W_, H_ = img.size; px = np.array(img.pixels[:], np.float32).reshape(H_, W_, 4); uvl = m.uv_layers.active.data
bm = bmesh.new(); bm.from_mesh(m); bm.transform(MW); bm.faces.ensure_lookup_table(); tree = BVHTree.FromBMesh(bm)
def fval(p):
    uv = np.mean([uvl[li].uv[:] for li in p.loop_indices], 0)
    return px[int(np.clip(uv[1], 0, .9999) * H_), int(np.clip(uv[0], 0, .9999) * W_), :3].max()
if RAW:
    # 生成直後と今のモデルで、面の UV が同じか確かめる（選んだ面の UV の真ん中が、今のモデルのどれかの面の UV の真ん中と一致すること）
    from mathutils.kdtree import KDTree
    kd = KDTree(len(m.polygons))
    for p in m.polygons: kd.insert(Vector(tuple(np.mean([uvl[li].uv[:] for li in p.loop_indices], 0)) + (0,)), p.index)
    kd.balance()
    bad = sum(1 for fi in sel if kd.find(Vector(tuple(rawuv[fi].mean(0)) + (0,)))[2] > 1e-6)
    if bad or (RW, RH) != (W_, H_): raise SystemExit("GP 止めた：生成直後と UV が違う面 %d・絵の大きさ %s %s" % (bad, (RW, RH), (W_, H_)))
    print("GP UV は同じ（選んだ面 %d）" % len(sel))
sel = sel if RAW else []
for p in ([] if RAW else m.polygons):
    c = bm.faces[p.index].calc_center_median()
    if not (BOX[0] <= c.x <= BOX[1] and BOX[2] <= c.y <= BOX[3] and BOX[4] <= c.z <= BOX[5]): continue
    if fval(p) < VMIN: continue
    d = (HC - c); L = d.length; d.normalize()
    h = tree.ray_cast(c + d * 0.0005, d, FAR)
    if h[0] is None or h[2] == p.index: continue
    if (h[0] - c).length < NEAR: continue
    sel.append(p.index)
print("GP 眼鏡の縁と判定した面", len(sel))
def raster(faces):
    M = np.zeros((H_, W_), bool)
    for fi in faces:
        uv = (rawuv[fi] if RAW else np.array([uvl[li].uv[:] for li in m.polygons[fi].loop_indices])) * [W_, H_]
        x0, y0 = np.floor(uv.min(0)).astype(int); x1, y1 = np.ceil(uv.max(0)).astype(int)
        x0 = max(x0, 0); y0 = max(y0, 0); x1 = min(x1, W_ - 1); y1 = min(y1, H_ - 1)
        if x1 < x0 or y1 < y0: continue
        xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        for k in range(1, len(uv) - 1):
            (ax, ay), (bx, by), (cx, cy) = uv[0], uv[k], uv[k+1]; dd = (by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
            if abs(dd) < 1e-12: continue
            l1 = ((by-cy)*(xs-cx)+(cx-bx)*(ys-cy))/dd; l2 = ((cy-ay)*(xs-cx)+(ax-cx)*(ys-cy))/dd
            M[y0:y1+1, x0:x1+1] |= (l1 >= -0.02) & (l2 >= -0.02) & (1-l1-l2 >= -0.02)
    return M
paint = raster(sel)
pm = raster(mir) & ~paint if RAW else np.zeros((H_, W_), bool)   # 鏡に写して足した面の画素
fm = raster(fins) & ~paint & ~pm if RAW and fins else np.zeros((H_, W_), bool)   # ひれの画素
print("GP 塗る画素", int(paint.sum()), "（鏡で足した", int(pm.sum()), "）")
if MASK:
    mk = np.zeros((H_, W_, 4), np.float32); mk[..., 3] = 1; mk[paint, :3] = 1
    im = bpy.data.images.new("m", W_, H_, alpha=True); im.pixels = mk.ravel(); im.filepath_raw = MASK; im.file_format = 'PNG'; im.save(); print("GP マスク", MASK)
res = px.copy()
if CHECK or CHECKTEX:
    res[paint, :3] = (1, 0, 0); res[pm, :3] = (0, 0.8, 0); res[fm, :3] = (0, 0.3, 1)   # 選んだ面は赤、足した面は緑、ひれは青
if CHECKTEX:
    im = bpy.data.images.new("t", W_, H_, alpha=True); im.pixels = res.ravel(); im.filepath_raw = CHECKTEX; im.file_format = 'PNG'; im.save(); print("GP 印の絵", CHECKTEX)
elif CHECK:
    img.pixels = res.ravel()
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o.name.startswith("Icosphere"): bpy.data.objects.remove(o, do_unlink=True)
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'FLAT'; sc.display.shading.color_type = 'TEXTURE'
    sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = False; sc.world.color = (1, 1, 1)
    CW = 400; sc.render.resolution_x = CW; sc.render.resolution_y = CW
    cd = bpy.data.cameras.new("c"); cd.type = 'ORTHO'; cd.ortho_scale = 0.26; cam = bpy.data.objects.new("c", cd); sc.collection.objects.link(cam); sc.camera = cam
    if HC is not None: C = Vector((0, HC.y - 0.05, (BOX[4] + BOX[5]) / 2))
    else:   # --raw のとき箱は生成直後の座標なので、今のモデルの頭の骨のまわりを描く
        ar = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); C = ar.matrix_world @ ar.pose.bones['Head'].head + Vector((0, -0.05, 0.05))
    tiles = []; tmp = os.path.join(os.path.dirname(os.path.abspath(CHECK)), "_gp"); os.makedirs(tmp, exist_ok=True)
    for az, el in ((0, 0), (-35, 0), (35, 0), (-90, 0), (0, 30)):
        ar_, el_ = math.radians(az), math.radians(el)
        cam.location = (C.x + 5*math.sin(ar_)*math.cos(el_), C.y - 5*math.cos(ar_)*math.cos(el_), C.z + 5*math.sin(el_))
        cam.rotation_euler = (C - Vector(cam.location)).to_track_quat('-Z', 'Y').to_euler()
        pth = os.path.join(tmp, "p%d.png" % len(tiles)); sc.render.filepath = pth; bpy.ops.render.render(write_still=True); tiles.append(pth)
    buf = np.ones((CW, CW * len(tiles), 4), np.float32)
    for i, pth in enumerate(tiles):
        im = bpy.data.images.load(pth); buf[:, i * CW:(i + 1) * CW] = np.array(im.pixels[:], np.float32).reshape(CW, CW, 4)
    sh = bpy.data.images.new("s", CW * len(tiles), CW); sh.pixels = buf.ravel(); sh.filepath_raw = CHECK; sh.file_format = 'PNG'; sh.save(); print("GP 確かめ", CHECK)
else:
    if RAW:
        res[paint, :3] = rpx[paint, :3]   # 生成直後の茶色の縁の絵をそのまま写す
        if pm.any():
            # 鏡で足した面：生成直後の縁の色（中央値）で、今の明るさの差を 6 割残して塗る（ほかの塗り直しと同じ）
            L = px[..., :3] @ np.array([0.299, 0.587, 0.114], np.float32)
            h0, s0, v0 = colorsys.rgb_to_hsv(*np.median(rpx[paint, :3], 0)); Lref = np.median(L[pm])
            v = np.clip(v0 * (1 + 0.6 * (L[pm] / Lref - 1)), 0, 1)
            res[pm, :3] = np.array([colorsys.hsv_to_rgb(h0, s0, x) for x in v]); print("GP 鏡で足した面の色 hsv %.3f %.2f %.2f" % (h0, s0, v0))
        if fm.any(): res[fm, :3] = FINCOL; print("GP ひれを肌の色で塗った画素", int(fm.sum()))
    else: res[paint, :3] = COL
    im = bpy.data.images.new("o", W_, H_, alpha=True); im.pixels = res.ravel(); im.filepath_raw = OUT; im.file_format = 'PNG'; im.save(); print("GP 書き出し", OUT)
