# -*- coding: utf-8 -*-
"""面えらび（Tools/preview/facepick.html）の「穴をふさぐ」で決めた板を、モデルに足す。今ある面・骨・動きはそのまま。
   お嬢様（小学生編）は肩口で房のふちが欠け、すき間から服が見えた（「肩口の髪の欠け」）。面を塗るだけでは、穴には面が無いので
   クリックが通り抜けて背中の服に当たる（「穴に貼れるの？通り抜けて、背中になる」）。そこでユーザーが穴のまわりの髪の上を順にクリックし、
   点を結んだ板を足す（hairpatch.py の八角形と違い、形はユーザーが決める）。
   1) 板ごとに、点（glTF の座標）と点の真ん中を頂点にし、真ん中から扇に割った面を作る（素材は両面表示なので 1 枚で表裏とも見える）
   2) 絵の位置（UV）は、髪の面 uvf の UV の真ん中（無地の髪の色）
   3) 骨の重みは、点ごとにクリックした面の頂点の重みの平均。真ん中の頂点は点の重みの平均（板はとなりの房と一緒に動く）
   入力の JSON は面えらびの「穴をふさいだ板」の欄そのまま：[{"pts": [[x,y,z],..], "faces": [面,..], "uvf": 面}, ..]
   点とクリックした面が離れすぎていたら（面の番号が合っていない）、足さずに止める
   --check で、板を赤にして4方向から描く（glb は書かない）
   実行: blender -b --factory-startup -P holepatch.py -- 入力.glb 出力.glb 板.json [--check 絵.png]"""
import bpy, bmesh, sys, os, math, json, numpy as np
from mathutils import Vector
a = sys.argv[sys.argv.index("--")+1:]
def opt(name, default):
    global a
    if name in a: i = a.index(name); v = a[i+1]; a = a[:i] + a[i+2:]; return v
    return default
CHECK = opt('--check', None)
# --hairnormal：板の面の向き（光の当たり方）を、クリックした髪の面の向きにそろえる。板の表裏も髪の面と同じ側にする。
#   お嬢様の左肩（V29）は、そろえずに足した板が、左ななめ前から見るとまわりの黒い髪より明るい灰色の「×」に見えた
HN = '--hairnormal' in a
if HN: a.remove('--hairnormal')
SRC, OUT, JS = a[0], a[1], a[2]
patches = json.load(open(JS, encoding='utf-8'))
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC); bpy.context.view_layer.update()
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
anim = bool(arm.animation_data and arm.animation_data.nla_tracks)
me = next(o for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('Icosphere')); m = me.data; MW = me.matrix_world; MI = MW.inverted()
CN = [c.vector.copy() for c in m.corner_normals]   # 今の角ごとの向き（形の座標）
def hairN(f):   # 髪の面の向き：その面の角の向きの平均（なめらかに見えている向き）
    return sum((CN[li] for li in m.polygons[f].loop_indices), Vector()).normalized()
targets = []    # 足した面ごとの、角の頂点 → そろえる向き
bm = bmesh.new(); bm.from_mesh(m); bm.faces.ensure_lookup_table(); uvL = bm.loops.layers.uv.active; dfl = bm.verts.layers.deform.active
def G(p): return Vector((p[0], -p[2], p[1]))   # glTF (x, y, z) → Blender の世界 (x, −z, y)
def fw(f):
    w = {}
    for v in bm.faces[f].verts:
        for g, x in v[dfl].items(): w[g] = w.get(g, 0.0) + x / len(bm.faces[f].verts)
    return w
# 面の番号が合っているか：点は、クリックした面の上にあるはず（面の上で一番近い点との距離。髪の面は長いので、真ん中からでは測れない）
from mathutils.geometry import closest_point_on_tri
bad = 0
for i, p in enumerate(patches):
    for q, f in zip(p['pts'], p['faces']):
        vv = [MW @ v.co for v in bm.faces[f].verts]
        d = min((closest_point_on_tri(G(q), vv[0], vv[k], vv[k+1]) - G(q)).length for k in range(1, len(vv) - 1))
        if d > 0.002: print("HP 板 %d の点が面 %d から %.4f m 離れている" % (i, f, d)); bad += 1
if bad: raise SystemExit("HP 面の番号がブラウザと合わない。足さずに止める")
cols = ((1, 0, 0, 1),)
if CHECK:   # 絵の隅に赤を置き、板をそこへ向ける
    img = next(n.image for n in me.active_material.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image)
    W_, H_ = img.size; px = np.array(img.pixels[:], np.float32).reshape(H_, W_, 4)
    ry, rx = H_ - 4, W_ - 4; px[ry:ry+4, rx:rx+4] = cols[0]; img.pixels = px.ravel(); red_uv = Vector(((rx + 2) / W_, (ry + 2) / H_))
nf = 0
for i, p in enumerate(patches):
    pts = [G(q) for q in p['pts']]; n = len(pts)
    if n < 3: continue
    bm.faces.ensure_lookup_table()   # 前の板で面を足したので引き直す（今ある面の番号は変わらない）
    c = sum(pts, Vector()) / n
    ws = [fw(f) for f in p['faces']]
    wc = {}
    for w in ws:
        for g, x in w.items(): wc[g] = wc.get(g, 0.0) + x / n
    uf = bm.faces[p['uvf']]; uc = red_uv if CHECK else sum((l[uvL].uv for l in uf.loops), Vector((0, 0))) / len(uf.loops)
    vs = []
    for q, w in zip(pts, ws):
        nv = bm.verts.new(MI @ q)
        for g, x in w.items(): nv[dfl][g] = x
        vs.append(nv)
    cv = bm.verts.new(MI @ c)
    for g, x in wc.items(): cv[dfl][g] = x
    if HN:   # 点ごとの向き＝クリックした髪の面の向き。髪の板は表裏が混ざるので、最初の点の向きに合わせて裏返す
        ref = hairN(p['faces'][0]); tn = {}
        for v, f0 in zip(vs, p['faces']):
            h = hairN(f0); tn[v] = h if h.dot(ref) >= 0 else -h
        tn[cv] = sum(tn.values(), Vector()).normalized()
    for k in range(n):
        f = bm.faces.new((cv, vs[k], vs[(k + 1) % n])); f.material_index = uf.material_index; f.smooth = True
        for l in f.loops: l[uvL].uv = uc
        if HN:
            f.normal_update()
            if f.normal.dot(ref) < 0: bmesh.utils.face_flip(f)   # 表を髪の面と同じ側に（両面表示でも、裏から見ると向きが反転して光る）
            targets.append((f, tn))
        nf += 1
    print("HP 板 %d：点 %d・面 %d・色の面 %d・重み %s" % (i, n, n, p['uvf'], {me.vertex_groups[g].name: round(x, 2) for g, x in wc.items() if x > 0.01}))
bm.normal_update(); bm.faces.index_update(); bm.verts.index_update()
tg = [(f.index, {v.index: n_ for v, n_ in tn.items()}) for f, tn in targets]
bm.to_mesh(m); bm.free(); m.update()
if HN:   # 今ある角の向きはそのまま、足した面の角だけ髪の向きにする
    nl = [c.vector.copy() for c in m.corner_normals]
    for fi, tn in tg:
        for li in m.polygons[fi].loop_indices: nl[li] = tn[m.loops[li].vertex_index]
    m.normals_split_custom_set(nl); m.update()
    print("HP 向きをそろえた面", len(tg))
print("HP 足した面", nf)
if CHECK:
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o.name.startswith("Icosphere"): bpy.data.objects.remove(o, do_unlink=True)
    if arm.animation_data:
        for tr in arm.animation_data.nla_tracks: tr.mute = True
        arm.animation_data.action = None
    for pb in arm.pose.bones: pb.matrix_basis.identity()
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'
    sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = False; sc.world.color = (1, 1, 1)
    CW = 400; sc.render.resolution_x = CW; sc.render.resolution_y = CW
    cd = bpy.data.cameras.new("c"); cd.type = 'ORTHO'; cd.ortho_scale = 0.40; cam = bpy.data.objects.new("c", cd); sc.collection.objects.link(cam); sc.camera = cam
    allp = [G(q) for p in patches for q in p['pts']]; C = sum(allp, Vector()) / len(allp)
    tiles = []; tmp = os.path.join(os.path.dirname(os.path.abspath(CHECK)), "_hp"); os.makedirs(tmp, exist_ok=True)
    for az in ((-90, -135, 180, 90) if C.x < 0 else (90, 135, 180, -90)):
        ar_ = math.radians(az)
        cam.location = (C.x + 5*math.sin(ar_), C.y - 5*math.cos(ar_), C.z)
        cam.rotation_euler = (C - Vector(cam.location)).to_track_quat('-Z', 'Y').to_euler()
        p_ = os.path.join(tmp, "p%d.png" % len(tiles)); sc.render.filepath = p_; bpy.ops.render.render(write_still=True); tiles.append(p_)
    buf = np.ones((CW, CW * len(tiles), 4), np.float32)
    for i, p_ in enumerate(tiles):
        im = bpy.data.images.load(p_); buf[:, i * CW:(i + 1) * CW] = np.array(im.pixels[:], np.float32).reshape(CW, CW, 4)
    sh = bpy.data.images.new("s", CW * len(tiles), CW); sh.pixels = buf.ravel(); sh.filepath_raw = CHECK; sh.file_format = 'PNG'; sh.save(); print("HP 確かめ", CHECK)
else:
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animations=anim, **({'export_animation_mode': 'NLA_TRACKS'} if anim else {}), export_skins=True, export_yup=True)
    print("HP 書き出し", OUT)
