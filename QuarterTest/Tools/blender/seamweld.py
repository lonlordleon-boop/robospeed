# -*- coding: utf-8 -*-
"""絵の切れ目で同じ位置にある頂点（glTF では UV ごとに頂点が分かれる）の重みをそろえる。形・絵・骨・動きはそのまま、重みだけ。
   秀才少女（小学生編、2026年9月28日）：longhair.py が面の色で頂点ごとに重みを変えるので、切れ目の片方だけ腕の重みが外れた頂点ができた。
   apose_sym.py で腕を下ろす姿勢を形に焼き込むと、同じ位置の 2 つの頂点が別々に動いて離れ、すき間になった
   （片側にしか面の無い辺が 62 → 196 本。右肩の肩ひもの三角のすき間＝「スカートの肩紐が切れてる」）。
   → 腕を下ろす前に、同じ位置の頂点の組のうち、まわりの面がどれも髪でない（面の真ん中の色の明るさ ≥ 0.5）組の重みを、組の平均にする。
     髪の付いた組は longhair.py・hairsplit.py がわざと分けているので触らない
   --headhair：髪を暗さではなく頭の重み（0.5 以上）で見分ける（金髪で服が黒いキャラ）
   実行: blender -b --factory-startup -P seamweld.py -- 入力.glb 出力.glb [--diff 0.01] [--headhair]"""
import bpy, sys, numpy as np
a = sys.argv[sys.argv.index("--")+1:]
DIFF = 0.01
if '--diff' in a: i = a.index('--diff'); DIFF = float(a[i+1]); a = a[:i] + a[i+2:]
# --headhair：髪を色（暗い面）ではなく重みで見分ける（組のどれかの頂点に頭の重み 0.5 以上 → 髪として触らない）。
#   ギャル少女（小学生編）は金髪で、トップスが黒。暗さで見分けると黒い服の切れ目がすべて「髪」になり、そろえられない
HEADHAIR = '--headhair' in a
if HEADHAIR: a.remove('--headhair')
SRC, OUT = a[0], a[1]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC); bpy.context.view_layer.update()
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
me = next(o for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('Icosphere')); m = me.data
img = next(n.image for n in me.active_material.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image)
W_, H_ = img.size; px = np.array(img.pixels[:], np.float32).reshape(H_, W_, 4); uvl = m.uv_layers.active.data
dark = set()
vfaces = {}
for p in m.polygons:
    uv = np.mean([uvl[li].uv[:] for li in p.loop_indices], 0)
    if px[int(np.clip(uv[1], 0, .9999) * H_), int(np.clip(uv[0], 0, .9999) * W_), :3].max() < 0.5: dark.add(p.index)
    for v in p.vertices: vfaces.setdefault(v, []).append(p.index)
grp = {}
for v in m.vertices: grp.setdefault(tuple(np.round(tuple(v.co), 5)), []).append(v.index)
gi = {g.index: g.name for g in me.vertex_groups}
def wd(i): return {g.group: g.weight for g in m.vertices[i].groups if g.weight > 0}
ndiff = 0; nfix = 0; nhair = 0
for ids in grp.values():
    if len(ids) < 2: continue
    ws = [wd(i) for i in ids]; keys = set().union(*ws)
    if max(max(abs(w.get(k, 0) - ws[0].get(k, 0)) for k in keys) for w in ws) <= DIFF: continue
    ndiff += 1
    if HEADHAIR:
        hidx = next((g.index for g in me.vertex_groups if g.name == 'Head'), None)
        if any(w.get(hidx, 0) >= 0.5 for w in ws): nhair += 1; continue
    elif any(f in dark for i in ids for f in vfaces.get(i, [])): nhair += 1; continue
    avg = {k: sum(w.get(k, 0) for w in ws) / len(ws) for k in keys}; s = sum(avg.values())
    for i in ids:
        for k in keys:
            vg = me.vertex_groups[gi[k]]
            if avg[k] / s > 1e-4: vg.add([i], avg[k] / s, 'REPLACE')
            else: vg.remove([i])
    nfix += 1
print("SW 重みが違う同じ位置の組 %d（そろえた %d・髪が付いていて触らない %d）" % (ndiff, nfix, nhair))

bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animations=False, export_skins=True, export_yup=True)
print("SW 書き出し", OUT)
