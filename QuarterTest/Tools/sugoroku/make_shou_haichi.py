# 小学期の街の「仮配置」を Blender に組み、絵に出す。
#   2026-12-17「まずは、Blenderで仮配置を行い、それをhiggsfieldでイメージ絵として見せて欲しい」
#   使い方（このフォルダで。Blender は画面なしで動かす。ウインドウは開かない）：
#     "/c/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P make_shou_haichi.py
#   元にする物：shou_machi_blend/haichi.json（街のマップ machi.html?ki=shou の、道・線路・跨線橋・踏切・駅・建物の候補の箱を、
#     ページから数字で書き出した物。書き出す式は dougu/_shou_haichi_dump.js）。街のページと同じ場所・同じ大きさ・同じ色になる
#   出来る物（shou_machi_blend/）：
#     shou_machi_haichi.blend … 仮配置。建物は 1 か所 1 つの物（名前つき。原点は敷地の真ん中の地面）なので、Blender で動かせる
#     haichi_render.png        … 名前の札なしの絵（Higgsfield へ渡す下図）
#     haichi_render_fuda.png   … 名前の札つきの絵（どの箱が何かを伝える下図）
#   向き：街のページ（three.js）は y が上・手前が +z。Blender は z が上なので、(x, y, z) → (x, -z, y) に直して置く。1 マス = 2.6
import bpy, bmesh, os, json, math, base64
from mathutils import Matrix, Vector, Quaternion

HERE = os.path.dirname(os.path.abspath(__file__))
DIR = os.path.join(HERE, 'shou_machi_blend')
D = json.load(open(os.path.join(DIR, 'haichi.json'), encoding='utf-8'))
RX = Matrix.Rotation(math.radians(90), 4, 'X')        # three.js の向き → Blender の向き

# ---- 空にする ----
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
for c in list(bpy.data.collections): bpy.data.collections.remove(c)

def coll(name):
    c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c); return c
C_MICHI, C_TATE, C_FUDA, C_CAM = coll('道と線路'), coll('建物の候補'), coll('名前の札'), coll('カメラと明かり')

# ---- 色（材質）----
def srgb(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in v] + [1]
MATS = {}
def mat(key, color='#ffffff', img=None):
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new(key); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF'); b.inputs['Roughness'].default_value = 1.0; b.inputs['Base Color'].default_value = srgb(color)
    if img:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color']); m.node_tree.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
        try: m.surface_render_method = 'BLENDED'
        except Exception: pass
    MATS[key] = m; return m
# マスの札の絵（矢印・スタート・ゴール・分かれ道）
IMG = {}
for n, (uid, url) in enumerate(D['tex'].items()):
    p = os.path.join(DIR, 'fuda_%d.png' % n); open(p, 'wb').write(base64.b64decode(url.split(',', 1)[1]))
    IMG[uid] = bpy.data.images.load(p)

# ---- 箱と板を、まとまりごとに 1 つの物にする ----
# 建物の候補：名前（n）ごと。それ以外は、色でまとまりを決める
IRO = {'#b2d494': '地面', '#e8d6b0': '道', '#9fc4cf': '跨線橋', '#c9d3d8': '跨線橋', '#b9b2a6': '線路', '#8c6f55': '線路', '#6d7075': '線路',
       '#333a44': '踏切', '#f2c200': '踏切', '#ccc7bd': '駅（仮）', '#e4e8ee': '駅（仮）', '#8a93a0': '駅（仮）'}
TATE = {'%s_%g_%g' % (t['name'], t['x'], t['z']): t for t in D['tate']}   # 駅は 11.1・9.6 のように小数なので %g（ページの書き出しと同じ字にする）
groups = {}
for m in D['mesh']:
    g = m.get('n') or ('マスの札' if m.get('tex') else IRO.get(m['c'], 'そのほか'))
    groups.setdefault(g, []).append(m)

def world(m):                                          # その箱の、Blender での置き方
    q = m['q']; s = m['s']
    S = Matrix.Diagonal((s[0], s[1], s[2] if m['t'] == 'b' else 1.0, 1.0))
    return RX @ Matrix.Translation(m['p']) @ Quaternion((q[3], q[0], q[1], q[2])).to_matrix().to_4x4() @ S

OBJ = {}
for name, lst in groups.items():
    t = TATE.get(name)
    origin = (RX @ Matrix.Translation(t['p'])) if t else Matrix.Identity(4)   # 建物の原点は、敷地の真ん中の地面
    origin = Matrix.Translation(origin.to_translation())
    me = bpy.data.meshes.new(name); ob = bpy.data.objects.new(name, me); (C_TATE if t else C_MICHI).objects.link(ob); ob.matrix_world = origin
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); inv = origin.inverted(); slot = {}
    for m in lst:
        key = m.get('tex') or m['c']
        if key not in slot:
            slot[key] = len(me.materials); me.materials.append(mat(key, m['c'], IMG.get(m.get('tex'))))
        M = inv @ world(m)
        if m['t'] == 'b': r = bmesh.ops.create_cube(bm, size=1.0, matrix=M)
        else: r = bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5, matrix=M)
        vs = set(r['verts'])
        for f in bm.faces:
            if all(v in vs for v in f.verts):
                f.material_index = slot[key]
                if m['t'] == 'p':                      # 板：絵の向きを、板の置き方から決める（左下が 0,0）
                    Mi = M.inverted()
                    for l in f.loops: c = Mi @ l.vert.co; l[uv].uv = (c.x + 0.5, c.y + 0.5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free(); OBJ[name] = ob

# ---- カメラ（街のページの「ななめから」と同じ所から。少しだけ寄せる）と明かり ----
def b(v): return Vector((v[0], -v[2], v[1]))
AT, POS = b([23.4, 0, -17.4]), b([23.4, 42, 34.4])
POS = AT + (POS - AT) * 1.14                           # 16:9 の絵に、スタートから右はしの道まで入る遠さ（はじめ 0.93 は、左の団地とスタートが切れた）
cam = bpy.data.objects.new('カメラ', bpy.data.cameras.new('カメラ')); C_CAM.objects.link(cam)
cam.location = POS; cam.rotation_euler = (AT - POS).to_track_quat('-Z', 'Y').to_euler()
cam.data.sensor_fit = 'VERTICAL'; cam.data.angle_y = math.radians(32); cam.data.clip_start = 0.5; cam.data.clip_end = 400
bpy.context.scene.camera = cam
sun = bpy.data.objects.new('日ざし', bpy.data.lights.new('日ざし', 'SUN')); C_CAM.objects.link(sun)
sun.data.energy = 2.0; sun.data.angle = math.radians(3)
sun.rotation_euler = (Vector((0, 0, 0)) - b([14, 30, 12])).to_track_quat('-Z', 'Y').to_euler()
w = bpy.data.worlds.new('空'); w.use_nodes = True; bg = w.node_tree.nodes.get('Background')
bg.inputs['Color'].default_value = srgb('#e4f1fa'); bg.inputs['Strength'].default_value = 0.55; bpy.context.scene.world = w

# ---- 名前の札（カメラの方を向く字。白い板つき）----
FONT = None
for f in ('BIZ-UDGothicB.ttc', 'YuGothB.ttc', 'msgothic.ttc', 'meiryob.ttc'):   # メイリオは、濁点・半濁点が抜けた（だがし屋 → たかし屋）ので後ろへ
    p = os.path.join('C:/Windows/Fonts', f)
    if os.path.exists(p):
        try: FONT = bpy.data.fonts.load(p); break
        except Exception: pass
M_JI, M_ITA = mat('札の字', '#1c1f26'), mat('札の板', '#ffffff')
for m in (M_JI, M_ITA):                                # 札は、明かりに関係なく同じ色で出す
    nt = m.node_tree; bs = nt.nodes.get('Principled BSDF'); bs.inputs['Emission Color'].default_value = bs.inputs['Base Color'].default_value; bs.inputs['Emission Strength'].default_value = 1.0
def fuda(text, pos, size):
    cu = bpy.data.curves.new(text, 'FONT'); cu.body = text; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.size = size
    if FONT: cu.font = FONT
    o = bpy.data.objects.new('札_' + text, cu); C_FUDA.objects.link(o); o.location = pos; o.rotation_euler = cam.rotation_euler; o.data.materials.append(M_JI)
    bpy.context.view_layer.update()
    wd, ht = o.dimensions.x + size * 0.7, size * 1.5
    me = bpy.data.meshes.new('板'); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5, matrix=Matrix.Diagonal((wd, ht, 1, 1))); bm.to_mesh(me); bm.free()
    p = bpy.data.objects.new('札の板_' + text, me); C_FUDA.objects.link(p); p.parent = o; p.location = (0, 0, -0.03); me.materials.append(M_ITA)
for t in D['tate']:
    if t['key'] in ('chuusha4', 'sentou_shiki', 'ki'): continue   # つないだ駐車場の 2 つめと、銭湯の敷地は札を付けない（ページの nofuda と同じ。2026-12-17）
    lw = t['lot'][0]; p = t['p']
    y = t['h'] + 0.95 + (1.0 if (lw == 1 and t['x'] % 2) else 0)
    fuda(t['name'], b([p[0], y, p[2]]), 0.7 if lw == 1 and t['key'] != 'eki' else 0.9)
# fuda('駅', b([11.1 * 2.6, 4.2, -9.5 * 2.6]), 0.85)   ← 駅は、建物の 1 つとして書き出すようにしたので、上の for で札が付く（2026-12-17）
fuda('跨線橋', b([8.5 * 2.6, 5.0, -6 * 2.6]), 0.75)
fuda('踏切', b([10 * 2.6, 3.6, 0]), 0.75)

# ---- 絵に出す ----
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1920, 1080, 100
sc.view_settings.view_transform = 'Standard'
sc.render.image_settings.file_format = 'PNG'
def render(path):
    sc.render.filepath = path
    for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT', 'CYCLES'):
        try:
            sc.render.engine = eng
            if eng == 'CYCLES': sc.cycles.samples = 48; sc.cycles.use_denoising = True
            bpy.ops.render.render(write_still=True)
            if os.path.exists(path): print('RENDER', eng, path); return
        except Exception as e: print('RENDER NG', eng, e)
for p in (os.path.join(DIR, 'haichi_render.png'), os.path.join(DIR, 'haichi_render_fuda.png')):
    if os.path.exists(p): os.remove(p)                 # 自分が前に出した絵だけを作り直す
C_FUDA.hide_render = True;  render(os.path.join(DIR, 'haichi_render.png'))
C_FUDA.hide_render = False; render(os.path.join(DIR, 'haichi_render_fuda.png'))

bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(DIR, 'shou_machi_haichi.blend'))
print('DONE objects', len(bpy.data.objects), 'tate', len([o for o in C_TATE.objects]), 'font', FONT.name if FONT else None)
