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
TMP = tempfile.mkdtemp(prefix='tate_karui_')
ESIZE, NSIZE = 2048, 1024          # 色の絵・凹凸の絵の大きさ（色の絵は make_machi_data.mjs が 1024 に縮める。はじめから 1024 で写すと、ぼやけた）
# 建物ごとの決め。tri：三角形の数／out・inn：壁から手前・奥へ、どこまでを平らにするか（建物の高さに対する割合）／kabe：False で壁を平らにしない
#   ne：外へ続く物の根もとを、どの近さまで形のまま残すか（高さに対する割合）
DEFAULT = dict(tri=3000, out=0.032, inn=0.05, kabe=True, ne=0.02)   # inn：はじめ 0.02。赤い屋根の家の、壁から引っこんだ窓がゆがんだので、引っこみも絵にする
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
    only(hi); bpy.ops.object.duplicate(); lo = bpy.context.view_layer.objects.active; lo.name = 'karui'
    log = taira(lo, d_out, d_in, K['ne'] * H) if K['kabe'] else []
    # 細い物（ベランダの手すりの柱）は、3,000 まで減らすとつぶれる。薄い所の点を頂点グループにして間引きに渡す方法は、試したが使えなかった
    #   （グループの外だけを減らす向きでは屋根に穴が開き、逆の向きではグループの中しか減らない）。手すりのある建物は、KIME で三角形を多めにする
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
