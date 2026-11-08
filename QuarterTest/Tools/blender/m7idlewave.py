# -*- coding: utf-8 -*-
"""Meshy で骨入れしたキャラ（T ポーズ）に、計算で「待機（Idle）」と「手を振る（Wave）」の 2 本を足す。形・絵・ほかの動きはそのまま。
   Meshy-7 の幼稚園の元気少女（2026年9月29日）。Meshy の骨入れには歩き・走りしか付かず、待機が無い。
   順番が来た時の合図は、はじめ「首をかしげて腕をまっすぐ上げる」挙手を試した（肩は折れなかった）が、
   ユーザーの判断で「手を振る」にした（腕を斜め前へ伸ばす挙手は敬礼のように見えるおそれがある）。
   骨の向きは世界の座標（Blender：z が上、キャラは −y を向く、キャラの右が −x）で指定し、親から順に向けて、全部の骨にキーを付ける
   （キーの無い骨があると、ほかの動きの姿勢が混ざるため）。
   待機：上腕は真下から外へ ARM_OUT 度・前へ 5 度、前腕はさらに 4 度外・10 度前（ひじを軽く曲げる）。息に合わせて胸・肩・頭が少し動く（3 秒で 1 回）
   手を振る（ユーザーが見せた絵の形。右手）：右の上腕は体の横に下ろしたまま（外へ UA_OUT 度・前へ UA_FWD 度）、ひじを曲げて前腕を立て
   （真上から外へ FO_OUT 度・前へ 10 度）、顔の横で手を前後の軸まわりに ±WAVE 度で小さく左右に振る（2 秒で 3 往復）。首は反対側へ TILT 度
   はじめは右肩をすくめて上腕ごと斜め上へ上げる形（真上から外へ 55 度）にしたが、「手を振る角度は絵のようにして欲しい」と言われた
   実行: blender -b --factory-startup -P m7idlewave.py -- 入力.glb 出力.glb [ARM_OUT 16] [UA_OUT 12] [WAVE 15] [UA_FWD 20] [TILT 4] [FO_OUT 20]"""
import bpy, sys, math
from mathutils import Vector, Matrix, Quaternion
a = sys.argv[sys.argv.index("--")+1:]; SRC, OUT = a[0], a[1]
ARM_OUT = float(a[2]) if len(a) > 2 else 16.0
# 前の形（腕ごと斜め上）の値：UP_OUT 55（38 では手が髪に重なり敬礼のようにも見えた）・WAVE 30・SHRUG 15・TILT 10・FO_OUT 35
UA_OUT = float(a[3]) if len(a) > 3 else 12.0    # 振る側の上腕：真下から外へ
WAVE = float(a[4]) if len(a) > 4 else 15.0
UA_FWD = float(a[5]) if len(a) > 5 else 20.0    # 振る側の上腕：前へ
TILT = float(a[6]) if len(a) > 6 else 4.0
FO_OUT = float(a[7]) if len(a) > 7 else 20.0    # 振る前腕の真ん中の向き（真上から外へ）。10 度では手がほほに近く、髪に重なるコマがあった
FPS = 24
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC)
sc = bpy.context.scene; sc.render.fps = FPS
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
if not arm.animation_data: arm.animation_data_create()
arm.animation_data.action = None
print("IW 元の動き", [t.name for t in arm.animation_data.nla_tracks])
for t in arm.animation_data.nla_tracks: t.mute = True        # 作る間は元の動きを止める（書き出しの前に戻す）
M = arm.matrix_world; Mi = M.inverted(); PB = arm.pose.bones
def upd(): bpy.context.view_layer.update()
def rot_about(n, axis, deg):
    pb = PB[n]; W = M @ pb.matrix; T = W.to_translation()
    q = Quaternion(Vector(axis).normalized(), math.radians(deg))
    pb.matrix = Mi @ (Matrix.Translation(T) @ q.to_matrix().to_4x4() @ Matrix.Translation(-T) @ W); upd()
def aim(n, d):
    pb = PB[n]; h = M @ pb.head; t = M @ pb.tail
    q = (t - h).normalized().rotation_difference(Vector(d).normalized())
    W = M @ pb.matrix; T = W.to_translation()
    pb.matrix = Mi @ (Matrix.Translation(T) @ q.to_matrix().to_4x4() @ Matrix.Translation(-T) @ W); upd()
def dirv(out_deg, fwd_deg, side, up=False):
    # 真下（up=True なら真上）から、外へ out_deg・前へ fwd_deg 傾けた向き。side: 右 −1・左 +1（キャラの右は −x）
    o, f = math.radians(out_deg), math.radians(fwd_deg)
    v = Vector((side * math.sin(o), -math.sin(f), (1 if up else -1) * math.cos(o) * math.cos(f)))
    return v.normalized()
FWD = (0, 1, 0)       # 前後の軸（y）：この軸まわりに回すと、上向きのものがキャラの左（+x）へ倒れる
SIDE = (1, 0, 0)      # 左右の軸（x）：この軸まわりに回すと、上向きのものが前（−y）へ倒れる… 符号は下で確かめて使う
def base_pose(t, period):
    # 待機の姿勢（t 秒目）。息：胸を前後に ±1.2 度、肩を ±1.5 度すくめ、頭を左右に ±1.5 度（ゆっくり）
    for pb in PB: pb.matrix_basis = Matrix.Identity(4)
    upd()
    br = math.sin(2 * math.pi * t / period)
    rot_about('Spine01', SIDE, -1.2 * br)
    rot_about('LeftShoulder', FWD, -1.5 * (0.5 + 0.5 * br)); rot_about('RightShoulder', FWD, 1.5 * (0.5 + 0.5 * br))
    rot_about('Head', FWD, 1.5 * math.sin(2 * math.pi * t / (period * 2)))
    for s, sd in (('Left', 1), ('Right', -1)):
        aim(s + 'Arm', dirv(ARM_OUT, 5, sd)); aim(s + 'ForeArm', dirv(ARM_OUT + 4, 10, sd)); aim(s + 'Hand', dirv(ARM_OUT + 4, 12, sd))
def wave_pose(t, period):
    base_pose(t, 3.0)
    rot_about('neck', FWD, TILT * 0.4); rot_about('Head', FWD, TILT * 0.6)   # 首を少し反対側へ
    aim('RightArm', dirv(UA_OUT, UA_FWD, -1))       # 上腕は体の横に下ろしたまま、少し前へ
    sw = math.sin(2 * math.pi * 3 * t / period)     # 2 秒で 3 往復
    fo = dirv(FO_OUT, 10, -1, up=True)              # ひじを曲げて前腕を立てる
    fo = Quaternion(Vector(FWD), math.radians(WAVE * sw)) @ fo
    aim('RightForeArm', fo); aim('RightHand', fo)
def bake(name, frames, fn):
    act = bpy.data.actions.new(name); act.use_fake_user = True
    arm.animation_data.action = act
    if hasattr(arm.animation_data, 'action_slot') and arm.animation_data.action_slot is None and len(act.slots):
        arm.animation_data.action_slot = act.slots[0]
    prev = {}
    for f in range(frames + 1):
        fn(f / FPS)
        for pb in PB:
            pb.rotation_mode = 'QUATERNION'
            q = pb.matrix_basis.to_quaternion()
            if pb.name in prev and prev[pb.name].dot(q) < 0: q = -q
            prev[pb.name] = q.copy()
            pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=f, group=pb.name)
            if pb.name == 'Hips': pb.location = pb.matrix_basis.to_translation(); pb.keyframe_insert('location', frame=f, group=pb.name)
    arm.animation_data.action = None
    tr = arm.animation_data.nla_tracks.new(); tr.name = name; st = tr.strips.new(name, 0, act); st.name = name
    if hasattr(st, 'action_slot') and st.action_slot is None and len(act.slots): st.action_slot = act.slots[0]
    tr.mute = True
    print("IW %s を作った（%d コマ・%.2f 秒）" % (name, frames, frames / FPS))
# 向きの符号の確かめ：SIDE まわりに正で回すと、上向きのものが前（−y）へ倒れるか
v = Quaternion(Vector(SIDE), math.radians(10)) @ Vector((0, 0, 1))
if v.y > 0: SIDE = (-1, 0, 0)
v = Quaternion(Vector(FWD), math.radians(10)) @ Vector((0, 0, 1))
print("IW 確かめ：前後の軸で +10 度回すと上向きは x %+.2f（+ならキャラの左へ）" % v.x)
bake('Idle', 72, lambda t: base_pose(t, 3.0))
bake('Wave', 48, lambda t: wave_pose(t, 2.0))
for t in arm.animation_data.nla_tracks: t.mute = False
for pb in PB: pb.matrix_basis = Matrix.Identity(4)
upd()
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_skins=True, export_yup=True)
print("IW 書き出し", OUT)
