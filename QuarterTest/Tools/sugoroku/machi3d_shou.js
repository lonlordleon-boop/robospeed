// 双六の盤の 3D マップ（小学期の街。道だけ。2026-12-17）
// 「OK、小学期の街を道だけで進めて」：小学期の盤の道は D 案（8 の字 ＋ 地上の線路。跨線橋と踏切。ゴールは駅前。図は shou_map_kouho.html）に決まった。
//   その道を 3D で置いた物。建物・景色・マスの中身は、まだ無い（道だけの街を見てから決める）。駅と電車は、箱の仮の形。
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
  const C = { grass: '#b2d494', road: '#e8d6b0', masu: '#f7efdc', stone: '#ccc7bd', iron: '#b2b8bf', hashi: '#9fc4cf', hashira: '#c9d3d8', jari: '#b9b2a6', rail: '#6d7075', makura: '#8c6f55',
              eki: '#e4e8ee', yane: '#8a93a0', densha: '#3f8fd6', mado: '#dff0ff', kiiro: '#f2c200', kuro: '#333a44', start: '#3a9a5b', goal: '#d94c4c', wakare: '#2f6fd0' };
  const CDN = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3GwpWtG5fM78b93azm2hwNWzjTa/';
  // 子どものモデル（幼児期の街と同じ物。小学生の体はまだ無いので、今は幼稚園児の体のまま）
  const KID_SRC = {
    '元気少女': ['dd7f5a33-0465-4541-bd62-943f79ee48c3', ['4f258e40-0432-463b-9ec7-3dcfa1a7f084', '4f73fa66-88c5-42f9-be6c-84e3e4769529', 'd2f4dc56-5a7b-47fc-9420-bf3a936f8b65', '573ebf75-11d5-48e3-b045-199965c0d9c3']],
    'お嬢様': ['cd9879f4-d9ab-443d-8131-cdc62176d3b5', ['41269e65-6526-44e3-8adf-67e8549be27c', '4c0e4618-d63f-40ce-ae96-edfc9a4163c6', '44b2374e-c245-499b-bff7-3554f820e84f', '34018bf6-cca6-46d4-a479-0734855bfe3a']],
    '秀才少女': ['c3aacf9a-a6b5-438a-abbc-f21d23820e16', ['09ee78a4-49f5-45fd-8bb3-dfdae0e37b7d', 'f8e2d31b-5647-4e72-ba55-38c60e5bef72', 'b6579905-6729-4612-a3e5-d2f17bca569a', '9f20aefd-79f0-4889-b4a2-b13094a73cca']],
    'ギャル少女': ['c26b1fb0-c327-4ca4-983c-c4842fcec0aa', ['85dede86-8943-4649-be18-4b83a42341f9', '01a5fd79-dc14-4c49-9779-1c17c70a524c', 'b2c66b52-0055-492c-b661-0c020856a163', '038752d7-0157-408a-9298-c6a31e6092b1']],
    '芸術少女': ['48e758a9-36aa-4762-9cc7-daaa44974fef', ['1611bbc0-8db9-43bb-af26-cdd9485b75cb', 'a5cfb1f9-ec00-4647-8301-ab2ae64a1dd4', '1a7ccda4-77a7-4992-b936-9b8d7d7b1739', '8bd2d185-1cca-4ef3-810b-1d4a2a42c48b']],
    'わんぱく少女': ['a0b675fb-d663-4b2c-aabb-e1d9b2f86f80', ['a3847206-2c0f-41e4-a791-bb8cddc001cb', 'bdd98594-1704-42a7-8d89-a6b4547d0861', '3f8395f3-044c-4650-84b0-1c8fd8ae5814', 'f2796fbc-fabc-47c9-9064-2436c809a0d6']],
  };
  const KID_ADJ = { 'ギャル少女': 0.9 };
  const SLOT = [[-0.5, 0.45], [0.5, 0.45], [-0.5, -0.5], [0.5, -0.5]];   // 1 マスを 4 つに分けて立つ（幼児期の街と同じ）

  // ---- 道（shou_map_kouho.html の D 案と同じ点。x：左→右、z：手前→奥、高さ 0＝地面・1＝跨線橋の上）----
  //   区間：S＝スタートから分かれ道まで／L＝遠回り（跨線橋を渡る）／R＝近道（踏切を渡る）／M＝合流してからゴール（駅前）まで
  const FUMIKIRI_MASU = [10, 0];                       // 踏切の所（線路の上）
  const MICHI = {
    S: { p: [[0,0,0],[8,0,0]], next: ['L', 'R'] },
    // 跨線橋の高さだけ、図と変えてある：坂を、マスの境目（4 と 5 の間）から境目（6 と 7 の間）までの 2 マスにした（図のままだと、坂のふもとのマスの札が、坂の下に半分もぐる）。橋の上は 7〜10
    L: { p: [[8,1,0],[8,12,0],[3,12,0],[3,6,0],[4,6,0],[5,6,0.25],[6,6,0.75],[7,6,1],[10,6,1],[11,6,0.75],[12,6,0.25],[13,6,0]], next: ['M'] },
    // 2026-12-17「全員にする。で、線路上のマスは無くして欲しい」：踏切の所 (10,0) は、マスではなく通り道（toori）。道は通るが、止まるマスではないので、札を置かず、マスの数にも入れない
    R: { p: [[9,0,0],[18,0,0],[18,4,0],[14,4,0],[14,5,0]], next: ['M'], toori: [FUMIKIRI_MASU] },
    M: { p: [[14,6,0],[18,6,0],[18,12,0],[13,12,0],[13,10,0]], next: [] },
  };
  const SEN_X = 10, FUMIKIRI = [10, 0], EKI = { x: 11.1, z: 9.5, w: 1.3, d: 2.6 };   // 線路の通る列／踏切のマス／駅（仮）の真ん中と大きさ（マスの数で）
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
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#e4f1fa');
  const cam = new THREE.PerspectiveCamera(32, 16 / 10, 0.5, 400);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe6ddd4, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(MID.x + 20, 40, MID.z + 26); sun.target.position.copy(MID); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 140 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  const fill = new THREE.DirectionalLight(0xffffff, 0.6); fill.position.set(-12, 6, -9); scene.add(fill);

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
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(170, 150), mat(C.grass)); g.rotation.x = -Math.PI / 2; g.position.set(MID.x, 0, MID.z); g.receiveShadow = true; scene.add(g); }

  // ---- 道とマス ----
  // マスの札：ふつう（進む向きの矢印つき）・スタート・ゴール・分かれ道。中身（出来事）は、まだ無い
  const fuda = (fill, line, mark) => textTex(160, 160, (g, w, h) => {
    g.fillStyle = fill; rrect(g, 8, 8, w - 16, h - 16, 22); g.fill(); g.lineWidth = 7; g.strokeStyle = line; g.stroke();
    if (mark === 'ya') { g.strokeStyle = '#c9ae7d'; g.lineWidth = 11; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(52, 96); g.lineTo(80, 62); g.lineTo(108, 96); g.stroke(); }
    else if (mark) { g.fillStyle = '#fff'; g.font = `700 ${mark.length > 3 ? 34 : 44}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(mark, w / 2, h / 2 + 3); }
  });
  const FUDA = { ya: fuda(C.masu, '#c9ae7d', 'ya'), start: fuda(C.start, '#2a7444', 'スタート'), goal: fuda(C.goal, '#a83434', 'ゴール'), wakare: fuda(C.wakare, '#24549e', '分かれ道') };
  const fudaMat = Object.fromEntries(Object.entries(FUDA).map(([k, t]) => [k, new THREE.MeshStandardMaterial({ map: t, roughness: 1, metalness: 0, transparent: true })]));
  const SAKA = Math.atan(HASHI / (2 * SP));            // 跨線橋の坂の角度（2 マスで HASHI だけ上がる）
  const plates = [];
  Object.values(MICHI).forEach(g => g.c.forEach((c, i) => {
    // 進む向き：次のマスへの向き（角のマスも、ななめにしない）。区間の最後のマスは、前のマスからの向き。坂かどうかは、前後のマスの高さの差で見る
    const a = g.c[Math.max(0, i - 1)], b = g.c[Math.min(g.c.length - 1, i + 1)], f0 = i < g.c.length - 1 ? c : a, f1 = i < g.c.length - 1 ? b : c, dx = f1.pos.x - f0.pos.x, dz = f1.pos.z - f0.pos.z, dh = b.h - a.h;
    c.yaw = Math.atan2(dx, dz);                        // そのマスで進む向き（カメラ・子どもの向きと同じ決め：+z が 0）
    if (c.h === 0) box(scene, SP, 0.06, SP, C.road, c.pos.x, 0.03, c.pos.z, false);   // 地面の道（跨線橋の上・坂は、橋の方で作る）
    if (c.toori) return;                               // 通り道（踏切の所）：札を置かない
    const kind = c === START ? 'start' : c === GOAL ? 'goal' : c === WAKARE ? 'wakare' : 'ya';
    const grp = new THREE.Group(), pl = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.0), fudaMat[kind]);
    grp.position.set(c.pos.x, c.pos.y + (c.x === FUMIKIRI[0] && c.z === FUMIKIRI[1] ? 0.17 : 0.075), c.pos.z);
    grp.rotation.y = kind === 'ya' ? Math.atan2(-dx, -dz) : 0;   // 矢印を、進む向きへ（字の札は、北を上のまま）
    pl.rotation.x = -Math.PI / 2 + (kind === 'ya' && c.h > 0 && c.h < 1 ? Math.sign(dh) * SAKA : 0);   // 坂のマスは、坂に合わせて傾ける
    pl.receiveShadow = true; grp.add(pl); scene.add(grp); plates.push(grp); c.plate = grp;
  }));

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
  }

  // ---- 線路（地上。町のまん中を、手前から奥へ）----
  // const SEN = { x: SEN_X * SP, z0: 5 * SP, z1: -17 * SP };   ← はじめ。電車が手前から現れて奥へ消えるので、両はしを街の外まで延ばした（2026-12-17）
  const SEN = { x: SEN_X * SP, z0: 12 * SP, z1: -24 * SP };   // 線路の位置と、手前のはし・奥のはし
  {
    const len = SEN.z0 - SEN.z1, zc = (SEN.z0 + SEN.z1) / 2;
    box(scene, 2.0, 0.1, len, C.jari, SEN.x, 0.05, zc, false);                                // 砂利
    for (let z = SEN.z0 - 0.3; z > SEN.z1; z -= 0.65) box(scene, 1.5, 0.05, 0.2, C.makura, SEN.x, 0.125, z, false);   // まくら木
    for (const dx of [-0.5, 0.5]) box(scene, 0.08, 0.1, len, C.rail, SEN.x + dx, 0.2, zc, false);   // レール
  }
  // 踏切（近道が、線路を渡る）：道の板・警報機・遮断機。電車が近づくと、遮断機が下りる
  const kan = [], KAN_AGE = 1.35;                      // 遮断機の棒（2 本）／上げた時の角度
  {
    const fx = FUMIKIRI[0] * SP, fz = -FUMIKIRI[1] * SP;
    box(scene, SP, 0.16, SP, C.road, fx, 0.08, fz, false);                                    // 線路の上の道の板
    for (const dx of [-0.5, 0.5]) box(scene, 0.1, 0.02, SP, C.rail, fx + dx, 0.165, fz, false);
    [[fx - 1.25, fz + 1.45, 0], [fx + 1.25, fz - 1.45, Math.PI]].forEach(([x, z, ry]) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
      box(g, 0.12, 2.3, 0.12, C.kuro, 0, 1.15, 0);                                            // 警報機の柱
      for (const r of [-1, 1]) { const b = box(g, 0.9, 0.13, 0.05, C.kiiro, 0, 2.05, 0, false); b.rotation.z = r * Math.PI / 4; }   // × の板
      const piv = new THREE.Group(); piv.position.set(0, 0.95, 0); g.add(piv);                // 遮断機（道を横切る棒。上げ下げする）
      for (let k = 0; k < 6; k++) box(piv, 0.07, 0.07, 0.42, k % 2 ? C.kuro : C.kiiro, 0, 0, -0.25 - k * 0.42, false);
      // piv.rotation.x = 1.35; kan.push(piv);   ← はじめは上げておいた（2026-12-17 の 1 番目）
      // piv.rotation.x = 0; kan.push(piv);                // はじめは下りている（2 番目）
      piv.rotation.x = KAN_AGE; kan.push(piv);          // はじめは上がっている（3 番目。下の「電車」の話）
    });
  }
  // 駅（仮の箱）：線路の右。ゴールは駅前
  {
    const p = W(EKI.x, EKI.z), w = EKI.w * SP, d = EKI.d * SP;
    box(scene, w + 0.5, 0.35, d + 2.4, C.stone, p.x - 0.1, 0.175, p.z);                       // ホーム
    box(scene, w - 0.5, 2.2, d, C.eki, p.x + 0.25, 0.35 + 1.1, p.z);                          // 駅舎
    box(scene, w + 0.3, 0.2, d + 0.6, C.yane, p.x + 0.1, 0.35 + 2.3, p.z);                    // 屋根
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
  const LABELS = [label('遠回り', W(3, 9), 2.2), label('近道', W(13.5, 0), 2.2), label('跨線橋', W(8.5, 6), HASHI + 2.0), label('踏切', W(10, 0), 3.4), label('駅（仮）', W(EKI.x, EKI.z), 4.4)];

  // ---- 子ども（盤面の紹介の最後に、スタートへ立たせる。今は幼稚園児の体のまま）----
  const KIDS = [];
  function nameTag(k, i) {
    const tex = textTex(256, 72, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.94)'; rrect(g, 3, 3, w - 6, h - 6, 30); g.fill(); g.lineWidth = 6; g.strokeStyle = k.color; g.stroke();
      g.fillStyle = k.color; g.beginPath(); g.arc(38, h / 2, 17, 0, 7); g.fill(); g.fillStyle = '#1c1f26'; g.font = `700 36px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(`${i + 1}P ${k.name}`, 64, h / 2 + 2, w - 78); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.scale.set(0.96, 0.27, 1); s.position.y = 1.3 * KID_K; s.renderOrder = 10; return s;
  }
  function makeKids() {
    S.kids.forEach((k, i) => {
      const root = new THREE.Group(), K = { root, yaw: 0 };
      const pawn = new THREE.Group();                  // モデルが読めるまでの駒
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.5, 16), mat(k.color)); body.position.y = 0.25; body.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), mat(k.color)); head.position.y = 0.62; head.castShadow = true; pawn.add(body, head); root.add(pawn);
      root.add(nameTag(k, i)); root.position.copy(START.pos).add(new THREE.Vector3(SLOT[i][0], 0.06, SLOT[i][1])); scene.add(root); KIDS.push(K);
      const src = KID_SRC[k.genre]; if (!src) return;
      new GLTFLoader().load(CDN + src[0] + '.zip', gltf => {   // 大きさの合わせ方・材質の直しは、幼児期の街と同じ
        const m = gltf.scene, gbox = new THREE.Box3(); let neckY = null;
        m.traverse(o => { if (o.isMesh && /^Icosphere/.test(o.name)) o.visible = false; else if (o.isMesh) { o.geometry.computeBoundingBox(); gbox.union(o.geometry.boundingBox); o.castShadow = true; o.frustumCulled = false; } });
        m.traverse(o => { if (!o.isSkinnedMesh || neckY !== null || /^Icosphere/.test(o.name)) return; const b = o.skeleton.bones.findIndex(x => x.name === 'neck'); if (b >= 0) neckY = o.skeleton.boneInverses[b].clone().invert().elements[13]; });
        const sc = ((neckY !== null && neckY - gbox.min.y > 0.1) ? 0.438 / (neckY - gbox.min.y) : 1 / (gbox.max.y - gbox.min.y)) * (KID_ADJ[k.genre] || 1) * KID_H;
        m.scale.setScalar(sc); m.position.y = -gbox.min.y * sc;
        m.traverse(o => { if (o.isMesh && !/^Icosphere/.test(o.name)) [].concat(o.material).forEach(x => { x.metalness = 0; x.roughness = 1; x.metalnessMap = null; x.roughnessMap = null; x.emissiveMap = null; x.emissive.setRGB(0, 0, 0); x.needsUpdate = true; }); });
        new THREE.TextureLoader().load(CDN + src[1][i] + '.jpg', t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; m.traverse(o => { if (o.isMesh && !/^Icosphere/.test(o.name)) [].concat(o.material).forEach(x => { x.map = t; x.needsUpdate = true; }); }); });
        K.mixer = new THREE.AnimationMixer(m); const idle = gltf.animations.find(c => c.name === 'Idle'); if (idle) K.mixer.clipAction(idle).play();
        root.remove(pawn); root.add(m); K.model = m;
      }, undefined, () => {});                         // 読めない時は駒のまま
    });
  }

  // ---- 盤面の紹介（幼児期の街と同じ流れ：ゴール → 道をさかのぼって飛ぶ → スタートに立つ子どもたちへ寄る → 紹介の前のカメラへもどる）----
  //   分かれ道があるので、飛ぶ道は 2 本：① ゴール → 合流 → 遠回り（跨線橋）→ 分かれ道　② 合流（ここへ切り替える）→ 近道（踏切）→ 分かれ道 → スタート。
  //   TOUR_T.haya：飛ぶ速さ（1 秒に進む長さ。道が長いので、幼児期の街（約 10）より少し速い）。ほかの数・カメラの決めは、幼児期の街と同じ
  const TOUR_T = { hairu: 0.9, zen: 1.8, goal: 1.4, haya: 14, ma: 0.9, yoru: 1.4, up: 1.8, modoru: 1.4 }, TOUR_CAM = { h: 14, back: 12, fwd: 1.5, furi: 0.6, mado: 4 }, TOUR_UP = { y: 1.0, dist: 5.3, h: 1.5 }, MAWARI = 150 * Math.PI / 180;
  const TOUR = { on: false, dan: '', t: 0, k: 0, k0: 1, sq: -1, kao: false, short: false, cb: null, res: null, pos: new THREE.Vector3(), at: new THREE.Vector3(), mp: new THREE.Vector3(), ma: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3() };
  const rev = id => MICHI[id].c.slice().reverse();
  const LEGS = [[...rev('M'), ...rev('L'), WAKARE], [MICHI.M.c[0], ...rev('R'), ...rev('S')]].map(c => ({ c, len: (c.length - 1) * SP }));   // 飛ぶ道（ゴールの側から）
  LEGS.forEach((L, n) => { L.T = L.len / TOUR_T.haya; L.ma = n === 0 ? TOUR_T.ma : 0; });   // T：飛ぶ長さ（秒）／ma：飛び終えて止まる長さ（1 本目の終わり＝分かれ道で、少し止まってから 2 本目へ切り替える）
  // 通りかかった時に出す字（マスの数は、スタートを入れない数。幼児期の「ゴールまで 30 マス」と同じ数え方）
  const nMasu = id => MICHI[id].c.filter(c => !c.toori).length,   /* 通り道（踏切の所）は、数えない */ CHIKA = nMasu('S') + nMasu('R') + nMasu('M') - 1, TOO = nMasu('S') + nMasu('L') + nMasu('M') - 1;
  const JI = ['ゴール（駅前）', `遠回り　${nMasu('L')} マス（跨線橋を渡る道）`, '跨線橋', '分かれ道', `近道　${nMasu('R')} マス（踏切を渡る道）`, '踏切', '分かれ道', 'スタート'];
  const koko = (x, z) => c => c.x === x && c.z === z;
  const MARK = [[[koko(GOAL.x, GOAL.z), 0], [koko(14, 6), 1], [koko(SEN_X, 6), 2], [c => c === WAKARE, 3]], [[koko(14, 6), 4], [koko(...FUMIKIRI), 5], [c => c === START, 7]]];   // 2 本目の分かれ道では、字を替えない（はじめは替えていて、「踏切」が 0.3 秒で消えた）   // 飛ぶ道ごとに、[どのマスで, JI の何番目を出すか]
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
  const tourEnd = () => { TOUR.on = false; TOUR.k = 0; TOUR.dan = ''; TOUR.kao = false; KIDS.forEach(K => { K.root.visible = false; }); LABELS.forEach(s => { s.visible = true; });
    if (TOUR.fp) { cam.position.copy(TOUR.fp); FREE.target.copy(TOUR.fa); FREE.enabled = true; FREE.update(); }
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

  const M = window.MAP3D = {
    ready: true, namae: '小学期の街', cam, KIDS, MICHI, TOUR, TOUR_T, TOUR_CAM, DEN, densha,   // namae：紹介の字の題／ほかは確かめ用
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
    fumikiriTomeru() { if (FUMI.dan) return Promise.resolve(); DEN.on = false;
      FUMI.saru = FUMI.tomari; FUMI.tomari = null; FUMI.sv = 0; FUMI.kuru = FUMI.saru === densha ? densha2 : densha; FUMI.age = false; FUMI.dan = 'oriru'; FUMI.t = 0; return new Promise(res => { FUMI.res = res; }); },
    densha2,
    FUMI,                                              // 確かめ用
    // ↓ 行ったり来たりする電車（1 番目・2 番目の作り）。今は、どこからも呼んでいない
    denshaHashiru(on = true) { DEN.on = !!on; densha.visible = DEN.on; if (!DEN.on) { DEN.v = 0; DEN.wait = 0; DEN.i = 0; densha.position.z = SEN.z0 - 8; } },
    // 紹介の間に、街の下へ出す字：{ zen：マスの数の字, masu(番号)：通りかかった所の名前 }
    shoukaiJi() { return { zen: `ゴールまで 近道 ${CHIKA} マス・遠回り ${TOO} マス（分かれ道 1 か所）`, masu: i => JI[i] || null }; },
  };
  M.free.look('naname', true);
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
    if (TOUR.on) tourTick(raw);
    if (TOUR.on) {                                     // 盤面の紹介：紹介の前のカメラへ、紹介のカメラを TOUR.k だけ混ぜる
      KIDS.forEach(K => { K.yaw = camYaw + Math.PI; if (K.model) { let dy = K.yaw - K.model.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); K.model.rotation.y += dy * Math.min(1, dt * 12); } if (K.mixer) K.mixer.update(dt);
        K.root.children.forEach(o => { if (o.isSprite) o.visible = !TOUR.kao; }); });
      LABELS.forEach(s => { s.visible = !TOUR.kao; });   // 子どもたちへ寄っている間は、場所の札を隠す（顔に重なるので）
      cam.position.copy(TOUR.fp).lerp(TOUR.pos, TOUR.k); TOUR.ma.copy(TOUR.fa).lerp(TOUR.at, TOUR.k); cam.lookAt(TOUR.ma);
      camYaw = Math.atan2(TOUR.ma.x - cam.position.x, TOUR.ma.z - cam.position.z);
    } else { FREE.update(); camYaw = Math.atan2(FREE.target.x - cam.position.x, FREE.target.z - cam.position.z); }
    // 字の札（スタート・ゴール・分かれ道）は、カメラから見て字が立つように回す。矢印の札は、進む向きのまま
    [START, GOAL, WAKARE].forEach(c => { c.plate.rotation.y = camYaw - Math.PI; });
    renderer.render(scene, cam);
  }
  frame();
})();
