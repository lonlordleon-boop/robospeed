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
# 2026-12-11「まず塀を軽くしてみて」：残っていた木の柵と金網も作る（街の三角 104 万のうち、金網の囲い 19 万・木の柵の囲い 6.5 万）。
#   前に試した「板 1 枚に透ける絵」は、厚みが出ない・遠くで網が薄くなるので採らなかった。今回は、厚みのある所は形で作る：
#   saku：木の柵。縦の板 1 枚ずつと横木を箱にして、色を写す（すき間は本当のすき間）
#   ami：金網の壁。土台は箱、支柱と横の管は八角の筒、網の目だけを「透ける絵を貼った板」にする
#   maru：丸い柱。高さごとの太さで段に分け、四角い段は箱、丸い段は八角の筒
#   amimon：金網の門。両わきの柱は筒、とびら（わく＋網）は透ける絵を貼った板
#   やり直すのが一部だけの時：  HEI_ONLY=ki_kabe,kanaami_kabe  を付けて動かす
#   loft：四角い柱。高さごとの太さをなぞって、輪を重ねる（先のとがった帽子も形になる。hako は段だけなので、木の柱の帽子が平らになった）
JOBS += [('ki_kabe', 'saku', 512), ('ki_hashira', 'loft', 256), ('ki_mon', 'mabiki', 2000),
         ('kanaami_kabe', 'ami', 512), ('kanaami_hashira', 'maru', 256), ('kanaami_mon', 'amimon', 512)]
ONLY = [x for x in os.environ.get('HEI_ONLY', '').split(',') if x]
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

# ---- 木の柵・金網（2026-12-11）----
def sample(ob, n=300000):
    # 面の広さに合わせて、表面に点をばらまく（頂点だけだと、細長い三角形の筒で点が足りない）
    me = ob.data; me.calc_loop_triangles()
    v = np.array([ob.matrix_world @ x.co for x in me.vertices]); t = np.array([lt.vertices[:] for lt in me.loop_triangles])
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; area = np.linalg.norm(np.cross(b - a, c - a), axis=1)
    rng = np.random.default_rng(7); k = rng.choice(len(t), size=n, p=area / area.sum())
    r = rng.random((n, 2)); s = np.sqrt(r[:, :1]); return np.vstack([v, (1 - s) * a[k] + s * (1 - r[:, 1:]) * b[k] + s * r[:, 1:] * c[k]])

def runs(mask):
    out = []; i = 0
    while i < len(mask):
        if mask[i]:
            j = i
            while j + 1 < len(mask) and mask[j + 1]: j += 1
            out.append((i, j)); i = j + 1
        else: i += 1
    return out

def bins(p, axis, n):
    lo, hi = p[:, axis].min(), p[:, axis].max(); ed = np.linspace(lo, hi, n + 1)
    return np.clip(((p[:, axis] - lo) / (hi - lo) * n).astype(int), 0, n - 1), ed

def width(p, idx, n, axis):
    # 切った 1 つずつの、axis の向きの幅（点が少ない所は 0）
    w = np.zeros(n)
    for k in range(n):
        s = p[idx == k, axis]
        if len(s) > 12: w[k] = s.max() - s.min()
    return w

def add_box(bm, xa, xb, ya, yb, za, zb, bottom=True, top=True):
    v = [bm.verts.new((x, y, z)) for z in (za, zb) for y in (ya, yb) for x in (xa, xb)]
    f = lambda *ix: bm.faces.new([v[k] for k in ix])
    f(0, 1, 5, 4); f(1, 3, 7, 5); f(3, 2, 6, 7); f(2, 0, 4, 6)
    if bottom: f(0, 2, 3, 1)
    if top: f(4, 5, 7, 6)

def add_tsutsu(bm, axis, c1, c2, r1, r2, a, b, n=8, cap_a=False, cap_b=True, s=1.0):   # s：b の側の太さの倍率（丸い頭を作る時にすぼめる）
    # 八角の筒。axis='z'：(c1,c2)=(x,y) の中心・(r1,r2)=x,y の半径・a〜b は高さ／axis='x'：(c1,c2)=(y,z)・(r1,r2)=y,z の半径・a〜b は横
    ring = []
    for e, k in ((a, 1.0), (b, s)):
        row = []
        for i in range(n):
            t = 2 * math.pi * (i + 0.5) / n; u, w = c1 + r1 * k * math.cos(t), c2 + r2 * k * math.sin(t)
            row.append(bm.verts.new((u, w, e) if axis == 'z' else (e, u, w)))
        ring.append(row)
    for i in range(n):
        j = (i + 1) % n; bm.faces.new([ring[0][i], ring[0][j], ring[1][j], ring[1][i]])
    if cap_a: bm.faces.new(ring[0][::-1])
    if cap_b: bm.faces.new(ring[1])

def add_maruhashira(bm, cx, cy, rx, ry, za, zb, cap_a=False):
    # 丸い柱：筒の上に、すぼめた頭をのせる（元の柱は頭が丸い）
    h = min(rx * 0.7, (zb - za) * 0.4)
    add_tsutsu(bm, 'z', cx, cy, rx, ry, za, zb - h, cap_a=cap_a, cap_b=False); add_tsutsu(bm, 'z', cx, cy, rx, ry, zb - h, zb, cap_b=True, s=0.55)

def kantan(vals, tol, maxn):
    # 折れ線を、形を保てる数の点に減らす（はしの点から始めて、いちばんずれている点を足していく）
    n = len(vals); keep = [0, n - 1]
    while len(keep) < maxn:
        worst, at = tol, -1
        for a, b in zip(keep[:-1], keep[1:]):
            for i in range(a + 1, b):
                d = np.abs(vals[i] - (vals[a] + (vals[b] - vals[a]) * (i - a) / (b - a))).max()
                if d > worst: worst, at = d, i
        if at < 0: break
        keep = sorted(keep + [at])
    return keep

def add_loft(bm, rings, bottom=False):
    # 四角い輪 (z, xa, xb, ya, yb) を下から順につなぐ
    vs = [[bm.verts.new(c) for c in ((xa, ya, z), (xb, ya, z), (xb, yb, z), (xa, yb, z))] for z, xa, xb, ya, yb in rings]
    for a, b in zip(vs[:-1], vs[1:]):
        for j in range(4): bm.faces.new([a[j], a[(j + 1) % 4], b[(j + 1) % 4], b[j]])
    bm.faces.new(vs[-1])
    if bottom: bm.faces.new(vs[0][::-1])

def profile(s, N, lo_p, hi_p, y=True):
    # 高さごとの広がり。点の少ない高さは飛ばす
    z0, z1 = s[:, 2].min(), s[:, 2].max(); zi = np.clip(((s[:, 2] - z0) / (z1 - z0) * N).astype(int), 0, N - 1); zs, vals = [], []
    for k in range(N):
        t = s[zi == k]
        if len(t) < 12: continue
        zs.append(z0 + (k + 0.5) * (z1 - z0) / N); vals.append([np.percentile(t[:, 0], lo_p), np.percentile(t[:, 0], hi_p)] + ([np.percentile(t[:, 1], lo_p), np.percentile(t[:, 1], hi_p)] if y else []))
    zs = [z0] + zs + [z1]; vals = [vals[0]] + vals + [vals[-1]]
    return np.array(zs), np.array(vals)

def to_object(bm, name):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = False
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob

def white(hi):
    em = bpy.data.materials.new('w'); em.use_nodes = True; t2 = em.node_tree; t2.nodes.clear()
    e = t2.nodes.new('ShaderNodeEmission'); o = t2.nodes.new('ShaderNodeOutputMaterial'); t2.links.new(e.outputs[0], o.inputs[0])
    keep = [s.material for s in hi.material_slots]
    for s in hi.material_slots: s.material = em
    return keep

def utsusu(hi, lo, name, w, h, alpha=False, cage=0.03, ray=0.3):
    # hi（元のモデル）の色を、lo（作った形）の絵に写す。alpha：線が当たらなかった所を透かす（網の目）。その時は、ふちの塗り足しを 0 にする（抜けが埋まるので）
    sc = bpy.context.scene; me = lo.data
    img = bpy.data.images.new(name, w, h, alpha=True); msk = bpy.data.images.new(name + '_m', w, h, alpha=False)
    mat = bpy.data.materials.new(name); mat.use_nodes = True; nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); bsdf.inputs['Roughness'].default_value = 1.0
    ti = nt.nodes.new('ShaderNodeTexImage'); ti.image = img; tm = nt.nodes.new('ShaderNodeTexImage'); tm.image = msk
    me.materials.append(mat)
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 6
    b = sc.render.bake; b.use_selected_to_active = True; b.use_clear = True; b.margin = 0 if alpha else 6
    b.cage_extrusion = cage; b.max_ray_distance = ray
    b.use_pass_direct = False; b.use_pass_indirect = False; b.use_pass_color = True
    for o in sc.objects: o.select_set(o in (hi, lo))
    bpy.context.view_layer.objects.active = lo
    nt.nodes.active = ti; bpy.ops.object.bake(type='DIFFUSE')
    keep = white(hi); nt.nodes.active = tm; bpy.ops.object.bake(type='EMIT')
    for s, m in zip(hi.material_slots, keep): s.material = m
    px = np.empty(w * h * 4, dtype=np.float32); img.pixels.foreach_get(px); px = px.reshape(-1, 4)
    mk = np.empty(w * h * 4, dtype=np.float32); msk.pixels.foreach_get(mk); a = mk.reshape(-1, 4)[:, 0] > 0.5
    px[~a, :3] = px[a, :3].mean(axis=0) if a.any() else 0     # 当たらなかった所の色は、全体の平均（透かす時も、ふちが黒くにじまないように色は入れておく）
    px[:, 3] = a.astype(np.float32) if alpha else 1.0
    img.pixels.foreach_set(px.ravel()); img.update()
    nt.nodes.remove(tm); nt.links.new(ti.outputs['Color'], bsdf.inputs['Base Color'])
    if alpha:
        nt.links.new(ti.outputs['Alpha'], bsdf.inputs['Alpha']); mat.use_backface_culling = False
        try: mat.surface_render_method = 'BLENDED'
        except Exception: mat.blend_method = 'BLEND'
    img.filepath_raw = os.path.join(TMP, name + '.png'); img.file_format = 'PNG'; img.save()
    return float(a.mean())

def unwrap(ob):
    only(ob); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.03); bpy.ops.object.mode_set(mode='OBJECT')

def ita(name, xa, xb, y, za, zb):
    # 透ける絵を貼る板（1 枚。絵いっぱいに貼る）
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap')
    v = [bm.verts.new(c) for c in ((xa, y, za), (xb, y, za), (xb, y, zb), (xa, y, zb))]; f = bm.faces.new(v)
    for l, t in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = t
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob

def dasu(parts, name, alpha):
    only(parts[0])
    for o in parts: o.select_set(True)
    if len(parts) > 1: bpy.ops.object.join()
    lo = bpy.context.view_layer.objects.active; only(lo)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + '.glb'), export_format='GLB', use_selection=True, export_image_format='AUTO' if alpha else 'JPEG', export_apply=True)
    return tri(lo.data)

def saku(name, size):
    hi = load(name); n0 = tri(hi.data); p = sample(hi)
    NZ = 120; zi, ze = bins(p, 2, NZ); wy = width(p, zi, NZ, 1); med = np.median(wy[wy > 0])
    rail = runs(wy > med * 1.5)                                              # 横木：厚みが板より大きい高さ
    in_rail = np.zeros(len(p), bool)
    for a, b in rail: in_rail |= (zi >= a) & (zi <= b)
    q = p[~in_rail]; yp0, yp1 = np.percentile(q[:, 1], 0.5), np.percentile(q[:, 1], 99.5)   # 板の厚み
    NX = 480; xi, xe = bins(q, 0, NX); cnt = np.bincount(xi, minlength=NX)
    bm = bmesh.new(); info = []
    for a, b in runs(cnt > cnt.max() * 0.04):                                # 板：横に見て、物がある所のかたまり
        if b - a < 3: continue
        s = q[(xi >= a) & (xi <= b)]; zs, vals = profile(s, 48, 2, 98, y=False); k = kantan(vals, 0.006, 4)      # 板の先のとがりを形にする（箱だと先が平らになった）
        add_loft(bm, [(zs[i], min(vals[i][0], vals[i][1] - 0.004), vals[i][1], yp0, yp1) for i in k]); info.append((round(float(xe[b + 1] - xe[a]), 3), len(k)))
    for a, b in rail:
        s = p[(zi >= a) & (zi <= b)]; y0, y1 = np.percentile(s[:, 1], 0.5), np.percentile(s[:, 1], 99.5)
        if y1 - yp1 > 0.01: add_box(bm, p[:, 0].min(), p[:, 0].max(), yp1 - 0.004, y1, ze[a], ze[b + 1])     # 板より手前に出ている分
        if yp0 - y0 > 0.01: add_box(bm, p[:, 0].min(), p[:, 0].max(), y0, yp0 + 0.004, ze[a], ze[b + 1])     # 板より奥に出ている分
    lo = to_object(bm, 'hei'); unwrap(lo); utsusu(hi, lo, name, size, size, cage=0.012, ray=0.2)
    print('SAKU', name, '板', len(info), '横木', len(rail), info)
    return n0, dasu([lo], name, False)

def dan(p, maxseg=6, N=64):
    # 高さごとの太さ（x・y の広がり）が似た所をまとめて、段にする
    zi, ze = bins(p, 2, N); ext = []
    for k in range(N):
        s = p[zi == k]; ext.append([np.percentile(s[:, 0], 1), np.percentile(s[:, 0], 99), np.percentile(s[:, 1], 1), np.percentile(s[:, 1], 99)] if len(s) > 30 else (ext[-1] if ext else [0, 0, 0, 0]))
    ext = np.array(ext); tol = 0.012
    while True:
        segs = [[0, 0]]
        for i in range(1, N):
            a = np.median(ext[segs[-1][0]:segs[-1][1] + 1], axis=0)
            if np.abs(ext[i] - a).max() < tol: segs[-1][1] = i
            else: segs.append([i, i])
        if len(segs) <= maxseg: break
        tol *= 1.3
    out = []
    for a, b in segs:
        e = np.median(ext[a:b + 1], axis=0); s = p[(zi >= a) & (zi <= b)]
        cx, cy, rx, ry = (e[0] + e[1]) / 2, (e[2] + e[3]) / 2, max(1e-4, (e[1] - e[0]) / 2), max(1e-4, (e[3] - e[2]) / 2)
        kado = np.percentile(np.minimum(np.abs(s[:, 0] - cx) / rx, np.abs(s[:, 1] - cy) / ry), 99)   # 四角なら角に点があって 1 に近い。丸なら 0.7
        out.append((ze[a], ze[b + 1], cx, cy, rx, ry, kado > 0.86))
    return out

def add_dan(bm, segs, marui=False):
    for i, (za, zb, cx, cy, rx, ry, shikaku) in enumerate(segs):
        if shikaku and not marui: add_box(bm, cx - rx, cx + rx, cy - ry, cy + ry, za, zb, bottom=i > 0)
        elif i == len(segs) - 1: add_maruhashira(bm, cx, cy, rx * 1.04, ry * 1.04, za, zb, cap_a=i > 0)
        else: add_tsutsu(bm, 'z', cx, cy, rx * 1.04, ry * 1.04, za, zb, cap_a=i > 0, cap_b=True)   # 八角は、辺の真ん中が内へ入る分だけ少し太らせる

def maru(name, size):
    hi = load(name); n0 = tri(hi.data); p = sample(hi); segs = dan(p)
    bm = bmesh.new(); add_dan(bm, segs); lo = to_object(bm, 'hei'); unwrap(lo); utsusu(hi, lo, name, size, size, cage=0.03, ray=0.4)
    print('MARU', name, [(round(float(a), 2), round(float(b), 2), round(float(rx), 3), '四角' if s else '丸') for a, b, cx, cy, rx, ry, s in segs])
    return n0, dasu([lo], name, False)

def loft(name, size):
    hi = load(name); n0 = tri(hi.data); p = sample(hi); zs, vals = profile(p, 80, 0.5, 99.5); k = kantan(vals, 0.008, 12)
    bm = bmesh.new(); add_loft(bm, [(zs[i], vals[i][0], max(vals[i][1], vals[i][0] + 0.004), vals[i][2], max(vals[i][3], vals[i][2] + 0.004)) for i in k])
    lo = to_object(bm, 'hei'); unwrap(lo); utsusu(hi, lo, name, size, size, cage=0.03, ray=0.4)
    print('LOFT', name, [(round(float(zs[i]), 2), round(float(vals[i][1] - vals[i][0]), 3)) for i in k])
    return n0, dasu([lo], name, False)

def ami(name, size):
    hi = load(name); n0 = tri(hi.data); p = sample(hi)
    NZ = 120; zi, ze = bins(p, 2, NZ); wy = width(p, zi, NZ, 1)
    base = [r for r in runs(wy > wy.max() * 0.7) if r[0] == 0][0]; zb = ze[base[1] + 1]            # 土台：いちばん下の、厚い所
    pb = p[zi <= base[1]]; pa = p[p[:, 2] > zb + 0.004]
    x0, x1 = pa[:, 0].min(), pa[:, 0].max(); mid = pa[(pa[:, 0] > x0 + (x1 - x0) * 0.25) & (pa[:, 0] < x1 - (x1 - x0) * 0.25)]
    NR = 100; ri, re = bins(mid, 2, NR); wr = width(mid, ri, NR, 1); rails = runs(wr > wr.max() * 0.6)          # 横の管：真ん中あたりで、厚い高さ
    zlo, zhi = re[rails[0][1] + 1], re[rails[-1][0]]
    band = pa[(pa[:, 2] > zlo + 0.02) & (pa[:, 2] < zhi - 0.02)]
    NX = 240; xi, xe = bins(band, 0, NX); wx = width(band, xi, NX, 1); posts = runs(wx > wx.max() * 0.6)        # 支柱：管の間の高さで、厚い所
    posts = [posts[0], posts[-1]]
    bm = bmesh.new()
    add_box(bm, pb[:, 0].min(), pb[:, 0].max(), np.percentile(pb[:, 1], 0.5), np.percentile(pb[:, 1], 99.5), pb[:, 2].min(), zb, bottom=False)
    pc = []
    for a, b in posts:
        s = pa[(pa[:, 0] >= xe[a]) & (pa[:, 0] <= xe[b + 1])]; cx = (xe[a] + xe[b + 1]) / 2; sy = band[(xi >= a) & (xi <= b)]
        cy = (sy[:, 1].min() + sy[:, 1].max()) / 2
        add_maruhashira(bm, cx, cy, (xe[b + 1] - xe[a]) / 2 * 1.04, (sy[:, 1].max() - sy[:, 1].min()) / 2 * 1.04, zb - 0.005, s[:, 2].max()); pc.append((cx, cy))
    rc = []
    for a, b in rails:
        s = mid[(ri >= a) & (ri <= b)]; cz = (re[a] + re[b + 1]) / 2; cy = (s[:, 1].min() + s[:, 1].max()) / 2
        add_tsutsu(bm, 'x', cy, cz, (s[:, 1].max() - s[:, 1].min()) / 2 * 1.04, (re[b + 1] - re[a]) / 2 * 1.04, pc[0][0], pc[1][0], cap_a=False, cap_b=False); rc.append(cz)
    lo = to_object(bm, 'hei'); unwrap(lo); utsusu(hi, lo, name, size // 2, size // 2, cage=0.03, ray=0.3)
    net = band[(band[:, 0] > x0 + (x1 - x0) * 0.25) & (band[:, 0] < x1 - (x1 - x0) * 0.25)]; ym = float(np.median(net[:, 1]))
    pl = ita('ami', pc[0][0], pc[1][0], ym, rc[0], rc[-1])
    ww, hh = size, max(64, int(2 ** round(math.log2(size * (rc[-1] - rc[0]) / (pc[1][0] - pc[0][0])))))
    cov = utsusu(hi, pl, name + '_ami', ww, hh, alpha=True, cage=0.06, ray=0.12)
    print('AMI', name, '土台の上', round(float(zb), 3), '管', [round(float(c), 3) for c in rc], '支柱', [round(float(c[0]), 3) for c in pc], '網の厚み', round(float(net[:, 1].max() - net[:, 1].min()), 3), '網の絵', ww, hh, '埋まり', round(cov, 2))
    return n0, dasu([lo, pl], name, True)

def amimon(name, size):
    hi = load(name); n0 = tri(hi.data); p = sample(hi)
    NX = 240; xi, xe = bins(p, 0, NX); wx = width(p, xi, NX, 1); posts = runs(wx > wx.max() * 0.72)             # 両わきの柱：厚い所
    posts = [posts[0], posts[-1]]
    bm = bmesh.new(); inner = []
    for a, b in posts:
        s = p[(xi >= a) & (xi <= b)]; add_dan(bm, dan(s, maxseg=5), marui=True); inner.append((xe[a], xe[b + 1]))
    xa, xb = inner[0][1] - 0.01, inner[1][0] + 0.01                           # とびら：柱の間。わくも網も、絵にする
    leaf = p[(p[:, 0] > xa + 0.02) & (p[:, 0] < xb - 0.02)]; ym = float(np.median(leaf[:, 1])); za, zb = leaf[:, 2].min(), leaf[:, 2].max()
    # とびらのわく：絵だけだと厚みがなく、上から見ると線になった。まっすぐな所だけ六角の筒にして、絵の上に重ねる（角の丸い所・ちょうつがい・かんぬきは絵のまま）
    NL, NH = 120, 40; li, le = bins(leaf, 0, NL); lz, lze = bins(leaf, 2, NH); occ = np.zeros((NL, NH), bool); occ[li, lz] = True
    tate = sorted(sorted(runs(occ.mean(1) > 0.75), key=lambda r: r[0] - r[1])[:4]); yoko = runs(occ.mean(0) > 0.85)     # 縦のわく：上から下まで埋まっている所のうち、太い 4 本（細いのは、ちょうつがい・かんぬき）
    if len(tate) == 4 and len(yoko) >= 2:
        zc = [(lze[a] + lze[b + 1]) / 2 for a, b in (yoko[0], yoko[-1])]; xc = [(le[a] + le[b + 1]) / 2 for a, b in tate]
        r = float(np.median([(le[b + 1] - le[a]) / 2 for a, b in tate])) * 1.04; rc = r * 2.2
        for x in xc: add_tsutsu(bm, 'z', x, ym, r, r, zc[0] + rc, zc[1] - rc, n=6, cap_a=True, cap_b=True)
        for l, rr in ((xc[0], xc[1]), (xc[2], xc[3])):
            for z in zc: add_tsutsu(bm, 'x', ym, z, r, r, l + rc, rr - rc, n=6, cap_a=True, cap_b=True)
        print('AMIMON わく', '縦', [round(float(x), 3) for x in xc], '横', [round(float(z), 3) for z in zc], '太さ', round(r, 3))
    else: print('AMIMON わくを見つけられなかった（絵だけにする）', tate, yoko)
    lo = to_object(bm, 'hei'); unwrap(lo); utsusu(hi, lo, name, size // 2, size // 2, cage=0.03, ray=0.3)
    pl = ita('ami', xa, xb, ym, za, zb)
    cov = utsusu(hi, pl, name + '_ami', size, size, alpha=True, cage=0.09, ray=0.18)
    print('AMIMON', name, '柱', [(round(float(a), 3), round(float(b), 3)) for a, b in inner], 'とびら', round(float(xa), 3), round(float(xb), 3), round(float(za), 3), round(float(zb), 3), '厚み', round(float(leaf[:, 1].max() - leaf[:, 1].min()), 3), '埋まり', round(cov, 2))
    return n0, dasu([lo, pl], name, True)

HOW = {'hako': hako, 'mabiki': mabiki, 'saku': saku, 'ami': ami, 'maru': maru, 'amimon': amimon, 'loft': loft}
os.makedirs(OUT, exist_ok=True)
log = []
for name, how, n in JOBS:
    if ONLY and name not in ONLY: continue
    a, b = HOW[how](name, n)
    log.append('%s  %s  %d -> %d' % (name, how, a, b))
print('KEKKA\n' + '\n'.join(log))
