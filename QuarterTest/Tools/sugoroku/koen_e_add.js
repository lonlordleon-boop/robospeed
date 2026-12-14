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
  // お年寄りのモデル（setupElders が読み終えるたびに、make_koen_e.mjs が差し込んだ 1 行から届く）
  const ELD = []; let eldApply = null;
  window.__koenElder = o => { ELD.push(o); if (eldApply) eldApply(o); };

  // 2026-12-14「シーソーの支柱は、ポリゴンの方が良いかな」
  // → 絵の支柱の前を、ポリゴンの板が素通りして見えていた。支柱（板の真下の動かない部品）は、景色にまとめずポリゴンのまま見せる。
  //   まとめる処理（mergeStaticScenery）は SEESAW の中の物を触らないので、SEESAW.koenHashira に入れて残す
  window.__koenMaeMatome = ({ THREE, root, SEESAW }) => {
    if (!SEESAW || !SEESAW.pivot) return;
    root.updateMatrixWorld(true);
    const pv = SEESAW.pivot.getWorldPosition(new THREE.Vector3()), keep = [], seen = [];
    root.traverse(o => {
      if (!o.isMesh || !o.visible) return;
      const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3());
      if (Math.hypot(c.x - pv.x, c.z - pv.z) < 0.7 && b.max.y < pv.y + 0.25 && b.min.y > -0.05 && b.max.y > 0.15) { o.userData.koenPoly = true; keep.push(o); }
      if (/seesaw/i.test(o.name)) seen.push(o.name);
    });
    SEESAW.koenHashira = keep;
    window.__koenHashira = keep.map(o => o.name); window.__koenSeesawNames = seen;   // 確かめる時に使う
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

    // 下絵：動かない景色だけを、絵の枠で写す（お年寄りも入れる）
    window.__koenShita = (W, H) => {
      const hidden = [], keep = new Set(stillSet);
      ELD.forEach(o => o.traverse(m => keep.add(m)));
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
    scene.traverse(o => { if (o.isMesh && o.name === 'swing_seat_9' && o.parent && o.parent !== scene) o.parent.visible = false; });
    (window.PARKMAP.meta.tiles || []).forEach(t => { if (t.label === 'ブランコ' && t.c === 9) t.label = 'ブランコの枠'; });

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
    const PW = 5440, PH = 3060, layers = [];
    (window.KOEN_E_TOSHIYORI || []).forEach(L => {
      const gw = L.w / PW * 2 * HALF * ASPECT, gh = L.h / PH * 2 * HALF;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh),
        new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
      const u = (L.x + L.w / 2) / PW, v = (L.y + L.h / 2) / PH;
      m.position.copy(target).addScaledVector(right, (u - 0.5) * 2 * HALF * ASPECT).addScaledVector(up, (0.5 - v) * 2 * HALF).addScaledVector(dir, -99);
      m.quaternion.copy(plane.quaternion);
      m.renderOrder = -999; m.visible = false; scene.add(m);
      const img = new Image();
      img.onload = () => { const tx = new THREE.Texture(img); tx.colorSpace = THREE.SRGBColorSpace; tx.needsUpdate = true; m.material.map = tx; m.material.needsUpdate = true; };
      img.src = L.src;
      layers.push({ who: L.who, m });
    });
    // どちらのお年寄りか：お婆ちゃんは滑り台側（x がマイナス）
    const eldOf = who => ELD.find(o => (o.position.x < 0) === (who === 'grandma'));
    const syncLayers = () => layers.forEach(({ who, m }) => { const o = eldOf(who); m.visible = mode === 'e' && !!o && o.visible; });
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
      o.traverse(x => {
        if (!x.isMesh) return;
        if (!x.userData.koen) x.userData.koen = { mat: x.material, cast: x.castShadow, order: x.renderOrder };
        const k = x.userData.koen;
        if (m === 'e') { x.material = depthMat; x.castShadow = false; x.renderOrder = -500; }
        else { x.material = k.mat; x.castShadow = k.cast; x.renderOrder = k.order; }
      });
    }
    eldApply = o => setElder(o, mode);
    function setMode(m) {
      mode = m;
      orig.forEach(({ o, mat, cast }) => {
        if (m === 'e') { o.material = shadowMat; o.castShadow = false; }   // 見えない。影を受けるだけ
        else { o.material = mat; o.castShadow = cast; }
      });
      ELD.forEach(o => setElder(o, m));
      syncLayers();
      depth.forEach(d => d.visible = m === 'e');
      plane.visible = m === 'e';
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
    document.body.appendChild(bar);
    window.__koenMode = m => setMode(m);
    window.__koenGrid = v => { grid.visible = v; };
  };
})();
