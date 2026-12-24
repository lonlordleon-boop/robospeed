# 街の建物（tatemono_glb/*.glb。Meshy のまま、1 軒 三角 15,000）から、三角形の少ない物を作って tatemono_karui_glb/ に置く。
#   使い方（このフォルダで。Blender は画面なしで動かす）：
#     "/c/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P make_tatemono_karui.py
#     一部だけ作る時：  TATE_ONLY=01_ie_ao,03_youchien  を付けて動かす
#   そのあと  node make_machi_data.mjs  で machi_data.js を作り直す（tatemono_karui_glb に同じ名前の物があれば、そちらを使う）。
#   元の tatemono_glb は書き換えない。tatemono_karui_glb の物をどければ、その建物は元に戻る。
#
# 2026-12-11「次は建物を軽くしてみて」
#   ・塀のような「箱に置き換える」は使えなかった：窓わく・瓦・ひさしが形で作られていて、平らな所をまとめるだけでは 15,000 → 12,000。
#   ・そのまま間引く（3,000）と、寄った時に壁がしわしわになり、窓わくがゆがんだ（前に「崩れそうな予感がするのでやめて」と止められたとおり）。
#   「歪んだ部分をマス目の絵のように、絵を上から貼るって方法取れない？」→ 青い屋根の家で試して、窓わくがまっすぐになった。
#   「そのやり方で、一軒一軒確かめながら進めて」→ この道具。やり方：
#     1. 壁の面（広くて平らな、横向きの面）を見つける
#     2. その壁から薄い範囲（手前 D_OUT・奥 D_IN）に収まる出っぱり（窓わく・窓台・帯）の点を、壁の面へ押しつけて平らにする
#        ・その範囲より手前へ続く物（ランプ・ひさしの腕・軒の裏）は、つぶれるので押しつけない（形のまま残す）
#     3. 残りを間引く（平らになった壁は、形を変えずに減る。三角形は屋根・ひさしなどに回る）
#     4. 絵を貼る場所を作り直し、元のモデルから「色の絵」と「凹凸の絵（面の向き）」を写す
import bpy, bmesh, os, sys, math, tempfile
import numpy as np
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(HERE, 'tatemono_glb'), os.path.join(HERE, 'tatemono_karui_glb')
# 2026-12-17 小学期の街の建物（tatemono_shou_glb → tatemono_shou_karui_glb）も同じやり方で軽くする：TATE_KI=shou を付けて動かす
if os.environ.get('TATE_KI') == 'shou': SRC, OUT = os.path.join(HERE, 'tatemono_shou_glb'), os.path.join(HERE, 'tatemono_shou_karui_glb')
TMP = tempfile.mkdtemp(prefix='tate_karui_')
ESIZE, NSIZE = 2048, 1024          # 色の絵・凹凸の絵の大きさ（色の絵は make_machi_data.mjs が 1024 に縮める。はじめから 1024 で写すと、ぼやけた）
# 建物ごとの決め。tri：三角形の数／out・inn：壁から手前・奥へ、どこまでを平らにするか（建物の高さに対する割合）／kabe：False で壁を平らにしない
#   ne：外へ続く物の根もとを、どの近さまで形のまま残すか（高さに対する割合）
DEFAULT = dict(tri=3000, out=0.032, inn=0.05, kabe=True, ne=0.02)   # inn：はじめ 0.02。赤い屋根の家の、壁から引っこんだ窓がゆがんだので、引っこみも絵にする
# 団地の少ない面の形（2026-12-17）：元のモデル（Meshy 7.5、横 1.90・奥行き 0.99・高さ 0.79）を測った寸法の箱。(x0, x1, y0, y1, z0, z1)
#   ベランダは -y の側。壁 y=-0.41、手すりの前 y=-0.493、手すりの上 P、床の上 P-0.065、床の下 P-0.09。仕切り板は x=-0.462・0・0.462。階段室の側（+y）は平らな壁にして絵で見せる
def _danchi_hako():
    P = [-0.312, -0.127, 0.058, 0.243]; h = [(-0.929, 0.929, -0.405, 0.454, -0.394, 0.35), (-0.951, 0.951, -0.43, 0.48, 0.338, 0.39)]
    for i, p in enumerate(P):
        ue = P[i + 1] - 0.09 if i + 1 < len(P) else 0.338
        h.append((-0.919, 0.919, -0.493, -0.405, max(-0.394, p - 0.09), p - 0.065))        # 床
        h.append((-0.919, 0.919, -0.493, -0.477, p - 0.065, p))                            # 手すり（腰壁）
        for x in (-0.462, 0.0, 0.462): h.append((x - 0.006, x + 0.006, -0.477, -0.405, p - 0.065, ue))   # 仕切り板
    return h
# スーパーの少ない面の形（2026-12-17）：元のモデル（Meshy 7.5、横 1.61・奥行き 1.90・高さ 0.80）を測った寸法の箱。正面（ガラスの店先）は -y の側。
#   本体・屋上の縁（4 辺）・ひさし・看板・屋上の室外機と換気口・横の壁の室外機・カートの列・かごの山（測る道具は dougu/_okujou_hakaru.py・_shima_hakaru.py）
SUPER_HAKO = [(-0.787, 0.708, -0.63, 0.945, -0.399, 0.291),
    (-0.802, 0.738, -0.655, -0.62, 0.27, 0.376), (-0.802, 0.738, 0.915, 0.95, 0.27, 0.376), (-0.802, -0.767, -0.655, 0.95, 0.27, 0.376), (0.703, 0.738, -0.655, 0.95, 0.27, 0.376),
    (-0.787, 0.715, -0.938, -0.625, 0.041, 0.076), (-0.361, 0.402, -0.651, -0.625, 0.10, 0.256),
    (-0.613, -0.428, 0.391, 0.765, 0.28, 0.40), (0.474, 0.536, 0.676, 0.739, 0.28, 0.348), (0.70, 0.773, -0.016, 0.131, -0.399, -0.282),
    (-0.787, 0.715, -0.775, -0.62, -0.399, 0.045)]   # 店先：野菜の台・窓わくが壁より 0.14 前へ出ているので、店先の面を前へ出す（はじめは壁の面のままで、台が写らず灰色のガラスだけになった）
# 前（1 版）：カートの列・かごの山も箱にしていた → 箱に絵を貼ると木箱のように見えた。元の形を間引いて足す（SUPER_KIRI）
#   (0.336, 0.662, -0.947, -0.856, -0.399, -0.258), (0.712, 0.81, -0.92, -0.811, -0.399, -0.289)]
SUPER_KIRI = [((0.30, 0.70, -0.97, -0.84, -0.41, -0.25), 700), ((0.70, 0.83, -0.95, -0.80, -0.41, -0.28), 150)]   # (外形, 三角形の数)：元のモデルから切り出して間引き、箱に足す物
# パチンコ店の少ない面の形（2026-12-17）：元のモデル（Meshy 7.5、横 1.71・奥行き 1.90・高さ 1.89。高さは屋上の看板の塔まで）を測った寸法の箱。正面は -y の側。
#   本体・屋上の縁（4 辺）・看板の帯・ひさし・屋上の室外機・看板の柱と箱。植木鉢 4 つは元の形を切り出して足す（PACHINKO_KIRI）
PACHINKO_HAKO = [(-0.81, 0.81, -0.724, 0.916, -0.944, 0.136),
    (-0.852, 0.852, -0.756, -0.72, 0.12, 0.196), (-0.852, 0.852, 0.912, 0.951, 0.12, 0.196), (-0.852, -0.806, -0.756, 0.951, 0.12, 0.196), (0.806, 0.852, -0.756, 0.951, 0.12, 0.196),
    (-0.703, 0.703, -0.761, -0.72, -0.279, 0.036), (-0.593, 0.568, -0.95, -0.72, -0.509, -0.454),
    (-0.638, -0.452, 0.346, 0.752, 0.13, 0.266), (0.54, 0.72, -0.634, -0.454, 0.13, 0.53), (0.465, 0.785, -0.699, -0.384, 0.526, 0.946)]
PACHINKO_KIRI = [((-0.64, -0.48, -0.89, -0.75, -0.95, -0.70), 300), ((-0.52, -0.34, -0.87, -0.76, -0.95, -0.82), 200), ((0.33, 0.56, -0.89, -0.76, -0.95, -0.80), 250), ((0.565, 0.705, -0.89, -0.755, -0.95, -0.61), 300)]
# 図書館の少ない面の形（2026-12-17）：元のモデル（Meshy 7.5、横 1.90・奥行き 1.23・高さ 0.86）を測った寸法。正面は -y の側。
#   本体・正面の石の壁のかたまり 4 つ（ガラスの間より 0.10 前へ出る）・入口のひさし・切妻屋根の板（7 つ組）
TOSHOKAN_HAKO = [(-0.833, 0.833, -0.45, 0.517, -0.429, 0.36),
    (-0.833, -0.675, -0.554, -0.45, -0.429, 0.36), (-0.44, -0.22, -0.554, -0.45, -0.429, 0.36), (0.13, 0.33, -0.554, -0.45, -0.429, 0.36), (0.705, 0.833, -0.554, -0.45, -0.429, 0.36),
    (-0.296, 0.204, -0.615, -0.45, -0.101, -0.075),
    (-0.952, 0.952, -0.615, 0.618, 0.379, 0.428, 0.034)]
# 市役所の少ない面の形（2026-12-17）：元のモデル（Meshy 7.5、横 1.90・奥行き 0.96・高さ 1.02）を測った寸法。正面は -y の側。
#   本体・屋上のふち（4 辺）・玄関のひさし・ひさしの柱 2 本・風除室。植え込み 2 列と屋上の機械は元の形を切り出して足す（SHIYAKUSHO_KIRI）
SHIYAKUSHO_HAKO = [(-0.907, 0.907, -0.177, 0.444, -0.511, 0.397),
    (-0.95, 0.95, -0.212, -0.17, 0.392, 0.447), (-0.95, 0.95, 0.434, 0.475, 0.392, 0.447), (-0.95, -0.904, -0.17, 0.434, 0.392, 0.447), (0.904, 0.95, -0.17, 0.434, 0.392, 0.447),
    (-0.345, 0.345, -0.477, -0.177, -0.26, -0.187), (-0.316, -0.278, -0.444, -0.406, -0.511, -0.26), (0.278, 0.316, -0.444, -0.406, -0.511, -0.26),
    (-0.282, 0.282, -0.336, -0.177, -0.511, -0.26)]
SHIYAKUSHO_KIRI = [((-0.89, -0.40, -0.26, -0.18, -0.515, -0.425), 400), ((0.40, 0.89, -0.26, -0.18, -0.515, -0.425), 400), ((-0.70, -0.23, 0.11, 0.37, 0.40, 0.515), 600)]
# 消防署の少ない面の形（2026-12-17「市役所を右へ、左に消防署を作って欲しい」「消防署は、それで進めて」）：元のモデル（Meshy 7.5、横 1.90・奥行き 0.94・高さ 1.79）を
#   dougu/_shoubou_hakaru.py で測った寸法。正面は -y の側。2 階・1 階の奥・車庫の間の柱 4 本・屋上のふち（4 辺）・右奥の塔と塔の屋根。
#   車庫の中（消防車・半分上がったシャッター）と赤い回転灯は、元の形を切り出して足す（SHOUBOU_KIRI）
SHOUBOU_HAKO = [(-0.895, 0.894, -0.422, 0.433, -0.42, 0.1), (-0.895, 0.894, -0.145, 0.433, -0.896, -0.42),
    (-0.895, -0.74, -0.422, -0.145, -0.896, -0.42), (-0.34, -0.22, -0.422, -0.145, -0.896, -0.42), (0.22, 0.34, -0.422, -0.145, -0.896, -0.42), (0.74, 0.894, -0.422, -0.145, -0.896, -0.42),
    (-0.952, 0.951, -0.459, -0.40, 0.1, 0.16), (-0.952, 0.951, 0.41, 0.47, 0.1, 0.16), (-0.952, -0.875, -0.40, 0.41, 0.1, 0.16), (0.875, 0.951, -0.40, 0.41, 0.1, 0.16),
    (0.361, 0.766, 0.055, 0.431, 0.1, 0.83), (0.341, 0.788, 0.024, 0.451, 0.83, 0.898)]
SHOUBOU_KIRI = [((-0.74, -0.34, -0.48, -0.14, -0.9, -0.42), 700), ((-0.22, 0.22, -0.48, -0.14, -0.9, -0.42), 700), ((0.34, 0.74, -0.48, -0.14, -0.9, -0.42), 700), ((-0.07, 0.07, -0.48, -0.42, -0.37, -0.22), 150)]
# 神社の少ない面の形（2026-12-17「西宮の戎神社を参考に」「少し高い位置に作って、階段も作って欲しい」）：元のモデル（Meshy 7.5、横 1.36・奥行き 1.90・高さ 0.90）を
#   dougu/_jinja_hakaru.py で測った寸法。正面（石段）は -y の側。石垣の台だけを箱にし、石段と台の上の社殿（屋根の反り・千木・朱の柱）は元の形を切り出して間引く（JINJA_KIRI）
# 前：JINJA_HAKO = [(-0.681, 0.681, -0.615, 0.951, -0.444, -0.234)]（石垣の台を箱に）→ 台の上のふちに黒い筋が出たので、台も元の形を間引く
JINJA_HAKO = []
JINJA_KIRI = [((-0.70, 0.70, -0.60, 0.96, -0.45, -0.226), 1200), ((-0.36, 0.36, -0.96, -0.60, -0.45, -0.23), 600), ((-0.70, 0.70, -0.62, 0.96, -0.226, 0.46), 5000)]   # 台・石段・社殿（社殿は台のふち石より上だけ）
# ポストの少ない面の形（2026-12-17）：元のモデル（Meshy 7.5、横 1.08・奥行き 0.79・高さ 1.90）を dougu/_posuto_hakaru.py で測った寸法。正面（投函口）は -y の側。
#   四角い台と箱は箱。丸い柱と、前へ張り出した丸みのあるふたは、元の形を切り出して間引く（POSUTO_KIRI）
POSUTO_HAKO = [(-0.429, 0.428, -0.339, 0.398, -0.952, -0.85), (-0.539, 0.538, -0.341, 0.354, -0.13, 0.83)]
POSUTO_KIRI = [((-0.15, 0.15, -0.13, 0.18, -0.86, -0.12), 120), ((-0.55, 0.55, -0.40, 0.36, 0.83, 0.96), 400)]
# 朱の門（2026-12-17「朱の門の絵を描いて」→ Meshy）。dougu/_akamon_hakaru.py で測った寸法。棟は x の向き、通り口は y の向き。
#   z 0.0 より下（柱・貫・扉）と上（組物・屋根）を、それぞれ元の形から切り出して間引く（元は 530 万面）
AKAMON_HAKO = []
AKAMON_KIRI = [((-1.0, 1.0, -0.8, 0.8, -0.95, 0.02), 1500), ((-1.0, 1.0, -0.8, 0.8, -0.02, 0.95), 4000)]   # 柱まわり・屋根
# 石灯籠（2026-12-17「石灯籠の絵を描いて」→ Meshy）。dougu/_akamon_hakaru.py で測った寸法。3 段の台（z -0.58 より下）と、竿から上を、それぞれ元の形から切り出して間引く（元は 81 万面）
TOUROU_HAKO = []
TOUROU_KIRI = [((-0.5, 0.5, -0.5, 0.5, -0.96, -0.57), 700), ((-0.5, 0.5, -0.5, 0.5, -0.59, 0.96), 1400)]   # 台・竿から上
# 踏切の警報機（2026-12-17「踏切作って」→ Meshy。遮断機の棒は無し。棒はページのコードで上げ下げする）。dougu/_keihouki_hakaru.py で測った寸法。
#   台・柱・遮断機の箱（z 0.06 より下）と、ランプ・矢印・× 印・ラッパ（上）を、それぞれ元の形から切り出して間引く（元は 52 万面）
KEIHOU_HAKO = []
# 銭湯（2026-12-17「銭湯に着手して」）：白い壁の本体は箱（dougu/_sentou_hakaru.py で測った x ±0.82・y -0.268〜0.456・軒の下 z -0.16 まで）に絵を写す。
#   瓦の大屋根と煙突は、左・まん中・右の 3 つに切り出して間引く。玄関の張り出し（唐破風の小屋根ごと。x ±0.4・本体の正面より手前）は別に切り出す（切り出す所は重ねない）
SENTOU_HAKO = [(-0.82, 0.82, -0.268, 0.456, -0.701, -0.16)]
SENTOU_KIRI = [((-0.96, -0.4, -0.56, 0.56, -0.17, 0.71), 1500), ((-0.4, 0.4, -0.272, 0.56, -0.17, 0.71), 1500), ((0.4, 0.96, -0.56, 0.56, -0.17, 0.71), 1500),
               ((-0.4, 0.4, -0.56, -0.272, -0.71, 0.0), 1200)]
KEIHOU_KIRI = [((-0.4, 0.4, -0.3, 0.3, -0.96, 0.07), 1400), ((-0.4, 0.4, -0.3, 0.3, 0.05, 0.96), 2600)]   # 下・上
# 商店街の店（2026-12-17「OK、次は商店街の店を全部作って」）：dougu/_mise_hakaru.py で測った寸法。正面は -y、棟は x の向き
#   2 階建ての 3 軒は、壁の本体（軒の下まで）を箱にし、屋根（妻の三角の壁ごと）・店先（ひさし・台・植木）・横の看板は元の形から切り出して間引く
#   だがし屋は店先が開いて中が見えるので箱にできない。下の前・下の後ろ・屋根の 3 つに切り出して間引く
DAGASHI_HAKO = []
DAGASHI_KIRI = [((-0.96, 0.96, -0.92, -0.2, -0.79, 0.17), 2500), ((-0.96, 0.96, -0.2, 0.93, -0.79, 0.17), 1200), ((-0.96, 0.96, -0.92, 0.93, 0.17, 0.80), 3000)]   # 下の前（店先）・下の後ろ・屋根
BUNBOUGU_HAKO = [(-0.842, 0.838, -0.557, 0.716, -0.866, 0.34)]
BUNBOUGU_KIRI = [((-0.96, 0.96, -0.90, -0.565, -0.87, 0.33), 1500), ((-0.96, 0.96, -0.90, 0.87, 0.33, 0.87), 3000)]   # 店先・屋根
HANAYA_HAKO = [(-0.802, 0.808, -0.527, 0.788, -0.827, 0.28)]
HANAYA_KIRI = [((-0.93, 0.93, -0.94, -0.535, -0.83, 0.27), 2500), ((-0.93, 0.93, -0.94, 0.94, 0.27, 0.84), 3000)]   # 店先（花の台）・屋根。屋根は はじめ 1500 → 妻の三角の壁に穴が開いたので 3000
HAISHA_HAKO = [(-0.857, 0.698, -0.512, 0.638, -0.791, 0.37)]
HAISHA_KIRI = [((-0.96, 0.96, -0.78, -0.53, -0.80, 0.35), 1000), ((0.705, 0.96, -0.53, 0.78, -0.80, 0.35), 600), ((-0.96, 0.96, -0.78, 0.78, 0.35, 0.80), 1500)]   # 入口・右の壁（歯の看板）・屋根
#   肉屋・魚屋（ポストの奥。横長）：壁の本体を箱にし、店先（ショーケース・氷の台・ひさし・看板）と屋根は元の形を切り出す。肉屋は左右の壁の物（雨どい・室外機）も切り出す
NIKUYA_HAKO = [(-0.882, 0.883, -0.262, 0.358, -0.391, 0.17)]
NIKUYA_KIRI = [((-0.96, 0.96, -0.42, -0.27, -0.40, 0.16), 2500), ((-0.96, -0.89, -0.27, 0.42, -0.40, 0.16), 200), ((0.89, 0.96, -0.27, 0.42, -0.40, 0.16), 400),
               ((-0.96, 0.96, -0.42, 0.42, 0.16, 0.40), 1500)]   # 店先・左の壁・右の壁・屋根
SAKANAYA_HAKO = [(-0.922, 0.923, -0.232, 0.383, -0.391, 0.17)]
SAKANAYA_KIRI = [((-0.96, 0.96, -0.44, -0.24, -0.40, 0.16), 2500), ((-0.96, 0.96, -0.44, 0.45, 0.16, 0.40), 1500)]   # 店先・屋根
# 郵便局の並びのカフェ（2026-12-17「郵便局とスタバ風カフェを作って」）：本体は箱。ウッドデッキ・テラス席・ひさし・鉢植えと、屋根のふちは元の形を間引く
CAFE_HAKO = [(-0.887, 0.863, -0.075, 0.438, -0.35, 0.30)]
CAFE_KIRI = [((-0.96, 0.96, -0.47, -0.075, -0.36, 0.30), 4000), ((-0.96, 0.96, -0.12, 0.47, 0.30, 0.36), 800)]   # 店先・屋根
# 郵便局の配達のスクーター（同じ日「郵便のバイクを並べて欲しい」→「スクーターで描き直して」）：小物なので箱にせず、全体を間引く
BIKE_HAKO = []
BIKE_KIRI = [((-0.97, 0.97, -0.45, 0.45, -0.7, 0.7), 3000)]
BASUTEI_HAKO = []      # バス停の待合所（2026-12-18）：細い柱とガラスだけなので、箱にせず全体を間引く
BASUTEI_KIRI = [((-0.97, 0.97, -0.36, 0.36, -0.47, 0.47), 4000)]
BUS_HAKO = []          # バス（2026-12-18）：右側の扉の形は dougu/_bus_door_nuri.py で塗りつぶした（元は tatemono_shou_glb/moto/24_bus_moto.glb。埋め込みの道具が拾わないよう、下のフォルダーに置いた）。丸い所が多いので箱にせず全体を間引く
BUS_KIRI = [((-0.97, 0.97, -0.36, 0.36, -0.43, 0.43), 6000)]
# 交番（2026-12-18「OK、交番とタクシー乗り場をMeshy７へ」）：本体は箱（正面は入口が少しへこむので、箱の前の面はへこんだ所 -0.62 まで下げる）。
#   入口のまわり（ガラス戸・ひさし・赤いランプ・踏み段・窓）、右の横（室外機・とい）、屋上（紺のふち・室外機）は、元の形を間引く
# 前（1 回目）：KOBAN_HAKO = [(-0.827, 0.74, -0.62, 0.893, -0.68, 0.55)]、KIRI は入口 (-0.89..0.89, -0.96..-0.62) 3000・右の横 (0.74..0.89) 1200・屋上 2000
#   → 正面と右の壁まで間引いたので、壁にしわが出た。壁は箱にして（入口のへこみ x -0.30..0.30・高さ 0.10 まで だけ空ける）、壁から出ている物だけ切り出す
KOBAN_HAKO = [(-0.827, 0.742, -0.62, 0.893, -0.68, 0.55), (-0.827, -0.30, -0.705, -0.62, -0.68, 0.55), (0.30, 0.742, -0.705, -0.62, -0.68, 0.55), (-0.30, 0.30, -0.705, -0.62, 0.10, 0.55)]
KOBAN_KIRI = [((-0.30, 0.30, -0.708, -0.60, -0.70, 0.10), 1500), ((-0.89, 0.89, -0.96, -0.708, -0.70, 0.55), 2500), ((0.745, 0.89, -0.62, 0.96, -0.70, 0.55), 1000), ((-0.89, 0.89, -0.96, 0.96, 0.50, 0.72), 2000)]   # 入口のへこみ（ガラス戸）・壁より前（ひさし・ランプ・踏み段・板）・右の壁より外（室外機・とい）・屋上
TAXI_HAKO = []         # タクシー乗り場（2026-12-18）：細い柱・屋根・ベンチ・立て札・チェーンの小物なので、箱にせず全体を間引く
TAXI_KIRI = [((-0.97, 0.97, -0.46, 0.46, -0.73, 0.73), 4000)]
# DENSHA_HAKO = []       # 電車の先頭車（2026-12-18「OK、電車をMeshy７へ」。緑の帯だけ。運転台は -x）：丸みと屋根の機器が多いので、箱にせず全体を間引く
# 前（1 回目）：DENSHA_HAKO = []、DENSHA_KIRI = [((-0.97, 0.97, -0.22, 0.22, -0.35, 0.35), 6000)] → 車体の横に黒っぽいしみが出た。横の壁は箱にして、運転台・後ろのはし・屋根・床下だけ切り出す
DENSHA_HAKO = [(-0.80, 0.90, -0.188, 0.188, -0.20, 0.14)]
DENSHA_KIRI = [((-0.97, -0.80, -0.22, 0.22, -0.20, 0.14), 2000), ((0.90, 0.97, -0.22, 0.22, -0.20, 0.14), 500), ((-0.97, 0.97, -0.22, 0.22, 0.14, 0.35), 3000), ((-0.97, 0.97, -0.22, 0.22, -0.35, -0.20), 2500)]   # 運転台・後ろのはし・屋根（パンタグラフ・エアコン）・床下（台車）
# 1 回目（ホームが両はしだけのモデル。元は tatemono_shou_glb/moto/27_eki_1ban_hoomu_nashi.glb）も、下の 2 行で全体を間引いた
EKI_HAKO = []          # 駅（2026-12-18「駅を作って欲しい。JRの新しい駅を参考にして」→「OK、駅をMeshy７へ」。正面は -y、ホームは +y）：まず全体を間引く
# 3 回目（同じ日「自動ドアをなくして、改札が表からでも裏からでも見えるようにしよう」）：元の glb は dougu/_eki_kiri.py で表と裏のガラスを切り抜いた物（切る前は tatemono_shou_glb/moto/27_eki_2ban_garasu.glb）
EKI_KIRI = [((-0.97, 0.97, -0.35, 0.35, -0.24, 0.24), 8000)]   # 2 回目（2026-12-18「庇は途切れないようにして」→ 背面・正面の 2 枚のマルチビュー）。モデルの幅 0.684 に合わせて y を広げた
# 郵便局（2026-12-17「OK、看板ありの郵便局でMeshy７へ」。2 マス）：本体は箱。入口のひさし・看板・ATM の小部屋と、屋上（ふち・機械）は元の形を間引く
YUUBIN_HAKO = [(-0.938, 0.938, -0.217, 0.408, -0.482, 0.37)]
YUUBIN_KIRI = [((-0.96, 0.96, -0.44, -0.217, -0.49, 0.37), 2500), ((-0.96, 0.96, -0.44, 0.44, 0.37, 0.49), 1500)]   # 店先・屋上
# 商業ビル（2026-12-18「商業ビルとタワマンに着手して」→「OK、商業ビルとタワマンをMeshy７へ」。Meshy 7.5、横 1.90・奥行き 1.03・高さ 0.70。正面は -y）：
#   本体は測った寸法の箱（正面の壁 y −0.392・背面 0.49・横 ±0.928・屋上の面の下 0.20）。店先のひさし・看板の帯（壁より前）と、屋上（ふち・看板）は元の形を切り出す
SHOUGYOU_HAKO = [(-0.928, 0.928, -0.392, 0.49, -0.351, 0.20)]
SHOUGYOU_KIRI = [((-0.96, 0.96, -0.53, -0.396, -0.36, 0.20), 3000), ((-0.96, 0.96, -0.53, 0.53, 0.20, 0.36), 1500)]   # 壁より前（ひさし・帯・窓わく）・屋上
# タワマン（同じ日。Meshy 7.5、横 0.85・奥行き 0.91・高さ 1.90。正面は -y）：基壇・塔・屋上のふちと、各階のバルコニー（床と手すりを 1 つの箱。12 階ぶん）を、測った寸法の箱にする。
#   バルコニーの床の上 S（高さ 0.12 ごと。床の厚み 0.02・ガラスの手すり 0.04）は、右の面の点の数の山から測った（dougu の外：scratchpad/tawa_kai.py）。正面の入口（ひさし・ガラス・植木）と屋上の面は元の形
TAWA_S = [-0.607, -0.484, -0.362, -0.242, -0.127, -0.012, 0.103, 0.218, 0.338, 0.458, 0.573, 0.693]
TAWA_HAKO = [(-0.424, 0.424, -0.36, 0.456, -0.952, -0.725),          # 基壇
             (-0.337, 0.337, -0.275, 0.369, -0.725, 0.905)] + \
            [(-0.357, 0.357, -0.295, 0.389, s - 0.02, s + 0.04) for s in TAWA_S]   # 塔・各階のバルコニー
TAWA_KIRI = [((-0.43, 0.43, -0.47, -0.364, -0.952, -0.72), 2000), ((-0.37, 0.37, -0.31, 0.40, 0.905, 0.96), 800)]   # 入口（ひさし・ガラス・植木）・屋上
# 跨線橋（2026-12-18「跨線橋を作って欲しい」→「OK、跨線橋をMeshy７へ」。x が橋の長さ・y が幅・z が高さ）：細い手すりの棒と柱・坂なので、箱にせず全体を間引く
KOSEN_HAKO = []
KOSEN_KIRI = [((-0.97, 0.97, -0.15, 0.15, -0.20, 0.20), 8000)]
# 親子三人の像（2026-12-18「親子の像の絵を描いて」→「親子三人にして欲しい」→「OK、親子三人の像をMeshy７へ」。ロータリーの島のまん中）：丸い 2 段の台（上の面 z -0.48・段 -0.69）と、3 人の像を分けて間引く
OYAKO_HAKO = []
OYAKO_KIRI = [((-0.72, 0.72, -0.72, 0.72, -0.96, -0.47), 1500), ((-0.72, 0.72, -0.72, 0.72, -0.47, 0.96), 7000)]   # 台・3 人
# 2026-12-24「カラオケボックスをMeshyで立体にして」：壁は箱 1 つ。ひさし・電球・縦の看板（壁より前）と、屋上のふち・マイクは、元の形を切り出して間引く
KARAOKE_HAKO = [(-0.635, 0.634, -0.521, 0.650, -0.952, 0.47)]
KARAOKE_KIRI = [((-0.66, 0.66, -0.70, -0.524, -0.70, 0.43), 2500), ((-0.66, 0.66, -0.54, 0.67, 0.43, 0.545), 700), ((-0.50, -0.10, -0.46, -0.15, 0.50, 0.96), 1800)]
HAKO = {'KARAOKE_HAKO': KARAOKE_HAKO, 'OYAKO_HAKO': OYAKO_HAKO, 'KOSEN_HAKO': KOSEN_HAKO, 'SHOUGYOU_HAKO': SHOUGYOU_HAKO, 'TAWA_HAKO': TAWA_HAKO, 'EKI_HAKO': EKI_HAKO, 'DENSHA_HAKO': DENSHA_HAKO, 'TAXI_HAKO': TAXI_HAKO, 'KOBAN_HAKO': KOBAN_HAKO, 'BUS_HAKO': BUS_HAKO, 'BASUTEI_HAKO': BASUTEI_HAKO, 'YUUBIN_HAKO': YUUBIN_HAKO, 'CAFE_HAKO': CAFE_HAKO, 'BIKE_HAKO': BIKE_HAKO, 'NIKUYA_HAKO': NIKUYA_HAKO, 'SAKANAYA_HAKO': SAKANAYA_HAKO, 'DAGASHI_HAKO': DAGASHI_HAKO, 'BUNBOUGU_HAKO': BUNBOUGU_HAKO, 'HANAYA_HAKO': HANAYA_HAKO, 'HAISHA_HAKO': HAISHA_HAKO, 'SENTOU_HAKO': SENTOU_HAKO, 'KEIHOU_HAKO': KEIHOU_HAKO, 'TOUROU_HAKO': TOUROU_HAKO, 'AKAMON_HAKO': AKAMON_HAKO, 'POSUTO_HAKO': POSUTO_HAKO, 'DANCHI_HAKO': _danchi_hako(), 'SUPER_HAKO': SUPER_HAKO, 'PACHINKO_HAKO': PACHINKO_HAKO, 'TOSHOKAN_HAKO': TOSHOKAN_HAKO, 'SHIYAKUSHO_HAKO': SHIYAKUSHO_HAKO, 'SHOUBOU_HAKO': SHOUBOU_HAKO, 'JINJA_HAKO': JINJA_HAKO}
KIME = {
    # 八百屋：ふつうの厚み（out 0.032）では、角の木の柱が途中だけ壁へ押しつけられて波打った。柱は形のまま残し、壁の細かいでこぼこだけ平らにする。
    #   木箱・ひさし・丸い看板と細かい物が多く、3,000・4,500 では看板が八角形になった
    '06_yaoya': dict(tri=5500, out=0.01, inn=0.02),
    # 音楽教室：八百屋と同じ。ふつうの厚みでは、角の柱と階の間の帯が途中だけ押しつけられて波打った（3,000 でも 4,500 でも）。柱と帯は形のまま残す
    '08_ongaku': dict(tri=4000, out=0.01, inn=0.02),
    # パン屋：同じ。ふつうの厚み・3,000 では、木の柱が波打ち、土台の角が裂け、看板が八角形になった。5,000 と見比べて差がほぼ無いので 4,000
    '09_panya': dict(tri=4000, out=0.01, inn=0.02),
    # マンション：入口のひさしを支える左右の柱が、壁に近い所だけ押しつけられて裂けた（3,000 でも 4,000 でも）。外へ続く物の根もとを広めに残す
    '10_mansion': dict(tri=4000, ne=0.06),
    # 緑の屋根の家：ふつうの厚みでは、1 階と 2 階の間の帯・郵便受け・雨どいが半分だけ押しつけられて裂けた。
    #   out 0.01 では帯は残るが、うしろの三角の壁が平らにならず、斜めのすじが出た（5,000 に増やしても同じ）。間の 0.018 で両方おさまった
    '11_ie_midori': dict(tri=4000, out=0.018, inn=0.02),
    # 平屋：屋根が広く（本体＋縁側）、3,000 では瓦がつぶれ、棟の端の飾りが消えた。ふつうの厚み・4,500 では郵便受けの横にすじが出た
    '12_ie_hiraya': dict(tri=4500, out=0.018, inn=0.02),
    # 水色の家：ふつうの厚みでは帯・雨どい・窓の上の出っぱりが波打った。厚みで粗の場所が変わる家で、
    #   0.01＝うしろの壁に三角の面／0.014＝2 階の窓の上が黒くなる／0.018＝雨どいの横に穴。0.012 がいちばん粗が少ない
    '13_ie_mizuiro': dict(tri=4000, out=0.012, inn=0.02),
    # ピンクの家：ふつうの厚み（0.014 でも）は、丸い帯が半分だけ押しつけられて黒い切れ目が出た。0.01 で帯は残ったが、
    #   うしろの出窓の屋根と帯の間に黒い欠けが出たので、外へ続く物の根もとを広めに残す
    '14_ie_pink': dict(tri=4000, out=0.01, inn=0.02, ne=0.05),
    # 片流れ屋根の家：ふつうの厚みでは丸い帯と土台が波打った。屋根が平らな板 1 枚なので、帯を形のまま残しても 3,000 で足りる
    '15_ie_katanagare': dict(out=0.01, inn=0.02),
    # L 字の家：屋根が 2 棟ぶんあり、3,000 では瓦がつぶれた。壁には帯が無いので厚みはふつうのまま。
    #   奥の 2 階の窓の右下に黄色い細い線が出るが、厚み（out・inn）や ne を変えても同じだった（絵の継ぎ目とみられる）
    '16_ie_lji': dict(tri=4500),
    # 箱形の家：ふつうの厚みでは帯・土台・屋上のふちが波打った。屋根が平らなので、帯を形のまま残しても 3,000 で足りる（4,000 と見比べて差が無い）
    '17_ie_hako': dict(out=0.01, inn=0.02),
    # 和風の家：木組み・格子・ひさしの瓦がどれも細かい形で、元が 14,356 しか無い。3,000 では屋根も木組みも崩れた。
    #   6,000・8,000・7,000（out 0.004）とも、遠目は保てるが、寄るとひさしの瓦と格子が崩れ、絵もぼやける。壁を平らにしない 10,000 はひびだらけになった
    #   → この 1 軒は元のまま使うと決まった（moto=True：軽い版を作らない。試した 6,000 の版は tatemono_karui_tsukawanai/ に移してある）
    '18_ie_wafu': dict(tri=6000, out=0.01, inn=0.02, moto=True),
    # 紺の屋根の家：ピンクの家と同じ形（丸い帯・土台）。ふつうの厚み・3,000 では土台が波打ち、煙突の根もとが裂けた
    '19_ie_kon': dict(tri=4000, out=0.01, inn=0.02, ne=0.05),
    # ミント色の家：緑の屋根の家と同じつくり（帯・雨どい・ベランダ）。ふつうの厚み・3,000 では屋根の奥のふちと土台が崩れた。
    #   out 0.01 と 0.018 はほぼ同じ出来で、0.018 のほうが軒先の瓦の白い三角が目立たない。5,000 に増やしても、玄関の細い白い線・軒先は変わらなかった
    '20_ie_mint': dict(tri=4000, out=0.018, inn=0.02),
    # 和風・二階が小さい家：屋根が広い（1 階の大屋根＋2 階＋玄関の棟）。3,000 では瓦の段が平らになり、4,000 でも棟の端の飾りが丸くなった。
    #   背が低い（高さ 1.23）ので、厚みを変えても出来は同じ。屋根に出た真っ黒な三角形は、形ではなく接線がゼロの頂点が原因（make_machi_data.mjs で直す）
    '21_ie_wafu_dan': dict(tri=5000),
    # 下屋のある家：屋根が 3 つ＋ベランダ。3,000 では屋根・手すり・土台が崩れた。ふつうの厚みは角の柱が押しつけられ（ずれ 最大 4.3cm）、
    #   out 0.01 はうしろの壁の板に細い黒い切れ目が出た。間の 0.018 でおさまった。5,000 と見比べて差がほぼ無いので 4,000
    '22_ie_geya': dict(tri=4000, out=0.018, inn=0.02),
    # 平屋＋小さな二階：板金の屋根のすじ（継ぎ目）が細い形で、3,000・4,000 では波打った。5,000 でまっすぐになった（6,000 は二階の軒に黒いとげが出た）。
    #   厚みはふつうでも薄くても同じ出来。玄関の戸の彫り（アーチの溝）は形の陰だったので、平らにすると薄くなる。屋根のさびの細い線も、写すとぼやける
    '23_ie_hiraya_loft': dict(tri=5000, out=0.01, inn=0.02),
    # 片流れ・石張りの家：DEFAULT のまま（3,000・ふつうの厚み）。壁に帯が無く、屋根も板 1 枚。
    #   out 0.01 では、細長い窓のわくが形のまま残って、ガラスに斜めの折れが出た（inn を 0.02 にしても 0.05 にしても同じ）
    # 黒い金属壁の家：白い窓わくの出が高さの 1.1〜1.4% で、厚みの境と重なる。0.012 より厚いと、わくが半分だけ平らになってガタつく。
    #   0.01 より薄いと、右下の角に白い点が増え、壁に斜めの折れが出る。0.011 が、わくがきれいで白い点が 1 つだけ。4,000 にしても変わらない
    '25_ie_kuro': dict(out=0.011, inn=0.02),
    # 軒のない三角屋根の家：ぬり壁がゆるくへこんでいる。奥 0.02 では横の壁のへこみが形のまま残って折れ線だらけ、
    #   奥 0.05 では正面の大きな窓の下に斜めの折れ線と、黒い戸に白い線が出た。奥 0.03・手前 0.018 で両方おさまった。
    #   3,000 では黒い戸に白いかすれが残り、4,000 で消えた
    '26_ie_sankaku': dict(tri=4000, out=0.018, inn=0.03),
    # 箱を重ねた家：上の箱と下の箱の壁が近い。ふつうの厚みだと 2 つの壁がまざって、右の重なり目にすき間、うしろの角にしわが出た。
    #   薄くすると消えた。0.014・0.018 も同じ出来。4,000 にしても変わらない。窓わくのふちの白い細い線はどの決めでも残る
    '27_ie_hako_kasane': dict(out=0.01, inn=0.02),
    # 四角い家：玄関の戸のわくの出が浅い（高さの 1% 以下）。0.01 でもわくが平らになって、戸のふちが波打った。0.005 でわくが形のまま残った。
    #   ベランダの手すりの細い棒は 3,000 ではねじれて見えた。4,000 でほぼ直り、5,000 にしても変わらない
    '28_ie_cube': dict(tri=4000, out=0.005, inn=0.02),
    # 小学期（TATE_KI=shou）の団地：Meshy 7.5 で 164 万面。そのまま間引くと 12 万面で止まった（8,000 を頼んでも減らない）。
    #   近い点（0.5mm 以内）をつないでから間引くと減った（awase：つなぐ距離）
    # '01_danchi': dict(tri=8000, awase=0.0005),   // 2026-12-17 つないでも、平らな面をまとめても 6.5 万〜12 万面で止まり、平らにしないで 1.2 万まで減らすとベランダがくしゃくしゃにつぶれた
    #   → 間引きをやめて、少ない面の形（箱）を作って絵を写す（hako：元のモデルの寸法で測った箱。下の DANCHI_HAKO）
    '01_danchi': dict(hako='DANCHI_HAKO'),
    # '08_posuto': dict(tri=900, out=0.01, inn=0.02),   // 間引くだけでは、壁を平らにする所で形がくずれた（箱が斜めにつぶれ、台が三角になった）
    '08_posuto': dict(hako='POSUTO_HAKO', kiri=POSUTO_KIRI, out=0.01, inn=0.05),   # 市役所の前のポスト（2026-12-17「入り口付近に郵便ポストを置いて欲しい」）。台と箱は箱、柱とふたは元の形
    '07_jinja': dict(hako='JINJA_HAKO', kiri=JINJA_KIRI, out=0.01),
    '09_akamon': dict(hako='AKAMON_HAKO', kiri=AKAMON_KIRI, out=0.01),
    '10_tourou': dict(hako='TOUROU_HAKO', kiri=TOUROU_KIRI, out=0.01),
    '13_dagashi': dict(hako='DAGASHI_HAKO', kiri=DAGASHI_KIRI, out=0.015),     # 商店街の店（2026-12-17）
    '14_bunbougu': dict(hako='BUNBOUGU_HAKO', kiri=BUNBOUGU_KIRI, out=0.015),
    '15_hanaya': dict(hako='HANAYA_HAKO', kiri=HANAYA_KIRI, out=0.015),
    '16_haisha': dict(hako='HAISHA_HAKO', kiri=HAISHA_KIRI, out=0.015),
    '17_nikuya': dict(hako='NIKUYA_HAKO', kiri=NIKUYA_KIRI, out=0.02),     # 横長で背が低い（0.78）ので、壁の前の物を拾う厚みを少し厚く
    '18_sakanaya': dict(hako='SAKANAYA_HAKO', kiri=SAKANAYA_KIRI, out=0.02),
    '19_yuubin': dict(hako='YUUBIN_HAKO', kiri=YUUBIN_KIRI, out=0.015),   # 郵便局（2026-12-17）
    '20_cafe': dict(hako='CAFE_HAKO', kiri=CAFE_KIRI, out=0.015),     # カフェ（2026-12-17）
    '21_yuubin_bike': dict(hako='BIKE_HAKO', kiri=BIKE_KIRI, out=0.01),   # 郵便局の配達のスクーター（2026-12-17）
    '23_basutei': dict(hako='BASUTEI_HAKO', kiri=BASUTEI_KIRI, out=0.01),   # バス停の待合所（2026-12-18）
    '22_koban': dict(hako='KOBAN_HAKO', kiri=KOBAN_KIRI, out=0.015),   # 交番（2026-12-18）
    '24_bus': dict(hako='BUS_HAKO', kiri=BUS_KIRI, out=0.01),   # バス（2026-12-18）
    '25_densha': dict(hako='DENSHA_HAKO', kiri=DENSHA_KIRI, out=0.01),   # 電車の先頭車（2026-12-18）
    '27_eki': dict(hako='EKI_HAKO', kiri=EKI_KIRI, out=0.01),   # 駅（2026-12-18）
    '28_shougyou': dict(hako='SHOUGYOU_HAKO', kiri=SHOUGYOU_KIRI, out=0.01),   # 商業ビル（2026-12-18）
    '32_karaoke': dict(hako='KARAOKE_HAKO', kiri=KARAOKE_KIRI, out=0.01),   # カラオケボックス（2026-12-24）
    '29_tawaman': dict(hako='TAWA_HAKO', kiri=TAWA_KIRI, out=0.01),   # タワマン（2026-12-18）
    '30_kosenkyou': dict(hako='KOSEN_HAKO', kiri=KOSEN_KIRI, out=0.01),   # 跨線橋（2026-12-18）
    '31_oyako': dict(hako='OYAKO_HAKO', kiri=OYAKO_KIRI, out=0.01),   # 親子三人の像（2026-12-18）
    '26_taxi_noriba': dict(hako='TAXI_HAKO', kiri=TAXI_KIRI, out=0.01),   # タクシー乗り場（2026-12-18）
    '12_sentou': dict(hako='SENTOU_HAKO', kiri=SENTOU_KIRI, out=0.015),   # 銭湯：本体は箱、屋根・煙突・玄関は元の形から切り出して間引く
    '11_keihouki': dict(hako='KEIHOU_HAKO', kiri=KEIHOU_KIRI, out=0.01),   # 踏切の警報機：下と上を、元の形から切り出して間引く   # 神社の石灯籠：台と竿から上を、元の形から切り出して間引く   # 神社の朱の門：柱まわりと屋根を、元の形から切り出して間引く   # 神社：石垣の台は箱、石段と社殿は元の形を間引く
    '06_shouboushou': dict(hako='SHOUBOU_HAKO', kiri=SHOUBOU_KIRI, out=0.01),   # 消防署も箱に絵を写す。車庫の中と回転灯は元の形
    '05_shiyakusho': dict(hako='SHIYAKUSHO_HAKO', kiri=SHIYAKUSHO_KIRI, out=0.015),   # 市役所も箱に絵を写す。植え込みと屋上の機械は元の形
    '04_toshokan': dict(hako='TOSHOKAN_HAKO'),     # 図書館も箱に絵を写す。屋根は切妻の板
    '03_pachinko': dict(hako='PACHINKO_HAKO', kiri=PACHINKO_KIRI, out=0.015),   # パチンコ店も箱に絵を写す。植木鉢は元の形。out：ふつう（0.032）では、壁の前の植木鉢が壁にも写って二重に見えた
    '02_super': dict(hako='SUPER_HAKO', kiri=SUPER_KIRI, inn=0.25),   # スーパーも団地と同じく、箱に絵を写す。inn：店先の奥の壁（0.14 奥）まで線を届かせる
    '02_ie_aka': dict(tri=4500, inn=0.032),     # 3,000 では、ベランダの手すりの柱がつぶれた。inn 0.05 では、横の壁のアーチ形のくぼみが半分だけ押しつけられて裂けた
}
ONLY = [x for x in os.environ.get('TATE_ONLY', '').split(',') if x]
import json
TAMESHI = json.loads(os.environ.get('TATE_KIME', '{}'))      # 試す時だけ：TATE_KIME='{"02_ie_aka": {"tri": 5000}}' で、KIME の上から決めを重ねる（決まったら KIME に書く）
tri = lambda me: sum(len(p.vertices) - 2 for p in me.polygons)

def only(ob):
    for o in bpy.context.scene.objects: o.select_set(o == ob)
    bpy.context.view_layer.objects.active = ob

def points(ob, n=60000):
    me = ob.data; me.calc_loop_triangles()
    v = np.array([ob.matrix_world @ x.co for x in me.vertices]); t = np.array([lt.vertices[:] for lt in me.loop_triangles])
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; area = np.linalg.norm(np.cross(b - a, c - a), axis=1)
    rng = np.random.default_rng(3); k = rng.choice(len(t), size=n, p=area / area.sum()); r = rng.random((n, 2)); s = np.sqrt(r[:, :1])
    return (1 - s) * a[k] + s * (1 - r[:, 1:]) * b[k] + s * r[:, 1:] * c[k]

def tree(ob):
    me = ob.data; me.calc_loop_triangles()
    return BVHTree.FromPolygons([tuple(ob.matrix_world @ v.co) for v in me.vertices], [tuple(lt.vertices) for lt in me.loop_triangles])

def hanare(pts, tr): return np.array([tr.find_nearest(tuple(p))[3] for p in pts])

# ---- 1. 壁の面を見つける ----
def kabe_wo_sagasu(bm, share=0.025):
    # 横向きの面を、向き（5 度きざみ）ごと・位置（1cm きざみ）ごとに広さを足して、広い所を壁とみなす。返す物：[(向き n, 位置 c)]
    fs = list(bm.faces); nr = np.array([f.normal[:] for f in fs]); cen = np.array([f.calc_center_median()[:] for f in fs]); ar = np.array([f.calc_area() for f in fs]); tot = ar.sum()
    side = np.abs(nr[:, 2]) < 0.25; ang = np.degrees(np.arctan2(nr[:, 1], nr[:, 0])) % 360
    h, e = np.histogram(ang[side], bins=72, range=(0, 360), weights=ar[side]); out = []; used = np.zeros(72, bool)
    for i in np.argsort(h)[::-1]:
        if used[i] or h[i] + h[(i + 1) % 72] + h[i - 1] < tot * 0.03: continue
        for k in (-2, -1, 0, 1, 2): used[(i + k) % 72] = True
        m = side & (np.abs((ang - (e[i] + 2.5) + 180) % 360 - 180) < 7.5); n = (nr[m] * ar[m][:, None]).sum(0); n[2] = 0; n /= np.linalg.norm(n)
        mm = (nr @ n) > 0.94; d = cen[mm] @ n; hh, ee = np.histogram(d, bins=np.arange(d.min() - 0.015, d.max() + 0.025, 0.01), weights=ar[mm]); sm = np.convolve(hh, [1, 1, 1], 'same')
        for j in np.argsort(sm)[::-1]:
            if sm[j] < tot * share: break
            c = float(ee[j] + 0.005)
            if any(abs(c - c2) < 0.08 and np.dot(n, n2) > 0.99 for n2, c2 in out): continue
            w = mm.copy(); w[mm] = np.abs(d - c) < 0.015; c = float((cen[w] @ n * ar[w]).sum() / ar[w].sum()); out.append((n, c))
    return out

# ---- 2. 壁の出っぱりを平らにする ----
def taira(ob, d_out, d_in, r_ne):
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.normal_update(); log = []
    for n, c in kabe_wo_sagasu(bm):
        bm.faces.ensure_lookup_table(); bm.verts.ensure_lookup_table(); bm.normal_update()
        dv = {v: float(np.dot(v.co[:], n) - c) for v in bm.verts}
        # 壁の広がり：平らな壁の面がある横の範囲（u）と、その場所ごとの壁の上の高さ。ここからはみ出す面は、壁の出っぱりではない
        #   （赤い屋根の家で、軒の浅い屋根のふち・角の雨どいが、壁の薄い範囲に入って壁へ押しつけられ、屋根に穴が開き、雨どいが裂けた）
        t = np.array([-n[1], n[0], 0.0]); uv = {v: float(np.dot(v.co[:], t)) for v in bm.verts}
        kv = {v for f in bm.faces if np.dot(f.normal[:], n) > 0.9 and all(abs(dv[x]) < 0.015 for x in f.verts) for v in f.verts}
        if len(kv) < 8: continue
        ku = np.array([uv[v] for v in kv]); kz = np.array([v.co.z for v in kv]); u0, u1 = ku.min() - 0.012, ku.max() + 0.012
        nb = max(4, int((u1 - u0) / 0.02)); bi = np.clip(((ku - u0) / (u1 - u0) * nb).astype(int), 0, nb - 1); top = np.full(nb, -1e9)
        np.maximum.at(top, bi, kz); has = top > -1e8
        top = np.interp(np.arange(nb), np.arange(nb)[has], top[has]); top = np.max([np.roll(top, k) if 0 <= 0 else top for k in (-2, -1, 0, 1, 2)], axis=0) if nb > 6 else top
        ztop = lambda v: top[min(nb - 1, max(0, int((uv[v] - u0) / (u1 - u0) * nb)))]
        ok = lambda f: all(-d_in <= dv[v] <= d_out and u0 <= uv[v] <= u1 and v.co.z <= ztop(v) + 0.012 for v in f.verts)
        hira = lambda f: np.dot(f.normal[:], n) > 0.94 and all(abs(dv[v]) < 0.008 for v in f.verts)      # 壁そのもの（平らな所）
        seeds = [f for f in bm.faces if np.dot(f.normal[:], n) > 0.94 and abs(np.dot(f.calc_center_median()[:], n) - c) < 0.015 and ok(f)]
        reg = set(seeds); st = list(seeds)
        while st:                                                          # 壁から、薄い範囲に収まる面をつたって広げる
            f = st.pop()
            for e in f.edges:
                for g in e.link_faces:
                    if g not in reg and ok(g): reg.add(g); st.append(g)
        # 範囲より手前へ続く物（ランプ・ひさしの腕・軒の裏）の根もとは、押しつけるとつぶれるので外す：
        #   範囲の外へ出ている面（根）の近く（高さの 3%）にある、壁から浮いた面と、その点は動かさない
        #   （はじめは「つながったかたまりごと」外したが、壁の面が細かくでこぼこしていて、窓わくまで 1 つのかたまりになり、ほとんど平らにならなかった）
        ne = {g for f in reg for e in f.edges for g in e.link_faces if g not in reg and any(dv[v] > d_out or dv[v] < -d_in for v in g.verts)}   # 奥へ深く続くくぼみ（アーチ形のくぼんだ窓）も同じ：途中まで押しつけると裂ける
        nokosu = set()
        if ne:
            kd = KDTree(sum(len(g.verts) for g in ne)); i = 0
            for g in ne:
                for v in g.verts: kd.insert(v.co, i); i += 1
            kd.balance()
            nokosu = {f for f in reg if any(abs(dv[v]) > 0.012 for v in f.verts) and kd.find(f.calc_center_median())[2] < r_ne}
        # くぼみは、ひとかたまりごとに決める：平らにする厚みより奥へ続くくぼみ（アーチ形の深いくぼみ）は、かたまり全部を形のまま残す
        #   （赤い屋根の家で、根もとの近くだけ残したら、くぼみの奥の面が途中まで押しつけられて裂けた）。浅い窓のくぼみは、奥へ続かないので絵になる
        kubo = {f for f in reg if any(dv[v] < -0.015 for v in f.verts)}; mita = set()
        for f0 in kubo:
            if f0 in mita: continue
            comp = {f0}; st = [f0]; fukai = False
            while st:
                f = st.pop()
                for e in f.edges:
                    for g in e.link_faces:
                        if g in kubo and g not in comp: comp.add(g); st.append(g)
                        elif g not in reg and any(dv[v] < -d_in for v in g.verts): fukai = True
            mita |= comp
            if fukai: nokosu |= comp
        # 壁から浮いた薄い物（吊り看板）は押しつけない：壁の出っぱりには「壁の奥を向いた面」が無い。奥を向いた面がまとまってある所は、
        #   裏おもてのある板なので、その近くは形のまま残す（本屋で、横の壁と同じ面に吊ってある丸い看板が、裏おもてとも壁の面へ押しつけられ、ぺらぺらに裂けた）
        ura = {f for f in reg if np.dot(f.normal[:], n) < -0.5}; mita = set(); ita = set()
        for f0 in ura:
            if f0 in mita: continue
            comp = {f0}; st = [f0]
            while st:
                f = st.pop()
                for e in f.edges:
                    for g in e.link_faces:
                        if g in ura and g not in comp: comp.add(g); st.append(g)
            mita |= comp
            if sum(f.calc_area() for f in comp) > 0.002: ita |= comp
        if ita:
            kd = KDTree(sum(len(g.verts) for g in ita)); i = 0
            for g in ita:
                for v in g.verts: kd.insert(v.co, i); i += 1
            kd.balance()
            nokosu |= {f for f in reg if kd.find(f.calc_center_median())[2] < r_ne}
        reg -= nokosu; tomeru = {v for f in nokosu for v in f.verts}
        if not reg: continue
        area = sum(f.calc_area() for f in reg); vs = {v for f in reg for v in f.verts} - tomeru
        for v in vs: v.co = v.co - type(v.co)(tuple(n * dv[v]))               # 面は取らずに、点だけを壁の面へ押しつける（つながりはそのまま。穴が開かない）
        log.append('壁 向き(%.2f, %.2f) 位置 %.3f：押しつけた面 %d（広さ %.2f）・形のまま残した面 %d' % (n[0], n[1], c, len(reg), area, len(nokosu)))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=5e-4); bmesh.ops.dissolve_degenerate(bm, dist=5e-4, edges=bm.edges)
    bm.to_mesh(ob.data); bm.free(); ob.data.update()
    return log

# ---- 4. 絵を写す ----
def umeru(px, hit, n=24):
    # 線が当たらなかった所を、となりの当たった所の色で外へ広げて埋める（黒い点が出ないように）。残りは全体の平均の色
    h = int(round(math.sqrt(len(px)))); c = px[:, :3].reshape(h, h, 3).copy(); a = hit.reshape(h, h).copy(); mean = c[a].mean(axis=0) if a.any() else np.zeros(3)
    for _ in range(n):
        if a.all(): break
        s = np.zeros_like(c); k = np.zeros(a.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            ca = np.roll(c * a[:, :, None], (dy, dx), axis=(0, 1)); aa = np.roll(a, (dy, dx), axis=(0, 1)).astype(np.float32); s += ca; k += aa
        new = (~a) & (k > 0); c[new] = s[new] / k[new][:, None]; a |= new
    c[~a] = mean; px[:, :3] = c.reshape(-1, 3); px[:, 3] = 1.0

def tsukuru(name, K):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, name + '.glb'), merge_vertices=True)
    sc = bpy.context.scene; hi = [o for o in sc.objects if o.type == 'MESH'][0]; n0 = tri(hi.data)
    co = np.array([hi.matrix_world @ v.co for v in hi.data.vertices]); size3 = co.max(0) - co.min(0); H = float(size3[2]); d_out, d_in = K['out'] * H, K['inn'] * H
    if K.get('hako'):      # 間引かずに、決めた箱を並べた形に絵を写す（団地）
        me = bpy.data.meshes.new('karui'); bm = bmesh.new()
        for e in HAKO[K['hako']]:
            if len(e) == 7:    # 2026-12-17 図書館：切妻屋根の板（x0, x1, y0, y1, 軒の上の高さ, 棟の上の高さ, 厚み）。棟は x の向き（y のまん中）
                x0, x1, y0, y1, zn, zm, th = e; ym = (y0 + y1) / 2
                pv = [bm.verts.new(p) for p in [(x0, y0, zn), (x0, ym, zm), (x0, y1, zn), (x0, y1, zn - th), (x0, ym, zm - th), (x0, y0, zn - th)]]
                qv = [bm.verts.new((x1, v.co.y, v.co.z)) for v in pv]
                # 妻の面は「く」の字（へこんだ 6 角形）なので、1 枚にせず左右 2 枚の 4 角形に分ける（1 枚だと、三角に割った時に棟の端が欠けて見えた）
                bm.faces.new((pv[1], pv[0], pv[5], pv[4])); bm.faces.new((pv[2], pv[1], pv[4], pv[3]))
                bm.faces.new((qv[0], qv[1], qv[4], qv[5])); bm.faces.new((qv[1], qv[2], qv[3], qv[4]))
                for i in range(6): j = (i + 1) % 6; bm.faces.new((pv[i], pv[j], qv[j], qv[i]))
                continue
            x0, x1, y0, y1, z0, z1 = e
            r = bmesh.ops.create_cube(bm, size=1.0)
            for v in r['verts']: v.co = ((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0))
        bm.to_mesh(me); bm.free(); lo = bpy.data.objects.new('karui', me); sc.collection.objects.link(lo); K = dict(K, kabe=False, tri=10 ** 9)
        for (x0, x1, y0, y1, z0, z1), n in K.get('kiri', []):      # 細かい物（カート・かご）は、元の形を切り出して間引き、箱に足す
            only(hi); bpy.ops.object.duplicate(); c = bpy.context.view_layer.objects.active
            bm = bmesh.new(); bm.from_mesh(c.data); bm.transform(c.matrix_world)
            bmesh.ops.delete(bm, geom=[v for v in bm.verts if not (x0 <= v.co.x <= x1 and y0 <= v.co.y <= y1 and z0 <= v.co.z <= z1)], context='VERTS')
            bm.to_mesh(c.data); bm.free(); c.matrix_world.identity()
            m = c.modifiers.new('d', 'DECIMATE'); m.ratio = min(1.0, n / max(1, tri(c.data))); m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier=m.name)
            c.data.materials.clear(); only(lo); c.select_set(True); bpy.context.view_layer.objects.active = lo; bpy.ops.object.join()
    else:
        only(hi); bpy.ops.object.duplicate(); lo = bpy.context.view_layer.objects.active; lo.name = 'karui'
    if K.get('awase'):     # 平らにする前につなぐ（平らにした後でつないでも、12 万面で止まったまま）
        bm = bmesh.new(); bm.from_mesh(lo.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=K['awase']); bm.to_mesh(lo.data); bm.free()
    log = taira(lo, d_out, d_in, K['ne'] * H) if K['kabe'] else []
    # 細い物（ベランダの手すりの柱）は、3,000 まで減らすとつぶれる。薄い所の点を頂点グループにして間引きに渡す方法は、試したが使えなかった
    #   （グループの外だけを減らす向きでは屋根に穴が開き、逆の向きではグループの中しか減らない）。手すりのある建物は、KIME で三角形を多めにする
    if K.get('heimen'):    # 平らな面を先に大きな面へまとめる（heimen：まとめる角度）。団地は、平らにした壁が 12 万面のまま減らなかった
        m = lo.modifiers.new('p', 'DECIMATE'); m.decimate_type = 'DISSOLVE'; m.angle_limit = math.radians(K['heimen']); bpy.ops.object.modifier_apply(modifier=m.name)
        m = lo.modifiers.new('t', 'TRIANGULATE'); bpy.ops.object.modifier_apply(modifier=m.name); print('  平らな面をまとめた後', tri(lo.data))
    m = lo.modifiers.new('d', 'DECIMATE'); m.decimate_type = 'COLLAPSE'; m.ratio = min(1.0, K['tri'] / max(1, tri(lo.data))); m.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=m.name)
    for p in lo.data.polygons: p.use_smooth = True
    lo.data.set_sharp_from_angle(angle=math.radians(50))
    # 絵を貼る場所を作り直す（元の貼り方のまま減らすと、絵のつなぎ目が割れる）
    hmat = hi.data.materials[0]; hb = next(n for n in hmat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    lo.data.materials.clear()
    while lo.data.uv_layers: lo.data.uv_layers.remove(lo.data.uv_layers[0])
    only(lo); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004); bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new(name, ESIZE, ESIZE, alpha=True); msk = bpy.data.images.new('m', ESIZE, ESIZE, alpha=False)
    nimg = bpy.data.images.new(name + '_n', NSIZE, NSIZE, alpha=False); nimg.colorspace_settings.name = 'Non-Color'
    mat = bpy.data.materials.new(name); mat.use_nodes = True; nt = mat.node_tree; mat.use_backface_culling = hmat.use_backface_culling
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Roughness'].default_value = hb.inputs['Roughness'].default_value; bsdf.inputs['Metallic'].default_value = hb.inputs['Metallic'].default_value
    ti = nt.nodes.new('ShaderNodeTexImage'); ti.image = img; tm = nt.nodes.new('ShaderNodeTexImage'); tm.image = msk; tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = nimg
    lo.data.materials.append(mat)
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 4
    b = sc.render.bake; b.use_selected_to_active = True; b.use_clear = True; b.margin = 8
    b.cage_extrusion = d_out + 0.006; b.max_ray_distance = d_out + d_in + 0.05     # 平らにした壁の少し外から、出っぱりの先より外 → 引っこみの奥まで線が届くように
    b.use_pass_direct = False; b.use_pass_indirect = False; b.use_pass_color = True
    def erabu():
        for o in sc.objects: o.select_set(o in (hi, lo))
        bpy.context.view_layer.objects.active = lo
    erabu(); nt.nodes.active = ti; bpy.ops.object.bake(type='DIFFUSE')
    em = bpy.data.materials.new('w'); em.use_nodes = True; t2 = em.node_tree; t2.nodes.clear()
    e = t2.nodes.new('ShaderNodeEmission'); o = t2.nodes.new('ShaderNodeOutputMaterial'); t2.links.new(e.outputs[0], o.inputs[0])
    keep = [s.material for s in hi.material_slots]
    for s in hi.material_slots: s.material = em
    erabu(); nt.nodes.active = tm; bpy.ops.object.bake(type='EMIT')
    for s, k in zip(hi.material_slots, keep): s.material = k
    px = np.empty(ESIZE * ESIZE * 4, dtype=np.float32); img.pixels.foreach_get(px); px = px.reshape(-1, 4)
    mk = np.empty(ESIZE * ESIZE * 4, dtype=np.float32); msk.pixels.foreach_get(mk); hit = mk.reshape(-1, 4)[:, 0] > 0.5
    umeru(px, hit); img.pixels.foreach_set(px.ravel()); img.update()
    # 凹凸の絵（面の向き）：元の細かい形の陰を、少ない三角形の上に出す
    sc.cycles.samples = 8; erabu(); nt.nodes.active = tn; bpy.ops.object.bake(type='NORMAL')
    nt.nodes.remove(tm); nt.links.new(ti.outputs['Color'], bsdf.inputs['Base Color'])
    nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tn.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    img.filepath_raw = os.path.join(TMP, name + '.png'); img.file_format = 'PNG'; img.save()
    nimg.filepath_raw = os.path.join(TMP, name + '_n.png'); nimg.file_format = 'PNG'; nimg.save()
    d1 = hanare(points(hi), tree(lo)); d2 = hanare(points(lo), tree(hi))
    only(lo); bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + '.glb'), export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=92, export_apply=True, export_tangents=True)
    return n0, tri(lo.data), log, 'ずれ：元→軽 平均 %.1fcm 最大 %.1fcm／軽→元 平均 %.1fcm 最大 %.1fcm（高さ %.2f、平らにする厚み 手前 %.1fcm）・色が当たらなかった所 %.1f%%' % (d1.mean() * 100, d1.max() * 100, d2.mean() * 100, d2.max() * 100, H, d_out * 100, (1 - hit.mean()) * 100)

os.makedirs(OUT, exist_ok=True)
out = []
for f in sorted(os.listdir(SRC)):
    name = f[:-4]
    if not f.endswith('.glb') or (ONLY and name not in ONLY): continue
    K = dict(DEFAULT); K.update(KIME.get(name, {})); K.update(TAMESHI.get(name, {}))
    if K.get('moto'): print(name, ' 元のまま使う（軽い版は作らない）'); continue     # 試す時は TATE_KIME で "moto": false を重ねる
    a, b, log, zure = tsukuru(name, K); out.append((name, a, b, log, zure))
print('KEKKA')
for name, a, b, log, zure in out:
    print(name, ' 三角', a, '->', b)
    for l in log: print('   ', l)
    print('   ', zure)
