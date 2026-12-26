// ---- 公園を「1 枚絵＋動く物だけポリゴン」で見せる試し（双六案 2026-12-14）----
// 2026-12-14「公園は回転しないから、クォータービューの画像で綺麗に見せること出来るんじゃない？　鉄棒やシーソー、NPCはポリゴンの方が良いだろうけど。」
//   「うん、幼児期の公園で1枚試して。３Dも一応、残してはおいてね。」
// → 3D の公園（kansatsu.html）はそのまま残す。このファイルは make_koen_e.mjs が kansatsu.html の写し（koen_e.html）へ差し込む。単独では動かない。
// 仕組み：
//   ・動かない景色（地面・木・柵・すべり台・ジャングルジム・ブランコの枠など）は、絵に置き換える。
//     元のポリゴンは見えなくして、「影を受ける」「キャラを隠す（奥行き）」役だけ残す。木の後ろに回ったキャラは、絵の木に隠れる。
//   ・動く物（ブランコの座板と鎖・鉄棒・シーソーの板）と、娘たち・お爺ちゃん・お婆ちゃん・男の子・犬はポリゴンのまま。
//   ・絵は、カメラの正面を向いた板に貼り、景色のずっと奥に置く。カメラは正投影で、角度は 30 度・45 度に固定（回転させない）。
//     寄る・追いかける時は、カメラが平行に動くだけなので、絵と 3D はずれない。
//   ・?shita=1 で開くと、絵の下絵（動かない景色だけを、絵と同じ枠で写した物）を作れる（window.__koenShita）。
//   ・2026-12-14「爺さんの座る位置まちがってるのか？それとも描かれたベンチがおかしいのか？よく考えたら、爺さんも婆さんも動かないから、絵でいいのか。」
//     「じいさん、婆さんレイヤーで重ねた絵で良いよ」
//     → 絵のベンチが 3D より小さく描かれ、3D のベンチの奥行きでお爺ちゃんの足もとが切れていた。
//       お爺ちゃん・お婆ちゃんは、背景とは別の透明な絵（koen_e_toshiyori_data.js）にして、背景の絵のすぐ上に重ねる。
//       3D のお年寄りは、見えない奥行きだけの写しとして残す（奥に立った子を隠す・吹き出しの位置）。3D が消えたら（帰った時）、絵も消す。
//       絵の作り方：背景のベンチのまわりを切り抜き、AI に座った姿を描き足してもらい、元との差だけを抜き出した（dougu/sabun.mjs）。
(function () {
  const ELEV = 30, AZIM = 45, ASPECT = 16 / 9, MARGIN = 1.12;   // 絵の枠：16:9。盤全体の表示より 1 割ほど広く取る（外の飾りも入れる）
  const Q = new URLSearchParams(location.search);
  const SHITA = Q.get('shita') === '1';
  // 2026-12-23「OK、両方とも差し替えて」→ お婆ちゃんも、お爺ちゃんと同じ新しい 3D（Meshy 7.5）で見せる。true にすると、前の絵（koen_e_toshiyori_data.js）に戻る
  const OBAA_E = false;
  // お年寄りのモデル（setupElders が読み終えるたびに、make_koen_e.mjs が差し込んだ 1 行から届く）
  const ELD = []; let eldApply = null;
  // お爺ちゃんとベンチを、垣根から離す長さ（下の __koenMaeMatome を見る）。?ojii= は確かめる時用
  //   0.5 は「前に出し過ぎ。目の前に子供立った時に変な重なり方する」。話す子は前のマス（10, 6）の真ん中 x 6.36 に立つ。
  //   0.2 でも子の顔に手が大きくかかったので 0.1 にした（0 でもほおに少しかかる。お爺ちゃんの方が手前なので）
  const OJII_MAE = Q.has('ojii') ? +Q.get('ojii') : 0.1;
  window.__koenElder = o => { if (o.position.x > 0) o.position.x -= OJII_MAE; ELD.push(o); if (eldApply) eldApply(o); };

  // 2026-12-14「シーソーの支柱は、ポリゴンの方が良いかな」
  // → 絵の支柱の前を、ポリゴンの板が素通りして見えていた。支柱（板の真下の動かない部品）は、景色にまとめずポリゴンのまま見せる。
  //   まとめる処理（mergeStaticScenery）は SEESAW の中の物を触らないので、SEESAW.koenHashira に入れて残す
  // 2026-12-14「絵にしてる所で、娘がすり抜けるような感じになってた。例えば爺さんとか鉄棒とか。爺さんはポリゴンに戻して、鉄棒もポリゴンの方が良い」
  // → 鉄棒（棒と柱）と、お爺ちゃんのベンチもポリゴンのまま残す（お爺ちゃんだけ 3D に戻すと、絵のベンチとずれるため）。
  //   絵の方の鉄棒・ベンチは、消した所の透明な絵（koen_e_kasane_data.js）を重ねて隠す
  const BENCH_OJII = { x0: 6.5, x1: 8.4, z0: -1.5, z1: 0.1 };   // お爺ちゃんのベンチのあたり（世界の座標。お爺ちゃんの箱 x 6.76〜8.06・z −1.17〜−0.24 から）
  window.__koenMaeMatome = ({ THREE, root, SEESAW, BARS }) => {
    root.updateMatrixWorld(true);
    const keep = [], dbg = [];
    const pv = SEESAW && SEESAW.pivot ? SEESAW.pivot.getWorldPosition(new THREE.Vector3()) : null;
    const bars = Object.values(BARS || {});
    const barX = bars.length ? bars[0].x : null, barZ0 = bars.length ? Math.min(...bars.map(b => b.z)) : 0, barZ1 = bars.length ? Math.max(...bars.map(b => b.z)) : 0;
    root.traverse(o => {
      if (!o.isMesh || !o.visible) return;
      const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
      let why = null;
      if (pv && Math.hypot(c.x - pv.x, c.z - pv.z) < 0.7 && b.max.y < pv.y + 0.25 && b.min.y > -0.05 && b.max.y > 0.15) why = 'シーソーの支柱';
      else if (/^bar_/.test(o.name) || (barX !== null && Math.abs(c.x - barX) < 0.5 && c.z > barZ0 - 1.2 && c.z < barZ1 + 1.2 && s.x < 0.6 && s.z < 3.5 && b.min.y > -0.05 && b.max.y > 0.5)) why = '鉄棒';
      else if (/^swing/.test(o.name)) why = 'ブランコの枠';
      else if (/^jg_/.test(o.name)) why = 'ジャングルジム';
      else if (/^lamp/.test(o.name)) why = '街灯';   // 2026-12-14「街灯も違うから、こんなことになるくらいなら街灯も３Dで」   // 2026-12-14「そうなると、ジャングルジムも３Dにしておいた方が良さそう」   // 2026-12-14「ブランコも３Dに戻した方が良いね」（座板・鎖は、もとから動く物でポリゴン）
      else if (c.x > BENCH_OJII.x0 && c.x < BENCH_OJII.x1 && c.z > BENCH_OJII.z0 && c.z < BENCH_OJII.z1 && b.max.y < 1.3 && b.min.y > -0.05 && s.x < 2 && s.z < 2) why = 'ベンチ';
      if (why) { o.userData.koenPoly = why; keep.push(o); dbg.push(why + ':' + o.name); }
    });
    // 2026-12-14「爺さんとベンチ、もう少し前、草の垣根踏んでる」→ ベンチを垣根から離す（お爺ちゃんの向いている方＝−x へ）。お爺ちゃんは __koenElder で同じだけ動かす
    keep.filter(o => o.userData.koenPoly === 'ベンチ').forEach(o => {
      const w = o.getWorldPosition(new THREE.Vector3()); w.x -= OJII_MAE; o.parent.worldToLocal(w); o.position.copy(w);
    });
    // 2026-12-14「婆さんのベンチみたいに板を合わせた感じに出来ない？」→ 座面と背もたれの 1 枚の箱を、すき間のある板に分ける
    //   板は長い向きにそろえ、まん中の長さの向きで割る（座面は奥行きを 3 枚、背もたれは高さを 2 枚）。形を新しく作って差し替える（元の形は他と共有かもしれないので触らない）
    const ita = (geo, n, gap) => {
      geo.computeBoundingBox();
      const bb = geo.boundingBox, sz = bb.getSize(new THREE.Vector3()), ce = bb.getCenter(new THREE.Vector3());
      const ax = ['x', 'y', 'z'].sort((a, b) => sz[a] - sz[b]);   // 薄い・まん中・長い
      const mid = ax[1], each = (sz[mid] - gap * (n - 1)) / n;
      const pos = [], nor = [], uv = [], idx = [];
      for (let i = 0; i < n; i++) {
        const d = { x: sz.x, y: sz.y, z: sz.z }; d[mid] = each;
        const g = new THREE.BoxGeometry(d.x, d.y, d.z);
        const off = ce.clone(); off[mid] = bb.min[mid] + each / 2 + i * (each + gap);
        g.translate(off.x, off.y, off.z);
        const base = pos.length / 3;
        pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
        idx.push(...Array.from(g.index.array, k => k + base));
        g.dispose();
      }
      const m = new THREE.BufferGeometry();
      m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      m.setIndex(idx);
      return m;
    };
    keep.forEach(o => {
      if (o.userData.koenPoly !== 'ベンチ') return;
      if (/^bench_seat/.test(o.name)) o.geometry = ita(o.geometry, 3, 0.035);
      else if (/^bench_back/.test(o.name)) o.geometry = ita(o.geometry, 2, 0.05);
    });
    // 2026-12-14「草の垣根を踏んでる分だけ、ベンチの土台をカットできない？」→ 脚（土台）の垣根側の端を切る
    //   絵（koen_e7）の地面を脚の z で調べると、x 7.80 までは草、7.85 から垣根の絵。3D の垣根（x 8.54〜）とは別で、絵の垣根の方が内側に描かれている
    //   → 脚の x 7.80 より先を切る（頂点を 7.80 にそろえる）。座面と背もたれは垣根より高いので、そのまま
    const ASHI_KIRI = 7.80;
    keep.forEach(o => {
      if (o.userData.koenPoly !== 'ベンチ' || !/^bench_leg/.test(o.name)) return;
      o.updateMatrixWorld(true);
      const g = o.geometry.clone(), p = g.attributes.position, v = new THREE.Vector3(), inv = o.matrixWorld.clone().invert();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        if (v.x > ASHI_KIRI) { v.x = ASHI_KIRI; v.applyMatrix4(inv); p.setXYZ(i, v.x, v.y, v.z); }
      }
      p.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere();
      o.geometry = g;
    });
    if (SEESAW) SEESAW.koenHashira = keep;   // まとめる処理（mergeStaticScenery）は SEESAW の中の物を触らないので、ここに入れて残す
    window.__koenPolyNames = dbg;   // 確かめる時に使う
  };

  window.__koenE = function ({ THREE, root, scene, cam, controls, renderer, N, T }) {
    // 動かない景色：地図の中に残っているメッシュと、まとめたメッシュ（merged_）
    const still = [];
    root.traverse(o => { if (o.isMesh && o.visible && !o.userData.koenPoly) still.push(o); });   // koenPoly：ポリゴンのまま見せる物（シーソーの支柱）
    scene.children.forEach(o => { if (o.isMesh && o.name.startsWith('merged_')) still.push(o); });
    const stillSet = new Set(still);

    // 絵の枠（カメラの向き・注視点・縦の半分）。setCam の「盤全体」と同じ測り方を、16:9 の画面で行う
    const target = new THREE.Vector3(0, 0.6, 0);
    const e = THREE.MathUtils.degToRad(ELEV), a = THREE.MathUtils.degToRad(AZIM);
    const dir = new THREE.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a));
    const c0 = new THREE.OrthographicCamera(-1, 1, 1, -1, -200, 200);
    c0.position.copy(target).addScaledVector(dir, 40); c0.up.set(0, 1, 0); c0.lookAt(target); c0.updateMatrixWorld();
    const right = new THREE.Vector3().setFromMatrixColumn(c0.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(c0.matrixWorld, 1);
    const hb = N / 2 * T + 0.8; let mx = 0, my = 0;
    for (const x of [-hb, hb]) for (const z of [-hb, hb]) for (const y of [0, 2.6]) {
      const p = new THREE.Vector3(x, y, z).sub(target);
      mx = Math.max(mx, Math.abs(p.dot(right))); my = Math.max(my, Math.abs(p.dot(up)));
    }
    const HALF = Math.max(my, mx / ASPECT) * 1.04 * MARGIN;
    Object.assign(c0, { left: -HALF * ASPECT, right: HALF * ASPECT, top: HALF, bottom: -HALF }); c0.updateProjectionMatrix();

    // 下絵：動かない景色だけを、絵の枠で写す。ポリゴンで見せる物（koenPoly）とお年寄りは入れない
    // （2026-12-14「此処まで来ると、レイヤーで消すより描き直す方が良いな。公園、描き直して。」→ 遊具を抜いた下絵から描き直す。お婆ちゃんは後でレイヤーにする）
    window.__koenShita = (W, H) => {
      const hidden = [], keep = new Set(stillSet);
      scene.traverse(o => { if ((o.isMesh || o.isLine || o.isPoints || o.isSprite) && o.visible && !keep.has(o)) { o.visible = false; hidden.push(o); } });
      const pr = renderer.getPixelRatio(), sz = renderer.getSize(new THREE.Vector2());
      renderer.setPixelRatio(1); renderer.setSize(W, H, false);
      renderer.render(scene, c0); renderer.render(scene, c0);   // 本体の分と影の分
      const url = renderer.domElement.toDataURL('image/png');
      renderer.setPixelRatio(pr); renderer.setSize(sz.x, sz.y, false);
      hidden.forEach(o => o.visible = true);
      return url;
    };
    window.__koenFrame = { HALF, ASPECT, ELEV, AZIM };
    window.__koenStill = still; window.__koenT = { THREE, scene, cam }; window.__koenEld = ELD;   // 確かめる時に使う
    if (SHITA) return;

    // ---- ブランコは 1 つ（左の列 8 だけ）にする ----
    // 2026-12-14「ブランコ、手前のが消えてる」「上手く行かないようなら、ブランコを一つにしても良い」
    // → 絵の枠の右前の脚が 3D の脚と少しずれていて、右の座板（列 9）が 3D の脚の奥行きで切られ、消えたように見えた。
    //   右の座板と鎖を隠し、右の列のマスを「ブランコ」と見なさない（押しても乗らない・自分からも選ばない）。3D の公園（kansatsu.html）は 2 つのまま
    //   「仮に元あったブランコの場所をクリックしても発動しないようにしてね」→ 名前を変えると swingColOf が null になり、押しても「遊具・砂場…を押してください」になる
    // 2026-12-14「ブランコ、３Dに戻すなら、２つに戻せるんじゃない？」→ 枠をポリゴンに戻したので、ずれは無くなった。2 つに戻す（下の 2 行は止めた）
    const BRANCO_HITOTSU = false;
    if (BRANCO_HITOTSU) {
      scene.traverse(o => { if (o.isMesh && o.name === 'swing_seat_9' && o.parent && o.parent !== scene) o.parent.visible = false; });
      (window.PARKMAP.meta.tiles || []).forEach(t => { if (t.label === 'ブランコ' && t.c === 9) t.label = 'ブランコの枠'; });
    }

    // ---- 回転を止める（絵は 30 度・45 度の 1 方向だけ）----
    controls.enableRotate = false;
    ['camBack', 'camTop'].forEach(id => { const b = document.getElementById(id); if (b) b.style.display = 'none'; });

    // ---- 絵の板 ----
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(2 * HALF * ASPECT, 2 * HALF),
      new THREE.MeshBasicMaterial({ color: 0xffffff, depthWrite: false, depthTest: false, toneMapped: false }));
    plane.position.copy(target).addScaledVector(dir, -100);
    plane.lookAt(target.clone().addScaledVector(dir, 200));
    plane.renderOrder = -1000; plane.visible = false; scene.add(plane);
    if (window.KOEN_E) {
      const img = new Image();
      img.onload = () => {
        const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); tex.needsUpdate = true;
        plane.material.map = tex; plane.material.needsUpdate = true;
        setMode('e');
      };
      img.src = window.KOEN_E;
    }

    // ---- お年寄りの絵（背景の絵のすぐ上に重ねる。x,y,w,h は 5440×3060 の上の位置）----
    // 2026-12-14「背景まるまる書き換えずに、レイヤーで重ねろよ」→ 背景の直し（シーソーの絵の支柱を消すなど）も、
    //   背景の絵は書き換えず、直した所だけの透明な絵（koen_e_kasane_data.js の KOEN_E_KASANE。who なし）を重ねる。お年寄りより下に置く
    const PW = 5440, PH = 3060, layers = [];
    [...(window.KOEN_E_KASANE || []), ...(OBAA_E ? window.KOEN_E_TOSHIYORI || [] : []).filter(L => L.who !== 'grandpa')].forEach(L => {   // お爺ちゃんの絵は使わない（ポリゴンに戻した）
      const gw = L.w / PW * 2 * HALF * ASPECT, gh = L.h / PH * 2 * HALF;
      // 半透明（transparent）にすると、ポリゴンを全部描いた後に描かれ、手前の子やシーソーの板まで塗ってしまう。
      // 不透明の組のまま、色の混ぜ方だけ半透明と同じにして、背景の絵のすぐ後（renderOrder 順）に描く
      const m = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh),
        new THREE.MeshBasicMaterial({ transparent: false, depthWrite: false, depthTest: false, toneMapped: false,
          blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
          blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }));
      const u = (L.x + L.w / 2) / PW, v = (L.y + L.h / 2) / PH;
      m.position.copy(target).addScaledVector(right, (u - 0.5) * 2 * HALF * ASPECT).addScaledVector(up, (0.5 - v) * 2 * HALF).addScaledVector(dir, -99);
      m.quaternion.copy(plane.quaternion);
      m.renderOrder = L.who ? -999 : -999.5; m.visible = false; scene.add(m);   // 直しの絵（who なし）は、お年寄りより下
      const img = new Image();
      img.onload = () => { const tx = new THREE.Texture(img); tx.colorSpace = THREE.SRGBColorSpace; tx.needsUpdate = true; m.material.map = tx; m.material.needsUpdate = true; };
      img.src = L.src;
      layers.push({ who: L.who, m });
    });
    // どちらのお年寄りか：お婆ちゃんは滑り台側（x がマイナス）
    const eldOf = who => ELD.find(o => (o.position.x < 0) === (who === 'grandma'));
    const syncLayers = () => layers.forEach(({ who, m }) => { const o = who && eldOf(who); m.visible = mode === 'e' && (!who || (!!o && o.visible)); });
    setInterval(syncLayers, 200);   // 帰って 3D が消えたら、絵も消す

    // ---- 絵と 3D の切り替え（比べるため）----
    const shadowMat = new THREE.ShadowMaterial({ opacity: 0.28 });
    const orig = still.map(o => ({ o, mat: o.material, cast: o.castShadow }));
    // 奥行きだけを書く写し。影を受ける材質（ShadowMaterial）は半透明の組で最後に描かれるので、
    // それだけではキャラを隠せない。キャラより先に、色を塗らずに奥行きだけ書いておく
    const depthMat = new THREE.MeshBasicMaterial({ colorWrite: false });
    scene.updateMatrixWorld(true);
    const depth = still.map(o => {
      const d = new THREE.Mesh(o.geometry, depthMat);
      d.matrixAutoUpdate = false; d.matrix.copy(o.matrixWorld); d.renderOrder = -500; d.visible = false; scene.add(d);
      return d;
    });
    // 絵にだけある物（3D の公園に無い物）の、奥行きだけの箱。キャラがその奥を通る時に隠れるように
    // 2026-12-14「公園の入り口だとか、奥に囲いを付けて」→ 入り口の門柱 2 本。奥の金網はいつもキャラより奥なので要らない
    //   u, v：根元の真ん中の、絵の中の位置（横・縦の割合）／hv：高さ（絵の縦の割合）／w：太さ（1 辺の長さ）
    //   絵を描き直したら測り直す。今の数は koen_e6.png（5440×3060）で測った。車止めは細く低いので入れていない
    const KAKUSHI = [
      { u: 1600 / 5440, v: 2020 / 3060, hv: 165 / 3060, w: 0.4 },   // 入り口の左の門柱
      { u: 1860 / 5440, v: 2150 / 3060, hv: 165 / 3060, w: 0.4 },   // 入り口の右の門柱
    ];
    KAKUSHI.forEach(k => {
      const p = target.clone().addScaledVector(right, (k.u - 0.5) * 2 * HALF * ASPECT).addScaledVector(up, (0.5 - k.v) * 2 * HALF);
      p.addScaledVector(dir, -p.y / dir.y);                         // 視線にそって地面（高さ 0）まで下ろす
      const h = k.hv * 2 * HALF / Math.cos(e);                      // 絵の上の長さ → 立っている高さ
      const d = new THREE.Mesh(new THREE.BoxGeometry(k.w, h, k.w), depthMat);
      d.position.set(p.x, h / 2, p.z); d.renderOrder = -500; d.visible = false; d.updateMatrix(); scene.add(d);
      depth.push(d);
      (window.__koenKakushi = window.__koenKakushi || []).push({ x: p.x, z: p.z, h });   // 確かめる時に使う
    });
    let mode = '3d';
    // お年寄り：絵の時は、奥行きだけを書く（姿は絵の方）。影も絵に描いてあるので落とさない
    function setElder(o, m) {
      if (o.position.x > 0 || !OBAA_E) m = '3d';   // お爺ちゃん（ジャングルジム側）はポリゴンのまま（2026-12-14「爺さんはポリゴンに戻して」）
      o.traverse(x => {
        if (!x.isMesh) return;
        if (!x.userData.koen) x.userData.koen = { mat: x.material, cast: x.castShadow, order: x.renderOrder };
        const k = x.userData.koen;
        if (m === 'e') { x.material = depthMat; x.castShadow = false; x.renderOrder = -500; }
        else { x.material = k.mat; x.castShadow = k.cast; x.renderOrder = k.order; }
      });
    }
    eldApply = o => setElder(o, mode);
    // ---- 遊具を水彩調に塗る（絵の時だけ）----
    // 2026-12-14「Blender、遊具を水彩調に塗って、世界観を合わせることって出来ない？」「じゃ、遊具のテクスチャーを水彩調にしてみて」
    //   形はそのまま、塗り方だけ変える：明暗を 3 段のやわらかい段に寄せる・顔料のむら（大きいむら）・紙の目（細かいむら）・
    //   ふちを濃く（視線とほぼ平行な所）・少し色を落として紙の色に寄せる。ポリゴンで見せる物（遊具・街灯・ベンチ）と、動く板・座板・鎖
    const wcMats = new Map();
    const wcOf = mat => {
      if (wcMats.has(mat)) return wcMats.get(mat);
      const w = mat.clone();
      w.onBeforeCompile = sh => {
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vWcPos;')
          .replace('#include <project_vertex>', '#include <project_vertex>\nvWcPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', `#include <common>
varying vec3 vWcPos;
float wcH(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float wcN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(wcH(i), wcH(i + vec3(1, 0, 0)), f.x), mix(wcH(i + vec3(0, 1, 0)), wcH(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(wcH(i + vec3(0, 0, 1)), wcH(i + vec3(1, 0, 1)), f.x), mix(wcH(i + vec3(0, 1, 1)), wcH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
          .replace('#include <opaque_fragment>', `
{
  vec3 wcAlb = diffuseColor.rgb;
  vec3 wcY = vec3(0.299, 0.587, 0.114);
  float wcL = dot(outgoingLight, wcY) / (dot(wcAlb, wcY) + 1e-4);          // 光の当たり具合（色を除いた明るさ）
  float wcQ = 0.62 + 0.22 * smoothstep(0.5, 0.72, wcL) + 0.18 * smoothstep(0.95, 1.15, wcL);   // 3 段のやわらかい段
  float wcS = mix(wcL, wcQ, 0.75);
  float wcBig = wcN(vWcPos * 1.6) * 0.5 + wcN(vWcPos * 4.0) * 0.3 + wcN(vWcPos * 11.0) * 0.2;   // 顔料のむら
  float wcGrain = wcN(vec3(gl_FragCoord.xy * 0.35, 0.0));                     // 紙の目
  vec3 wcCol = wcAlb * wcS * (0.8 + 0.4 * wcBig) * (0.94 + 0.12 * wcGrain);
  wcCol *= mix(vec3(1.0), vec3(1.06, 0.98, 0.9), wcN(vWcPos * 2.3 + 7.0));   // 色の少しのにじみ（暖かい方へ）
  float wcNdv = abs(normalize(normal).z);                                     // 正射影なので視線は z
  wcCol *= mix(0.55, 1.0, smoothstep(0.08, 0.35, wcNdv));                    // ふちのたまり
  wcCol = mix(vec3(dot(wcCol, wcY)), wcCol, 0.85);                           // 少し色を落とす
  wcCol = mix(wcCol, vec3(0.96, 0.93, 0.86) * wcS, 0.06);                    // 紙の色に寄せる
  outgoingLight = wcCol + totalEmissiveRadiance;
}
#include <opaque_fragment>`);
      };
      w.customProgramCacheKey = () => 'koen_suisai';
      wcMats.set(mat, w);
      return w;
    };
    const wcList = [];
    scene.traverse(o => { if (o.isMesh && (o.userData.koenPoly || /^(swing_seat|swing_chain|seesaw_handle|seesaw_plank)/.test(o.name))) wcList.push({ o, mat: o.material, src: o.material }); });
    // 2026-12-14「爺さんのベンチの色合い、婆さんのベンチに近づけられない？」→ 絵の婆さんのベンチの色を拾って、絵の時の元の色を変える
    //   婆さんのベンチ（絵）：板の上 190,139,91／脚 195,185,163（暖かい薄い灰色）。水彩の塗りで色が落ちる分を見込んだ色にする。
    //   元の材質は鉄棒などと共有なので、ベンチの分だけ写しを作る
    const BENCH_IRO = { wood: 0xb47a36, leg: 0xcfc9b7 };
    const benchSrc = {};
    wcList.forEach(it => {
      if (it.o.userData.koenPoly !== 'ベンチ') return;
      const k = /^bench_leg/.test(it.o.name) ? 'leg' : 'wood';
      if (!benchSrc[k]) { benchSrc[k] = it.mat.clone(); benchSrc[k].color.setHex(BENCH_IRO[k]); }
      it.src = benchSrc[k];
    });
    // 輪郭：絵の滑り台などには細い濃い線がある。裏面だけを、法線の向きに少し太らせて、元の色の濃い色で描く（鎖は細いので付けない）
    const olMats = new Map();
    const olOf = mat => {
      if (olMats.has(mat)) return olMats.get(mat);
      const w = new THREE.MeshBasicMaterial({ color: mat.color.clone().multiplyScalar(0.32), side: THREE.BackSide });
      w.onBeforeCompile = sh => {
        sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `
vec4 wcWp = modelMatrix * vec4(transformed, 1.0);
wcWp.xyz += normalize(mat3(modelMatrix) * normal) * 0.02;
vec4 mvPosition = viewMatrix * wcWp;
gl_Position = projectionMatrix * mvPosition;`);
      };
      w.customProgramCacheKey = () => 'koen_rinkaku';
      olMats.set(mat, w);
      return w;
    };
    wcList.forEach(it => {
      if (/^swing_chain/.test(it.o.name)) return;
      const l = new THREE.Mesh(it.o.geometry, olOf(it.src));
      l.visible = false; l.castShadow = false; l.receiveShadow = false; l.raycast = () => {};
      it.o.add(l); it.ol = l;
    });
    const setSuisai = m => wcList.forEach(({ o, mat, src, ol }) => { o.material = m === 'e' ? wcOf(src) : mat; if (ol) ol.visible = m === 'e'; });
    // 絵の時は、3D の影の向きを絵の影に合わせる（2026-12-14「３Dの影と縁の影の角度が違うから、直して！」「木と鉄棒の影の角度が違う」）
    //   3D の公園の主光は手前右の上（13, 26, 17）で、影は奥へ落ちる。絵（koen_e7）の木の影は、画面の右（やや奥）へ落ちている
    //   → 絵の時だけ、光を左手前の高い所に移す。数は木の影と街灯・鉄棒の影を見比べて決めた。絵を描き直したら見直す
    const KAGE_E = new THREE.Vector3(-7, 31, 10);
    let sunKey = null; scene.traverse(o => { if (o.isDirectionalLight && o.castShadow && !sunKey) sunKey = o; });
    const sunPos0 = sunKey ? sunKey.position.clone() : null;
    window.__koenKage = v => { if (sunKey) { KAGE_E.copy(v); if (mode === 'e') sunKey.position.copy(KAGE_E); } };   // 確かめる時に使う
    function setMode(m) {
      mode = m;
      if (sunKey) sunKey.position.copy(m === 'e' ? KAGE_E : sunPos0);
      orig.forEach(({ o, mat, cast }) => {
        if (m === 'e') { o.material = shadowMat; o.castShadow = false; }   // 見えない。影を受けるだけ
        else { o.material = mat; o.castShadow = cast; }
      });
      ELD.forEach(o => setElder(o, m));
      setSuisai(m);
      syncLayers();
      depth.forEach(d => d.visible = m === 'e');
      plane.visible = m === 'e';
      if (scene.background && scene.background.isColor) scene.background.set(m === 'e' ? '#faf5ea' : 0xf3f6f9);   // 絵の外も、絵の紙と同じ色に（2026-12-26。縦のスマホで水色の帯に見えた）
      btnE.textContent = m === 'e' ? '絵 → 3D' : '3D → 絵';
    }

    // ---- マス目を重ねる（絵と 3D がずれていないか見るため）----
    const pts = [], y = 0.03, h0 = N / 2 * T;
    for (let i = 0; i <= N; i++) {
      const v = -h0 + i * T;
      pts.push(v, y, -h0, v, y, h0, -h0, y, v, h0, y, v);
    }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const grid = new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0xff3366, transparent: true, opacity: 0.8, depthTest: false }));
    grid.renderOrder = 999; grid.visible = false; scene.add(grid);

    const bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:9999;display:flex;gap:6px;font:13px/1 sans-serif';
    const mk = t => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'padding:7px 12px;border:1px solid #9aa;border-radius:6px;background:#fff;cursor:pointer'; bar.appendChild(b); return b; };
    const btnE = mk(window.KOEN_E ? '絵を読み込み中' : '絵がまだありません');
    btnE.onclick = () => { if (plane.material.map) setMode(mode === 'e' ? '3d' : 'e'); };
    const btnG = mk('マス目');
    btnG.onclick = () => { grid.visible = !grid.visible; btnG.style.background = grid.visible ? '#ffe3ea' : '#fff'; };
    if (window.__koenTameshi !== false) document.body.appendChild(bar);   // 双六の盤から開いた時は出さない（2026-12-26。koen_e_honban.js）
    window.__koenMode = m => setMode(m);
    window.__koenGrid = v => { grid.visible = v; };
  };
})();
