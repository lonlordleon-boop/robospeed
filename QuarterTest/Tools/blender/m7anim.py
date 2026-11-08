# -*- coding: utf-8 -*-
"""Meshy で骨入れした本体と、Meshy の動き（歩き・走り・スキップなど、1 本ずつ別の glb）を 1 つの glb にまとめ、次を直す。
   Meshy-7 の幼稚園の元気少女（2026年9月29日）で、「昔あった同じ問題が起こってるね、腕の角度が大きすぎるのと、顔が腕に引っ張られてる」
   「足もクロスしてるのを直して欲しい」と言われた（手順書 19 章の小学生の元気少女と同じ症状）。
   1) 顔・髪の頂点から腕・肩の骨の重みを外す（T ポーズで骨を入れると、腕の近くの髪と顔に腕の重みが少し入る。
      腕だけ動かすと顔の前の頂点が最大 4.4cm 引っ張られた）。
      首の関節より上で、腕の重みが WARM 未満の頂点（腕そのものではない頂点）と、頭の重みが HMIN 以上の頂点（肩に乗る髪の毛先）から、腕・肩の重みを外して割り直す
   2) 上腕の上がりすぎを抑える：真下（世界の −z）から測った角度 θ が AMAX を超えたら θ' = AMAX + (θ − AMAX) × AK
      （走り・スキップで 115〜126 度＝肩より上まで振り上げていた）
   3) ひじの曲がりすぎを抑える：曲がり b が EMAX を超えたら b' = EMAX + (b − EMAX) × EK（走りで 114 度まで折れていた）
   4) 足が体の真ん中を越えないようにする：腰の真ん中から見た足首の左右の位置（外が＋）が FMIN より内側なら、
      太ももを外へ回して FMIN に戻す（スキップで左の足首が真ん中を 1cm 越えていた）
   5) 腕の横への開きを抑える：肩から手首までの向きが体の縦の面（前後と上下）から横へ出る角度が LMAX を超えたら LMAX + (超えた分) × LK にする。
      上腕を肩のまわりに回して体へ寄せる（ひじの曲がりはそのまま）。このモデルは素の姿勢でひじが 24 度曲がって前腕が水平で、
      上腕の上がり（2）を抑えただけでは手首が肩の高さに残り、スキップで飛行機のような横に広げた腕のままだった。
      測ると Meshy の歩き 32〜59 度・走り 25〜64 度・スキップ 45〜75 度（小学生の元気少女の子どもの歩きは 7〜14 度・待機 17〜20 度）
   6) 腕全体の振り上げを抑える：肩→手首の向きが真下から WMAX を超えたら WMAX + (超えた分) × WK にする（スキップで前後へ肩の高さまで振り上げていた）
   2〜6 は動きの全コマ（整数のコマ）で、元の姿勢から直した姿勢を計算し、その骨の回転のキーを付け直す。ほかの骨はそのまま
   実行: blender -b --factory-startup -P m7anim.py -- 本体.glb 出力.glb 名前=動き.glb [名前=動き.glb …]
         [--amax 70] [--ak 0.3] [--emax 75] [--ek 0.35] [--fmin 0.035] [--warm 0.5] [--lmax 25] [--lk 0.3] [--wmax 55] [--wk 0.3] [--hmin 0.15]"""
import bpy, sys, math, numpy as np
from mathutils import Vector, Matrix, Quaternion
a = sys.argv[sys.argv.index("--")+1:]
def opt(k, d):
    global a
    if k in a: i = a.index(k); v = float(a[i+1]); a = a[:i] + a[i+2:]; return v
    return d
AMAX, AK = opt('--amax', 70.0), opt('--ak', 0.3)
EMAX, EK = opt('--emax', 75.0), opt('--ek', 0.35)
FMIN, WARM = opt('--fmin', 0.035), opt('--warm', 0.5)
LMAX, LK = opt('--lmax', 25.0), opt('--lk', 0.3)
HMIN = opt('--hmin', 0.15)
WMAX, WK = opt('--wmax', 55.0), opt('--wk', 0.3)
SRC, OUT = a[0], a[1]; CLIPS = [x.split('=', 1) for x in a[2:]]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); me = next(o for o in bpy.data.objects if o.type == 'MESH')
keep_objs = set(bpy.data.objects)
if arm.animation_data:
    for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
    arm.animation_data.action = None
else: arm.animation_data_create()
# 動きのファイルから動きだけを取り、読み込んだ物は消す
acts = []
for nm, fn in CLIPS:
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=fn)
    new = [o for o in bpy.data.objects if o not in before]
    ar2 = next(o for o in new if o.type == 'ARMATURE'); act = ar2.animation_data.action
    if act is None and ar2.animation_data.nla_tracks: act = ar2.animation_data.nla_tracks[0].strips[0].action
    act.name = nm; act.use_fake_user = True; acts.append((nm, act))
    for o in new: bpy.data.objects.remove(o, do_unlink=True)
print("MA 動き", [(n, tuple(round(x, 1) for x in ac.frame_range)) for n, ac in acts])
# 1) 顔・髪から腕の重み
gi = {g.index: g.name for g in me.vertex_groups}
ARMS = {g.index for g in me.vertex_groups if any(g.name == s + b for s in ('Left', 'Right') for b in ('Shoulder', 'Arm', 'ForeArm', 'Hand'))}
HEAD = me.vertex_groups['Head']
neckz = (arm.matrix_world @ arm.data.bones['neck'].head_local).z
n1 = 0
for v in me.data.vertices:
    if (me.matrix_world @ v.co).z <= neckz: continue
    aw = sum(e.weight for e in v.groups if e.group in ARMS)
    hw = sum(e.weight for e in v.groups if gi[e.group] in ('Head', 'head_end', 'headfront'))
    # 頭の重みが HMIN 以上の頂点は、腕の重みが多くても外す。秀才少女（ボブ）は右肩の前に乗る毛先に腕 0.73・頭 0.23 が付いていて、
    # 腕の重み WARM 未満の決まりから漏れ、歩くと毛先が 4.8cm 引っ張られた
    if aw <= 0 or (aw >= WARM and hw < HMIN): continue
    for g in [e.group for e in v.groups if e.group in ARMS]: me.vertex_groups[g].remove([v.index])
    tot = sum(e.weight for e in v.groups)
    if tot < 1e-6: HEAD.add([v.index], 1.0, 'REPLACE')
    else:
        for e in v.groups: e.weight /= tot
    n1 += 1
print("MA 1) 首より上で腕の重みを外した頂点 %d" % n1)
# 2〜4) 動きの直し
M = arm.matrix_world; Mi = M.inverted(); PB = arm.pose.bones
def wmat(n): return M @ PB[n].matrix
def wpos(n, tail=False): return M @ (PB[n].tail if tail else PB[n].head)
def rot_world(n, q):
    # 骨 n を、世界で q だけ回した姿勢の「ローカルの回転」を返す（位置は根元のまま）
    W = wmat(n); R = q.to_matrix().to_4x4()
    T = Matrix.Translation(W.to_translation())
    W2 = T @ R @ Matrix.Translation(-W.to_translation()) @ W
    L = arm.convert_space(pose_bone=PB[n], matrix=Mi @ W2, from_space='POSE', to_space='LOCAL')
    return L.to_quaternion()
DOWN = Vector((0, 0, -1))
for nm, act in acts:
    arm.animation_data.action = act
    # 別の骨組みから持ってきた動きは「スロット」が付かず、そのままでは骨が動かない（Blender 5）。最初のスロットを付ける
    if getattr(arm.animation_data, 'action_slot', 1) is None and len(act.slots): arm.animation_data.action_slot = act.slots[0]
    f0, f1 = act.frame_range; frames = list(range(int(math.ceil(f0)), int(math.floor(f1)) + 1))
    newq = {}; stat = {'arm': 0, 'elbow': 0, 'foot': 0, 'lat': 0}; worst = [0, 0, 0, 0]
    for f in frames:
        bpy.context.scene.frame_set(f)
        for s, sg in (('Left', 1), ('Right', -1)):
            # 4) 足（太もも）：先に直す（腕とは別の骨）
            lat = wpos('LeftUpLeg') - wpos('RightUpLeg'); lat.z = 0; lat.normalize(); c = (wpos('LeftUpLeg') + wpos('RightUpLeg')) / 2
            d = (wpos(s + 'Foot') - c).dot(lat) * sg
            if d < FMIN:
                hip = wpos(s + 'UpLeg'); L = (wpos(s + 'Foot') - hip).length
                fwd = Vector((0, 0, 1)).cross(lat).normalized()          # 左右の軸と上向きに直交（前後の軸）
                ang = math.atan2(FMIN - d, L) * sg                        # 左は +x へ、右は −x へ
                q = Quaternion(fwd, -ang)
                # 回す向きの確かめ：足首が外へ動く向きを選ぶ
                t = (hip + q @ (wpos(s + 'Foot') - hip) - c).dot(lat) * sg
                if t < d: q = Quaternion(fwd, ang)
                newq[(s + 'UpLeg', f)] = rot_world(s + 'UpLeg', q); stat['foot'] += 1; worst[2] = max(worst[2], (FMIN - d) * 100)
            # 2) 上腕
            u = (wpos(s + 'Arm', True) - wpos(s + 'Arm')).normalized(); th = math.degrees(u.angle(DOWN))
            qa = Quaternion()
            if th > AMAX:
                th2 = AMAX + (th - AMAX) * AK; ax = u.cross(DOWN)
                if ax.length > 1e-6:
                    qa = Quaternion(ax.normalized(), math.radians(th - th2))
                    newq[(s + 'Arm', f)] = rot_world(s + 'Arm', qa); stat['arm'] += 1; worst[0] = max(worst[0], th - th2)
            # 3) ひじ（上腕を回した後の向きで測る）
            u2 = qa @ u; fo = qa @ (wpos(s + 'ForeArm', True) - wpos(s + 'ForeArm')).normalized()
            b = math.degrees(u2.angle(fo)); qe = Quaternion()
            if b > EMAX:
                b2 = EMAX + (b - EMAX) * EK; ax = fo.cross(u2)
                if ax.length > 1e-6:
                    qe = Quaternion(ax.normalized(), math.radians(b - b2))
                    # 前腕の世界の姿勢は「上腕を回した分 qa」も受けるので、qe を足した姿勢をローカルへ直す
                    W = wmat(s + 'ForeArm'); P0 = W.to_translation(); Ps = wpos(s + 'Arm')
                    W1 = Matrix.Translation(Ps) @ qa.to_matrix().to_4x4() @ Matrix.Translation(-Ps) @ W
                    P1 = W1.to_translation()
                    W2 = Matrix.Translation(P1) @ qe.to_matrix().to_4x4() @ Matrix.Translation(-P1) @ W1
                    # 親（上腕）の直した後の世界の姿勢で、ローカルの回転を出す
                    WA = wmat(s + 'Arm'); WA2 = Matrix.Translation(Ps) @ qa.to_matrix().to_4x4() @ Matrix.Translation(-Ps) @ WA
                    rest_rel = (arm.data.bones[s + 'Arm'].matrix_local.inverted() @ arm.data.bones[s + 'ForeArm'].matrix_local)
                    Lm = (rest_rel.inverted() @ (Mi @ WA2).inverted() @ (Mi @ W2))
                    newq[(s + 'ForeArm', f)] = Lm.to_quaternion(); stat['elbow'] += 1; worst[1] = max(worst[1], b - b2)
            # 5) 横への開き：直した後の手首の位置で測り、上腕を前後の軸で回して体へ寄せる
            Ps = wpos(s + 'Arm'); E = wpos(s + 'ForeArm'); Wr = wpos(s + 'Hand')
            E1 = Ps + qa @ (E - Ps); W1 = E1 + qe @ (qa @ (Wr - E))
            lat = wpos('LeftUpLeg') - wpos('RightUpLeg'); lat.z = 0; lat.normalize(); fwd = Vector((0, 0, 1)).cross(lat).normalized()
            # 開きは「体の縦の面（前後と上下）から横へ何度出ているか」で測る。正面から見た角度（横と下の比）で測ったら、
            # 腕を前後へ大きく振ったコマ（手首が肩の高さ近く）で値が暴れ、スキップの右腕が後ろへ跳ね上がった
            w = W1 - Ps; ab = math.degrees(math.asin(min(1.0, abs(w.dot(lat)) / max(w.length, 1e-9))))
            ax = w.cross(lat)
            if ab > LMAX and ax.length > 1e-6:
                ab2 = LMAX + (ab - LMAX) * LK; d = math.radians(ab - ab2)
                ql = Quaternion(ax.normalized(), d)
                if abs((ql @ w).dot(lat)) > abs(w.dot(lat)): ql = Quaternion(ax.normalized(), -d)
                newq[(s + 'Arm', f)] = rot_world(s + 'Arm', ql @ qa); stat['lat'] += 1; worst[3] = max(worst[3], ab - ab2)
            else: ql = Quaternion()
            # 6) 腕全体の振り上げ：肩→手首が真下から WMAX を超えたら WMAX + (超えた分) × WK まで下げる（前後・横どちらへ上げても）。
            #    スキップは上腕（2）と横の開き（5）を抑えても、腕を前後へ肩の高さ（真下から 100 度前後）まで振り上げていた
            w2 = ql @ w; tw = math.degrees(w2.angle(DOWN)); ax2 = w2.cross(DOWN)
            if tw > WMAX and ax2.length > 1e-6:
                tw2 = WMAX + (tw - WMAX) * WK
                qw = Quaternion(ax2.normalized(), math.radians(tw - tw2))
                newq[(s + 'Arm', f)] = rot_world(s + 'Arm', qw @ ql @ qa); stat['whole'] = stat.get('whole', 0) + 1; worst.append(tw - tw2)
    # キーを付け直す（直した骨・コマだけ。直していないコマは元の回転をキーにする）
    bones = sorted({k[0] for k in newq})
    orig = {}
    for f in frames:
        bpy.context.scene.frame_set(f)
        for n in bones: orig[(n, f)] = PB[n].rotation_quaternion.copy()
    # Blender 5 の動きは層（layers）の中にカーブがある。古い書き方（act.fcurves）が無いときは層から取る
    def fcol(ac):
        if hasattr(ac, 'fcurves'): return ac.fcurves
        slot = arm.animation_data.action_slot
        return ac.layers[0].strips[0].channelbag(slot).fcurves
    FC = fcol(act)
    for fc in list(FC):
        for n in bones:
            if fc.data_path == 'pose.bones["%s"].rotation_quaternion' % n: FC.remove(fc); break
    for n in bones:
        PB[n].rotation_mode = 'QUATERNION'
        for f in frames:
            q = newq.get((n, f), orig[(n, f)])
            if f > frames[0]:
                pq = PB[n].rotation_quaternion
                if pq.dot(q) < 0: q = -q
            PB[n].rotation_quaternion = q; PB[n].keyframe_insert('rotation_quaternion', frame=f, group=n)
    print("MA %s：上腕 %d コマ（最大 %.0f 度下げ）・ひじ %d コマ（最大 %.0f 度伸ばす）・横の開き %d コマ（最大 %.0f 度寄せる）・腕全体 %d コマ（最大 %.0f 度下げ）・太もも %d コマ（最大 %.1fcm 外へ）"
          % (nm, stat['arm'], worst[0], stat['elbow'], worst[1], stat['lat'], worst[3], stat.get('whole', 0), max(worst[4:] or [0]), stat['foot'], worst[2]))
    tr = arm.animation_data.nla_tracks.new(); tr.name = nm; st = tr.strips.new(nm, int(act.frame_range[0]), act); st.name = nm
    if hasattr(st, 'action_slot') and st.action_slot is None and len(act.slots): st.action_slot = act.slots[0]
    arm.animation_data.action = None
for pb in arm.pose.bones: pb.matrix_basis = Matrix.Identity(4)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_skins=True, export_yup=True)
print("MA 書き出し", OUT)
