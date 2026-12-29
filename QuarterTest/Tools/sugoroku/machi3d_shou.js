// 双六の盤の 3D マップ（小学期の街。道 ＋ 仮の建物。2026-12-17）
// 「OK、小学期の街を道だけで進めて」：小学期の盤の道は D 案（8 の字 ＋ 地上の線路。跨線橋と踏切。ゴールは駅前。図は shou_map_kouho.html）に決まった。
//   その道を 3D で置いた物。建物・景色・マスの中身は、まだ無い（道だけの街を見てから決める）。駅と電車は、箱の仮の形。
//   → 同じ日「まずは仮で、建物候補を置いて欲しいが、幼児期とは別にしたい」：建物の候補を、仮の箱で置いた（下の「建物の候補」。種類と場所を見るための物で、本番の形はまだ無い）
// ・今は「街のマップ（見るだけ）」（machi.html?ki=shou）から読む。幼児期の街（machi3d.js）と同じ名前の口（MAP3D.free・shoukai・shoukaiSkip・shoukaiJi）を出すので、ページは同じ書き方で使える
// ・幼児期の街のファイルには手を入れず、別のファイルにした（小学期は、分かれ道・高さのある道・線路が要るので。盤を作る時に、どうまとめるかを決める）
// ・大きさの決め（マスの間隔 2.6・子どもの大きさ・明かり・色）は、幼児期の街と同じ
// ・数・色・形は、どれも Claude の仮
(async () => {
  const wrap = document.getElementById('map3d');
  if (!wrap) return;
  let THREE, GLTFLoader, OrbitControls, renderer;
  try {
    THREE = await import('three');
    ({ GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'));
    ({ OrbitControls } = await import('three/addons/controls/OrbitControls.js'));
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (e) { return; }

  // ---- 決めごと ----
  const SP = 2.6;                                      // マスの間隔（幼児期の街と同じ）
  const HASHI = 3.0;                                   // 跨線橋の上の高さ（電車と、下を通る子どもの頭より上）
  const PS = 0.62, KID_BIG = 1.6, KID_K = KID_BIG / 1.2, KID_H = 1.7321 * PS * KID_BIG;   // 子どもの大きさ（幼児期の街と同じ決め）
  // ---- 盤（2026-12-23「OK、その範囲で小学期の盤を作って」）----
  //   盤のページ（board_shou.html）から読んだ時は、子どもが道を歩き、カメラが番の子を追いかける。街のマップ（machi.html。<div id="map3d" data-jiyuu="1">）から読んだ時は、今までどおり手で動かすだけ
  const ASOBU = !wrap.dataset.jiyuu;
  const C = { grass: '#9cc173', /* 前：'#b2d494'（2026-12-18 ジオラマの芝生の色に） */ road: '#e8d6b0', masu: '#f7efdc', stone: '#ccc7bd', iron: '#b2b8bf', hashi: '#9fc4cf', hashira: '#c9d3d8', jari: '#b9b2a6', rail: '#6d7075', makura: '#8c6f55',
              eki: '#e4e8ee', yane: '#8a93a0', densha: '#3f8fd6', mado: '#dff0ff', kiiro: '#f2c200', kuro: '#333a44', start: '#3a9a5b', goal: '#d94c4c', wakare: '#2f6fd0' };
  const CDN = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3GwpWtG5fM78b93azm2hwNWzjTa/';
  // 子どものモデル：小学期の 6 人（1P 赤・2P 緑・3P 青・4P 紫）
  //   2026-12-27「小学期の３D使ってないんじゃない？」「小学期の３Dは全部完成してるよ」「小学期の盤の娘を入れ替えて」：幼稚園児の体から、小学期の体に入れ替えた。
  //   もとは preview/meshy7/ の glb（名前は下の右はし）と dougu/shou_iro/ の絵。凹凸の絵を抜いて軽くした物（dougu/shou_karui.mjs）を CDN に上げてある。前の幼稚園児の体は、幼児期の街（machi3d.js）と同じ物
  // 2026-12-27「進めて」：SD（2.5 頭身・背 105cm）の 6 人に入れ替えた。軽くした物（dougu/sd_karui.mjs・sd_karui_e.py → dougu/sd_ban_sh/）を CDN に上げてある
  const KID_SRC = {
    '元気少女': ['76a8f8af-1bb0-4a2b-91f0-7f9cd76c35ff', ['d5baf508-257f-4806-9e2a-0fc5476cb031', 'ac067918-75df-4f9e-bcca-bf9004338ffb', '54c684d6-505c-4c62-bb29-a547f067f47f', '1f00ff2a-17cf-4f47-9a22-038d51269438']],   // map/shou_sd/genki_sh_1p〜4p_te3
    'お嬢様': ['bff772b0-4a95-4499-9f9a-0cdd4f81c99a', ['4b9ef56a-9bee-48fb-9e3d-199482f8befe', '93139763-f328-44e9-9704-21da076cac3a', '35138deb-f1ae-4ad9-920a-cbe950892cc7', '945d84d6-2702-4e3d-94ff-ee6b5582c173']],   // map/shou_sd/ojou_sh_1p〜4p_te11
    '秀才少女': ['6cb56780-e7d8-4c19-95ac-bea01a67c6a2', ['5755fbbf-6fdc-4cc0-8c48-153c433c1d63', 'cbc97adb-8bab-44a8-9be9-1122b30f0f6b', '0418480b-c0ba-44fc-b88c-a40e4c1dd85e', '2206d6fb-cca0-4f06-99d3-75cf02ff44e9']],   // dougu/sd_iro/s4_shusai_1p〜4p_te2
    'ギャル少女': ['a32afd01-a619-4ee4-a0f7-e48d100301f1', ['b316a700-42d5-4e3f-b5b4-4cae086532df', '5228a2cb-9b00-4446-abb5-14cd9de4d2cb', '5c793c0e-a35d-4caf-a3b2-d7bded5a004d', 'f8e61f0e-103f-41ae-a9bd-fe6e664861b8']],   // dougu/sd_iro/s4_gal_1p〜4p
    '芸術少女': ['07e5b795-a3cb-4502-b280-a31e13a18694', ['ae935fe0-bc22-4dd2-bfad-739e2af66cef', '11a6d5a4-b008-49a9-944d-39ef05182a37', '9021c2c5-64b8-477e-ba38-c8c3ef38e10d', 'fd814fab-f0dd-4138-b234-b8470bb962f5']],   // dougu/sd_iro/s4_art_1p〜4p_te2
    'わんぱく少女': ['d003dea3-7bae-4b45-917b-5d38f73927b7', ['fc3d2e51-e7fe-46a0-a5e5-5c97b13a58e4', 'e23e7944-1ee6-471c-bd32-e45b7e45baa0', '659bbf1d-65b3-4fed-b793-c04948274ac8', 'c780a35d-10bc-452d-920a-a35cf0ddc2b4']],   // dougu/sd_iro/s4_wanpaku_1p〜4p_te2
  };
  /* 前（SD の前の、小学期の体。2026-12-27 まで）
  const KID_SRC = {
    '元気少女': ['ef3320c9-ed6f-4a2b-8ccd-4ad25c17cea3', ['4e557f86-b93c-4dd0-8bd9-2da6e6caeb17', '4607a464-c688-4623-8b49-beee25a31d67', '2367122d-59bf-4f1a-b09f-426e7ec091f5', 'f3e20875-00b8-42b6-b6d6-4177b8f44caa']],   // genki_e4_m7_v11
    'お嬢様': ['9f00d1cb-0532-40ae-bbb6-b08357bf714e', ['931059c6-7242-439c-aa7e-e53b4c165e05', '63c272aa-d938-4370-923c-de2a6c7474f2', 'c6d75318-7046-4785-a904-0706260976a1', '014ca3e7-cb58-4b1f-8767-b85630008a66']],   // ojou_e3_m7_v12
    '秀才少女': ['6ff23398-03a0-4e7a-9bad-eac3a9d556f1', ['5900a557-187c-4667-8780-09361d6a8e67', 'e57d3751-cb58-4754-b4ca-afda82dd1add', 'bc07ddd2-c4f7-4103-8428-08227c811a08', '6c6f3fa8-cf78-46d4-8ae5-1fef0db447c7']],   // shusai_e3_m7_v9
    'ギャル少女': ['b1a088c1-7d4b-4d88-bd14-e3cb9a4051d6', ['1bc4e5fe-1500-4a07-aa2a-3b4fac5887c3', '7a5624c4-9fa4-42ce-ae86-7d4508b57ef0', '2f38a73a-b58a-455e-b486-9d9e1de00a99', '869e1e6e-053e-49e8-b970-95efef7b7a9d']],   // gal_e3_m7_v7
    '芸術少女': ['2d913854-c656-4d8c-b80d-97aa7252ef7d', ['3fd5cb83-6c9f-410d-9965-857f78844cf5', 'b4b03539-ffd3-454a-bbdb-cd7f255e030c', '6d250367-8af4-4588-b5a1-34f205a99ddc', 'bba45406-6bc7-44a0-aa34-0c8c7ddc0cdf']],   // art_e3_m7_v5
    'わんぱく少女': ['5413c9c6-cd71-48bc-894b-034296e4b1f5', ['a64ef40c-e985-426a-bb98-5aa848cbbff2', '5aa0631f-df3d-410f-81f4-40a80a0c9d4c', 'ae146b36-997a-45c7-9dc5-02912fcac96a', 'e12ae1d7-3737-4386-aa75-9578d094caae']],   // wanpaku_e3_m7_v4
  };
  */
  // 前（幼稚園児の体）：const KID_ADJ = { 'ギャル少女': 0.9 };   大きさは、首の骨の高さが 0.438 × KID_H になるように合わせていた
  //   → 小学生は脚が長く、首の位置が高いので、その合わせ方だと幼児より小さくなる。モデルは 6 人とも本当の身長（頭まで 1.16〜1.2 m）で作ってあるので、同じ倍率を掛けるだけにした。
  //   KID_M：1 m が街のいくつになるか。幼児期の街の子（0.934 m のモデルが 1.407）と同じ倍率なので、頭の大きさは幼児期と同じで、背だけが伸びる
  const KID_M = 1.507, KID_SE = 1.05 * KID_M, KID_NOBI = KID_SE - 1.407;   // KID_SE：背の高さ／KID_NOBI：幼稚園児の体より高くなった分（名札・寄りのカメラを、その分だけ上げる）。SD の前の体は 1.16 だった（2026-12-27）
  const SLOT = [[-0.5, 0.45], [0.5, 0.45], [-0.5, -0.5], [0.5, -0.5]];   // 1 マスを 4 つに分けて立つ（幼児期の街と同じ）

  // ---- 道（shou_map_kouho.html の D 案と同じ点。x：左→右、z：手前→奥、高さ 0＝地面・1＝跨線橋の上）----
  //   区間：S＝スタートから分かれ道まで／L＝遠回り（跨線橋を渡る）／R＝近道（踏切を渡る）／M＝合流してからゴール（駅前）まで
  // 2026-12-24「硬貨2倍を外して、短いマップを作って」（「現状のマップを標準として、マス目を減らしたマップを作る方が良い」「配置物が変わらなければ容量的には地面だけ」）：
  //   短いマップは、合流（13, 6）から駅前のゴール（13, 10）へまっすぐ上がる。ロータリーのまわりの道は無い。建物・線路・ほかの道は同じ。盤（board_shou.html）は window.SHOU_MAP、街のマップは machi.html?ki=shou&map=mijikai で選ぶ
  const MIJIKAI = (window.SHOU_MAP || new URLSearchParams(location.search).get('map')) === 'mijikai';
  const FUMIKIRI_MASU = [10, 0];                       // 踏切の所（線路の上）
  const MICHI = {
    S: { p: [[0,0,0],[8,0,0]], next: ['L', 'R'] },
    // 跨線橋の高さだけ、図と変えてある：坂を、マスの境目（4 と 5 の間）から境目（6 と 7 の間）までの 2 マスにした（図のままだと、坂のふもとのマスの札が、坂の下に半分もぐる）。橋の上は 7〜10
    // 前（2026-12-17 まで。D 案の図のまま）：遠回りは (13,6) まで、近道は (18,4) で左へ曲がり (14,4) から上がって、(14,6) で合流
    //   L: { p: [[8,1,0],[8,12,0],[3,12,0],[3,6,0],[4,6,0],[5,6,0.25],[6,6,0.75],[7,6,1],[10,6,1],[11,6,0.75],[12,6,0.25],[13,6,0]], next: ['M'] },
    //   R: { p: [[9,0,0],[18,0,0],[18,4,0],[14,4,0],[14,5,0]], next: ['M'], toori: [FUMIKIRI_MASU] },
    //   M: { p: [[14,6,0],[18,6,0],[18,12,0],[13,12,0],[13,10,0]], next: [] },
    // 2026-12-17「更に手前の道が曲がることになった理由としての建物として、商業ビルが欲しい。なので、マス目の変更、銭湯の位置も変えて欲しい」（真上からの絵に、赤い枠で商業施設）：
    //   商業ビルの敷地（x 14〜18・z 4〜5）を空けるため、近道を 1 つ手前（z = 3）で左へ曲げ、1 つ左（x = 13）を上がって、(13,6) で合流する形にした。
    //   合流のマスが (14,6) → (13,6) に変わるので、(13,6) は遠回り（L）から合流後（M）へ移した。近道は 2 マス増える（遠回りの数は同じ）。図（shou_map_kouho.html）は、まだ前の形
    L: { p: [[8,1,0],[8,12,0],[3,12,0],[3,6,0],[4,6,0],[5,6,0.25],[6,6,0.75],[7,6,1],[10,6,1],[11,6,0.75],[12,6,0.25]], next: ['M'] },
    // 2026-12-17「全員にする。で、線路上のマスは無くして欲しい」：踏切の所 (10,0) は、マスではなく通り道（toori）。道は通るが、止まるマスではないので、札を置かず、マスの数にも入れない
    R: { p: [[9,0,0],[18,0,0],[18,3,0],[13,3,0],[13,5,0]], next: ['M'], toori: [FUMIKIRI_MASU] },
    M: { p: MIJIKAI ? [[13,6,0],[13,10,0]] : [[13,6,0],[18,6,0],[18,12,0],[13,12,0],[13,10,0]], next: [] },
  };
  const SEN_X = 10, FUMIKIRI = [10, 0], EKI = { x: 11.1, z: 9.6, w: 1.3, d: 5.0 };   /* 2026-12-17「近代的な駅にしてもう少し長くする」：奥行きを 2.6 → 5.0 マスに（前は { x: 11.1, z: 9.5, w: 1.3, d: 2.6 }） */   // 線路の通る列／踏切のマス／駅（仮）の真ん中と大きさ（マスの数で）
  const cellsOf = p => { const out = [p[0].slice()];   // 折れ目の点の間を、1 マスずつ埋める（高さも、なめらかに）
    for (let k = 1; k < p.length; k++) { const [x0, z0, h0] = p[k - 1], [x1, z1, h1] = p[k], n = Math.abs(x1 - x0) + Math.abs(z1 - z0);
      for (let s = 1; s <= n; s++) out.push([x0 + Math.sign(x1 - x0) * s, z0 + Math.sign(z1 - z0) * s, h0 + (h1 - h0) * s / n]); }
    return out; };
  const W = (x, z, h = 0) => new THREE.Vector3(x * SP, h * HASHI, -z * SP);   // マスの位置（x・z・高さ）→ 街の中の位置
  Object.entries(MICHI).forEach(([id, g]) => { g.id = id; g.c = cellsOf(g.p).map(([x, z, h]) => ({ x, z, h, pos: W(x, z, h), toori: (g.toori || []).some(([tx, tz]) => tx === x && tz === z) })); });
  const MASU = Object.values(MICHI).flatMap(g => g.c);
  const GOAL = MICHI.M.c[MICHI.M.c.length - 1], START = MICHI.S.c[0], WAKARE = MICHI.S.c[MICHI.S.c.length - 1];
  const MID = W(9, 6);                                 // 街の真ん中あたり（カメラ・明かりの中心）

  // ---- 画面（明かりは幼児期の街と同じ）----
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  wrap.appendChild(renderer.domElement);
  // 前（幼児期の街と同じ明かり）：
  // const scene = new THREE.Scene(); scene.background = new THREE.Color('#e4f1fa');
  // scene.add(new THREE.HemisphereLight(0xffffff, 0xe6ddd4, 2.2));
  // const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(MID.x + 20, 40, MID.z + 26); sun.target.position.copy(MID); scene.add(sun, sun.target);
  // 2026-12-18「理想は、Nゲージ的なジオラマ」「OK、光と色とジオラマの台を入れて見せて」：模型を部屋の明かりで撮ったように見せる。
  //   色の整え（ACES）を入れ、空からの白い光（どの面も同じ明るさになる）を弱めて、少し暖かい太陽を強め、面ごとの明暗を出す。
  //   背景は空の水色をやめ、模型を置いた部屋のような、落ち着いた灰色
  // renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;   // はじめ 1.15 は白っぽく、色が抜けた。0.95 でも、暗い色の絵（図書館の屋根）がまっ黒につぶれた（ACES は暗い所を強く沈める）
  renderer.toneMapping = THREE.LinearToneMapping; renderer.toneMappingExposure = 0.85;   // 同じ日：暗い所を沈めない、まっすぐな明るさの整えに替えた
  // renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.0;   // 同じ日に試した AgX は、全体が灰色っぽくくすんだ
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#cfccc6');
  const cam = new THREE.PerspectiveCamera(32, 16 / 10, 0.5, 400);
  // scene.add(new THREE.HemisphereLight(0xeef3f8, 0x8c8072, 1.6));   // はじめ 1.1。どちらも、図書館の屋根がまっ黒になった（はじめは「屋根の面が下を向いている」と思ったが、Blender で調べると面は上向きで、原因は ACES が暗い色の絵を沈めていたこと。下の LinearToneMapping で直った）
  scene.add(new THREE.HemisphereLight(0xeef3f8, 0xcfc4b6, 1.6));   // 地面の側の色を明るくした
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.8); sun.position.set(MID.x + 20, 40, MID.z + 26); sun.target.position.copy(MID); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 140 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  // 前：const fill = new THREE.DirectionalLight(0xffffff, 0.6); fill.position.set(-12, 6, -9); scene.add(fill);
  const fill = new THREE.DirectionalLight(0xdfe8f2, 0.5); fill.position.set(-12, 6, -9); scene.add(fill);   // 同じ日：影の側を、少し青みのある弱い光で起こす

  const MATS = new Map();
  const mat = c => MATS.get(c) || MATS.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 1, metalness: 0 })).get(c);
  function box(parent, w, h, d, color, x, y, z, shadow = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color)); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  }
  function textTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const FONT = '"Yu Gothic UI","Meiryo","Segoe UI",sans-serif';
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  // ---- 地面 ----
  // 前（どこまでも続く芝生）：
  // { const g = new THREE.Mesh(new THREE.PlaneGeometry(170, 150), mat(C.grass)); g.rotation.x = -Math.PI / 2; g.position.set(MID.x, 0, MID.z); g.receiveShadow = true; scene.add(g); }
  // 2026-12-18「OK、光と色とジオラマの台を入れて見せて」：町を 1 枚のジオラマの台に載せる。台は、町（x -0.5〜18.5・z -0.5〜15.5 マス）のまわりに 1 マスずつ足した四角。
  //   上の面は芝生、ふちは土の断面（上の明るい土と下の暗い土）、いちばん下は木の台。線路・柵・電車は台のふち（z の両はし）で切る（画面の切り取り。下の BAN_KIRI）
  const BAN = { x0: -1.5 * SP, x1: 19.5 * SP, z0: 1.5 * SP, z1: -16.5 * SP, tsuchi: 0.9, ki: 0.7 };   // x0・x1：左右／z0：手前・z1：奥（街の z）／土と木の厚み
  { const w = BAN.x1 - BAN.x0, d = BAN.z0 - BAN.z1, cx = (BAN.x0 + BAN.x1) / 2, cz = (BAN.z0 + BAN.z1) / 2;
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(C.grass)); g.rotation.x = -Math.PI / 2; g.position.set(cx, 0, cz); g.receiveShadow = true; scene.add(g);   // 芝生
    box(scene, w, 0.27, d, '#7a5e42', cx, -0.145, cz, false).receiveShadow = false;                                      // 土の断面（上の明るい土）
    box(scene, w - 0.004, BAN.tsuchi - 0.2, d - 0.004, '#4e3c2c', cx, -0.26 - (BAN.tsuchi - 0.25) / 2, cz, false).receiveShadow = false;   // 土の断面（下の暗い土）
    box(scene, w, BAN.ki, d, '#9a7650', cx, -0.01 - BAN.tsuchi - BAN.ki / 2, cz, false).receiveShadow = false; }   // 台の横の面は影を受けない（白い点々が出た）           // 木の台
  renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, -1), BAN.z0 + 0.01), new THREE.Plane(new THREE.Vector3(0, 0, 1), -BAN.z1 + 0.01)];   // 0.01 外：台の横の面と同じ所で切ると、面が点々に欠けた   // BAN_KIRI：台の手前と奥のふちより外は描かない（線路・柵・電車が、台のふちで切れて見える）

  // ---- 道とマス ----
  // マスの札：ふつう（進む向きの矢印つき）・スタート・ゴール・分かれ道。中身（出来事）は、まだ無い
  const fuda = (fill, line, mark) => textTex(160, 160, (g, w, h) => {
    g.fillStyle = fill; rrect(g, 8, 8, w - 16, h - 16, 22); g.fill(); g.lineWidth = 7; g.strokeStyle = line; g.stroke();
    if (mark === 'ya') { g.strokeStyle = '#c9ae7d'; g.lineWidth = 11; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(52, 96); g.lineTo(80, 62); g.lineTo(108, 96); g.stroke(); }
    else if (mark) { g.fillStyle = '#fff'; g.font = `700 ${mark.length > 3 ? 34 : 44}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(mark, w / 2, h / 2 + 3); }
  });
  const FUDA = { ya: fuda(C.masu, '#c9ae7d', 'ya'), start: fuda(C.start, '#2a7444', 'スタート'), goal: fuda(C.goal, '#a83434', 'ゴール'), wakare: fuda(C.wakare, '#24549e', '分かれ道') };
  // 2026-12-18「OK.実装しよう」（遊歩道のイメージ絵 A）：矢印のマスの札を、歩道にはめ込んだ石の板にする（4 つに割った目地と、彫り込んだ矢印）。前は上の fuda(C.masu, '#c9ae7d', 'ya')
  FUDA.ya = textTex(160, 160, (g, w, h) => {
    g.fillStyle = '#e8dfcf'; rrect(g, 8, 8, w - 16, h - 16, 18); g.fill(); g.lineWidth = 4; g.strokeStyle = '#b8aa90'; g.stroke();   // 石の板と、まわりの縁
    g.strokeStyle = 'rgba(150,135,110,0.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, 12); g.lineTo(w / 2, h - 12); g.moveTo(12, h / 2); g.lineTo(w - 12, h / 2); g.stroke();   // 4 つに割った目地
    const ya = (dy, iro) => { g.strokeStyle = iro; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(52, 96 + dy); g.lineTo(80, 62 + dy); g.lineTo(108, 96 + dy); g.stroke(); };
    ya(2, '#fbf6ec'); ya(0, '#9a845f');                                                     // 彫り込んだ矢印（下に明るい縁、その上に暗い溝）
  });
  const fudaMat = Object.fromEntries(Object.entries(FUDA).map(([k, t]) => [k, new THREE.MeshStandardMaterial({ map: t, roughness: 1, metalness: 0, transparent: true })]));
  const SAKA = Math.atan(HASHI / (2 * SP));            // 跨線橋の坂の角度（2 マスで HASHI だけ上がる）
  const plates = [];
  // 2026-12-18「縁石の角を角丸にして欲しい」：道が曲がる所・行き止まりの外側の角（マスの 2 辺とも、となりが道でない角）を、半径 KADO_R で丸める。
  //   道の板もその角を丸め（形を押し出した板）、縁石は角の手前で止めて、4 分の 1 の輪でつなぐ。形は、マスの向き（x・z）で描き、寝かせて置く
  const MICHI_JI = new Set(); MASU.forEach(c => { if (c.h < 1) MICHI_JI.add(c.x + ',' + c.z); });   // 地面の道と、跨線橋の坂のマス（橋の上の高さ 1 は数えない）
  const michiAru = (x, z) => MICHI_JI.has(x + ',' + z), KADO_R = 0.6;
  const SOTO_KADO = new Map();                                                               // 丸めた外側の角（あとで、角の外の三角を、となりの地面で埋める。下の「角の外の三角」）
  const maruKado = c => c.toori ? [] : [[1, 1], [1, -1], [-1, 1], [-1, -1]].filter(([sx, sz]) => !michiAru(c.x + sx, c.z) && !michiAru(c.x, c.z + sz));   // 丸める角（マスの向きの x・z の符号）
  const KADO_A = { '1,-1': -Math.PI / 2, '1,1': 0, '-1,1': Math.PI / 2, '-1,-1': Math.PI };   // 角ごとの、丸めの始まりの角度（反時計回り）
  const oshidashi = (sh, h, iro, x, z) => { const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 12 }); g.rotateX(-Math.PI / 2);   // 形の y が、マスの +z（街の -z）になる
    const m = new THREE.Mesh(g, mat(iro)); m.position.set(x, 0, z); m.receiveShadow = true; scene.add(m); return m; };
  const kadoMaruIta = (hh, r, maru) => { const s = new THREE.Shape(); let hajime = true;              // 角の丸い四角（maru の角だけ丸める）
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const p = maru.some(([a, b]) => a === sx && b === sy) ? null : [sx * hh, sy * hh];
      if (p) { if (hajime) s.moveTo(...p); else s.lineTo(...p); hajime = false; continue; }
      const cx = sx * (hh - r), cy = sy * (hh - r), a = KADO_A[sx + ',' + sy], p0 = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      if (hajime) s.moveTo(...p0); else s.lineTo(...p0); hajime = false; s.absarc(cx, cy, r, a, a + Math.PI / 2, false); }
    s.closePath(); return s; };
  Object.values(MICHI).forEach(g => g.c.forEach((c, i) => {
    // 進む向き：次のマスへの向き（角のマスも、ななめにしない）。区間の最後のマスは、前のマスからの向き。坂かどうかは、前後のマスの高さの差で見る
    const a = g.c[Math.max(0, i - 1)], b = g.c[Math.min(g.c.length - 1, i + 1)], f0 = i < g.c.length - 1 ? c : a, f1 = i < g.c.length - 1 ? b : c, dx = f1.pos.x - f0.pos.x, dz = f1.pos.z - f0.pos.z, dh = b.h - a.h;
    c.yaw = Math.atan2(dx, dz);                        // そのマスで進む向き（カメラ・子どもの向きと同じ決め：+z が 0）
    // 前：if (c.h === 0) box(scene, SP, 0.06, SP, C.road, c.pos.x, 0.03, c.pos.z, false);   // 地面の道（跨線橋の上・坂は、橋の方で作る）
    if (c.h === 0) { const maru = maruKado(c);                                               // 地面の道（跨線橋の上・坂は、橋の方で作る）。外側の角があるマスは、角を丸めた板
      maru.forEach(([sx, sz]) => SOTO_KADO.set(c.x + "," + c.z + "," + sx + "," + sz, { c, sx, sz }));
      if (maru.length) oshidashi(kadoMaruIta(SP / 2, KADO_R, maru), 0.06, C.road, c.pos.x, c.pos.z); else box(scene, SP, 0.06, SP, C.road, c.pos.x, 0.03, c.pos.z, false); }
    if (c.toori) return;                               // 通り道（踏切の所）：札を置かない
    const kind = c === START ? 'start' : c === GOAL ? 'goal' : c === WAKARE ? 'wakare' : 'ya';
    const grp = new THREE.Group(), pl = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.0), fudaMat[kind]);
    grp.position.set(c.pos.x, c.pos.y + (c.x === FUMIKIRI[0] && c.z === FUMIKIRI[1] ? 0.17 : 0.075), c.pos.z);
    grp.rotation.y = kind === 'ya' ? Math.atan2(-dx, -dz) : 0;   // 矢印を、進む向きへ（字の札は、北を上のまま）
    pl.rotation.x = -Math.PI / 2 + (kind === 'ya' && c.h > 0 && c.h < 1 ? Math.sign(dh) * SAKA : 0);   // 坂のマスは、坂に合わせて傾ける
    pl.receiveShadow = true; grp.add(pl); scene.add(grp); plates.push(grp); c.plate = grp;
  }));
  // 2026-12-18「OK.実装しよう」（遊歩道のイメージ絵 A）：地面の道（遊歩道）の両側に、明るい灰色の縁石を通す。道のマスの 4 辺のうち、となりが道でない辺に置く。
  //   となりが跨線橋の坂（高さが 0〜1 の間）のマスなら、道が続いているので置かない（橋の上の高さ 1 のマスは、下の道とは別なので数えない）。
  //   踏切の上のマス（toori）は、横の辺が線路を横切るので置かない。同じマスが 2 つの区間に入っていても、1 本だけにする
  { const ji = new Set(), oita = new Set(), HABA = 0.14, TAKA = 0.1, UCHI_R = 0.4, JI_C = new Map();   /* UCHI_R・JI_C：内側の角の丸め（下） */ MASU.forEach(c => { const k = c.x + "," + c.z; if (c.h < 1 && (!JI_C.has(k) || c.h === 0)) JI_C.set(k, c); });                         // 道のマス／置いた辺／縁石の幅・高さ
    MASU.forEach(c => { if (c.h < 1) ji.add(c.x + ',' + c.z); });
    MASU.forEach(c => { if (c.h !== 0 || c.toori) return;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = c.x + ',' + c.z + ',' + dx + ',' + dz; if (ji.has((c.x + dx) + ',' + (c.z + dz)) || oita.has(k)) continue; oita.add(k);
        // 前：box(scene, dx ? HABA : SP, TAKA, dx ? SP : HABA, '#cfccc4', c.pos.x + dx * (SP / 2 - HABA / 2), TAKA / 2, c.pos.z - dz * (SP / 2 - HABA / 2), false);   // マスの z は、街の -z
        // 同じ日「縁石の角を角丸にして欲しい」：辺の両はしのうち、丸めた角の側は KADO_R だけ手前で止める（a0：−の側、a1：＋の側）
        const maru = maruKado(c), m = (sx, sz) => maru.some(([a, b]) => a === sx && b === sz) ? KADO_R : 0;
        // 同じ日「内部のは上から角丸をはめるみたいなこと出来ないの？」：内側の角（辺のはしの先で、道が敷地を L 字に回りこむ角。道から見ると、敷地の角が道へ突き出している）。
        //   その角の 2 本の縁石を UCHI_R - HABA だけ手前で止め、敷地の角を削る向きの 4 分の 1 の輪（外の半径 UCHI_R、幅 HABA）でつなぐ。輪は、敷地の角の先をわずかに覆うだけで、敷地の地面には手を加えない
        const uchi = (ex, ez) => { const Y = JI_C.get((c.x + ex) + ',' + (c.z + ez)), Z = JI_C.get((c.x + ex + dx) + ',' + (c.z + ez + dz)); return !!(Y && Z && Y.h === 0 && Z.h === 0 && !Y.toori && !Z.toori); };
        const ue = UCHI_R - HABA, e0 = dx ? [0, -1] : [-1, 0], e1 = dx ? [0, 1] : [1, 0];
        for (const [ex, ez] of [e0, e1]) { if (!uchi(ex, ez)) continue;
          const k = (c.x * 2 + dx + ex) + ',' + (c.z * 2 + dz + ez) + ',uchi'; if (oita.has(k)) continue; oita.add(k);   // 同じ角を、もう 1 本の縁石の側から 2 度作らない
          const vx = (dx + ex) * SP / 2, vy = (dz + ez) * SP / 2, cx = vx + (dx - ex) * ue, cy = vy + (dz - ez) * ue;   // V：角の点、C：丸めの中心（敷地の側。マスの向き）
          const aF = Math.atan2(-dz, -dx), aT = Math.atan2(ez, ex), cw = !((-dx) * ez - (-dz) * ex > 0), sh = new THREE.Shape();   // −s の向きから e の向きへ、角に近い側を回る
          sh.moveTo(cx + UCHI_R * Math.cos(aF), cy + UCHI_R * Math.sin(aF)); sh.absarc(cx, cy, UCHI_R, aF, aT, cw);
          sh.lineTo(cx + ue * Math.cos(aT), cy + ue * Math.sin(aT)); sh.absarc(cx, cy, ue, aT, aF, !cw); sh.closePath();
          oshidashi(sh, TAKA, '#cfccc4', c.pos.x, c.pos.z); }
        // 前：const a0 = dx ? m(dx, -1) : m(-1, dz), a1 = dx ? m(dx, 1) : m(1, dz), L = SP - a0 - a1, s = (a0 - a1) / 2;
        const a0 = Math.max(dx ? m(dx, -1) : m(-1, dz), uchi(...e0) ? ue : 0), a1 = Math.max(dx ? m(dx, 1) : m(1, dz), uchi(...e1) ? ue : 0), L = SP - a0 - a1, s = (a0 - a1) / 2;   // s：辺にそった、まん中のずれ（マスの向き）。内側の角の側も止める
        const SOTO = 0.005;                                                                   // 縁石の外の面を、道の板の横の面より少し外へ（同じ所だと面がちらつき、道の模様が筋になって透けた）
        box(scene, dx ? HABA + SOTO : L, TAKA, dx ? L : HABA + SOTO, '#cfccc4', c.pos.x + (dx ? dx * (SP / 2 - HABA / 2 + SOTO / 2) : s), TAKA / 2, c.pos.z - (dx ? s : dz * (SP / 2 - HABA / 2 + SOTO / 2)), false);   // マスの z は、街の -z
      }
      // 前（同じ日、はじめの形。丸めの向きをまちがえ、道の側へへこんだ形になった。下の「内側の角」で作り直した）：
//      // 同じ日「内部のは上から角丸をはめるみたいなこと出来ないの？」：内側の角（道が敷地を L 字に回りこむ角）に、縁石と同じ色のかけらを道の上からはめる。
//      //   2 本の縁石が角で届いていない小さなすき間をふさぎ、道の側のふちを半径 UCHI_R で丸める。敷地の側へは出さない（マスの中だけ）
//      for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (michiAru(c.x + nx, c.z + nz)) continue;   // n：敷地の側（となりが道でない辺）
//        for (const [tx, tz] of nx ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]]) {               // t：辺にそって、角の向き
//          const Y = JI_C.get((c.x + tx) + ',' + (c.z + tz)), Z = JI_C.get((c.x + tx + nx) + ',' + (c.z + tz + nz));
//          if (!Y || !Z || Y.h !== 0 || Z.h !== 0 || Y.toori || Z.toori) continue;            // 道が L 字に回りこむ時だけ
//          const vx = (nx + tx) * SP / 2, vy = (nz + tz) * SP / 2, k = (c.x * 2 + nx + tx) + ',' + (c.z * 2 + nz + tz) + ',uchi'; if (oita.has(k)) continue; oita.add(k);   // V：角の点（マスの向き）
//          const ux = tx, uy = tz, wx = -nx, wy = -nz, L = HABA + UCHI_R, cx = vx + (ux + wx) * L, cy = vy + (uy + wy) * L;   // u・w：道の側の 2 つの向き、C：丸めの中心
//          const p1 = [vx + ux * L + wx * HABA, vy + uy * L + wy * HABA], p2 = [vx + wx * L + ux * HABA, vy + wy * L + uy * HABA];
//          const a1 = Math.atan2(p1[1] - cy, p1[0] - cx), a2 = Math.atan2(p2[1] - cy, p2[0] - cx), cw = (ux * wy - uy * wx) > 0;   // 角に近い側の 4 分の 1 を回る向き
//          const sh = new THREE.Shape(); sh.moveTo(vx, vy); sh.lineTo(vx + ux * L, vy + uy * L); sh.lineTo(...p1); sh.absarc(cx, cy, UCHI_R, a1, a2, cw); sh.lineTo(vx + wx * L, vy + wy * L); sh.closePath();
//          oshidashi(sh, TAKA, '#cfccc4', c.pos.x, c.pos.z);
//        } }
      for (const [sx, sz] of maruKado(c)) {                                                  // 丸めた角の縁石：4 分の 1 の輪（外の半径 KADO_R、幅 HABA）
        const k = c.x + ',' + c.z + ',kado,' + sx + ',' + sz; if (oita.has(k)) continue; oita.add(k);
        const cx = sx * (SP / 2 - KADO_R), cy = sz * (SP / 2 - KADO_R), a = KADO_A[sx + ',' + sz], r0 = KADO_R - HABA, sh = new THREE.Shape();
        const R1 = KADO_R + 0.005;                                                            // 外の半径も、道の板の丸めより少し外へ（上の SOTO と同じ）
        sh.moveTo(cx + R1 * Math.cos(a), cy + R1 * Math.sin(a)); sh.absarc(cx, cy, R1, a, a + Math.PI / 2, false);
        sh.lineTo(cx + r0 * Math.cos(a + Math.PI / 2), cy + r0 * Math.sin(a + Math.PI / 2)); sh.absarc(cx, cy, r0, a + Math.PI / 2, a, true); sh.closePath();
        oshidashi(sh, TAKA, '#cfccc4', c.pos.x, c.pos.z);
      } }); }

  let KOSEN = null;                                     // 2026-12-18「跨線橋を作って欲しい」：箱で組んだ跨線橋の入れ物と寸法。Meshy のモデルが読めたら、下の「Meshy で作った建物」の所で置きかえる
  // ---- 跨線橋（遠回りの道が、線路と、自分の通った道をまとめて越える）----
  {
    const L = MICHI.L.c, ue = L.filter(c => c.h === 1), x0 = ue[0].pos.x - SP / 2, x1 = ue[ue.length - 1].pos.x + SP / 2, z = ue[0].pos.z,   /* x0・x1：橋の上の両はし（マスの境目） */ hb = 2.3, g = new THREE.Group(); scene.add(g);
    box(g, x1 - x0, 0.25, hb, C.hashi, (x0 + x1) / 2, HASHI - 0.125, z);                       // 橋の上
    const len = Math.hypot(2 * SP, HASHI);
    [[x0 - SP, 1], [x1 + SP, -1]].forEach(([xm, s]) => {                                       // 両がわの坂（階段のかわり）
      const r = box(g, len, 0.25, hb, C.hashi, xm, HASHI / 2 - 0.14, z); r.rotation.z = s * SAKA;
      for (const dz of [-1, 1]) { const t = box(g, len, 0.08, 0.08, C.hashira, xm, HASHI / 2 + 0.62, z + dz * (hb / 2 - 0.05), false); t.rotation.z = s * SAKA; }
      for (let k = -2; k <= 2; k++) for (const dz of [-1, 1]) box(g, 0.07, 0.72, 0.07, C.hashira, xm + k * SP * 0.45, HASHI / 2 + s * k * SP * 0.45 * Math.tan(SAKA) + 0.25, z + dz * (hb / 2 - 0.05), false);
    });
    for (const dz of [-1, 1]) {                                                                // 手すりと柱
      box(g, x1 - x0, 0.08, 0.08, C.hashira, (x0 + x1) / 2, HASHI + 0.62, z + dz * (hb / 2 - 0.05), false);
      for (let x = x0; x <= x1 + 0.01; x += SP / 2) box(g, 0.07, 0.62, 0.07, C.hashira, x, HASHI + 0.31, z + dz * (hb / 2 - 0.05), false);
      for (const x of [x0 + 0.16, x1 - 0.16]) box(g, 0.32, HASHI - 0.25, 0.32, C.hashira, x, (HASHI - 0.25) / 2, z + dz * (hb / 2 - 0.2));   // 橋の上の両はしの柱
      // 柱は、下を通る道（x=8 の列）と線路（x=10 の列）をよけて立てる
      ue.filter(c => c.x !== 8 && c.x !== SEN_X).forEach(c => box(g, 0.32, HASHI - 0.25, 0.32, C.hashira, c.pos.x, (HASHI - 0.25) / 2, z + dz * (hb / 2 - 0.2)));
    }
    KOSEN = { g, cx: (x0 + x1) / 2, z, L: x1 - x0 + 4 * SP, hb };   // L：坂のふもとからふもとまで（橋の上 + 両がわの坂 2 マスずつ）
  }

  // ---- 線路（地上。町のまん中を、手前から奥へ）----
  // const SEN = { x: SEN_X * SP, z0: 5 * SP, z1: -17 * SP };   ← はじめ。電車が手前から現れて奥へ消えるので、両はしを街の外まで延ばした（2026-12-17）
  const SEN = { x: SEN_X * SP, z0: 12 * SP, z1: -24 * SP };   // 線路の位置と、手前のはし・奥のはし
  const KIKI = 0.4;                                            // 線路のまん中から左右のレールまで（2026-12-18 に 0.5 → 0.4。電車の車輪に合わせた）
  {
    const S0 = Math.min(SEN.z0, BAN.z0), S1 = Math.max(SEN.z1, BAN.z1), len = S0 - S1, zc = (S0 + S1) / 2;   // 前：const len = SEN.z0 - SEN.z1, zc = (SEN.z0 + SEN.z1) / 2;（2026-12-18 ジオラマの台：線路・柵は台のふちまで。外へ出すと、影が台の土の断面に落ちる）
    box(scene, 2.0, 0.1, len, C.jari, SEN.x, 0.05, zc, false);                                // 砂利
    // 前（2026-12-18 まで）：レールは SEN.x ± 0.5、まくら木の長さ 1.5
    //   for (let z = SEN.z0 - 0.3; z > SEN.z1; z -= 0.65) box(scene, 1.5, 0.05, 0.2, C.makura, SEN.x, 0.125, z, false);   // まくら木
    //   for (const dx of [-0.5, 0.5]) box(scene, 0.08, 0.1, len, C.rail, SEN.x + dx, 0.2, zc, false);   // レール
    // → 2026-12-18「電車の車輪がレールに乗っていない」「OK、レールを作り変えて。踏切もそれに合わせてね」：電車のモデルの左右の車輪の間隔（約 0.79）に合わせ、
    //   レールを SEN.x ± KIKI（0.4）に寄せ、まくら木を 1.3 に詰めた。電車は、車輪の下がレールの上の面（0.25）に来るよう 0.05 上げた（下の「電車のモデル」）
    // → 2026-12-18「レールってhiggsfieldで作るかいがあるかな？」→「じゃ、作って」：砂利とまくら木は、Higgsfield で真上から描いた 1 区画（横 2.0 × 縦 2.6。まくら木 4 本、間隔 0.65）の絵を、
    //   線路の向きに折り返しながらくり返して貼る（絵は tex_shou/senro_kiri.png。dougu/_senro_kiri.py で、まくら木の間隔がそろうよう上下を切りそろえた）。
    //   下の箱のまくら木は、絵が読めない時のため残し、絵を貼れたら隠す。レールは、まくら木の上に載せていた箱（0.15〜0.25）をやめ、砂利の上（0.10）から立つ
    //   下の広い足・細い腹・上の頭の 3 つに分け、横は錆色、頭の上の面は車輪で磨かれた銀色にした（上の面の高さ 0.25 は前と同じ）
    const makuraG = new THREE.Group(); scene.add(makuraG);
    for (let z = S0 - 0.3; z > S1; z -= 0.65) box(makuraG, 1.3, 0.05, 0.2, C.makura, SEN.x, 0.125, z, false);   // まくら木（絵が読めない時）
    // 前：for (const dx of [-KIKI, KIKI]) box(scene, 0.08, 0.1, len, C.rail, SEN.x + dx, 0.2, zc, false);   // レール
    for (const dx of [-KIKI, KIKI]) { const x = SEN.x + dx;                                      // レール（足・腹・頭・磨かれた上の面）
      box(scene, 0.1, 0.02, len, '#6a5c52', x, 0.11, zc, false); box(scene, 0.03, 0.1, len, '#6a5c52', x, 0.17, zc, false);
      box(scene, 0.07, 0.026, len, '#7c7f84', x, 0.233, zc, false); box(scene, 0.05, 0.004, len, '#d3d6da', x, 0.248, zc, false); }
    (async () => { if (!window.MACHI_SHOU_TEX) await new Promise(done => { const s = document.createElement('script'); s.src = 'machi_shou_tex_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
      const src = (window.MACHI_SHOU_TEX || {}).senro; if (!src) return;
      const tx = await new THREE.TextureLoader().loadAsync(src); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = THREE.ClampToEdgeWrapping; tx.wrapT = THREE.MirroredRepeatWrapping; tx.anisotropy = 8; tx.repeat.set(1, len / 2.6);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.0, len), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95 }));
      m.rotation.x = -Math.PI / 2; m.position.set(SEN.x, 0.101, zc); m.receiveShadow = true; scene.add(m); makuraG.visible = false;
    })().catch(e => console.warn('[小学期の街] 線路の絵を貼れなかった（箱のまくら木のまま）', e));
    // 2026-12-18「線路の両側に柵を付けて」：砂利のふち（線路のまん中 ± 1.0）のすぐ外に、幼児期の家の囲いと同じ金網の部品（machi_hei_data.js の kanaami_kabe・kanaami_hashira）を並べる。
    //   町の中（踏切の奥から、町の奥のはしまで）だけ。踏切の道の所と、駅のホームの側（東。EKI の奥行きの間）は空ける。跨線橋の柱は x 9・11 マスなので当たらない
    //   部品は長さに合う数だけ並べ、すき間が出ないよう少し伸び縮みさせる（machi_tatemono.js の makeHei と同じやり方）。両はしに柱
    (async () => { if (!window.MACHI_HEI_GLB) await new Promise(done => { const s = document.createElement('script'); s.src = 'machi_hei_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
      const hd = window.MACHI_HEI_GLB || {}; if (!hd.kanaami_kabe || !hd.kanaami_hashira) return;
      const SAKU_H = 0.55, SAKU_X = 1.08;                                                    // 高さ（幼児期の金網と同じ）／線路のまん中から柵まで
      const yomu = async (src, h) => { const bin = Uint8Array.from(atob(src), ch => ch.charCodeAt(0)), sc = (await new GLTFLoader().parseAsync(bin.buffer, '')).scene;
        sc.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; o.material.roughness = 1; o.material.metalness = 0; });
        sc.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(sc), s = b.getSize(new THREE.Vector3()), f = h / s.y;
        sc.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); const r = new THREE.Group(); r.add(sc); r.scale.setScalar(f); return { r, len: s.x * f }; };
      const kabe = await yomu(hd.kanaami_kabe, SAKU_H), hashira = await yomu(hd.kanaami_hashira, SAKU_H * 1.2), sakuG = new THREE.Group();   // 前：sakuG = new THREE.Group(); scene.add(sakuG);（→ まとめた物だけを置く。下の「柵を1つにまとめて」）
      const oku = (tp, x, z, sx = 1) => { const o = tp.r.clone(); o.scale.x *= sx; const t = new THREE.Group(); t.add(o); t.position.set(x, 0.1, z); t.rotation.y = Math.PI / 2; sakuG.add(t); };
      const retsu = (x, za, zb) => { const len = za - zb, n = Math.max(1, Math.round(len / kabe.len)), one = len / n;   // za（手前）から zb（奥）まで
        for (let i = 0; i < n; i++) oku(kabe, x, za - one * (i + 0.5), one / kabe.len); oku(hashira, x, za); oku(hashira, x, zb); };
      const TE = -0.5 * SP - 0.25, OKU = -15.5 * SP, HOME = [-(EKI.z - EKI.d / 2) * SP + 0.3, -(EKI.z + EKI.d / 2) * SP - 0.3];   // 踏切の道の奥のふち／町の奥のはし／ホームの手前・奥
      // 前（町の中だけ）：
      // retsu(SEN.x - SAKU_X, TE, OKU);                                                          // 西の側
      // retsu(SEN.x + SAKU_X, TE, HOME[0]); retsu(SEN.x + SAKU_X, HOME[1], OKU);                 // 東の側（ホームの所は空ける）
      // 同じ日「町の外の線路にも柵を延ばして」：踏切の手前（踏切の道の手前のふちから線路の手前のはし SEN.z0 まで）と、町の奥のはしから線路の奥のはし（SEN.z1）までも付ける
      const MAE = 0.5 * SP + 0.25;                                                             // 踏切の道の手前のふち
      for (const x of [SEN.x - SAKU_X, SEN.x + SAKU_X]) retsu(x, S0, MAE);                  // 踏切の手前（町の外）
      retsu(SEN.x - SAKU_X, TE, S1);                                                       // 西の側（踏切の奥から線路の奥のはしまで）
      retsu(SEN.x + SAKU_X, TE, HOME[0]); retsu(SEN.x + SAKU_X, HOME[1], S1);              // 東の側（ホームの所は空ける）
      // 同じ日「OK、柵を1つにまとめて」：柵は 174 枚・338 部品で、街の部品の 3 分の 1 を占めていた（描く回数が多いと、スマホで重くなる）。
      //   幼児期の塀（machi3d.js の mergeHei）と同じく、材質ごとに 1 つの形へまとめてから置く。透ける網の目の板は、影を落とさない（幼児期と同じ）
      const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js');
      sakuG.updateMatrixWorld(true); const by = new Map();
      sakuG.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); (by.get(o.material) || by.set(o.material, []).get(o.material)).push(g); });
      const sakuM = new THREE.Group(); by.forEach((gs, m) => { const mesh = new THREE.Mesh(mergeGeometries(gs, false), m); mesh.castShadow = !m.transparent; mesh.receiveShadow = true; sakuM.add(mesh); });
      scene.add(sakuM);
    })().catch(e => console.warn('[小学期の街] 線路の柵を置けなかった', e));
  }
  // 踏切（近道が、線路を渡る）：道の板・警報機・遮断機。電車が近づくと、遮断機が下りる
  const kan = [], KAN_AGE = 1.35;                      // 遮断機の棒（2 本）／上げた時の角度
  const keihouG = [];                                  // 警報機を置く所（2 つ。Meshy のモデルは、下の「建物のモデル」を読む所で置く）
  {
    const fx = FUMIKIRI[0] * SP, fz = -FUMIKIRI[1] * SP;
    // 前：box(scene, SP, 0.16, SP, C.road, fx, 0.08, fz, false);                                    // 線路の上の道の板
    box(scene, 3.1, 0.16, SP, C.road, fx, 0.08, fz, false);                                   // 線路の上の道の板（2026-12-17「よく見ろよ！全然違う！」：写真のように外のコンクリート板を広く取るため、線路と直角の向きだけ 2.6 → 3.1。両どなりのマスの札にはかからない）
    // 前：// 2026-12-17「踏切作って」：道の板の上に、踏切の敷き板の絵（machi_shou_tex_data.js の fumikiri_ita。真上から描いた、ゴムとコンクリートの板）を貼る。読めない時は灰色の板のまま
    // 前：(async () => { if (!window.MACHI_SHOU_TEX) await new Promise(done => { const s = document.createElement('script'); s.src = 'machi_shou_tex_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
    // 前：const src = window.MACHI_SHOU_TEX && window.MACHI_SHOU_TEX.fumikiri_ita; if (!src) return;
    // 前：const tx = await new THREE.TextureLoader().loadAsync(src); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8; tx.repeat.set(SP / 2.6, SP / 2.6);   // 画像 1 枚が 2.6 四方（板 1 枚が 0.65 × 0.32 ほど）
    // 前：const m = new THREE.Mesh(new THREE.PlaneGeometry(SP, SP), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.set(fx, 0.162, fz); m.receiveShadow = true; scene.add(m); })();
    //   → 同じ日「何処の踏切を見て、その石畳みたいなのを入れたの？」→ ユーザーの踏切の写真（tex_shou/tehon_fumikiri.jpg）のとおりに：
    //     道（ここでは盤の道の色）は線路の手前まで続き、レールのあいだに小さなコンクリートブロック（fumikiri_ita）、レールの外に、ざらっとしたコンクリート板（fumikiri_con）。
    //     レールの内がわには、車輪の通る黒い溝。コンクリート板の道の側の端に、錆色の縁。読めない時は道の色の板のまま
    // 2 番目：(async () => { if (!window.MACHI_SHOU_TEX) await new Promise(done => { const s = document.createElement('script'); s.src = 'machi_shou_tex_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
    // 2 番目：const T = window.MACHI_SHOU_TEX || {};
    // 2 番目：const shiku = async (src, w, d, x, tl, tate) => { if (!src) return; const tx = await new THREE.TextureLoader().loadAsync(src); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8;
    // 2 番目：const m = new THREE.Mesh(tate ? new THREE.PlaneGeometry(d, w) : new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95 }));
    // 2 番目：tx.repeat.set((tate ? d : w) / tl, (tate ? w : d) / tl); m.rotation.set(-Math.PI / 2, 0, tate ? Math.PI / 2 : 0); m.position.set(x, 0.162, fz); m.receiveShadow = true; scene.add(m); };   // tate：絵の横を線路の向き（z）に
    // 2 番目：await shiku(T.fumikiri_ita, 0.78, SP, fx, 3.5, true);                                                  // レールのあいだのブロック（ブロックの長い辺を線路の向きに）
    // 2 番目：for (const k of [-1, 1]) await shiku(T.fumikiri_con, 0.45, SP, fx + k * 0.775, 1.3, true);            // レールの外のコンクリート板（0.55〜1.0）
    // 2 番目：})();
    // 2 番目：for (const k of [-1, 1]) { box(scene, 0.06, 0.01, SP, '#3b3d40', fx + k * 0.42, 0.164, fz, false);       // 車輪の通る溝（レールの内がわ）
    // 2 番目：box(scene, 0.03, 0.012, SP, '#9a5a36', fx + k * 1.0, 0.164, fz, false); }                               // コンクリート板の端の錆色の縁
    //   → 同じ日「なんで？　よく見ろよ！　全然違う！」：写真を拡大して見直した（dougu ではなく scratchpad の tehon_yori.png）。写真の並びは、線路と直角に、
    //     道 ｜ ざらざらの大きなコンクリート板（石の粒の見える、道の幅を 3 枚に分けた板。道の両わきの端に錆色の縁）｜ 小さな四角いブロックの 1 列 ｜ レール ｜
    //     レールのあいだは、四角いブロックの 1 列（車輪の溝つき）｜ レール ｜ ブロックの 1 列 ｜ ざらざらの板 ｜ 道。
    //     前の 2 番目は、レールのあいだをレンガ積みの細かいブロックにし、外をなめらかな板にして、錆色の縁を道との境に付けていた（全部ちがっていた）
    (async () => { if (!window.MACHI_SHOU_TEX) await new Promise(done => { const s = document.createElement('script'); s.src = 'machi_shou_tex_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
      const T = window.MACHI_SHOU_TEX || {};
      // shiku：x0〜x1（線路と直角の向き。fx からの距離）× 道の幅 SP に、絵を貼る。nz：線路の向きの絵の繰り返し、nx：直角の向きの繰り返し（絵の横を線路の向きに）
      const shiku = async (src, x0, x1, nz, nx) => { if (!src) return; const tx = await new THREE.TextureLoader().loadAsync(src); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8; tx.repeat.set(nz, nx);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(SP, x1 - x0), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95 }));
        m.rotation.set(-Math.PI / 2, 0, Math.PI / 2); m.position.set(fx + (x0 + x1) / 2, 0.162, fz); m.receiveShadow = true; scene.add(m); };
      // 前（2026-12-18 まで。レールが ± 0.5 の時）：
      //   await shiku(T.fumikiri_ita, -0.39, 0.39, 5 / 4, 1 / 4);                                          // レールのあいだ：ブロック 1 列（1 個が 0.78 × 0.52。絵は 4 × 4 個）
      //   await shiku(T.fumikiri_ita, k < 0 ? -0.95 : 0.55, k < 0 ? -0.55 : 0.95, 6 / 4, 1 / 4);       // レールの外：ブロック 1 列（1 個が 0.4 × 0.43）
      //   await shiku(T.fumikiri_con, k < 0 ? -1.55 : 0.95, k < 0 ? -0.95 : 1.55, 3, 1);                // その外：ざらざらの板
      // → 2026-12-18「踏切もそれに合わせてね」：レールが ± 0.4 に寄ったので、あいだのブロックを ± 0.31 に、外のブロック（幅 0.4 のまま）を 0.45〜0.85 に寄せ、
      //   ざらざらの板を 0.85〜1.55 に広げた（道の幅 ± 1.55 は変えない）
      await shiku(T.fumikiri_ita, -0.31, 0.31, 5 / 4, 1 / 4);                                          // レールのあいだ：ブロック 1 列（1 個が 0.62 × 0.52）
      for (const k of [-1, 1]) {
        await shiku(T.fumikiri_ita, k < 0 ? -0.85 : 0.45, k < 0 ? -0.45 : 0.85, 6 / 4, 1 / 4);       // レールの外：ブロック 1 列（1 個が 0.4 × 0.43）
        await shiku(T.fumikiri_con, k < 0 ? -1.55 : 0.85, k < 0 ? -0.85 : 1.55, 3, 1);                // その外：ざらざらの板（道の幅を 3 枚。絵の左の端の目地が、板の継ぎ目）
      }
    })();
    // 前（2026-12-18 まで）：溝は fx ± 0.42、錆色の縁は幅 0.6 で fx ± 1.25、踏切の上のレールは fx ± 0.5
    for (const k of [-1, 1]) { box(scene, 0.06, 0.01, SP, '#3b3d40', fx + k * (KIKI - 0.07), 0.164, fz, false);       // 車輪の通る溝（レールの内がわ）
      for (const e of [-1, 1]) box(scene, 0.7, 0.012, 0.04, '#b0703a', fx + k * 1.2, 0.164, fz + e * (SP / 2 - 0.02), false); }   // ざらざらの板の、道の両わきの端の錆色の縁
    for (const dx of [-KIKI, KIKI]) box(scene, 0.1, 0.02, SP, C.rail, fx + dx, 0.165, fz, false);
    [[fx - 1.25, fz + 1.45, 0], [fx + 1.25, fz - 1.45, Math.PI]].forEach(([x, z, ry]) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
      // 前（仮の箱。下の kari に残し、警報機のモデルを置いたら隠す）：
      //   const piv = new THREE.Group(); piv.position.set(0, 0.95, 0); g.add(piv);                // 遮断機（道を横切る棒。上げ下げする）
      //   for (let k = 0; k < 6; k++) box(piv, 0.07, 0.07, 0.42, k % 2 ? C.kuro : C.kiiro, 0, 0, -0.25 - k * 0.42, false);
      // → 2026-12-17「踏切作って」：警報機は Meshy のモデル（keihouki。× 印・赤いランプ・矢印・遮断機の箱。棒は無し）を、× とランプが道の来る向き（-x）を向くように置く。
      //   遮断機の棒は、モデルの箱の正面の軸（dougu/_keihouki_hakaru.py で測った所。高さ 0.56）から出して、今までどおり上げ下げする（棒は柱に当たらないよう少し細く）
      const kari = new THREE.Group(); g.add(kari); g.userData.kari = kari;
      box(kari, 0.12, 2.3, 0.12, C.kuro, 0, 1.15, 0);                                         // 警報機の柱（仮）
      for (const r of [-1, 1]) { const b = box(kari, 0.9, 0.13, 0.05, C.kiiro, 0, 2.05, 0, false); b.rotation.z = r * Math.PI / 4; }   // × の板（仮）
      const piv = new THREE.Group(); piv.position.set(-0.048, 0.558, 0); g.add(piv);          // 遮断機（道を横切る棒。上げ下げする）
      for (let k = 0; k < 6; k++) box(piv, 0.06, 0.06, 0.42, k % 2 ? C.kuro : C.kiiro, 0, 0, -0.25 - k * 0.42, false);
      keihouG.push(g);
      // piv.rotation.x = 1.35; kan.push(piv);   ← はじめは上げておいた（2026-12-17 の 1 番目）
      // piv.rotation.x = 0; kan.push(piv);                // はじめは下りている（2 番目）
      piv.rotation.x = KAN_AGE; kan.push(piv);          // はじめは上がっている（3 番目。下の「電車」の話）
    });
  }
  // 駅（仮の箱）：線路の右。ゴールは駅前
  /* はじめの駅（短い、ふつうの駅舎）
  {
    const p = W(EKI.x, EKI.z), w = EKI.w * SP, d = EKI.d * SP;
    box(scene, w + 0.5, 0.35, d + 2.4, C.stone, p.x - 0.1, 0.175, p.z);                       // ホーム
    box(scene, w - 0.5, 2.2, d, C.eki, p.x + 0.25, 0.35 + 1.1, p.z);                          // 駅舎
    box(scene, w + 0.3, 0.2, d + 0.6, C.yane, p.x + 0.1, 0.35 + 2.3, p.z);                    // 屋根
  } */
  // 2026-12-17「近代的な駅にしてもう少し長くする。駅前（ゴールの近辺）はバスのロータリーに。」：白い壁にガラスの帯・平らな屋根の、長い駅（仮の箱のまま）。
  //   ゴールの列との間は、石畳の駅前ひろば。ロータリーは、下の「建物の候補」に置く
  const ekiG = new THREE.Group(); { const p = W(EKI.x, EKI.z); ekiG.position.set(p.x, 0, p.z); scene.add(ekiG); }
  {
    const w = EKI.w * SP, d = EKI.d * SP;
    // 2026-12-18「駅を作って欲しい。JRの新しい駅を参考にして」：下の仮の箱（ホーム・駅舎・屋根・ひさし）は kariE にまとめ、駅のモデル（下の「駅のモデル」）を置いたら隠す（前は box(ekiG, …)）。駅前ひろばは残す
    const kariE = new THREE.Group(); ekiG.add(kariE); ekiG.userData.kari = kariE;
    box(kariE, w + 0.5, 0.35, d + 1.0, C.stone, -0.1, 0.175, 0);                               // ホーム
    box(kariE, w - 0.5, 2.6, d, '#f4f6f8', 0.25, 0.35 + 1.3, 0);                               // 駅舎
    box(kariE, w - 0.44, 1.0, d - 0.8, '#9fd0e8', 0.25, 0.35 + 1.5, 0, false);                 // ガラスの帯
    box(kariE, w + 0.5, 0.18, d + 0.8, '#e9edf1', 0.1, 0.35 + 2.7, 0);                         // 平らな屋根（白。はじめは濃い灰色で、上から見ると古い駅に見えた）
    box(kariE, 1.1, 0.1, d - 0.6, '#9fd0e8', 0.1, 0.35 + 2.84, 0, false);                      // 屋根のまん中の、ガラスの明かり取り
    box(kariE, 1.7, 0.14, 3.4, '#9fd0e8', w / 2 + 0.55, 2.3, 0); for (const k of [-1, 1]) box(kariE, 0.12, 2.3, 0.12, '#c9d3d8', w / 2 + 1.2, 1.15, k * 1.5);   // 入口のひさし（駅前の側）
    box(ekiG, 12.5 * SP - (EKI.x * SP + w / 2), 0.06, 4 * SP, '#d9d4c8', (12.5 * SP - (EKI.x * SP + w / 2)) / 2 + w / 2, 0.03, 0, false);   // 駅前ひろば（石畳。ゴールの列まで）
    // 2026-12-18「駅の入り口のセメント部分を交番の下まで伸ばし、さらにバス停のエリアまで伸ばし敷き詰める」：駅前ひろばの手前のはし（z = -(EKI.z * SP - 2 * SP)）から、
    //   手前の道のマス（7 列目の手前のふち、z = -6.5 * SP）までの 1 列を、ひろばの左の線（駅舎の正面）からロータリーのアスファルトの右のはし（x = 17.5 * SP - 0.25）まで、同じ色・高さで敷く。
    //   交番（12, 7）とバスのりば 3 つ（ロータリーの手前の緑だった所）がこの上に載る
    { const x0 = EKI.x * SP + w / 2, x1 = 17.5 * SP - 0.25, z0 = -(EKI.z * SP - 2 * SP), z1 = -6.5 * SP;
      for (const [a, b] of MIJIKAI ? [[x0, 12.5 * SP], [13.5 * SP, x1]] : [[x0, x1]]) box(scene, b - a, 0.06, z1 - z0, '#d9d4c8', (a + b) / 2, 0.03, (z0 + z1) / 2, false);   // 短いマップは、道の列（x 13）をあける（道の板と同じ高さなので、重ねるとちらつく）
      // 同じ日「ゴールの下の芝生もセメントにして」：ゴールのマス（13, 10）の手前のふちから上の 1 列までの間を、駅前ひろばの右のふち（12.5 マス）からロータリーのアスファルトの左のはしまで敷く
      const gx0 = (MIJIKAI ? 13.5 : 12.5) * SP, gx1 = 13.5 * SP + 0.25, gz0 = -9.5 * SP;   // gx1：ロータリーのアスファルトの左のはし（敷地 4 マスの左のふち 13.5 マス + 0.25）
      box(scene, gx1 - gx0, 0.06, z0 - gz0, '#d9d4c8', (gx0 + gx1) / 2, 0.03, (gz0 + z0) / 2, false); }
  // 2026-12-18「建物の足もとと道のすき間から進めて」：芝生に直に立っていた建物の足もとに、駅前ひろばと同じセメント（同じ色・高さ）を、道のマスのふちまで敷きつめる。
  //   [x0, x1, z0, z1]：マスの位置（道のマスの中心が整数。ふちは 0.5 きざみ）。まず 1 か所（近道の通りぞいの店 4 軒の区画）を見せてから広げる
  // 前（見本の 1 か所だけ。高さ 0.06）：
  // for (const [x0, x1, z0, z1] of [
  //   [12.5, 17.5, 0.5, 2.5],                                                                   // 近道の通りぞいの店 4 軒（だがし屋・文房具屋・花屋・歯医者）の区画。手前・奥・右の道のマスまで
  // ]) box(scene, (x1 - x0) * SP, 0.06, (z1 - z0) * SP, '#d9d4c8', (x0 + x1) / 2 * SP, 0.03, -(z0 + z1) / 2 * SP, false);
  // 同じ日「OK、全部セメントで広げて、団地はアスファルトで」：道のマスに囲まれた区画を、セメント（団地だけアスファルト）で敷きつめる。
  //   敷地の地面（スーパー・図書館・市役所・銭湯・神社・ロータリー・郵便局など。高さ 0.04〜0.06）より低い 0.03 にして、その下に敷く。（→ 0.015 に下げた。下の「前：」の行）
  //   今ある敷地は、まわりに 0.25 ずつ芝生が見えていたので、そこがセメントになる。線路の砂利（x 10 ± 0.38）の上には敷かない。木（'ki'）の 2 マスは芝生のまま
  //   団地のアスファルトは駐車場と同じ色（ASPHALT '#9a9da3'。ASPHALT の決めはこれより後ろにあるので、色をそのまま書く）
  const SEMENTO = '#d9d4c8';
  for (const [x0, x1, z0, z1, iro = SEMENTO] of [
    [12.5, 17.5, 0.5, 2.5],                                                                   // 近道の通りぞいの店 4 軒（だがし屋・文房具屋・花屋・歯医者）の区画（見本）
    [13.5, 18.5, 3.5, 5.5],                                                                   // 肉屋・魚屋・郵便局・スクーター置き場・カフェの区画
    [12.5, 18.5, 12.5, 14.5],                                                                 // 商業ビル・タワマン（奥の道の向こう）
    [-0.5, 3.5, 0.5, 5.5, '#9a9da3'],                                                         // 団地 2 棟（アスファルト）
    [-0.5, 2.5, 5.5, 15.5],                                                                   // 団地の奥から、スーパー・駐車場・パチンコ店の列（敷地の下）と、町の左のふち
    [2.5, 9.5, 12.5, 15.5],                                                                   // 消防署・市役所の敷地の下
    [3.5, 7.5, 0.5, 5.5],                                                                     // 神社の敷地の下
    [4.5, 7.5, 5.5, 6.5],                                                                     // 跨線橋の西の坂と橋の下（神社と図書館の間）
    [3.5, 7.5, 6.5, 11.5],                                                                    // 図書館の敷地の下
    [8.5, 9.62, 0.5, 15.5],                                                                   // 遠回りの道（x 8）と線路の間の細長い所（跨線橋の下を含む）
    [10.38, 12.5, 1.5, 6.5],                                                                  // 線路の東：銭湯・駐車場の敷地の下と、跨線橋の東の坂の下
    [10.38, 12.5, 6.5, 14.5],                                                                 // 線路の東：駅と交番のまわり（駅前ひろばの外）から、商業ビルの左まで
    ...(MIJIKAI ? [[13.5, 18.5, 5.5, 6.5], [17.5, 18.5, 6.5, 12.5], [12.5, 17.5, 11.5, 12.5], [12.5, 13.5, 10.5, 11.5]] : []),   // 短いマップで、道が無くなる所（ロータリーのまわり）
    [13.5, 17.5, 6.5, 11.5],                                                                  // ロータリーの敷地の下（アスファルトのまわりの芝生の線）
  // 前：]) box(scene, (x1 - x0) * SP, 0.03, (z1 - z0) * SP, iro, (x0 + x1) / 2 * SP, 0.015, -(z0 + z1) / 2 * SP, false);
  //   同じ日「図書館の芝、ビカビカする」：図書館の芝の面（高さ 0.03）とセメントの上の面が同じ高さで、ちらついていた。どの地面よりも低い 0.015 にする
  ]) box(scene, (x1 - x0) * SP, 0.015, (z1 - z0) * SP, iro, (x0 + x1) / 2 * SP, 0.0075, -(z0 + z1) / 2 * SP, false);
  }
  // 電車（仮の箱）：線路を行ったり来たりする。駅で止まる
  const densha = new THREE.Group(); scene.add(densha);
  {
    for (const k of [-1, 1]) { const z = k * 2.75;
      box(densha, 1.5, 1.7, 5.2, C.densha, 0, 0.5 + 0.85, z); box(densha, 1.53, 0.55, 4.6, C.mado, 0, 0.5 + 1.1, z, false); box(densha, 1.3, 0.3, 4.8, C.kuro, 0, 0.36, z, false); }
    densha.position.set(SEN.x, 0, SEN.z0 - 8);
  }
  //   行き先を順にめぐる：駅（止まる）→ 奥のはし → 駅（止まる）→ 手前のはし → …。speed：速さ／kasoku：出だしと止まる時の加減／yasumi：止まる長さ（秒）
  // 2026-12-17「近道しようとしても、タイミング悪く、電車が来たら、踏切が閉じて強制ストップさられるの面白いと思った」
  //   「分かれ道に誰かが到達するまで、踏切の遮断機は下りていて、電車（は消えている）来ていない状況にしよう」：
  //   はじめ（DEN.on が false）は、遮断機は下りたまま・電車は見えない。誰かが分かれ道に着いたら、盤から M.denshaHashiru(true) を呼ぶと、電車が出て走り出す（その先の決まりは、まだ決まっていない）。
  //   街のマップ（見るだけ）は誰も歩かないので、ずっと「はじめ」のまま。前（1 番目）は、はじめから電車が行ったり来たりしていた
  densha.visible = false;
  // 3 番目（2026-12-17）「最初は開いていることにしよう。で、出目が何でも直前のマスで強制ストップして遮断機が下り電車が下から現れ、強制ストップさせられたマスのイベントを見て終了。これは最初の一人目だけ」：
  //   はじめは、遮断機は上がっている・電車は見えない。近道へ入った最初の 1 人だけ、出目が何でも踏切の直前のマス（近道の 1 マス目）で止められ、遮断機が下りて、電車が手前から現れて通りすぎる。
  //   その子は、止められたマスの出来事を見て、番が終わる。2 人目からは、何も起きない（遮断機は上がったまま）。
  //   → 同じ日「全員にする」：止められるのは、近道へ入った全員（最初の 1 人だけ、は取り消し）。
  //   ここにあるのは、その見せ方（M.fumikiriTomeru()：遮断機が下りる → 電車が手前から現れて奥へ通りすぎる → 遮断機が上がる。上がり始めたら解決する）だけ。止める・出来事を見せる・最初の 1 人だけにするのは、盤の仕事（盤はまだ無い）。
  //   FUMI_T：oriru＝遮断機が下りてから電車が現れるまで（秒）／haya＝電車の速さ／ato＝電車の真ん中が踏切をこれだけ過ぎたら、遮断機を上げる
  const FUMI_T = { oriru: 1.1, haya: 11, ato: 9, kasoku: 5 },   /* kasoku：駅で停まる時・駅を出る時の加減 */ FUMI = { dan: '', t: 0, res: null }, FUMI_Z = -FUMIKIRI[1] * SP;
  /* 前（3 番目）：電車は、踏切を通りすぎて、そのまま奥へ消えた
  function fumiTick(dt) {
    let want = 0;
    if (FUMI.dan === 'oriru') { FUMI.t += dt; if (FUMI.t >= FUMI_T.oriru) { FUMI.dan = 'tooru'; densha.visible = true; densha.position.z = SEN.z0 - 6; } }
    else { densha.position.z -= FUMI_T.haya * dt;
      if (densha.position.z < FUMI_Z - FUMI_T.ato) { want = KAN_AGE; if (FUMI.res) { const r = FUMI.res; FUMI.res = null; r(); } }
      if (densha.position.z < SEN.z1 + 6) { densha.visible = false; FUMI.dan = ''; } }
    kan.forEach(p => { p.rotation.x += (want - p.rotation.x) * Math.min(1, dt * 4); });
  }
  */
  // 4 番目（2026-12-17）「踏切で止められた時だけ出す形にするが、仮に１人目が出した電車は駅で停まっており、２人目が来た際は、駅に停車中の電車は北上して消え、下から新しく電車が現れる」：
  //   電車は、誰かが踏切で止められた時だけ出る。手前から現れて踏切を通り、駅で停まって、そのまま居る。次の子が止められると、駅に停まっていた電車は奥へ走り去って消え、手前から新しい電車が現れる。
  //   電車は 2 本（densha・densha2）を、来る役（kuru）と去る役（saru）で入れ替えて使う。tomari＝駅に停まっている電車
  const densha2 = densha.clone(); densha2.visible = false; scene.add(densha2);
  let denshaMihon = null;   // 2026-12-18「電車は確認しやすいように銭湯手前くらいに置いておいて」：確かめ用に止めておく電車（下の「電車のモデル」で作る）。踏切の演出が始まったら隠す
  const EKI_Z = -EKI.z * SP;
  Object.assign(FUMI, { kuru: null, saru: null, tomari: null, v: 0, sv: 0, age: false });
  function fumiTick(dt) {
    if (FUMI.saru) {                                   // 駅に停まっていた電車：奥へ走り去って消える
      FUMI.sv = Math.min(FUMI_T.haya, FUMI.sv + FUMI_T.kasoku * dt); FUMI.saru.position.z -= FUMI.sv * dt;
      if (FUMI.saru.position.z < SEN.z1 + 6) { FUMI.saru.visible = false; FUMI.saru = null; } }
    if (FUMI.dan === 'oriru') { FUMI.t += dt; if (FUMI.t >= FUMI_T.oriru) { FUMI.dan = 'tooru'; FUMI.kuru.visible = true; FUMI.kuru.position.set(SEN.x, 0, SEN.z0 - 6); } }   // 遮断機が下りたら、手前から現れる
    else if (FUMI.dan === 'tooru') {                   // 踏切を通り、駅で停まる
      const d = FUMI.kuru.position.z - EKI_Z; FUMI.v = Math.min(FUMI_T.haya, Math.sqrt(2 * FUMI_T.kasoku * Math.max(0, d)) + 0.3); FUMI.kuru.position.z -= Math.min(Math.max(0, d), FUMI.v * dt);
      if (!FUMI.age && FUMI.kuru.position.z < FUMI_Z - FUMI_T.ato) { FUMI.age = true; if (FUMI.res) { const r = FUMI.res; FUMI.res = null; r(); } }   // 踏切を過ぎたら、遮断機を上げて、盤へ知らせる
      if (d < 0.02) { FUMI.kuru.position.z = EKI_Z; FUMI.tomari = FUMI.kuru; FUMI.kuru = null; FUMI.dan = 'tsuita'; } }
    if (FUMI.dan === 'tsuita' && !FUMI.saru) FUMI.dan = '';   // 来た電車が停まり、去る電車も消えたら、おわり
    const want = FUMI.age ? KAN_AGE : 0;
    kan.forEach(p => { p.rotation.x += (want - p.rotation.x) * Math.min(1, dt * 4); });
  }
  const DEN = { on: false, speed: 9, kasoku: 5, v: 0, i: 0, wait: 0, tomaru: [[-EKI.z * SP, 2.5], [SEN.z1 + 8, 1.2], [-EKI.z * SP, 2.5], [SEN.z0 - 8, 1.2]] };
  function denshaTick(dt) {
    if (FUMI.dan) { fumiTick(dt); return; }            // 踏切で止められる見せ方の間（3 番目）
    // if (!DEN.on) { kan.forEach(p => { p.rotation.x += (0 - p.rotation.x) * Math.min(1, dt * 4); }); return; }   // 電車が出るまで：遮断機は下りたまま（2 番目）
    if (!DEN.on) { kan.forEach(p => { p.rotation.x += (KAN_AGE - p.rotation.x) * Math.min(1, dt * 4); }); return; }   // ふだん：遮断機は上がったまま・電車は居ない
    const [tz, yasumi] = DEN.tomaru[DEN.i], d = tz - densha.position.z, ad = Math.abs(d);
    if (DEN.wait > 0) { DEN.wait -= dt; if (DEN.wait <= 0) DEN.i = (DEN.i + 1) % DEN.tomaru.length; }
    else if (ad < 0.02) { densha.position.z = tz; DEN.v = 0; DEN.wait = yasumi; }
    else { const vmax = Math.min(DEN.speed, Math.sqrt(2 * DEN.kasoku * ad) + 0.3); DEN.v = Math.min(vmax, DEN.v + DEN.kasoku * dt); densha.position.z += Math.sign(d) * Math.min(ad, DEN.v * dt); }
    // 遮断機：電車が踏切の近くにいる間は下ろす
    const chikai = Math.abs(densha.position.z - (-FUMIKIRI[1] * SP)) < 14, want = chikai ? 0 : 1.35;
    kan.forEach(p => { p.rotation.x += (want - p.rotation.x) * Math.min(1, dt * 4); });
  }

  // ---- 札（場所の名前）----
  function label(text, p, y, big) {
    const tex = textTex(512, 128, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.94)'; rrect(g, 6, 6, w - 12, h - 12, 40); g.fill(); g.lineWidth = 6; g.strokeStyle = '#8a93a0'; g.stroke();
      g.fillStyle = '#1c1f26'; g.font = `700 60px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 3, w - 50); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, sizeAttenuation: false })); const k = big ? 1.25 : 1; s.scale.set(0.092 * k, 0.023 * k, 1);   /* 札は、寄っても離れても、画面の上で同じ大きさ（はじめは街と一緒に大きさが変わる札にして、寄ると画面をふさいだ） */ s.position.set(p.x, y, p.z); s.renderOrder = 10; scene.add(s); return s;
  }
  const LABELS = [label('遠回り', W(6.4, 1.5), 1.0), label('近道', W(13.5, -0.9), 1.2),   /* 建物の候補を置いたので、重ならない所へ動かした（前は W(3, 9)・W(13.5, 0)） */ label('跨線橋', W(8.5, 6), HASHI + 2.0), label('踏切', W(10, 0), 3.4), label('駅（仮）', W(EKI.x, EKI.z), 4.6)];

  // ---- 建物の候補（仮の箱。2026-12-17）----
  // 「まずは仮で、建物候補を置いて欲しいが、幼児期とは別にしたい。そして、その３Dの作成は幼児期に行った手法を用いたい。」
  // ・ここにあるのは、「何を・どこに置くか」を見るための仮の箱（色つきの箱＋屋根＋名前の札）。種類も場所も Claude の案で、まだ決まっていない
  // ・幼児期の建物（machi_data.js の 28 種類・machi_tatemono.js）は、ここでは使わない。小学期は、別の種類を新しく作る
  // ・本番の形は、幼児期と同じ手順で作る：案の絵（1 種類 1 枚。少し丸みのある、同じ絵柄）→ Meshy で立体に → 軽くする（make_tatemono_karui.py）→ データの JS に埋め込み → 敷地のマス目に合わせた大きさで出す
  // ・置き方：スタートのまわりと遠回りの側は住宅街（団地・神社・図書館・歯医者・市役所。左の道ぞいにスーパー・駐車場・パチンコ店）、近道の側は商店街（店 6 軒・銭湯）、ゴールのまわりは駅前（長い近代的な駅・バスのロータリー・奥の道の向こうに交番・コンビニ・郵便局・タワマン）
  // ・高さと奥の位置は、いつものカメラ（手前から奥を見る）で、すぐ奥の道のマスを隠さないように決めた（高い物は、奥の道から 1 マス以上手前に置く）。道の手前側（z = -1 の列）は、道が隠れるので空けてある
  // ・小学校は、学校のイベントのマップ（正門・体育館・渡り廊下・音楽室・飼育小屋・池）があるので、本番の形を作る時はそれに合わせる。ここは、校舎・体育館・プール・校庭の場所だけ
  // 種類：lot＝敷地（横×奥、マス）／h＝高さ／kabe・yane＝仮の色／hisashi＝店のひさしの色／draw＝箱 1 つで足りない物の組み方（g：敷地の真ん中が原点の入れ物、w・d：敷地の横・奥。手前＝ +z）
  const TC = { kabe: '#f6efe2', shiro: '#eef1f4', tsuchi: '#e6d3a8', ishi: '#d9d4c8', pool: '#7cc4e6', torii: '#d2493a' };
  // ---- 駐車場の道具（2026-12-17「駐車場と車と植木を幼児期のものに替えて」。幼児期の街 machi3d.js の parking と同じ寸法・色）----
  //   1 台ぶんの枠は PARK_W × PARK_L（車の長さ 0.9〜1.25 に合う、実物の 2.5m × 5m の比）。車は後ろから入れて、前を通路の方へ向ける
  const ASPHALT = '#9a9da3', PARK_W = 0.72, PARK_L = 1.45, SHIRO_SEN = '#f2f2ed';
  // waku：枠を n 台ぶん並べる。(cx, cz)：列のまん中（敷地の中の位置）／narabi：並ぶ向き 'x' か 'z'／hana：車の前が向く向き（並ぶ向きと直角の軸で +1・-1）
  //   cars：[枠の番号, 車の種類]。停める車は g.userData.kuruma に入れておき、下の「駐車場の車」で幼児期の車のモデルを置く
  function waku(g, cx, cz, n, narabi, hana, cars = []) {
    const at = (s, u) => narabi === 'z' ? [cx + u, cz + s] : [cx + s, cz + u], ushiro = -hana * (PARK_L / 2 - 0.14);
    for (let i = 0; i <= n; i++) { const [x, z] = at((i - n / 2) * PARK_W, 0); narabi === 'z' ? box(g, PARK_L, 0.012, 0.05, SHIRO_SEN, x, 0.066, z, false) : box(g, 0.05, 0.012, PARK_L, SHIRO_SEN, x, 0.066, z, false); }   // 白い線
    for (let i = 0; i < n; i++) { const [x, z] = at((i + 0.5 - n / 2) * PARK_W, ushiro); narabi === 'z' ? box(g, 0.08, 0.07, 0.4, C.stone, x, 0.095, z, false) : box(g, 0.4, 0.07, 0.08, C.stone, x, 0.095, z, false); }   // 車止め
    const ku = g.userData.kuruma || (g.userData.kuruma = []);
    cars.forEach(([i, kind]) => { const [x, z] = at((i + 0.5 - n / 2) * PARK_W, -hana * (PARK_L / 2 - 0.2)); ku.push({ kind, x, z, narabi, hana }); });   // x・z：車のお尻の位置
  }
  // pHyoushiki：「P」の標識（幼児期の街と同じ）。(x, z)：立てる所／yaw：向き（0 で、字の面が手前）
  function pHyoushiki(g, x, z, yaw) {
    const p = new THREE.Group(); box(p, 0.05, 1.3, 0.05, C.iron, 0, 0.65, 0); box(p, 0.46, 0.46, 0.04, '#2f6fd0', 0, 1.3, 0.03);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, map: textTex(128, 128, (c, w, h) => { c.fillStyle = '#2f6fd0'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#fff'; c.lineWidth = 6; rrect(c, 7, 7, w - 14, h - 14, 12); c.stroke(); c.fillStyle = '#fff'; c.font = `700 96px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', w / 2, h / 2 + 6); }) }));
    face.position.set(0, 1.3, 0.052); p.add(face); p.position.set(x, 0, z); p.rotation.y = yaw; g.add(p);
  }
  const TATEMONO_SHOU = {
    // danchi:   { name: '団地',     lot: [2, 2], h: 4.2, kabe: '#f1ece2', yane: '#b9b2a6' },
    //   → 2026-12-17「２×２より、２×４で作って欲しい。その方が団地感がある」：道ぞいに 4 マス・奥行き 2 マスの横長の棟に
    danchi:   { name: '団地',     lot: [4, 2], h: 4.2, kabe: '#f1ece2', yane: '#b9b2a6', glb: 'danchi', glbMuki: 180 },   // glb：Meshy で作ったモデルの名前（machi_shou_data.js にあれば箱と置きかえる）。
                                                                                    // glbMuki：モデルの入口が +z を向くように回す角度。団地はベランダ側を正面にして作った（3 回目）ので 180
    // 小学校：はじめは遠回りの輪の中（敷地 4×4、校舎は 2 階の高さ、うらにプール）に置いたが、奥の道（z = 12）のマスが校舎に隠れたので、輪の奥（道の向こう側）へ出した。
    //   道に面して校庭、その奥に校舎（3 階の高さ）、右手前に体育館。プールは、学校のマップでの場所が決まっていないので、仮では置かない
    gakkou:   { name: '小学校',   lot: [4, 3], h: 3.2, draw(g, w, d) {
      box(g, w, 0.05, d, TC.tsuchi, 0, 0.025, 0, false);                                                    // 校庭（土）
      box(g, w - 0.8, 3.2, 2.4, TC.shiro, 0, 1.6, -d / 2 + 1.5); box(g, w - 0.5, 0.2, 2.7, '#8fa3b5', 0, 3.3, -d / 2 + 1.5);   // 校舎（奥）
      box(g, 3.0, 2.2, 2.4, '#f3e6c8', w / 2 - 1.8, 1.1, d / 2 - 1.6); box(g, 3.3, 0.2, 2.7, '#7fae8d', w / 2 - 1.8, 2.3, d / 2 - 1.6); } },   // 体育館（右手前）
    // 前：jinja: { name: '神社', lot: [2, 2], h: 2.2, draw … }（箱のお社と鳥居）
    //   → 同じ日「西宮の戎神社を参考に作って欲しい」「神社のサイズは図書館と同じでいい」「少し高い位置に作って、階段も作って欲しい」：
    //     敷地を 4×5 にし、Meshy のモデル（石垣の台の上に拝殿と三連の本殿、正面に石段）を奥へ。モデルの奥行きが敷地の 0.62 倍、背中を奥のふちから 0.3。
    //     手前の 4.4 ほどは、表大門・練塀・参道・灯籠を置く場所として空けてある（soto：今は砂利の色の地面だけ）
    jinja:    { name: '神社',     lot: [4, 5], h: 3.7, glb: 'jinja', glbHaba: 0.62, glbZure: -2.08,
      // 前：komono: [['akamon', 0, 5.15, 0, 2.4]],                                                               // 同じ日「朱の門の絵を描いて」：正面のふちに朱の門（西宮神社の表大門が手本。Meshy）。参道が門の下を通る
      //   → 同じ日「OK、石灯籠の絵を描いて」→ Meshy：門の手前、練塀の前の左右に石灯籠を 1 基ずつ（西宮神社の表大門の前のように、参道をはさんで）
      komono: [['akamon', 0, 5.15, 0, 2.4], ['tourou', -2.0, 5.73, 0, 1.5], ['tourou', 2.0, 5.73, 0, 1.5]],
      // 前：soto(g, w, d) { box(g, w + 0.5, 0.04, d + 0.5, '#d9cfbd', 0, 0.02, 0, false); },
      //   → 同じ日「敷地内の石畳は、戎神社を参考にして欲しい」：西宮神社の境内のように、敷地いっぱいに砂利（jari）を敷き、
      //     正面のまん中から石段の下まで、横長の板石を横向きに並べた参道（sandou）を通す（どちらも machi_shou_tex_data.js の絵。読めない時は砂利の色のまま）
      soto(g, w, d) { box(g, w + 0.5, 0.04, d + 0.5, '#d9cfbd', 0, 0.02, 0, false);
        const SW = 1.7, z0 = 1.75, z1 = d / 2 + 0.25;                                                       // 参道の幅・奥の端（石段の下）・手前の端（敷地のふち）
        (async () => { if (!window.MACHI_SHOU_TEX) await new Promise(done => { const s = document.createElement('script'); s.src = 'machi_shou_tex_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
          const T = window.MACHI_SHOU_TEX || {};
          const shiku = async (src, pw, pd, z, y, tl) => { if (!src) return; const tx = await new THREE.TextureLoader().loadAsync(src);
            tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8; tx.repeat.set(pw / tl, pd / tl);
            const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.set(0, y, z); m.receiveShadow = true; g.add(m); };
          await shiku(T.jari, w + 0.5, d + 0.5, 0, 0.045, 2.2);                                              // 境内の砂利（画像 1 枚が 2.2 四方）
          await shiku(T.sandou, SW, z1 - z0, (z0 + z1) / 2, 0.05, 2.6);                                      // 参道の板石（画像 1 枚が 2.6 四方 ＝ 板 1 枚が横 0.65 ほど）
          // 練塀（同じ日「OK、練塀を作って」）：西宮神社の大練塀のように、石の土台の上に黄土色の土壁（neribei）、その上に本瓦の屋根（kawara）。
          //   敷地のふちから 0.2 内側を一周し、正面は門の柱の横で切る（門のまん中の線にそろえる。門より手前は塀の外で、灯籠などを置く所）
          const tex = async src => { if (!src) return null; const t = await new THREE.TextureLoader().loadAsync(src); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
          const kabeT = await tex(T.neribei), kawaraT = await tex(T.kawara);
          const kurikaesi = (t, u, v) => { const c = t.clone(); c.repeat.set(u, v); c.needsUpdate = true; return c; };
          const KT = 0.28, KB = 0.12, KH = 0.85, YH = 0.2, YD = 0.17, Y0 = 0.04;                             // 壁の厚み・土台の高さ・壁の高さ・屋根の高さ・屋根の張り出し・地面
          const kuro = new THREE.MeshStandardMaterial({ color: '#4a4c50', roughness: 0.9, side: THREE.DoubleSide }), ishi = new THREE.MeshStandardMaterial({ color: '#aaa59b', roughness: 0.95 });
          const hei = (x0, z0, x1, z1, e0, e1) => {                                                          // (x0, z0) → (x1, z1) の塀。e0・e1：両端をのばす長さ（角で重ねる）
            const dx = x1 - x0, dz = z1 - z0, L0 = Math.hypot(dx, dz), ux = dx / L0, uz = dz / L0, L = L0 + e0 + e1;
            const s = new THREE.Group(); s.position.set((x0 - ux * e0 + x1 + ux * e1) / 2, 0, (z0 - uz * e0 + z1 + uz * e1) / 2); s.rotation.y = -Math.atan2(dz, dx); g.add(s);
            const dai = new THREE.Mesh(new THREE.BoxGeometry(L, KB, KT + 0.08), ishi); dai.position.y = Y0 + KB / 2; dai.castShadow = dai.receiveShadow = true; s.add(dai);   // 石の土台
            const km = new THREE.MeshStandardMaterial(kabeT ? { map: kurikaesi(kabeT, L / 1.2, KH / 1.2), roughness: 1 } : { color: '#d6c08e', roughness: 1 });
            const kb = new THREE.Mesh(new THREE.BoxGeometry(L, KH, KT), km); kb.position.y = Y0 + KB + KH / 2; kb.castShadow = kb.receiveShadow = true; s.add(kb);   // 土壁
            const ye = Y0 + KB + KH - 0.03, yr = Y0 + KB + KH + YH, hw = KT / 2 + YD, Le = L + 0.12, a = -Le / 2, b = Le / 2, sl = Math.hypot(hw, yr - ye), TL = 1.2;
            const p = [], uv = [], men = (q, w) => { for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...q[i]); uv.push(...w[i]); } };
            men([[a, ye, hw], [b, ye, hw], [b, yr, 0], [a, yr, 0]], [[a / TL, sl / TL], [b / TL, sl / TL], [b / TL, 0], [a / TL, 0]]);          // 手前の屋根の面（瓦の列は棟から軒へ）
            men([[b, ye, -hw], [a, ye, -hw], [a, yr, 0], [b, yr, 0]], [[b / TL, sl / TL], [a / TL, sl / TL], [a / TL, 0], [b / TL, 0]]);        // 奥の屋根の面
            const yg = new THREE.BufferGeometry(); yg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); yg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); yg.computeVertexNormals();
            const ym = new THREE.MeshStandardMaterial(kawaraT ? { map: kawaraT, roughness: 0.85, side: THREE.DoubleSide } : { color: '#5a5e64', roughness: 0.85, side: THREE.DoubleSide });
            const ya = new THREE.Mesh(yg, ym); ya.castShadow = ya.receiveShadow = true; s.add(ya);
            const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute([a, ye, hw, a, yr, 0, a, ye, -hw, b, ye, -hw, b, yr, 0, b, ye, hw, a, ye, hw, a, ye, -hw, b, ye, -hw, a, ye, hw, b, ye, -hw, b, ye, hw], 3)); tg.computeVertexNormals();
            s.add(new THREE.Mesh(tg, kuro));                                                                  // 屋根の両はしの三角と、軒の裏
            const mune = new THREE.Mesh(new THREE.BoxGeometry(Le + 0.02, 0.07, 0.1), kuro); mune.position.y = yr + 0.01; mune.castShadow = true; s.add(mune);   // 棟の瓦
          };
          const X = (w + 0.5) / 2 - 0.2, ZB = -(d + 0.5) / 2 + 0.2, ZF = 5.15, G = 0.88, e = KT / 2;           // 左右の塀の線・奥の塀の線・正面の塀の線（門のまん中）・門の柱の外がわ
          hei(-X, ZB, X, ZB, e, e); hei(-X, ZB, -X, ZF, e, e); hei(X, ZB, X, ZF, e, e);                      // 奥・左・右
          hei(-X, ZF, -G, ZF, e, 0); hei(G, ZF, X, ZF, 0, e);                                                // 正面（門の左右）
        })(); },
      draw(g, w, d) {
      box(g, w, 0.05, d, TC.ishi, 0, 0.025, 0, false);
      box(g, 2.4, 1.5, 1.8, '#f3e9d6', 0, 0.75, -d / 2 + 1.5); box(g, 3.0, 0.3, 2.4, '#5f7a5a', 0, 1.65, -d / 2 + 1.5);   // お社
      for (const k of [-1, 1]) box(g, 0.18, 1.9, 0.18, TC.torii, k * 0.85, 0.95, d / 2 - 0.7);                              // 鳥居
      box(g, 2.3, 0.18, 0.22, TC.torii, 0, 1.95, d / 2 - 0.7); box(g, 1.8, 0.12, 0.16, TC.torii, 0, 1.55, d / 2 - 0.7); } },
    // toshokan: { name: '図書館',   lot: [2, 2], h: 2.8, kabe: '#efe6d8', yane: '#8a7d9c' },
    //   → 2026-12-17「高砂図書館を参考にして、２×３で図書館を作って欲しい」：横に長い 3×2 に（団地の「２×４」と同じく、長い辺を横に）
    // toshokan: { name: '図書館',   lot: [3, 2], h: 2.8, kabe: '#efe6d8', yane: '#8a7d9c', glb: 'toshokan', glbHaba: 0.72, glbZure: -0.2, ishidatami: true },   ← 植え込みで囲んでいた時
    //   → 同じ日「図書館の敷地は、枠いっぱいにして欲しい。枠の低木はやめにする。池と木を敷地内に配置して欲しい」：建物は元の大きさに戻し、石畳・池・木は下の toshokan_shiki に
    toshokan: { name: '図書館',   lot: [3, 2], h: 2.8, kabe: '#efe6d8', yane: '#8a7d9c', glb: 'toshokan' },   // glb：2026-12-17 Meshy のモデル（正面が +z）。
    //   glbHaba・glbZure・ishidatami：同じ日「図書館の敷地は石畳にして、低木の植木で囲って」。建物を敷地の 0.72 倍に縮め、0.2 奥へ寄せて、まわりを石畳（画像）と植え込みにする
    // 前：haisha:   { name: '歯医者',   lot: [1, 1], h: 2.0, kabe: TC.shiro, yane: '#7fc4c0' },
    // 前：dagashi:  { name: 'だがし屋', lot: [1, 1], h: 1.7, kabe: TC.kabe, yane: '#8a6a4f', hisashi: '#e9b44c' },
    // 前：bunbougu: { name: '文房具屋', lot: [1, 1], h: 2.0, kabe: TC.kabe, yane: '#6f7f95', hisashi: '#5b8fd9' },
    // glb：2026-12-17「OK、次は商店街の店を全部作って」→「進めて」。商店街の 6 軒（ここの 3 軒と、下の肉屋・魚屋・花屋）を Meshy のモデル（正面が +z）に。読めない時は箱
    haisha:   { name: '歯医者',   lot: [1, 1], h: 2.0, kabe: TC.shiro, yane: '#7fc4c0', glb: 'haisha' },
    dagashi:  { name: 'だがし屋', lot: [1, 1], h: 1.7, kabe: TC.kabe, yane: '#8a6a4f', hisashi: '#e9b44c', glb: 'dagashi' },
    bunbougu: { name: '文房具屋', lot: [1, 1], h: 2.0, kabe: TC.kabe, yane: '#6f7f95', hisashi: '#5b8fd9', glb: 'bunbougu' },
    // nikuya:   { name: '肉屋',     lot: [1, 1], h: 1.9, kabe: TC.kabe, yane: '#9a6a5f', hisashi: '#d9645b' },
    // sakanaya: { name: '魚屋',     lot: [1, 1], h: 1.8, kabe: TC.kabe, yane: '#5f8a95', hisashi: '#4fa7b8' },
    //   → 2026-12-17「肉屋と魚屋を１×２にして、郵便局の背面へ」：道ぞいに横 2 マス・奥行き 1 マスに
    // 前：nikuya:   { name: '肉屋',     lot: [2, 1], h: 1.9, kabe: TC.kabe, yane: '#9a6a5f', hisashi: '#d9645b' },
    // 前：sakanaya: { name: '魚屋',     lot: [2, 1], h: 1.8, kabe: TC.kabe, yane: '#5f8a95', hisashi: '#4fa7b8' },
    // 前：hanaya:   { name: '花屋',     lot: [1, 1], h: 1.9, kabe: TC.kabe, yane: '#8f9a6a', hisashi: '#e58fb1' },
    nikuya:   { name: '肉屋',     lot: [2, 1], h: 1.9, kabe: TC.kabe, yane: '#9a6a5f', hisashi: '#d9645b', glb: 'nikuya' },     // glb：上の歯医者の所の 2026-12-17 の書きつけ
    sakanaya: { name: '魚屋',     lot: [2, 1], h: 1.8, kabe: TC.kabe, yane: '#5f8a95', hisashi: '#4fa7b8', glb: 'sakanaya' },
    hanaya:   { name: '花屋',     lot: [1, 1], h: 1.9, kabe: TC.kabe, yane: '#8f9a6a', hisashi: '#e58fb1', glb: 'hanaya' },
    omocha:   { name: 'おもちゃ屋', lot: [1, 1], h: 2.1, kabe: TC.kabe, yane: '#b0705a', hisashi: '#f08a3c' },
    kissa:    { name: '喫茶店',   lot: [1, 1], h: 1.9, kabe: '#efe2cf', yane: '#6b5140', hisashi: '#8a6a4f' },
    // 前：sentou:   { name: '銭湯',     lot: [2, 1], h: 2.3, draw(g, w, d) {
    // glb：2026-12-17「銭湯に着手して」→「OK、Meshy７へ」。Meshy のモデル（宮造りの銭湯。正面の唐破風の玄関が +z）。読めない時は下の箱
    sentou:   { name: '銭湯',     lot: [2, 1], h: 2.3, glb: 'sentou', draw(g, w, d) {
      box(g, w, 2.3, d, '#f1e7d5', 0, 1.15, 0); box(g, w + 0.24, 0.24, d + 0.24, '#5f6f85', 0, 2.42, 0); box(g, 0.42, 4.2, 0.42, '#cfc8bd', -w / 2 + 0.6, 2.1, -d / 2 + 0.5);   // 煙突つき（前は右奥 w / 2 - 0.6。道へ向けて回すと跨線橋の下り口の前に立つので、左奥へ）
      box(g, 1.8, 0.14, 0.6, '#5f6f85', 0, 1.45, d / 2 + 0.3); box(g, 1.3, 0.55, 0.06, '#3b5ea8', 0, 1.1, d / 2 + 0.04, false); } },   // 2026-12-17「入口は道側に」：入口のひさしと、のれん（この面が入口。敷地の向きで道へ向ける）
    // super:    { name: 'スーパー', lot: [2, 2], h: 2.6, kabe: TC.shiro, yane: '#d9645b' },   ← 入口の向きが無かった
    // 2026-12-17「スーパーは道沿いに入り口が向いていて、その横は広めの駐車場があり、駐車場を挟んだ向こう側にパチンコ店が欲しい。学校を無くして、市役所を作って欲しい。」
    //   スーパー・パチンコ店は、入口（ひさし）のある面を道へ向ける（敷地の 4 つ目の数字が、向き。90 で右＝東の道を向く）
    //   駐車場は、手前のスーパーに隠れる分があるので、奥行きを 4 マスにし（はじめ 3 マスは、ほとんど見えなかった）、スーパーは少し低くした（2.6 → 2.2）
    super:    { name: 'スーパー', lot: [2, 2], h: 2.2, kabe: TC.shiro, yane: '#d9645b', hisashi: '#9fd0e8', glb: 'super' },   // 2026-12-17 Meshy のモデル（正面の店先が +z）
    // 2026-12-17「駐車場と車と植木を幼児期のものに替えて」：アスファルトの色・細い白線・車止め・「P」の標識は幼児期の街（machi3d.js の parking）と同じ作り。
    //   車は幼児期の車のモデル（machi_kuruma_data.js）を、下の「駐車場の車」で枠（userData.kuruma）に停める。前の作り（箱の車）：
    // chuusha:  { name: '駐車場',   lot: [2, 4], h: 0.7, draw(g, w, d) {
    //   box(g, w, 0.06, d, '#a3a8ae', 0, 0.03, 0, false);                                                     // アスファルト
    //   for (let k = -4; k <= 4; k++) for (const s of [-1, 1]) box(g, 1.7, 0.02, 0.07, '#ffffff', s * (w / 2 - 1.05), 0.07, k * 1.05, false);   // 白い線（左右に 8 台ずつ）
    //   [[-1, -3.65, '#d9645b'], [-1, -0.5, '#f4f6f8'], [-1, 2.65, '#8fbf3f'], [1, -2.6, '#5b8fd9'], [1, -1.55, '#e9b44c'], [1, 1.6, '#f08a3c']].forEach(([s, z, c]) => {   // 停まっている車（箱）
    //     box(g, 1.3, 0.42, 0.72, c, s * (w / 2 - 1.05), 0.33, z, false); box(g, 0.7, 0.3, 0.66, '#dff0ff', s * (w / 2 - 1.1), 0.66, z, false); }); } },
    chuusha:  { name: '駐車場',   lot: [2, 4], h: 0.7, draw(g, w, d) {
      box(g, w, 0.06, d, ASPHALT, 0, 0.03, 0, false);                                                       // アスファルト
      waku(g, -w / 2 + 0.2 + PARK_L / 2, 0, 12, 'z', 1, [[1, 'compact'], [5, 'minivan'], [10, 'kei']]);       // 左の列（前を、まん中の通路へ）
      waku(g, w / 2 - 0.2 - PARK_L / 2, 0, 12, 'z', -1, [[2, 'sedan'], [3, 'suv'], [8, 'haitatsu_van']]);     // 右の列
      pHyoushiki(g, w / 2 - 0.16, d / 2 - 0.14, 0); } },
    // 2026-12-17「ゴメン銭湯を橋の横へ戻して、その横に駐車場を」：郵便局の背中側（手前の列）の、横長の駐車場（5×1 マス）。車は道に向かって縦に停める
    chuusha2: { name: '駐車場',   lot: [5, 1], h: 0.7, draw(g, w, d) {
      box(g, w, 0.06, d, '#a3a8ae', 0, 0.03, 0, false);                                                     // アスファルト
      for (let k = -5; k <= 5; k++) box(g, 0.07, 0.02, 1.5, '#ffffff', k * 1.1, 0.07, -0.2, false);         // 白い線（10 台ぶん）
      [[-3.85, '#5b8fd9'], [-1.65, '#f4f6f8'], [0.55, '#e9b44c'], [3.85, '#d9645b']].forEach(([x, c]) => {    // 停まっている車（箱）
        box(g, 0.72, 0.42, 1.3, c, x, 0.33, -0.25, false); box(g, 0.66, 0.3, 0.7, '#dff0ff', x, 0.66, -0.2, false); }); } },
    // 2026-12-17「郵便局の並びに１×２のスタバ的な店を」：今どきのコーヒーのお店（2×1 マス）。実在の店の名前・印は使わないので、名前は「カフェ」。
    //   平屋で、道の側（入口の面）は大きなガラス。木の色の外壁と、こげ茶の屋根・ひさし（実在の店の色・印に寄せない）
    // 同じ日「違う、駐車場のは銭湯の横」：銭湯のすぐ横（線路と道の間）の、縦長の小さい駐車場（1×2 マス）。車は道（右）に向かって停める
    // 前の作り（箱の車。2026-12-17 に幼児期の作りへ替えた）：
    // chuusha3: { name: '駐車場',   lot: [1, 2], h: 0.7, draw(g, w, d) {
    //   box(g, w, 0.06, d, '#a3a8ae', 0, 0.03, 0, false);                                                     // アスファルト
    //   box(g, w, 0.06, 0.5, '#a3a8ae', 0, 0.03, d / 2 + 0.25, false);                                        // 手前の 2×2 の駐車場とのすき間（敷地どうしの 0.5）をうめて、つなげる（2026-12-17）
    //   for (let k = -2; k <= 2; k++) box(g, 1.5, 0.02, 0.07, '#ffffff', -0.2, 0.07, k * 1.1, false);          // 白い線（4 台ぶん）
    //   [[-1.65, '#5b8fd9'], [0.55, '#f4f6f8'], [1.65, '#e9b44c']].forEach(([z, c]) => {                        // 停まっている車（箱）
    //     box(g, 1.3, 0.42, 0.72, c, -0.25, 0.33, z, false); box(g, 0.7, 0.3, 0.66, '#dff0ff', -0.2, 0.66, z, false); }); } },
    chuusha3: { name: '駐車場',   lot: [1, 2], h: 0.7, draw(g, w, d) {
      box(g, w, 0.06, d, ASPHALT, 0, 0.03, 0, false);                                                       // アスファルト
      box(g, w, 0.06, 0.5, ASPHALT, 0, 0.03, d / 2 + 0.25, false);                                          // 手前の 2×2 の駐車場とのすき間（敷地どうしの 0.5）をうめて、つなげる（2026-12-17）
      waku(g, -0.2, 0, 5, 'z', 1, [[0, 'kei'], [2, 'compact'], [4, 'keitora']]);                             // 1 列。前を道（右）へ
      pHyoushiki(g, w / 2 - 0.16, -d / 2 + 0.14, Math.PI / 2); } },
    // 同じ日「銭湯を銭湯側に下げて、手前に駐車場と、今の駐車場を２×２で駐車場を繋いで欲しい」：今の駐車場を線路の側へ広げた 2×2。
    //   銭湯の前の 1×2（chuusha3）とつながって、L 字の 1 つの駐車場に見えるよう、アスファルトの色・高さをそろえる（名前の札は chuusha3 の 1 つだけ）
    // 前の作り（箱の車。2026-12-17 に幼児期の作りへ替えた）：
    // chuusha4: { name: '駐車場', nofuda: true, lot: [2, 2], h: 0.7, draw(g, w, d) {   // 名前が空だと Blender で敷地と見分けがつかないので、名前は入れて札だけ出さない（nofuda）
    //   box(g, w, 0.06, d, '#a3a8ae', 0, 0.03, 0, false);                                                     // アスファルト
    //   [-1.3, 1.3].forEach(x => { for (let k = -2; k <= 2; k++) box(g, 1.5, 0.02, 0.07, '#ffffff', x, 0.07, k * 1.1, false); });   // 白い線（2 列 × 4 台ぶん）
    //   [[-1.3, -1.65, '#d9645b'], [-1.3, 1.65, '#f4f6f8'], [1.3, -0.55, '#5b8fd9'], [1.3, 1.65, '#7a8a5b']].forEach(([x, z, c]) => {   // 停まっている車（箱）
    //     box(g, 1.3, 0.42, 0.72, c, x, 0.33, z, false); box(g, 0.7, 0.3, 0.66, '#dff0ff', x + (x < 0 ? -0.05 : 0.05), 0.66, z, false); }); } },
    chuusha4: { name: '駐車場', nofuda: true, lot: [2, 2], h: 0.7, draw(g, w, d) {   // 名前が空だと Blender で敷地と見分けがつかないので、名前は入れて札だけ出さない（nofuda）
      box(g, w, 0.06, d, ASPHALT, 0, 0.03, 0, false);                                                       // アスファルト
      waku(g, -1.3, 0, 5, 'z', 1, [[0, 'sedan'], [3, 'suv']]); waku(g, 1.3, 0, 5, 'z', -1, [[1, 'minivan'], [4, 'haitatsu_truck']]); } },   // 2 列（前を、まん中の通路へ）
    // 同じ日「その区間を銭湯の配置にしたいから敷地は繋げて欲しい」：銭湯と 2 つの駐車場の下に敷く、1 枚の敷地（2×4 マス）。
    //   敷地どうしの 0.5 のすき間（草）をうめて、銭湯と駐車場を 1 つの敷地に見せる。駐車場のアスファルト（上の面 0.06）より少し低くして、重ならないように
    // 2026-12-17「銭湯のように、スーパーとパチンコ店の土台も駐車場の延長にして、コンクリにして」：スーパー・駐車場・パチンコ店の下に敷く、1 枚の敷地（2×8 マス）。作りは銭湯の敷地と同じ
    super_shiki: { name: 'スーパーの敷地', nofuda: true, lot: [2, 8], h: 0.1, draw(g, w, d) {
      box(g, w, 0.04, d, ASPHALT, 0, 0.02, 0, false); } },                                                  // 敷地のアスファルト（駐車場と同じ色）
    // 2026-12-17「図書館の敷地は、枠いっぱいにして欲しい。…池と木を敷地内に配置して欲しい」：遠回りの輪の内側いっぱい（x 4〜7・z 7〜11 の 4×5 マス）の敷地。
    //   ishidatami：貼る石畳の画像（machi_shou_tex_data.js）。shikiFull：まわりの 0.25 のすき間も埋めて、道のマスのきわまで敷く。
    //   ike・ki：池（幼児期の公園の池）と木（公園の木）を置く場所（敷地の中の位置。+z が手前＝跨線橋の側＝図書館の正面の側）
    // 前：toshokan_shiki: { …, ishidatami: 'ishidatami', shikiFull: true, ike: [-2.7, 4.9], ki: [[2.6, 5.0], [4.3, 3.4], [-4.4, 1.2]], draw … }   ← 敷地ぜんぶを石畳にしていた時
    //   → 同じ日「敷石はこんな感じ、そして、その周りには芝生と植木」「ぐるっと歩道のように敷石を配置している」（高砂市立図書館の写真）：
    //   地面は芝生（shiba）。敷石（ishidatami）は、建物のまわりを一周する角の丸い歩道（shuukai：内側の四角 x0・x1・z0・z1、幅、外の角の丸み）と、
    //   入口から手前の道へ広がる歩道（michi：多角形の点 [x, z]）だけ。建物と一周の歩道の間の帯に低い植え込み（ueki：[x0, x1, z0, z1]）。
    //   建物（図書館のモデル）は敷地の中で x -3.6〜3.6・z -3.65〜1.05（屋根のふち）。+z が手前（跨線橋の側）
    // 同じ日「消防署と市役所の敷石は繋げて」：消防署（x 3〜5）と市役所（x 6〜9）をまたぐ 1 枚の敷地（7×3）。御影石の板の敷石を切れ目なく
    yakusho_shiki: { name: '消防署と市役所の敷地', nofuda: true, lot: [7, 3], h: 0.1, ishidatami: 'shiyakusho_ishi', draw(g, w, d) {
      box(g, w, 0.04, d, TC.ishi, 0, 0.02, 0, false); } },                                                 // 画像が読めない時の、石の色の地面
    toshokan_shiki: { name: '図書館の敷地', nofuda: true, lot: [4, 5], h: 0.1, ishidatami: 'ishidatami', shikiFull: true, shiba: 'shiba',
      shuukai: { x0: -4.0, x1: 4.0, z0: -4.0, z1: 1.4, haba: 0.75, maru: 1.0 },
      // michi: [[-1.3, 0.6], [1.0, 0.6], [1.0, 2.2], [1.6, 6.5], [-1.9, 6.5], [-1.3, 2.2]],   ← 入口から真っすぐ手前へ広がっていた時
      //   → 同じ日「図書館の池を右側に、敷石の道を左の角から入る感じに」：入口と一周の歩道をつなぐ短い道と、一周の歩道から敷地の左手前の角へ斜めに広がる道（多角形を並べる）
      michi: [[[-1.3, 0.6], [1.0, 0.6], [1.0, 1.5], [-1.3, 1.5]], [[-2.6, 2.0], [-0.6, 2.0], [-3.0, 6.5], [-5.2, 6.5], [-5.2, 4.3]]],
      // ueki: [[-3.6, -1.5, 1.22, 1.22], [1.2, 3.6, 1.22, 1.22], [-3.82, -3.82, -3.3, 0.9], [3.82, 3.82, -3.3, 0.9]],   ← 同じ日「図書館の低木の枠要らない」で外した（建物と歩道の間は芝生だけ）
      // ike: [-3.55, 4.35], ki: [[3.0, 3.5], [4.5, 3.0], [-4.6, 6.0], [2.5, -5.6]],   ← 池が左にあった時
      ike: [3.4, 3.3], ikeKirei: true, ki: [[0.3, 3.4], [1.3, 5.0], [2.5, -5.6], [-2.5, -5.6]], draw(g, w, d) {
      box(g, w + 0.5, 0.04, d + 0.5, TC.ishi, 0, 0.02, 0, false); } },                                                 // 画像が読めない時の、石の色の地面
    sentou_shiki: { name: '銭湯の敷地', nofuda: true, lot: [2, 4], h: 0.1, draw(g, w, d) {
      box(g, w, 0.04, d, ASPHALT, 0, 0.02, 0, false); } },                                                  // 敷地のアスファルト（2026-12-17 駐車場と同じ幼児期の色に。前は '#a3a8ae'）
    // 2026-12-17「肉屋と魚屋を一マス開け、木を植えて」：肉屋と魚屋の間の 1 マスに植える、仮の木（箱で作った幹と、3 段の葉）。札は出さない
    ki:       { name: '木', nofuda: true, lot: [1, 1], h: 2.6, draw(g, w, d) {
      box(g, 0.32, 1.1, 0.32, '#8a6a4a', 0, 0.55, 0);                                                       // 幹
      box(g, 1.7, 0.7, 1.7, '#6fae5c', 0, 1.35, 0); box(g, 1.3, 0.6, 1.3, '#7dbb66', 0, 1.95, 0); box(g, 0.8, 0.45, 0.8, '#8cc672', 0, 2.45, 0); } },   // 葉（下から 3 段）
    // glb：2026-12-17「郵便局とスタバ風カフェを作って」。Meshy のモデル（正面が +z。実在の店の名前・印・色は使わない）。読めない時は下の箱
    // 2026-12-17「郵便局、１×２にして、郵便のバイクを並べて欲しい」「つまり、空いたスペース、反対側に木があるところにバイクを置いて欲しい」→「OK、スクーターで描き直して」：
    //   郵便局を 2 マスにして空いた 1 マス（x 16・z 5。手前の列の木の背中側）に、配達のスクーター（Meshy。どのメーカーにも寄せない形）を 4 台、前を奥の道へ向けて並べる。
    //   足もとは薄いコンクリートの床。札は出さない。モデルは前が -x なので、komono の向きを 90 にして前を +z（道）へ
    // 前：yuubin_bike: { name: '郵便局のバイク置き場', nofuda: true, lot: [1, 1], h: 0.1, draw(g, w, d) {
    //   box(g, w, 0.04, d, '#cfcac0', 0, 0.02, 0, false); },
    //   komono: [['yuubin_bike', -0.72, 0, 90, 0.45], ['yuubin_bike', -0.24, 0, 90, 0.45], ['yuubin_bike', 0.24, 0, 90, 0.45], ['yuubin_bike', 0.72, 0, 90, 0.45]] },
    //   → 同じ日「郵便局と郵便バイクのエリアはくっ付けて、バイクエリアはバイク込みで反時計回りに９０度回転、自転車置き場のような庇を作って欲しい」：
    //     置き場ごと（スクーターも）上から見て反時計回りに 90 度（下の並びの向き 180 → 270）。スクーターの前は郵便局の横の壁へ向く。
    //     床は郵便局の側（この中の +z）へ 0.5 のばし、敷地のすき間を埋めて郵便局の横の壁にくっ付ける。スクーターは郵便局の側へ 0.3 寄せる。
    //     庇：自転車置き場のように、細い柱 3 本から、半透明の屋根をスクーターの上へ張り出す（柱の場所は draw の中のコメント）
    yuubin_bike: { name: '郵便局のバイク置き場', nofuda: true, lot: [1, 1], h: 0.1, draw(g, w, d) {
      box(g, w, 0.04, d + 0.5, '#cfcac0', 0, 0.02, 0.25, false);                                             // 床（郵便局の横の壁まで）
      // 前：柱は後ろ（カフェの側 Z0 = -0.2）、屋根は郵便局の側（Z1 = 0.95）へ張り出し、rotation.x = 0.08
      //   → 同じ日「庇が反対、庇の支柱は郵便局の壁側に」：柱を郵便局の壁の側（Z0 = 1.05。スクーターの前かごの先）へ移し、屋根はカフェの側（Z1 = -0.25）へ張り出す
      const Z0 = 1.05, Z1 = -0.25, H = 0.82;                                                                 // 庇の、柱のふち（郵便局の壁の側）・張り出しの先・柱の高さ
      for (const x of [-0.95, 0, 0.95]) box(g, 0.05, H, 0.05, '#7d858c', x, H / 2, Z0);                      // 郵便局の壁の側の細い柱
      box(g, 2.0, 0.05, 0.06, '#7d858c', 0, H, Z0);                                                          // 柱の上の横の梁
      const yane = box(g, 2.06, 0.025, Z0 - Z1, '#d8e6ea', 0, H - 0.04, (Z0 + Z1) / 2);                       // 半透明の屋根
      yane.rotation.x = -0.08; yane.material = yane.material.clone(); yane.material.transparent = true; yane.material.opacity = 0.55; yane.castShadow = false;   // 張り出しの先（カフェの側）が下がる
      box(g, 2.06, 0.04, 0.04, '#7d858c', 0, H - 0.09, Z1); },                                               // 屋根の張り出しの先のふち
      komono: [['yuubin_bike', -0.72, 0.3, 90, 0.45], ['yuubin_bike', -0.24, 0.3, 90, 0.45], ['yuubin_bike', 0.24, 0.3, 90, 0.45], ['yuubin_bike', 0.72, 0.3, 90, 0.45]] },
    // 前：cafe:     { name: 'カフェ',   lot: [2, 1], h: 1.6, draw(g, w, d) {
    cafe:     { name: 'カフェ',   lot: [2, 1], h: 1.6, glb: 'cafe', draw(g, w, d) {
      box(g, w, 1.6, d, '#d9c3a5', 0, 0.8, 0); box(g, w + 0.24, 0.18, d + 0.24, '#5a4636', 0, 1.69, 0);     // 木の色の箱と、こげ茶の屋根
      box(g, w - 0.6, 1.0, 0.08, '#cfe6f2', 0, 0.6, d / 2 + 0.03, false);                                    // 入口の面の、大きなガラス
      box(g, w - 0.4, 0.12, 0.7, '#5a4636', 0, 1.2, d / 2 + 0.35); } },                                     // こげ茶のひさし
    pachinko: { name: 'パチンコ店', lot: [2, 2], h: 3.0, glb: 'pachinko', draw(g, w, d) {   // glb：2026-12-17 Meshy のモデル（正面が +z）。読めない時は下の箱
      box(g, w, 3.0, d, '#4a4f86', 0, 1.5, 0); box(g, w + 0.24, 0.2, d + 0.24, '#2f335c', 0, 3.1, 0);       // 濃い色の箱
      box(g, w - 0.6, 0.9, 0.14, '#f2c200', 0, 2.3, d / 2 + 0.07, false); box(g, w - 1.4, 0.14, 0.7, '#e58fb1', 0, 1.25, d / 2 + 0.35);   // 入口の上の、明るい看板の帯とひさし
      box(g, 0.5, 4.6, 0.5, '#e9457a', w / 2 - 0.4, 2.3, d / 2 - 0.4); box(g, 0.9, 1.2, 0.9, '#f2c200', w / 2 - 0.4, 4.9, d / 2 - 0.4); } },   // かどの、背の高い看板の柱
    // glb・glbHaba・glbZure・soto・ishidatami：2026-12-17「次は市役所を作って」「市役所の石畳はこんな感じで」。モデル（正面が +z）は仮の箱の庁舎と同じ横 8.5（敷地いっぱいの 0.86 倍）で、
    //   背中を仮の箱と同じ所（奥のふちから 0.3）へ。モデルに置きかえた時も、soto（旗のポール）は残し、ひろばは御影石の石畳の画像にする
    // 2026-12-17「市役所を右へ、左に消防署を作って欲しい、敷地は同じ敷石で」：敷地 3×3。建物は奥に寄せ、手前は消防車の出る前庭。敷石は市役所と同じ御影石の板（shiyakusho_ishi）。
    //   モデル（Meshy）ができるまでは、下の箱（白い 2 階建て・赤い帯・車庫の口 3 つ・右奥のホースを干す塔）
    // 前：shouboushou: { …, ishidatami: 'shiyakusho_ishi', … }   → 同じ日「消防署と市役所の敷石は繋げて」：敷石は下の yakusho_shiki（2 つをまたぐ 1 枚）に
    // glb・glbHaba・glbZure：同じ日「消防署は、それで進めて」。Meshy のモデル（正面が +z）を仮の箱と同じ横 6.2（敷地いっぱいの 0.85 倍）にし、背中を奥のふちから 0.3 の所へ
    shouboushou: { name: '消防署', lot: [3, 3], h: 3.6, glb: 'shouboushou', glbHaba: 0.85, glbZure: -1.82, draw(g, w, d) {
      const W = 6.2, D = 3.0, H = 3.6, z0 = -d / 2 + 0.3 + D / 2;
      box(g, W, H, D, '#f2f1ec', 0, H / 2, z0); box(g, W + 0.3, 0.2, D + 0.3, '#7d8a99', 0, H + 0.1, z0);                    // 庁舎・屋上のふち
      box(g, W + 0.02, 0.22, D + 0.02, '#d9473f', 0, 1.95, z0, false);                                                    // 赤い帯
      for (let i = 0; i < 3; i++) box(g, 1.55, 1.65, 0.08, '#c9463e', -1.9 + i * 1.9, 0.83, z0 + D / 2 + 0.01, false);     // 車庫の口
      box(g, W - 0.6, 0.6, 0.06, '#a9d3e6', 0, 2.6, z0 + D / 2 + 0.02, false);                                            // 2 階の窓の帯
      box(g, 1.3, 6.4, 1.3, '#f2f1ec', W / 2 - 0.9, 3.2, z0 - D / 2 + 0.9); box(g, 1.5, 0.2, 1.5, '#7d8a99', W / 2 - 0.9, 6.5, z0 - D / 2 + 0.9);   // ホースを干す塔
    } },
    // 前：shiyakusho: { …, ishidatami: 'shiyakusho_ishi', … }   → 同じ日「消防署と市役所の敷石は繋げて」：敷石は yakusho_shiki に
    shiyakusho: { name: '市役所', lot: [4, 3], h: 4.4, glb: 'shiyakusho', glbHaba: 0.86, glbZure: -1.22,
      komono: [['posuto', -2.3, 1.1, 0, 0.55]],   // 同じ日「入り口付近に郵便ポストを置いて欲しい」：玄関のひさしの左。Meshy のモデル（写真の形を写し、文字・マークは無し）
      // 前：soto(g, w, d) { for (const k of [-1, 0, 1]) box(g, 0.07, 2.6, 0.07, '#c9d3d8', w / 2 - 1.2 + k * 0.5, 1.3, d / 2 - 0.8, false); },   // 旗のポール 3 本
      //   → 同じ日「市役所のポールに日の丸と、市旗っぽいのを掲げて欲しいポールは２つで」：ポールを 2 本にし、正面から見て左に日の丸、右に市の旗（machi_shou_tex_data.js の shihata）。
      //     旗は布の板（少しなびかせた形）に絵を貼る。日の丸は決まった形（縦横 2:3、まん中に縦の 3/5 の赤い丸）なので、その場で描く
      soto(g, w, d) {
        const HW = 0.78, HH = 0.52, z = d / 2 - 0.8;
        const nuno = (x, mat) => { const geo = new THREE.PlaneGeometry(HW, HH, 16, 1), p = geo.attributes.position;
          for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + HW / 2) / HW; p.setZ(i, Math.sin(u * Math.PI * 1.6) * 0.05 * u); }
          geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat); m.position.set(x + 0.035 + HW / 2, 2.55 - HH / 2, z); m.castShadow = true; g.add(m); };
        [w / 2 - 2.6, w / 2 - 1.5].forEach((x, i) => {                                                    // 右の旗が敷地の外（線路側）へ出ないよう、右のポールは敷地のきわから 1.5
          box(g, 0.06, 2.7, 0.06, '#c9d3d8', x, 1.35, z, false);                                                    // ポール
          const tama = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({ color: '#d9b24a', roughness: 0.5 })); tama.position.set(x, 2.74, z); g.add(tama);   // 先の玉
          const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, side: THREE.DoubleSide });
          if (i === 0) { const cv = document.createElement('canvas'); cv.width = 300; cv.height = 200; const c = cv.getContext('2d');   // 日の丸
            c.fillStyle = '#ffffff'; c.fillRect(0, 0, 300, 200); c.fillStyle = '#bc002d'; c.beginPath(); c.arc(150, 100, 60, 0, Math.PI * 2); c.fill();
            mat.map = new THREE.CanvasTexture(cv); mat.map.colorSpace = THREE.SRGBColorSpace; }
          else (async () => { if (!window.MACHI_SHOU_TEX) await new Promise(done => { const s = document.createElement('script'); s.src = 'machi_shou_tex_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
            const src = window.MACHI_SHOU_TEX && window.MACHI_SHOU_TEX.shihata; if (!src) return;
            const tx = await new THREE.TextureLoader().loadAsync(src); tx.colorSpace = THREE.SRGBColorSpace; mat.map = tx; mat.needsUpdate = true; })();
          nuno(x, mat);
        });
      },
      draw(g, w, d) {
      box(g, w, 0.06, d, TC.ishi, 0, 0.03, 0, false);                                                       // 前のひろば（石畳）
      box(g, w - 1.4, 4.4, 3.0, '#eef1f4', 0, 2.2, -d / 2 + 1.8); box(g, w - 1.34, 3.4, 2.4, '#a9d3ea', 0, 2.4, -d / 2 + 1.8 + 0.34, false); box(g, w - 1.1, 0.22, 3.3, '#7f8fa3', 0, 4.5, -d / 2 + 1.8);   // 庁舎（4 階ほど。窓の帯）
      box(g, 3.2, 0.16, 1.4, '#7f8fa3', 0, 1.5, -d / 2 + 3.9); for (const k of [-1, 1]) box(g, 0.16, 1.5, 0.16, '#c9d3d8', k * 1.4, 0.75, -d / 2 + 4.4);   // 正面玄関のひさし
      for (const k of [-1, 0, 1]) box(g, 0.07, 2.6, 0.07, '#c9d3d8', w / 2 - 1.2 + k * 0.5, 1.3, d / 2 - 0.8, false); } },   // 旗のポール 3 本

    // 前：koban:    { name: '交番',     lot: [1, 1], h: 1.8, kabe: TC.shiro, yane: '#4f6fa8' },
    //   → 2026-12-17「交番の入り口はゴール側へ」：入口のひさしを足した（この面が入口。敷地の向きでゴールへ向ける）
    // 前：koban:    { name: '交番',     lot: [1, 1], h: 1.8, kabe: TC.shiro, yane: '#4f6fa8', hisashi: '#4f6fa8' },
    // 2026-12-18「OK、交番とタクシー乗り場をMeshy７へ」：Meshy のモデル（白い壁・紺のふちとひさし・赤いランプ。紋章・文字は無し）。入口は +z（前の箱のひさしと同じ側）
    // 前：koban:    { name: '交番',     lot: [1, 1], h: 1.8, kabe: TC.shiro, yane: '#4f6fa8', hisashi: '#4f6fa8', glb: 'koban' },
    //   ue：2026-12-18、交番の下にセメントの敷地（高さ 0.06）を敷いたので、その上に載せる
    //   glbZure：同じ日、1 マス駅側へ寄せたら、交番の背中が駅前ひろばの左の線（駅舎の正面）から少しはみ出して芝生にかかったので、正面（ロータリー）の側へ 0.5 寄せる
    koban:    { name: '交番',     lot: [1, 1], h: 1.8, kabe: TC.shiro, yane: '#4f6fa8', hisashi: '#4f6fa8', glb: 'koban', ue: 0.06, glbZure: 0.5 },
    // 前：yuubin:   { name: '郵便局',   lot: [2, 1], h: 2.2, kabe: '#f3ead8', yane: '#c8503f' },
    //   → 2026-12-17「郵便局を商業ビルの位置へ」：近道が回りこむ所（5×2 マス）を埋める大きさにした。入口のひさしは手前（近道の側）。高さは少し下げた（奥の道を隠す分が減る）
    //   yuubin:   { name: '郵便局',   lot: [5, 2], h: 2.0, kabe: '#f3ead8', yane: '#c8503f', hisashi: '#c8503f' },
    //   → 同じ日「郵便局デカすぎるから１×３マスに。」：道ぞいに横 3 マス・奥行き 1 マス
    // yuubin:   { name: '郵便局',   lot: [3, 1], h: 2.0, kabe: '#f3ead8', yane: '#c8503f', hisashi: '#c8503f' },   ← 入口（ひさし）は手前の面だった
    //   → 同じ日「郵便局の入り口は駅側にして、駅の方へ詰め、その背面に銭湯を置いて」：入口を左（西・駅の側）のはしの面へ
    //   yuubin:   { name: '郵便局',   lot: [3, 1], h: 2.0, draw(g, w, d) {
    //     box(g, w, 2.0, d, '#f3ead8', 0, 1.0, 0); box(g, w + 0.24, 0.2, d + 0.24, '#c8503f', 0, 2.1, 0);       // 箱と屋根
    //     box(g, 0.6, 0.14, 1.6, '#c8503f', -w / 2 - 0.3, 1.2, 0); box(g, 0.06, 0.9, 1.1, '#7fb6d6', -w / 2 - 0.03, 0.5, 0, false); } },   // 入口のひさしと、ガラスの戸（左のはし）
    //   → 同じ日「違う、横並びじゃなくて、背中合わせ」：「駅側」は奥（駅前へ向かう道の側）のことだった。入口は長い面に戻し、敷地の向き（180）で奥へ向ける
    // 前：yuubin:   { name: '郵便局',   lot: [3, 1], h: 2.0, kabe: '#f3ead8', yane: '#c8503f', hisashi: '#c8503f' },
    // 2026-12-17「郵便局、１×２にして、郵便のバイクを並べて欲しい」「つまり、空いたスペース、反対側に木があるところにバイクを置いて欲しい」：横 2 マス（x 14〜15）にし、空いた x 16 に配達のバイクを並べる（バイクはモデルができてから置く）
    // 前：yuubin:   { name: '郵便局',   lot: [2, 1], h: 2.0, kabe: '#f3ead8', yane: '#c8503f', hisashi: '#c8503f', glb: 'yuubin' },
    //   → 同じ日「駐輪所の敷いてるコンクリートを郵便局全体に」：soto で、バイク置き場と同じ色・厚みのコンクリートの床を、郵便局の敷地の下に敷く（横 w・奥行き d。右のはしがバイク置き場の床とつながる）
    yuubin:   { name: '郵便局',   lot: [2, 1], h: 2.0, kabe: '#f3ead8', yane: '#c8503f', hisashi: '#c8503f', glb: 'yuubin',
      soto(g, w, d) { box(g, w, 0.04, d, '#cfcac0', 0, 0.02, 0, false); } },   // glb：同じ日「OK、看板ありの郵便局でMeshy７へ」（正面が +z。字・〒の印なし）。読めない時は箱
    depa:     { name: 'デパート', lot: [2, 2], h: 3.4, kabe: '#eee8dc', yane: '#b08a5a' },
    // 2026-12-17「近代的な駅にしてもう少し長くする。駅前（ゴールの近辺）はバスのロータリーに。道の向こう側にタワマン、郵便局、コンビニ、交番などを並べたい。団地の向こう側にはスーパーが欲しい。」
    eki:      { name: '駅',       lot: [1, 5], h: 3.0 },                                  // 形は上の「駅」で組む（ここは、名前と高さだけ）
    rotary:   { name: 'バスのロータリー', lot: [4, 4], h: 1.7, draw(g, w, d) {
      box(g, w, 0.06, d, '#a3a8ae', 0, 0.03, 0, false);                                                     // アスファルト（路面の絵が読めた時は、下の「ロータリーの路面」で上に絵を貼る）
      // 前（2026-12-18 まで）：for (const r of [0, 1, 2, 3]) { const s = box(g, 3.1, 0.24, 3.1, '#9ccf8a', 0, 0.12, 0, false); s.rotation.y = r * Math.PI / 8; }   // まん中の島（四角を少しずつ回して重ね、丸く見せる）
      //   → 2026-12-18「バスのロータリーの路面をちゃんと描いて欲しい」：路面の絵の、まん中の丸（半径 1.6）に合わせた丸い島。外が縁石、中が芝生（まん中のオブジェはまだ）
      { const sh = THREE.MeshStandardMaterial, en = (r, h, c) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48), new sh({ color: c, roughness: 0.9 })); m.position.y = h / 2; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
        en(1.6, 0.2, '#cdc8be'); en(1.45, 0.215, '#9ccf8a'); }
      g.userData.romen = [w, d];                                                                            // 路面の絵を貼る大きさ
      // 前（2026-12-17 まで）：バスのりば 3 つは駅の側（左の辺）、バスはオレンジと青
      //   for (const z of [-3.1, 0, 3.1]) { const x = -w / 2 + 0.75;                                            // バスのりば 3 つ（駅の側。屋根とベンチ）
      //     for (const k of [-1, 1]) box(g, 0.1, 1.5, 0.1, '#8a93a0', x - 0.35, 0.75, z + k * 0.8); box(g, 1.0, 0.1, 2.1, '#7fa8c9', x, 1.55, z); box(g, 0.35, 0.12, 1.4, '#b98b5e', x - 0.2, 0.42, z); }
      //   [[-w / 2 + 2.1, -1.2, '#f08a3c'], [w / 2 - 1.3, 1.6, '#5b8fd9']].forEach(([x, z, c]) => {             // バス 2 台
      //     box(g, 1.15, 1.25, 3.0, c, x, 0.3 + 0.62, z); box(g, 1.19, 0.5, 2.6, '#dff0ff', x, 0.3 + 0.85, z, false); box(g, 1.0, 0.3, 2.7, '#333a44', x, 0.2, z, false); }); } },
      // 2026-12-17「バス停を手前に変更し、現在のバス停位置をタクシー乗り場に。バスは青で、タクシーは幼児期に作ったモノを使おう。」
      // 前：const z = d / 2 - 0.75（ロータリーのアスファルトの中の、手前の辺）
      //   → 2026-12-17「バス停は手前にある緑の部分へ」：アスファルトの外、手前の道との間の緑の所へ出した
      // 2026-12-18「交番、バス停、バス、電車、タクシー乗り場に着手して」：バスのりばとバスは Meshy のモデル（下の komono）。モデルを置けたら、この仮の箱（kari_basutei・kari_bus）は隠す
      const kariT = new THREE.Group(), kariB = new THREE.Group(); g.add(kariT, kariB); g.userData.kari_basutei = kariT; g.userData.kari_bus = kariB;
      for (const x of [-3.1, 0, 3.1]) { const z = d / 2 + 1.25;                                             // バスのりば 3 つ（ロータリーの手前の、緑の所。屋根とベンチ）
        for (const k of [-1, 1]) box(kariT, 0.1, 1.5, 0.1, '#8a93a0', x + k * 0.8, 0.75, z + 0.35); box(kariT, 2.1, 0.1, 1.0, '#7fa8c9', x, 1.55, z); box(kariT, 1.4, 0.12, 0.35, '#b98b5e', x, 0.42, z + 0.2); }
      //   バスの大きさは、幼児期のタクシー（長さ 1.15）に合わせて小さくした（前は 長さ 3.0・幅 1.15・高さ 1.55 で、タクシーの長さとバスの幅が同じになっていた）
      [[-1.3, d / 2 - 0.7, 1], [w / 2 - 1.3, -0.9, 0]].forEach(([x, z, yoko]) => {   // 1 台目は、のりばが緑へ出たので、アスファルトの手前のふちへ寄せた（前は d / 2 - 1.8）                          // バス 2 台（どちらも青。1 台は手前ののりばに横づけ、1 台は右を回っている）
        const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = yoko ? Math.PI / 2 : 0; kariB.add(b);   // 前：g.add(b)
        box(b, 0.8, 0.85, 2.7, '#5b8fd9', 0, 0.2 + 0.43, 0); box(b, 0.84, 0.34, 2.35, '#dff0ff', 0, 0.2 + 0.58, 0, false); box(b, 0.7, 0.2, 2.45, '#333a44', 0, 0.13, 0, false); });
      // 2026-12-18：タクシー乗り場も Meshy のモデル（下の komono）。置けたら、この仮の箱（kari_taxi_noriba）は隠す。前は box(g, …) で g へじかに置いていた
      const kariN = new THREE.Group(); g.add(kariN); g.userData.kari_taxi_noriba = kariN;
      { const x = -w / 2 + 0.75, z = -3.0;                                                                  // タクシー乗り場（駅の側。前にバスのりばがあった辺）：屋根・ベンチと、黄色い立て札
        for (const k of [-1, 1]) box(kariN, 0.1, 1.5, 0.1, '#8a93a0', x - 0.35, 0.75, z + k * 0.8); box(kariN, 1.0, 0.1, 2.1, '#7fa8c9', x, 1.55, z); box(kariN, 0.35, 0.12, 1.4, '#b98b5e', x - 0.2, 0.42, z);
        box(kariN, 0.08, 1.9, 0.08, '#8a93a0', x, 0.95, z + 1.6, false); box(kariN, 0.1, 0.5, 0.6, '#f2c200', x, 1.75, z + 1.6, false); }
      g.userData.taxi = [-2.9, -1.35, 0.2].map(z => [-w / 2 + 1.9, z, Math.PI]); },                         // タクシー 3 台の置き場（x・z・向き。北向きに並んで客を待つ）。車は、下の「タクシーを置く」で置く
      // 前：上の行の終わりは「} },」（komono は無し）
      // 2026-12-18：バスのりば（Meshy。モデルは長い辺が x・開いた正面が +z）は、正面をロータリーの側（-z）へ向ける。高さ 1.3（前の箱の屋根 1.55 より少し低い）。
      //   バス（Meshy。モデルは前が -x・扉が +z。右側の扉の形は塗りつぶした）は長さ 2.7（前の箱と同じ）。左側通行で時計回りに回るので、手前の 1 台は前を -x（扉がのりばの側）、右の 1 台は前を +z
      //   タクシー乗り場（Meshy。モデルは長い辺が x・ベンチとチェーンの正面が +z）は、正面をタクシーの列（+x）へ向ける。高さ 1.8（立て札の上まで。屋根は約 1.1）
      komono: [['basutei', -3.1, 6.3, 180, 1.3], ['basutei', 0, 6.3, 180, 1.3], ['basutei', 3.1, 6.3, 180, 1.3], ['bus', -1.3, 4.25, 0, 1.17], ['bus', 3.65, -0.9, 90, 1.17], ['taxi_noriba', -4.2, -2.4, 90, 1.8],
        // 2026-12-18「親子の像の絵を描いて」→「親子三人にして欲しい」→ Meshy：島のまん中に親子三人のブロンズ像。台の半径 0.9（島の芝生 1.45 の内）になる高さ 2.46、
        //   芝生の上の面（0.215）に載せる。向きは、駅前ひろば（西）とバスのりば（南）の間の南西へ
        ['oyako', 0, 0, -45, 2.46, 0.175]] },   // 立て札が奥（-z）の端に来るので、奥の道にかからないよう、前の箱（z -3.0）より手前へ
    // 2026-12-18「OK、商業ビルとタワマンをMeshy７へ」：glb を足した（モデルの正面は -y → +z。下の箱は、データが読めない時のため残す）
    tawaman:  { name: 'タワマン', lot: [2, 2], h: 9.5, glb: 'tawaman', draw(g, w, d) {
      box(g, w, 1.2, d, '#cfd6dd', 0, 0.6, 0); box(g, w - 0.9, 9.5, d - 0.9, '#eef1f4', 0, 4.75, 0); box(g, w - 0.86, 8.0, d - 1.6, '#a9d3ea', 0, 5.2, 0, false); box(g, w - 1.6, 8.0, d - 0.86, '#a9d3ea', 0, 5.2, 0, false); box(g, w - 0.6, 0.25, d - 0.6, '#5f6b7a', 0, 9.62, 0); } },   // 低い土台 ＋ 高い棟（窓の帯）
    // 2026-12-24「小学期のタワマンを中学期に持って行って、代わりにカラオケボックスを入れようか」：タワマンの跡地（2×2）。4 階建て、屋上に大きなマイク。
    //   Meshy で作ったモデル（下の箱は、データが読めない時のため）。タワマンの決め（上）は、もう置いていないが残してある。モデルは tatemono_chuu_glb/29_tawaman*.glb
    karaoke:  { name: 'カラオケボックス', lot: [2, 2], h: 6.6, glb: 'karaoke', draw(g, w, d) {
      box(g, w, 3.6, d, '#f6ecd8', 0, 1.8, 0); box(g, w + 0.06, 0.2, d + 0.06, '#b5b3ae', 0, 3.68, 0); box(g, w + 0.04, 0.3, d + 0.02, '#b0497c', 0, 2.3, -0.02);
      box(g, w, 0.18, 0.5, '#e8924a', 0, 1.0, d / 2 + 0.2); box(g, w - 0.6, 0.8, 0.08, '#f6e2b0', 0, 0.45, d / 2 + 0.03, false); } },
    // 2026-12-17「更に手前の道が曲がることになった理由としての建物として、商業ビルが欲しい」：近道が回りこむ、横に長いビル（5×2 マス）。入口は手前（近道の側）
    // 前（5×2 マス。近道が回りこむ所に置いていた時）：
    //   shougyou: { name: '商業ビル', lot: [5, 2], h: 3.0, draw(g, w, d) {
    //     box(g, w, 3.0, d, '#ece7de', 0, 1.5, 0); box(g, w + 0.24, 0.22, d + 0.24, '#8d99a8', 0, 3.11, 0);     // 3 階ほどの箱
    //     for (const y of [1.35, 2.3]) box(g, w - 0.8, 0.5, 0.08, '#a9d3ea', 0, y, d / 2 + 0.02, false);          // 手前の面の、窓の帯
    //     box(g, 3.4, 0.16, 0.9, '#e0795e', 0, 0.95, d / 2 + 0.45); box(g, 2.6, 0.8, 0.08, '#7fb6d6', 0, 0.45, d / 2 + 0.03, false);   // 入口のひさしと、ガラスの戸
    //     box(g, 3.0, 0.9, 0.3, '#e0795e', -w / 2 + 2.2, 3.67, d / 2 - 0.4); } },                                // 屋上の看板（無地）
    // 2026-12-17「商業ビルをタワマンの横に置いて、郵便局を商業ビルの位置へ。」「商業施設の１階にコンビニとブティックを」：
    //   タワマンの左（郵便局とコンビニの空いた所）へ移し、3×2 マスにした。1 階の手前（道の側）は、左にコンビニ・右にブティック。2〜3 階は窓の帯
    //   → 同じ日「商業ビルをもう一マス長く」：3×2 → 4×2 マス（交番が動いて空いた左の 1 マスへ伸ばした）
    // 2026-12-18「OK、商業ビルとタワマンをMeshy７へ」：glb を足した
    shougyou: { name: '商業ビル', lot: [4, 2], h: 3.0, glb: 'shougyou', draw(g, w, d) {
      box(g, w, 3.0, d, '#ece7de', 0, 1.5, 0); box(g, w + 0.24, 0.22, d + 0.24, '#8d99a8', 0, 3.11, 0);     // 3 階ほどの箱
      for (const y of [1.75, 2.5]) box(g, w - 0.8, 0.42, 0.08, '#a9d3ea', 0, y, d / 2 + 0.02, false);         // 2・3 階の、窓の帯
      const hw = w / 2 - 0.25;                                                                              // 1 階の店の幅（左右で半分ずつ）
      box(g, hw, 0.85, 0.08, '#cfe6f2', -w / 4, 0.5, d / 2 + 0.03, false); box(g, hw, 0.22, 0.1, '#b9a6d8', -w / 4, 1.07, d / 2 + 0.05, false);   // コンビニ：ガラスの店先と、うす紫の帯（無地）
      box(g, 1.2, 0.12, 0.6, '#b9a6d8', -w / 4, 1.0, d / 2 + 0.3);
      box(g, hw, 0.85, 0.08, '#f4dbe3', w / 4, 0.5, d / 2 + 0.03, false); box(g, hw, 0.12, 0.7, '#d97a9b', w / 4, 1.05, d / 2 + 0.35);          // ブティック：明るいショーウインドウと、ピンクのひさし
      box(g, 2.2, 0.7, 0.3, '#e0795e', 0, 3.57, d / 2 - 0.4); } },                                          // 屋上の看板（無地）
    konbini:  { name: 'コンビニ', lot: [1, 1], h: 1.7, kabe: '#f4f6f8', yane: '#6f7f95', hisashi: '#8fbf3f' },
    basutei:  { name: 'バス停',   lot: [1, 1], h: 1.5, draw(g, w, d) {
      box(g, w, 0.05, d, TC.ishi, 0, 0.025, 0, false);
      for (const k of [-1, 1]) box(g, 0.1, 1.45, 0.1, '#8a93a0', k * 0.8, 0.72, -0.3);
      box(g, 2.0, 0.1, 1.0, '#7fa8c9', 0, 1.5, -0.1); box(g, 1.5, 0.12, 0.4, '#b98b5e', 0, 0.42, -0.25); box(g, 0.08, 1.7, 0.08, '#8a93a0', 0.95, 0.85, 0.7); box(g, 0.5, 0.5, 0.06, '#f2c200', 0.95, 1.5, 0.7); } },   // 屋根・ベンチ・のりばの札
  };
  // 敷地：[種類, 左手前のマスの x, z]（横は +x へ、奥は +z へ広がる）
  const LOTS_SHOU = [
    // ['danchi', 0, 1], ['danchi', 2, 1], ['jinja', 5, 3],                                 // スタートのまわり（住宅街）
    //   → 同じ日「OK、前後２列に並べて」：横長（4×2）の 2 棟を、前後 2 列に平行に（x 0〜3・z 1〜2 と z 3〜4）
    // ['danchi', 0, 1], ['danchi', 0, 3], ['jinja', 5, 3],                                 // スタートのまわり（住宅街）
    //   → 同じ日「地図で団地を引っ付けてるけど、間隔開けてね」：奥の棟を 1 マス奥へ（z 4〜5）。2 棟の間に 1 マスの空き（z 3）
    // ['danchi', 0, 1], ['danchi', 0, 4], ['jinja', 5, 3],                                 // スタートのまわり（住宅街）
    //   → 同じ日「太陽が手前なら、ベランダが手前でなければならない」：太陽（sun）は手前（+z）にあるので、ベランダを手前へ。
    //     入口（階段室）の面は奥へ向ける＝ muki 180
    // ['danchi', 0, 1, 180], ['danchi', 0, 4, 180], ['jinja', 5, 3],                    // スタートのまわり（住宅街）
    ['danchi', 0, 1, 180], ['danchi', 0, 4, 180], ['jinja', 4, 1],                       // スタートのまわり（住宅街）。神社は同じ日、図書館と同じ 4×5 に（団地の右、スタートの道に面して）
    // 前：['gakkou', 4, 13], ['toshokan', 5, 8], ['haisha', 7, 9],   // 遠回りの奥に小学校（道に面して校庭）。輪の中に図書館・歯医者
    //   → 2026-12-17「学校を無くして、市役所を作って欲しい」：小学校の箱を外し、同じ場所に市役所（小学校の種類の決めは残してある）
    // ['shiyakusho', 4, 13], ['toshokan', 5, 8], ['haisha', 7, 9],                         // 遠回りの奥に市役所（道に面してひろば）。輪の中に図書館・歯医者
    //   → 2026-12-17「２×３で図書館を作って欲しい。おもちゃ屋消して、そこに歯医者入れて」：歯医者は商店街のおもちゃ屋の所へ。図書館は輪の中（x 4〜7・z 7〜11）のまん中に
    // ['shiyakusho', 4, 13],                                                            // 遠回りの奥に市役所（道に面してひろば）
    //   → 同じ日「市役所を右へ、左に消防署を作って欲しい、敷地は同じ敷石で」：線路の手前まで空いていた x 3〜9 を、左から消防署（3×3）・市役所（4×3）に分ける
    ['yakusho_shiki', 3, 13], ['shouboushou', 3, 13], ['shiyakusho', 6, 13],                                      // 遠回りの奥に消防署と市役所（どちらも道に面して、御影石の敷石の前庭）
    // 前：['toshokan', 4.5, 8.5],   // 輪の中のまん中に図書館（3×2）
    //   → 同じ日「図書館の敷地は、枠いっぱいにして…池と木を敷地内に」：敷地（4×5）を敷き、建物は半マス奥へ（手前の 2 マスに池と木）
    ['toshokan_shiki', 4, 7], ['toshokan', 4.5, 9],
    // ['dagashi', 11, 1], ['bunbougu', 12, 1], ['nikuya', 13, 1], ['sakanaya', 14, 1], ['hanaya', 15, 1], ['omocha', 16, 1],   // 近道の通りぞい（商店街）。右はしの (17,1) は、右の道のマスが隠れるので空けた
    //   → 2026-12-17「肉屋と魚屋を１×２にして、郵便局の背面へ」：肉屋・魚屋を抜いた（13・14 は空いたまま）
    // ['dagashi', 11, 1], ['bunbougu', 12, 1], ['hanaya', 15, 1], ['omocha', 16, 1],         // 近道の通りぞい（商店街）
    //   → 同じ日「駄菓子屋、文房具屋を２マス右へ」：空いた 13・14 へ詰めた（11・12 が空く）
    // ['dagashi', 13, 1], ['bunbougu', 14, 1], ['hanaya', 15, 1], ['omocha', 16, 1],         // 近道の通りぞい（商店街）
    //   → 2026-12-17「駄菓子屋、文房具屋、花屋、おもちゃ屋を上下左右共に均等にならべて欲しい」：
    //     道に囲まれた区画（x 13〜17 の 5 マス・z 1〜2 の 2 マス）の中に、4 軒のすき間と左右の端のすき間をそろえて並べ、奥行きはまん中に
    ...(() => { const n = 4, x0 = 12.5, haba = 5, w = (SP - 0.5) / SP, g = (haba - n * w) / (n + 1);
      // 前：return ['dagashi', 'bunbougu', 'hanaya', 'omocha'].map(…)  → 2026-12-17「おもちゃ屋消して、そこに歯医者入れて」
      return ['dagashi', 'bunbougu', 'hanaya', 'haisha'].map((k, i) => [k, x0 + g * (i + 1) + w * (i + 0.5), 1.595]); })(),   // 近道の通りぞい（商店街）。奥行きは、手前に出るひさしまで入れて上下のすき間がそろう所（まん中 1.5 より 0.095 マス奥）
    ['ki', 11, 1], ['ki', 12, 1],                                                        // 2026-12-17「駄菓子屋、文房具屋のあった場所に木を植えて」：踏切の横の空いた 2 マスに 1 本ずつ
    // ['nikuya', 14, 4], ['sakanaya', 16, 4],                                              // 郵便局の背面（手前の列 x 14〜17・z 4）。入口は手前の道へ
    //   → 同じ日「肉屋と魚屋を一マス開け、木を植えて」：魚屋を 1 マス右へ（x 17〜18）、空いた x 16 に木
    ['nikuya', 14, 4], ['ki', 16, 4], ['sakanaya', 17, 4],                               // 郵便局の背面（手前の列 x 14〜18・z 4）。入口は手前の道へ
    // 前の並び：['sentou', 15, 2], ['super', 11, 3],  ／  ['koban', 14, 10], ['kissa', 14, 7], ['yuubin', 15, 7], ['depa', 15, 8], ['basutei', 12, 8],
    //   → 2026-12-17（上の言葉）：駅前の輪の中はバスのロータリーにし、奥の道の向こう側（z = 13 の列）に 交番・コンビニ・郵便局・タワマン を並べた。喫茶店・デパート・バス停の箱は外した（種類の決めは残してある）。
    //     スーパーは、商店街のうらから、団地の向こう側へ。団地のすぐ奥（z = 3〜4）だと団地に隠れるので、その先（z = 5〜6。遠回りの道のかど）に置いた
    // 前：['sentou', 15, 2],   // 商店街のうら
    //   → 2026-12-17「銭湯の配置を赤で印してる場所へ。入口は道側に。」（絵の赤い印：ゴールへ上がる道 x = 14 の、すぐ左）
    // 前：['sentou', 13, 3.25, 90],   // ゴールへ上がる道（x = 14）の左
    //   → 2026-12-17（商業ビルの絵）：上がる道が x = 13 へ移ったので、銭湯も 1 つ左へ
    // 前：['sentou', 12, 3.5, 90],   // 近道が上がる道（x = 13）の左。入口を道（右）へ向ける
    //   → 2026-12-17「郵便局の…その背面に銭湯を置いて」：郵便局の右どなりへ（下の並び）
    // 前：['shougyou', 14, 4],   // 近道が回りこむ所（x 14〜18・z 4〜5）
    // 前：['yuubin', 14, 4],   // 近道が回りこむ所（x 14〜18・z 4〜5）。2026-12-17 商業ビルと入れかえ
    // 前：['yuubin', 15, 4],   // 近道が回りこむ所の、手前の道ぞいのまん中（x 15〜17・z 4）。入口は手前の道へ
    // 前（横並び）：['yuubin', 14, 4],   // 入口は左（駅の側）  ／  ['sentou', 17, 4],   // 郵便局の右どなり。入口は手前の道へ
    //   → 同じ日「違う、横並びじゃなくて、背中合わせ」：奥の列に郵便局（入口は奥＝駅前へ向かう道）、手前の列に銭湯（入口は手前の道）。背中どうしをくっつける
    ['yuubin', 14, 5, 180],                                                              // 近道が回りこむ所の、奥の列・駅の側（2026-12-17 から 2 マス。x 14〜15・z 5。前は x 14〜16）。入口は奥の道（駅の側）へ
    // 前：['yuubin_bike', 16, 5, 180],
    ['yuubin_bike', 16, 5, 270],                                                         // 2026-12-17 郵便局を 2 マスにして空いた所（x 16・z 5）。配達のスクーターの置き場。同じ日「…反時計回りに９０度回転…」で 180 → 270
    ['cafe', 17, 5, 180],                                                             // 郵便局の並び（右どなり。x 17〜18・z 5）。入口は郵便局と同じく奥の道へ
    // 前：['sentou', 14.5, 4],   // 郵便局の背中側（手前の列）。入口は手前の道へ
    //   → 同じ日「ゴメン銭湯を橋の横へ戻して、その横に駐車場を」：銭湯は前の場所（跨線橋の下り口の横）へ戻し、空いた手前の列（銭湯と道をはさんだ横）を駐車場に
    // 前：['sentou', 12, 3.5, 90],   ['chuusha2', 14, 4],   // 駐車場は、郵便局の背中側（銭湯と道をはさんだ横）に置いていた
    //   → 同じ日「違う、駐車場のは銭湯の横」：駐車場は銭湯のすぐ手前どなりへ。入れるため、銭湯を半マス奥（跨線橋の下り口の手前まで）へ寄せた
    // 前：['sentou', 12, 4, 90],   ['chuusha3', 12, 2],   // 銭湯は道ぞい（x 12）、駐車場はその手前どなりの 1×2 だった
    //   → 同じ日「銭湯を銭湯側に下げて、手前に駐車場と、今の駐車場を２×２で駐車場を繋いで欲しい」：
    //     銭湯を線路の側（x 11）へ下げ、銭湯の前（道との間 x 12・z 4〜5）に駐車場、今の駐車場は線路の側へ広げて 2×2（x 11〜12・z 2〜3）。2 つをつないで L 字に
    ['sentou', 11, 4, 90],                                                               // 線路の側（x 11・z 4〜5。跨線橋の下り口の手前）。入口は道（右）へ、駐車場ごしに向ける
    ['chuusha3', 12, 4],                                                                 // 銭湯の前（道との間。x 12・z 4〜5）。車は道（右）へ向かって停める
    ['chuusha4', 11, 2],                                                                 // 今の駐車場を 2×2 に（x 11〜12・z 2〜3）。上の駐車場とつながる
    ['super_shiki', 1, 7],                                                               // スーパー・駐車場・パチンコ店をまとめた 1 つの敷地（x 1〜2・z 7〜14）。すき間の草をうめる
    ['sentou_shiki', 11, 2],                                                             // 銭湯と駐車場をまとめた 1 つの敷地（x 11〜12・z 2〜5）。すき間の草をうめる
    // 前：['super', 1, 5],   // 団地の向こう側
    //   → 2026-12-17（上の言葉）：遠回りの左の道（x = 3）ぞいに、手前から スーパー → 駐車場 → パチンコ店。スーパーとパチンコ店は、入口を道（右）へ向ける
    // ['super', 1, 6, 90], ['chuusha', 1, 8], ['pachinko', 1, 12, 90],                     // 団地の向こう側（遠回りの左の道ぞい）
    //   → 2026-12-17「スーパーマーケット駐車場パチンコ店を一マス分、上に上げて」：3 つとも 1 マス奥へ
    ['super', 1, 7, 90], ['chuusha', 1, 9], ['pachinko', 1, 13, 90],                     // 団地の向こう側（遠回りの左の道ぞい）
    ['rotary', 14, 8],                                                                   // 駅前（ゴールのすぐ右）
    // 前：['koban', 13, 13], ['konbini', 14, 13], ['yuubin', 15, 13], ['tawaman', 17, 13],     // 駅前の、奥の道の向こう側
    //   → 2026-12-17：郵便局は近道の所へ。コンビニは商業ビルの 1 階に入ったので、ひとりで建つコンビニは外した（種類の決めは残してある）
    // 前：['koban', 13, 13], ['shougyou', 14, 13], ['tawaman', 17, 13],
    //   → 2026-12-17「交番もバス停の近くへ配置し、交番の入り口はゴール側へ」：バスのりばの左どなり（ゴールの列の 3 つ手前）へ。入口を奥（ゴール）へ向ける
    // 前：['shougyou', 14, 13], ['tawaman', 17, 13],
    // 前（2026-12-24 まで）：['shougyou', 13, 13], ['tawaman', 17, 13],                 // 駅前の、奥の道の向こう側（タワマンの左どなりに商業ビル。x 13〜16）
    ['shougyou', 13, 13], ['karaoke', 17, 13],                                           // 駅前の、奥の道の向こう側（カラオケボックスの左どなりに商業ビル）
    // 前：['koban', 13, 7, 180],                                                         // バスのりばの左どなり。入口はゴールの側（奥）
    ['koban', 12, 7, 90],                                                                // 2026-12-18「交番を１マス分駅側にズラシ、入り口をバスのロータリー側に向ける」：駅の側へ 1 マス、入口は東（ロータリー）へ
  ];
  // 建物の名前の札：街と一緒に大きさが変わる（画面で同じ大きさの札だと、店が並ぶ所で重なる）。1 マスの建物がとなり合う所は、高さを互いちがいにする
  function tateLabel(text, x, y, z, wide) {
    const tex = textTex(384, 112, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.95)'; rrect(g, 5, 5, w - 10, h - 10, 30); g.fill(); g.lineWidth = 5; g.strokeStyle = '#b08a5a'; g.stroke();
      g.fillStyle = '#1c1f26'; g.font = `700 62px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 3, w - 36); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })), k = wide ? 4.0 : 3.0; s.scale.set(k, k * 112 / 384, 1); s.position.set(x, y, z); s.renderOrder = 9; scene.add(s); return s;
  }
  const TATE = [];                                     // 置いた建物（確かめ用）
  LOTS_SHOU.forEach(([key, x0, z0, muki = 0]) => {    // muki：向き（度）。0 で手前、90 で右（東）へ、入口の面が向く
    const k = TATEMONO_SHOU[key], [lw, ld] = k.lot, [fw, fd] = muki % 180 ? [ld, lw] : [lw, ld],   // 90 度回すと、敷地の横と奥行きが入れかわる（銭湯）
      c = W(x0 + (fw - 1) / 2, z0 + (fd - 1) / 2), w = lw * SP - 0.5, d = ld * SP - 0.5, g = new THREE.Group(); g.position.set(c.x, k.ue || 0, c.z); g.rotation.y = muki * Math.PI / 180; scene.add(g);
    if (k.draw) k.draw(g, w, d);
    else { box(g, w, k.h, d, k.kabe, 0, k.h / 2, 0); box(g, w + 0.24, 0.2, d + 0.24, k.yane, 0, k.h + 0.1, 0); if (k.hisashi) box(g, w, 0.14, 0.6, k.hisashi, 0, 1.2, d / 2 + 0.3); }
    if (!k.nofuda) LABELS.push(tateLabel(k.name, c.x, k.h + 0.85 + (lw === 1 && x0 % 2 ? 0.95 : 0), c.z, lw > 1));   // 名前が空（つないだ駐車場の 2 つめ）は札を付けない
    TATE.push({ key, name: k.name, x: x0, z: z0, lot: k.lot, g });
  });
  // ---- タクシーを置く（幼児期に作った黄色のタクシー。乗り物カードのページ norimono.html と同じモデル machi_norimono_data.js・同じ大きさ 1.15）----
  //   読めなかった時は、黄色い箱の車を置く。userData.hako は、Blender へ書き出す時の、代わりの箱
  {
    const TAXI_LEN = 1.15; let tpl = null, sz = { haba: 0.52, takasa: 0.46 };
    try {
      if (!window.MACHI_NORIMONO_GLB) await new Promise(done => { const s = document.createElement('script'); s.src = 'machi_norimono_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
      const bin = Uint8Array.from(atob(window.MACHI_NORIMONO_GLB.taxi), ch => ch.charCodeAt(0)), o = (await new GLTFLoader().parseAsync(bin.buffer, '')).scene;
      o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.material) { m.material.metalness = 0; m.material.roughness = 0.85; } } });
      const bb = new THREE.Box3().setFromObject(o), s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), kk = TAXI_LEN / s.x;
      o.position.set(-c.x, -bb.min.y, -c.z); const t = new THREE.Group(); t.add(o); t.scale.setScalar(kk); t.rotation.y = Math.PI / 2;   // 前を +z へ
      tpl = new THREE.Group(); tpl.add(t); sz = { haba: s.z * kk, takasa: s.y * kk };
    } catch (e) { console.warn('[小学期の街] タクシーのモデルを読めなかった（箱で置く）', e); }
    const hako = [{ s: [sz.haba, sz.takasa * 0.55, TAXI_LEN], y: sz.takasa * 0.4, c: '#f2c200' }, { s: [sz.haba * 0.9, sz.takasa * 0.4, TAXI_LEN * 0.5], y: sz.takasa * 0.8, c: '#dff0ff' }];
    TATE.forEach(t => (t.g.userData.taxi || []).forEach(([x, z, muki]) => {
      const car = tpl ? tpl.clone(true) : new THREE.Group(); if (!tpl) hako.forEach(h => box(car, ...h.s, h.c, 0, h.y, 0));
      car.position.set(x, 0.06, z); car.rotation.y = muki; if (tpl) car.userData.hako = hako; t.g.add(car); }));
  }
  // ---- 2026-12-17「出来たら、街マップを見るに配置して」：Meshy で作った建物（tatemono_shou_glb → make_machi_data.mjs → machi_shou_data.js）----
  //   TATEMONO_SHOU に glb の名前がある建物は、仮の箱をモデルに置きかえる。モデルは入口（正面）が +z を向く形で、muki の回し方は箱と同じ。
  //   大きさは、敷地（横 w・奥行き d）に収まる一番大きい倍率（縦横の比はそのまま）。データが読めない時は箱のまま
  {
    try {
      if (!window.MACHI_SHOU_GLB) await new Promise(done => { const s = document.createElement('script'); s.src = 'machi_shou_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
      const G = window.MACHI_SHOU_GLB || {}, moto = {};
      for (const t of TATE) {
        const k = TATEMONO_SHOU[t.key]; if (!k || !k.glb || !G[k.glb]) continue;
        if (!moto[k.glb]) { const bin = Uint8Array.from(atob(G[k.glb]), ch => ch.charCodeAt(0)); moto[k.glb] = (await new GLTFLoader().parseAsync(bin.buffer, '')).scene; }
        const o = moto[k.glb].clone(true);
        o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.material) { m.material.metalness = 0; m.material.roughness = 0.85; } } });
        const bb = new THREE.Box3().setFromObject(o), s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
        const w = k.lot[0] * SP - 0.5, d = k.lot[1] * SP - 0.5, kk = Math.min(w / s.x, d / s.z) * (k.glbHaba || 1);   // glbHaba：敷地にまわりを残す時の縮め方
        o.position.set(-c.x, -bb.min.y, -c.z); const m = new THREE.Group(); m.add(o); m.scale.setScalar(kk); if (k.glbMuki) m.rotation.y = k.glbMuki * Math.PI / 180;
        if (k.glbZure) m.position.z = k.glbZure;                                                             // glbZure：正面（+z）の向きへずらす長さ（負なら奥へ）
        t.g.clear(); t.g.add(m); t.g.userData.glb = k.glb; t.takasa = s.y * kk;
        if (k.soto) k.soto(t.g, w, d);                                                                       // soto：モデルの外に残す物（市役所の旗のポール）
      }
      // komono：建物の敷地に置く小さな物（2026-12-17 市役所の前のポスト）。[モデルの名前, x, z, 向き（度）, 高さ]。モデルの正面は +z
      for (const t of TATE) { const k = TATEMONO_SHOU[t.key]; if (!k || !k.komono) continue;
        for (const [nm, x, z, muki, h, ue = 0] of k.komono) { if (!G[nm]) continue;
          if (!moto[nm]) { const bin = Uint8Array.from(atob(G[nm]), ch => ch.charCodeAt(0)); moto[nm] = (await new GLTFLoader().parseAsync(bin.buffer, '')).scene; }
          const o = moto[nm].clone(true); o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.material) { m.material.metalness = 0; m.material.roughness = 0.7; } } });
          const bb = new THREE.Box3().setFromObject(o), s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
          o.position.set(-c.x, -bb.min.y, -c.z); const m = new THREE.Group(); m.add(o); m.scale.setScalar(h / s.y); m.rotation.y = muki * Math.PI / 180; m.position.set(x, 0.04 + ue, z); t.g.add(m);   /* ue：2026-12-18 足した 6 つ目。地面より高い所（ロータリーの島の芝生の上）に置く時の上げる分 */
          if (t.g.userData['kari_' + nm]) t.g.userData['kari_' + nm].visible = false; } }                     // 2026-12-18：モデルを置けたら、同じ名前の仮の箱（ロータリーのバスのりば・バス）を隠す
      // 跨線橋（2026-12-18「跨線橋を作って欲しい」→「OK、跨線橋をMeshy７へ」）：箱で組んだ跨線橋（KOSEN.g の中身）を隠し、Meshy のモデルを置く。モデルは x が長さ・y が高さ・z が幅。
      //   測った値（tatemono_shou_karui_glb/30_kosenkyou.glb）：橋の上の床の上の面 y 0.108、地面（柱の下・坂の下のはし）y -0.145。橋の上 0.94・坂 0.48 ずつで、盤の 4 マス・2 マスずつとほぼ同じ割合。
      //   長さ（坂のふもとからふもと）・床の高さ・幅を、それぞれ箱の跨線橋に合わせる（縦横の比は少し変わる）。床は HASHI より 0.05 低くして、坂のマスの札がもぐらないようにする
      if (G.kosenkyou && KOSEN) {
        const bin = Uint8Array.from(atob(G.kosenkyou), ch => ch.charCodeAt(0)), mo = (await new GLTFLoader().parseAsync(bin.buffer, '')).scene;
        mo.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.material) { m.material.metalness = 0; m.material.roughness = 0.85; } } });
        const bb = new THREE.Box3().setFromObject(mo), s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), YUKA = 0.108, JIMEN = -0.145;
        mo.position.set(-c.x, -JIMEN, -c.z); const m = new THREE.Group(); m.add(mo);
        m.scale.set(KOSEN.L / s.x, (HASHI - 0.05) / (YUKA - JIMEN), KOSEN.hb / s.z); m.position.set(KOSEN.cx, 0, KOSEN.z);
        KOSEN.g.children.forEach(ch => { ch.visible = false; }); KOSEN.g.add(m);
      }
      // 踏切の警報機（2026-12-17「踏切作って」）：上の踏切の keihouG に、Meshy のモデル（高さ 2.3。× とランプが -x を向く）を置き、仮の柱と × を隠す
      if (G.keihouki) { const bin = Uint8Array.from(atob(G.keihouki), ch => ch.charCodeAt(0)), mo = (await new GLTFLoader().parseAsync(bin.buffer, '')).scene;
        const bb = new THREE.Box3().setFromObject(mo), s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
        keihouG.forEach(g => { const o = mo.clone(true); o.traverse(q => { if (q.isMesh) { q.castShadow = q.receiveShadow = true; if (q.material) { q.material.metalness = 0; q.material.roughness = 0.7; } } });
          o.position.set(-c.x, -bb.min.y, -c.z); const m = new THREE.Group(); m.add(o); m.scale.setScalar(2.3 / s.y); m.rotation.y = -Math.PI / 2; g.add(m); g.userData.kari.visible = false; }); }
      // 電車（2026-12-18「交番、バス停、バス、電車、タクシー乗り場に着手して」→「OK、電車をMeshy７へ」）：Meshy の先頭車（クリーム色に緑の帯。運転台が -x）。
      //   仮の箱と同じ長さ 5.2 の車を 2 両、運転台が両はしに来るよう背中合わせに置く（手前の車は運転台を +z、奥の車は -z へ）。走る電車 2 本（densha・densha2）の仮の箱は隠す
      if (G.densha) { const bin = Uint8Array.from(atob(G.densha), ch => ch.charCodeAt(0)), mo = (await new GLTFLoader().parseAsync(bin.buffer, '')).scene;
        const bb = new THREE.Box3().setFromObject(mo), s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), L = 5.2;
        const ryou = k => { const o = mo.clone(true); o.traverse(q => { if (q.isMesh) { q.castShadow = q.receiveShadow = true; if (q.material) { q.material.metalness = 0; q.material.roughness = 0.7; } } });
          o.position.set(-c.x, -bb.min.y, -c.z); const m = new THREE.Group(); m.add(o); m.scale.setScalar(L / s.x); m.rotation.y = k * Math.PI / 2; m.position.set(0, 0.25, k * 2.75); return m; };   // 2026-12-18：高さ 0.2 → 0.25（車輪の下を、レールの上の面に乗せる）
        const hensei = g => { g.add(ryou(1), ryou(-1)); return g; };
        for (const g of [densha, densha2]) { g.children.forEach(ch => { ch.visible = false; }); hensei(g); }
        denshaMihon = hensei(new THREE.Group()); denshaMihon.position.set(SEN.x, 0, -3 * SP); scene.add(denshaMihon); }   // 確かめ用：銭湯（x 11・z 4〜5）の手前、z 3 のあたりの線路に止めておく
      // 駅のモデル（2026-12-18「駅を作って欲しい。JRの新しい駅を参考にして」→「OK、駅をMeshy７へ」）：正面（ガラスとひさし）を駅前ひろば（+x）へ、ホームを線路（-x）へ向ける。
      //   長さは仮の駅舎と同じ d（5 マス）。ホームのふちは、仮の箱のホームのふちと同じ所（電車にふれない）にそろえる
      if (G.eki) { const bin = Uint8Array.from(atob(G.eki), ch => ch.charCodeAt(0)), mo = (await new GLTFLoader().parseAsync(bin.buffer, '')).scene;
        mo.traverse(q => { if (q.isMesh) { q.castShadow = q.receiveShadow = true; if (q.material) { q.material.metalness = 0; q.material.roughness = 0.7; } } });
        // 2026-12-18「白い三角のかけらを消して」：裏の口（ホームの側）の上の壁は、軽くした時に下のふちがぎざぎざになり（x 0.13 で 0.054 まで三角にえぐれた）、奥がのぞいていた。
        //   壁の面（モデルの y 0.185。読み込んだ後の z −0.185）にある、口の上のふちの点を、まっすぐ 0.013 の高さにそろえる（表の口のふちは 0.025 でまっすぐなので触らない）
        mo.traverse(q => { if (!q.isMesh) return; const p = q.geometry.attributes.position; let n = 0;
          for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (Math.abs(p.getX(i)) < 0.36 && Math.abs(p.getZ(i) + 0.185) < 0.003 && y > -0.01 && y < 0.06) { p.setY(i, 0.013); n++; }
            if (Math.abs(p.getX(i)) < 0.36 && p.getZ(i) < -0.17 && p.getZ(i) > -0.25 && y > -0.18 && y < -0.10) { p.setY(i, -0.19); n++; } }   // 同じ日：口の足もとに残った壁の切れはし（ホームの上の面 −0.184 より上）は、床の下へ押し下げる
          if (n) { p.needsUpdate = true; q.geometry.computeBoundingBox(); q.geometry.computeBoundingSphere(); } });
        const s0 = new THREE.Box3().setFromObject(mo).getSize(new THREE.Vector3()), m = new THREE.Group(); m.add(mo);
        m.scale.setScalar(EKI.d * SP / s0.x); m.rotation.y = Math.PI / 2; m.updateMatrixWorld(true);   // ekiG に入れる前に測る（入れてから測ると、ekiG の位置がまだ反映されずにずれた）
        const bb = new THREE.Box3().setFromObject(m), c = bb.getCenter(new THREE.Vector3());
        const fuchi = -0.1 - (EKI.w * SP + 0.5) / 2;                                              // 仮の箱のホームのふち（ekiG の中の x）
        // m.position.set(fuchi - bb.min.x, -bb.min.y, -c.z); ekiG.add(m); ekiG.userData.kari.visible = false; }   ← 1 番目。ホームが両はしだけで、まん中は建物の壁が線路の前まで来ていた
        // 2026-12-18「ホームの背面がおかしい電車を待つスペースが建物で塞がってる」：線路の側に、長さいっぱいのホーム（HW の幅）をコードで敷き、駅のモデルをその幅だけ駅前ひろばの側へずらす。
        //   高さはモデルの両はしのホームの上の面（元のモデルで、長さ 1.904 に対して 0.077）にそろえる。駅前ひろばのひさしの先は、ゴールの列の手前に収まる
        // const HW = 1.15, HH = 0.077 / 1.904 * EKI.d * SP;
        // m.position.set(fuchi + HW - bb.min.x, -bb.min.y, -c.z); ekiG.add(m); ekiG.userData.kari.visible = false;
        // box(ekiG, HW + 0.05, HH, EKI.d * SP, '#cfccc6', fuchi + HW / 2 + 0.025, HH / 2, 0);                  // ホーム
        // box(ekiG, 0.14, 0.01, EKI.d * SP, '#e8c22a', fuchi + 0.3, HH + 0.005, 0, false); }                   // 点字ブロックの黄色い線
        //   ↑ 2 番目。同じ日「違う、背面は改札が見える感じなっていないといけない」「庇は途切れないようにして」で、背面（改札・長いホーム・途切れない庇）と正面の 2 枚から作り直した。
        //   新しいモデルには長さいっぱいのホームがあるので、コードのホームは外し、モデルのホームのふちを仮の箱のホームのふちにそろえる（1 番目と同じ置き方）
        // m.position.set(fuchi - bb.min.x, -bb.min.y, -c.z); ekiG.add(m); ekiG.userData.kari.visible = false; }
        //   ↑ 3 番目。改札の口がガラスの戸になり（改札機は小さくて Meshy が拾えなかった）、ホームも幅 0.7 と細かった
        // 2026-12-18「OK、改札をコードで作って」：駅舎を SH だけ駅前ひろばの側へずらし、線路の側をコードのホームで広げ、まん中のガラスの戸の前に自動改札機を 7 台（通路 6 つ）並べる。
        //   寸法は元のモデル（長さ 1.902）で測った：ホームの上の面は地面から 0.0485、背面のガラスの壁はいちばん外（庇の先）から 0.158
        // const SH = 0.8, k = EKI.d * SP / 1.902, HH = 0.0485 * k, KABE = fuchi + SH + 0.158 * k;
        // m.position.set(fuchi + SH - bb.min.x, -bb.min.y, -c.z); ekiG.add(m); ekiG.userData.kari.visible = false;
        // box(ekiG, KABE - fuchi - 0.02, HH + 0.012, EKI.d * SP, '#cfccc6', (fuchi + KABE - 0.02) / 2, (HH + 0.012) / 2, 0);   // 広げたホーム（モデルのホームの上に薄く重ね、元の黄色い線を隠す）
        // box(ekiG, 0.12, 0.01, EKI.d * SP, '#e8c22a', fuchi + 0.35, HH + 0.017, 0, false);                                     // 点字ブロックの黄色い線
        // for (let i = 0; i < 7; i++) { const z = (i - 3) * 0.45;                                                                 // 自動改札機：白い箱に灰色の天板（字・印なし）。長い向きは壁から線路へ
        //   box(ekiG, 0.6, 0.48, 0.1, '#eceff2', KABE - 0.32, HH + 0.012 + 0.24, z);
        //   box(ekiG, 0.26, 0.02, 0.11, '#6c7a89', KABE - 0.48, HH + 0.012 + 0.49, z, false); } }
        //   ↑ 4 番目。同じ日「違う！　変なことになってる！」：改札がガラスの戸の前のホームに立っているだけで、駅舎をずらしたため庇の柱がホームのまん中に来ていた
        // 2026-12-18「自動ドアをなくして、改札が表からでも裏からでも見えるようにしよう」：モデルの表の自動ドアと裏のガラスの戸を切り抜き（dougu/_eki_kiri.py）、
        //   駅舎のまん中を、駅前ひろばからホームまで見通せる通路にする。モデルは 3 番目と同じ置き方にもどし、通路の床・左右の壁・天井と改札機をコードで組む。
        //   寸法は元のモデル（長さ 1.902）で測った：口は長さの向きに ±0.352、裏の口（ホームの側）は庇の先から 0.158、表の口は 0.495、ホームの上の面は地面から 0.049、口の上は 0.247
        // const k = EKI.d * SP / 1.902, HH = 0.049 * k, URA = fuchi + 0.158 * k, OMOTE = fuchi + 0.495 * k, HABA = 0.352 * k, TEN = 0.247 * k;
        // const NAGA = OMOTE - URA, MAN = (URA + OMOTE) / 2;
        // m.position.set(fuchi - bb.min.x, -bb.min.y, -c.z); ekiG.add(m); ekiG.userData.kari.visible = false;
        // box(ekiG, NAGA, HH, HABA * 2 + 0.1, '#d6d3cd', MAN, HH / 2, 0);                                                     // 通路の床（ホームと同じ高さ）
        // box(ekiG, 0.3, HH / 2, HABA * 2, '#d6d3cd', OMOTE + 0.15, HH / 4, 0);                                               // 表の口の段（駅前ひろばから上がる 1 段）
        // for (const s of [-1, 1]) box(ekiG, NAGA, TEN - HH, 0.1, '#ebe8e2', MAN, (HH + TEN) / 2, s * (HABA + 0.05));         // 通路の左右の壁
        // box(ekiG, NAGA, 0.06, HABA * 2 + 0.2, '#f3f2ef', MAN, TEN + 0.03, 0, false);                                        // 通路の天井
        // for (let i = 0; i < 7; i++) { const z = (i - 3) * 0.6;                                                              // 自動改札機 7 台（通路 6 つ）：白い箱に紺の天板（字・印なし）。長い向きは表から裏へ
        //   box(ekiG, 0.8, 0.5, 0.12, '#eceff2', MAN, HH + 0.25, z);
        //   box(ekiG, 0.22, 0.02, 0.13, '#4a5a70', MAN + 0.26, HH + 0.51, z, false);
        //   box(ekiG, 0.22, 0.02, 0.13, '#4a5a70', MAN - 0.26, HH + 0.51, z, false); } }
        //   ↑ 5 番目。口のまわりに枠のかけら・中の柱・壁の切れはしが残り、口の前に庇の柱が 4 本立っていた
        // 2026-12-18「入り口の枠も消して、写真の感じで、右側に駅員室を付けて」「間の支柱は要らない」：
        //   モデルは通路の箱ごと切り、口の前の庇の柱 4 本も切った（dougu/_eki_kiri.py の 2 番目）。切り口がぎざぎざになるので、通路の壁と天井は口の少し内側まで出して隠し、
        //   ホームの上にも長さいっぱいの薄い床を重ねて、柱の根もとの穴を隠す（黄色い線は引き直す）。
        //   改札機は写真のような、銀の胴・黒い両はし・上に青い読み取り・通路へ出た緑の扉（字・印・数字なし）。駅員室は、駅前ひろばから見て右（-z）のはし
        const k = EKI.d * SP / 1.902, HH = 0.049 * k, URA = fuchi + 0.158 * k, OMOTE = fuchi + 0.495 * k, HABA = 0.36 * k, TEN = 0.25 * k;
        const NAGA = OMOTE - URA, MAN = (URA + OMOTE) / 2;
        m.position.set(fuchi - bb.min.x, -bb.min.y, -c.z); ekiG.add(m); ekiG.userData.kari.visible = false;
        box(ekiG, URA - fuchi + 0.02, HH + 0.05, EKI.d * SP - 0.02, '#cfccc6', (fuchi + URA + 0.02) / 2, (HH + 0.05) / 2, 0);   // ホームの上に重ねた薄い床
        box(ekiG, 0.12, 0.01, EKI.d * SP - 0.02, '#e8c22a', fuchi + 0.28, HH + 0.055, 0, false);                                 // 点字ブロックの黄色い線
        box(ekiG, NAGA + 0.2, HH + 0.05, HABA * 2 + 0.2, '#d6d3cd', MAN - 0.08, (HH + 0.05) / 2, 0);                                                    // 通路の床（ホームと同じ高さ）
        box(ekiG, 0.3, HH / 2, HABA * 2, '#d6d3cd', OMOTE + 0.17, HH / 4, 0);                                                    // 表の口の段（駅前ひろばから上がる 1 段）
        for (const s of [-1, 1]) box(ekiG, NAGA + 0.04, TEN - HH + 0.1, 0.18, '#ebe8e2', MAN, (HH + TEN + 0.1) / 2, s * HABA);   // 通路の左右の壁（切り口を隠す）
        // box(ekiG, NAGA + 0.04, 0.14, HABA * 2 + 0.2, '#f3f2ef', MAN, TEN + 0.05, 0, false);                                      // 通路の天井（切り口を隠す）→ 2026-12-18「白い三角のかけらを消して」：裏の口の上の壁のふちが三角にえぐれ、天井の明るい端がのぞいていた
        box(ekiG, NAGA - 0.06, 0.5, HABA * 2 + 0.2, '#f3f2ef', MAN, TEN + 0.25, 0, false);                                        // 通路の天井：表と裏の壁の面より 0.03 奥へ引っ込め、厚くして、えぐれた所の奥も天井にする
        const cyl = (r, h, color, x, y, z) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), mat(color)); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; ekiG.add(q); return q; };
        const KL = 0.8, KW = 0.13, KH = 0.5, YU = HH + 0.05;                                                                                      // 改札機の長さ（表から裏へ）・幅・高さ
        const kaisatsu = z => {
          box(ekiG, KL - 0.14, KH - 0.03, KW, '#c3c7cc', MAN, YU + (KH - 0.03) / 2, z);                                           // 銀の胴
          for (const s of [-1, 1]) { box(ekiG, 0.07, KH, KW + 0.02, '#26282c', MAN + s * (KL / 2 - 0.07), YU + KH / 2, z);       // 黒い両はし（角を丸く）
            cyl((KW + 0.02) / 2, KH, '#26282c', MAN + s * (KL / 2 - 0.035), YU + KH / 2, z);
            cyl(0.035, 0.012, '#2f6fe8', MAN + s * (KL / 2 - 0.2), YU + KH + 0.006, z); }                                         // 青い読み取り
          box(ekiG, KL - 0.2, 0.012, KW + 0.005, '#3a3d42', MAN, YU + KH - 0.02, z, false);                                       // 上の黒い板
          for (const s of [-1, 1]) box(ekiG, 0.03, 0.2, 0.16, '#2e9e4a', MAN, YU + 0.3, z + s * (KW / 2 + 0.08), false); };      // 通路へ出た緑の扉
        const HEYA = 1.3, ZH = -HABA + 0.09 + HEYA;                                                                               // 駅員室の幅と、その通路の側の面
        for (let i = 1; i <= 5; i++) kaisatsu(ZH + i * 0.62);                                                                     // 改札機 5 台（通路 6 つ）
        box(ekiG, 1.6, TEN - HH, HEYA, '#e7e3db', MAN, (YU + TEN) / 2, ZH - HEYA / 2);                                            // 駅員室
        box(ekiG, 1.3, 0.55, 0.02, '#a9cbe0', MAN, YU + 0.8, ZH + 0.01, false);                                                   // 通路の側の窓
        box(ekiG, 1.3, 0.04, 0.14, '#9a8a74', MAN, YU + 0.5, ZH + 0.07);                                                          // 窓の下の台
        for (const s of [-1, 1]) box(ekiG, 0.02, 0.55, 0.8, '#a9cbe0', MAN + s * 0.81, YU + 0.8, ZH - HEYA / 2 + 0.15, false); }  // 表と裏の窓
    } catch (e) { console.warn('[小学期の街] 建物のモデルを読めなかった（箱のまま）', e); }
  }
  // ---- 駐車場の車（2026-12-17「駐車場と車と植木を幼児期のものに替えて」）----
  //   幼児期の街の車のモデル（machi_kuruma_data.js）。長さ len・モデルの前の向き mae は、幼児期の街（machi3d.js の CARS）と同じ。読めない時は、箱の車
  {
    const CARS = { kei: { len: 0.9, mae: -1 }, compact: { len: 1.0, mae: -1 }, minivan: { len: 1.15, mae: -1 }, sedan: { len: 1.15, mae: -1 }, suv: { len: 1.08, mae: -1 },
      haitatsu_truck: { len: 1.25, mae: -1 }, keitora: { len: 0.9, mae: -1 }, haitatsu_van: { len: 1.05, mae: -1 } };
    const tpl = {};
    try {
      if (!window.MACHI_KURUMA_GLB) await new Promise(done => { const s = document.createElement('script'); s.src = 'machi_kuruma_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
      const G = window.MACHI_KURUMA_GLB || {};
      for (const kind of Object.keys(CARS)) {
        if (!G[kind]) continue;
        const bin = Uint8Array.from(atob(G[kind]), ch => ch.charCodeAt(0)), o = (await new GLTFLoader().parseAsync(bin.buffer, '')).scene;
        o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.material) { m.material.metalness = 0; m.material.roughness = 0.85; } } });
        const bb = new THREE.Box3().setFromObject(o), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), k = CARS[kind].len / sz.x;   // モデルは x が長さ
        o.position.set(-c.x, -bb.min.y, -c.z); const g = new THREE.Group(); g.add(o); g.scale.setScalar(k); g.rotation.y = -CARS[kind].mae * Math.PI / 2;   // 前を +z へ
        const w = new THREE.Group(); w.add(g); w.userData.hako = [{ s: [sz.z * k, sz.y * k * 0.6, CARS[kind].len], y: sz.y * k * 0.3, c: '#d9d4c8' }]; tpl[kind] = w;   // hako：Blender へ書き出す時の、代わりの箱
      }
    } catch (e) { console.warn('[小学期の街] 車のモデルを読めなかった（箱で置く）', e); }
    let n = 0;
    TATE.forEach(t => (t.g.userData.kuruma || []).forEach(({ kind, x, z, narabi, hana }) => {
      const len = (CARS[kind] || { len: 1.0 }).len, car = tpl[kind] ? tpl[kind].clone(true) : new THREE.Group();
      if (!tpl[kind]) { box(car, 0.5, 0.25, len, '#d9d4c8', 0, 0.2, 0); box(car, 0.45, 0.18, len * 0.5, '#dff0ff', 0, 0.4, 0); }
      const yaw = narabi === 'z' ? hana * Math.PI / 2 : (hana > 0 ? 0 : Math.PI);                               // 前（+z）を hana の向きへ
      const dx = narabi === 'z' ? hana * len / 2 : 0, dz = narabi === 'z' ? 0 : hana * len / 2;              // お尻の位置から、車の長さの半分だけ前へ
      car.position.set(x + dx, 0.06, z + dz); car.rotation.y = yaw; t.g.add(car); n++; }));
    wrap.dataset.cars = n;
  }
  const ATO = [];                                      // 2026-12-18：あとから読み込む物（木・ロータリーの路面・石畳と植え込み）。全部終わってから建物をまとめる
  // 2026-12-19「ゲームのバランスを考え、小学期のマスに天候などのマス目を配置して欲しい。近道は出来るだけ厳しめに。」→「近道の雨１つ曇１つをみんなにして」：
  //   マスの種類（masu_shou.js の SHOU_MASU。晴れ・曇り・雨・対決・みんなで）を読み、矢印の札を、幼児期の街と同じ絵本のマスの絵（machi_masu_data.js の MASU_E.c）に替える。
  //   マスごとの種類は c.masu（字は masu_shou.js の上に書いてある）。絵の札は、幼児期と同じく、カメラから見て絵が立つように回す（MAWASU。下の「まとめる」から外し、毎こま回す）。
  //   坂のマスの札は、坂に合わせて傾けてあるので、回さずに進む向きのまま。データか絵が読めない時・数が合わない区間は、今までの矢印の札のまま
  const MAWASU = [], MASU_ZAI = {}, masuAme = on => { const Z = MASU_ZAI; for (const t of ['hare', 'kumori']) if (Z[t] && Z.ame) { Z[t].moto ||= Z[t].map; Z[t].map = on ? Z.ame.map : Z[t].moto; } };   // masuAme：病気の子の番の間、晴れと曇りのマスを雨の絵にする（2026-12-25。中学期の街と同じ）
  ATO.push((async () => {
    const yomi = src => new Promise(done => { const s = document.createElement('script'); s.src = src; s.onload = done; s.onerror = done; document.head.appendChild(s); });
    if (!window.SHOU_MASU) await yomi('masu_shou.js');
    if (!window.MASU_E) await yomi('machi_masu_data.js');
    const M = { ...window.SHOU_MASU, ...(MIJIKAI ? window.SHOU_MASU_MIJIKAI : {}) }, E = window.MASU_E && window.MASU_E.c; if (!M || !E) return;
    const KEY = { h: 'hare', k: 'kumori', a: 'ame', t: 'taiketsu', m: 'minna' }, ZAI = MASU_ZAI;
    const zai = async key => { if (ZAI[key]) return ZAI[key]; const im = new Image(); im.src = E[key]; await im.decode();   // 種類ごとに 1 つの材質（角は幼児期と同じ丸み 0.06。丸みの外は透かす）
      const t = textTex(512, 512, (g, w) => { g.save(); rrect(g, 3, 3, w - 6, w - 6, 0.06 * w); g.clip(); g.drawImage(im, 0, 0, w, w); g.restore(); });
      return (ZAI[key] = new THREE.MeshStandardMaterial({ map: t, roughness: 1, metalness: 0, transparent: true })); };
    for (const g of Object.values(MICHI)) {
      const ls = (M[g.id] || '').trim().split(/\s+/), cs = g.c.filter(c => !c.toori);
      if (ls.length !== cs.length) { console.warn('[小学期の街] マスの数が合わない', g.id, ls.length, cs.length); continue; }
      for (let i = 0; i < cs.length; i++) { const c = cs[i], key = KEY[ls[i]]; c.masu = ls[i];
        // 前：if (!key || !c.plate || c === START || c === GOAL || c === WAKARE) continue;
        //   → 同じ日「分岐点に曇りを…」：分かれ道のマスも曇りの絵にする（字の札「分かれ道」は出さない）。分かれ道の札は、もともと毎こま回しているので MAWASU には入れない
        if (!key || !c.plate || c === START || c === GOAL) continue;
        c.plate.children[0].material = await zai(key);
        if (!(c.h > 0 && c.h < 1) && c !== WAKARE) MAWASU.push(c.plate); }
    }
    wrap.dataset.masu = MAWASU.length;                                                      // 確かめ用：絵に替えて、カメラに合わせて回す札の数
  })().catch(e => console.warn('[小学期の街] マスの絵を置けなかった（矢印のまま）', e)));
  // ---- 植木（2026-12-17 同じ）：仮の箱の木（TATEMONO_SHOU.ki）を、幼児期の街と同じ公園のモデルの木（../preview/park12_data.js の部品）に替える ----
  //   大きさも幼児期の街と同じ（公園の倍率 PS に、木ごとの 0.85〜1.05）。読めない時は、箱の木のまま
  ATO.push((async () => {   // 2026-12-18：あとで建物をまとめるため、終わるのを待てるよう ATO に入れる（前：  (async () => {）
    const kiT = TATE.filter(t => t.key === 'ki'); if (!kiT.length) return;
    if (!window.PARKMAP_GLB) await new Promise(done => { const s = document.createElement('script'); s.src = '../preview/park12_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
    if (!window.PARKMAP_GLB) return;
    const bin = Uint8Array.from(atob(window.PARKMAP_GLB), ch => ch.charCodeAt(0)), root = (await new GLTFLoader().parseAsync(bin.buffer, '')).scene; root.updateMatrixWorld(true);
    const all = []; root.traverse(o => { if (o.isMesh) all.push(o); });
    const part = p => { const g = new THREE.Group(); all.filter(o => o.name.startsWith(p)).forEach(o => { const m = new THREE.Mesh(o.geometry, o.material); m.applyMatrix4(o.matrixWorld); m.castShadow = true; m.receiveShadow = true; g.add(m); });
      const b = new THREE.Box3().setFromObject(g); g.children.forEach(m => m.position.sub(new THREE.Vector3((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2))); return g; };
    const trees = [part('out_tree_b5_'), part('out_tree_b0_'), part('tree_0_2_')].filter(g => g.children.length); if (!trees.length) return;
    kiT.forEach((t, n) => { const tr = trees[n % trees.length].clone(true); tr.scale.setScalar(PS * [0.95, 1.0, 0.9][n % 3]); tr.rotation.y = n * 1.3; t.g.clear(); t.g.add(tr); t.g.userData.parkTree = true; });
  })().catch(e => console.warn('[小学期の街] 木のモデルを置けなかった（箱の木のまま）', e)));
  // ---- ロータリーの路面（2026-12-18「バスのロータリーの路面をちゃんと描いて欲しい」）----
  //   Higgsfield で真上から描いた路面の絵（machi_shou_tex_data.js の rotary。のりば・バス・タクシーの置き場に合わせた白・黄色の線と、時計回りの矢印）を、
  //   アスファルトの上に 1 枚そのまま貼る（くり返さない）。絵が読めない時は、灰色のアスファルトのまま
  ATO.push((async () => {   // 2026-12-18：あとで建物をまとめるため、終わるのを待てるよう ATO に入れる（前：  (async () => {）
    const t = TATE.find(t => t.key === 'rotary'); if (!t || !t.g.userData.romen) return;
    if (!window.MACHI_SHOU_TEX) await new Promise(done => { const s = document.createElement('script'); s.src = 'machi_shou_tex_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
    const src = (window.MACHI_SHOU_TEX || {}).rotary; if (!src) return;
    const tx = await new THREE.TextureLoader().loadAsync(src); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const [w, d] = t.g.userData.romen, m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95 }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.062; m.receiveShadow = true; t.g.add(m);
  })().catch(e => console.warn('[小学期の街] ロータリーの路面の絵を貼れなかった', e)));
  // ---- 石畳と植え込み（2026-12-17「図書館の敷地は石畳にして、低木の植木で囲って」「石畳は画像で良いかなと思う」）----
  //   ishidatami のある建物の敷地に、石畳の画像（machi_shou_tex_data.js。作り方は dougu/_tex_shou_data.py）を貼った地面を敷き、
  //   まわりを幼児期の公園と同じ植え込み（park12_data.js の hedge_f。大きさも公園と同じ PS 倍）で囲む。正面（+z）のまん中は入口として 1.7 ほど空ける
  ATO.push((async () => {   // 2026-12-18：あとで建物をまとめるため、終わるのを待てるよう ATO に入れる（前：  (async () => {）
    const isT = TATE.filter(t => TATEMONO_SHOU[t.key] && TATEMONO_SHOU[t.key].ishidatami); if (!isT.length) return;
    const load = (src, ok) => ok() ? null : new Promise(done => { const s = document.createElement('script'); s.src = src; s.onload = done; s.onerror = done; document.head.appendChild(s); });
    await load('machi_shou_tex_data.js', () => window.MACHI_SHOU_TEX); await load('../preview/park12_data.js', () => window.PARKMAP_GLB);
    const texs = {};                                                                                       // 石畳の画像（名前ごと）
    for (const [nm, src] of Object.entries(window.MACHI_SHOU_TEX || {})) { const tx = await new THREE.TextureLoader().loadAsync(src);
      tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8; texs[nm] = tx; }
    let hedge = null;
    if (window.PARKMAP_GLB && isT.some(t => TATEMONO_SHOU[t.key].ikegaki || TATEMONO_SHOU[t.key].ueki)) { const bin = Uint8Array.from(atob(window.PARKMAP_GLB), ch => ch.charCodeAt(0)), root = (await new GLTFLoader().parseAsync(bin.buffer, '')).scene;
      root.traverse(o => { if (o.isMesh && o.name === 'hedge_f' && !hedge) hedge = o; }); }
    const HL = 1.36 * PS, HD = 0.30 * PS, HH = 0.36 * PS, TILE = { ishidatami: 4.2, shiyakusho_ishi: 2.0, shiba: 4.0 };   // 前：ishidatami 3.5（扇形の小石の時）→ 3.0 は板が細かすぎてざわついたので 4.2   // 植え込み 1 つの長さ・厚み・高さ（公園の植え込みを PS 倍）。石畳の画像 1 枚の四角の大きさ（扇形の小石は 3.5、御影石の板は 2.0）
    // 池と木（2026-12-17「池と木を敷地内に配置して欲しい」）：幼児期の公園の池（石のふち・水・橋・蓮の葉をまとめて）と木。大きさも公園と同じ PS 倍
    let ike = null; const kiM = [];
    if (window.PARKMAP_GLB) { const bin = Uint8Array.from(atob(window.PARKMAP_GLB), ch => ch.charCodeAt(0)), root = (await new GLTFLoader().parseAsync(bin.buffer, '')).scene; root.updateMatrixWorld(true);
      const all = []; root.traverse(o => { if (o.isMesh) all.push(o); });
      const parts = ps => { const g = new THREE.Group(); all.filter(o => ps.some(p => o.name.startsWith(p))).forEach(o => { const m = new THREE.Mesh(o.geometry, o.material); m.applyMatrix4(o.matrixWorld); m.castShadow = !/water/.test(o.name); m.receiveShadow = true; g.add(m); });
        const b = new THREE.Box3().setFromObject(g), y0 = Math.min(b.min.y, 0); g.children.forEach(m => m.position.sub(new THREE.Vector3((b.min.x + b.max.x) / 2, y0, (b.min.z + b.max.z) / 2))); return g; };
      ike = parts(['pond_', 'lily', 'bridge_']); if (!ike.children.length) ike = null;
      kiM.push(...[parts(['out_tree_b5_']), parts(['out_tree_b0_']), parts(['tree_0_2_'])].filter(g => g.children.length)); }
    // きれいな池（2026-12-17「池を綺麗に作って欲しい、橋は要らない」）：丸みのあるゆらいだ形。外から、淡い石のふち（少し高い）→ 浅瀬の砂利 → 明るい水 → まん中の深い色の水。
    //   蓮の葉（公園の池の lily）を 3 枚、ふちに FireFighter の石（苔の大岩・小石の寄せ集め。峠と同じ軽い写し）を 1 つずつ。大きさは横 2.9・奥行き 2.0 ほど
    const lily = window.PARKMAP_GLB ? await (async () => { const bin = Uint8Array.from(atob(window.PARKMAP_GLB), ch => ch.charCodeAt(0)), root = (await new GLTFLoader().parseAsync(bin.buffer, '')).scene; let o = null; root.traverse(m => { if (m.isMesh && m.name === 'lily' && !o) o = m; }); return o; })() : null;
    const ffIshi = id => new GLTFLoader().loadAsync(CDN + id + '.glb').then(g => g.scene).catch(() => null);
    async function kireiIke(cx, cz) {
      const g = new THREE.Group(); g.position.set(cx, 0, cz);
      const RX = 1.3, RZ = 0.88, N = 72, r = a => 1 + 0.07 * Math.sin(2 * a + 0.6) + 0.13 * Math.sin(3 * a + 1.7) + 0.04 * Math.sin(5 * a + 0.3);   // 輪郭のゆらぎ（前：0.1・0.06・0.03 はたまご形の浴槽のようだったので、くびれを強く）
      const fuchi = (a, k) => [Math.cos(a) * RX * r(a) * k, Math.sin(a) * RZ * r(a) * k];   // 輪郭の上の点（敷地の x・z。a は角度、k は大きさ）
      const katachi = k => { const pts = []; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, rr = r(a) * k; pts.push(new THREE.Vector2(Math.cos(a) * RX * rr, -Math.sin(a) * RZ * rr)); } return pts; };
      const men = (k0, k1, y, color, opt = {}) => { const s = new THREE.Shape(katachi(k1)); if (k0) s.holes.push(new THREE.Path(katachi(k0).reverse()));
        const geo = opt.atsu ? new THREE.ExtrudeGeometry(s, { depth: opt.atsu, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.03, bevelSegments: 2, curveSegments: 8 }) : new THREE.ShapeGeometry(s);
        const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: opt.rough ?? 0.9, metalness: opt.metal || 0, transparent: !!opt.op, opacity: opt.op || 1 }));
        m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; m.castShadow = !!opt.atsu; g.add(m); return m; };
      men(1.0, 1.08, 0.03, '#cfc9bb', { atsu: 0.04 });                                 // 石のふち（淡い御影石の色。少し高い。前：1.16 まで・#dcd6c8 は太くて白すぎた）
      men(0.86, 1.0, 0.045, '#b8ad97');                                                 // 浅瀬の砂利
      men(0, 0.86, 0.05, '#74bfd8', { rough: 0.12, metal: 0.15 });                      // 明るい水
      men(0, 0.55, 0.052, '#2f86ad', { rough: 0.1, metal: 0.2, op: 0.55 });             // まん中の深い色（重ねて、浅い所から深い所へ色が変わるように）
      if (lily) [[-0.62, 0.18, 0.3], [-0.2, 0.5, 1.9], [0.55, -0.3, 4.0], [0.78, -0.12, 2.6]].forEach(([x, z, ry]) => { const p = new THREE.Mesh(lily.geometry, lily.material); p.scale.set(PS * 1.2, PS * 0.15, PS * 1.2); p.rotation.y = ry; p.position.set(x, 0.056, z); g.add(p); });   // 蓮の葉
      const [iwa, koishi] = await Promise.all([ffIshi('608762b6-ca77-4e57-b70f-3708c4e10b93'), ffIshi('bdc455a4-efc2-4b34-b64d-bfd6e158b209')]);
      if (iwa) { iwa.scale.setScalar(0.3); iwa.rotation.y = 0.8; const [ix, iz] = fuchi(-1.0, 1.06); iwa.position.set(ix, 0.12, iz); iwa.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); g.add(iwa); }        // 奥の右のふちに苔の大岩
      if (koishi) { koishi.scale.setScalar(0.22); koishi.rotation.y = 2.1; const [kx, kz] = fuchi(2.75, 1.05); koishi.position.set(kx, 0.08, kz); koishi.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); g.add(koishi); }   // 左のふちに小石
      return g;
    }
    for (const t of isT) {
      const k = TATEMONO_SHOU[t.key], w = k.lot[0] * SP - (k.shikiFull ? 0 : 0.5), d = k.lot[1] * SP - (k.shikiFull ? 0 : 0.5), tx = texs[k.ishidatami], tl = TILE[k.ishidatami] || 3.0;
      if (k.draw && (k.shikiFull || k.nofuda) && tx) t.g.clear();                                                        // 画像の地面を敷く時は、読めない時の色の地面を外す
      const gm = new THREE.MeshStandardMaterial(tx ? { map: tx.clone(), roughness: 0.95 } : { color: TC.ishi, roughness: 0.95 });
      if (gm.map) { gm.map.repeat.set(w / tl, d / tl); gm.map.needsUpdate = true; }
      const ue = (x0, x1, z0, z1, along) => {   // x0〜x1・z0〜z1 の線に、植え込みを並べる（along：長い向き 'x' か 'z'）
        const L = along === 'x' ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(L / HL)), sx = L / n / HL;
        for (let i = 0; i < n; i++) {
          const p = (i + 0.5) / n, x = along === 'x' ? x0 + (x1 - x0) * p : x0, z = along === 'x' ? z0 : z0 + (z1 - z0) * p;
          let h;
          if (hedge) { h = new THREE.Mesh(hedge.geometry, hedge.material); h.scale.set(PS * sx, PS, PS); h.position.set(x, HH / 2 + 0.035, z); }
          else { h = new THREE.Mesh(new THREE.BoxGeometry(HL * sx, HH, HD), mat('#6d9a55')); h.position.set(x, HH / 2 + 0.035, z); }
          if (along === 'z') h.rotation.y = Math.PI / 2;
          h.castShadow = true; h.receiveShadow = true; t.g.add(h);
        }
      };
      if (k.shiba) {                                                                                       // 芝生の地面＋形を切った敷石（図書館）
        const sm = new THREE.MeshStandardMaterial(texs[k.shiba] ? { map: texs[k.shiba].clone(), roughness: 1 } : { color: '#7fae5a', roughness: 1 });
        if (sm.map) { sm.map.repeat.set(w / TILE[k.shiba], d / TILE[k.shiba]); sm.map.needsUpdate = true; }
        sm.color.setRGB(1.3, 1.36, 1.22); gm.color.setScalar(1.3);                                           // 同じ日「芝生と敷石をもう少し明るい色にして欲しい」：画像の色を明るく（芝生は少し黄みに）
        const sb = new THREE.Mesh(new THREE.PlaneGeometry(w, d), sm); sb.rotation.x = -Math.PI / 2; sb.position.y = 0.03; sb.receiveShadow = true; t.g.add(sb);
        if (gm.map) { gm.map.repeat.set(1 / tl, 1 / tl); gm.map.offset.set(0, 0); }                    // 形の中の位置（x, -z）がそのまま画像の位置になるので、1 枚の大きさで割るだけ
        const shiku = sh => { const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 8), gm); m.rotation.x = -Math.PI / 2; m.position.y = 0.04; m.receiveShadow = true; t.g.add(m); };
        const kado = (x0, z0, x1, z1, r) => { const s = new THREE.Shape(), Y = z => -z;                 // 角の丸い四角（形は x と -z で描く。回すと -z が手前）
          s.moveTo(x0 + r, Y(z0)); s.lineTo(x1 - r, Y(z0)); s.quadraticCurveTo(x1, Y(z0), x1, Y(z0 + r)); s.lineTo(x1, Y(z1 - r)); s.quadraticCurveTo(x1, Y(z1), x1 - r, Y(z1));
          s.lineTo(x0 + r, Y(z1)); s.quadraticCurveTo(x0, Y(z1), x0, Y(z1 - r)); s.lineTo(x0, Y(z0 + r)); s.quadraticCurveTo(x0, Y(z0), x0 + r, Y(z0)); return s; };
        if (k.shuukai) { const c = k.shuukai, b = c.haba, o = kado(c.x0 - b, c.z0 - b, c.x1 + b, c.z1 + b, c.maru), ana = kado(c.x0, c.z0, c.x1, c.z1, Math.max(0.05, c.maru - b));
          o.holes.push(new THREE.Path(ana.getPoints(8).reverse())); shiku(o); }                         // 一周の歩道（外の角を丸く、内側をくりぬく）
        if (k.michi) (Array.isArray(k.michi[0][0]) ? k.michi : [k.michi]).forEach(p => shiku(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)))));   // 入口からの歩道（多角形 1 つか、多角形の並び）
        (k.ueki || []).forEach(([x0, x1, z0, z1]) => ue(x0, x1, z0, z1, x0 === x1 ? 'z' : 'x'));         // 建物と歩道の間の植え込み
      } else {
      const ji = new THREE.Mesh(new THREE.PlaneGeometry(w, d), gm); ji.rotation.x = -Math.PI / 2; ji.position.y = 0.035; ji.receiveShadow = true; t.g.add(ji);   // 石畳（道のマスより少し上）
      }
      const ix = w / 2 - HD / 2 - 0.05, iz = d / 2 - HD / 2 - 0.05, mon = 0.85;   // 植え込みの線（敷地のふちから少し内側）。mon：正面の入口の半分の幅
      if (k.ike && k.ikeKirei && texs.ike) {                                                                // 池の絵（図書館。橋なし）。絵の横 3.3（池そのものは 2.9 ほど）
        const ie = texs.ike, iw = 3.3, ih = iw * ie.image.height / ie.image.width;
        const im = new THREE.Mesh(new THREE.PlaneGeometry(iw, ih), new THREE.MeshStandardMaterial({ map: ie, roughness: 0.6, alphaTest: 0.5 }));
        im.rotation.x = -Math.PI / 2; im.position.set(k.ike[0], 0.045, k.ike[1]); im.receiveShadow = true; t.g.add(im);
      } else if (k.ike && k.ikeKirei) t.g.add(await kireiIke(k.ike[0], k.ike[1]));                        // きれいな池（コードで組んだ形。絵が読めない時）
      else if (ike && k.ike) { const p = ike.clone(true); p.scale.setScalar(PS); p.position.set(k.ike[0], 0.04, k.ike[1]); t.g.add(p); }   // 池（公園の池）
      (k.ki || []).forEach(([x, z], n) => { if (!kiM.length) return; const tr = kiM[n % kiM.length].clone(true); tr.scale.setScalar(PS * [0.95, 1.0, 0.9][n % 3]); tr.rotation.y = n * 1.3; tr.position.set(x, 0.035, z); t.g.add(tr); });   // 木
      if (!k.ikegaki) continue;                                                                            // 植え込みで囲むのは ikegaki のある時だけ（図書館は 2026-12-17 にやめた）
      ue(-ix, ix, -iz, -iz, 'x');                                             // 奥
      ue(-ix, -mon, iz, iz, 'x'); ue(mon, ix, iz, iz, 'x');                   // 正面（まん中を入口に空ける）
      ue(-ix, -ix, -iz + HD, iz - HD, 'z'); ue(ix, ix, -iz + HD, iz - HD, 'z');   // 左右
    }
  })().catch(e => console.warn('[小学期の街] 石畳・植え込みを置けなかった', e)));
  TATE.push({ key: 'eki', name: '駅', x: EKI.x, z: EKI.z, lot: TATEMONO_SHOU.eki.lot, g: ekiG });   // 駅も、建物の 1 つとして数える（Blender へ書き出す時の、まとまりの名前になる）
  // 2026-12-18「建物も同じようにまとめて」：建物（敷地ごとの TATE の g。駅も含む）の中の部品を、材質ごとに 1 つの形へまとめて、描く回数を減らす（線路の柵と同じやり方）。
  //   あとから読み込む物（ATO：木・ロータリーの路面・石畳と植え込み）が全部終わってから行う。建物の中で動く物や、あとで表示を切り替える物は無い
  //   （電車・遮断機・子ども・札は建物の外）。隠れている物（モデルが読めた時に隠した仮の箱など）は、まとめずにそのまま残す。
  //   形の作りが違う物（絵の座標の有無・番号つきかどうか）と、影の付け方が違う物は、別々にまとめる。裏返しに置いた物（倍率が負）は、面の向きが変わるのでまとめない
  // 2026-12-18「１と２を進めて」：ジオラマの地面と台の絵（Higgsfield で描いたくり返し模様。tex_dio/*.webp → machi_dio_tex_data.js の window.MACHI_DIO_TEX）。
  //   芝生・セメント・アスファルトは、その色の材質に絵を貼る（色は白にして絵の色を出す）。貼る位置は、下のまとめの後で、街の中の位置（x・z）から決める（どの板でも模様がつながる）。
  //   絵は、ふちで鏡のように折り返してくり返す（つなぎ目が出ない）。台の横は、土の断面と木の台の絵を、台のまわりに貼った板に出す。読めない時は、今までの色のまま
  const DIO = { ok: false, ookisa: { shiba: 7, semento: 6, asphalt: 5 } };   // ookisa：絵 1 枚が、街の何 m 四方になるか
  ATO.push((async () => { if (!window.MACHI_DIO_TEX) await new Promise(done => { const s = document.createElement('script'); s.src = 'machi_dio_tex_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
    const T = window.MACHI_DIO_TEX; if (!T) return;
    const yomu = async src => { const t = await new THREE.TextureLoader().loadAsync(src); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 8; return t; };
    for (const [nm, iro] of [['shiba', C.grass], ['semento', '#d9d4c8'], ['asphalt', '#9a9da3']])   /* セメントの色（SEMENTO）は上の { } の中の決めなので、色をそのまま書く */ { const m = mat(iro); m.map = await yomu(T[nm]); m.color.set('#ffffff'); if (nm === 'semento') m.color.setRGB(1.3, 1.27, 1.2);   /* セメントは、白のままだと暗い灰色に見え、アスファルトと見分けにくかったので明るく */ m.userData.dioTex = DIO.ookisa[nm]; m.needsUpdate = true; }
    // 同じ日「OK.実装しよう」（遊歩道のイメージ絵 A）：地面の道（C.road の材質）に、赤茶のブロック敷きの絵（hodou）を貼る。ブロックの目地がずれないよう、折り返さずにくり返す。絵 1 枚が 3.2 m 四方
    if (T.hodou) { const m = mat(C.road); m.map = await yomu(T.hodou); m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.color.set('#ffffff'); m.userData.dioTex = 3.2; m.needsUpdate = true; }
    // 台の横（土の断面と木の台）：台のまわり 4 面に板を貼る。模様の 1 枚の長さは、帯の高さ × 絵の横長さ（16:9）。今までの箱より 0.003 外に出す
    const tsuchi = new THREE.MeshStandardMaterial({ map: await yomu(T.tsuchi), roughness: 1, metalness: 0 }), ki = new THREE.MeshStandardMaterial({ map: await yomu(T.ki), roughness: 0.7, metalness: 0 });
    const W = BAN.x1 - BAN.x0, D = BAN.z0 - BAN.z1, cx = (BAN.x0 + BAN.x1) / 2, cz = (BAN.z0 + BAN.z1) / 2, e = 0.003;
    const obi = (m, h, yc) => [[W, cx, BAN.z0 + e, 0], [W, cx, BAN.z1 - e, Math.PI], [D, BAN.x1 + e, cz, Math.PI / 2], [D, BAN.x0 - e, cz, -Math.PI / 2]].forEach(([len, x, z, ry]) => {
      const g = new THREE.PlaneGeometry(len, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len / (h * 16 / 9));
      const p = new THREE.Mesh(g, m); p.position.set(ry === 0 || ry === Math.PI ? x : x, yc, z); if (ry === Math.PI / 2 || ry === -Math.PI / 2) p.position.set(x, yc, z); p.rotation.y = ry; scene.add(p); });
    obi(tsuchi, BAN.tsuchi + 0.01, -(BAN.tsuchi + 0.01) / 2); obi(ki, BAN.ki, -0.01 - BAN.tsuchi - BAN.ki / 2);
    DIO.ok = true;
  })().catch(e => console.warn('[小学期の街] ジオラマの絵を貼れなかった（色のまま）', e)));
  const MATOME = Promise.all(ATO).then(async () => {      // 2026-12-23：盤で、まとめ終わってから建物の材質を分けるため、名前を付けた（前：Promise.all(ATO).then(async () => {）
    const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js');
    // 2026-12-18「残ってるよ。あと、図書館の敷地内はマス目の内部におさめて」「思った以上に、図書館以外もあったので直して欲しい」：
    //   道の外側の角を丸めた所で、角の外の三角（マスの中）に地面が無く、台の芝生が見えて、敷地の芝生がはみ出したように見えていた。
    //   角の少し外（ななめ外へ 0.15）を上から調べ、いちばん上の地面（高さ 0.12 より下。道・縁石・マスの札は除く）と同じ材質・高さで、三角をマスの中だけ埋める。地面が台の芝生（高さ 0）なら埋めない
    { scene.updateMatrixWorld(true); const ray = new THREE.Raycaster(), shita = new THREE.Vector3(0, -1, 0); ray.camera = cam; const dougu = new Set([mat(C.road), mat('#cfccc4')]);
      SOTO_KADO.forEach(({ c, sx, sz }) => { const h = SP / 2, r = KADO_R;
        ray.set(new THREE.Vector3(c.pos.x + sx * (h + 0.15), 1, c.pos.z - sz * (h + 0.15)), shita);
        const hit = ray.intersectObjects(scene.children, true).find(o => o.point.y < 0.12 && o.object.isMesh && !Array.isArray(o.object.material) && !dougu.has(o.object.material) && !o.object.material.transparent);
        if (!hit || hit.point.y < 0.004) return;
        const kx = sx * h, ky = sz * h, cx = sx * (h - r), cy = sz * (h - r), a = KADO_A[sx + ',' + sz], sh = new THREE.Shape();   // 角の点・丸めの中心（マスの向き）
        sh.moveTo(kx, ky); sh.lineTo(cx + r * Math.cos(a + Math.PI / 2), cy + r * Math.sin(a + Math.PI / 2)); sh.absarc(cx, cy, r, a + Math.PI / 2, a, true); sh.closePath();
        const g = new THREE.ExtrudeGeometry(sh, { depth: hit.point.y, bevelEnabled: false, curveSegments: 12 }); g.rotateX(-Math.PI / 2);
        const m = new THREE.Mesh(g, hit.object.material); m.position.set(c.pos.x, 0, c.pos.z); m.receiveShadow = true; scene.add(m); }); }
    let mae = 0, ato = 0;
    for (const t of TATE) {
      const g = t.g; g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map();
      g.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material)) return;
        for (let p = o; p && p !== g; p = p.parent) if (!p.visible) return;
        const geo = o.geometry; if (Object.keys(geo.morphAttributes || {}).length) return;
        const m4 = inv.clone().multiply(o.matrixWorld); if (m4.determinant() < 0) return;
        const kagi = [o.material.uuid, o.castShadow, o.receiveShadow, !!geo.index, Object.keys(geo.attributes).sort().join(',')].join('|');
        (by.get(kagi) || by.set(kagi, []).get(kagi)).push([o, m4]); });
      by.forEach(list => { mae += list.length; if (list.length < 2) { ato++; return; }
        const geos = list.map(([o, m4]) => { const c = o.geometry.clone(); c.applyMatrix4(m4); return c; }), all = mergeGeometries(geos, false);
        if (!all) { ato += list.length; return; }
        const o0 = list[0][0], m = new THREE.Mesh(all, o0.material); m.castShadow = o0.castShadow; m.receiveShadow = o0.receiveShadow; g.add(m); ato++;
        list.forEach(([o]) => o.parent.remove(o)); });
    }
    wrap.dataset.matome = mae + '→' + ato;                                                     // 確かめ用：まとめる前と後の、建物の中の部品の数
    // 同じ日「道のマスやセメントも同じようにまとめて」：建物の外で、街にじかに置いた部品（道の板・セメント・線路のレール・芝生の地面など）と、
    //   矢印のマスの札も、材質ごとにまとめる。スタート・ゴール・分かれ道の札は、カメラに合わせて毎こま回すので、まとめない。
    //   電車・遮断機・警報機・跨線橋・柵などの入れ物（Group）の中の物は触らない（街にじかに置いた部品と、矢印の札だけが対象）
    scene.updateMatrixWorld(true);
    // 前：const nokosu = new Set([START, GOAL, WAKARE].map(c => c && c.plate).filter(Boolean)), michi = [];
    const nokosu = new Set([...[START, GOAL, WAKARE].map(c => c && c.plate).filter(Boolean), ...MAWASU]), michi = [];   // 2026-12-19：カメラに合わせて回すマスの絵の札（MAWASU）も、まとめない
    scene.children.forEach(o => { if (o.isMesh && o.visible && !o.isInstancedMesh && !Array.isArray(o.material)) michi.push(o); });
    plates.forEach(p => { if (nokosu.has(p) || !p.visible) return; p.children.forEach(o => { if (o.isMesh && o.visible && !Array.isArray(o.material)) michi.push(o); }); });
    const by2 = new Map(); let mae2 = 0, ato2 = 0;
    michi.forEach(o => { const geo = o.geometry; if (Object.keys(geo.morphAttributes || {}).length || o.matrixWorld.determinant() < 0) return;
      const kagi = [o.material.uuid, o.castShadow, o.receiveShadow, !!geo.index, Object.keys(geo.attributes).sort().join(',')].join('|');
      (by2.get(kagi) || by2.set(kagi, []).get(kagi)).push(o); });
    by2.forEach(list => { mae2 += list.length; if (list.length < 2) { ato2++; return; }
      const all = mergeGeometries(list.map(o => { const c = o.geometry.clone(); c.applyMatrix4(o.matrixWorld); return c; }), false);
      if (!all) { ato2 += list.length; return; }
      const m = new THREE.Mesh(all, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; scene.add(m); ato2++;
      list.forEach(o => o.parent.remove(o)); });
    wrap.dataset.matomeMichi = mae2 + '→' + ato2;                                              // 確かめ用：道のマス・セメントなどの、まとめる前と後の部品の数
    // 同じ日「１と２を進めて」：ジオラマの地面の絵を貼った材質（芝生・セメント・アスファルト）の板は、絵の位置を街の中の位置（x・z）から決め直す
    //   （板ごとの 0〜1 のままだと、板の大きさで模様の大きさが変わる）。上で材質ごとにまとめた後なので、ここで 1 回だけ
    if (DIO.ok) { scene.updateMatrixWorld(true); const V = new THREE.Vector3();
      scene.traverse(o => { if (!o.isMesh || Array.isArray(o.material) || !o.material.userData.dioTex) return; const T = o.material.userData.dioTex, g = o.geometry, p = g.attributes.position;
        const uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); uv[i * 2] = V.x / T; uv[i * 2 + 1] = -V.z / T; }
        g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }); }
  }).catch(e => console.warn('[小学期の街] 建物をまとめられなかった（まとめないまま）', e));

  // ---- 子ども（盤面の紹介の最後に、スタートへ立たせる。今は幼稚園児の体のまま）----
  const KIDS = [];
  // ↓ 歩き方の決め（KID_MOVE から play まで）は、幼児期の街（machi3d.js）と同じ物を写した。数の由来は、あちらのコメント
  const KID_MOVE = 'Skip';
  const moveClip = K => { const n = K.actions && K.actions[KID_MOVE] ? KID_MOVE : 'Run'; wrap.dataset.kidMove = n; return n; };
  // 2026-12-11「スキップおかしいから、ちゃんと見えるようにして欲しい」：進む速さに足の動きが合っていなかった（1 マス 0.43 秒は、スキップの足の 3 倍より速い）。
  //   → 足の動きの速さを、実際に進む速さに合わせる（KID_NAT：動きを等倍で回した時に、足が滑らない速さ。公園のページの MOVE_SPEED に、街の子どもの倍率を掛けたもの）。
  //   → 1 マスにかける時間のほうは、双六の盤（board.html の WAIT.step3d）で、スキップに合う長さに延ばした。
  //   → 「CPU の番を速く」の時のように、スキップでは足が追いつかない速さ（KID_SKIP_MAX 倍より上）の時は、走りにする
  //   → はじめは公園のページの数（スキップ 1.7）をそのまま使ったが、街で測ると、着地している足が体の速さの半分ほどで前へ滑っていた（体 2.0 の時、つま先のいちばん遅い時で 0.9 前後）。
  //     着地している足が止まる速さを測り直して、スキップは 0.93 にした（動きを等倍で回した時。街の 1 秒あたり）
  const KID_NAT = { Skip: 0.78, Run: 2.4 }, /* SD の前の小学生の体：{ Skip: 1.12, Run: 4.35 }、KID_SKIP_MAX = 1.5。2026-12-27：SD は脚が短いので測り直した ／ 前（幼稚園児の体）：{ Skip: 0.93, Run: 2.8 * PS * KID_BIG }。2026-12-27：小学生は脚が長いので、足の速さを測り直した（dougu/ashi.mjs） */ KID_SKIP_MAX = 1.8, KID_RUN_MAX = 1.9, KID_HOLD = 0.4;
  // 2026-12-12「賽の目が５以上なら移動を走りに変えて」：盤が run を付けて step を呼んだ時（目が 5・6）は、スキップでなく走り（Run）。1 マスにかける時間は盤の WAIT.run3d（走りの足が滑らない速さに合わせた）
  function moveAnim(K, speed, run) {                   // speed：進む速さ（1 秒あたり）→ [動きの名前, 回す速さ]
    if (run && K.actions && K.actions.Run) { wrap.dataset.kidMove = 'Run'; return ['Run', Math.max(0.6, Math.min(KID_RUN_MAX, speed / KID_NAT.Run))]; }
    const n = moveClip(K), k = speed / KID_NAT[n];
    if (n === 'Skip' && k > KID_SKIP_MAX && K.actions.Run) { wrap.dataset.kidMove = 'Run'; return ['Run', Math.min(KID_RUN_MAX, speed / KID_NAT.Run)]; }
    return [n, Math.max(0.6, Math.min(n === 'Skip' ? KID_SKIP_MAX : KID_RUN_MAX, k))];
  }
  // 2026-12-12「マスを進むスキップなんだけど、もう少し跳ねさせることってできない？」→ 小・中・大の見本から「中で」：
  //   スキップの動きを測ると、体（腰）の上下は背の 6％ほど、いちばん高い時でも足は地面から背の 2％ほどしか浮いていなかった。
  //   → 脚や腕の振り方は変えずに、体が上がっている間だけ、モデルごと上へ持ち上げる（腰の高さが lo より上の分に合わせて足す。足が地面にある間は 0 なので、足は浮かない）。
  //   a：足す高さのもと（背の 10.5％。いちばん高い跳ねで、背の 14％ほど足される）／lo・hi：腰の高さ（動き 1 周の、いちばん低い所を 0・いちばん高い所を 1 とした時）の、足し始める所と、a だけ足す所
  const KID_HANE = { a: 0.105 * KID_H * KID_SE / 1.75, lo: 0.355, hi: 0.869 };
  function haneCurve(m, act) {                         // → いまの腰の高さから、足す高さを返す関数（腰の骨かスキップが無いモデルは null ＝ 足さない）
    const hips = m.getObjectByName('Hips'), tr = act && act.getClip().tracks.find(t => t.name === 'Hips.position'); if (!hips || !hips.parent || !tr) return null;
    hips.parent.updateWorldMatrix(true, false);        // 腰の骨の「上」の向き（モデルによって、骨の親が寝ていることがあるので、世界の上を骨の親の向きに直す）
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(hips.parent.getWorldQuaternion(new THREE.Quaternion()).invert()), v = tr.values; let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < v.length; i += 3) { const h = v[i] * up.x + v[i + 1] * up.y + v[i + 2] * up.z; lo = Math.min(lo, h); hi = Math.max(hi, h); }
    if (!(hi - lo > 1e-6)) return null;
    return () => { const p = hips.position, n = (p.x * up.x + p.y * up.y + p.z * up.z - lo) / (hi - lo), x = Math.max(0, (n - KID_HANE.lo) / (KID_HANE.hi - KID_HANE.lo)); return KID_HANE.a * x * x / (x + 0.3) * 1.3; };   // 足し始めは、ゆるやかに（急に持ち上がらないように）
  }
  function play(K, name, scale = 1) {
    if (!K.actions) return;
    const next = K.actions[name] || K.actions.Idle; if (!next) return;
    next.timeScale = scale; if (K.cur === next) return;
    next.reset(); next.enabled = true; next.setEffectiveWeight(1); next.play();
    if (K.cur) K.cur.crossFadeTo(next, 0.15, false);
    K.cur = next;
  }
  // 道（盤から「どの道の何マス目か」で呼ばれる）。michi：'L' 遠回り／'R' 近道／null まだ選んでいない。pos：スタートを 0 とした、その道での番号（踏切の所は数えない）
  const KEIRO = Object.fromEntries(['L', 'R'].map(id => [id, [...MICHI.S.c, ...MICHI[id].c, ...MICHI.M.c]])), KEIRO_MASU = Object.fromEntries(['L', 'R'].map(id => [id, KEIRO[id].filter(c => !c.toori)]));
  const cellAt = (michi, pos) => { const r = KEIRO_MASU[michi || 'L']; return r[Math.max(0, Math.min(r.length - 1, pos))]; };
  const cellOf = k => cellAt(k.michi, k.pos);
  // 足もとの高さ：平らな所はマスの高さ、跨線橋の坂は傾きのとおり、踏切は線路の分だけ高い。a・b：いま歩いている 2 つのマス（近い方で決める。跨線橋の下と上を取りちがえないように）
  const sakaMuki = new Map(); Object.values(MICHI).forEach(g => g.c.forEach((c, i) => { if (c.h > 0 && c.h < 1) { const a = g.c[i - 1] || c, b = g.c[i + 1] || c; sakaMuki.set(c, Math.sign((b.h - a.h) * (b.x - a.x))); } }));   // 坂は、どれも左右の向き
  const yukaY = (x, z, a, b) => { const c = !b || Math.hypot(x - a.pos.x, z - a.pos.z) <= Math.hypot(x - b.pos.x, z - b.pos.z) ? a : b;
    if (sakaMuki.has(c)) return c.pos.y + sakaMuki.get(c) * (x - c.pos.x) * HASHI / (2 * SP);
    return c.pos.y + (c.toori ? 0.1 * Math.max(0, Math.min(1, (SP / 2 - Math.abs(x - c.pos.x)) / 0.3)) : 0); };
  // 前（2026-12-27 まで）：const standPos = (c, i) => { const x = c.pos.x + SLOT[i][0], z = c.pos.z + SLOT[i][1]; …
  // 2026-12-27：SD は頭が大きく、4 人が同じマスに集まると奥の子が隠れた → 幼児期の街と同じく、カメラから見て、左から 1P・2P・3P・4P、手前と奥に互い違いに立つ（TACHI：カメラから見て［右へ, 手前へ］）
  const TACHI = [[-0.75, 0.45], [-0.25, -0.45], [0.25, 0.45], [0.75, -0.45]];
  const tachi = (c, i) => { const y = c.yaw + (CAM.hantai.has(c) ? -CAM.mawari : CAM.mawari) + Math.PI, bx = Math.sin(y), bz = Math.cos(y), [m, t] = TACHI[i]; return [bz * m + bx * t, -bx * m + bz * t]; };
  const standPos = (c, i) => { const [tx, tz] = tachi(c, i), x = c.pos.x + tx, z = c.pos.z + tz; return new THREE.Vector3(x, yukaY(x, z, c) + 0.06, z); };
  // 番の子の足もとの輪（幼児期の街と同じ）
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 40), new THREE.MeshBasicMaterial({ color: '#2f6fd0', transparent: true, opacity: 0.85, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.visible = false; ring.renderOrder = 2; { const g = new THREE.Group(); g.add(ring); scene.add(g); }   // 入れ物に入れる：街にじかに置いた部品は、下の「まとめる」の対象になるため
  // 子どもを隠している建物を透かす。敷地の箱（木や駐車場も入る）だけで決めると、空いた所まで透けるので、箱に当たった時だけ、中の形に当たるかを調べる。0.12 秒に 1 回
  const BUILDS = [], SEE = { op: 0.22, heights: [0.15, 0.7, 1.2].map(h => h * KID_K), t: 0 }, seeRay = new THREE.Raycaster(), seeTo = new THREE.Vector3(), seeDir = new THREE.Vector3(), seeHit = new THREE.Vector3();
  function seeYoui() {                                   // 建物をまとめ終えてから：材質を建物ごとに分ける（絵は共有のまま）
    const irete = (g, key) => { const mats = new Map(), kata = []; g.updateMatrixWorld(true);
      g.traverse(o => { if (!o.isMesh || !o.visible) return; const wakeru = m => mats.get(m) || mats.set(m, Object.assign(m.clone(), { userData: { ...m.userData, sukeru: m.transparent, op0: m.opacity } })).get(m);
        o.material = Array.isArray(o.material) ? o.material.map(wakeru) : wakeru(o.material); kata.push(o); });
      if (kata.length) BUILDS.push({ key, box: new THREE.Box3().setFromObject(g), kata, mats: [...mats.values()], op: 1, hide: false }); };
    TATE.forEach(t => irete(t.g, t.key)); if (KOSEN) irete(KOSEN.g, 'kosen');
    wrap.dataset.see = BUILDS.length;
  }
  function seeTick(dt) {
    if (!BUILDS.length) return;
    SEE.t -= dt;
    if (SEE.t <= 0) { SEE.t = 0.12; BUILDS.forEach(B => { B.hide = false; B.nokori = Math.max(0, (B.nokori || 0) - 0.12); });
      if (!TOUR.on && VIEW.mix < 0.5 && !(NORI && NORI.UE2.w > 0.2)) KIDS.forEach(K => SEE.heights.forEach(h => {
        seeTo.copy(K.root.position); seeTo.y += h; seeDir.copy(seeTo).sub(cam.position); const len = seeDir.length(); seeRay.set(cam.position, seeDir.divideScalar(len)); seeRay.far = len - 0.05; seeRay.camera = cam;
        BUILDS.forEach(B => { if (!B.hide && (B.box.containsPoint(cam.position) || (seeRay.ray.intersectBox(B.box, seeHit) && seeHit.distanceTo(cam.position) < len)) && seeRay.intersectObjects(B.kata, false).length) { B.hide = true; B.nokori = 0.8; } }); })); }   // nokori：手すりのように細かく当たったり外れたりする物が、ちらつかないよう、外れてから 0.8 秒は透かしたままにする
    BUILDS.forEach(B => { const want = B.hide || B.nokori > 0 ? SEE.op : 1; if (B.op === want) return;
      B.op += (want - B.op) * Math.min(1, dt * 10); if (Math.abs(B.op - want) < 0.01) B.op = want;
      const thin = B.op < 1; B.mats.forEach(m => { const t = thin || !!m.userData.sukeru; m.opacity = B.op * m.userData.op0; if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; } m.depthWrite = !t; }); });
  }
  function nameTag(k, i) {
    const tex = textTex(256, 72, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.94)'; rrect(g, 3, 3, w - 6, h - 6, 30); g.fill(); g.lineWidth = 6; g.strokeStyle = k.color; g.stroke();
      g.fillStyle = k.color; g.beginPath(); g.arc(38, h / 2, 17, 0, 7); g.fill(); g.fillStyle = '#1c1f26'; g.font = `700 36px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(`${i + 1}P ${k.name}`, 64, h / 2 + 2, w - 78); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.scale.set(0.96, 0.27, 1); s.position.y = 1.3 * KID_K + KID_NOBI; s.renderOrder = 10; return s;
  }
  // 娘のモデルを 1 人分読む（2026-12-26：変身でも使うので、makeKids の中から出した。中身は同じ）。読めない時は null。tex：色の絵が届いたら済む
  // 小学期の絵は部品がとても細かく、遠くで絵が縮むと隣の部品の白が混ざって、黒い髪（お嬢様・秀才）に白い点々が出た。縮め方を 2 段弱めて、混ざらないようにする（2026-12-27）
  const KID_KUKKIRI = x => { x.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n diffuseColor *= texture2D(map, vMapUv, -2.0);\n#endif'); }; x.customProgramCacheKey = () => 'kid-kukkiri'; };
  const KID_YOMI = {}, kidYomu = (genre, i) => KID_YOMI[genre + i] ||= new Promise(res => {
      const K = {}, src = KID_SRC[genre]; if (!src) return res(null);
      new GLTFLoader().load(CDN + src[0] + '.zip', gltf => {   // 大きさの合わせ方・材質の直しは、幼児期の街と同じ
        const m = gltf.scene, gbox = new THREE.Box3(); let neckY = null;
        m.traverse(o => { if (o.isMesh && /^Icosphere/.test(o.name)) o.visible = false; else if (o.isMesh) { o.geometry.computeBoundingBox(); gbox.union(o.geometry.boundingBox); o.castShadow = true; o.frustumCulled = false; } });
        m.traverse(o => { if (!o.isSkinnedMesh || neckY !== null || /^Icosphere/.test(o.name)) return; const b = o.skeleton.bones.findIndex(x => x.name === 'neck'); if (b >= 0) neckY = o.skeleton.boneInverses[b].clone().invert().elements[13]; });
        const sc = KID_M;   // 前：((neckY !== null && neckY - gbox.min.y > 0.1) ? 0.438 / (neckY - gbox.min.y) : 1 / (gbox.max.y - gbox.min.y)) * (KID_ADJ[genre] || 1) * KID_H（2026-12-27。理由は KID_M の所）
        m.scale.setScalar(sc); m.position.y = -gbox.min.y * sc;
        m.traverse(o => { if (o.isMesh && !/^Icosphere/.test(o.name)) [].concat(o.material).forEach(x => { x.metalness = 0; x.roughness = 1; x.metalnessMap = null; x.roughnessMap = null; x.emissiveMap = null; x.emissive.setRGB(0, 0, 0); KID_KUKKIRI(x); x.needsUpdate = true; }); });
        K.tex = new Promise(ok => new THREE.TextureLoader().load(CDN + src[1][i] + '.jpg', t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.traverse(o => { if (o.isMesh && !/^Icosphere/.test(o.name)) [].concat(o.material).forEach(x => { x.map = t; x.needsUpdate = true; }); }); ok(); }, undefined, ok));
        K.mixer = new THREE.AnimationMixer(m); K.idle = gltf.animations.find(c => c.name === 'Idle');
        if (ASOBU) { K.actions = {}; gltf.animations.forEach(c => { K.actions[c.name] = K.mixer.clipAction(c); }); K.baseY = m.position.y; K.hane = 0; K.haneOf = haneCurve(m, K.actions.Skip); }   // 盤：歩く・走る・手を振る（2026-12-23）
        K.model = m; res(K);
      }, undefined, () => { delete KID_YOMI[genre + i]; res(null); });
  });
  function kidNoseru(K, D) {                            // 読んだモデルを、その子に載せる（前のモデルか駒は外す）
    if (K.model) { K.mixer.stopAllAction(); K.root.remove(K.model); } if (K.pawn) { K.root.remove(K.pawn); K.pawn = null; }
    Object.assign(K, { mixer: D.mixer, actions: D.actions, baseY: D.baseY, hane: 0, haneOf: D.haneOf, model: D.model, cur: null }); K.root.add(D.model);
  }
  function makeKids() {
    S.kids.forEach((k, i) => {
      // 前：const root = new THREE.Group(), K = { root, yaw: 0 };（2026-12-23：盤で歩くための入れ物を足した）
      const root = new THREE.Group(), K = { root, yaw: 0, queue: [], cell: START, move: null };
      const pawn = K.pawn = new THREE.Group();                  // モデルが読めるまでの駒
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.5, 16), mat(k.color)); body.position.y = 0.25; body.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), mat(k.color)); head.position.y = 0.62; head.castShadow = true; pawn.add(body, head); root.add(pawn);
      root.add(K.tag = nameTag(k, i)); root.position.copy(standPos(START, i)); scene.add(root); KIDS.push(K);
      kidYomu(k.genre, i).then(D => { if (D && !K.model) { kidNoseru(K, D); if (ASOBU) play(K, K.queue.length ? moveClip(K) : 'Idle'); else if (D.idle) K.mixer.clipAction(D.idle).play(); } });   // 読めない時は駒のまま
    });
  }

  // ---- 盤面の紹介（幼児期の街と同じ流れ：ゴール → 道をさかのぼって飛ぶ → スタートに立つ子どもたちへ寄る → 紹介の前のカメラへもどる）----
  //   2026-12-28「なぞるのは１ルートでいい」：ゴール → 合流 → 近道（踏切）→ 分かれ道 → スタート の 1 本だけ。↓ は 2 本だった時の説明
  //   分かれ道があるので、飛ぶ道は 2 本：① ゴール → 合流 → 遠回り（跨線橋）→ 分かれ道　② 合流（ここへ切り替える）→ 近道（踏切）→ 分かれ道 → スタート。
  //   TOUR_T.haya：飛ぶ速さ（1 秒に進む長さ。道が長いので、幼児期の街（約 10）より少し速い）。ほかの数・カメラの決めは、幼児期の街と同じ
  const TOUR_T = { hairu: 0.9, zen: 1.8, goal: 1.4, haya: 14, ma: 0.9, yoru: 1.4, up: 1.8, modoru: 1.4 }, TOUR_CAM = { h: 14, back: 12, fwd: 1.5, furi: 0.6, mado: 4 }, TOUR_UP = { y: 1.0 + KID_NOBI / 2, dist: 5.3 + KID_NOBI, h: 1.5 }, MAWARI = 150 * Math.PI / 180;
  const TOUR = { on: false, dan: '', t: 0, k: 0, k0: 1, sq: -1, kao: false, short: false, cb: null, res: null, pos: new THREE.Vector3(), at: new THREE.Vector3(), mp: new THREE.Vector3(), ma: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3() };
  const rev = id => MICHI[id].c.slice().reverse();
  // const LEGS = [[...rev('M'), ...rev('L'), WAKARE], [MICHI.M.c[0], ...rev('R'), ...rev('S')]].map(…   ← 2 本だった時
  const LEGS = [[...rev('M'), ...rev('R'), ...rev('S')]].map(c => ({ c, len: (c.length - 1) * SP }));   // 飛ぶ道（ゴールの側から）
  LEGS.forEach((L, n) => { L.T = L.len / TOUR_T.haya; L.ma = n < LEGS.length - 1 ? TOUR_T.ma : 0; });   // T：飛ぶ長さ（秒）／ma：飛び終えて止まる長さ（1 本目の終わり＝分かれ道で、少し止まってから 2 本目へ切り替える）
  // 通りかかった時に出す字（マスの数は、スタートを入れない数。幼児期の「ゴールまで 30 マス」と同じ数え方）
  const nMasu = id => MICHI[id].c.filter(c => !c.toori).length,   /* 通り道（踏切の所）は、数えない */ CHIKA = nMasu('S') + nMasu('R') + nMasu('M') - 1, TOO = nMasu('S') + nMasu('L') + nMasu('M') - 1;
  const JI = ['ゴール（駅前）', `遠回り　${nMasu('L')} マス（跨線橋を渡る道）`, '跨線橋', '分かれ道', `近道　${nMasu('R')} マス（踏切を渡る道）`, '踏切', '分かれ道', 'スタート'];
  const koko = (x, z) => c => c.x === x && c.z === z;
  const MARK = [[[koko(GOAL.x, GOAL.z), 0], [koko(MICHI.M.c[0].x, MICHI.M.c[0].z), 4], [koko(...FUMIKIRI), 5], [c => c === START, 7]]];   // 2 本目の分かれ道では、字を替えない（はじめは替えていて、「踏切」が 0.3 秒で消えた）   // 飛ぶ道ごとに、[どのマスで, JI の何番目を出すか]
  const legPoint = (L, s, out) => { const x = Math.max(0, Math.min(L.c.length - 1 - 1e-6, s / SP)), i = Math.floor(x); return out.copy(L.c[i].pos).lerp(L.c[i + 1].pos, x - i); };
  function tourFly(L, u, pos, at) {                    // 飛ぶ道 L の u（0＝ゴールの側〜1）の所を見るカメラ。手前（南）を向いたまま、進む方へ首を振る
    const s = u * L.len, c = legPoint(L, s, TOUR.c), a = legPoint(L, s - TOUR_CAM.mado, TOUR.a), b = legPoint(L, s + TOUR_CAM.mado, TOUR.b);
    const dx = (b.x - a.x) / Math.max(1e-6, Math.hypot(b.x - a.x, b.z - a.z)), yaw = TOUR_CAM.furi * dx, fx = Math.sin(yaw), fz = Math.cos(yaw);
    at.set(c.x + fx * TOUR_CAM.fwd, c.y + 0.5, c.z + fz * TOUR_CAM.fwd); pos.set(at.x - fx * TOUR_CAM.back, at.y + TOUR_CAM.h, at.z - fz * TOUR_CAM.back);
  }
  function tourUp(pos, at) {                           // スタートに立つ子どもたちへ寄ったカメラ（進む向きの、ななめ前から）
    const c = TOUR.c.set(0, 0, 0); if (KIDS.length) { KIDS.forEach(K => c.add(K.root.position)); c.multiplyScalar(1 / KIDS.length); } else c.copy(START.pos);
    const yaw = START.yaw + MAWARI, bx = Math.sin(yaw), bz = Math.cos(yaw);
    at.set(c.x, TOUR_UP.y, c.z); pos.set(at.x - bx * TOUR_UP.dist, at.y + TOUR_UP.h, at.z - bz * TOUR_UP.dist);
  }
  const ALL_POS = new THREE.Vector3(MID.x, 96, MID.z + 8), ALL_AT = new THREE.Vector3(MID.x, 0, MID.z);   // 街の全体（短い版で見せる）
  const tourEnd = () => { TOUR.on = false; TOUR.k = 0; TOUR.dan = ''; TOUR.kao = false; if (!ASOBU) KIDS.forEach(K => { K.root.visible = false; }); LABELS.forEach(s => { s.visible = true; });
    if (TOUR.fp && !ASOBU) { cam.position.copy(TOUR.fp); FREE.target.copy(TOUR.fa); FREE.enabled = true; FREE.update(); }
    const r = TOUR.res; TOUR.res = null; if (TOUR.cb) TOUR.cb('owari', -1); if (r) r(); };
  function tourTick(dt) {
    const T = TOUR_T, sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const ez = (x, a = 0.12) => { const v = 1 / (1 - a); return x < a ? v * x * x / (2 * a) : x > 1 - a ? 1 - v * (1 - x) * (1 - x) / (2 * a) : v * (x - a / 2); };
    const dan = d => { if (TOUR.dan !== d) { TOUR.dan = d; if (TOUR.cb) TOUR.cb(d, TOUR.sq); } };
    const masu = sq => { if (sq !== TOUR.sq) { TOUR.sq = sq; if (TOUR.cb) TOUR.cb('masu', sq); } };
    TOUR.t += dt;
    if (TOUR.dan === 'modoru') { TOUR.k = TOUR.k0 * (1 - sm(TOUR.t / T.modoru)); if (TOUR.t >= T.modoru) tourEnd(); return; }
    let t = TOUR.t;
    if (TOUR.short) { TOUR.k = sm(t / T.hairu); if (t < T.zen) { dan('zen'); TOUR.pos.copy(ALL_POS); TOUR.at.copy(ALL_AT); return; } TOUR.k0 = TOUR.k; TOUR.t = 0; dan('modoru'); return; }
    TOUR.k = 1;
    if (t < T.goal) { tourFly(LEGS[0], 0, TOUR.pos, TOUR.at); dan('goal'); masu(0); return; }
    t -= T.goal;
    for (let n = 0; n < LEGS.length; n++) { const L = LEGS[n];
      if (t < L.T + L.ma) { const u = ez(Math.min(1, t / L.T)), c = L.c[Math.round(u * (L.c.length - 1))]; tourFly(L, u, TOUR.pos, TOUR.at); dan('tobu' + (n + 1)); const m = MARK[n].find(([f]) => f(c)); if (m) masu(m[1]); return; }
      t -= L.T + L.ma; }
    const last = LEGS[LEGS.length - 1];
    if (t < T.yoru + T.up) { TOUR.kao = true; tourFly(last, 1, TOUR.pos, TOUR.at); tourUp(TOUR.mp, TOUR.ma); const k = sm(t / T.yoru); TOUR.pos.lerp(TOUR.mp, k); TOUR.at.lerp(TOUR.ma, k); masu(JI.length - 1); dan(t < T.yoru ? 'yoru' : 'up'); return; }
    TOUR.k0 = 1; TOUR.t = 0; TOUR.kao = false; dan('modoru');
  }

  // ---- 手で動かすカメラ（幼児期の街のマップと同じ動かし方）----
  const HOME = { naname: { pos: [MID.x, 42, MID.z + 50], at: [MID.x, 0, MID.z - 1] }, ue: { pos: [MID.x, 100, MID.z + 0.01], at: [MID.x, 0, MID.z] },
                 fumikiri: { pos: [FUMIKIRI[0] * SP - 10, 7, 11], at: [FUMIKIRI[0] * SP - 1, 0, -1] } };   // fumikiri：踏切を、分かれ道の側から見る（踏切の演出を見る時）
  const LIM = { near: 3.5, far: 150, x: [-10, 58], z: [-48, 12] };
  let freeGoal = null;
  const FREE = new OrbitControls(cam, renderer.domElement);
  FREE.enableDamping = true; FREE.dampingFactor = 0.14; FREE.maxPolarAngle = 1.45; FREE.minDistance = LIM.near; FREE.maxDistance = LIM.far; FREE.screenSpacePanning = false;
  FREE.addEventListener('start', () => { freeGoal = null; });
  FREE.addEventListener('change', () => { const t = FREE.target, x = Math.max(LIM.x[0], Math.min(LIM.x[1], t.x)), z = Math.max(LIM.z[0], Math.min(LIM.z[1], t.z));
    if (x !== t.x || z !== t.z || t.y !== 0) { cam.position.x += x - t.x; cam.position.z += z - t.z; t.set(x, 0, z); } });
  const now = () => freeGoal || { pos: cam.position.clone(), at: FREE.target.clone() };

  // ---- 盤とのやりとり（2026-12-23）。カメラの決め・ゴールした子へ寄る動きは、幼児期の街（machi3d.js の CAM・VIEW・ZOOM）と同じ。ちがうのは、跨線橋の上では、見る高さも一緒に上がること ----
  const CAM = { near: [0, 5.6, 8.8], fwd: 1.2, mawari: MAWARI, turn: 2.6, hantai: new Set([MICHI.R.c[0]]) }, VIEW = { mode: 'near', yaw: START.yaw, mawari: MAWARI,   /* hantai：カメラを反対の側に置くマス。踏切の前は、いつもの側だと警報機の柱が顔に重なる */ mix: 0, c: null, first: true, pos: new THREE.Vector3(), at: new THREE.Vector3(), all: new THREE.Vector3() };
  const ZOOM = { i: -1, want: 0, k: 0 }, ZOOM_Y = 1.15 + KID_NOBI, ZOOM_IN = 900, ZOOM_OUT = 900, ZOOM_NEAR = [0, 0.15, 2.15] /* 前：2.0（SD は頭とリボンが大きいので、少しだけ離す。2026-12-27） */, ZOOM_HEN = [0, 0.7, 5.2 + KID_NOBI], ZOOM_HEN_Y = 0.62 + KID_NOBI / 2;   // HEN：変身の時の寄り（幼児期の街と同じ。2026-12-26）
  // ---- カードの動き（2026-12-25「小学期の盤にも売り場と菌と病気を入れて」。中学期の盤 machi3d_chuu_ban.js の写し）----
  const matte = t => new Promise(ok => setTimeout(ok, t)), nameraka = r => r * r * (3 - 2 * r);
  // 寄り道：来た道を歩いて戻る（踏切の所も通る。電車が動いている間は待つ）
  async function modoru(i, michi, from, to) {
    const K = KIDS[i], r = KEIRO[michi || 'L'], a = r.indexOf(cellAt(michi, from)), b = r.indexOf(cellAt(michi, to)), t0 = performance.now(); if (!K || a <= b) return;
    while (FUMI.dan && wrap.clientWidth && performance.now() - t0 < 15000) await matte(100);
    K.ushiro = true; for (let j = a; j > b; j--) K.queue.push({ p: standPos(r[j - 1], i), a: r[j], b: r[j - 1], ms: 480, more: j - 1 > b, run: false }); K.cell = r[b];
    const o = performance.now() + 480 * (a - b) + 2500; while (K.queue.length && wrap.clientWidth && performance.now() < o) await matte(50);
    if (K.queue.length) { K.queue.length = 0; K.move = null; K.root.position.copy(standPos(K.cell, i)); play(K, 'Idle'); } K.ushiro = false;
  }
  // 全員シャッフル：街の全体を見せて、子どもたちが空でぐるっと回り、新しい場所へ下りる。盤が居場所を替えた後に呼ぶ。I：動く子の番号
  async function mazeru(I) {
    const mae = VIEW.mode, T = 2600, c = new THREE.Vector3(), L = I.map(i => { const K = KIDS[i], a = K.root.position.clone(), cell = cellOf(S.kids[i]); c.add(a); return { K, i, a, cell, b: standPos(cell, i) }; }); c.multiplyScalar(1 / L.length); L.forEach(({ K }) => { K.hakobu = () => {}; }); VIEW.mode = 'all'; await matte(1000);
    const t0 = performance.now(); L.forEach(({ K, a, b }, n) => { play(K, 'Wave'); K.hakobu = now => { const x = Math.min(1, (now - t0) / T), e = nameraka(x), h = Math.sin(Math.PI * x), g = Math.PI * 2 * e, r = 1 - 0.55 * h, px = (a.x + (b.x - a.x) * e - c.x) * r, pz = (a.z + (b.z - a.z) * e - c.z) * r;
      K.root.position.set(c.x + px * Math.cos(g) - pz * Math.sin(g), a.y + (b.y - a.y) * e + h * (9 + n * 1.6), c.z + px * Math.sin(g) + pz * Math.cos(g)); K.ooki = nameraka(Math.max(0, Math.min(1, (now - t0) / 350, 1 - (now - t0 - T - 500) / 800))); K.root.scale.setScalar(1 + 8 * K.ooki); K.yaw = x < 1 ? now / 220 + n : camYaw + Math.PI; }; });   // 街の全体では小さくて見えないので、下りてカメラが寄るまで、大きくしておく
    await matte(T + 400); VIEW.mode = mae; await matte(950); L.forEach(({ K, i, cell }) => { K.hakobu = null; K.ooki = 0; K.root.scale.setScalar(1); K.cell = cell; K.root.position.copy(standPos(cell, i)); play(K, 'Idle'); }); await matte(400);
  }
  const KIN3 = ASOBU && window.KIN && KIN.poly ? KIN.poly(THREE) : null;   // ポリゴンの菌（kin.js。2026-12-28）
  // 名札の上に出す、カードの印
  function shirushi(K, L) {
    const key = L.map(a => a[0]).join(); if (K.mkKey === key) return; K.mkKey = key; if (K.mk) { K.root.remove(K.mk); K.mk.material.map.dispose(); K.mk.material.dispose(); K.mk = null; } if (!L.length) return;
    const haba = L.map(KIN.haba), H = KIN.TAKASA(L), w = haba.reduce((a, b) => a + b + 8, -8), tex = textTex(w, H, g => { let x = 0; L.forEach((a, n) => { KIN.kaku(g, rrect, FONT, a, x, H); x += haba[n] + 8; }); });   // 絵は kin.js（2026-12-28 菌をアイコンに）
    K.mk = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); K.mk.renderOrder = 10; K.mk.userData = { w: w * 0.00375, h: H * 0.00375 }; K.root.add(K.mk);
  }
  // ---- 乗り物カードと、ぴったり（2026-12-26「OK、小学期の盤にもつないで」。中学期の盤 machi3d_chuu_ban.js の写し。乗り物の動きは norimono_ugoki.js）----
  //   ちがう所：道は 1 マス 2.6 の直角の道なので、角を丸めて走る（KADO）／踏切の手前で止まるのは、盤（saki）が決める／タクシーは無い（中学期から）
  const NORI = !ASOBU ? null : (() => {
  const V = () => new THREE.Vector3(), UE = new THREE.Vector3(0, 1, 0), FONT = '"Yu Gothic UI","Meiryo",sans-serif', hashira = nameraka;
  const UE2 = { w: 0, want: 0, yaw: Math.PI, pos: V(), q: new THREE.Quaternion() }; let UG = null, ERABU = null, YOKE = null;
  const KO = new THREE.Group(); scene.add(KO);
  const basho = o => { const c = cellAt(o.michi, o.pos); return { x: c.pos.x, y: c.pos.y + 0.09, z: c.pos.z, r: 1 }; };
  const yomuJs = src => new Promise(ok => { const s = document.createElement('script'); s.src = src; s.onload = s.onerror = ok; document.body.appendChild(s); });
  const norimonoYomu = () => (norimonoYomu.p ||= (async () => { await Promise.all([window.NORIMONO_UGOKI || yomuJs('norimono_ugoki.js'), window.MACHI_NORIMONO_GLB || yomuJs('machi_norimono_data.js')]); UG = window.NORIMONO_UGOKI({ THREE, GLTFLoader, oku: KO }); await UG.yomu(); return UG; })().catch(e => { console.error(e); return null; }));
  // 道すじ：from マス目の立ち位置から、マスの真ん中を通って、to マス目の立ち位置まで
  const KADO = 1.1, KIZAMI = 0.2;                        // KADO：角の手前・先を、この長さずつ丸める
  function michisuji(michi, i, from, to) {
    const r = KEIRO[michi || 'L'], a = r.indexOf(cellAt(michi, from)), b = r.indexOf(cellAt(michi, to)), L = (b - a) * SP, n = Math.max(2, Math.round(L / KIZAMI));
    const sen = s => { const x = Math.max(0, Math.min(b - a, s / SP)), j = Math.min(b - a - 1, Math.floor(x)); return { x: r[a + j].pos.x + (r[a + j + 1].pos.x - r[a + j].pos.x) * (x - j), z: r[a + j].pos.z + (r[a + j + 1].pos.z - r[a + j].pos.z) * (x - j), A: r[a + j], B: r[a + j + 1] }; };
    const P = []; for (let k = 0; k <= n; k++) { const s = L * k / n, q = sen(s), h = Math.min(KADO, s, L - s); let x = 0, z = 0; for (let m = -4; m <= 4; m++) { const p = sen(s + h * m / 4); x += p.x / 9; z += p.z / 9; }
      const w = hashira(Math.max(0, 1 - Math.min(s, L - s) / 2.4)); const [tx, tz] = tachi(s < L / 2 ? r[a] : r[b], i); x += tx * w; z += tz * w; P.push(new THREE.Vector3(x, yukaY(x, z, q.A, q.B) + 0.06, z)); }
    const l = [0]; for (let j = 1; j < P.length; j++) l.push(l[j - 1] + P[j].distanceTo(P[j - 1])); const all = l[l.length - 1];
    const ten = (s, out) => { if (s <= 0 || s >= all) { const e = s <= 0 ? 0 : P.length - 1, d = s <= 0 ? P[1].clone().sub(P[0]) : P[e].clone().sub(P[e - 1]); return out.copy(P[e]).addScaledVector(d.normalize(), s <= 0 ? s : s - all); } let p = 0, q = l.length - 1; while (q - p > 1) { const c = (p + q) >> 1; if (l[c] <= s) p = c; else q = c; } return out.copy(P[p]).lerp(P[q], (s - l[p]) / (l[q] - l[p] || 1)); };
    const v0 = V(), v1 = V();
    return { L: all, at(s) { ten(s - 0.45, v0); ten(s + 0.45, v1); const dx = v1.x - v0.x, dy = v1.y - v0.y, dz = v1.z - v0.z; return { p: ten(s, V()), yaw: Math.atan2(dx, dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; } };
  }
  // 乗り物が通る間、道に立っている子は、横へよけて、通り過ぎたら戻る
  function yokeTick(dt) {
    KIDS.forEach((K, j) => { if (K.noru || K.hakobu || K.queue.length || (!YOKE && !K.yoke)) return; const YH = standPos(K.cell, j), y = K.yoke ||= { x: 0, z: 0 }; let wx = 0, wz = 0;
      if (YOKE && j !== YOKE.i) for (let d = -1.2; d <= 1.2 + YOKE.v * 0.4; d += 0.25) { const q = YOKE.R.at(YOKE.s + d), dx = YH.x - q.p.x, dz = YH.z - q.p.z; if (Math.abs(q.p.y - YH.y) > 1.2 || dx * dx + dz * dz > 1.4) continue; const nx = Math.cos(q.yaw), nz = -Math.sin(q.yaw), yoko = dx * nx + dz * nz, soto = YOKE.haba + 0.35 - Math.abs(yoko); if (soto > Math.hypot(wx, wz)) { const g = yoko < 0 ? -1 : 1; wx = nx * g * soto; wz = nz * g * soto; } }
      const mx = wx - y.x, mz = wz - y.z, m = Math.hypot(mx, mz), k = Math.min(1, dt * 9); y.x += mx * k; y.z += mz * k; if (K.actions) { if (m > 0.12) play(K, 'Run', 1.3); else if (K.cur === K.actions.Run) play(K, 'Idle'); }
      K.root.position.set(YH.x + y.x, YH.y, YH.z + y.z); if (!YOKE && m < 0.01) { K.yoke = null; K.root.position.copy(YH); } });
  }
  // 行けるマスに重ねる札：マスの印と、何マス先か。いちばん手前に描く
  function iroFuda(o, k, e) { const c = document.createElement('canvas'), g = c.getContext('2d'), t = new THREE.CanvasTexture(c); c.width = c.height = 192; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const kaku = im => { g.clearRect(0, 0, 192, 192); g.save(); g.beginPath(); g.arc(96, 96, 84, 0, 7); g.fillStyle = '#fff'; g.fill(); g.clip(); if (im) g.drawImage(im, 12, 12, 168, 168); g.restore(); g.lineWidth = 12; g.strokeStyle = k.color; g.beginPath(); g.arc(96, 96, 86, 0, 7); g.stroke();
      g.beginPath(); g.arc(142, 142, 44, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 7; g.stroke(); g.fillStyle = '#1c1f26'; g.font = `700 ${o.n > 9 ? 50 : 60}px "Segoe UI",${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.n, 142, 146); t.needsUpdate = true; };
    kaku(null); const src = e(o.q); if (src) { const im = new Image(); im.onload = () => kaku(im); im.src = src; } return t; }
  // 暗い幕：画面いっぱいの黒い幕に、選べるマスと、自分の居る所だけ、丸い穴を開ける
  const ANA = 32, KURAI = 0.5; let MAKU = null;
  function makuDasu(P) {                                  // P：明るく残す所 { x, y, z, r }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uK: { value: 0 }, uA: { value: 1 }, uN: { value: Math.min(ANA, P.length) }, uP: { value: Array.from({ length: ANA }, () => new THREE.Vector3()) } },
      vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 v;uniform float uK,uA;uniform int uN;uniform vec3 uP[${ANA}];void main(){float a=1.;for(int i=0;i<${ANA};i++){if(i>=uN)break;vec2 d=(v-uP[i].xy)*vec2(uA,1.);a=min(a,smoothstep(uP[i].z,uP[i].z*1.16,length(d)));}gl_FragColor=vec4(.04,.06,.14,a*uK);}` }));
    m.frustumCulled = false; m.renderOrder = 15; scene.add(m); return { m, P: P.slice(0, ANA) };
  }
  function makuTick() { const U3 = MAKU.m.material.uniforms, p = V(), q = V(), yoko = V().set(1, 0, 0).applyQuaternion(cam.quaternion); cam.updateMatrixWorld(); U3.uA.value = cam.aspect; U3.uK.value = KURAI * UE2.w;
    MAKU.P.forEach((a, n) => { p.set(a.x, a.y, a.z); q.copy(p).addScaledVector(yoko, a.r).project(cam); p.project(cam); U3.uP.value[n].set(p.x, p.y, Math.hypot((q.x - p.x) * cam.aspect, q.y - p.y)); });
    if (!ERABU && UE2.w === 0) { scene.remove(MAKU.m); MAKU.m.geometry.dispose(); MAKU.m.material.dispose(); MAKU = null; } }
  function erabu(i, L, opt) {
    const k = S.kids[i], K = KIDS[i], el = renderer.domElement, $id = x => document.getElementById(x), ookisa = opt.kurai ? 1.9 : 2.3, B = L.map(o => { const b = basho(o), m = new THREE.Mesh(new THREE.PlaneGeometry(b.r * ookisa, b.r * ookisa).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: iroFuda(o, k, opt.e), transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); m.position.set(b.x, b.y + 0.05, b.z); m.renderOrder = 20;
      if (opt.kurai) { const z = b.r * ookisa / 192, g = new THREE.CircleGeometry(47.5 * z, 32), u = g.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, (94.5 + 95 * u.getX(j)) / 192, (2.5 + 95 * u.getY(j)) / 192); const kazu = new THREE.Mesh(g.rotateX(-Math.PI / 2), m.material); kazu.position.set(46 * z, 0, 46 * z); kazu.renderOrder = 25; m.add(kazu); }   // 何マス先かの数字：隣のマスの印に隠れないように、もう一度いちばん手前に描く
      scene.add(m); return { o, b, m }; });
    // カメラ：居るマスと、行けるマスが、上下の帯をよけて全部入る高さ
    //   画面の上になる向きは、奥（−z）か、右（+x。縦長の画面で、横に長い範囲を大きく見せる）の、低くて済む方
    const pts = B.map(a => a.b).concat({ x: K.root.position.x, z: K.root.position.z }), tv = Math.tan(cam.fov * Math.PI / 360), h = wrap.clientHeight, ue = 74 / h, sita = (wrap.clientWidth < 600 ? 120 : 84) / h;
    const muki = [[0, -1], [1, 0]].map(([fx, fz]) => { const F = pts.map(p => p.x * fx + p.z * fz), Y = pts.map(p => -p.x * fz + p.z * fx), f0 = Math.min(...F) - 2.4, f1 = Math.max(...F) + 2.4, y0 = Math.min(...Y) - 3, y1 = Math.max(...Y) + 3;
      return { fx, fz, f: (f0 + f1) / 2, y: (y0 + y1) / 2, H: Math.max(19, (f1 - f0) / (1 - ue - sita) / 2 / tv, (y1 - y0) / 2 / (tv * cam.aspect)) }; }), A = muki[1].H < muki[0].H * 0.8 ? muki[1] : muki[0], H = A.H, af = A.f - H * tv * (sita - ue), at = new THREE.Vector3(af * A.fx - A.y * A.fz, 0.3, af * A.fz + A.y * A.fx);
    UE2.yaw = Math.atan2(A.fx, A.fz); B.forEach(a => { a.m.rotation.y = UE2.yaw - Math.PI; });
    UE2.pos.set(at.x - A.fx * H * 0.06, H + 0.3, at.z - A.fz * H * 0.06); UE2.q.setFromRotationMatrix(new THREE.Matrix4().lookAt(UE2.pos, at, new THREE.Vector3(A.fx, 0, A.fz)));
    const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), hit = V(), sasu = ev => { const r = el.getBoundingClientRect(); mouse.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, cam); let best = null, bd = Infinity; B.forEach(a => { if (!ray.ray.intersectPlane(new THREE.Plane(UE, -a.b.y), hit)) return; const d = Math.hypot(hit.x - a.b.x, hit.z - a.b.z); if (d < a.b.r * 1.35 && d < bd) { bd = d; best = a; } }); return best; };
    if (opt.kurai) { if (MAKU) scene.remove(MAKU.m); const p = K.root.position; MAKU = makuDasu([{ x: p.x, y: p.y, z: p.z, r: 0.9 }, ...B.map(a => ({ x: a.b.x, y: a.b.y, z: a.b.z, r: a.b.r }))]); }
    const annai = opt.annai || 'どこまで乗る？<br>光っているマスを押してください', E = ERABU = { B, ima: null, t: 0 }, tip = $id('mapTip');
    const mise = a => { E.ima = a; $id('ikiTx').innerHTML = a ? opt.ji(a.o) : annai; };
    return new Promise(ok => {
      const move = ev => { if (tip) tip.style.display = 'none'; if (ev.pointerType !== 'mouse' || E.fix) return; const a = sasu(ev); if (a !== E.ima) mise(a); el.style.cursor = a ? 'pointer' : ''; };
      const click = ev => { if (UE2.w < 0.9) return; const a = sasu(ev); if (!a) return; if (ev.pointerType === 'mouse' || a === E.ima) return sumu(a.o); mise(a); $id('ikiGo').hidden = false; };   // 指の時は、1 回目で選び、もう 1 回か「ここへ行く」で決める（押しまちがいを防ぐ）
      const ban = setInterval(() => { if (!wrap.clientWidth) sumu(null); }, 250);
      const sumu = o => { clearInterval(ban); el.removeEventListener('pointermove', move); el.removeEventListener('click', click); el.style.cursor = ''; $id('ikiBar').hidden = true; ERABU = null; UE2.want = 0; B.forEach(a => { scene.remove(a.m); a.m.geometry.dispose(); a.m.material.map.dispose(); a.m.material.dispose(); }); setTimeout(() => ok(o), 500); };
      el.addEventListener('pointermove', move); el.addEventListener('click', click); $id('ikiGo').hidden = true; $id('ikiGo').onclick = () => { if (E.ima) sumu(E.ima.o); }; $id('ikiYame').onclick = () => sumu(null); mise(null); $id('ikiBar').hidden = false; UE2.want = 1;
    });
  }
  function erabuTick(dt) { const d = dt / 0.6; UE2.t = Math.max(0, Math.min(1, (UE2.t || 0) + (UE2.want ? d : -d))); UE2.w = hashira(UE2.t);
    if (ERABU) { ERABU.t += dt; ERABU.B.forEach(a => { const h = a === ERABU.ima; a.m.material.opacity = Math.min(1, ERABU.t / 0.4) * (h ? 1 : ERABU.ima ? 0.6 : 0.88 + 0.12 * Math.sin(ERABU.t * 5)); const s = a.m.scale.x + ((h ? 1.25 : 1) - a.m.scale.x) * 0.3; a.m.scale.set(s, 1, s); a.m.renderOrder = h ? 21 : 20; }); } }
  // 乗って進む。shurui：'kick'・'jitensha'
  async function noru(i, michi, from, to, n, shurui) {
    const K = KIDS[i], N = await norimonoYomu(), owari = cellAt(michi, to); if (!K) return; if (N) N.audioOn();
    { const o = performance.now() + 8000; while (!K.model && wrap.clientWidth && performance.now() < o) await matte(100); }   // 娘のモデルが読めるまで待つ。読めない時は、乗り物を出さずに着く
    { const o = performance.now() + 15000; while (FUMI.dan && wrap.clientWidth && performance.now() < o) await matte(100); }   // 電車が動いている間は待つ（踏切を渡ることがある）
    if (N && K.model && wrap.clientWidth && to > from) { const R = michisuji(michi, i, from, to); wrap.dataset.norimono = shurui; YOKE = { i, R, s: 0, v: 0, haba: 0.3 }; await N.hashiru(shurui, K, R, { ima(s, v) { YOKE.s = s; YOKE.v = v; K.dir = R.at(s + v * 0.35).yaw; }, yame: () => !wrap.clientWidth, tsuku: standPos(owari, i) }); YOKE = null; }
    K.cell = owari; K.root.position.copy(standPos(owari, i)); K.yaw = K.model ? K.model.rotation.y : 0; if (K.actions) { K.cur = null; K.mixer.stopAllAction(); play(K, 'Idle'); }
  }
  function camTick() { if (UE2.w > 0) { cam.position.lerp(UE2.pos, UE2.w); cam.quaternion.slerp(UE2.q, UE2.w); if (UE2.w > 0.5) camYaw = UE2.yaw; } if (MAKU) makuTick(); }
  return { UE2, norimonoYomu, michisuji, erabu, noru, erabuTick, yokeTick, camTick };
  })();
  let AME = false;
  const BANYOU = !ASOBU ? {} : {
    norimonoYomu: NORI.norimonoYomu, erabu: NORI.erabu, noru: NORI.noru, michisuji: NORI.michisuji, UE2: NORI.UE2,   // 乗り物カード・ぴったり（2026-12-26）
    modoru, mazeru, miru(i) { ZOOM.i = i; ZOOM.want = 0; },   // miru：番でない子を映す（−1 で、番の子へもどる）
    // 盤を描くたびに呼ばれる：歩いていない子を、盤の位置に合わせる
    sync() { if (!KIDS.length && S.kids.length) makeKids(); KIDS.forEach((K, i) => { const c = cellOf(S.kids[i]); if (typeof shirushiOf === 'function') shirushi(K, shirushiOf(S.kids[i]).filter(a => !a[2]));   /* 菌は、名札の印でなくポリゴンで出す（KIN3。2026-12-28） */ if (K.queue.length || K.hakobu || K.noru || K.cell === c) return; K.cell = c; K.root.position.copy(standPos(c, i)); }); },
    // 1 マス進む。k.michi・k.pos は、進んだ後の値。返すのは、着くまでの時間（踏切を渡る時は、線路の所を通るので 2 マスぶん）
    step(i, ms, more, run) { const K = KIDS[i], k = S.kids[i]; if (!K) return ms; const to = cellOf(k), r = KEIRO[k.michi || 'L'], b = r.indexOf(to), a = Math.max(0, r.indexOf(K.cell)), t = Math.max(60, ms); K.cell = to;
      const naka = b > a ? r.slice(a, b + 1) : [to]; for (let j = 1; j < naka.length; j++) K.queue.push({ p: standPos(naka[j], i), a: naka[j - 1], b: naka[j], ms: t, more: j < naka.length - 1 || !!more, run: !!run });
      return t * Math.max(1, naka.length - 1); },
    view(mode) { VIEW.mode = mode; },
    // 性格の変身（2026-12-26。henshin.js から。幼児期の街と同じ）
    kawaruYomu: (i, genre) => kidYomu(genre, i).then(D => D && D.tex),
    async kawaru(i, genre, ms, kae) { const K = KIDS[i], D = await Promise.race([kidYomu(genre, i), new Promise(r => setTimeout(r, 1500, null))]); if (!K) return kae();
      await HENSHIN.hikari(THREE, { scene: scene, obj: () => K.model || K.root, at: K.root.position, h: KID_H, iro: HENSHIN.IRO[genre], ms, kae() { if (D) kidNoseru(K, D); play(K, 'Wave'); kae(); } });
      setTimeout(() => { if (!K.queue.length && !K.hakobu && !K.noru && ZOOM.i !== i) play(K, 'Idle'); }, 1100); },
    zoom(i, hold = 2000, hen = false) { ZOOM.i = i; ZOOM.want = 1; ZOOM.hen = hen; const K = KIDS[i]; if (K && !hen) play(K, 'Wave');
      const yoso = hen ? KIDS.filter(o => o !== K && o.root.visible && o.root.position.distanceTo(K.root.position) < 3) : []; yoso.forEach(o => { o.root.visible = false; });   // 変身の時は、手前の子がかぶらないように、そばの子を隠す
      return new Promise(res => setTimeout(() => { ZOOM.want = 0; yoso.forEach(o => { o.root.visible = true; }); if (K && !K.queue.length) play(K, 'Idle'); setTimeout(() => { ZOOM.i = -1; res(); }, ZOOM_OUT); }, ZOOM_IN + hold)); },
    fumikiriChuu: () => !!FUMI.dan,                      // 電車がまだ動いている間は true
    KEIRO_MASU, VIEW, CAM, BUILDS,
  };
  function banTick(raw, dt) {                            // 毎こま：子どもを歩かせ、カメラを置く（幼児期の街の frame と同じ流れ）
    NORI.erabuTick(dt);
    { const ame = typeof byoAme === 'function' && byoAme(); if (ame !== AME && MASU_ZAI.ame) masuAme(AME = ame); }   // 病気の子の番の間は、天気のマスを全部雨の絵に
    KIDS.forEach(K => { const q = K.queue[0];
      if (K.hakobu) K.hakobu(performance.now());         // カードで動いている間
      else if (q) {
        if (!K.move) { K.move = { left: q.ms / 1000 }; play(K, ...moveAnim(K, Math.hypot(q.p.x - K.root.position.x, q.p.z - K.root.position.z) / K.move.left, q.run)); }
        const p = K.root.position, dx = q.p.x - p.x, dz = q.p.z - p.z, d = Math.hypot(dx, dz), go = K.move.left <= raw ? 1 : raw / K.move.left;
        if (d > 1e-4) K.yaw = K.dir = Math.atan2(dx, dz);
        p.x += dx * go; p.z += dz * go; p.y = yukaY(p.x, p.z, q.a, q.b) + 0.06;
        K.move.left -= raw;
        if (K.move.left <= 0) { p.copy(q.p); K.queue.shift(); K.move = null; K.hold = 0; if (!K.queue.length) { if (q.more) K.hold = KID_HOLD; else play(K, 'Idle'); } }
      } else if (K.hold > 0) { K.hold -= raw; if (K.hold <= 0) play(K, 'Idle'); }
      else K.yaw = camYaw + Math.PI;                     // 止まっている間は、カメラの方を向く
      if (K.model) { let dy = K.yaw - K.model.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); K.model.rotation.y += dy * Math.min(1, dt * 12); }
      if (K.mixer) K.mixer.update(dt);
      if (K.model && K.haneOf) { const sk = K.actions.Skip; K.hane = K.cur === sk ? K.haneOf() * sk.getEffectiveWeight() : K.hane * Math.max(0, 1 - dt * 12); K.model.position.y = K.baseY + K.hane; }
    });
    NORI.yokeTick(dt);
    const ci = ZOOM.i >= 0 ? ZOOM.i : S.turn, cur = KIDS[ci], near = (VIEW.mode !== 'all' || ZOOM.i >= 0) && !!cur;
    ZOOM.k += (ZOOM.want - ZOOM.k) * Math.min(1, dt * 4); const zs = ZOOM.k * ZOOM.k * (3 - 2 * ZOOM.k);
    KIDS.forEach(K => K.root.children.forEach(o => { if (o.isSprite) o.visible = zs < 0.15 && !TOUR.kao; }));
    if (KIN3) KIDS.forEach((K, i) => KIN3.tick(K, S.kids[i], cam, dt));   // ポリゴンの菌
    KIDS.forEach(K => { const o = (1 + 1.2 * NORI.UE2.w) * (1 + 0.9 * (K.ooki || 0)) / K.root.scale.x; K.tag.scale.set(0.96 * o, 0.27 * o, 1); if (K.mk) { K.mk.scale.set(K.mk.userData.w * o, K.mk.userData.h * o, 1); K.mk.position.y = K.tag.position.y + 0.25 * o; } });   // 名札の上に、カードの印
    ring.visible = !!cur && S.phase !== 'end' && !TOUR.on && !cur.hakobu && !cur.noru;
    if (cur) { const p = cur.root.position; ring.position.set(p.x, p.y + 0.065, p.z); ring.material.color.set(S.kids[ci].color); ring.scale.setScalar(KID_K * (1 + 0.08 * Math.sin(clock.elapsedTime * 5)));
      ring.parent.position.set(0, 0, 0); ring.rotation.set(-Math.PI / 2, sakaMuki.has(cur.cell) && !cur.queue.length ? -sakaMuki.get(cur.cell) * SAKA : 0, 0); }
    if (near) { const want = (cur.queue.length || cur.noru) && !cur.ushiro && cur.dir !== undefined ? cur.dir : cur.cell.yaw; let dy = want - VIEW.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); VIEW.yaw += dy * (VIEW.first ? 1 : Math.min(1, dt * CAM.turn)); }
    if (cur) { const want = CAM.hantai.has(cur.cell) ? 2 * Math.PI - CAM.mawari : CAM.mawari; VIEW.mawari += (want - VIEW.mawari) * Math.min(1, dt * CAM.turn); }
    if (cur) { if (!VIEW.c) VIEW.c = cur.root.position.clone(); else VIEW.c.lerp(cur.root.position, VIEW.first ? 1 : Math.min(1, dt * (cur.noru ? 9 : 5))); }
    VIEW.mix += ((near ? 0 : 1) - VIEW.mix) * (VIEW.first ? 1 : Math.min(1, dt * 3.2));
    VIEW.all.copy(ALL_POS).sub(ALL_AT).multiplyScalar(Math.max(1, 0.98 / cam.aspect)).add(ALL_AT);   // 街の全体：縦長の画面では、横が切れないように離れる
    if (VIEW.c) { const c = VIEW.c, y = c.y - 0.06, fx = Math.sin(VIEW.yaw), fz = Math.cos(VIEW.yaw), bx = Math.sin(VIEW.yaw + VIEW.mawari), bz = Math.cos(VIEW.yaw + VIEW.mawari), ZN = ZOOM.hen ? ZOOM_HEN : ZOOM_NEAR, ZY = ZOOM.hen ? ZOOM_HEN_Y : ZOOM_Y, mz = i => CAM.near[i] + (ZN[i] - CAM.near[i]) * zs, fw = CAM.fwd * (1 - zs), nx = mz(0), ny = mz(1), nz = mz(2);
      VIEW.at.set(c.x + fx * fw, y + 0.5 + (ZY - 0.5) * zs, c.z + fz * fw); VIEW.pos.set(VIEW.at.x - bx * nz + bz * nx, VIEW.at.y + ny, VIEW.at.z - bz * nz - bx * nx); }
    else { VIEW.at.copy(ALL_AT); VIEW.pos.copy(VIEW.all); }
    VIEW.first = false;
    VIEW.at.lerp(ALL_AT, VIEW.mix); VIEW.pos.lerp(VIEW.all, VIEW.mix);
    if (TOUR.on) tourTick(raw);
    if (TOUR.on) { cam.position.copy(VIEW.pos).lerp(TOUR.pos, TOUR.k); TOUR.ma.copy(VIEW.at).lerp(TOUR.at, TOUR.k); } else { cam.position.copy(VIEW.pos); TOUR.ma.copy(VIEW.at); }
    cam.lookAt(TOUR.ma); camYaw = Math.atan2(TOUR.ma.x - cam.position.x, TOUR.ma.z - cam.position.z);
    NORI.camTick();                                      // ぴったり：行き先を選ぶ間は、上から見る
    LABELS.forEach((s, i) => { s.visible = i < 4 && (TOUR.on ? !TOUR.kao : VIEW.mix > 0.6); });   // 場所の名前の札は、道の名前（遠回り・近道・跨線橋・踏切＝はじめの 4 枚）だけを、街の全体と、紹介の間に出す。建物の名前の札は、街を作る時の目印なので出さない
    if (denshaMihon) denshaMihon.visible = false;        // 確かめ用に停めた電車は、盤では出さない（電車は、誰かが踏切で止められた時だけ）
    seeTick(dt);
  }
  const M = window.MAP3D = {
    ...BANYOU,
    ready: true, namae: '小学期の街', KIN3, cam, KIDS, MICHI, TATE, TATEMONO_SHOU, TOUR, TOUR_T, TOUR_CAM, DEN, densha,   // namae：紹介の字の題／ほかは確かめ用
    free: {
      ctl: FREE, LIM,
      look(name, once = false) { const h = HOME[name] || HOME.naname; freeGoal = { pos: new THREE.Vector3(...h.pos), at: new THREE.Vector3(...h.at) };
        if (once) { cam.position.copy(freeGoal.pos); FREE.target.copy(freeGoal.at); freeGoal = null; FREE.update(); } },
      zoom(f) { const g = now(), off = g.pos.clone().sub(g.at), len = Math.max(LIM.near, Math.min(LIM.far, off.length() * f)); freeGoal = { pos: g.at.clone().add(off.setLength(len)), at: g.at }; },
      turn(rad) { const g = now(), off = g.pos.clone().sub(g.at).applyAxisAngle(new THREE.Vector3(0, 1, 0), rad); freeGoal = { pos: g.at.clone().add(off), at: g.at }; },
      dist: () => cam.position.distanceTo(FREE.target),
    },
    // 盤面の紹介。opt.short：街の全体を見せるだけ／opt.onDan(段, 字の番号)：段が変わった時・字を替える時（段 'masu'）に呼ぶ。終わったら解決する。紹介の間だけ、S.kids の子どもをスタートに立たせる
    shoukai(opt = {}) { if (TOUR.on) return Promise.resolve(); freeGoal = null; FREE.enabled = false; TOUR.fp = cam.position.clone(); TOUR.fa = FREE.target.clone();
      if (!KIDS.length && typeof S !== 'undefined' && S.kids.length) makeKids(); KIDS.forEach(K => { K.root.visible = true; });
      Object.assign(TOUR, { on: true, dan: '', t: 0, k: 0, k0: 1, sq: -1, kao: false, short: !!opt.short, cb: opt.onDan || null }); return new Promise(res => { TOUR.res = res; }); },
    shoukaiSkip() { if (TOUR.on && TOUR.dan !== 'modoru') { TOUR.k0 = TOUR.k; TOUR.t = 0; TOUR.kao = false; TOUR.dan = 'modoru'; if (TOUR.cb) TOUR.cb('modoru', TOUR.sq); } },
    shoukaiYame() { if (TOUR.on) tourEnd(); },
    // 電車を出して走らせる（true）／消して、遮断機を下ろしたままにもどす（false）。盤が「誰かが分かれ道に着いた時」に呼ぶ用意（2026-12-17。盤はまだ無い）
    // 踏切で止められる見せ方（3 番目。上の「電車」の話）：遮断機が下りる → 電車が手前から現れて通りすぎる → 遮断機が上がり始めたら解決する
    // fumikiriTomeru() { if (FUMI.dan) return Promise.resolve(); DEN.on = false; FUMI.dan = 'oriru'; FUMI.t = 0; return new Promise(res => { FUMI.res = res; }); },   ← 3 番目
    //   4 番目：駅に電車が停まっていれば、それは奥へ走り去り（saru）、もう 1 本が手前から来る（kuru）。来た電車は駅で停まって残る
    fumikiriTomeru() { if (FUMI.dan) return Promise.resolve(); DEN.on = false; if (denshaMihon) denshaMihon.visible = false;   // 2026-12-18：確かめ用に止めた電車は、走る電車と重なるので隠す
      FUMI.saru = FUMI.tomari; FUMI.tomari = null; FUMI.sv = 0; FUMI.kuru = FUMI.saru === densha ? densha2 : densha; FUMI.age = false; FUMI.dan = 'oriru'; FUMI.t = 0; return new Promise(res => { FUMI.res = res; }); },
    densha2,
    FUMI,                                              // 確かめ用
    // ↓ 行ったり来たりする電車（1 番目・2 番目の作り）。今は、どこからも呼んでいない
    denshaHashiru(on = true) { DEN.on = !!on; densha.visible = DEN.on; if (!DEN.on) { DEN.v = 0; DEN.wait = 0; DEN.i = 0; densha.position.z = SEN.z0 - 8; } },
    // 紹介の間に、街の下へ出す字：{ zen：マスの数の字, masu(番号)：通りかかった所の名前 }
    shoukaiJi() { return { zen: `ゴールまで 近道 ${CHIKA} マス・遠回り ${TOO} マス（分かれ道 1 か所）`, masu: i => JI[i] || null }; },
  };
  M.free.look('naname', true);
  if (ASOBU) {                                           // 盤：カメラは番の子を追いかけるので、手では動かさない。マスに矢印を乗せると、何のマスかが読める（字は、盤のページの masuTip が決める）
    FREE.enabled = false;
    const tip = document.getElementById('mapTip'), ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), hitoshii = new THREE.Vector3();
    renderer.domElement.addEventListener('pointermove', ev => { if (!tip || typeof masuTip !== 'function') return;
      const r = renderer.domElement.getBoundingClientRect(); mouse.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, cam);
      let best = null, bd = Infinity;
      MASU.forEach(c => { if (c.toori) return; const p = new THREE.Plane(new THREE.Vector3(0, 1, 0), -c.pos.y), h = ray.ray.intersectPlane(p, hitoshii); if (!h || Math.abs(h.x - c.pos.x) > 1 || Math.abs(h.z - c.pos.z) > 1) return; const d = h.distanceTo(cam.position); if (d < bd) { bd = d; best = c; } });
      if (!best) { tip.style.display = 'none'; return; }
      const id = Object.keys(MICHI).find(k => MICHI[k].c.includes(best)); tip.innerHTML = masuTip(id, MICHI[id].c.filter(c => !c.toori).indexOf(best));
      tip.style.display = 'block'; tip.style.left = Math.min(r.width - 250, Math.max(6, ev.clientX - r.left + 14)) + 'px'; tip.style.top = Math.max(6, ev.clientY - r.top - 54) + 'px'; });
    renderer.domElement.addEventListener('pointerleave', () => { if (tip) tip.style.display = 'none'; });
  }
  function resize() { const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(wrap); resize();
  wrap.dataset.buildings = 1;                          // ページの「読み込み中」を消す合図（幼児期の街は、建物を置き終えた数を入れる。ここは建物が無いので、道を置き終えた印だけ）

  // ---- 描く ----
  const clock = new THREE.Clock();
  let camYaw = Math.PI;
  function frame() {
    requestAnimationFrame(frame);
    const raw = Math.min(clock.getDelta(), 0.5), dt = Math.min(raw, 0.1);
    if (document.hidden || !wrap.clientWidth) return;
    denshaTick(dt);
    if (freeGoal) { const k = Math.min(1, dt * 9); cam.position.lerp(freeGoal.pos, k); FREE.target.lerp(freeGoal.at, k);
      if (cam.position.distanceTo(freeGoal.pos) < 0.02) { cam.position.copy(freeGoal.pos); FREE.target.copy(freeGoal.at); freeGoal = null; } }
    if (!ASOBU && TOUR.on) tourTick(raw);
    if (ASOBU) banTick(raw, dt);                       // 盤（2026-12-23）
    else if (TOUR.on) {                                // 盤面の紹介：紹介の前のカメラへ、紹介のカメラを TOUR.k だけ混ぜる
      KIDS.forEach(K => { K.yaw = camYaw + Math.PI; if (K.model) { let dy = K.yaw - K.model.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); K.model.rotation.y += dy * Math.min(1, dt * 12); } if (K.mixer) K.mixer.update(dt);
        K.root.children.forEach(o => { if (o.isSprite) o.visible = !TOUR.kao; }); });
      LABELS.forEach(s => { s.visible = !TOUR.kao; });   // 子どもたちへ寄っている間は、場所の札を隠す（顔に重なるので）
      cam.position.copy(TOUR.fp).lerp(TOUR.pos, TOUR.k); TOUR.ma.copy(TOUR.fa).lerp(TOUR.at, TOUR.k); cam.lookAt(TOUR.ma);
      camYaw = Math.atan2(TOUR.ma.x - cam.position.x, TOUR.ma.z - cam.position.z);
    } else { FREE.update(); camYaw = Math.atan2(FREE.target.x - cam.position.x, FREE.target.z - cam.position.z); }
    // 字の札（スタート・ゴール・分かれ道）は、カメラから見て字が立つように回す。矢印の札は、進む向きのまま
    [START, GOAL, WAKARE].forEach(c => { c.plate.rotation.y = camYaw - Math.PI; });
    MAWASU.forEach(p => { p.rotation.y = camYaw - Math.PI; });   // 2026-12-19：マスの絵の札も、幼児期の街と同じく、絵が立って見えるように回す
    renderer.render(scene, cam);
  }
  if (ASOBU) { M.sync(); MATOME.then(seeYoui); }   // seeYoui：上の「まとめる」が終わってから
  frame();
  if (ASOBU && typeof map3dReady === 'function') map3dReady();   // 盤に知らせる（3D の街に切り替える）
})();
