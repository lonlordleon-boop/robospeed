// 双六の盤（乳児期）の 3D マップ：託児コーナー。board_nyuuji.html から <script src> で読む（ページはファイルとして直接開かれるので、モジュールにはしない。three.js は中から import() で読む）。
//   2026-12-12「マップは豪華な託児コーナーをイメージしている。乳児期はチュートリアルなのでマス目は少なくていい。」
//   → 聞いて決めてもらった事：まず完成イメージの絵（takuji_e/_an_1.png）で方向を決めてから、遊具を立体にする。
//   2026-12-12「託児コーナーの絵はOK。だけど、シャンデリアは複雑でポリゴン数食いそうなので外して。」→ 絵の方向は決まり。シャンデリアは作らない・置かない。
//   2026-12-12「ちなみに、回転しなければ、絵でも行けるような気がするんだけど、どう？」「回転ってマップの話ね」
//     「問題は絵の場合だと、周りの柵はポリゴンで作るべきだと考える。キャラと被った時、透けて欲しいからね」
//   → 背景を 1 枚絵にする試し：board_nyuuji.html?e=1 で開くと、台・床・壁・窓・遊具は絵（takuji_e/haikei_2.jpg。このカメラで撮った部屋を元に描いてもらった絵）にして、
//      その上に、柵・アーチ・ケーキ・マス・赤ちゃんだけをポリゴンで重ねる。絵は haikei_2.jpg（haikei_1.png は、マットにつなぎ目のある最初の絵。つなぎ目が 3D のマスと合わないので、つなぎ目だけ消してもらった物が haikei_2.png で、その JPEG の写しが haikei_2.jpg）。柵とアーチは、赤ちゃんと重なった所だけ透ける（絵の時も、絵でない時も）。
//      絵が読めない時・?e=1 を付けない時は、今までどおり、部屋もページの中で作った物。
//   2026-12-12 試しを見てもらって「すすめて」→ 絵の背景を正式にした。何も付けずに開くと絵。board_nyuuji.html?e=0 で開いた時・絵が読めない時は、ポリゴンの部屋（遊具なし）。
//      （上の「?e=1 で開くと」は、試しの時の書き方。今は、付けなくても絵）
//   ポリゴンの部屋にあるのは、ページの中で作る物だけ：大理石の台・やわらかい床・壁と窓・パステルの柵・入口のアーチ・マスのクッション・ゴールのケーキ・赤ちゃん。
//   遊具（すべり台・ボールプール・木馬・テント・積み木・本だな・ぬいぐるみ・ベビーベッド・ピアノ）は、まだ置いていない（絵の方向が決まってから立体を作って置く）。
// 盤の側（board_nyuuji.html）から呼ぶ物：MAP3D.sync()（子どもを盤の位置に合わせる）／MAP3D.step(番号, マス, ミリ秒)（次のマスへハイハイ）。読めたら takujiReady() を呼ぶ。
//   2026-12-12「ハイハイレースを乳児期の盤に入れて」：MAP3D.race（start・go・clap・end）を足した。くわしくは下の「緊急ミッション：ハイハイレース」。
//   2026-12-12「選び取りのカードと変身も乳児期の盤に入れて」：MAP3D.henshin（open・loadGirl・go・close）を足した。くわしくは下の「1 歳の誕生日：変身」。
(async () => {
  const wrap = document.getElementById('map3d');
  if (!wrap || typeof NYUUJI_SQUARES === 'undefined') return;
  let THREE, GLTFLoader, renderer;
  try {
    THREE = await import('three');
    ({ GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'));
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });   // alpha：背景を絵にする時、キャンバスの後ろの絵が見えるように
  } catch (e) { return; }                              // three.js が読めない・3D が描けない時は、マスの一覧のまま
  // 背景の 1 枚絵：絵が読めた時だけ（?e=0 を付けた時は、読まない）。絵はキャンバスの後ろに CSS で敷く（ページはファイルとして直接開かれるので、WebGL の中には絵を入れない）
  const HAIKEI = await new Promise(res => {
    if (new URLSearchParams(location.search).get('e') === '0') return res(null);   // ?e=0：ポリゴンの部屋（くらべる用）
    const im = new Image(); im.onload = () => res('takuji_e/haikei_2.jpg'); im.onerror = () => res(null); im.src = 'takuji_e/haikei_2.jpg';
  });

  // ---- 決めごと（数はどれも仮）----
  const SP = 2.4;                                      // マスの間隔
  // 道：入口（手前の左）から、右へ → 奥へ折り返して左へ → もう一段奥を右へ行くと、ケーキのテーブルの前がゴール（完成イメージの絵と同じ向き）
  const CELLS = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [2, 1], [1, 1], [1, 2], [2, 2], [3, 2]];
  if (CELLS.length !== NYUUJI_SQUARES.length) return;  // マスの数が変わったら、道を作り直すまで一覧で遊ぶ
  // 部屋の広さ（マスの単位。x：左→右、z：手前→奥）。絵の時は、絵のマット（5×5 枚ぶんの正方形）に合わせる：マスの列 0〜3 がマットの 2〜5 列目、マスの段 0〜2 がマットの手前から 1〜3 段目。
  //   マットの 1 列目（左の壁ぞい）と 5 段目（奥の壁ぞい）は、絵の遊具の場所
  const ROOM = HAIKEI ? { x0: -1.5, x1: 3.5, z0: -0.5, z1: 4.5 } : { x0: -0.95, x1: 4.75, z0: -0.95, z1: 3.05 };
  const P = (cx, cz, y = 0) => new THREE.Vector3(cx * SP, y, -cz * SP);
  // 前：const NODES = CELLS.map(([cx, cz]) => P(cx, cz));
  // 2026-12-20「マス目自体もほんの少し、上に上げれる？　ちょっと右側のケーキみたいなのが厳しいとは思うけど」：手前の柵からマスを離すため、マスを奥へ MASU_OKU だけ動かす（絵の時だけ）。
  //   ケーキ（ゴールのマスのすぐ奥）も同じだけ奥へ下げる
  const MASU_OKU = HAIKEI ? 0.2 : 0;
  const NODES = CELLS.map(([cx, cz]) => P(cx, cz + MASU_OKU));
  const TILE_H = 0.14;                                 // マスのクッションの厚み
  const SLOT = [[-0.46, 0.44], [0.46, 0.44], [-0.46, -0.46], [0.46, -0.46]];   // 同じマスに何人いても重ならないよう、1 マスを 4 つに分けて乗る
  const standPos = (sq, i) => NODES[sq].clone().add(new THREE.Vector3(SLOT[i][0], TILE_H, SLOT[i][1]));
  const BABY = 0.62 * SP / 2.2;                        // 赤ちゃんの大きさ（前の乳児期の双六と同じ比：マス 2.2 に対して 0.62）
  const C = { marble: '#f1e9da', mat: '#fbf4e2', wall: '#f7f0e3', panel: '#fffaf0', gold: '#d9b45a', white: '#fffdf8' };
  const PASTEL = ['#f6b6c3', '#bde2c7', '#fbe6a0', '#b8d6f1', '#d8c3ed', '#f9c8a6'];   // 柵とマスのクッションの色

  // ---- 画面 ----
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  // 絵の時は、いつも 3:2 の枠（絵と同じ形。絵を描く道具が 16:10 を出せないので 3:2 にした）を作って、その中に絵とキャンバスを重ねる。枠の形が変わると、絵と 3D がずれるため
  let view = wrap;
  if (HAIKEI) { wrap.style.aspectRatio = '3 / 2'; view = document.createElement('div'); view.style.cssText = `position:relative;height:100%;aspect-ratio:3/2;max-width:100%;margin:0 auto;background:url(${HAIKEI}) center/100% 100% no-repeat`; wrap.appendChild(view); }
  view.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); if (!HAIKEI) scene.background = new THREE.Color('#f8f1e4');
  const MID = P((ROOM.x0 + ROOM.x1) / 2, (ROOM.z0 + ROOM.z1) / 2);
  // カメラは動かさない：部屋ぜんたいが、いつも見える（マスが少ないので）。手前の右から、奥の左の角を見る（壁は奥と左にだけ立てる）
  const cam = new THREE.PerspectiveCamera(30, 16 / 10, 0.5, 200);
  //   はじめ (9.5, 15.5, 17.5) から (−0.4, 0.5, −0.6) を見たら、台の手前の右の角が画面の外へ切れたので、同じ角度のまま 1.12 倍の遠さへ引いて、見る点を少し手前へ
  //   次に (10.6, 17.4, 19.6) から (0.6, 0, 1.4) を見たら、奥の壁の上が少し切れたので、もう少し引いて、部屋ぜんたいが余白つきで収まる所へ。
  //   ※ 背景を 1 枚絵にする試し（?e=1）の絵は、このカメラで撮った部屋を元に描いてもらう。カメラを変えたら、絵と 3D がずれる
  cam.position.set(MID.x + 11.2, 18.6, MID.z + 20.8); cam.lookAt(MID.x - 0.3, 0.5, MID.z + 0.45);
  // 絵の時のカメラ：絵のマットの 4 つの角（絵のピクセルで、左 233,827／手前 1250,1276／右 2275,815／奥 1277,495。絵は 2496×1664）に合うように計算した位置・向き・画角
  //   （合わせた後のずれは、角 1 つにつき 10 ピクセルほど。絵を描き直したら、角を測り直して計算し直す）
  if (HAIKEI) { cam.fov = 16.03; cam.position.set((16.025 - 1.5) * SP, 7.633 * SP, (10.822 + 0.5) * SP); cam.lookAt((2.542 - 1.5) * SP, 0, (-2.409 + 0.5) * SP); cam.updateProjectionMatrix(); }
  scene.add(new THREE.HemisphereLight(0xffffff, 0xf0e6d6, 2.3));
  const sun = new THREE.DirectionalLight(0xfff6e6, 1.4); sun.position.set(MID.x + 8, 20, MID.z + 9); sun.target.position.copy(MID); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;

  const MATS = new Map();
  const mat = (c, o) => MATS.get(c) || MATS.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, metalness: 0, ...o })).get(c);
  const gold = new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.35, metalness: 0.6 });
  function box(w, h, d, m, x, y, z, shadow = true, parent = room) {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o;
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const FONT = '"Yu Gothic UI","Meiryo","Segoe UI",sans-serif';
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  // ---- 部屋 ----
  const room = new THREE.Group(); scene.add(room);       // 台・床・壁・窓（絵の時は、絵に描いてあるので隠す）
  const saku = new THREE.Group(); scene.add(saku);       // 柵と入口のアーチ（いつもポリゴン。赤ちゃんと重なった所は透ける）
  const mono = new THREE.Group(); scene.add(mono);       // マスのクッションと、ゴールのケーキ（いつもポリゴン）
  const X0 = ROOM.x0 * SP, X1 = ROOM.x1 * SP, ZF = -ROOM.z0 * SP, ZB = -ROOM.z1 * SP;   // 左・右・手前・奥（世界の座標）
  const W = X1 - X0, D = ZF - ZB;
  // 大理石の台（部屋より ひと回り大きい）と、金のふち
  box(W + 2.4, 0.5, D + 2.4, mat(C.marble, { roughness: 0.35 }), MID.x, -0.31, MID.z, false);
  box(W + 2.5, 0.08, D + 2.5, gold, MID.x, -0.58, MID.z, false);
  // やわらかい床：大きなマットを敷きつめた継ぎ目を、うすい線で描く
  { const t = canvasTex(1024, 768, (g, w, h) => { g.fillStyle = C.mat; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(190,170,130,.28)'; g.lineWidth = 3;
      for (let x = 0; x <= w; x += w / 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += h / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
    const f = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, D), [mat(C.mat), mat(C.mat), new THREE.MeshStandardMaterial({ map: t, roughness: 1 }), mat(C.mat), mat(C.mat), mat(C.mat)]);
    f.position.set(MID.x, -0.05, MID.z); f.receiveShadow = true; room.add(f); }
  // 壁（奥と左）：下は白い腰板、上は金の細い帯と、白い回り縁
  const WALL_H = 4.6;
  function wall(len, x, z, rotY) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; room.add(g);
    const add = (w, h, d, m, y, zz = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'string' ? mat(m) : m); o.position.set(0, y, zz); o.receiveShadow = true; g.add(o); };
    add(len, WALL_H, 0.3, C.wall, WALL_H / 2 - 0.06);
    add(len, 1.15, 0.1, C.panel, 0.55, 0.18); add(len, 0.06, 0.12, gold, 1.16, 0.18);
    add(len, 0.22, 0.2, C.white, WALL_H - 0.17, 0.2); add(len + 0.1, 0.12, 0.42, C.white, WALL_H + 0.0);
    return g;
  }
  const backWall = wall(W + 0.3, MID.x, ZB - 0.15, 0), leftWall = wall(D + 0.3, X0 - 0.15, MID.z, Math.PI / 2);
  // 窓：アーチの窓・カーテン・金のカーテンレールを 1 枚の絵にして、壁に貼る
  const winTex = canvasTex(384, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const sky = g.createLinearGradient(0, 80, 0, h - 40); sky.addColorStop(0, '#cfe9fb'); sky.addColorStop(1, '#eef7e4');
    g.beginPath(); g.moveTo(96, h - 40); g.lineTo(96, 210); g.arc(192, 210, 96, Math.PI, 0); g.lineTo(288, h - 40); g.closePath();
    g.fillStyle = sky; g.fill(); g.lineWidth = 12; g.strokeStyle = '#fffdf8'; g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(192, 114); g.lineTo(192, h - 40); g.moveTo(96, 210); g.lineTo(288, 210); g.moveTo(96, 330); g.lineTo(288, 330); g.stroke();
    const cur = x0 => { const c = g.createLinearGradient(x0, 0, x0 + 84, 0); c.addColorStop(0, '#efe3c8'); c.addColorStop(0.5, '#fbf3df'); c.addColorStop(1, '#eadbb9'); g.fillStyle = c;
      g.beginPath(); g.moveTo(x0, 62); g.lineTo(x0 + 84, 62); g.quadraticCurveTo(x0 + 60, 300, x0 + 76, h - 14); g.lineTo(x0 + 8, h - 14); g.quadraticCurveTo(x0 + 24, 300, x0, 62); g.fill(); };
    cur(30); cur(270);
    g.strokeStyle = C.gold; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(16, 58); g.lineTo(w - 16, 58); g.stroke();
    g.fillStyle = C.gold; [16, w - 16].forEach(x => { g.beginPath(); g.arc(x, 58, 11, 0, 7); g.fill(); });
  });
  const winMat = new THREE.MeshStandardMaterial({ map: winTex, transparent: true, roughness: 1 });
  function windowOn(wallG, along) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2), winMat); m.position.set(along, 2.55, 0.26); wallG.add(m); }
  [-W * 0.3, 0, W * 0.3].forEach(a => windowOn(backWall, a)); [-D * 0.22, D * 0.22].forEach(a => windowOn(leftWall, a));

  // 柵（手前と右）：パステルの丸いクッションを並べ、ところどころに白い柱と金の玉。入口は、スタートのマスの手前
  // 2026-12-20「柵が近いからマス目が見えるように、柵を全体的に下げて欲しい」：柵の高さを SAKU_K 倍に（クッション・柱・入口のアーチの高さ。太さと並びの間は前のまま）
  //   前：const padGeo = new THREE.CapsuleGeometry(0.2, 0.42, 4, 12); padGeo.scale(1, 1, 0.6);
  // 2026-12-20「高さを下げるんじゃなくて、移動して欲しかったんだけど」：高さは元に戻した（前の直しでは 0.55）
  const SAKU_K = 1;
  const padGeo = new THREE.CapsuleGeometry(0.2, 0.42, 4, 12); padGeo.scale(1, SAKU_K, 0.6);
  const knobGeo = new THREE.SphereGeometry(0.13, 14, 10);
  const GATE = { x: NODES[0].x, half: 0.95 };
  // 前：const FZ = ZF + (HAIKEI ? 0.3 : 0), FX = X1 + (HAIKEI ? 0.3 : 0);   // 柵の立つ所（絵の時は、マットのすぐ外の大理石の上）
  // 2026-12-20「柵が近いからマス目が見えるように、柵を全体的に下げて欲しい」「高さを下げるんじゃなくて、移動して欲しかったんだけど」：
  //   柵を、マスから離れる方（手前と右）へ SAKU_OKU だけ動かす（大理石の台のふちは、マットから 1.2 外）
  const SAKU_OKU = 1.0;   // 0.8 だと、手前の雲のマスの下の縁に、まだクッションの頭がかかった
  const FZ = ZF + (HAIKEI ? SAKU_OKU : 0), FX = X1 + (HAIKEI ? SAKU_OKU : 0);   // 柵の立つ所（絵の時は、マットの外の大理石の上）
  let padN = 0; const POSTS = new Set();
  // 前：function post(x, z) { box(0.22, 1.02, 0.22, C.white, x, 0.51, z, true, saku); const k = new THREE.Mesh(knobGeo, gold); k.position.set(x, 1.13, z); k.castShadow = true; saku.add(k); }
  function post(x, z) { box(0.22, 1.02 * SAKU_K, 0.22, C.white, x, 0.51 * SAKU_K, z, true, saku); const k = new THREE.Mesh(knobGeo, gold); k.position.set(x, 1.02 * SAKU_K + 0.11, z); k.castShadow = true; saku.add(k); }
  function fence(ax, az, bx, bz, skip) {
    const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 0.44), rot = Math.atan2(bx - ax, bz - az) + Math.PI / 2;
    // 前：box(Math.abs(bx - ax) + 0.12, 0.08, Math.abs(bz - az) + 0.12, gold, (ax + bx) / 2, 0.04, (az + bz) / 2, false, saku).userData.obi = true;
    { const obi = box(len + 0.12, 0.08, 0.12, gold, (ax + bx) / 2, 0.04, (az + bz) / 2, false, saku); obi.rotation.y = rot; obi.userData.obi = true; }   // 足もとの金の帯（長いので、透かさない）。2026-12-20：ななめの柵にも合うよう、柵の向きに回す
    for (let i = 0; i <= n; i++) {
      const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
      if (skip && skip(x, z)) continue;
      // 前：if (i % 6 === 0) { post(x, z); continue; }
      // 2026-12-20「角のポールが塗り間違いかな？緑色が入ってる」：柵の両はしは、いつも柱にする。前は、手前の柵の最後（角）にクッションが置かれ、右の柵の最初の柱と重なって、白い柱に緑のクッションがはみ出して見えた。
      //   角の柱は 2 本の柵が同じ所に立てるので、すでに立っている所には立てない（POSTS）
      if (i % 6 === 0 || i === n) { if (!POSTS.has(x.toFixed(2) + ',' + z.toFixed(2))) { POSTS.add(x.toFixed(2) + ',' + z.toFixed(2)); post(x, z); } continue; }
      const p = new THREE.Mesh(padGeo, mat(PASTEL[padN++ % PASTEL.length], { roughness: 0.75 })); p.position.set(x, 0.49 * SAKU_K, z); p.rotation.y = rot;   /* 前：p.position.set(x, 0.49, z) */ p.castShadow = true; saku.add(p);
    }
  }
  fence(X0 + 0.1, FZ, FX, FZ, x => Math.abs(x - GATE.x) < GATE.half);
  // 前：fence(FX, FZ, FX, ZB + 0.3);
  // 2026-12-20「柵の右側が歪んでるの？それともマップの床が歪んでるの？　左側は均等な間隔があいてるのに、右側はおかしい。」
  //   絵の大理石の台を測ると、マットから台のふち（金の線）までの幅は、手前の辺がどこも 1.38、右の辺は手前の角で 1.38・奥へ行くほど細く、奥のはしで 1.04 ほど（絵の床の方がゆがんでいた）。
  //   柵は手前の辺で、台のふちから 0.38 内側に立っているので、右の辺も同じ 0.38 内側になるよう、奥のはしを内へ寄せる（絵の時だけ）
  const FX_OKU = X1 + (HAIKEI ? 0.66 : 0);
  fence(FX, FZ, FX_OKU, ZB + 0.3);
  // 入口のアーチ（白い柱 2 本と、白い半円。てっぺんに金の玉）
  { [-GATE.half, GATE.half].forEach(dx => post(GATE.x + dx, FZ));
    const a = new THREE.Mesh(new THREE.TorusGeometry(GATE.half, 0.09, 10, 28, Math.PI), mat(C.white)); a.position.set(GATE.x, 1.02 * SAKU_K, FZ); a.castShadow = true; saku.add(a);   /* 前：a.position.set(GATE.x, 1.02, FZ) */
    const k = new THREE.Mesh(knobGeo, gold); k.position.set(GATE.x, 1.02 * SAKU_K + GATE.half + 0.16, FZ); saku.add(k); }   /* 前：1.02 + GATE.half + 0.16 */
  // 柵の部品は、1 つずつ別の材質にする（重なった部品だけを透かすため）
  const SAKU = [];
  saku.traverse(o => { if (o.isMesh && !o.userData.obi) { o.material = o.material.clone(); o.material.transparent = true; SAKU.push(o); } });

  // ---- マス：パステルのクッション。上の面に、天気の絵（幼児期の盤と同じ絵：machi_masu_data.js の C の組）を貼る。絵が読めない時は、字 ----
  const KIND = q => q.goal ? 'goal' : q.start ? 'start' : q.tenki;
  const LABEL = { hare: '晴れ', kumori: '曇り', ame: '雨', start: 'スタート', goal: 'ゴール' };
  const plates = [];
  NYUUJI_SQUARES.forEach((q, i) => {
    const kind = KIND(q), col = PASTEL[i % PASTEL.length], pic = window.MASU_E && window.MASU_E.c && window.MASU_E.c[kind];
    const t = canvasTex(384, 384, (g, w, h) => {
      g.fillStyle = col; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fffdf8'; rrect(g, 30, 30, w - 60, h - 60, 44); g.fill();
      g.fillStyle = '#6b7280'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${LABEL[kind].length > 2 ? 62 : 104}px ${FONT}`; g.fillText(LABEL[kind], w / 2, h / 2 + 6);
    });
    if (pic) { const im = new Image(); im.onload = () => { const g = t.image.getContext('2d'), w = 384; g.save(); rrect(g, 30, 30, w - 60, w - 60, 44); g.clip(); g.drawImage(im, 30, 30, w - 60, w - 60); g.restore(); t.needsUpdate = true; }; im.src = pic; }
    const side = mat(col, { roughness: 0.8 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.0, TILE_H, 2.0), [side, side, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), side, side, side]);
    m.position.copy(NODES[i]).add(new THREE.Vector3(0, TILE_H / 2, 0)); m.castShadow = true; m.receiveShadow = true; m.userData.sq = i; mono.add(m); plates.push(m);
  });

  // ---- ゴールのしるし：1 歳の誕生日のケーキ（白い布のテーブルに、2 段のケーキと、ろうそく 1 本）----
  { const g = new THREE.Group(); g.position.copy(HAIKEI ? P(3, 3 + MASU_OKU) : P(4.05, 2)); mono.add(g);   /* 前：P(3, 3) */   // 絵の時は、ゴールのマスの奥（マットの中）
    const cyl = (r, h, c, y, o) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), typeof c === 'string' ? mat(c, o) : c); m.position.y = y; m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    cyl(0.78, 0.9, C.white, 0.45); cyl(0.82, 0.05, gold, 0.03);
    cyl(0.44, 0.26, '#fff0c4', 1.03); cyl(0.3, 0.22, '#f8c3d0', 1.27); cyl(0.03, 0.2, '#8fc7ee', 1.48);
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffd35a', emissive: '#ffb020', emissiveIntensity: 1.2 })); f.position.y = 1.62; g.add(f); }

  // ---- 絵の時：部屋（台・床・壁・窓）は絵にあるので隠し、影だけを受ける見えない床を敷く ----
  if (HAIKEI) {
    room.visible = false;
    const k = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.ShadowMaterial({ opacity: 0.16 })); k.rotation.x = -Math.PI / 2; k.position.set(MID.x, 0.005, MID.z); k.receiveShadow = true; scene.add(k);
  }

  // ---- 赤ちゃん（前の開発段階の駒：../preview/baby_data.js。ひじを伸ばしたままのハイハイ。1P 茶・2P 緑・3P 青・4P 紫）----
  const KIDS = [];
  const GLB = window.BABY_GLB ? Uint8Array.from(atob(window.BABY_GLB), ch => ch.charCodeAt(0)).buffer : null;
  const loader = new GLTFLoader(), texLoader = new THREE.TextureLoader();
  const loadBaby = i => new Promise((res, rej) => { if (!GLB) return rej(new Error('baby_data.js が読めない')); loader.parse(GLB.slice(0), '', g => {
    const obj = g.scene; obj.scale.setScalar(BABY);
    const tex = window.BABY_TEX && window.BABY_TEX[i] ? texLoader.load(window.BABY_TEX[i]) : null;   // 2P〜4P は絵だけを差し替える
    if (tex) { tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; }
    obj.traverse(o => { if (o.isMesh) { o.castShadow = true; if (tex) { o.material = o.material.clone(); o.material.map = tex; o.material.needsUpdate = true; } } });
    const mixer = new THREE.AnimationMixer(obj), action = mixer.clipAction(g.animations.find(a => a.name === 'Crawl') || g.animations[0]);
    action.play(); action.paused = true; res({ obj, mixer, action, move: null, tag: null, sq: 0 });
  }, rej); });
  try { for (let i = 0; i < 4; i++) { const b = await loadBaby(i); b.obj.visible = false; b.obj.position.copy(standPos(0, i)); b.obj.rotation.y = Math.PI / 2; scene.add(b.obj); KIDS.push(b); } }
  catch (e) { return; }                                // 赤ちゃんが読めない時は、マスの一覧のまま
  // 名札（1P なまえ）と、番の子の足もとの輪
  function nameTag(i, name, color) {
    const t = canvasTex(320, 88, (g, w, h) => { g.fillStyle = '#fff'; rrect(g, 4, 4, w - 8, h - 8, 36); g.fill(); g.lineWidth = 6; g.strokeStyle = color; g.stroke();
      g.fillStyle = color; g.beginPath(); g.arc(44, h / 2, 15, 0, 7); g.fill(); g.fillStyle = '#1c1f26'; g.font = `700 40px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(`${i + 1}P ${name}`, 70, h / 2 + 2, w - 86); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(1.75, 0.48, 1); s.renderOrder = 5; scene.add(s); return s;
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 40), new THREE.MeshBasicMaterial({ color: '#2f6fd0', transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);

  // 盤の位置に合わせる（動いている子は、そのまま）。S は盤のページの状態
  function sync() {
    if (typeof S === 'undefined' || RACE.on) return;     // レースの間は、コースの上にいる
    KIDS.forEach((K, i) => {
      const k = S.kids[i]; K.obj.visible = !!k; if (!k) return;
      if (!K.tag) K.tag = nameTag(i, k.name, k.color);
      if (!K.move && K.sq !== k.pos) { K.sq = k.pos; K.obj.position.copy(standPos(k.pos, i)); }
    });
    const cur = S.kids[S.turn], on = cur && S.phase !== 'end' && S.phase !== 'setup';
    ring.visible = !!on; if (on) ring.material.color.set(cur.color);
  }
  // 次のマスへハイハイする
  function step(i, sq, ms) {
    const K = KIDS[i]; if (!K) return;
    const from = K.obj.position.clone(), to = standPos(sq, i);
    K.obj.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);   // glTF の赤ちゃんは +Z が前
    K.action.paused = false; K.action.timeScale = 4;
    K.move = { from, to, t: 0, dur: Math.max(0.05, ms / 1000) }; K.sq = sq;
  }

  // ---- 緊急ミッション：ハイハイレース（2026-12-12「ハイハイレースを乳児期の盤に入れて」）----
  //   決まりと数は、前の乳児期の双六（../preview/babysugoroku.html）と同じ：手を叩く（押す）と速さ +0.32、毎秒ゆるむ（2.0）、いちばん速くて 2.4。1 秒に 7 回叩くと、端から端まで 8 秒ほど。30 秒で打ち切り。
  //   前は託児所の部屋へ移っていたが、この盤は託児コーナーそのものなので、同じマットの上にコースを敷く（マスとケーキは、レースの間だけ隠す）。
  //   コースは 1 人 1 本（マスの段 0〜3 の上）。すべり台の前から、手前の右の柵の方へ這う（赤ちゃんの顔が、カメラから見える向き）。CPU の子は、1 秒に 5〜9 回叩く。
  //   2026-12-24「OK、ハイハイレースをその形に直して」：list に rate（1 秒に何回）がある子は、その速さでひとりでに叩く（人が 2 人以上の時。先に順番に連打した記録で走る）。0 回の子は動かないので、その子は待たずに終わる。
  const RACE = { on: false, phase: 'off', lanes: [], t: 0, limit: 30, x0: -0.7 * SP, len: 3.8 * SP, done: null, kick: 0.32, decay: 2.0, vmax: 2.4, g: new THREE.Group() };
  scene.add(RACE.g);
  const laneZ = k => -k * SP * (HAIKEI ? 1 : 0.85);   // ポリゴンの部屋は奥行きが狭いので、コースの間を少しつめる（4 本目が奥の壁にかからないように）
  const ANIM_PER_V = 4 / (SP / 1.1);                  // 手足の動きの速さ：盤でマスを這う時（1 マスを 1.1 秒・timeScale 4）と同じ比にして、足が滑らないように
  function raceStart(list) {                           // list：[{ cpu, color }]（1P から順）
    RACE.g.clear(); mono.visible = false; ring.visible = false;
    const L = RACE.len, x0 = RACE.x0, n = KIDS.length;
    KIDS.forEach((K, k) => {                           // その子の色のマット
      const c = new THREE.Color((list[k] && list[k].color) || '#cccccc').lerp(new THREE.Color('#ffffff'), 0.55);
      const m = new THREE.Mesh(new THREE.BoxGeometry(L + 1.2, 0.04, SP * 0.8), new THREE.MeshStandardMaterial({ color: c, roughness: 1 }));
      m.position.set(x0 + L / 2, 0.02, laneZ(k)); m.receiveShadow = true; RACE.g.add(m);
    });
    const z0 = laneZ(0) + SP / 2, z1 = laneZ(n - 1) - SP / 2, w = z0 - z1, zm = (z0 + z1) / 2;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, w), new THREE.MeshStandardMaterial({ color: '#ffffff' })); st.position.set(x0, 0.045, zm); RACE.g.add(st);   // スタートの線
    const chk = canvasTex(64, 256, (g, cw, ch) => { const s = cw / 8; for (let x = 0; x < cw; x += s) for (let y = 0; y < ch; y += s) { g.fillStyle = Math.round((x + y) / s) % 2 ? '#222' : '#fff'; g.fillRect(x, y, s, s); } });
    chk.wrapT = THREE.RepeatWrapping; chk.repeat.set(1, n);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, w).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: chk })); gl.position.set(x0 + L, 0.05, zm); RACE.g.add(gl);   // ゴールの線（白黒）
    [z0 + 0.2, z1 - 0.2].forEach(z => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 12), gold); p.position.set(x0 + L, 0.9, z); p.castShadow = true; RACE.g.add(p); });
    const sg = canvasTex(256, 100, (g, gw, gh) => { g.fillStyle = '#fff'; g.fillRect(0, 0, gw, gh); g.fillStyle = '#d33'; g.font = `700 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ゴール', gw / 2, gh / 2 + 4); });
    const bd = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.7), new THREE.MeshStandardMaterial({ map: sg })); bd.position.set(x0 + L, 1.9, z1 - 0.2); bd.rotation.y = Math.atan2(cam.position.x - bd.position.x, cam.position.z - bd.position.z); RACE.g.add(bd);   // 奥の柱の看板（カメラの方へ向ける。絵の部屋とポリゴンの部屋でカメラがちがうので、計算する）
    RACE.lanes = KIDS.map((K, k) => {
      K.move = null; K.obj.position.set(x0 - 0.35, 0.04, laneZ(k)); K.obj.rotation.y = Math.PI / 2; K.action.paused = true;   // +x（ゴールの方）を向く
      return { i: k, v: 0, x: 0, done: false, time: null, claps: 0, cpu: !!(list[k] && (list[k].cpu || list[k].rate !== undefined)), rate: list[k] && list[k].rate !== undefined ? list[k].rate : 5 + Math.random() * 4, acc: 0 };
    });
    RACE.on = true; RACE.phase = 'ready'; RACE.t = 0;
  }
  const raceGo = () => new Promise(res => { RACE.done = res; RACE.t = 0; RACE.phase = 'run'; });   // 全員ゴールか 30 秒で、結果 [{ i, time, x, claps }] を返す
  function raceClap(i) {
    if (!RACE.on || RACE.phase !== 'run') return false;
    const L = RACE.lanes[i]; if (!L || L.done) return false;
    L.v = Math.min(RACE.vmax, L.v + RACE.kick); L.claps++; return true;
  }
  function raceUpdate(dt) {
    if (!RACE.on || RACE.phase !== 'run') return;
    RACE.t += dt;
    RACE.lanes.forEach(L => {
      if (L.done) return;
      if (L.cpu) { L.acc += dt * L.rate; while (L.acc >= 1) { L.acc--; raceClap(L.i); } }
      L.v *= Math.exp(-RACE.decay * dt);
      L.x = Math.min(RACE.len, L.x + L.v * dt);
      const K = KIDS[L.i]; K.obj.position.x = RACE.x0 - 0.35 + L.x;
      if (L.v > 0.03) { K.action.paused = false; K.action.timeScale = L.v * ANIM_PER_V; K.mixer.update(dt); } else K.action.paused = true;
      if (L.x >= RACE.len) { L.done = true; L.time = RACE.t; K.action.paused = true; }
    });
    if (RACE.lanes.every(L => L.done || (L.cpu && !L.rate)) || RACE.t >= RACE.limit) {
      RACE.phase = 'end'; RACE.lanes.forEach(L => { KIDS[L.i].action.paused = true; });
      const f = RACE.done; RACE.done = null;
      setTimeout(() => f && f(RACE.lanes.map(L => ({ i: L.i, time: L.time, x: L.x, claps: L.claps }))), 1200);
    }
  }
  function raceEnd() {                                 // コースを片づけて、マス・ケーキ・赤ちゃんを盤へ戻す
    RACE.on = false; RACE.phase = 'off'; RACE.g.clear(); mono.visible = true;
    KIDS.forEach(K => { K.sq = -1; K.action.paused = true; K.obj.rotation.y = Math.PI / 2; });
    sync();
  }

  // ---- 1 歳の誕生日：変身（2026-12-12「選び取りのカードと変身も乳児期の盤に入れて」）----
  //   前の乳児期の双六（../preview/babysugoroku.html の statusScreen・transformFx・loadGirl）と同じ演出・同じモデル：
  //   その子の色の赤ちゃんが、その場でハイハイ → 光りながら回って小さくなる → 白く光る → 願いのキャラ（公園と同じ Meshy-7 の園児のモデル。ネットから読む）がぽんと出て、手を振る。
  //   盤の窓（board_nyuuji.html の 1 歳の誕生日の窓）の中に、マップとは別の小さなキャンバスを置いて描く。
  const CDN = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3GwpWtG5fM78b93azm2hwNWzjTa/';
  const KIDS_M7 = {   // キャラ → [モデル, 1〜4P の色違いの絵]（前の乳児期の双六・公園 park12.html の KIDS_M7 と同じ）
    // 2026-12-27「OK、公園と対決と変身の娘も入れ替えて」：6 人とも SD の娘に（dougu/sd_ban_e。盤 machi3d.js の KID_SRC と同じ）。前の表は下に残す
    '元気少女': ['26811686-321f-4f3d-874f-4c57501a0411.zip', ['01a2b8ba-a9b3-4a9c-858d-e98e4b9de525.jpg', '501e2268-ac5e-49bc-b93e-b00379cb712e.jpg', '53f3a7db-86e6-4db0-a965-1fa200cdc6d7.jpg', 'd14a8d37-1bde-48dd-ba5c-00e7946d34cd.jpg']],
    'お嬢様': ['085ba800-bf8e-4f40-987d-a123434eb415.zip', ['0470149f-e42e-4d8e-a788-169944d88051.jpg', 'fe2f0c4c-e7ba-46e5-9013-82ce979204f7.jpg', 'ccda4c1c-0049-4b3b-ac96-3ffc148040b6.jpg', '1a4d12a6-7211-4c48-9731-c6f21f2b7cc7.jpg']],
    '秀才少女': ['23872de8-1341-450f-a54a-56c8377d4a7c.zip', ['219f6c25-3ccd-431d-b5e8-03280db9f49f.jpg', 'aac9b644-0809-4775-b01b-07bded9ff0fa.jpg', '16cfa16e-ac45-499b-9442-247c0e156689.jpg', '1a3bc6fe-3e73-485d-85ae-c511073dc1fd.jpg']],
    'ギャル少女': ['9f6ae225-58ef-4524-8d2c-97f9f818cb98.zip', ['d129d26f-424b-4d25-bfb4-f8f81a9bbe38.jpg', '0526ccb1-e9d3-4c0d-87e2-2fc9cb63a4da.jpg', '56e8633c-67ad-4bcd-9bc4-c0cd4b1388b0.jpg', 'bf42bbb4-6795-48fd-9bd0-e33eadd843f6.jpg']],
    '芸術少女': ['2b154a32-cb14-411c-b7ce-52156283c73f.zip', ['186b49de-bd1d-4725-9b99-43ef93e8cf87.jpg', 'c1f91a09-9e3f-4f29-86f7-465a53d3d91f.jpg', '952d3a69-4268-402d-85e8-5876d281a169.jpg', '99435d6a-5a12-4228-94dd-b7483266fef7.jpg']],
    'わんぱく少女': ['64b80e41-5c15-40fa-b07a-ce2547e2362d.zip', ['bf2ab447-5021-456a-844e-17ce4775941f.jpg', 'd803b080-e0cc-487b-bd90-862ee6c4e697.jpg', '37d35a15-6d64-41e3-9c45-7e08bb1e8ed1.jpg', 'cb9772d5-b8c7-43d7-9b14-48481059cb2e.jpg']],
  };
  // 前の表（SD の前。2026-12-27 まで）：
  //   // 2026-12-27「この色で決定、盤・公園・学校・対決の娘を入れ替えて」：元気少女を横ポニーテールの娘に（map/kinder_pony/genki_yoko2_m71_v2_karui.glb と 1〜4p_tex.jpg）。前は meshy7/genki_g2_m7_v17（0ea6bb97-c953-4bbc-9de1-37c7757c9407）、絵は 4f258e40-0432-463b-9ec7-3dcfa1a7f084 ほか
  //   '元気少女': ['eae0c3a4-bb3e-43d7-9fad-a044a5caa2a3.zip', ['85f90dc3-f281-4896-86c2-298c1a2cd070.jpg', '4581070b-f8f5-4732-abca-d4ab1d6772a7.jpg', '1c221af9-5c0e-433b-aa69-ede70356029f.jpg', 'a21f8720-cfb5-4e20-a6f2-48a160b245af.jpg']],
  //   'お嬢様': ['f94037ad-5ef8-4b93-bddf-f35e71395e9e.zip', ['41269e65-6526-44e3-8adf-67e8549be27c.jpg', '4c0e4618-d63f-40ce-ae96-edfc9a4163c6.jpg', '44b2374e-c245-499b-bff7-3554f820e84f.jpg', '34018bf6-cca6-46d4-a479-0734855bfe3a.jpg']],
  //   '秀才少女': ['cdb0b8e8-45e1-415d-b895-7e9a5e77fce8.zip', ['09ee78a4-49f5-45fd-8bb3-dfdae0e37b7d.jpg', 'f8e2d31b-5647-4e72-ba55-38c60e5bef72.jpg', 'b6579905-6729-4612-a3e5-d2f17bca569a.jpg', '9f20aefd-79f0-4889-b4a2-b13094a73cca.jpg']],
  //   'ギャル少女': ['746dcb98-e8cb-49cd-94ad-f1a5afe8212b.zip', ['85dede86-8943-4649-be18-4b83a42341f9.jpg', '01a5fd79-dc14-4c49-9779-1c17c70a524c.jpg', 'b2c66b52-0055-492c-b661-0c020856a163.jpg', '038752d7-0157-408a-9298-c6a31e6092b1.jpg']],
  //   '芸術少女': ['48e758a9-36aa-4762-9cc7-daaa44974fef.zip', ['1611bbc0-8db9-43bb-af26-cdd9485b75cb.jpg', 'a5cfb1f9-ec00-4647-8301-ab2ae64a1dd4.jpg', '1a7ccda4-77a7-4992-b936-9b8d7d7b1739.jpg', '8bd2d185-1cca-4ef3-810b-1d4a2a42c48b.jpg']],
  //   'わんぱく少女': ['d0594ee3-11fc-4ee8-8a32-216193527341.zip', ['a3847206-2c0f-41e4-a791-bb8cddc001cb.jpg', 'bdd98594-1704-42a7-8d89-a6b4547d0861.jpg', '3f8395f3-044c-4650-84b0-1c8fd8ae5814.jpg', 'f2796fbc-fabc-47c9-9064-2436c809a0d6.jpg']],
  const KIDS_M7_ADJ = {};   // 前：{ 'ギャル少女': 0.9 }。SD の 6 人は背がそろっているので、手直しは要らない（2026-12-27）
  const HEN = { r: null, el: null, flash: null, scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(26, 3 / 4, 0.1, 50), baby: null, girl: null, fx: null, glow: null };
  const HEN_BABY_CAM = { pos: new THREE.Vector3(1.6, 1.3, 3.4), at: new THREE.Vector3(0, 0.25, 0) };   // 四つんばいで背が低いので、キャラの時より近く・低く（前と同じ）
  // → 2026-12-12「変身前の乳児の位置、真ん中に持って来て欲しい」：窓の真ん中より上・少し右に出ていたので、向きは変えずにカメラごと上へ 0.2・右へ 0.07 ずらした（カメラが右へ動くと、赤ちゃんは左へ寄る）
  HEN_BABY_CAM.pos.add(new THREE.Vector3(0.063, 0.2, -0.030)); HEN_BABY_CAM.at.add(new THREE.Vector3(0.063, 0.2, -0.030));
  // 2026-12-12「変身したキャラを窓の中でもう少し大きく見せて」：同じ向きのまま、キャラに 2/3 ほどの近さまで寄り、見る高さをキャラの真ん中に下げた（前：pos (0.9, 1.05, 3.6)・at (0, 0.5, 0)。赤ちゃんの時のカメラは、そのまま）
  // → 2026-12-12「もう少し大きい方が良い」：同じ向きのまま、さらに 0.84 倍の近さへ（前：pos (0.6, 0.79, 2.4)・at (0, 0.42, 0)）
  const HEN_GIRL_CAM = { pos: new THREE.Vector3(0.504, 0.731, 2.016), at: new THREE.Vector3(0, 0.42, 0) };
  const henCam = c => { HEN.cam.position.copy(c.pos); HEN.cam.lookAt(c.at); };
  function henInit() {
    if (HEN.r) return;
    HEN.r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); HEN.r.setPixelRatio(Math.min(devicePixelRatio, 2)); HEN.r.outputColorSpace = THREE.SRGBColorSpace;
    HEN.scene.add(new THREE.HemisphereLight(0xffffff, 0xe6ddd4, 2.2));
    const k = new THREE.DirectionalLight(0xffffff, 1.5); k.position.set(3, 6, 4); HEN.scene.add(k);
    const f = new THREE.DirectionalLight(0xffffff, 0.6); f.position.set(-4, 2, -3); HEN.scene.add(f);
    HEN.glow = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 16), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    HEN.glow.position.set(0, 0.4, 0); HEN.scene.add(HEN.glow);
    // 足もとの丸い影（宙に浮いて見えないように。2026-12-12 窓の見た目を整えた時）
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(90,70,80,.32)'); gr.addColorStop(1, 'rgba(90,70,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.002; HEN.scene.add(sh);
  }
  function henClose() { [HEN.baby, HEN.girl].forEach(m => m && HEN.scene.remove(m.root)); HEN.baby = HEN.girl = null; HEN.fx = null; if (HEN.glow) HEN.glow.material.opacity = 0; }
  async function henOpen(el, i, flash) {               // その子の色の赤ちゃんを、窓の中で、その場でハイハイさせる
    henInit(); henClose(); HEN.el = el; HEN.flash = flash || null; el.appendChild(HEN.r.domElement);
    const b = await loadBaby(i); b.obj.scale.setScalar(0.5); b.action.paused = false; b.action.timeScale = 1;
    const pivot = new THREE.Group(); pivot.add(b.obj); pivot.rotation.y = 0.85;
    HEN.baby = { root: pivot, mixer: b.mixer }; HEN.scene.add(pivot); henCam(HEN_BABY_CAM);
  }
  function kidTex(root, url) {                         // モデルに、その子の色の絵を貼る（前と同じ。金属 0・ざらつき 1・光らせない）
    root.traverse(o => { if (o.isMesh && !/^Icosphere/.test(o.name)) [].concat(o.material).forEach(m => {
      m.metalness = 0; m.roughness = 1; m.metalnessMap = null; m.roughnessMap = null; m.emissiveMap = null; m.emissive.setRGB(0, 0, 0); m.needsUpdate = true;
      m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n diffuseColor *= texture2D(map, vMapUv, -2.0);\n#endif'); }; m.customProgramCacheKey = () => 'kid-kukkiri'; }); });   // 絵の縮め方を 2 段弱める（盤の街と同じ）
    return new Promise(res => texLoader.load(url, t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace;
      root.traverse(o => { if (o.isMesh && !/^Icosphere/.test(o.name)) [].concat(o.material).forEach(m => { m.map = t; m.needsUpdate = true; }); }); res(); }, undefined, () => res()));
  }
  function loadGirl(genre, i) {                        // 願いのキャラ（大きさの合わせ方も前と同じ：首の関節の高さで、身長 1.0）。読めない時は null
    const m7 = KIDS_M7[genre]; if (!m7) return Promise.resolve(null);
    const adj = KIDS_M7_ADJ[genre] || 1;
    return new Promise(res => loader.load(CDN + m7[0], async gltf => {
      const root = gltf.scene, box = new THREE.Box3();
      await kidTex(root, CDN + m7[1][i % 4]);         // 色の絵が届いてから出す（白いまま変身しないように）
      root.traverse(o => { if (o.isMesh && !/^Icosphere/.test(o.name)) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox); } });
      root.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (/^Icosphere/.test(o.name)) o.visible = false; } });
      let neckY = null;
      root.traverse(o => { if (!o.isSkinnedMesh || neckY !== null || /^Icosphere/.test(o.name)) return; const j = o.skeleton.bones.findIndex(b => b.name === 'neck'); if (j >= 0) neckY = o.skeleton.boneInverses[j].clone().invert().elements[13]; });
      const k = ((neckY !== null && neckY - box.min.y > 0.1) ? 0.438 / (neckY - box.min.y) : 1 / (box.max.y - box.min.y)) * adj;
      root.scale.setScalar(k); root.position.y = -box.min.y * k; root.rotation.y = 0.35;
      const pivot = new THREE.Group(); pivot.add(root);
      const mixer = new THREE.AnimationMixer(root), actions = {}; gltf.animations.forEach(c => { actions[c.name] = mixer.clipAction(c); });
      res({ root: pivot, mixer, actions });
    }, undefined, () => res(null)));
  }
  const henGo = girl => new Promise(res => { HEN.fx = { t: 0, girl, res, swapped: false }; });   // 変身：終わったら返る
  function henUpdate(dt) {
    if (!HEN.r || !HEN.el || !HEN.el.offsetParent) return;   // 窓が閉じている時は描かない
    const w = HEN.el.clientWidth, h = HEN.el.clientHeight;
    if (w && HEN.r.domElement.width !== Math.round(w * HEN.r.getPixelRatio())) { HEN.r.setSize(w, h, false); HEN.cam.aspect = w / h; HEN.cam.updateProjectionMatrix(); }
    [HEN.baby, HEN.girl].forEach(m => m && m.mixer.update(dt));
    const F = HEN.fx;
    if (F) {
      F.t += dt;
      if (!F.swapped) {                                // 0〜0.8 秒：回って縮み、光が大きくなる
        const u = Math.min(1, F.t / 0.8);
        if (HEN.baby) { HEN.baby.root.rotation.y += dt * (6 + 20 * u); HEN.baby.root.scale.setScalar(Math.max(0.001, 1 - u * u)); }
        HEN.glow.material.opacity = 0.9 * u; HEN.glow.scale.setScalar(0.6 + 1.6 * u);
        if (u >= 1) {
          F.swapped = true; F.t = 0;
          if (HEN.flash) { HEN.flash.style.opacity = 1; setTimeout(() => { HEN.flash.style.opacity = 0; }, 120); }
          if (F.girl) {
            if (HEN.baby) HEN.scene.remove(HEN.baby.root);
            HEN.girl = F.girl; HEN.scene.add(F.girl.root); F.girl.root.scale.setScalar(0.001); henCam(HEN_GIRL_CAM);
            const wave = F.girl.actions.Wave || F.girl.actions.Idle; if (wave) wave.reset().play();
          } else if (HEN.baby) HEN.baby.root.scale.setScalar(1);   // キャラが読めなかった時は、赤ちゃんのまま
        }
      } else {                                         // 0〜0.5 秒：キャラがぽんと出て、光が消える
        const u = Math.min(1, F.t / 0.5);
        if (HEN.girl) HEN.girl.root.scale.setScalar(Math.max(0.001, u < 1 ? 1.12 * Math.sin(u * Math.PI / 2) + (u > 0.8 ? (1 - 1.12) * (u - 0.8) / 0.2 : 0) : 1));
        HEN.glow.material.opacity = 0.9 * (1 - u);
        if (u >= 1) { HEN.fx = null; HEN.glow.material.opacity = 0; F.res(); }
      }
    }
    HEN.r.render(HEN.scene, HEN.cam);
  }

  // ---- 描く ----
  function resize() { const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(view); resize();
  // 柵を透かす：カメラから見て、赤ちゃんより手前にあって、画面の上で赤ちゃんに重なる部品だけを、うすくする
  const SUKE = { opacity: 0.22, haba: 0.9, hayasa: 8 };   // うすさ・重なりと見なす広さ（赤ちゃんのまわり、およそ何マス分か）・変わる速さ
  const _a = new THREE.Vector3(), _b = new THREE.Vector3();
  function sukasu(dt) {
    const w = view.clientWidth / 2, h = view.clientHeight / 2; if (!w) return;
    const kids = KIDS.filter(K => K.obj.visible).map(K => {
      _a.copy(K.obj.position); _a.y += 0.3; const d = _a.distanceTo(cam.position); _b.copy(_a); _b.y += SUKE.haba; _a.project(cam); _b.project(cam);
      return { x: _a.x * w, y: _a.y * h, d, r: Math.abs(_b.y - _a.y) * h };
    });
    SAKU.forEach(o => {
      o.getWorldPosition(_a); const d = _a.distanceTo(cam.position); _a.project(cam); const x = _a.x * w, y = _a.y * h;
      const on = kids.some(k => d < k.d && Math.hypot(x - k.x, y - k.y) < k.r);
      o.material.opacity += ((on ? SUKE.opacity : 1) - o.material.opacity) * Math.min(1, dt * SUKE.hayasa);
    });
  }
  // ---- ゴールした赤ちゃんへ寄る（2026-12-17「各ブロックでゴールした時、娘にズームが寄る演出が欲しい」）----
  //   盤の goalIn から MAP3D.zoom(i, hold) を呼ぶ。背景が 1 枚絵なので、カメラは動かさない（動かすと絵と 3D がずれる）。
  //   代わりに、絵とキャンバスを重ねた枠（view）ごと ZOOM_S 倍に拡大し、その赤ちゃんが画面のまん中に来るように寄せる（端に空きが出ないところで止める）。
  //   拡大でぼやけないよう、寄る間はキャンバスの細かさも ZOOM_S 倍にする。寄る・もどるは ZOOM_IN・ZOOM_OUT ミリ秒（Claude の仮）。手は振らない（幼児期から）
  const ZOOM = { on: false }, ZOOM_S = 2.4, ZOOM_IN = 900, ZOOM_OUT = 900, PR = () => Math.min(devicePixelRatio, 1.5), ZOOM_MUKI = 6;
  const zoomEl = HAIKEI ? view : renderer.domElement;   // 絵が無い時（?e=0）は、キャンバスだけを拡大する
  function zoom(i, hold = 2000) {
    const K = KIDS[i], w = view.clientWidth, h = view.clientHeight; if (!K || !w) return Promise.resolve();
    const p = K.obj.position.clone(); p.y += 0.35; p.project(cam);   // 赤ちゃんの体のまん中あたりの、画面の上の位置
    const bx = (p.x + 1) / 2 * w, by = (1 - p.y) / 2 * h, s = ZOOM_S;
    const tx = Math.min(0, Math.max(w - s * w, w / 2 - s * bx)), ty = Math.min(0, Math.max(h - s * h, h / 2 - s * by));
    ZOOM.on = true; renderer.setPixelRatio(PR() * s); resize();
    // 2026-12-17「寄る間だけ赤ちゃんをこちらへ向かせて」：寄る間は、カメラの方へ向きを変え、もどる時に元の向きへもどす（向きを変える速さは ZOOM_MUKI。下の frame）
    ZOOM.K = K; ZOOM.yaw0 = K.obj.rotation.y; ZOOM.want = Math.atan2(cam.position.x - K.obj.position.x, cam.position.z - K.obj.position.z);   // glTF の赤ちゃんは +Z が前
    zoomEl.style.transformOrigin = '0 0'; zoomEl.style.transition = `transform ${ZOOM_IN}ms ease-in-out`; zoomEl.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
    return new Promise(res => setTimeout(() => {
      zoomEl.style.transition = `transform ${ZOOM_OUT}ms ease-in-out`; zoomEl.style.transform = ''; ZOOM.want = ZOOM.yaw0;
      setTimeout(() => { ZOOM.on = false; if (ZOOM.K) ZOOM.K.obj.rotation.y = ZOOM.yaw0; ZOOM.K = null; renderer.setPixelRatio(PR()); resize(); res(); }, ZOOM_OUT);
    }, ZOOM_IN + hold));
  }
  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.1);
    KIDS.forEach((K, i) => {
      if (K.move) { const m = K.move; m.t += dt; const u = Math.min(1, m.t / m.dur); K.obj.position.lerpVectors(m.from, m.to, u); K.mixer.update(dt);
        if (u >= 1) { K.move = null; K.action.paused = true; } }
      // if (K.tag) { K.tag.visible = K.obj.visible; …   前（2026-12-17 まで）。寄っている間は、名札を隠す（顔に重なるので）
      if (K.tag) { K.tag.visible = K.obj.visible && !ZOOM.on; K.tag.position.copy(K.obj.position).add(new THREE.Vector3(0, 1.25, 0)); }
    });
    if (ring.visible && typeof S !== 'undefined' && KIDS[S.turn]) { ring.position.copy(KIDS[S.turn].obj.position); ring.position.y = TILE_H + 0.02; }
    if (ZOOM.K) { const o = ZOOM.K.obj.rotation, d = Math.atan2(Math.sin(ZOOM.want - o.y), Math.cos(ZOOM.want - o.y)); o.y += d * Math.min(1, dt * ZOOM_MUKI); }   // 寄る間：赤ちゃんの向きを、近い回り方でなめらかに変える（2026-12-17）
    raceUpdate(dt); henUpdate(dt);
    sukasu(dt);
    if (view.clientWidth) renderer.render(scene, cam);
  }
  window.MAP3D = { ready: true, sync, step, zoom, race: { start: raceStart, go: raceGo, clap: raceClap, end: raceEnd, get t() { return RACE.t; }, state: RACE }, henshin: { open: henOpen, loadGirl, go: henGo, close: henClose, state: HEN }, KIDS, cam, plates, room, saku, mono, SAKU, haikei: HAIKEI, scene, THREE };   // cam より後ろは確かめ用
  wrap.dataset.ready = '1';
  sync(); frame();
  if (typeof takujiReady === 'function') takujiReady();
})();
