# -*- coding: utf-8 -*-
"""貼り直し（Meshy）で絵が崩れた所を、生成直後の絵を手がかりに直す。形・骨・重み・動きはそのまま、絵だけ。
   秀才少女（小学生編、2026年9月28日）：生成直後と今のモデルは面の UV が全部同じ（絵の画素が同じ場所を指す）。
   画素ごとに比べると、前髪の房の上に貼り直しが額の肌色と線（眉毛がつながったように見えた）を描き、
   右ほおには生成直後は肌だった所に黒い線を描いていた。
   箱（今のモデルの素の姿勢の座標、x0,x1,y0,y1,z0,z1。; でいくつでも）の中に面の真ん中がある面の画素だけを見る。
     hair : 生成直後が黒い髪（明るさ < DARK）で、今がそれより LIFT 以上明るい画素、または今が青い画素 → 生成直後の画素をそのまま写す
            （塗ったあと texpad.py をかける。かけないと面の縁に白い細い線が残った）
     skin : 生成直後が肌（明るさ > 0.6・鮮やかさ < 0.35）で、今が黒い（明るさ < SDARK、--sdark 0.3）画素 → 同じ箱の面の、印の無い肌の画素の中央値の色
     blue : 今が青い画素（b − r > 0.08）→ 生成直後の画素を写す（前髪のまん中の紺色。生成直後は額の肌）
     spot : 箱の中の明るさの中央値より SPOT（--spot 0.85）倍以上暗い画素か、青みが中央値より SPOTC（--spotc 0.04）以上少ない画素 → 箱の中のほかの画素の中央値の色（袖のしみ。箱はしみのまわりに小さく）
     cloth: 服の色の系統（青／暖色）が生成直後と今で入れ替わった画素 → 箱の中の、生成直後と今で同じ系統の画素の中央値の色（肩ひもの青い三角・袖のしみ）
     white: 生成直後が肌で、今が白い（明るさ > 0.8・鮮やかさ < 0.08）画素 → skin と同じく、箱の中の肌の中央値の色（脚の白いすじ）
   --check 絵.png で、塗る画素を赤にした絵を書く（塗らない）。zoom3dtex.py に渡して描いて見る
   出力の PNG は swaptex.py で glb に差し替える
   実行: blender -b --factory-startup -P rawrestore.py -- 今.glb 生成直後.glb 出力.png hair|skin|white|cloth|spot|blue "箱;箱" [--dark 0.25] [--lift 0.2] [--check 絵.png] [--base 今の絵.png]"""
import bpy, sys, numpy as np
a = sys.argv[sys.argv.index("--")+1:]
def opt(name, default):
    global a
    if name in a: i = a.index(name); v = a[i+1]; a = a[:i] + a[i+2:]; return v
    return default
SPOT = float(opt('--spot', 0.85)); SPOTC = float(opt('--spotc', 0.04)); SDARK = float(opt("--sdark", 0.3)); DARK = float(opt("--dark", 0.25)); LIFT = float(opt('--lift', 0.2)); CHECK = opt('--check', None); BASE = opt('--base', None)
CUR, RAW, OUT, MODE = a[0], a[1], a[2], a[3]; BOXES = [[float(v) for v in b.split(',')] for b in a[4].split(';')]
def load(f, rest):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f); bpy.context.view_layer.update()
    ar = next((o for o in bpy.data.objects if o.type == 'ARMATURE'), None)
    if rest and ar:
        if ar.animation_data:
            for t in list(ar.animation_data.nla_tracks): t.mute = True
            ar.animation_data.action = None
        for pb in ar.pose.bones: pb.matrix_basis.identity()
        bpy.context.view_layer.update()
    me = next(o for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('Icosphere'))
    im = next(n.image for n in me.active_material.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image)
    W, H = im.size; px = np.array(im.pixels[:], np.float32).reshape(H, W, 4)
    return me, px
rme, rpx = load(RAW, False)
ruv = sorted(tuple(np.round(np.mean([rme.data.uv_layers.active.data[li].uv[:] for li in p.loop_indices], 0), 6)) for p in rme.data.polygons)
me, px = load(CUR, True); m = me.data; uvl = m.uv_layers.active.data
if BASE:
    bi = bpy.data.images.load(BASE); px = np.array(bi.pixels[:], np.float32).reshape(bi.size[1], bi.size[0], 4)
H_, W_ = px.shape[:2]
cuv = sorted(tuple(np.round(np.mean([uvl[li].uv[:] for li in p.loop_indices], 0), 6)) for p in m.polygons)
if ruv != cuv or rpx.shape != px.shape: raise SystemExit("RR 止めた：生成直後と今で UV か絵の大きさが違う")
print("RR UV は同じ")
dg = bpy.context.evaluated_depsgraph_get(); em = me.evaluated_get(dg).to_mesh()
cen = np.array([tuple(me.matrix_world @ p.center) for p in em.polygons])
inb = np.zeros(len(cen), bool)
for x0, x1, y0, y1, z0, z1 in BOXES:
    inb |= (cen[:, 0] >= x0) & (cen[:, 0] <= x1) & (cen[:, 1] >= y0) & (cen[:, 1] <= y1) & (cen[:, 2] >= z0) & (cen[:, 2] <= z1)
region = np.zeros((H_, W_), bool)
for fi in np.where(inb)[0]:
    p = m.polygons[fi]; uv = np.array([uvl[li].uv[:] for li in p.loop_indices]) * [W_, H_]
    x0, y0 = np.floor(uv.min(0)).astype(int); x1, y1 = np.ceil(uv.max(0)).astype(int)
    x0 = max(x0, 0); y0 = max(y0, 0); x1 = min(x1, W_ - 1); y1 = min(y1, H_ - 1)
    if x1 < x0 or y1 < y0: continue
    xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
    for k in range(1, len(uv) - 1):
        (ax, ay), (bx, by), (cx, cy) = uv[0], uv[k], uv[k+1]; dd = (by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
        if abs(dd) < 1e-12: continue
        l1 = ((by-cy)*(xs-cx)+(cx-bx)*(ys-cy))/dd; l2 = ((cy-ay)*(xs-cx)+(ax-cx)*(ys-cy))/dd
        region[y0:y1+1, x0:x1+1] |= (l1 >= -0.02) & (l2 >= -0.02) & (1-l1-l2 >= -0.02)
print("RR 箱の中の面", int(inb.sum()), "画素", int(region.sum()))
rv = rpx[..., :3].max(-1); cv = px[..., :3].max(-1); rs = (rv - rpx[..., :3].min(-1)) / np.maximum(rv, 1e-4)
if MODE == 'hair':
    # 今が青い（前髪のまん中に貼り直しが紺色を描いた。明るさの差が小さい所もある）画素も入れる
    blue = (px[..., 2] - px[..., 0] > 0.08) & (rv < DARK + 0.1)
    tgt = region & (((rv < DARK) & (cv > rv + LIFT)) | blue)
elif MODE == 'white':
    # 脚のすねの内側の白いすじ：生成直後は肌（鮮やかさ 0.08〜0.4）、今は白（明るさ > 0.8・鮮やかさ < 0.08）。legpaint.py は面の真ん中の色で選ぶので、
    # 面の一部だけにかかったすじ（秀才少女の左右のすね）は選べなかった
    cs_ = (cv - px[..., :3].min(-1)) / np.maximum(cv, 1e-4)
    tgt = region & (rv > 0.6) & (rs > 0.08) & (rs < 0.4) & (cv > 0.8) & (cs_ < 0.08)
elif MODE == 'blue':
    # 前髪のまん中の紺色（「眉毛繋がってそう」）：生成直後は額の肌で、前髪の先の間に紺色が描かれ、左右の前髪の先を横につないでいた
    tgt = region & (px[..., 2] - px[..., 0] > 0.08)
elif MODE == 'spot':
    # 服のしみ（秀才少女の右肩の袖の茶色の点）：箱の中の画素の明るさの中央値より SPOT 倍以上暗い画素。箱はしみのまわりに小さく置く
    L = px[..., :3] @ np.array([0.299, 0.587, 0.114], np.float32)
    # まわりの茶色いにじみも入れる：青み（b − r）が箱の中の中央値より SPOTC 以上少ない画素
    br = px[..., 2] - px[..., 0]
    tgt = region & ((L < np.median(L[region]) * SPOT) | (br < np.median(br[region]) - SPOTC))
elif MODE == 'cloth':
    # 服の色の系統（青＝b が r より 0.08 以上大きい／暖色＝r が b より 0.08 以上大きい）が生成直後と今で入れ替わった画素。
    # 秀才少女の右肩：肩ひも（カーキ）に青い三角（「肩紐が切れてる」）、袖（水色）に茶色のしみ
    rb = rpx[..., 2] - rpx[..., 0]; cb = px[..., 2] - px[..., 0]
    rblue = rb > 0.08; rwarm = rb < -0.08; cblue = cb > 0.08; cwarm = cb < -0.08
    tgt = region & ((rblue & cwarm) | (rwarm & cblue))
else:
    tgt = region & (rv > 0.6) & (rs < 0.35) & (cv < SDARK)
print("RR 塗る画素", int(tgt.sum()))
res = px.copy()
if CHECK:
    res[tgt, :3] = (1, 0, 0); OUTP = CHECK
elif MODE in ('hair', 'blue'):
    res[tgt, :3] = rpx[tgt, :3]; OUTP = OUT   # 生成直後の画素をそのまま写す（hair は黒い髪、blue は額の肌か髪）
elif MODE == 'spot':
    ok = region & ~tgt; col = np.median(px[ok, :3], 0); res[tgt, :3] = col; OUTP = OUT; print("RR しみの色", np.round(col, 3))
elif MODE == 'cloth':
    # 生成直後が青だった画素は、箱の中の「生成直後も今も青」の画素の中央値、暖色も同じ
    for rc_, cc_ in ((rblue, cblue), (rwarm, cwarm)):
        t = tgt & rc_; ok = region & rc_ & cc_ & ~tgt
        if t.any() and ok.any():
            col = np.median(px[ok, :3], 0); res[t, :3] = col; print("RR 色", np.round(col, 3), "画素", int(t.sum()))
    OUTP = OUT
else:
    cs = px[..., :3]; cmx = cs.max(-1); csat = (cmx - cs.min(-1)) / np.maximum(cmx, 1e-4)
    skin = region & ~tgt & (cmx > 0.7) & (csat < 0.35) & ((csat > 0.08) if MODE == 'white' else True)
    col = np.median(cs[skin], 0); print("RR 肌の色", np.round(col, 3), "（肌の画素", int(skin.sum()), "）")
    res[tgt, :3] = col; OUTP = OUT
im = bpy.data.images.new("o", W_, H_, alpha=True); im.pixels = res.ravel(); im.filepath_raw = OUTP; im.file_format = 'PNG'; im.save(); print("RR 書き出し", OUTP)
