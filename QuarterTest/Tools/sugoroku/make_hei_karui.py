# 塀の部品（hei_glb/*.glb。Meshy のまま）から、三角形の少ない物を作って hei_karui_glb/ に置く。
#   使い方（このフォルダで。Blender は画面なしで動かす）：
#     "/c/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P make_hei_karui.py
#   そのあと  node make_machi_data.mjs  で machi_hei_data.js を作り直す（hei_karui_glb に同じ名前の物があれば、そちらを使う）。
#   元の hei_glb は書き換えない。
#
# 2026-12-11「全体的に三角形が多く感じる。門は理解できるけど、そこまで塀に必要なの？クオリティ上げるのってテクスチャーの問題じゃないの？」
#   塀 6 か所で三角形が 49 万あった（壁 1 枚 3,000、柱 1,000、門 5,400〜6,000）。平らな壁にそこまでは要らない。
#   「塀はBlenderでどうなるかを検証して」→ 確かめた結果：
#     ・そのまま間引く（Decimate）と、1/4 でも柱の絵にひびが入り、面がでこぼこになった。それ以下は形が崩れた。金網は穴が邪魔で減らなかった
#     ・箱を積んだ形を作り、元のモデルから色を写す方法なら、レンガ・ブロック・コンクリートは見た目をほぼ保てた（壁 10〜46、柱 30〜50）
#   「とりあず、進めて」→ レンガ・ブロック・コンクリートの壁と柱は「箱＋写した絵」、門は 2,000 に間引いた物にする。木の柵と金網は今のまま（ここでは作らない）。
import bpy, bmesh, sys, os, math, tempfile
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(HERE, 'hei_glb'), os.path.join(HERE, 'hei_karui_glb')
# [部品の名前, 作り方, 数]  hako：箱を積んだ形に、元のモデルの色を写す（数＝絵の大きさ）／mabiki：辺をつぶして減らす（数＝三角形の目標）
JOBS = [(k + '_' + p, how, n) for k in ('renga', 'block', 'concrete') for p, how, n in (('kabe', 'hako', 512), ('hashira', 'hako', 256), ('mon', 'mabiki', 2000))]
TMP = tempfile.mkdtemp(prefix='hei_karui_')
tri = lambda me: sum(len(p.vertices) - 2 for p in me.polygons)

def segments(co):
    # 高さ（z）を細かく切って、横（x）と厚み（y）の広がりが似た所をまとめる → 箱を積んだ形（笠木や土台の段が残る）
    z0, z1 = co[:, 2].min(), co[:, 2].max(); N = 48; ed = np.linspace(z0, z1, N + 1); ext = []
    for i in range(N):
        s = co[(co[:, 2] >= ed[i] - 1e-4) & (co[:, 2] <= ed[i + 1] + 1e-4)]
        ext.append([s[:, 0].min(), s[:, 0].max(), s[:, 1].min(), s[:, 1].max()] if len(s) > 8 else (ext[-1] if ext else None))
    first = next(e for e in ext if e is not None); ext = np.array([e if e is not None else first for e in ext])
    tol = 0.012
    while True:                                        # 段が 5 つを超えるなら、似ているとみなす幅を広げてやり直す
        segs = [[0, 0]]
        for i in range(1, N):
            a = np.median(ext[segs[-1][0]:segs[-1][1] + 1], axis=0)
            if np.abs(ext[i] - a).max() < tol: segs[-1][1] = i
            else: segs.append([i, i])
        if len(segs) <= 5: break
        tol *= 1.4
    out = []
    for a, b in segs:
        e = np.median(ext[a:b + 1], axis=0); out.append((ed[a], ed[b + 1], e[0], e[1], e[2], e[3]))
    return out

def make_box(segs):
    bm = bmesh.new()
    inside = lambda a, b: a[2] >= b[2] - 1e-3 and a[3] <= b[3] + 1e-3 and a[4] >= b[4] - 1e-3 and a[5] <= b[5] + 1e-3
    for i, (za, zb, xa, xb, ya, yb) in enumerate(segs):
        v = [bm.verts.new((x, y, z)) for z in (za, zb) for y in (ya, yb) for x in (xa, xb)]
        f = lambda *ix: bm.faces.new([v[k] for k in ix])
        f(0, 1, 5, 4); f(1, 3, 7, 5); f(3, 2, 6, 7); f(2, 0, 4, 6)                 # まわり 4 面
        lower = segs[i - 1] if i else None; upper = segs[i + 1] if i + 1 < len(segs) else None
        if lower is not None and not inside(segs[i], lower): f(0, 2, 3, 1)         # 下の面：下の箱からはみ出す時だけ（地面に着く面は作らない）
        if upper is None or not inside(segs[i], upper): f(4, 5, 7, 6)              # 上の面：上の箱に隠れきらない時だけ
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('hei'); bm.to_mesh(me); bm.free(); return me

def load(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, name + '.glb'), merge_vertices=True)
    return [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]

def only(ob):
    for o in bpy.context.scene.objects: o.select_set(o == ob)
    bpy.context.view_layer.objects.active = ob

def hako(name, size):
    hi = load(name); sc = bpy.context.scene; n0 = tri(hi.data)
    co = np.array([hi.matrix_world @ v.co for v in hi.data.vertices])
    me = make_box(segments(co)); lo = bpy.data.objects.new('hei', me); sc.collection.objects.link(lo)
    for p in me.polygons: p.use_smooth = False
    only(lo); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.03); bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new('e', size, size, alpha=True); msk = bpy.data.images.new('m', size, size, alpha=False)
    mat = bpy.data.materials.new('hei'); mat.use_nodes = True; nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); bsdf.inputs['Roughness'].default_value = 1.0
    ti = nt.nodes.new('ShaderNodeTexImage'); ti.image = img; tm = nt.nodes.new('ShaderNodeTexImage'); tm.image = msk
    me.materials.append(mat)
    # 色を写す：箱の面の少し外から内へ線を飛ばし、当たった元のモデルの色（明かりを入れない色だけ）を拾う
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 6
    b = sc.render.bake; b.use_selected_to_active = True; b.use_clear = True; b.margin = 6
    b.cage_extrusion = 0.05; b.max_ray_distance = 0.6      # 箱が元の形より大きい所（細い柱の根元など）でも元の面に届くよう長めに
    b.use_pass_direct = False; b.use_pass_indirect = False; b.use_pass_color = True
    hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo
    nt.nodes.active = ti; bpy.ops.object.bake(type='DIFFUSE')
    # 線が届かなかった所は黒く残るので、元のモデルを光る白にしてもう 1 回写し、届かなかった所を全体の平均の色で埋める
    em = bpy.data.materials.new('w'); em.use_nodes = True; t2 = em.node_tree; t2.nodes.clear()
    e = t2.nodes.new('ShaderNodeEmission'); o = t2.nodes.new('ShaderNodeOutputMaterial'); t2.links.new(e.outputs[0], o.inputs[0])
    for s in hi.material_slots: s.material = em
    nt.nodes.active = tm; bpy.ops.object.bake(type='EMIT')
    px = np.empty(size * size * 4, dtype=np.float32); img.pixels.foreach_get(px); px = px.reshape(-1, 4)
    mk = np.empty(size * size * 4, dtype=np.float32); msk.pixels.foreach_get(mk); a = mk.reshape(-1, 4)[:, 0] > 0.5
    px[~a, :3] = px[a, :3].mean(axis=0) if a.any() else 0; px[:, 3] = 1.0; img.pixels.foreach_set(px.ravel()); img.update()
    nt.nodes.remove(tm); nt.links.new(ti.outputs['Color'], bsdf.inputs['Base Color'])
    img.filepath_raw = os.path.join(TMP, name + '.png'); img.file_format = 'PNG'; img.save()
    only(lo); bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + '.glb'), export_format='GLB', use_selection=True, export_image_format='JPEG', export_apply=True)
    return n0, tri(me)

def mabiki(name, want):
    ob = load(name); only(ob); n0 = tri(ob.data)
    m = ob.modifiers.new('d', 'DECIMATE'); m.decimate_type = 'COLLAPSE'; m.ratio = min(1.0, want / n0); m.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=m.name)
    for p in ob.data.polygons: p.use_smooth = True
    ob.data.set_sharp_from_angle(angle=math.radians(35))
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + '.glb'), export_format='GLB', use_selection=True, export_image_format='AUTO', export_apply=True)
    return n0, tri(ob.data)

os.makedirs(OUT, exist_ok=True)
log = []
for name, how, n in JOBS:
    a, b = hako(name, n) if how == 'hako' else mabiki(name, n)
    log.append('%s  %s  %d -> %d' % (name, how, a, b))
print('KEKKA\n' + '\n'.join(log))
