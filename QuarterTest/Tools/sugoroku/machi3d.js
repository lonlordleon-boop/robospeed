// 双六の盤を「街並みを歩く 3D マップ」で見せる（幼児期の街。2026-12-12）
// 「双六マップは、街並みを歩くような３Dマップにしたい。世界観を崩さないように、リアリティは求めない。
//   また、先の話になるが分岐や立体交差、ショートカット的な乗り物なども作りたいと考えている。乳児と幼児期はそこまでしなくていい。小学期からそういうモノを加えて行きたい。」
// ・盤の進め方（番・サイコロ・マスの出来事・公園・対決）は board.html のまま。ここは見せ方だけ。読めない時（ネットが無い等）は、board.html のマスの一覧のまま遊べる
// ・世界観は公園のページとそろえる：木・街灯・最終の公園は、公園のモデル（../preview/park12_data.js）の部品をそのまま並べ、色も公園の材質の色を使う。子どもは公園と同じモデル（CDN）
// ・建物は仮（箱と屋根で組んだ、色だけの積み木の家）。リアルにはしない
//   → 2026-12-11「少し丸みを帯びた建物や車、きちんと区画整理された道、こんな感じの街並みが良い」：建物は Nano Banana 3 の絵から Meshy-7 で作ったモデル 10 種類にした
//     （machi_data.js に埋め込み、machi_tatemono.js がマス目に合わせた大きさで出す。「大きさの基準はマス目に合わせて良いが、最大４マス分の建物もあっていい」）。
//     積み木の建物（toyTown）は、モデルが読めなかった時だけ使う
// ・道はマスの「点」をつないだ物（NODES）。今は一本道だが、点ごとに高さ（pos.y）と「次の点」（next）を持たせてあるので、
//   小学期からの分岐（next を 2 つ）・立体交差（高さの違う点）・乗り物（離れた点へ飛ぶつなぎ）は、この形に足していける。幼児期では使わない
// ・2026-12-11「公園をマップに置かなくていい。公園は対決同様、別世界な感じにする」：最終の公園のモデルは街に置かない（公園は、止まった時に切り替わる別の画面だけ）。木と街灯は今も公園のモデルの部品
// ・2026-12-11「娘がマス目を移動する際、娘を中心にマップが回転する方が良い」：近くを見るカメラは、番の子のうしろから進む向きを見る。角を曲がると、その子を中心に街が回る。
//   マスの札は、どの向きから見ても字が立って読めるよう、カメラに合わせて回す。公園マスの立て札・ひろばの札は、歩いて来る子の方を向ける
// このファイルは board.html から <script src> で読む（ページはファイルとして直接開かれるので、モジュールのファイルにはしない。three.js は中から import() で読む）
(async () => {
  const wrap = document.getElementById('map3d');
  if (!wrap || typeof SQUARES === 'undefined') return;
  let THREE, GLTFLoader, mergeGeometries, renderer, OrbitControls = null;
  try {
    THREE = await import('three');
    ({ GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'));
    ({ mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js'));
    // 2026-12-11「マップだけを見れるHTMLを作って、拡大縮小回転が出来るようにして欲しい」：machi.html（#map3d に data-jiyuu を付けたページ）では、カメラを手で動かす。街は盤と同じ物（このファイル）をそのまま使う
    if (wrap.dataset.jiyuu) ({ OrbitControls } = await import('three/addons/controls/OrbitControls.js'));
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (e) { return; }                              // three.js が読めない・3D が描けない時は、マスの一覧のまま

  // ---- 決めごと（数はどれも仮）----
  const SP = 2.6;                                      // マスの間隔
  const PS = 0.62;                                     // 公園のモデルを街に置く時の倍率（木・街灯・最終の公園・子どもに同じ倍率を掛けるので、公園の中と同じ大きさの比になる）
  // 2026-12-11「キャラを大きくして、カメラをもう少し引こう」：1.2 → 1.6（背の高さが 1.33 倍）。名札の高さ・番の輪・透かす高さは KID_K（1.2 の時との比）で合わせる
  const KID_BIG = 1.6, KID_K = KID_BIG / 1.2;                                 // 街では、子どもを公園の比より少し大きく見せる（駒として見つけやすいように。リアルさは求めない）
  const KID_H = 1.7321 * PS * KID_BIG;                 // 子どもの大きさ（公園のページの charHeight と同じ決め方）
  // 2026-12-11「ゲーム中、もっと娘に近づけて」：近くを見るカメラを、同じ角度（48 度）のまま 6 割の遠さへ寄せた（前は near: [0, 13.6, 12.2], fwd: 2.4。子どもが画面の高さの 7% ほどにしか映らなかった）
  // 2026-12-11「もう少し寄せて、顔を見える角度にして欲しい」：カメラを子どもの前へ回した（mawari：うしろから何度回るか。150 ＝ ななめ前）。見下ろす角度も 48 → 33 度に下げ、遠さは 11 → 6.7（前は near: [0, 8.2, 7.3], fwd: 1.6、うしろから）
  //   進む先のマスは、子どもの手前（画面の下）に映る
  //   はじめ near: [0, 4.5, 7.2], fwd: 1.3 にしたら、番の子が画面の上の方で小さいままだったので、もう一段寄せて、見る点も子どもの近くにした
  //   2026-12-11「キャラを大きくして、カメラをもう少し引こう」：同じ角度のまま 1.3 倍の遠さへ引いた（前は near: [0, 3.6, 5.6], fwd: 0.8）
  //   2026-12-11「この大きさなら、もう少しカメラを離しても良いかな」：さらに 1.2 倍の遠さへ（前は near: [0, 4.7, 7.3], fwd: 1.0）
  const CAM = { fov: 32, near: [0, 5.6, 8.8], fwd: 1.2, mawari: 150 * Math.PI / 180, turn: 2.6, all: { pos: [9.1, 55, 4.1], at: [9.1, 0, -9.7] } };   // 2026-12-11 から：all は、通りの両側に建物を並べたので真上に近い角度にした（前は pos [9.1, 45, 17.5]・at [9.1, 0, -12.6]）。near＝見る点からのずれ（横・上・うしろ。番の子の進む向きに合わせて回す）／fwd＝見る点を、子より何歩ぶん先に置くか（これから進む道が画面に入る）／turn＝向きを変える速さ。↓は前の決め（北が上のまま動かないカメラ）の説明
  // 前の決め：{ fov: 32, near: [0, 13.6, 12.2], ahead: 6, back: 1.6, keep: [4.6, 3.6, 0.6], … }   // 近く：見る点からのずれ（48 度で見下ろす。手前の家が奥の道を隠さない角度）。見る点は、番の子と ahead マス先のまん中（サイコロで行ける先が画面に入る）から、back だけ奥（手前の何も無い芝生を映さず、これから進む街を映す）。ただし番の子が画面から出ないよう、子からのずれは keep（横・奥・手前）まで／全体：街ぜんぶ
  const PARK_AT = [10.63, -23.0];                      // 最終の公園の真ん中（門が 24 マス目の公園マスの正面に来る）※2026-12-11 から公園は街に置かないので、今は使っていない
  const C = { grass: '#9cc173', /* 前：'#b2d494'（2026-12-18 ジオラマの芝生の色に。小学期と同じ） */ road: '#e8d6b0', stone: '#ccc7bd', hedge: '#6ba861', wood: '#b88557', red: '#e65c54', blue: '#5c99e0', yellow: '#facc4c', green: '#59ad73',
              brick: '#cc856b', white: '#f2f2ed', glass: '#cfe6f5', door: '#8c6647', iron: '#b2b8bf', water: '#85c2ed' };   // 公園の材質の色
  const CDN = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3GwpWtG5fM78b93azm2hwNWzjTa/';
  // 子どものモデルと、1P〜4P の色の絵（公園のページ・観察のページと同じ物。歩きを直した版）
  // 2026-12-27「OK、幼児期の盤の娘を新しい6人に入れ替えて」：SD（2.5 頭身・背 85cm）の 6 人に入れ替えた。軽くした物（dougu/sd_karui.mjs・sd_karui_e.py → dougu/sd_ban_e/）を CDN に上げてある
  const KID_SRC = {
    '元気少女': ['bf9b86dc-0365-4ad1-b820-23bc7e4e934d', ['01a2b8ba-a9b3-4a9c-858d-e98e4b9de525', '501e2268-ac5e-49bc-b93e-b00379cb712e', '53f3a7db-86e6-4db0-a965-1fa200cdc6d7', 'd14a8d37-1bde-48dd-ba5c-00e7946d34cd']],   // sd_iro/yj_1p〜4p
    'お嬢様': ['7a2aaaa3-51be-4576-aa20-930ba3c978ca', ['0470149f-e42e-4d8e-a788-169944d88051', 'fe2f0c4c-e7ba-46e5-9013-82ce979204f7', 'ccda4c1c-0049-4b3b-ac96-3ffc148040b6', '1a4d12a6-7211-4c48-9731-c6f21f2b7cc7']],   // map/shou_sd/ojou_yj_1p〜4p_kettei
    '秀才少女': ['9b560a42-abe9-481c-b422-bcd6eaafd00a', ['219f6c25-3ccd-431d-b5e8-03280db9f49f', 'aac9b644-0809-4775-b01b-07bded9ff0fa', '16cfa16e-ac45-499b-9442-247c0e156689', '1a3bc6fe-3e73-485d-85ae-c511073dc1fd']],   // sd_iro/ss_1p〜4p
    'ギャル少女': ['a498b3ae-f091-4d9b-a64a-1eed01cb66a3', ['d129d26f-424b-4d25-bfb4-f8f81a9bbe38', '0526ccb1-e9d3-4c0d-87e2-2fc9cb63a4da', '56e8633c-67ad-4bcd-9bc4-c0cd4b1388b0', 'bf42bbb4-6795-48fd-9bd0-e33eadd843f6']],   // sd_iro/gl_1p〜4p
    '芸術少女': ['1239ffb0-21a4-46d9-8416-85a262d73295', ['186b49de-bd1d-4725-9b99-43ef93e8cf87', 'c1f91a09-9e3f-4f29-86f7-465a53d3d91f', '952d3a69-4268-402d-85e8-5876d281a169', '99435d6a-5a12-4228-94dd-b7483266fef7']],   // sd_iro/gj_1p〜4p
    'わんぱく少女': ['d6b7ca25-e890-4447-9f9d-68a638bfdd38', ['bf2ab447-5021-456a-844e-17ce4775941f', 'd803b080-e0cc-487b-bd90-862ee6c4e697', '37d35a15-6d64-41e3-9c45-7e08bb1e8ed1', 'cb9772d5-b8c7-43d7-9b14-48481059cb2e']],   // sd_iro/wp_1p〜4p
  };
  /* 前（SD の前の、幼稚園児の体。2026-12-27 まで）
  const KID_SRC = {
    // 2026-12-27「この色で決定、盤・公園・学校・対決の娘を入れ替えて」：元気少女を横ポニーテールの娘に（map/kinder_pony/genki_yoko2_m71_v2_karui.glb と 1〜4p_tex.jpg）。前は meshy7/genki_g2_m7_v18（dd7f5a33-0465-4541-bd62-943f79ee48c3）、絵は 4f258e40-0432-463b-9ec7-3dcfa1a7f084 ほか
    '元気少女': ['eae0c3a4-bb3e-43d7-9fad-a044a5caa2a3', ['85f90dc3-f281-4896-86c2-298c1a2cd070', '4581070b-f8f5-4732-abca-d4ab1d6772a7', '1c221af9-5c0e-433b-aa69-ede70356029f', 'a21f8720-cfb5-4e20-a6f2-48a160b245af']],
    'お嬢様': ['cd9879f4-d9ab-443d-8131-cdc62176d3b5', ['41269e65-6526-44e3-8adf-67e8549be27c', '4c0e4618-d63f-40ce-ae96-edfc9a4163c6', '44b2374e-c245-499b-bff7-3554f820e84f', '34018bf6-cca6-46d4-a479-0734855bfe3a']],
    '秀才少女': ['c3aacf9a-a6b5-438a-abbc-f21d23820e16', ['09ee78a4-49f5-45fd-8bb3-dfdae0e37b7d', 'f8e2d31b-5647-4e72-ba55-38c60e5bef72', 'b6579905-6729-4612-a3e5-d2f17bca569a', '9f20aefd-79f0-4889-b4a2-b13094a73cca']],
    'ギャル少女': ['c26b1fb0-c327-4ca4-983c-c4842fcec0aa', ['85dede86-8943-4649-be18-4b83a42341f9', '01a5fd79-dc14-4c49-9779-1c17c70a524c', 'b2c66b52-0055-492c-b661-0c020856a163', '038752d7-0157-408a-9298-c6a31e6092b1']],
    '芸術少女': ['48e758a9-36aa-4762-9cc7-daaa44974fef', ['1611bbc0-8db9-43bb-af26-cdd9485b75cb', 'a5cfb1f9-ec00-4647-8301-ab2ae64a1dd4', '1a7ccda4-77a7-4992-b936-9b8d7d7b1739', '8bd2d185-1cca-4ef3-810b-1d4a2a42c48b']],
    'わんぱく少女': ['a0b675fb-d663-4b2c-aabb-e1d9b2f86f80', ['a3847206-2c0f-41e4-a791-bb8cddc001cb', 'bdd98594-1704-42a7-8d89-a6b4547d0861', '3f8395f3-044c-4650-84b0-1c8fd8ae5814', 'f2796fbc-fabc-47c9-9064-2436c809a0d6']],
  };
  */
  // 前（SD の前の体）：const KID_ADJ = { 'ギャル少女': 0.9 };               // 公園のページと同じ大きさの手直し
  //   KID_M：1 m が街のいくつになるか（小学期の街 machi3d_shou.js と同じ倍率）。SD の 6 人は本当の身長（頭まで 85cm ほど）でそろえて作ってあるので、同じ倍率を掛けるだけ
  const KID_M = 1.507, KID_SE = 0.85 * KID_M, KID_NOBI = KID_SE - 1.407;   // KID_SE：背の高さ／KID_NOBI：前の体（1.407）より低くなった分（名札・寄りのカメラを、その分だけ下げる）

  // ---- 道：マスの点 ----
  // 街の区画に沿って、手前の通り → 右の角を奥へ → 真ん中の通りを左へ → 左の角を奥へ → 奥の通りを右へ → 右の角を奥へ行くとゴール
  const CELLS = [];
  for (let x = 0; x <= 7; x++) CELLS.push([x, 0]);
  CELLS.push([7, 1], [7, 2]);
  for (let x = 7; x >= 0; x--) CELLS.push([x, 3]);
  CELLS.push([0, 4], [0, 5]);
  for (let x = 0; x <= 7; x++) CELLS.push([x, 6]);
  CELLS.push([7, 7], [7, 8], [7, 9]);
  if (CELLS.length !== SQUARES.length) return;         // 盤のマスの数が変わったら、道を作り直すまで一覧で遊ぶ
  const NODES = CELLS.map(([cx, cz], i) => ({ i, pos: new THREE.Vector3(cx * SP, 0, -cz * SP), next: i < CELLS.length - 1 ? [i + 1] : [] }));
  const SLOT = [[-0.5, 0.45], [0.5, 0.45], [-0.5, -0.5], [0.5, -0.5]];   // 同じマスに何人いても重ならないよう、1 マスを 4 つに分けて立つ
  const headYaw = sq => { const k = Math.min(sq, NODES.length - 2), a = NODES[k].pos, b = NODES[k + 1].pos; return Math.atan2(b.x - a.x, b.z - a.z); };   // そのマスから先へ進む向き（ゴールは、来た向き）
  // const standPos = (sq, i) => NODES[sq].pos.clone().add(new THREE.Vector3(SLOT[i][0], 0.06, SLOT[i][1]));   ← 前（2026-12-27 まで）
  // 2026-12-27：4 人が同じマスに集まると、カメラ（ななめ前）から見て前後に重なり、奥の子が隠れた（SD は頭が大きいので、よけいに）→ カメラから見て、左から 1P・2P・3P・4P、手前と奥に互い違いに立つ
  const TACHI = [[-0.75, 0.45], [-0.25, -0.45], [0.25, 0.45], [0.75, -0.45]];   // カメラから見て［右へ, 手前へ］
  const standPos = (sq, i) => { const y = headYaw(sq) + CAM.mawari + Math.PI, bx = Math.sin(y), bz = Math.cos(y), [m, t] = TACHI[i]; return NODES[sq].pos.clone().add(new THREE.Vector3(bz * m + bx * t, 0.06, -bx * m + bz * t)); };

  // ---- 画面 ----
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  wrap.appendChild(renderer.domElement);
  // 2026-12-18「幼児期マップも同様にして」：小学期の街（machi3d_shou.js）と同じく、模型を部屋の明かりで撮ったように見せる。
  //   まっすぐな明るさの整え（LinearToneMapping。ACES は暗い色の絵をまっ黒に沈めたので使わない）を入れ、空からの白い光を弱めて、少し暖かい太陽を強める。
  //   背景は空の水色をやめ、模型を置いた部屋のような、落ち着いた灰色。前の明かりは下に残す
  renderer.toneMapping = THREE.LinearToneMapping; renderer.toneMappingExposure = 0.85;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#cfccc6');   // 前：const scene = new THREE.Scene(); scene.background = new THREE.Color('#e4f1fa');
  const cam = new THREE.PerspectiveCamera(CAM.fov, 16 / 10, 0.5, 200);
  // 明かりは公園のページと同じ（← 2026-12-18 まで）
  // scene.add(new THREE.HemisphereLight(0xffffff, 0xe6ddd4, 2.2));
  // const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(9 + 13, 26, -12 + 17); sun.target.position.set(9, 0, -12); scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight(0xeef3f8, 0xcfc4b6, 1.6));
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.8); sun.position.set(9 + 13, 26, -12 + 17); sun.target.position.set(9, 0, -12); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 90 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  // 前：const fill = new THREE.DirectionalLight(0xffffff, 0.6); fill.position.set(-12, 6, -9); scene.add(fill);
  const fill = new THREE.DirectionalLight(0xdfe8f2, 0.5); fill.position.set(-12, 6, -9); scene.add(fill);   // 2026-12-18：影の側を、少し青みのある弱い光で起こす（小学期と同じ）

  const MATS = new Map();
  const mat = c => MATS.get(c) || MATS.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 1, metalness: 0 })).get(c);
  function box(parent, w, h, d, color, x, y, z, shadow = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color)); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  }
  // 文字の札（看板・マスの絵・名札）
  function textTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const FONT = '"Yu Gothic UI","Meiryo","Segoe UI",sans-serif';
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  // ---- 地面と道 ----
  const town = new THREE.Group(); scene.add(town);
  // { const g = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), mat(C.grass)); g.rotation.x = -Math.PI / 2; g.position.set(9, -0.02, -12); g.receiveShadow = true; town.add(g); }
  // 2026-12-18「幼児期マップも同様にして」：小学期の街と同じく、町を 1 枚のジオラマの台に載せる（前は上の、どこまでも続く芝生）。
  //   台は、町の物の広がり（x -4.2〜26.8・z -25.0〜4.7。2026-12-18 に測った）のまわりに少し足した四角。上の面は芝生（高さは前の芝生と同じ -0.02）、
  //   ふちは土の断面（上の明るい土と下の暗い土）、いちばん下は木の台。台の横の面は影を受けない（白い点々が出る）。下の暗い土は、上下の箱と横の面が重ならないよう、ほんの少し小さくする
  const BAN = { x0: -6, x1: 28.5, z0: 6.5, z1: -27, tsuchi: 0.9, ki: 0.7, y: -0.02 };
  { const w = BAN.x1 - BAN.x0, d = BAN.z0 - BAN.z1, cx = (BAN.x0 + BAN.x1) / 2, cz = (BAN.z0 + BAN.z1) / 2, y = BAN.y;
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(C.grass)); g.rotation.x = -Math.PI / 2; g.position.set(cx, y, cz); g.receiveShadow = true; g.userData.dio = true; town.add(g);   // 芝生（dio：下の「動かない街をまとめる」から外す。絵を貼るので、絵の位置を消されないように）
    box(town, w, 0.27, d, '#7a5e42', cx, y - 0.145, cz, false).receiveShadow = false;                                               // 土の断面（上の明るい土）
    box(town, w - 0.004, BAN.tsuchi - 0.2, d - 0.004, '#4e3c2c', cx, y - 0.26 - (BAN.tsuchi - 0.25) / 2, cz, false).receiveShadow = false;   // 土の断面（下の暗い土）
    box(town, w, BAN.ki, d, '#9a7650', cx, y - 0.01 - BAN.tsuchi - BAN.ki / 2, cz, false).receiveShadow = false; }                   // 木の台
  // 2026-12-18「１と２を進めて」：ジオラマの台の芝生と横（土の断面・木の台）に、Higgsfield で描いた絵を貼る（小学期の街と同じ絵。machi_dio_tex_data.js の window.MACHI_DIO_TEX）。
  //   絵は、ふちで鏡のように折り返してくり返す。芝生は絵 1 枚が 7 m 四方。台の横は、台のまわり 4 面に板を貼る（上の箱より 0.003 外）。読めない時は、今までの色のまま
  (async () => { if (!window.MACHI_DIO_TEX) await new Promise(done => { const s = document.createElement('script'); s.src = 'machi_dio_tex_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
    const T = window.MACHI_DIO_TEX; if (!T) return;
    const yomu = async src => { const t = await new THREE.TextureLoader().loadAsync(src); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 8; return t; };
    const W = BAN.x1 - BAN.x0, D = BAN.z0 - BAN.z1, cx = (BAN.x0 + BAN.x1) / 2, cz = (BAN.z0 + BAN.z1) / 2, e = 0.003, y = BAN.y;
    const m = mat(C.grass); m.map = await yomu(T.shiba); m.map.repeat.set(W / 7, D / 7); m.color.set('#ffffff'); m.needsUpdate = true;
    const tsuchi = new THREE.MeshStandardMaterial({ map: await yomu(T.tsuchi), roughness: 1, metalness: 0 }), ki = new THREE.MeshStandardMaterial({ map: await yomu(T.ki), roughness: 0.7, metalness: 0 });
    const obi = (mt, h, yc) => [[W, cx, BAN.z0 + e, 0], [W, cx, BAN.z1 - e, Math.PI], [D, BAN.x1 + e, cz, Math.PI / 2], [D, BAN.x0 - e, cz, -Math.PI / 2]].forEach(([len, x, z, ry]) => {
      const g = new THREE.PlaneGeometry(len, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len / (h * 16 / 9));
      const p = new THREE.Mesh(g, mt); p.position.set(x, yc, z); p.rotation.y = ry; town.add(p); });
    obi(tsuchi, BAN.tsuchi + 0.01, y - (BAN.tsuchi + 0.01) / 2); obi(ki, BAN.ki, y - 0.01 - BAN.tsuchi - BAN.ki / 2);
    // 2026-12-19「幼児期のマップも、小学期のマップように縁石と道にレンガを。」：道の板（C.road の材質）に、小学期と同じ赤茶のブロック敷きの絵（hodou）を貼る。
    //   ブロックの目地がずれないよう、折り返さずにくり返す。絵の位置は、道の板を作る所で、街の x・z から決めてある（HODOU）
    if (T.hodou) { const r = mat(C.road); r.map = await yomu(T.hodou); r.map.wrapS = r.map.wrapT = THREE.RepeatWrapping; r.color.set('#ffffff'); r.needsUpdate = true; }
  })().catch(e => console.warn('[街] ジオラマの絵を貼れなかった（色のまま）', e));
  // 前：NODES.forEach(n => { box(town, SP + 0.2, 0.04, SP + 0.2, C.stone, n.pos.x, n.pos.y, n.pos.z, false); box(town, SP - 0.14, 0.04, SP - 0.14, C.road, n.pos.x, n.pos.y + 0.02, n.pos.z, false); });
  // 2026-12-19「幼児期のマップも、小学期のマップように縁石と道にレンガを。」：小学期の街（machi3d_shou.js）と同じ作りにする。
  //   道の板は、マスどうしすき間なくつなぐ（前は、灰色の石の板の上に少し小さい道の板を載せ、マスの境目に灰色の筋が出ていた）。板には、下の絵の読み込みで、赤茶のブロック敷きの絵（hodou）を貼る。
  //   道のマスの 4 辺のうち、となりが道でない辺に、明るい灰色の縁石（幅 0.14・高さ 0.1）を通す。道が曲がる所・行き止まりの外側の角は半径 0.6 で丸め（板も縁石も）、
  //   内側の角（道が L 字に回りこむ角）は、2 本の縁石を手前で止めて 4 分の 1 の輪でつなぐ。形の決めは小学期と同じ。
  //   道の板の上の面は、前と同じ高さ 0.04（マスの絵は 0.05、子どもは 0.06）。板と縁石の下は、台の芝生の高さ（-0.02）まで下ろす。
  //   道の板は 1 つの形にまとめ、絵の位置を街の x・z から決める（下の「動かない街をまとめる」は絵の位置を消すので、dio を付けて外す）
  const HODOU = 3.2;                                     // ブロック敷きの絵 1 枚が、街の何 m 四方になるか（小学期と同じ）
  { const MICHI_JI = new Set(CELLS.map(([x, z]) => x + ',' + z)), michiAru = (x, z) => MICHI_JI.has(x + ',' + z);
    const KADO_R = 0.6, HABA = 0.14, TAKA = 0.1, UCHI_R = 0.4, ENSEKI = '#cfccc4', Y0 = -0.02, ITA = 0.06, SOTO = 0.005, oita = new Set(), ita = [];   // Y0：板と縁石の下／ITA：板の厚み（上の面が 0.04）
    const maruKado = (x, z) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].filter(([sx, sz]) => !michiAru(x + sx, z) && !michiAru(x, z + sz));   // 丸める角（マスの向きの x・z の符号）
    const KADO_A = { '1,-1': -Math.PI / 2, '1,1': 0, '-1,1': Math.PI / 2, '-1,-1': Math.PI };   // 角ごとの、丸めの始まりの角度（反時計回り）
    const katachi = (sh, h) => { const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 12 }); g.rotateX(-Math.PI / 2); return g; };   // 形の y が、マスの +z（街の -z）になる
    const enseki = (g, x, z) => { const m = new THREE.Mesh(g, mat(ENSEKI)); m.position.set(x, Y0, z); m.castShadow = false; m.receiveShadow = true; town.add(m); };
    const kadoMaruIta = (hh, r, maru) => { const s = new THREE.Shape(); let hajime = true;              // 角の丸い四角（maru の角だけ丸める）
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const p = maru.some(([a, b]) => a === sx && b === sy) ? null : [sx * hh, sy * hh];
        if (p) { if (hajime) s.moveTo(...p); else s.lineTo(...p); hajime = false; continue; }
        const cx = sx * (hh - r), cy = sy * (hh - r), a = KADO_A[sx + ',' + sy], p0 = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
        if (hajime) s.moveTo(...p0); else s.lineTo(...p0); hajime = false; s.absarc(cx, cy, r, a, a + Math.PI / 2, false); }
      s.closePath(); return s; };
    CELLS.forEach(([x, z], i) => { const P = NODES[i].pos, maru = maruKado(x, z);
      const g = maru.length ? katachi(kadoMaruIta(SP / 2, KADO_R, maru), ITA) : new THREE.BoxGeometry(SP, ITA, SP).translate(0, ITA / 2, 0);   // 道の板
      g.translate(P.x, Y0, P.z); ita.push(g.index ? g.toNonIndexed() : g);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (michiAru(x + dx, z + dz)) continue;   // 縁石：となりが道でない辺
        const m = (sx, sz) => maru.some(([a, b]) => a === sx && b === sz) ? KADO_R : 0;
        const uchi = (ex, ez) => michiAru(x + ex, z + ez) && michiAru(x + ex + dx, z + ez + dz);          // 辺のはしの先で、道が L 字に回りこむか
        const ue = UCHI_R - HABA, e0 = dx ? [0, -1] : [-1, 0], e1 = dx ? [0, 1] : [1, 0];
        for (const [ex, ez] of [e0, e1]) { if (!uchi(ex, ez)) continue;                                   // 内側の角：4 分の 1 の輪（外の半径 UCHI_R、幅 HABA）
          const k = (x * 2 + dx + ex) + ',' + (z * 2 + dz + ez); if (oita.has(k)) continue; oita.add(k);   // 同じ角を、もう 1 本の縁石の側から 2 度作らない
          const vx = (dx + ex) * SP / 2, vy = (dz + ez) * SP / 2, cx = vx + (dx - ex) * ue, cy = vy + (dz - ez) * ue;
          const aF = Math.atan2(-dz, -dx), aT = Math.atan2(ez, ex), cw = !((-dx) * ez - (-dz) * ex > 0), sh = new THREE.Shape();
          sh.moveTo(cx + UCHI_R * Math.cos(aF), cy + UCHI_R * Math.sin(aF)); sh.absarc(cx, cy, UCHI_R, aF, aT, cw);
          sh.lineTo(cx + ue * Math.cos(aT), cy + ue * Math.sin(aT)); sh.absarc(cx, cy, ue, aT, aF, !cw); sh.closePath();
          enseki(katachi(sh, TAKA - Y0), P.x, P.z); }
        const a0 = Math.max(dx ? m(dx, -1) : m(-1, dz), uchi(...e0) ? ue : 0), a1 = Math.max(dx ? m(dx, 1) : m(1, dz), uchi(...e1) ? ue : 0), L = SP - a0 - a1, s = (a0 - a1) / 2;   // 丸めた角・内側の角の側は手前で止める
        const bg = new THREE.BoxGeometry(dx ? HABA + SOTO : L, TAKA - Y0, dx ? L : HABA + SOTO);         // 外の面を、道の板の横の面より少し外へ（同じ所だと面がちらつく）
        enseki(bg.translate(0, (TAKA - Y0) / 2, 0), P.x + (dx ? dx * (SP / 2 - HABA / 2 + SOTO / 2) : s), P.z - (dx ? s : dz * (SP / 2 - HABA / 2 + SOTO / 2)));   // マスの z は、街の -z
      }
      for (const [sx, sz] of maru) {                                                                      // 丸めた角の縁石：4 分の 1 の輪（外の半径 KADO_R、幅 HABA）
        const cx = sx * (SP / 2 - KADO_R), cy = sz * (SP / 2 - KADO_R), a = KADO_A[sx + ',' + sz], r0 = KADO_R - HABA, R1 = KADO_R + SOTO, sh = new THREE.Shape();
        sh.moveTo(cx + R1 * Math.cos(a), cy + R1 * Math.sin(a)); sh.absarc(cx, cy, R1, a, a + Math.PI / 2, false);
        sh.lineTo(cx + r0 * Math.cos(a + Math.PI / 2), cy + r0 * Math.sin(a + Math.PI / 2)); sh.absarc(cx, cy, r0, a + Math.PI / 2, a, true); sh.closePath();
        enseki(katachi(sh, TAKA - Y0), P.x, P.z); }
    });
    const all = mergeGeometries(ita, false), pos = all.attributes.position, uv = new Float32Array(pos.count * 2);   // 道の板を 1 つにまとめ、絵の位置を街の x・z から決める（板の境目で模様がずれない）
    for (let k = 0; k < pos.count; k++) { uv[k * 2] = pos.getX(k) / HODOU; uv[k * 2 + 1] = -pos.getZ(k) / HODOU; }
    all.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const michi = new THREE.Mesh(all, mat(C.road)); michi.receiveShadow = true; michi.userData.dio = true; town.add(michi); }

  // マスの札：種類で色を分け、能力の動く数を大きく書く（出来事の文は、マスに矢印を乗せると出る）
  // 2026-12-11 kumori：曇りのマス（masu.js の kumori。上がるか下がるか半々）
  const KIND = q => q.goal ? 'goal' : q.park ? 'park' : q.duel ? 'duel' : q.start ? 'start' : q.kumori ? 'kumori' : Object.values(q.d || {}).reduce((a, v) => a + v, 0) < 0 ? 'down' : 'up';
  const KCOL = { kumori: ['#f1f2f5', '#6b7280'], up: ['#ffffff', '#1f7a4d'], down: ['#fdecea', '#b42318'], park: ['#eaf1fc', '#2f6fd0'], duel: ['#fdf1e7', '#d9772b'], start: ['#f1f2f5', '#6b7280'], goal: ['#eaf1fc', '#2f6fd0'] };
  const plates = [];
  SQUARES.forEach((q, i) => {
    const kind = KIND(q), [bg, fg] = KCOL[kind];
    const tex = textTex(256, 256, (g, w, h) => {
      // 前：g.fillStyle = C.road; g.fillRect(0, 0, w, h);    // 角の丸みの外は、道の色（塗らないと黒くなる）
      // 2026-12-19「幼児期のマップも、小学期のマップように縁石と道にレンガを。」：道にブロック敷きの絵を貼ったので、角の丸みの外は塗らずに透かす（下の札の材質を transparent に。小学期の矢印の札と同じ）
      g.fillStyle = bg; rrect(g, 6, 6, w - 12, h - 12, 26); g.fill(); g.lineWidth = 12; g.strokeStyle = fg; g.stroke();
      g.fillStyle = '#6b7280'; g.font = `700 40px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'top'; if (!q.start) g.fillText(i, 26, 22);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      const lines = kind === 'park' ? ['公園'] : kind === 'duel' ? ['対決'] : kind === 'goal' ? ['ゴール'] : kind === 'start' ? ['スタート'] : typeof sqFuda === 'function' && sqFuda(q) ? sqFuda(q) /* 2026-12-12 イベントを入れた盤では、天気の名前（晴れ・曇り・雨） */ : kind === 'kumori' ? [q.kumori.stat + ' ？'] : Object.entries(q.d).map(([s, v]) => `${s} ${v > 0 ? '+' : '−'}${Math.abs(v)}`);
      const big = lines.length === 1 && lines[0].length <= 2 ? 96 : lines.length === 1 && lines[0].length <= 4 ? 60 : 52;
      lines.forEach((t, k) => { g.font = `700 ${big}px ${FONT}`; g.fillText(t, w / 2, h / 2 + 18 + (k - (lines.length - 1) / 2) * (big + 10), w - 40); });
    });
    // 前：const p = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.95), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0 }));
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.95), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0, transparent: true }));   // 2026-12-19：角の丸みの外を透かす（上）
    p.rotation.x = -Math.PI / 2; p.position.copy(NODES[i].pos).add(new THREE.Vector3(0, 0.05, 0)); p.receiveShadow = true; p.userData.sq = i; p.userData.kind = kind; p.userData.fuda = tex; town.add(p); plates.push(p);
  });

  // 2026-12-11「Bの立体は３Dマップに合っている気もする。一度、置いてみてもらうことできるかな？」：マスの絵の案（masu_e → machi_masu_data.js。make_masu_data.mjs が作る）を、マスの板に貼って見比べる。
  //   絵は平らな板に貼るだけ（立体にはしていない）。「字は乗せなくていい」ので、番号も能力の数も乗せない（出来事の文は、今までどおりマスに矢印を乗せると出る）。
  //   晴れ＝能力が上がるマス／雨＝下がるマス／対決／みんなで＝公園マス。曇り（どちらか分からない）のマスは、盤にまだ無いので出ない。スタートとゴールは絵が無いので、字の札のまま。
  //   どの組を出すか：ページの ?masu=b（立体のおもちゃ）・c（絵本）・ji（今までの字の札）→ 無ければ、前に選んだ物（machi.html の切り替えで選ぶと覚える）→ それも無ければ b
  // 2026-12-11「Cで進めよう」：C（絵本。クレヨンと水彩）に決まった。いつも C を出す（選んだ物を覚える仕組みと、machi.html の切り替えは外した）。
  //   見比べたい時だけ、ページの ?masu=b（立体のおもちゃ）・?masu=ji（前の字の札）で替えられる。スタート（芽）とゴール（旗）の絵も C に足した。
  const MASU_KEY = { up: 'hare', down: 'ame', kumori: 'kumori', duel: 'taiketsu', park: 'minna', start: 'start', goal: 'goal' };   // 2026-12-11 曇りのマスを盤に入れたので、kumori も出る
  const MASU_SET = { b: { r: 0.085 }, c: { r: 0.06 } };   // r：角の丸み（絵の幅との比。丸みの外は道の色にする）
  const MASU_PX = 512, PIC = {};
  function picTex(set, key) {
    const id = set + '/' + key; if (PIC[id]) return PIC[id];
    // 前：const t = PIC[id] = textTex(MASU_PX, MASU_PX, (g, w, h) => { g.fillStyle = C.road; g.fillRect(0, 0, w, h); });
    const t = PIC[id] = textTex(MASU_PX, MASU_PX, () => {});   // 2026-12-19「…縁石と道にレンガを。」：角の丸みの外は、道の色で塗らずに透かす（道のブロック敷きの絵が見える）
    const im = new Image();
    im.onload = () => { const g = t.image.getContext('2d'), w = MASU_PX; g.save(); rrect(g, 3, 3, w - 6, w - 6, MASU_SET[set].r * w); g.clip(); g.drawImage(im, 0, 0, w, w); g.restore(); t.needsUpdate = true; };
    im.src = window.MASU_E[set][key];
    return t;
  }
  let masuNow = 'ji';
  async function setMasu(name) {
    name = MASU_SET[name] ? name : 'ji';
    if (name !== 'ji' && !window.MASU_E) await new Promise(done => { const s = document.createElement('script'); s.src = 'machi_masu_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
    if (name !== 'ji' && !(window.MASU_E && window.MASU_E[name])) name = 'ji';   // 絵が読めない時は、字の札のまま
    plates.forEach(p => { const key = MASU_KEY[p.userData.kind], pic = name !== 'ji' && key && window.MASU_E[name][key]; p.material.map = pic ? picTex(name, key) : p.userData.fuda; p.material.needsUpdate = true; });
    masuNow = name; wrap.dataset.masu = name;
    return name;
  }
  let AME = false; const masuAme = on => plates.forEach(p => { const t = p.userData.kind; if (t === 'up' || t === 'kumori') p.material.map = picTex(masuNow, on ? 'ame' : MASU_KEY[t]); });   // 病気の子の番の間、晴れと曇りのマスを雨の絵にする（2026-12-29「幼児も病気の仕組みを入れて」。小学期の街と同じ）
  setMasu(new URLSearchParams(location.search).get('masu') || 'c');

  // ---- 建物（仮：箱と屋根の積み木。正面は手前＝カメラの方を向く）----
  function gable(w, d, h, color) {                    // 棟が横に走る三角の屋根（手前の面が見える）
    const a = [-w / 2, 0, d / 2], b = [w / 2, 0, d / 2], c = [w / 2, 0, -d / 2], e = [-w / 2, 0, -d / 2], l = [-w / 2, h, 0], r = [w / 2, h, 0];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, r, a, r, l, c, e, l, c, l, r, e, a, l, b, c, r].flat(), 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat(color)); m.castShadow = true; m.receiveShadow = true; return m;
  }
  function sign(text, w, h = 0.34) {                  // 看板（ひらがな）
    const tex = textTex(512, Math.round(512 * h / w), (g, W, H) => { g.fillStyle = '#fffdf6'; rrect(g, 4, 4, W - 8, H - 8, H * 0.22); g.fill(); g.lineWidth = 8; g.strokeStyle = '#8c6647'; g.stroke();
      g.fillStyle = '#3d3226'; g.font = `700 ${Math.round(H * 0.62)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + H * 0.04, W - 30); });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0 }));
  }
  function windowAt(g, x, y, z, s = 0.36) { box(g, s + 0.08, s + 0.08, 0.04, C.white, x, y, z, false); box(g, s, s, 0.05, C.glass, x, y, z + 0.005, false); }
  // 家・店・大きな建物。o：{ w, d, h, wall, roof, type: 'house'|'shop'|'big', name（看板）, awning（ひさしの色）, floors }
  function building(o) {
    const g = new THREE.Group(), w = o.w || 2.0, d = o.d || 1.9, floors = o.floors || 1, h = o.h || (floors === 2 ? 2.1 : 1.35), front = d / 2 + 0.02;
    box(g, w, h, d, o.wall, 0, h / 2, 0);
    box(g, w + 0.06, 0.12, d + 0.06, C.stone, 0, 0.06, 0, false);                                  // 土台
    if (o.type === 'house') { const r = gable(w + 0.34, d + 0.34, 0.78, o.roof); r.position.y = h; g.add(r); }
    else { box(g, w + 0.12, 0.16, d + 0.12, o.roof, 0, h + 0.08, 0); }                             // 店・大きな建物は平らな屋根
    const doorX = o.type === 'house' ? -w * 0.2 : 0;
    box(g, 0.44, 0.74, 0.05, C.door, doorX, 0.12 + 0.37, front, false);
    const xs = o.type === 'house' ? [w * 0.22] : w > 3 ? [-w * 0.34, -w * 0.18, w * 0.18, w * 0.34] : [-w * 0.3, w * 0.3];
    xs.forEach(x => windowAt(g, x, 0.75, front));
    if (floors === 2) (w > 3 ? [-w * 0.34, -w * 0.17, 0, w * 0.17, w * 0.34] : [-w * 0.26, w * 0.26]).forEach(x => windowAt(g, x, 1.62, front));
    if (o.awning) { const a = box(g, w * 0.92, 0.05, 0.5, o.awning, 0, 1.12, front + 0.2); a.rotation.x = 0.32; }
    if (o.name) { const s = sign(o.name, Math.min(w * 0.8, 0.3 + o.name.length * 0.27)); s.position.set(0, o.awning ? 1.5 : h - 0.26, front + 0.03); if (o.awning && h < 1.7) s.position.y = h + 0.3; g.add(s);
      if (o.awning && h < 1.7) box(g, s.geometry.parameters.width + 0.1, 0.44, 0.06, C.wood, 0, h + 0.3, front - 0.02, false); }
    g.position.set(o.x * SP, 0, o.z); town.add(g); return g;
  }
  const WALL = ['#f7ead2', '#f6dcdc', '#dce9f5', '#e4f1dc', '#fff1c2', '#efe4f5'], ROOF = [C.red, C.blue, C.brick, C.green, '#8a7fb5'];
  const house = (x, z, k, floors = 1) => building({ type: 'house', x, z, wall: WALL[k % WALL.length], roof: ROOF[(k * 2 + 1) % ROOF.length], floors, w: 1.9 + (k % 3) * 0.12 });
  const rowZ = cz => -cz * SP - 2.45;                  // 通りの奥側に並ぶ建物の真ん中（正面が通りを向く）
  function toyTown() {                                 // 積み木の建物を並べる（Meshy-7 のモデルが読めなかった時だけ）
  const before = new Set(town.children);
  // 手前の通り（スタート〜7）：おうちから出発。幼稚園（かけっこ・おゆうぎ会）、本屋（絵本）、びょういん（注射）
  building({ type: 'house', x: 0, z: rowZ(0), wall: WALL[0], roof: C.red, name: 'おうち', floors: 2 });
  building({ type: 'big', x: 1.55, z: rowZ(0), w: 4.3, d: 2.0, wall: '#fff1c2', roof: C.red, name: 'ようちえん', floors: 2 });
  building({ type: 'shop', x: 3.2, z: rowZ(0), wall: WALL[2], roof: C.blue, name: 'ほんや', awning: C.blue });
  house(4.15, rowZ(0), 3); house(5.0, rowZ(0), 1, 2);
  building({ type: 'big', x: 8.25, z: -0.9, w: 2.6, d: 2.0, wall: C.white, roof: C.green, name: 'びょういん', floors: 2 });
  // 真ん中の通り（10〜17）：やおや（野菜）、ふくや（新しい服）
  house(7.0, rowZ(3), 2); house(5.0, rowZ(3), 4, 2);
  building({ type: 'shop', x: 4.05, z: rowZ(3), wall: WALL[3], roof: C.green, name: 'やおや', awning: C.green });
  house(3.1, rowZ(3), 0);
  building({ type: 'shop', x: 1.0, z: rowZ(3), wall: WALL[1], roof: C.red, name: 'ふくや', awning: C.red });
  house(-1.05, -3 * SP + 0.4, 5, 2);
  // 奥の通り（20〜27）：おんがくきょうしつ（歌）。その右は最終の公園
  building({ type: 'shop', x: 1.25, z: rowZ(6), w: 2.5, wall: WALL[5], roof: '#8a7fb5', name: 'おんがく', awning: '#8a7fb5' });
  house(8.2, -6 * SP - 0.6, 1); house(8.25, -3 * SP - 0.3, 3, 2);
  // 並べた積み木を、材質ごとに 1 つへまとめる（看板はそのまま）
  town.updateMatrixWorld(true); const ms = []; town.children.filter(c => !before.has(c)).forEach(c => c.traverse(o => { if (o.isMesh && !o.material.map) ms.push(o); }));
  const baked = bake(ms, false); ms.forEach(o => o.parent.remove(o)); town.add(baked);
  }

  // 対決マスの横：ひろば（石だたみに、紅白の旗）
  function plaza(x, z, sq) {
    const g = new THREE.Group(); box(g, 2.2, 0.05, 1.9, C.stone, 0, 0.025, 0, false);
    [[-0.75, C.red], [0.75, C.white]].forEach(([px, c]) => { box(g, 0.06, 1.7, 0.06, C.iron, px, 0.85, -0.5); box(g, 0.56, 0.36, 0.03, c, px + 0.3, 1.5, -0.5); });
    const s = sign('ひろば', 1.1); s.position.set(0, 0.62, 0.5); g.add(s); box(g, 0.07, 0.5, 0.07, C.wood, -0.4, 0.25, 0.48, false); box(g, 0.07, 0.5, 0.07, C.wood, 0.4, 0.25, 0.48, false);
    g.position.set(x * SP, 0, z); g.rotation.y = headYaw(sq) + Math.PI; town.add(g);   // 札は、歩いて来る子の方（カメラの方）を向く
  }
  // 2026-12-11「広場は駐車場にしよう。今のままだと何かよくわからない」：ひろばは置かない（前は plaza(6.0, rowZ(3), 11); plaza(0.0, rowZ(6), 20);）
  // ---- 駐車場 ----
  // 2026-12-11「病院の横には駐車場があって、車が停まっている感じにしたい」「広場は駐車場にしよう」
  //   cx・cz：敷地の左手前のマス／cols：横のマスの数（奥行きは 1 マス）／n：停められる台数／open：入口（'mae'＝通り側がそのまま入口、'hidari'＝左のはし。病院の横は、左の道から入る）
  //   2026-12-11「車のサイズは、家を基準に小さく作って欲しい」：家の幅 2.1 が 7〜8m ほどなので、車は長さ 1.1〜1.2・幅 0.5 ほど。1 台ぶんの枠（PARK_W × PARK_L）も、その車に合う広さ（実物の 2.5m × 5m の比）
  //   車は奥（北）に頭を向けて停める。停める場所は PARK_SPOTS に入れておき、車のモデルが出来たらそこへ置く
  const ASPHALT = '#9a9da3', PARK_SPOTS = [], PARK_W = 0.72, PARK_L = 1.45;
  function parking(cx, cz, cols, n, open) {
    const W = cols * SP - 0.3, D = SP - 0.3, x = (cx + (cols - 1) / 2) * SP, z = -cz * SP, g = new THREE.Group(), left = open === 'hidari';
    box(g, W, 0.05, D, ASPHALT, 0, 0.025, 0, false);
    const xa = -W / 2 + 0.15 + (left ? 0.35 : 0), xb = W / 2 - 0.15, sw = Math.min(PARK_W, (xb - xa) / n), x0 = (xa + xb) / 2 - sw * n / 2, len = PARK_L, zb = -D / 2 + 0.14;
    for (let i = 0; i <= n; i++) box(g, 0.05, 0.012, len, C.white, x0 + i * sw, 0.056, zb + len / 2, false);                        // 白い線
    for (let i = 0; i < n; i++) { box(g, 0.4, 0.07, 0.08, C.stone, x0 + (i + 0.5) * sw, 0.085, zb + 0.14, false);                    // 車止め
      PARK_SPOTS.push({ x: x + x0 + (i + 0.5) * sw, head: z + zb + 0.2, w: sw }); }
    box(g, W, 0.1, 0.08, C.stone, 0, 0.1, -D / 2 + 0.04, false); box(g, 0.08, 0.1, D, C.stone, W / 2 - 0.04, 0.1, 0, false);       // ふちの石（奥・右）
    if (left) { box(g, W, 0.1, 0.08, C.stone, 0, 0.1, D / 2 - 0.04, false); box(g, 0.08, 0.1, D - 0.75, C.stone, -W / 2 + 0.04, 0.1, -0.375, false); }
    else box(g, 0.08, 0.1, D, C.stone, -W / 2 + 0.04, 0.1, 0, false);
    // 「P」の標識：入口の角に、入って来る方を向けて立てる
    const p = new THREE.Group(); box(p, 0.05, 1.3, 0.05, C.iron, 0, 0.65, 0); box(p, 0.46, 0.46, 0.04, '#2f6fd0', 0, 1.3, 0.03);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, map: textTex(128, 128, (c, w, h) => { c.fillStyle = '#2f6fd0'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#fff'; c.lineWidth = 6; rrect(c, 7, 7, w - 14, h - 14, 12); c.stroke(); c.fillStyle = '#fff'; c.font = `700 96px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', w / 2, h / 2 + 6); }) }));
    face.position.set(0, 1.3, 0.052); p.add(face);
    if (left) { p.position.set(-W / 2 + 0.14, 0, D / 2 - 0.16); p.rotation.y = -Math.PI / 2; } else p.position.set(W / 2 - 0.16, 0, D / 2 - 0.14);
    g.add(p); g.position.set(x, 0, z); town.add(g);
  }
  parking(8, 0, 2, 6, 'hidari');                       // 病院の横（病院は、この奥の 8〜9・1〜2 に移した）
  // 前（2026-12-20 の入れ替えの前）：parking(6, 4, 1, 3, 'mae'); parking(0, 7, 1, 3, 'mae');   // 前は「ひろば」だった所（対決マス 11・20 の奥）
  parking(7.05, 4, 1, 3, 'mae'); parking(0, 7, 1, 3, 'mae');   // 2026-12-20「真ん中の駐車場と右側の家を入れ替えて、ゴール傍の日本家屋から歩道まで道を繋げて、木を左側に、街灯を右の角へ移動させて」：真ん中の駐車場を、右どなりの片流れ屋根の家と入れ替えた（10 マス目の角の奥）
  // ---- 公園マスの奥の、小さな公園 ----
  // 2026-12-11「マス目用の公園があるけど、看板が入り口側を向いてないのが気になるのと、そんな門みたいな看板は実在しないと思うので、もう少し、それっぽく作って欲しい」
  //   街の小さな公園らしく：生け垣で囲い、通り側に入口（車止めの輪 2 つ）、入口の横に低い石の園名板（通りの方を向く）、中に遊具・ベンチ・花だん・木。
  //   遊具と木は公園のモデルの部品（addScenery で置く）。MINI に、置く場所と遊具の種類を入れておく
  const MINI = [], PARK_SOIL = '#e4cfa3';
  function nameStone(text) {                           // 園名板：低い石に、彫った字
    const g = new THREE.Group(); box(g, 0.9, 0.34, 0.2, C.stone, 0, 0.17, 0); box(g, 1.0, 0.06, 0.28, C.stone, 0, 0.03, 0, false);
    const tex = textTex(512, 160, (c, w, h) => { c.fillStyle = '#d8d3c8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b9b3a6'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20);
      c.fillStyle = '#3a332b'; c.font = `700 104px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 6, w - 50); });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.256), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0 })); p.position.set(0, 0.185, 0.101); g.add(p); return g;
  }
  function miniPark(cx, cz, kind) {
    const g = new THREE.Group(), E = 1.15, H = 0.26;   // E：敷地のふち（真ん中から）／H：生け垣の高さ
    const solid = (geo, color, x, y, z) => { const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    box(g, 2 * E, 0.05, 2 * E, PARK_SOIL, 0, 0.025, 0, false);
    box(g, 0.2, H, 2 * E, C.hedge, -E + 0.1, 0.05 + H / 2, 0); box(g, 0.2, H, 2 * E, C.hedge, E - 0.1, 0.05 + H / 2, 0); box(g, 2 * E - 0.4, H, 0.2, C.hedge, 0, 0.05 + H / 2, -E + 0.1);   // 左・右・奥
    box(g, 0.3, H, 0.2, C.hedge, E - 0.35, 0.05 + H / 2, E - 0.1);                                                                    // 通り側：入口の右
    const st = nameStone('こうえん'); st.position.set(-0.62, 0.05, E - 0.12); g.add(st);                                              // 通り側：入口の左に園名板（通りの方＝+z を向く）
    [0.12, 0.52].forEach(x => {                                                                                                       // 入口の車止め（黄色い輪）
      solid(new THREE.TorusGeometry(0.12, 0.022, 8, 14, Math.PI), C.yellow, x, 0.05 + 0.24, E - 0.12);
      [-0.12, 0.12].forEach(d => solid(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 8), C.yellow, x + d, 0.05 + 0.12, E - 0.12)); });
    // ベンチ（奥の生け垣の前。入口の方を向く）
    box(g, 0.72, 0.05, 0.24, C.wood, 0.42, 0.27, -E + 0.42); box(g, 0.72, 0.2, 0.04, C.wood, 0.42, 0.44, -E + 0.31);
    [-0.3, 0.3].forEach(d => { box(g, 0.05, 0.22, 0.22, C.iron, 0.42 + d, 0.16, -E + 0.42, false); box(g, 0.05, 0.3, 0.04, C.iron, 0.42 + d, 0.4, -E + 0.31, false); });
    // 花だん（左の生け垣の前）
    box(g, 0.3, 0.12, 0.9, C.brick, -E + 0.4, 0.11, 0.25, false); ['#f59eb8', '#facc4c', '#f2f2ed', '#bf8ce6'].forEach((c, k) => box(g, 0.14, 0.14, 0.14, c, -E + 0.4, 0.22, -0.08 + k * 0.22, false));
    g.position.set(cx * SP, 0, -cz * SP); town.add(g); MINI.push({ x: cx * SP, z: -cz * SP, kind });
  }
  // 前（2026-12-20 の作り直しの前）：miniPark(6, 1, 'swing'); miniPark(2, 4, 'jungle'); miniPark(4, 7, 'seesaw');   // 6・15・24 マス目（公園マス）の奥
  miniPark(6, 1.02, 'swing'); miniPark(2.1, 4.02, 'jungle'); miniPark(4, 7.02, 'seesaw');   // 2026-12-20：洋服屋と八百屋の間の公園は、店に合わせて少し右へ
  // 生け垣（街の手前のふち・家の裏庭）
  const hedge = (x0, x1, z) => box(town, (x1 - x0) * SP, 0.22, 0.2, C.hedge, (x0 + x1) / 2 * SP, 0.11, z);
  // 前の置き方（建物が通りの奥側だけだった時）：hedge(-0.5, 7.5, 1.75); hedge(-0.5, 6.4, -4.7); hedge(0.6, 7.5, -3 * SP - 4.7);
  // 2026-12-11 通りの両側に建物を並べたので、生け垣は背中合わせの敷地の境目（区画の真ん中の線）と、街の手前のふちへ
  // 2026-12-11 手前の通りの手前側に塀つきの家を並べたので、街の手前のふちの生け垣は、塀の無い左はしだけに（前は hedge(-0.5, 6.5, 1.5 * SP + 0.1) で端から端まで）
  // 前（2026-12-20 まで）：hedge(-0.5, 0.5, 1.5 * SP + 0.1); hedge(-0.5, 0.5, -1.5 * SP); hedge(2.5, 6.5, -1.5 * SP); hedge(0.5, 6.5, -4.5 * SP);
  // 2026-12-20：内側のブロックで空けた敷地（6,2・2,5・6,5）の所は、境目の生け垣を切る（公園・駐車場から、向こうの通りまで見通せるように）
  // 前（2026-12-20 の作り直しの前）：hedge(-0.5, 0.5, 1.5 * SP + 0.1); hedge(-0.5, 0.5, -1.5 * SP); hedge(2.5, 5.5, -1.5 * SP); hedge(0.5, 1.5, -4.5 * SP); hedge(2.5, 5.5, -4.5 * SP);
  // 2026-12-20：街の並びを組み直した。背中合わせの敷地をやめたので、その境目の生け垣も、スタートのわきの生け垣も置かない

  // ---- 公園のモデルから、木・街灯・最終の公園を作る ----
  function bake(meshes, recenter, cast = true) {                    // メッシュの集まりを、材質ごとに 1 つへまとめる（描く回数を減らす）
    const by = new Map();
    meshes.forEach(o => {
      if (Array.isArray(o.material) || !o.geometry.attributes.position) return;
      let g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); if (g.index) g = g.toNonIndexed();
      Object.keys(g.attributes).forEach(a => { if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); });
      if (!g.attributes.normal) g.computeVertexNormals();
      (by.get(o.material) || by.set(o.material, []).get(o.material)).push(g);
    });
    const grp = new THREE.Group();
    by.forEach((gs, m) => { const mesh = new THREE.Mesh(mergeGeometries(gs, false), m); mesh.castShadow = cast; mesh.receiveShadow = true; grp.add(mesh); });
    if (recenter) { const b = new THREE.Box3().setFromObject(grp), cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2; grp.children.forEach(m => m.geometry.translate(-cx, -b.min.y, -cz)); }
    return grp;
  }
  function addScenery(root) {
    root.updateMatrixWorld(true);
    const all = []; root.traverse(o => { if (o.isMesh) all.push(o); });
    const part = p => bake(all.filter(o => o.name.startsWith(p)), true);
    const trees = [part('out_tree_b5_'), part('out_tree_b0_'), part('tree_0_2_')], lamp = part('lamp_0_8_');
    const set = new THREE.Group();                   // 並べ終わったら、材質ごとに 1 つへまとめて街に足す
    const put = (tpl, x, z, k = 1, yaw = 0) => { const t = tpl.clone(); t.scale.setScalar(PS * k); t.rotation.y = yaw; t.position.set(x * SP, 0, z); set.add(t); };
    // 最終の公園：公園のモデルを丸ごと、ゴールの西に置く（門は 24 マス目の公園マスの正面）
    // 2026-12-11「公園をマップに置かなくていい」：置かない（前は root.scale.setScalar(PS); root.position.set(PARK_AT[0], 0.01, PARK_AT[1]); set.add(root); で丸ごと置いていた）
    // 木：家の裏庭（奥の道を隠さない高さ）・街の左右のふち・公園マスの横
    /* 前の置き方（家の裏庭の列。建物が通りの奥側だけだった時）：
    [[0.6, -4.2, 0.8], [2.4, -4.3, 0.9], [3.7, -4.2, 0.8], [5.6, -4.3, 0.9], [6.3, -4.1, 0.75],
     [1.9, -3 * SP - 4.2, 0.85], [3.6, -3 * SP - 4.3, 0.9], [6.1, -3 * SP - 4.2, 0.8], [7.3, -3 * SP - 4.3, 0.85]].forEach(([x, z, k], n) => put(trees[n % 3], x, z, k, n * 1.3)); */
    // 2026-12-11 通りの両側に建物を並べたので、木は建物の無い所へ：角のマスの手前の空き地（0,2・7,5・7,-1）と、幼稚園の庭
    // 前（2026-12-20 の作り直しの前）：[[-0.2, -4.7, 0.85], [0.25, -5.7, 0.9], [1.0, -5.6, 0.85], [2.25, -5.3, 0.9], [6.8, -12.4, 0.85], [7.25, -13.5, 0.9], [6.9, 3.0, 0.85], [7.35, 2.2, 0.8]].forEach(([x, z, k], n) => put(trees[n % 3], x, z, k, n * 1.3));
    // 2026-12-20：家を外側へ移した間、ふちの木を何本か動かしたが、外側へ置くのをやめたので、元の位置に戻した
    // 前（2026-12-20 の作り直しの前）：[[-1.2, 0.4], [-1.3, -5.2], [10.1, -4.6], [8.9, -10.6], [-1.2, -11.5], [-1.4, -14.6], [-1.1, -18.6], [8.6, -19.5], [8.7, -24.5], [0.2, -19.8], [1.3, -21.4], [0.7, -23.4]].forEach(([x, z], n) => put(trees[(n + 1) % 3], x, z, 1.05, n * 0.9));
    // 2026-12-20：街の並びを組み直したので、木も植え直す。[x（マス）, 奥行き（マス。奥が＋）, 大きさ]
    //   並木：真ん中の通りの手前側・奥の通りの手前側（建物を置かない側）に、同じ間で並べる。木立ち：店のうしろ・家のかたまりの間・街のふち
    [[3.0, 2.13, 0.85], [3.9, 2.13, 0.85], [4.8, 2.13, 0.85], [5.7, 2.13, 0.85],                                   // 真ん中の通りの手前側の並木
     [1.4, 5.08, 0.85], [2.7, 5.08, 0.85], [3.75, 5.08, 0.85], [5.45, 5.08, 0.85], [6.55, 5.08, 0.85],          // 奥の通りの手前側の並木
     [1.25, 2.15, 0.85], [2.45, 2.05, 0.9],                                                                    // 幼稚園の庭
     [3.7, 1.8, 0.9], [5.05, 1.05, 0.95], [3.8, 4.3, 0.9],                                                     // 店のうしろ・店と公園の間・八百屋と家の間
     // 前（2026-12-20 の釣り合いの直しの前）：[-1.3, 0.2, 1.05], [-1.45, 1.9, 1.0], [-0.75, -1.35, 1.0], [6.95, -1.2, 0.9], [7.4, -0.9, 0.8],            // スタートの左・手前の左右の角
     [-1.3, 0.2, 1.05], [-1.45, 1.9, 1.0], [-0.75, -1.35, 1.0],                                               // スタートの左・手前の左の角
     // 前（2026-12-20 の釣り合いの直しの前）：[2.9, -2.05, 0.9], [4.2, -2.1, 0.85],                                                                   // 手前の家の間
     [2.9, -2.2, 0.9], [4.2, -2.2, 0.85], [6.5, -2.15, 0.8], [8.35, -1.3, 0.9],                                // 手前の家の間（2026-12-20：右の角に家を置いたので、角の 2 本をこちらへ）
     [-1.55, 3.8, 1.0], [-1.5, 5.4, 1.0], [-1.45, 7.1, 1.05], [-1.3, 8.6, 1.0],                                // 左の家の間
     // 前（2026-12-20 の釣り合いの直しの前）：[1.0, 9.05, 1.0], [2.35, 8.75, 0.95], [3.55, 8.6, 0.9], [4.9, 7.95, 0.9],                                  // 奥の家並みの間
     // 前（2026-12-20 の入れ替えの前）：[1.2, 9.35, 1.0], [3.2, 9.35, 0.95], [3.55, 8.6, 0.9], [4.9, 7.95, 0.9],                                  // 奥の家並みの間（2026-12-20：ミント色の家を寄せたので、2 本を植え直した）
     [1.2, 9.35, 1.0], [3.2, 9.35, 0.95], [3.55, 8.6, 0.9], [4.25, 8.05, 0.9],                                 // 奥の家並みの間（2026-12-20「真ん中の駐車場と右側の家を入れ替えて、ゴール傍の日本家屋から歩道まで道を繋げて、木を左側に、街灯を右の角へ移動させて」：小道にかかる木を、小道の左へ）
     [10.1, 1.77, 1.05], [9.2, 3.4, 1.0], [8.95, 5.4, 1.0], [10.45, 5.6, 1.05], [9.1, 7.7, 1.0], [8.2, 8.2, 0.95], [10.5, 7.9, 1.0]]   // 右の家の間
      .forEach(([x, n, k], i) => put(trees[i % 3], x, -n * SP, k, i * 1.3));
    // 小さな公園（MINI）：左奥に木、真ん中に遊具（公園のモデルの部品。敷地に収まるよう、街の倍率からさらに縮める）
    //   前の置き方：put(trees[2], 5.95, rowZ(0) + 0.5, 0.95); put(trees[0], 2.05, rowZ(3) + 0.5, 0.95); put(trees[1], 4.05, rowZ(6) + 0.5, 0.95);
    const toy = { swing: [[part('swing_'), 0.3, 0.08, 0.66, 0]], jungle: [[part('jg_'), 0.35, 0.1, 0.72, 0]], seesaw: [[part('seesaw_'), 0.3, 0.42, 0.5, 0], [part('bar_'), 0.62, -0.25, 0.62, 0]] };
    MINI.forEach((m, n) => { put(trees[n % 3], (m.x - 0.66) / SP, m.z - 0.62, 0.8, n * 1.9); (toy[m.kind] || []).forEach(([tpl, u, v, k, yaw]) => put(tpl, (m.x + u) / SP, m.z + v, k, yaw)); });
    // 前（2026-12-20 の作り直しの前）：put(trees[0], 5.9, -8 * SP - 0.3, 0.95, 0.7); put(trees[2], 6.05, -9 * SP + 0.2, 1.0, 2.1); put(trees[1], 4.6, -8 * SP - 1.2, 1.05, 3.3);   // ゴールへの道の左（前は公園があった所）
    put(trees[0], 6.1, -8.25 * SP, 0.95, 0.7); put(trees[2], 6.05, -9.3 * SP, 1.0, 2.1);   // ゴールへの道の左
    // 街灯：通りの奥側（建物のすき間）と角。手前側に立てると、マスの数字に柱が重なった
    // 前（2026-12-20 の作り直しの前）：[[2.5, -1.62], [5.5, -1.62], [7.62, -1.3], [5.5, -3 * SP - 1.62], [2.52, -3 * SP - 1.62], [-0.62, -3 * SP - 3.9], [1.5, -6 * SP - 1.62], [4.5, -6 * SP - 1.62], [7.62, -6 * SP - 3.9]].forEach(([x, z]) => put(lamp, x, z));
    // 2026-12-20：街の並びを組み直したので、街灯も建物のすき間へ立て直す（数は同じ 9 本）
    // 前（2026-12-20 の入れ替えの前）：[[2.76, -1.62], [5.3, -1.62], [7.62, -1.3], [5.25, -3 * SP - 1.62], [2.62, -3 * SP - 1.62], [-0.62, -3 * SP - 3.9], [1.58, -6 * SP - 1.62], [4.72, -6 * SP - 1.62], [7.62, -6 * SP - 3.9]].forEach(([x, z]) => put(lamp, x, z));
    // 2026-12-20「真ん中の駐車場と右側の家を入れ替えて、ゴール傍の日本家屋から歩道まで道を繋げて、木を左側に、街灯を右の角へ移動させて」：日本家屋の小道を通したので、そのはしの街灯（前は x 4.72）を、小道と通りの右の角へ
    [[2.76, -1.62], [5.3, -1.62], [7.62, -1.3], [5.25, -3 * SP - 1.62], [2.62, -3 * SP - 1.62], [-0.62, -3 * SP - 3.9], [1.58, -6 * SP - 1.62], [5.0, -6 * SP - 1.62], [7.62, -6 * SP - 3.9]].forEach(([x, z]) => put(lamp, x, z));
    // 塀つきの家の庭の木（LOTS の trees：[敷地の真ん中からの横, 通りからの距離, 大きさ]）
    LOTS.forEach(([kind, cx, cz, face = 0, o = null]) => { if (!o || !o.trees) return; const R = heiRect(cx, cz, face, o.lot);
      // 前（2026-12-20 まで）：o.trees.forEach(([u, v, k], n) => put(trees[(n + cx) % 3], …  ← cx が小数だと、木の種類を選べずに止まった
      o.trees.forEach(([u, v, k], n) => put(trees[(n + Math.abs(Math.round(cx))) % 3], (R.x + u) / SP, R.street + R.dir * (0.15 + v), k, cx + n * 1.7)); });
    set.updateMatrixWorld(true); const ms = []; set.traverse(o => { if (o.isMesh) ms.push(o); }); town.add(bake(ms, false));
  }
  /* 前の公園マスの奥（2 本の柱に渡した「こうえん」の立て札と花。立て札は、歩いて来る子の方を向けていた）→ 2026-12-11 から、上の miniPark に替えた
  // 公園マス（6・15）の奥：「こうえん」の立て札と花
  [[6, rowZ(0), 6], [2, rowZ(3), 15], [4, rowZ(6), 24]].forEach(([x, z, sq]) => {   // 24 マス目は、前は最終の公園の門があった所
    const g = new THREE.Group(); const s = sign('こうえん', 1.3); s.position.set(0, 0.72, 0.9); g.add(s);
    box(g, 0.07, 0.6, 0.07, C.wood, -0.5, 0.3, 0.88, false); box(g, 0.07, 0.6, 0.07, C.wood, 0.5, 0.3, 0.88, false);
    box(g, 1.6, 0.14, 0.5, C.brick, -0.1, 0.07, 0.2, false); ['#f59eb8', '#facc4c', '#f2f2ed', '#bf8ce6', '#f59eb8'].forEach((c, k) => box(g, 0.16, 0.16, 0.16, c, -0.7 + k * 0.3, 0.22, 0.2, false));
    g.position.set(x * SP, 0, z); g.rotation.y = headYaw(sq) + Math.PI; town.add(g);
  });
  */
  // ゴールの旗
  // 2026-12-11「赤い旗の柱は外して」：ゴールの通過ゲート（addGate）を置いたので、外した。遊ぶ時のカメラからは、看板の裏の赤い面だけが見えていた。前の作りは、下に残してある
  /* { const g = new THREE.Group(), n = NODES[NODES.length - 1].pos; box(g, 0.08, 2.0, 0.08, C.iron, 0, 1.0, 0); box(g, 0.8, 0.5, 0.04, C.red, 0.44, 1.7, 0);
    const s = sign('ゴール', 0.9, 0.3); s.position.set(0.44, 1.7, 0.03); g.add(s); g.position.set(n.x + 1.0, 0, n.z - 1.0); town.add(g); } */
  // 動かない街（地面・道・建物・生け垣）を、材質ごとに 1 つへまとめる（描く回数を減らす。絵を貼った札と看板はそのまま）
  // 前：{ town.updateMatrixWorld(true); const solid = []; town.traverse(o => { if (o.isMesh && !o.material.map) solid.push(o); });
  { town.updateMatrixWorld(true); const solid = []; town.traverse(o => { if (o.isMesh && !o.material.map && !o.userData.dio) solid.push(o); });   // 2026-12-18：ジオラマの台の芝生（dio）は外す
    const a = bake(solid.filter(o => o.castShadow), false, true), b = bake(solid.filter(o => !o.castShadow), false, false);
    solid.forEach(o => o.parent.remove(o)); town.add(a, b); }
  // ---- 建物（Meshy-7 のモデル。2026-12-11）----
  // 敷地はマス目にそろえる：[種類, 敷地の左手前のマスの x, z]。敷地の広さ（1×1 か 2×2 マス）は machi_tatemono.js の種類ごとの決め。正面は手前（カメラの方）を向く。
  // 通りのすぐ奥の列（z = 1・4・7）に並べ、マスの出来事に合う建物をそのマスの奥に置く（幼稚園：かけっこ・おゆうぎ会／病院：注射／八百屋：にがてな野菜／洋服屋：新しい服／音楽教室：歌）
  const LOTS = [
    // 2026-12-11「通常の家の種類を増やしたい」「家の囲い（塀）も欲しい」「新しい家は、全て採用する」：家は 20 種類。となり同士が違う家になるよう置く。
    //   5 つ目は塀つきの敷地：{ lot：敷地（横×奥、マス）, hei：塀の種類, gate：門の位置（0〜1）, side：家を寄せる側（-1 左・1 右・0 真ん中）, yori：'mae' で家を通り側に寄せる, tsuchi：地面を土にする, trees：庭の木 [横, 通りからの距離, 大きさ] }
    //   塀つきの家は敷地を 2 マスに広げる（1 マスの敷地は家でほぼ埋まり、塀が壁にくっつくので）。奥行き 1.3〜1.5 の敷地は、うしろが空いている街のふちの列だけ。
    // 前（2026-12-20 の作り直しの前）：['ie_ao', 0, 1], ['youchien', 1, 1, 0, { lot: [2, 2], hei: 'kanaami', gate: 0.5, yori: 'mae', tsuchi: true }], ['honya', 3, 1], ['ie_hako', 4, 1], ['panya', 5, 1],   // 手前の通り（6 は公園）。幼稚園は金網で囲う
    // 前（2026-12-20 の作り直しの前）：['byouin', 8, 1, 270],   // 2026-12-11「病院の入り口は道側の方が良い」：左の道（8〜9 マス目）を向ける（4 つ目の 270 が向き）。横の駐車場を道とつなげるため、1 マス奥へ動かした（前は ['byouin', 8, 0]、正面は手前）
    // 前（2026-12-20 の作り直しの前）：['ie_katanagare', 7, 4], ['ie_lji', 5, 4], ['mansion', 4, 4], ['yaoya', 3, 4], ['fukuya', 1, 4], ['ie_wafu', -1, 3],        // 真ん中の通り（6 はひろば、2 は公園マスの立て札）
    // 前（2026-12-20 の作り直しの前）：['ongaku', 1, 7],                                                                                                           // 奥の通り（0 はひろば、4 は公園マスの立て札）
    // 前（2026-12-20 の作り直しの前）：['ie_geya', 2, 7, 0, { lot: [2, 1.5], hei: 'renga', gate: 0.72, side: 1, trees: [[-1.45, 1.0, 0.62], [-1.7, 2.6, 0.5]] }],
    // 前（2026-12-20 の作り直しの前）：['ie_hako_kasane', 5, 7, 0, { lot: [2, 1.5], hei: 'concrete', gate: 0.5, side: 0 }],
    // 前（2026-12-20 の作り直しの前）：['ie_pink', 8, 3], ['ie_sankaku', 8, 6],                                                                                    // 右のふち
    //   通りの手前側（z = -1・2・5 の列）：通りの方（奥＝北）を向く。4 つ目の 180 が向き。角のマスのすぐ手前（7,-1・0,2・7,5）は空ける
    // 前（2026-12-20 の作り直しの前）：['ie_aka', 0, -1, 180],                                                                                                     // 手前の通りの手前側：塀つきの家が 3 軒並ぶ
    // 前（2026-12-20 の作り直しの前）：['ie_hiraya_loft', 1, -1, 180, { lot: [2, 1.3], hei: 'ki', gate: 0.7, side: -1, trees: [[1.7, 2.1, 0.6]] }],
    // 前（2026-12-20 の作り直しの前）：['ie_wafu_dan', 3, -1, 180, { lot: [2, 1.3], hei: 'block', gate: 0.5, side: 0 }],
    // 前（2026-12-20 の作り直しの前）：['ie_ishibari', 5, -1, 180, { lot: [2, 1.3], hei: 'renga', gate: 0.25, side: 1, trees: [[-1.2, 1.9, 0.66], [-1.9, 0.9, 0.5]], inu: true }],   // inu：庭に犬
    // 前（2026-12-20 まで）：['ie_mizuiro', 3, 2, 180], ['ie_mint', 4, 2, 180], ['ie_hiraya', 5, 2, 180], ['ie_kon', 6, 2, 180],                         // 真ん中の通りの手前側（1〜2 は幼稚園の庭）
    // 前（2026-12-20 まで）：['ie_midori', 1, 5, 180], ['ie_kuro', 2, 5, 180], ['ie_cube', 3, 5, 180], ['ie_pink', 4, 5, 180], ['ie_wafu', 5, 5, 180], ['ie_ao', 6, 5, 180],   // 奥の通りの手前側
    // 2026-12-20「幼児期のマップが詰まった感じなのなんとかできないだろうか？」：通りの間（内側の 2 つのブロック）は、敷地が全部埋まって、家の壁どうしがくっついていた。
    //   はじめは「１で直してみて欲しい」「手前も広げてみて」で、内側の家 5 軒を街の外側（左の道の左・ゴールへの道の右・スタートの左・右のふち）へ移した。
    //   →「スタートが囲まれてるのは息が詰まりそう。植木との配置なんかを考えて、」「開いてる所へ置く感じになってる。そうじゃなくて、空間を広く見せるために、の配置替えで詰まった感じを無くしたい」
    //   → 外側へは置かない（まわりの芝生は、元どおり開けたまま）。内側の空きを、ばらばらにせず、公園・駐車場・角の空き地とつなげて、通りから通りへ見通せるまとまった空きにする：
    //      ・2 軒ずつあった家（ie_pink・ie_wafu・ie_ao）は、内側の 1 軒を外す（ふち・スタートの奥の 1 軒は残る。家の種類は減らない）。紺の屋根の家（ie_kon）を、手前側のブロックから奥側のブロックへ
    //      ・手前側のブロック：6,2 を空ける（小さな公園 6,1 の裏。右の道 8〜9 マス目のとなり）
    //      ・奥側のブロック：2,5 を空ける（小さな公園 2,4 の裏）／6,5 を空ける（駐車場 6,4 の裏。角の空き地 7,5 とつながる）
    //      ・空けた敷地は芝生のまま（何も足さない）。背中合わせの境目の生け垣は、空けた所では切る（上の hedge）
    // 前（2026-12-20 の作り直しの前）：['ie_mizuiro', 3, 2, 180], ['ie_mint', 4, 2, 180], ['ie_hiraya', 5, 2, 180],                                                // 真ん中の通りの手前側（1〜2 は幼稚園の庭。6 は空ける）
    // 前（2026-12-20 の作り直しの前）：['ie_midori', 1, 5, 180], ['ie_cube', 3, 5, 180], ['ie_kon', 4, 5, 180], ['ie_kuro', 5, 5, 180],                            // 奥の通りの手前側（2・6 は空ける）
    // ================= 2026-12-20：街の並びを、はじめから組み直した =================
    // 「幼児期のマップが詰まった感じなのなんとかできないだろうか？」→ 家を外の空いた所へ移す直しを重ねたら
    // 「開いてる所へ置く感じになってる。そうじゃなくて、空間を広く見せるために、の配置替えで詰まった感じを無くしたい」
    // 「配置を変えたらあかん病気にでも掛かってるのか？　ゴールゲート以外、全てを見直して、広く見せる工夫をして欲しい」
    // 「あと、家などの配置物をマス目にピッタリ置かないといけないルールはない」
    // 広く見せるための決め：
    //   1) 通りの間（内側の 2 つのブロック）は、建物を 1 列だけにする。背中合わせの 2 列をやめ、通りの片側（手前の通り＝奥側、真ん中の通り＝奥側）にだけ建物、反対側は芝生と並木
    //   2) 建物を道から下げる。店は道のそば、家は 1 歩ぶん下げて、玄関から道へ小道を出す。敷地の白い板は建物のまわりだけにして、芝生を広く見せる
    //   3) 手前（見下ろす時の手前側）は、低い家を少しだけ。スタートのまわりは家を置かない。背の高い建物（マンション・音楽教室・病院）は奥と右へ
    //   4) 家はひとかたまりごとに間を空ける（並木・木立ちが見通しになる）。マス目にそろえず、少しずつ向きも振る
    //   5) マスの出来事に合う建物（幼稚園・本屋・病院・八百屋・洋服屋・音楽教室・公園・駐車場）は、今までどおり、そのマスのそばに置く
    //   建物は 28 種類を 1 軒ずつ（2 軒ずつあったピンクの家・和風の家・青い屋根の家は 1 軒に）
    // --- 手前の通りの奥側：おうち・幼稚園・本屋とパン屋（その先は公園まで空ける）---
    ['ie_ao', -0.05, 1.3, 0, { free: true, path: 0.8 }],
    ['youchien', 1.15, 1, 0, { lot: [2, 2], hei: 'kanaami', gate: 0.5, yori: 'mae', tsuchi: true }],
    ['honya', 3.3, 1.15, 0, { free: true, path: 0.36, pw: 1.87 }], ['panya', 4.2, 1.07, 0, { free: true, path: 0.37, pw: 2.1 }],
    // --- 真ん中の通りの奥側：洋服屋・（公園）・八百屋、家、（駐車場）、家 ---
    ['fukuya', 1.1, 4.15, 0, { free: true, path: 0.37, pw: 2.1 }], ['yaoya', 3.1, 4.07, 0, { free: true, path: 0.38, pw: 2.1 }],
    // 前（2026-12-20 の入れ替えの前）：['ie_lji', 4.55, 4.5, 0, { free: true, path: 1.27 }], ['ie_katanagare', 7.3, 4.5, 0, { free: true, path: 1.33 }],
    ['ie_lji', 4.55, 4.5, 0, { free: true, path: 1.27 }], ['ie_katanagare', 5.75, 4.5, 0, { free: true, path: 1.33 }],   // 2026-12-20「真ん中の駐車場と右側の家を入れ替えて、ゴール傍の日本家屋から歩道まで道を繋げて、木を左側に、街灯を右の角へ移動させて」：片流れ屋根の家と駐車場を入れ替えた
    // --- 右：病院（今までどおり）と、その奥の家並み ---
    ['byouin', 8, 1, 270],
    ['ie_pink', 8.35, 3.2, 270, { free: true, path: 1.04 }], ['ie_sankaku', 8.4, 6.05, 270, { free: true, path: 1.0 }], ['ie_kuro', 8.45, 7.25, 270, { free: true, path: 1.14 }],
    // 前（2026-12-20 の釣り合いの直しの前）：['ie_kon', 9.65, 4.7, 270, { free: true }], ['ie_cube', 9.75, 6.6, 270, { free: true }],
    // 2026-12-20「手前のすき具合と、奥の詰まりぐわいのバランスを考えて欲しい」：四角い家は、右奥のかたまり（黒い家・三角屋根・箱を重ねた家と並んで詰まっていた）から、手前の右の角（駐車場のうしろ）へ
    ['ie_kon', 9.65, 4.7, 270, { free: true }],
    // 手前の右の角：水色の家（道を向いて小道つき）と、駐車場のうしろの四角い家
    ['ie_mizuiro', 7.15, -1.4, 180, { free: true, path: 1.07 }], ['ie_cube', 9.6, -1.45, 180, { free: true }],
    // --- 左：道のはしを向いた 3 軒 ---
    ['ie_wafu', -1.25, 3.0, 90, { free: true, path: 0.62 }], ['ie_aka', -1.3, 4.6, 90, { free: true, path: 0.79 }], ['ie_midori', -1.3, 6.15, 90, { free: true, path: 0.75 }],
    // --- 手前：庭つきの低い家を 2 軒と、その間に平屋（スタートの手前と、右の角は空ける）---
    ['ie_hiraya_loft', 1.2, -1.12, 180, { lot: [2, 1.3], hei: 'ki', gate: 0.7, side: -1, trees: [[1.7, 2.1, 0.6]] }],
    ['ie_hiraya', 3.55, -1.4, 180, { free: true, path: 1.2 }],
    ['ie_ishibari', 4.85, -1.12, 180, { lot: [2, 1.3], hei: 'renga', gate: 0.25, side: 1, trees: [[-1.2, 1.9, 0.66], [-1.9, 0.9, 0.5]], inu: true }],   // inu：庭に犬
    // --- 奥の通りの奥側：（駐車場）・音楽教室・庭つきの家・（公園）・家 ---
    ['ongaku', 1.15, 7.12, 0, { free: true, path: 0.37, pw: 2.1 }],
    ['ie_geya', 2.05, 7.45, 0, { lot: [2, 1.5], hei: 'renga', gate: 0.72, side: 1, trees: [[-1.45, 1.0, 0.62], [-1.7, 2.6, 0.5]] }],
    ['ie_hako', 5.45, 7.4, 0, { free: true, path: 1.0 }],
    // --- いちばん奥：街が奥へ続いて見える、うしろの家並み（マンションは駐車場のうしろ）---
    ['mansion', 0.15, 8.65, 0, { free: true, path: 1.85 }],
    // 前（2026-12-20 の釣り合いの直しの前）：['ie_mizuiro', 1.75, 9.25, 0, { free: true }], ['ie_mint', 2.95, 9.25, 0, { free: true }],
    // 2026-12-20「手前のすき具合と、奥の詰まりぐわいのバランスを考えて欲しい」：奥（奥の通りより向こう）は 4 マスの奥行きに 9 軒、手前は 2 マスに 3 軒だった。いちばん奥の列から水色の家を手前の右の角へ移し、残りを同じ間に並べ直す
    ['ie_mint', 2.3, 9.25, 0, { free: true }],
    // 前（2026-12-20 の入れ替えの前）：['ie_wafu_dan', 4.3, 9.0, 0, { lot: [2, 1.3], hei: 'block', gate: 0.5, side: 0 }],
    ['ie_wafu_dan', 4.3, 9.0, 0, { lot: [2, 1.3], hei: 'block', gate: 0.5, side: 0, michi: 5.06 }],   // 2026-12-20「真ん中の駐車場と右側の家を入れ替えて、ゴール傍の日本家屋から歩道まで道を繋げて、木を左側に、街灯を右の角へ移動させて」：門から、奥の通りのふちまで小道（公園と箱形の家の間を通る）
    ['ie_hako_kasane', 8.9, 8.9, 0, { lot: [2, 1.5], hei: 'concrete', gate: 0.5, side: 0 }],
    /* 前の並び（家が 12 種類で、塀が無かった時）
    ['ie_ao', 0, 1], ['youchien', 1, 1], ['honya', 3, 1], ['ie_hako', 4, 1], ['panya', 5, 1], ['byouin', 8, 0],                 // 手前の通り（6 は公園マスの立て札）
    ['ie_katanagare', 7, 4], ['ie_lji', 5, 4], ['mansion', 4, 4], ['yaoya', 3, 4], ['fukuya', 1, 4], ['ie_wafu', -1, 3],        // 真ん中の通り（6 はひろば、2 は公園マスの立て札）
    ['ongaku', 1, 7], ['ie_kon', 2, 7], ['mansion', 3, 7], ['ie_hako', 5, 7], ['ie_mizuiro', 6, 7],                             // 奥の通り（0 はひろば、4 は公園マスの立て札）
    ['ie_pink', 8, 3], ['ie_katanagare', 8, 6],                                                                                 // 右のふち
    //   通りの手前側（z = -1・2・5 の列）：通りの方（奥＝北）を向く。4 つ目の 180 が向き。角のマスのすぐ手前（7,-1・0,2・7,5）は空ける
    ['ie_aka', 0, -1, 180], ['ie_midori', 1, -1, 180], ['ie_hiraya', 2, -1, 180], ['ie_mint', 3, -1, 180], ['ie_wafu', 4, -1, 180], ['ie_pink', 5, -1, 180], ['ie_kon', 6, -1, 180],   // 手前の通りの手前側
    ['ie_mizuiro', 3, 2, 180], ['ie_aka', 4, 2, 180], ['ie_hiraya', 5, 2, 180], ['ie_lji', 6, 2, 180],                                                                             // 真ん中の通りの手前側（1〜2 は幼稚園の庭）
    ['ie_mint', 1, 5, 180], ['ie_ao', 2, 5, 180], ['ie_midori', 3, 5, 180], ['ie_pink', 4, 5, 180], ['ie_wafu', 5, 5, 180], ['ie_hiraya', 6, 5, 180],                                // 奥の通りの手前側
    */
    /* 前の並び（家が赤・青の 2 種類だけだった時）
    ['ie_ao', 0, 1], ['youchien', 1, 1], ['honya', 3, 1], ['ie_aka', 4, 1], ['panya', 5, 1], ['byouin', 8, 0],        // 手前の通り（6 は公園マスの立て札）
    ['ie_aka', 7, 4], ['ie_ao', 5, 4], ['mansion', 4, 4], ['yaoya', 3, 4], ['fukuya', 1, 4], ['ie_aka', -1, 3],      // 真ん中の通り（6 はひろば、2 は公園マスの立て札）
    ['ongaku', 1, 7], ['ie_ao', 2, 7], ['mansion', 3, 7], ['ie_aka', 5, 7], ['ie_ao', 6, 7],                           // 奥の通り（0 はひろば、4 は公園マスの立て札。前は 2 から右に最終の公園があった）
    ['ie_ao', 8, 3], ['ie_aka', 8, 6],                                                                                 // 右のふち（8,3 は低い家：10 マス目の子をうしろから見る時に、カメラとの間に入るので）
    // 2026-12-11「反対側にも通りを向いた建物を並べて」：通りの手前側（z = -1・2・5 の列）にも、通りの方（奥＝北）を向いた建物。4 つ目の 180 が向き。
    //   低い建物だけにする（街の全体を見下ろした時に、すぐ奥の通りのマスを隠さない高さ）。
    //   角のマスのすぐ手前（7,-1・0,2・7,5）は空ける：そこで北へ曲がる子をうしろから見るカメラと、子の間に入るので（木だけ植える）
    ['ie_aka', 0, -1, 180], ['ie_ao', 1, -1, 180], ['yaoya', 2, -1, 180], ['ie_aka', 3, -1, 180], ['ie_ao', 4, -1, 180], ['fukuya', 5, -1, 180], ['ie_aka', 6, -1, 180],   // 手前の通りの手前側
    ['panya', 3, 2, 180], ['ie_ao', 4, 2, 180], ['ie_aka', 5, 2, 180], ['ie_ao', 6, 2, 180],                                                                             // 真ん中の通りの手前側（1〜2 は幼稚園の庭）
    ['ie_ao', 1, 5, 180], ['ie_aka', 2, 5, 180], ['ie_ao', 3, 5, 180], ['ie_aka', 4, 5, 180], ['honya', 5, 5, 180], ['ie_ao', 6, 5, 180],                                  // 奥の通りの手前側
    */
  ];
  // 2026-12-11「配置によってキャラが隠れる場合は、キャラを見え無くしている建物を透過させて欲しい」：
  //   カメラと子どもの間に入った建物だけを、うすく透けさせる（子どもが出てきたら元に戻す）。建物ごとに、囲む箱（box）と自分の材質（mats）を持たせておく
  // 2026-12-11「レンガ塀の家の中に、公園の動く犬を配置して欲しい」：庭を走り回る犬（公園のページと同じモデル ../preview/dog_data.js を読むだけ）。yard：走れる範囲と、よける木
  const DOG = { yard: null, obj: null, mixer: null, run: null, x: 0, z: 0, yaw: 0, to: null, wait: 1.5, speed: 0.6 };
  // 大きさ：子どもの駒と同じ倍率（PS * KID_BIG = 0.74）だと、頭がレンガ塀より高く、家の玄関より大きかった。景色なので家に合わせて小さくする（背の高さ 0.32。塀の 6 割ほど）
  // 2026-12-11「レンガ枠の家にいる犬、もう少し大きくして」：0.4 → 0.52（背の高さ 0.32 → 0.42 ほど。塀の 8 割ほどで、頭は塀から出ない）
  // 2026-12-11「犬もっと大きくして、娘キャラの半分くらいの大きさでいい」：0.52 → 0.81（背の高さ 0.64。頭はレンガ塀より上に出る）
  // DOG_M：塀・家・木から離す間合い（体の長さの半分 0.385 × 倍率 ＋ 0.1。倍率 0.4 の時の 0.26 と同じ決め方）。はじめは倍率に比例させたが、大きくすると庭が狭くなりすぎるので、体の長さから決める
  const DOG_K = 0.81, DOG_GAIN = 0.82, DOG_MAX = 1.9, DOG_M = 0.385 * DOG_K + 0.1;   // GAIN・MAX は公園のページの DOG_RUN_GAIN・DOG_RUN_MAX（足が滑らない脚の速さ）
  const BUILDS = [], SEE = { op: 0.22, heights: [0.15, 0.7, 1.2].map(h => h * KID_K) };   // op：透けた時の濃さ／heights：子どもの足もと・体・頭の高さ（どれかが隠れたら透かす）
  // 塀つきの敷地の位置：x・zc 真ん中／W・D 塀の横と奥（塀の芯で測る。柱が敷地からはみ出さないよう、ふちから 0.15 内側）／dir 通りから奥へ向かう向き（世界の z の＋−）／street 通り側のふち
  function heiRect(cx, cz, face, lot) { const [lw, ld] = lot, dir = face === 180 ? 1 : -1, street = -cz * SP - dir * SP / 2, W = lw * SP - 0.3, D = ld * SP - 0.3;
    return { x: (cx + (lw - 1) / 2) * SP, zc: street + dir * (0.15 + D / 2), W, D, dir, street }; }
  const HEI_YARD = 0.4, LAWN_COL = '#a6cd84';         // 門から家の正面までの庭の奥行き（いちばん狭い時）と、庭の芝の色
  const LOT_COL = '#e6e1d6', LOT_GAP = 0.3;            // 敷地の色（道より白い石）と、道から建物の正面までのすき間
  async function placeBuildings() {
    let T, lib;
    try {
    const need = (have, src) => have() ? Promise.resolve() : new Promise(done => { const s = document.createElement('script'); s.src = src; s.onload = done; s.onerror = done; document.head.appendChild(s); });
    await Promise.all([need(() => window.MACHI_GLB, 'machi_data.js'), need(() => window.MACHI_HEI_GLB, 'machi_hei_data.js'), need(() => window.MACHI_TATEMONO, 'machi_tatemono.js')]);   // 塀のデータが読めなくても、建物は置く
    T = window.MACHI_TATEMONO; if (!T || !window.MACHI_GLB) throw new Error('建物のデータが読めない');
    lib = await T.load(THREE, GLTFLoader);
    } catch (e) { console.warn('[街] 建物のモデルが読めなかったので、積み木の建物にする', e); toyTown(); return; }
    const slabs = new THREE.Group();
    // 1 軒ずつ透かせるよう、材質は建物ごとに分ける（絵は共有のまま）。透かす判定に使う箱も作る
    // sukeru：もともと透ける材質（金網の網の目。2026-12-11）。透かし終わっても、透ける設定のままにする
    const seeThrough = (obj, kind) => { const mats = []; obj.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); if (o.material.transparent) o.material.userData.sukeru = true; mats.push(o.material); } }); obj.updateMatrixWorld(true); BUILDS.push({ kind, box: new THREE.Box3().setFromObject(obj), mats, op: 1, hide: false }); };
    // 塀は部品が多い（1 つの囲いで 20 個ほど）ので、材質ごとに 1 つへまとめてから置く（描く回数を減らす）
    const mergeHei = f => { f.updateMatrixWorld(true); const by = new Map();
      f.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); (by.get(o.material) || by.set(o.material, []).get(o.material)).push(g); });
      const out = new THREE.Group(); by.forEach((gs, m) => { const mesh = new THREE.Mesh(mergeGeometries(gs, false), m); mesh.castShadow = !m.transparent; mesh.receiveShadow = true; out.add(mesh); }); return out; };   // 透ける絵の板（金網の網の目。2026-12-11）は影を落とさない：落とすと、板の形の四角い影になる
    let heiTris = 0;
    LOTS.forEach(([kind, cx, cz, face = 0, o = null]) => {
      if (!lib.has(kind)) return;
      if (o && o.hei && lib.hasHei && lib.hasHei(o.hei)) {                       // 塀つきの敷地
        const R = heiRect(cx, cz, face, o.lot), sz = lib.size(kind), th = lib.heiSize(o.hei).thick;
        box(slabs, R.W, 0.05, R.D, o.tsuchi ? LOT_COL : LAWN_COL, R.x, 0.025, R.zc, false);
        const f = mergeHei(lib.hei(o.hei, R.W, R.D, { gate: o.gate })); f.rotation.y = face === 180 ? Math.PI : 0; f.position.set(R.x, 0.05, R.zc); town.add(f); seeThrough(f, 'hei_' + o.hei);
        // 2026-12-20：michi（長さ）があれば、門から通りへ出る小道を敷く（門の位置は machi_tatemono.js の塀と同じ決め方）
        if (o.michi) { const th0 = lib.heiSize(o.hei).thick, gx = (o.gate - 0.5) * Math.max(0, R.W - th0 - 0.6 - 0.3) * (face === 180 ? -1 : 1);
          box(slabs, o.pw || 0.56, 0.05, o.michi, LOT_COL, R.x + gx, 0.025, R.street - R.dir * o.michi / 2, false); }
        f.traverse(m => { if (m.isMesh) heiTris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
        // 家：塀の内側に収まるよう、要る時だけ少し縮める。奥に寄せて、通り側を庭にする（yori が 'mae' なら通り側に寄せる）
        const fs = Math.min(1, (R.D - th - 0.05 - HEI_YARD) / sz.d, (R.W - th - 0.3) / sz.w), w = sz.w * fs, d = sz.d * fs;
        const b = lib.make(kind); b.scale.setScalar(fs); b.rotation.y = face === 180 ? Math.PI : 0;
        const zHouse = o.yori === 'mae' ? R.zc - R.dir * (R.D / 2 - th / 2 - HEI_YARD - d / 2) : R.zc + R.dir * (R.D / 2 - th / 2 - 0.05 - d / 2);
        b.position.set(R.x + (o.side || 0) * Math.max(0, (R.W - th) / 2 - 0.15 - w / 2), 0.05, zHouse); town.add(b); seeThrough(b, kind);
        if (o.inu && o.side) { const m = DOG_M, in0 = R.x - R.W / 2 + th / 2 + m, in1 = R.x + R.W / 2 - th / 2 - m, hx = b.position.x;   // 犬の庭：家と反対側の空いた所（塀・家から m だけ離す）
          DOG.yard = { x0: o.side > 0 ? in0 : hx + w / 2 + m, x1: o.side > 0 ? hx - w / 2 - m : in1, z0: R.zc - R.D / 2 + th / 2 + m, z1: R.zc + R.D / 2 - th / 2 - m,
            trees: (o.trees || []).map(([u, v]) => [R.x + u, R.street + R.dir * (0.15 + v)]) }; }
        return;
      }
      // 2026-12-20「家などの配置物をマス目にピッタリ置かないといけないルールはない」：自由な置き方（5 つ目に free）。cx・cz は建物の真ん中（マスの単位。小数でよい）、face は正面の向き（度。0 ＝ 手前、90 ＝ 右、180 ＝ 奥、270 ＝ 左。間の角度でもよい）
//   敷地の白い板は、建物のまわり（pad）だけにして、あとは芝生のまま。path：正面から道へ出る小道の長さ／pw：小道の幅（店は、店の幅いっぱい）
      if (o && o.free) { const sz = lib.size(kind), yaw = face * Math.PI / 180, pad = o.pad == null ? 0.18 : o.pad, g = new THREE.Group();
        box(g, sz.w + pad * 2, 0.05, sz.d + pad * 2, LOT_COL, 0, 0.025, 0, false);
        if (o.path) box(g, o.pw || 0.56, 0.05, o.path, LOT_COL, o.px || 0, 0.025, sz.d / 2 + pad + o.path / 2, false);
        g.rotation.y = yaw; g.position.set(cx * SP, 0, -cz * SP); slabs.add(g);
        const b = lib.make(kind); b.rotation.y = yaw; b.position.set(cx * SP, 0.05, -cz * SP); town.add(b); seeThrough(b, kind); return; }
      const [lw, ld] = T.KINDS[kind].lot, sz = lib.size(kind), x = (cx + (lw - 1) / 2) * SP, front = -cz * SP + SP / 2;   // front：敷地の手前のふち
      box(slabs, lw * SP - 0.3, 0.05, ld * SP - 0.3, LOT_COL, x, 0.025, -(cz + (ld - 1) / 2) * SP, false);
      const b = lib.make(kind), back = -(cz + ld - 1) * SP - SP / 2;                                                    // back：敷地の奥のふち
      if (face === 180) { b.rotation.y = Math.PI; b.position.set(x, 0.05, back + LOT_GAP + sz.d / 2); }                 // 奥（北）の通りを向く建物は、敷地の奥に寄せる
      else if (face === 270) { b.rotation.y = -Math.PI / 2; b.position.set((cx - 0.5) * SP + LOT_GAP + sz.d / 2, 0.05, -(cz + (ld - 1) / 2) * SP); }   // 左（西）の道を向く建物は、敷地の左に寄せる
      else if (face === 90) { b.rotation.y = Math.PI / 2; b.position.set((cx + lw - 0.5) * SP - LOT_GAP - sz.d / 2, 0.05, -(cz + (ld - 1) / 2) * SP); }   // 2026-12-20：右（東）の道を向く建物は、敷地の右に寄せる
      else b.position.set(x, 0.05, front - LOT_GAP - sz.d / 2);                                                         // 建物は敷地の手前に寄せる（奥は庭）
      town.add(b); seeThrough(b, kind);
    });
    // 前（2026-12-20 の作り直しの前）：slabs.updateMatrixWorld(true); town.add(bake(slabs.children, false, false));
    { slabs.updateMatrixWorld(true); const sm = []; slabs.traverse(o => { if (o.isMesh) sm.push(o); }); town.add(bake(sm, false, false)); }   // 2026-12-20：自由な置き方の板は、向きごと入れ物に入っているので、中の形を拾う
    wrap.dataset.heiTris = heiTris;                  // 塀の三角の数（確かめ用）
    wrap.dataset.buildings = LOTS.length;            // 置いた数（確かめ用）
  }
  // 犬：庭の中の空いた点を選んで走り、着いたら少し立ち止まる、をくり返す
  const dogClear = (x, z, r = DOG_M + 0.04) => { const Y = DOG.yard; return x >= Y.x0 && x <= Y.x1 && z >= Y.z0 && z <= Y.z1 && Y.trees.every(([tx, tz]) => Math.hypot(tx - x, tz - z) > r); };
  function dogPick() {                                 // 次の行き先：今の所から木をよけてまっすぐ行ける点
    const Y = DOG.yard;
    for (let i = 0; i < 40; i++) { const x = Y.x0 + Math.random() * (Y.x1 - Y.x0), z = Y.z0 + Math.random() * (Y.z1 - Y.z0); if (!dogClear(x, z) || Math.hypot(x - DOG.x, z - DOG.z) < 0.7) continue;
      let ok = true; for (let k = 1; k < 8 && ok; k++) ok = dogClear(DOG.x + (x - DOG.x) * k / 8, DOG.z + (z - DOG.z) * k / 8, DOG_M); if (ok) return [x, z]; }
    return null;
  }
  async function addDog() {
    const Y = DOG.yard; if (!Y || Y.x1 - Y.x0 < 0.8 || Y.z1 - Y.z0 < 0.8) return;
    if (!window.DOG_GLB) await new Promise(done => { const s = document.createElement('script'); s.src = '../preview/dog_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
    if (!window.DOG_GLB) return;                       // 読めない時は、犬なし
    const bin = Uint8Array.from(atob(window.DOG_GLB), ch => ch.charCodeAt(0)), g = await new GLTFLoader().parseAsync(bin.buffer, ''), o = g.scene;
    o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; } });
    o.scale.setScalar(DOG_K);
    for (let i = 0; i < 60; i++) { const x = Y.x0 + Math.random() * (Y.x1 - Y.x0), z = Y.z0 + Math.random() * (Y.z1 - Y.z0); if (dogClear(x, z)) { DOG.x = x; DOG.z = z; break; } if (i === 59) return; }
    const run = (g.animations || []).find(c => c.name === 'Run');   // 走りの動き。立ち止まっている間は、速さ 0 で止める（公園のページと同じ）
    if (run) { DOG.mixer = new THREE.AnimationMixer(o); DOG.run = DOG.mixer.clipAction(run); DOG.run.play(); DOG.run.timeScale = 0; }
    o.position.set(DOG.x, 0.05, DOG.z); scene.add(o); DOG.obj = o; wrap.dataset.dog = 1;
  }
  function dogTick(dt) {
    if (!DOG.obj) return;
    if (DOG.to) {
      const dx = DOG.to[0] - DOG.x, dz = DOG.to[1] - DOG.z, d = Math.hypot(dx, dz); let dy = Math.atan2(dx, dz) - DOG.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      DOG.yaw += dy * Math.min(1, dt * 7);
      const step = Math.abs(dy) < 0.7 ? Math.min(d, DOG.speed * dt) : 0;   // 行き先の方を向いてから走り出す
      if (d > 1e-4) { DOG.x += dx / d * step; DOG.z += dz / d * step; }
      if (DOG.run) DOG.run.timeScale = dt > 0 ? Math.min(DOG_MAX, step / dt / DOG_K * DOG_GAIN) : 0;
      if (d - step < 0.02) { DOG.to = null; DOG.wait = 1.2 + Math.random() * 2.8; }
    } else { if (DOG.run) DOG.run.timeScale = 0; DOG.wait -= dt; if (DOG.wait <= 0) { DOG.to = dogPick(); if (!DOG.to) DOG.wait = 1; } }
    DOG.obj.position.set(DOG.x, 0.05, DOG.z); DOG.obj.rotation.y = DOG.yaw; if (DOG.mixer) DOG.mixer.update(dt);
  }
  // ---- 駐車場の車 ----
  // 2026-12-11「車全て採用する」：車の案 5 台（kuruma_e）を Meshy-7 で立体にした物（kuruma_glb → machi_kuruma_data.js）を、駐車場の枠（PARK_SPOTS）に停める。
  //   「車のサイズは、家を基準に小さく作って欲しい」：len が車の長さ（家の幅 2.1 ≒ 7〜8m として、軽 3.4m・ミニバン 4.7m ほど。丸っこい形なので、枠に収まるよう少し控えめ）
  //   mae：モデルの前がどちらを向いているか（+1 ＝ +x、-1 ＝ -x）。日本の駐車場らしく、後ろから入れて、前を通路の方（手前）へ向ける
  //   Meshy のモデルは 10 台とも、前が -x を向いていた（絵を撮って確かめた）
  const CARS = { kei: { len: 0.9, mae: -1 }, compact: { len: 1.0, mae: -1 }, minivan: { len: 1.15, mae: -1 }, sedan: { len: 1.15, mae: -1 }, suv: { len: 1.08, mae: -1 },
    // 2026-12-11「配達のトラックとか欲しい」「他の車やバイクも採用する」：働く車 5 台
    haitatsu_truck: { len: 1.25, mae: -1 }, keitora: { len: 0.9, mae: -1 }, haitatsu_van: { len: 1.05, mae: -1 }, kyuukyuusha: { len: 1.3, mae: -1 }, scooter: { len: 0.5, mae: -1 } };
  // どの枠に、どの車を停めるか：[枠の番号（PARK_SPOTS の順。病院の横 0〜5、11 マス目の奥 6〜8、20 マス目の奥 9〜11）, 車, 横のずれ, 向きのずれ（度）]。空いた枠も残す
  const PARKED = [[0, 'compact', 0.02, 2], [1, 'minivan', -0.01, -1], [3, 'haitatsu_van', 0.03, 1], [4, 'sedan', -0.02, -2], [6, 'suv', 0.01, -1], [8, 'haitatsu_truck', -0.02, 1], [9, 'keitora', 0.02, 1], [11, 'kei', -0.02, -2]];
  // 枠の外に停める車：[車, x, z, 向き（度。0 ＝ 前が手前、-90 ＝ 前が左、90 ＝ 前が右）]
  //   救急車：病院の建物の手前（敷地の上）に、入り口のある左の道の方を向けて。スクーター：パン屋の前の道ばたに
  // 前（2026-12-20 の作り直しの前）：const PLACED = [['kyuukyuusha', 21.6, -1.95, -90], ['scooter', 13.9, -1.4, 90]];   // スクーターは、パン屋のドアの右（ドアの前をふさがない）
  // 2026-12-20：パン屋を動かしたので、スクーターも店の前へ（ドアの右）
  const PLACED = [['kyuukyuusha', 21.6, -1.95, -90], ['scooter', 11.85, -1.62, 90]];
  async function addCars() {
    if (!window.MACHI_KURUMA_GLB) await new Promise(done => { const s = document.createElement('script'); s.src = 'machi_kuruma_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
    const G = window.MACHI_KURUMA_GLB; if (!G) return;   // 読めない時は、車なし
    const tpl = {};
    for (const kind of Object.keys(CARS)) {
      if (!G[kind]) continue;
      const bin = Uint8Array.from(atob(G[kind]), ch => ch.charCodeAt(0)), o = (await new GLTFLoader().parseAsync(bin.buffer, '')).scene;
      o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.material) { m.material.metalness = 0; m.material.roughness = 0.85; } } });
      const bb = new THREE.Box3().setFromObject(o), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), k = CARS[kind].len / sz.x;   // モデルは x が長さ
      o.position.set(-c.x, -bb.min.y, -c.z); const g = new THREE.Group(); g.add(o); g.scale.setScalar(k); g.rotation.y = -CARS[kind].mae * Math.PI / 2;   // 前を +z（手前）へ
      const w = new THREE.Group(); w.add(g); tpl[kind] = w;
    }
    let n = 0;
    PARKED.forEach(([i, kind, dx, deg]) => { const sp = PARK_SPOTS[i], t = tpl[kind]; if (!sp || !t) return;
      const car = t.clone(); car.position.set(sp.x + dx, 0.05, sp.head + 0.06 + CARS[kind].len / 2); car.rotation.y = deg * Math.PI / 180; town.add(car); n++; });
    PLACED.forEach(([kind, x, z, deg]) => { const t = tpl[kind]; if (!t) return; const car = t.clone(); car.position.set(x, 0.05, z); car.rotation.y = deg * Math.PI / 180; town.add(car); n++; });
    wrap.dataset.cars = n;
  }
  // ---- ゴールの通過ゲート ----
  // 2026-12-11「ゴールに通過ゲートのようなものがほしい」：案 4 つ（gate_e）から「３にする」＝木と花のアーチ。Meshy-7 で立体にした物（gate_glb → machi_gate_data.js）を、
  //   ゴールのマスの入り口（29 マス目との境）に、道をまたいで置く。子どもは、その下をくぐってゴールに入る。
  //   w：ゲートの横幅（柱の外から外。道の石のふち 2.8 より少し広く、柱が子どもの通り道にかからない）。子どもの背（1.7）が旗の下をくぐれる高さになる大きさ
  //   yaw：モデルの向きの直し（度）。はじめ 0（花と星のある正面を、歩いて来る手前 +z へ）にしたら、遊ぶ時のカメラは子どもの前（奥）から見るので、何も付いていない裏ばかり映った。
  //        180 にして、正面を奥（ゴールの側）へ向けた。遊ぶ時は、いつも花と星の側が映る（マップだけのページを手前から見ると、裏が見える）
  //   hashira・hari：子どもを隠した時に透かす判定の箱（柱の太さ＝横幅との比、梁と旗の下のふち＝高さとの比）。くぐる穴の所は当たらないので、柱か梁が子どもに重なった時だけ透ける
  //   near：ゲートから この距離より遠い子は、透かす判定に入れない（ゴールした時に、ずっと後ろの子のせいでゲートが透けて、見えなくなったので。5 ＝ 手前の 2 マス＝ 28・29 マス目まで）
  const GATE = { w: 3.3, yaw: 180, hashira: 0.22, hari: 0.5, near: 5 };
  async function addGate() {
    if (!window.MACHI_GATE_GLB) await new Promise(done => { const s = document.createElement('script'); s.src = 'machi_gate_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
    const G = window.MACHI_GATE_GLB; if (!G || !G.goal_gate) return;   // 読めない時は、ゲートなし
    const bin = Uint8Array.from(atob(G.goal_gate), ch => ch.charCodeAt(0)), o = (await new GLTFLoader().parseAsync(bin.buffer, '')).scene;
    o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.material) { m.material.metalness = 0; m.material.roughness = 0.9; } } });
    const turn = new THREE.Group(); turn.add(o); turn.rotation.y = GATE.yaw * Math.PI / 180; turn.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(turn), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), k = GATE.w / sz.x;
    turn.position.set(-c.x, -bb.min.y, -c.z); const g = new THREE.Group(); g.add(turn); g.scale.setScalar(k);
    const a = NODES[NODES.length - 2].pos, b = NODES[NODES.length - 1].pos;   // 29 マス目とゴール
    g.position.set((a.x + b.x) / 2, 0.04, (a.z + b.z) / 2); town.add(g);
    // 「配置によってキャラが隠れる場合は、キャラを見え無くしている建物を透過させて欲しい」と同じ扱い：ゲートの柱か梁が子どもを隠したら、うすくする（箱は 3 つ：左の柱・右の柱・梁）
    { const mats = []; o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); mats.push(m.material); } });
      const W = GATE.w, H = sz.y * k, D = sz.z * k / 2 + 0.05, x = g.position.x, z = g.position.z, bx = (x0, x1, y0, y1) => new THREE.Box3(new THREE.Vector3(x0, y0, z - D), new THREE.Vector3(x1, y1, z + D));
      BUILDS.push({ kind: 'gate', box: bx(x - W / 2, x + W / 2, H * GATE.hari, H), boxes: [bx(x - W / 2, x - W / 2 + W * GATE.hashira, 0, H), bx(x + W / 2 - W * GATE.hashira, x + W / 2, 0, H), bx(x - W / 2, x + W / 2, H * GATE.hari, H)], near: GATE.near, at: g.position.clone(), mats, op: 1, hide: false }); }
    wrap.dataset.gate = (sz.y * k).toFixed(2);   // 確かめ用：ゲートの高さ
  }
  placeBuildings().then(addDog).catch(e => console.warn('[街] 建物を置く途中で止まった', e));
  addCars().catch(e => console.warn('[街] 車を置けなかった', e));
  addGate().catch(e => console.warn('[街] ゴールのゲートを置けなかった', e));
  // 公園のモデル（4MB）は、この時に読む。読めなくても、街と道はそのまま見える
  await new Promise(done => {
    if (window.PARKMAP_GLB) return done();
    const s = document.createElement('script'); s.src = '../preview/park12_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s);
  });
  if (window.PARKMAP_GLB) {
    const bin = Uint8Array.from(atob(window.PARKMAP_GLB), ch => ch.charCodeAt(0));
    new GLTFLoader().parse(bin.buffer, '', gltf => { try { addScenery(gltf.scene); } catch (e) { console.warn('[街] 公園のモデルを置けなかった', e); } }, () => {});
  }

  // ---- 子ども ----
  const KIN3 = window.KIN && KIN.poly ? KIN.poly(THREE) : null;   // 肩に載るポリゴンの菌（kin.js。2026-12-29 幼児期の盤にも）
  const KIDS = [];                                     // { root, tag, mixer, actions, cur, queue, sq, yaw }
  function nameTag(k, i) {
    const tex = textTex(256, 72, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.94)'; rrect(g, 3, 3, w - 6, h - 6, 30); g.fill(); g.lineWidth = 6; g.strokeStyle = k.color; g.stroke();
      g.fillStyle = k.color; g.beginPath(); g.arc(38, h / 2, 17, 0, 7); g.fill(); g.fillStyle = '#1c1f26'; g.font = `700 36px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(`${i + 1}P ${k.name}`, 64, h / 2 + 2, w - 78); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.scale.set(0.96, 0.27, 1); s.position.y = 1.3 * KID_K + KID_NOBI;   /* 名札の大きさは変えない（子どもと一緒に大きくすると、同じマスに並んだ時にうしろの子の顔を隠した） */ s.renderOrder = 10; return s;
  }
  // 2026-12-11「今、移動は走りになってるけど、スキップに変えてみて欲しい」：マスからマスへ動く時の動きを、走り（Run）からスキップ（Skip）に替えた。スキップの無いモデルは、今までどおり走る
  const KID_MOVE = 'Skip';
  const moveClip = K => { const n = K.actions && K.actions[KID_MOVE] ? KID_MOVE : 'Run'; wrap.dataset.kidMove = n; return n; };
  // 2026-12-11「スキップおかしいから、ちゃんと見えるようにして欲しい」：進む速さに足の動きが合っていなかった（1 マス 0.43 秒は、スキップの足の 3 倍より速い）。
  //   → 足の動きの速さを、実際に進む速さに合わせる（KID_NAT：動きを等倍で回した時に、足が滑らない速さ。公園のページの MOVE_SPEED に、街の子どもの倍率を掛けたもの）。
  //   → 1 マスにかける時間のほうは、双六の盤（board.html の WAIT.step3d）で、スキップに合う長さに延ばした。
  //   → 「CPU の番を速く」の時のように、スキップでは足が追いつかない速さ（KID_SKIP_MAX 倍より上）の時は、走りにする
  //   → はじめは公園のページの数（スキップ 1.7）をそのまま使ったが、街で測ると、着地している足が体の速さの半分ほどで前へ滑っていた（体 2.0 の時、つま先のいちばん遅い時で 0.9 前後）。
  //     着地している足が止まる速さを測り直して、スキップは 0.93 にした（動きを等倍で回した時。街の 1 秒あたり）
  const KID_NAT = { Skip: 0.82, Run: 2.1 }, /* 前の体：{ Skip: 0.93, Run: 2.8 * PS * KID_BIG }、KID_SKIP_MAX = 1.5。2026-12-27：SD は脚が短いので、足の速さを測り直した（dougu/ashi.mjs） */ KID_SKIP_MAX = 1.8, KID_RUN_MAX = 1.9, KID_HOLD = 0.4;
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
  const KID_HANE = { a: 0.105 * KID_H * KID_SE / 1.407, lo: 0.355, hi: 0.869 };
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
  // 娘のモデルを 1 人分読む（2026-12-26：変身でも使うので、makeKids の中から出した。中身は同じ）。読めない時は null。tex：色の絵が届いたら済む
  // 髪や服の部品が細かく、遠くで絵が縮むと隣の部品の色が混ざって細い線が出る。縮め方を 2 段弱める（小学期の街と同じ。2026-12-27）
  const KID_KUKKIRI = x => { x.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n diffuseColor *= texture2D(map, vMapUv, -2.0);\n#endif'); }; x.customProgramCacheKey = () => 'kid-kukkiri'; };
  const KID_YOMI = {}, kidYomu = (genre, i) => KID_YOMI[genre + i] ||= new Promise(res => {
      const K = {}, src = KID_SRC[genre]; if (!src) return res(null);
      new GLTFLoader().load(CDN + src[0] + '.zip', gltf => {
        const m = gltf.scene, gbox = new THREE.Box3(); let neckY = null;
        // 大きさの合わせ方は公園のページと同じ（首の関節の高さでそろえる）。材質も同じ直し（金属 0・ざらつき 1・光らせない）をして、その子の色の絵を貼る
        m.traverse(o => { if (o.isMesh && /^Icosphere/.test(o.name)) o.visible = false; else if (o.isMesh) { o.geometry.computeBoundingBox(); gbox.union(o.geometry.boundingBox); o.castShadow = true; o.frustumCulled = false; } });
        m.traverse(o => { if (!o.isSkinnedMesh || neckY !== null || /^Icosphere/.test(o.name)) return; const b = o.skeleton.bones.findIndex(x => x.name === 'neck'); if (b >= 0) neckY = o.skeleton.boneInverses[b].clone().invert().elements[13]; });
        const sc = KID_M;   // 前：((neckY !== null && neckY - gbox.min.y > 0.1) ? 0.438 / (neckY - gbox.min.y) : 1 / (gbox.max.y - gbox.min.y)) * (KID_ADJ[genre] || 1) * KID_H（2026-12-27。理由は KID_M の所）
        m.scale.setScalar(sc); m.position.y = -gbox.min.y * sc;
        m.traverse(o => { if (o.isMesh && !/^Icosphere/.test(o.name)) [].concat(o.material).forEach(x => { x.metalness = 0; x.roughness = 1; x.metalnessMap = null; x.roughnessMap = null; x.emissiveMap = null; x.emissive.setRGB(0, 0, 0); KID_KUKKIRI(x); x.needsUpdate = true; }); });
        K.tex = new Promise(ok => new THREE.TextureLoader().load(CDN + src[1][i] + '.jpg', t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.traverse(o => { if (o.isMesh && !/^Icosphere/.test(o.name)) [].concat(o.material).forEach(x => { x.map = t; x.needsUpdate = true; }); }); ok(); }, undefined, ok));
        K.mixer = new THREE.AnimationMixer(m); K.actions = {}; gltf.animations.forEach(c => { K.actions[c.name] = K.mixer.clipAction(c); });
        if (!K.actions.Walk && K.actions.Walk_Child) K.actions.Walk = K.actions.Walk_Child;
        K.baseY = m.position.y; K.hane = 0; K.haneOf = haneCurve(m, K.actions.Skip);   // スキップの跳ねを足す用意（2026-12-12）
        K.model = m; res(K);
      }, undefined, () => { delete KID_YOMI[genre + i]; res(null); });
  });
  function kidNoseru(K, D) {                            // 読んだモデルを、その子に載せる（前のモデルか駒は外す）
    if (K.model) { K.mixer.stopAllAction(); K.root.remove(K.model); } if (K.pawn) { K.root.remove(K.pawn); K.pawn = null; }
    Object.assign(K, { mixer: D.mixer, actions: D.actions, baseY: D.baseY, hane: 0, haneOf: D.haneOf, model: D.model, cur: null }); K.root.add(D.model);
  }
  function makeKids() {
    S.kids.forEach((k, i) => {
      const root = new THREE.Group(), K = { root, queue: [], sq: k.pos, yaw: 0, move: null };
      const pawn = K.pawn = new THREE.Group();                  // モデルが読めるまでの駒
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.5, 16), mat(k.color)); body.position.y = 0.25; body.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), mat(k.color)); head.position.y = 0.62; head.castShadow = true; pawn.add(body, head); root.add(pawn);
      root.add(K.tag = nameTag(k, i)); root.position.copy(standPos(k.pos, i)); scene.add(root); KIDS.push(K);
      const g = k.genre; kidYomu(g, i).then(D => { if (D && !K.model) { kidNoseru(K, D); play(K, K.queue.length ? moveClip(K) : 'Idle'); } });   // 読めない時は駒のまま
    });
  }
  // いまの番の子の足もとの輪
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 40), new THREE.MeshBasicMaterial({ color: '#2f6fd0', transparent: true, opacity: 0.85, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
  ring.renderOrder = 2;   // 2026-12-20「カーソルの丸がマスの下にある」：マスの札は角を透かす（transparent）ので、透ける物どうしの描く順で札が丸の上に塗られていた。丸を札の後に描く

  // ---- 盤とのやりとり ----
  const VIEW = { mode: 'near', at: new THREE.Vector3(0, 0, 0), pos: new THREE.Vector3(0, 12, 11.5), yaw: Math.PI, camYaw: Math.PI, mix: 0, c: null, first: true };
  // ---- ゴールした子へ寄る（2026-12-17「各ブロックでゴールした時、娘にズームが寄る演出が欲しい」）----
  //   盤の goalIn から M.zoom(i, hold) を呼ぶ。近くのカメラ（ななめ前から）と同じ向きのまま、遠さを ZOOM_K 倍まで縮め、見る点を子どもの少し先の足もと（高さ 0.5）から、
  //   その子の顔の高さ（ZOOM_Y）へ移す。寄る間は、全体の見え方を選んでいても近くにする。寄る・もどるは ZOOM_IN・ZOOM_OUT ミリ秒くらいで、なめらかに（Claude の仮）
  const ZOOM = { i: -1, want: 0, k: 0 }, ZOOM_K = 0.45, ZOOM_Y = 1.15 + KID_NOBI, ZOOM_IN = 900, ZOOM_OUT = 900;
  // 2026-12-17「グッと真正面に寄る感じ」：上から見下ろしたまま遠さを縮めるだけ（ZOOM_K）だったのを、顔の高さまでカメラを下ろし、顔のすぐ前（ZOOM_NEAR）まで寄せるようにした。
  //   ZOOM_NEAR＝寄りきった時の、見る点（顔）からのずれ（横・上・うしろ）。上は少しだけ（ほぼ目の高さから）。子どもは止まるとカメラの方を向くので、顔が正面に映る。
  //   寄る間は、名札を隠す（顔に重なるので）。ZOOM_K は、今は使っていない
  const ZOOM_HEN = [0, 0.7, 5.2], ZOOM_HEN_Y = 0.62 + KID_NOBI / 2;   // 変身の時の寄り（2026-12-26）：全身が札の上に入る遠さ。寄る間は、同じマスのほかの子を隠す（手前の子がかぶるので）
  const ZOOM_NEAR = [0, 0.15, 2.15];   // 前：2.0（2026-12-27：SD は頭とリボンが大きいので、少しだけ離す）   // yaw：カメラが見ている向き（π＝北が上）
  // ---- 盤面の紹介（2026-12-17「幼児期からスタート時に、…コース説明のような感じで、双六の盤面を紹介して欲しい」）----
  //   盤の「はじめる」→ 入園式のあと、最初のサイコロの前に M.shoukai() を呼ぶ。
  //   街の全体を上から見せる（TOUR_T.zen 秒）→ スタートの上へ下りる（oriru）→ 道をなぞってゴールまで飛ぶ（tobu）→ ゴールで止まる（tomaru）→ 番の子のいつものカメラへもどる（modoru）。もどり終えたら解決する。
  //   飛ぶ間のカメラは、北（奥）を向いたまま、進む向きへ TOUR_CAM.furi だけ首を振る（道が折り返すたびに、ぐるっと回ると目が回るので）。高さ（h）は、いちばん高い建物（病院 4.6）より上。
  //   TOUR_CAM：h＝見る点からの高さ／back＝うしろへの遠さ／fwd＝見る点を、道の点より何歩ぶん先に置くか／furi＝首を振る角度／mado＝進む向きをならす長さ（道の上の前後）。数は、どれも Claude の仮
  // const TOUR_T = { hairu: 0.9, zen: 1.8, oriru: 1.6, tobu: 7.5, tomaru: 1.2, modoru: 1.4 }   ← 1 番目（スタートからゴールへ）
  const TOUR_T = { hairu: 0.9, zen: 1.8, goal: 1.4, tobu: 7.5, yoru: 1.4, up: 1.8, modoru: 1.4 }, TOUR_CAM = { h: 14, back: 12, fwd: 1.5, furi: 0.6, mado: 4 };   // はじめは h 7.5・back 10.5：低くて、手前の建物が道を隠した（撮って確かめて、高く・遠くした）
  const TOUR = { on: false, dan: '', t: 0, k: 0, k0: 1, sq: -1, short: false, cb: null, res: null, pos: new THREE.Vector3(), at: new THREE.Vector3(), mp: new THREE.Vector3(), ma: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3() };
  const TOUR_LEN = (NODES.length - 1) * SP;             // 道の長さ（マスの間隔は、どこも SP）
  const tourPoint = (s, out) => { const x = Math.max(0, Math.min(NODES.length - 1 - 1e-6, s / SP)), i = Math.floor(x); return out.copy(NODES[i].pos).lerp(NODES[i + 1].pos, x - i); };   // スタートから道のり s の所
  function tourFly(u, pos, at, gyaku) {                 // 道の u（0＝スタート〜1＝ゴール）の所を見るカメラ。gyaku：ゴールからスタートへさかのぼる時（手前を向き、進む方へ首を振る）
    const s = u * TOUR_LEN, c = tourPoint(s, TOUR.c), a = tourPoint(s - TOUR_CAM.mado, TOUR.a), b = tourPoint(s + TOUR_CAM.mado, TOUR.b);
    const dx = (b.x - a.x) / Math.max(1e-6, Math.hypot(b.x - a.x, b.z - a.z)), yaw = (gyaku ? 0 : Math.PI) - TOUR_CAM.furi * dx, fx = Math.sin(yaw), fz = Math.cos(yaw);
    at.set(c.x + fx * TOUR_CAM.fwd, 0.5, c.z + fz * TOUR_CAM.fwd); pos.set(at.x - fx * TOUR_CAM.back, at.y + TOUR_CAM.h, at.z - fz * TOUR_CAM.back);
  }
  const tourEnd = () => { TOUR.on = false; TOUR.k = 0; TOUR.dan = ''; TOUR.kao = false; if (FREE) KIDS.forEach(K => { K.root.visible = false; });   // マップだけのページ：紹介の間だけ立たせた子どもを、隠す
    if (FREE && TOUR.fp) { cam.position.copy(TOUR.fp); FREE.target.copy(TOUR.fa); FREE.enabled = true; FREE.update(); }   // マップだけのページ：手で動かすカメラを、紹介の前の所へ返す
    const r = TOUR.res; TOUR.res = null; if (TOUR.cb) TOUR.cb('owari', -1); if (r) r(); };
  /* 前（2026-12-17 の 1 番目）：街の全体 → スタートの上へ下りる → ゴールまで飛ぶ → ゴールで止まる → もどる
  function tourTick(dt) {
    const T = TOUR_T, sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const ez = (x, a = 0.15) => { const v = 1 / (1 - a); return x < a ? v * x * x / (2 * a) : x > 1 - a ? 1 - v * (1 - x) * (1 - x) / (2 * a) : v * (x - a / 2); };   // 出だしと終わりだけ、ゆっくり
    const dan = d => { if (TOUR.dan !== d) { TOUR.dan = d; if (TOUR.cb) TOUR.cb(d, TOUR.sq); } };
    TOUR.t += dt;
    if (TOUR.dan === 'modoru') { TOUR.k = TOUR.k0 * (1 - sm(TOUR.t / T.modoru)); if (TOUR.t >= T.modoru) tourEnd(); return; }
    let t = TOUR.t; TOUR.k = sm(t / T.hairu);
    if (t < T.zen) { dan('zen'); TOUR.pos.copy(ALL_POS); TOUR.at.copy(ALL_AT); return; }
    t -= T.zen;
    if (TOUR.short) { TOUR.k0 = TOUR.k; TOUR.t = 0; dan('modoru'); return; }                    // 短く：全体を見せるだけ
    if (t < T.oriru) { dan('oriru'); tourFly(0, TOUR.mp, TOUR.ma); const k = sm(t / T.oriru); TOUR.pos.copy(ALL_POS).lerp(TOUR.mp, k); TOUR.at.copy(ALL_AT).lerp(TOUR.ma, k); return; }
    t -= T.oriru;
    if (t < T.tobu) { const u = ez(t / T.tobu), sq = Math.round(u * (NODES.length - 1)); tourFly(u, TOUR.pos, TOUR.at); dan('tobu'); if (sq !== TOUR.sq) { TOUR.sq = sq; if (TOUR.cb) TOUR.cb('masu', sq); } return; }
    t -= T.tobu;
    if (t < T.tomaru) { tourFly(1, TOUR.pos, TOUR.at); dan('tomaru'); return; }
    TOUR.k0 = TOUR.k; TOUR.t = 0; dan('modoru');
  }
  */
  // 2026-12-17「演出はゴールから始めて、スタートに立つ娘たちのアップ終わる方が良い」：
  //   ゴールを見せる（TOUR_T.goal 秒。いきなり切り替える）→ 道をさかのぼってスタートまで飛ぶ（tobu。進む向き＝手前を向く）→ スタートに立つ子どもたちへ寄る（yoru）→ 寄ったまま止まる（up）→ 番の子のいつものカメラへもどる（modoru）。
  //   寄った時のカメラ（TOUR_UP）は、いつものカメラと同じ向き（子どもの顔が見える、ななめ前）から、低く・近く。y＝見る高さ／dist＝遠さ／h＝見る点からの高さ。寄っている間は、名札を隠す（顔に重なるので）。
  //   短い版（short。全員が CPU で「速く」の時）は、前と同じく、街の全体を見せるだけ。数は、どれも Claude の仮
  const TOUR_UP = { y: 1.0 + KID_NOBI / 2, dist: 5.3, h: 1.5 };
  function tourUp(pos, at) {                            // スタートに立つ子どもたちへ寄ったカメラ
    const c = TOUR.c.set(0, 0, 0); if (KIDS.length) { KIDS.forEach(K => c.add(K.root.position)); c.multiplyScalar(1 / KIDS.length); } else c.copy(NODES[0].pos);
    const yaw = headYaw(0) + (CAM.mawari || 0), bx = Math.sin(yaw), bz = Math.cos(yaw);
    at.set(c.x, TOUR_UP.y, c.z); pos.set(at.x - bx * TOUR_UP.dist, at.y + TOUR_UP.h, at.z - bz * TOUR_UP.dist);
  }
  function tourTick(dt) {
    const T = TOUR_T, last = NODES.length - 1, sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const ez = (x, a = 0.15) => { const v = 1 / (1 - a); return x < a ? v * x * x / (2 * a) : x > 1 - a ? 1 - v * (1 - x) * (1 - x) / (2 * a) : v * (x - a / 2); };   // 出だしと終わりだけ、ゆっくり
    const dan = d => { if (TOUR.dan !== d) { TOUR.dan = d; if (TOUR.cb) TOUR.cb(d, TOUR.sq); } };
    const masu = sq => { if (sq !== TOUR.sq) { TOUR.sq = sq; if (TOUR.cb) TOUR.cb('masu', sq); } };
    TOUR.t += dt;
    if (TOUR.dan === 'modoru') { TOUR.k = TOUR.k0 * (1 - sm(TOUR.t / T.modoru)); if (TOUR.t >= T.modoru) tourEnd(); return; }
    let t = TOUR.t;
    if (TOUR.short) { TOUR.k = sm(t / T.hairu); if (t < T.zen) { dan('zen'); TOUR.pos.copy(ALL_POS); TOUR.at.copy(ALL_AT); return; } TOUR.k0 = TOUR.k; TOUR.t = 0; dan('modoru'); return; }   // 短く：全体を見せるだけ
    TOUR.k = 1;
    if (t < T.goal) { tourFly(1, TOUR.pos, TOUR.at, true); dan('goal'); masu(last); return; }
    t -= T.goal;
    if (t < T.tobu) { const u = 1 - ez(t / T.tobu); tourFly(u, TOUR.pos, TOUR.at, true); dan('tobu'); masu(Math.round(u * last)); return; }
    t -= T.tobu;
    if (t < T.yoru + T.up) { TOUR.kao = true; tourFly(0, TOUR.pos, TOUR.at, true); tourUp(TOUR.mp, TOUR.ma); const k = sm(t / T.yoru); TOUR.pos.lerp(TOUR.mp, k); TOUR.at.lerp(TOUR.ma, k); masu(0); dan(t < T.yoru ? 'yoru' : 'up'); return; }
    TOUR.k0 = 1; TOUR.t = 0; TOUR.kao = false; dan('modoru');
  }
  const M = window.MAP3D = {
    ready: true, KIN3, paused: false, CAM, VIEW, cam, plates, BUILDS, DOG, PARK_SPOTS, KIDS, setMasu, masu: () => masuNow,   // setMasu('b'｜'c'｜'ji')：マスの絵の組を替える（2026-12-11）／ VIEW・cam・plates は確かめ用（カメラの向きを数字で見る）
                     // CAM：カメラの決めごと（確かめる時に、寄りの絵を撮るために外から変えられる）
    // 盤を描くたびに呼ばれる：歩いていない子を、盤の位置（k.pos）に合わせる
    sync() {
      if (!KIDS.length && S.kids.length) makeKids();
      KIDS.forEach((K, i) => { const k = S.kids[i]; if (K.queue.length || K.sq === k.pos) return; K.sq = k.pos; K.root.position.copy(standPos(k.pos, i)); });
    },
    // 1 マス進む（ms：そのマスへ着くまでの時間）
    // more：このあと続けて次のマスへ進むか（盤が知らせる）。2026-12-11「まだ全キャラスキップがぎこちないのは何故？」：
    //   盤は 1 マスごとに step を呼ぶ。着いた時に次のマスがまだ届いていないと、いったん「止まる姿」に切り替わり、次のマスでスキップが頭からやり直しになっていた（マスごとに 1 回。体もカメラの方へ回りかけていた）。
    //   → 続きがある時は、着いても動きを切り替えず、次のマスが届くのを待つ（KID_HOLD 秒まで。届かなければ止まる姿にする）
    step(i, sq, ms, more, run) { const K = KIDS[i]; if (!K) return; K.sq = sq; K.queue.push({ p: standPos(sq, i), ms: Math.max(60, ms), more: !!more, run: !!run }); },   // run：走る（目が 5 以上。2026-12-12）
    view(mode) { VIEW.mode = mode; },
    // 性格の変身（2026-12-26。henshin.js から）：kawaruYomu で先に読み、kawaru で光の中で入れ替える（ms：入れ替わるまで。kae：入れ替わった瞬間に盤へ知らせる）
    kawaruYomu: (i, genre) => kidYomu(genre, i).then(D => D && D.tex),
    async kawaru(i, genre, ms, kae) { const K = KIDS[i], D = await Promise.race([kidYomu(genre, i), new Promise(r => setTimeout(r, 1500, null))]); if (!K) return kae();
      await HENSHIN.hikari(THREE, { scene, obj: () => K.model || K.root, at: K.root.position, h: KID_H, iro: HENSHIN.IRO[genre], ms, kae() { if (D) kidNoseru(K, D); play(K, 'Wave'); kae(); } });
      setTimeout(() => { if (!K.queue.length && ZOOM.i !== i) play(K, 'Idle'); }, 1100); },
    // ゴールした子へ寄る（2026-12-17）：i 番の子へカメラを寄せ、hold ミリ秒そのまま止めてから、元の遠さへもどす。もどり終えたら解決する（下の「ゴールした子へ寄る」）
    // 前（2026-12-17 の 1 番目・2 番目）：
    // zoom(i, hold = 2000) { ZOOM.i = i; ZOOM.want = 1;
    //   return new Promise(res => setTimeout(() => { ZOOM.want = 0; setTimeout(() => { ZOOM.i = -1; res(); }, ZOOM_OUT); }, ZOOM_IN + hold)); },
    // 2026-12-17「乳児以外は手を振って欲しい」：寄り始めたら、その子が手を振る（Wave）。もどり始めたら、止まる姿（Idle）にもどす
    zoom(i, hold = 2000, hen = false) { ZOOM.i = i; ZOOM.want = 1; ZOOM.hen = hen; const K = KIDS[i]; if (K && !hen) play(K, 'Wave');
      const yoso = hen ? KIDS.filter(o => o !== K && o.root.visible && o.root.position.distanceTo(K.root.position) < 3) : []; yoso.forEach(o => { o.root.visible = false; });
      return new Promise(res => setTimeout(() => { ZOOM.want = 0; yoso.forEach(o => { o.root.visible = true; }); if (K && !K.queue.length) play(K, 'Idle'); setTimeout(() => { ZOOM.i = -1; res(); }, ZOOM_OUT); }, ZOOM_IN + hold)); },
    pause(on) { M.paused = on; },
    // 盤面の紹介（2026-12-17。上の「盤面の紹介」）。opt.short：全体を見せるだけ／opt.onDan(段, マス)：段が変わった時・飛んでいてマスの上を通った時（段 'masu'）に呼ぶ。もどり終えたら解決する
    // 2026-12-17「演出が出来たら、街マップ（見るだけ）で演出が見れるようにして欲しい」：マップだけのページ（手で動かすカメラ）でも見られる。紹介の間は手で動かせず、終わると紹介の前の向きへもどる
    //   マップだけのページには子どもが居ないので、S.kids に入っていれば、紹介の間だけスタートに立たせる（最後が「娘たちのアップ」なので）
    shoukai(opt = {}) { if (TOUR.on) return Promise.resolve(); if (FREE) { freeGoal = null; FREE.enabled = false; TOUR.fp = cam.position.clone(); TOUR.fa = FREE.target.clone();
        if (!KIDS.length && S.kids.length) makeKids(); KIDS.forEach(K => { K.root.visible = true; }); }
      Object.assign(TOUR, { on: true, dan: '', t: 0, k: 0, k0: 1, sq: -1, kao: false, short: !!opt.short, cb: opt.onDan || null }); return new Promise(res => { TOUR.res = res; }); },
    shoukaiSkip() { if (TOUR.on && TOUR.dan !== 'modoru') { TOUR.k0 = TOUR.k; TOUR.t = 0; TOUR.kao = false; TOUR.dan = 'modoru'; if (TOUR.cb) TOUR.cb('modoru', TOUR.sq); } },   // とばす：いまの所から、いつものカメラへもどる
    shoukaiYame() { if (TOUR.on) tourEnd(); },           // すぐやめる（街を描いていない時は、もどる動きが進まないので）
    // 紹介の間に、街の下へ出す字（盤と、マップだけのページで同じ物を出す）。返ってきた関数に（段, マス）を渡すと、出す字が返る（変えない時は null）。字は Claude の仮
    //   はじめは、ゴールまでのマスの数と、公園・対決の数。公園・対決・ゴールの上を通る時に、その名前（次の名前が出るまで、そのまま。はじめは「2 マス過ぎたら、はじめの字へもどす」にしたが、0.4 秒しか出ず読めなかった）
    //   2026-12-17（ゴールから始める形にした時）：マスの数の字は出したままにし、通りかかったマスの名前は、その下の別の行に出す。{ zen：マスの数の字, masu(マス)：その行に出す字（変えない時は null） }
    shoukaiJi() { const n = f => SQUARES.filter(f).length;
      return { zen: `ゴールまで ${SQUARES.length - 1} マス（公園 ${n(q => q.park)} か所・対決 ${n(q => q.duel)} か所）`,
               masu(sq) { const q = SQUARES[sq]; return q.start ? 'スタート' : q.park || q.duel || q.goal ? `${sq} マス目　${q.tx}` : null; } }; },
    TOUR, TOUR_T, TOUR_CAM,                              // 確かめ用
  };
  // ---- 手で動かすカメラ（マップだけを見るページ）----
  // ドラッグで回す・ホイール（2 本指のつまみ）で拡大縮小・右ドラッグ（2 本指）で見る場所を動かす。ボタンからも同じ事ができる（M.free）。
  // ボタンで動かす時は、行き先（goal）へなめらかに寄せる。手で触ったら、そこで止める
  let FREE = null, freeGoal = null;
  if (OrbitControls) {
    const HOME = { naname: { pos: [9.1, 33, 27.5], at: [9.1, 0, -9.2] }, ue: { pos: [9.1, 62, -9.69], at: [9.1, 0, -9.7] } };   // ななめ（はじめの向き）・真上
    const LIM = { near: 3.5, far: 85, x: [-6, 24], z: [-30, 9] };   // 寄れる近さ・離れられる遠さ・見る点を動かせる範囲（街の外へ迷子にならないように）
    FREE = new OrbitControls(cam, renderer.domElement);
    FREE.enableDamping = true; FREE.dampingFactor = 0.14; FREE.maxPolarAngle = 1.45; FREE.minDistance = LIM.near; FREE.maxDistance = LIM.far; FREE.screenSpacePanning = false;
    FREE.addEventListener('start', () => { freeGoal = null; });
    FREE.addEventListener('change', () => { const t = FREE.target, x = Math.max(LIM.x[0], Math.min(LIM.x[1], t.x)), z = Math.max(LIM.z[0], Math.min(LIM.z[1], t.z));
      if (x !== t.x || z !== t.z || t.y !== 0) { cam.position.x += x - t.x; cam.position.z += z - t.z; t.set(x, 0, z); } });
    const now = () => freeGoal || { pos: cam.position.clone(), at: FREE.target.clone() };
    M.free = {
      ctl: FREE, LIM,
      look(name, once = false) { const h = HOME[name] || HOME.naname; freeGoal = { pos: new THREE.Vector3(...h.pos), at: new THREE.Vector3(...h.at) };
        if (once) { cam.position.copy(freeGoal.pos); FREE.target.copy(freeGoal.at); freeGoal = null; FREE.update(); } },
      zoom(f) { const g = now(), off = g.pos.clone().sub(g.at), len = Math.max(LIM.near, Math.min(LIM.far, off.length() * f)); freeGoal = { pos: g.at.clone().add(off.setLength(len)), at: g.at }; },   // f < 1 で寄る
      turn(rad) { const g = now(), off = g.pos.clone().sub(g.at).applyAxisAngle(new THREE.Vector3(0, 1, 0), rad); freeGoal = { pos: g.at.clone().add(off), at: g.at }; },
      dist: () => cam.position.distanceTo(FREE.target),
    };
    M.free.look('naname', true);
  }
  function resize() { const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(wrap); resize();

  // マスに矢印を乗せると、出来事が読める
  const tip = document.getElementById('mapTip'), ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  renderer.domElement.addEventListener('pointermove', ev => {
    const r = renderer.domElement.getBoundingClientRect(); mouse.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(mouse, cam); const hit = ray.intersectObjects(plates, false)[0];
    if (!hit || !tip) { if (tip) tip.style.display = 'none'; return; }
    const i = hit.object.userData.sq, q = SQUARES[i];
    tip.innerHTML = `<b>${q.start ? '' : i + ' マス目：'}${typeof sqText === 'function' ? sqText(q) : q.tx}</b> ${typeof sqChips === 'function' ? sqChips(q) : chips(q.d)}${typeof sqNote === 'function' && sqNote(q) ? '<br>' + sqNote(q) /* 2026-12-12 イベントを入れた盤（board.html の sqText・sqNote） */ : q.kumori ? '<br>止まると、上がるか下がるかが半々で決まる' : ''}${q.park ? '<br>ぴったり止まると、全員が公園で 1 回ずつ遊ぶ。止まった子は結果が 2 倍' : q.duel ? '<br>ぴったり止まると、止まった子が種目を決めて全員で対決' : q.goal ? '<br>最初の 1 人が着くと、全員で最終の公園へ' : ''}`;
    tip.style.display = 'block'; tip.style.left = Math.min(r.width - 250, Math.max(6, ev.clientX - r.left + 14)) + 'px'; tip.style.top = Math.max(6, ev.clientY - r.top - 54) + 'px';
  });
  renderer.domElement.addEventListener('pointerleave', () => { if (tip) tip.style.display = 'none'; });

  // ---- 描く ----
  const seeRay = new THREE.Ray(), seeTo = new THREE.Vector3(), seeDir = new THREE.Vector3(), seeHit = new THREE.Vector3();
  const clock = new THREE.Clock(), tmp = new THREE.Vector3(), ALL_AT = new THREE.Vector3(...CAM.all.at), ALL_POS = new THREE.Vector3(...CAM.all.pos);
  function frame() {
    requestAnimationFrame(frame);
    const raw = Math.min(clock.getDelta(), 0.5), dt = Math.min(raw, 0.1);   // raw：歩きの時間（描くのが遅い時も、盤の進みに遅れない）
    if (M.paused || document.hidden || !wrap.clientWidth) return;   // 公園を見ている間・一覧を見ている間は描かない
    dogTick(dt);
    if (FREE) {                                          // マップだけを見るページ：カメラは手で動かす（子どもは居ない）
      if (freeGoal) { const k = Math.min(1, dt * 9); cam.position.lerp(freeGoal.pos, k); FREE.target.lerp(freeGoal.at, k);
        if (cam.position.distanceTo(freeGoal.pos) < 0.02) { cam.position.copy(freeGoal.pos); FREE.target.copy(freeGoal.at); freeGoal = null; } }
      if (TOUR.on) tourTick(raw);                       // 盤面の紹介（2026-12-17）：紹介の前のカメラ（TOUR.fp・fa）へ、紹介のカメラを TOUR.k だけ混ぜる
      if (TOUR.on) KIDS.forEach(K => { K.yaw = VIEW.camYaw + Math.PI; if (K.model) { let dy = K.yaw - K.model.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); K.model.rotation.y += dy * Math.min(1, dt * 12); } if (K.mixer) K.mixer.update(dt);
        K.root.children.forEach(o => { if (o.isSprite) o.visible = !TOUR.kao; }); });   // 紹介の間だけ立たせた子ども：止まる姿のまま、カメラの方を向く
      if (TOUR.on) { cam.position.copy(TOUR.fp).lerp(TOUR.pos, TOUR.k); TOUR.ma.copy(TOUR.fa).lerp(TOUR.at, TOUR.k); cam.lookAt(TOUR.ma);
        VIEW.camYaw = Math.atan2(TOUR.ma.x - cam.position.x, TOUR.ma.z - cam.position.z); plates.forEach(p => { p.rotation.z = VIEW.camYaw - Math.PI; }); renderer.render(scene, cam); return; }
      FREE.update();
      VIEW.camYaw = Math.atan2(FREE.target.x - cam.position.x, FREE.target.z - cam.position.z); plates.forEach(p => { p.rotation.z = VIEW.camYaw - Math.PI; });   // マスの札の字を、カメラから見て立てる
      renderer.render(scene, cam); return;
    }
    KIDS.forEach((K, i) => {
      const q = K.queue[0];
      if (q) {                                           // 次のマスへ、決まった時間で着く速さで進む
        if (!K.move) { K.move = { left: q.ms / 1000 }; play(K, ...moveAnim(K, K.root.position.distanceTo(q.p) / K.move.left, q.run)); }   // 足の動きは、進む速さに合わせる（前は、0.25 秒より短ければ 1.7 倍・ほかは 1.15 倍に決め打ちだった）
        tmp.copy(q.p).sub(K.root.position); const d = tmp.length(), go = K.move.left <= raw ? d : d * raw / K.move.left;
        if (d > 1e-4) { K.yaw = K.dir = Math.atan2(tmp.x, tmp.z); K.root.position.addScaledVector(tmp, go / d); }
        K.move.left -= raw;
        if (K.move.left <= 0) { K.root.position.copy(q.p); K.queue.shift(); K.move = null; K.hold = 0; if (!K.queue.length) { if (q.more) K.hold = KID_HOLD; else play(K, 'Idle'); } }
      } else if (K.hold > 0) { K.hold -= raw; if (K.hold <= 0) play(K, 'Idle'); }   // 次のマスが届くのを待っている間：動きも向きも、そのまま
      else K.yaw = VIEW.camYaw + Math.PI;                 // 止まっている間は、カメラの方を向く（カメラが回るので、その向きに合わせる）
      if (K.model) { let dy = K.yaw - K.model.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); K.model.rotation.y += dy * Math.min(1, dt * 12); }
      if (K.mixer) K.mixer.update(dt);
      // スキップの跳ねを足す（2026-12-12）：スキップの間は、腰の高さに合わせた高さ（動きが切り替わる途中は、その混ざり具合を掛ける）。スキップをやめたら、すっと地面へ下ろす
      if (K.model && K.haneOf) { const sk = K.actions.Skip; K.hane = K.cur === sk ? K.haneOf() * sk.getEffectiveWeight() : K.hane * Math.max(0, 1 - dt * 12); K.model.position.y = K.baseY + K.hane; }
    });
    // カメラ：近く＝いまの番の子を追いかける／全体＝街ぜんぶ
    // const cur = KIDS[S.phase === 'end' && S.scene ? S.scene.host : S.turn];   // 前（2026-12-17 まで）
    const cur = KIDS[ZOOM.i >= 0 ? ZOOM.i : S.phase === 'end' && S.scene ? S.scene.host : S.turn];   // ゴールした子へ寄っている間は、その子
    ZOOM.k += (ZOOM.want - ZOOM.k) * Math.min(1, dt * 4); const zs = ZOOM.k * ZOOM.k * (3 - 2 * ZOOM.k), zf = 1 - (1 - ZOOM_K) * zs;
    KIDS.forEach(K => K.root.children.forEach(o => { if (o.isSprite) o.visible = zs < 0.15 && !TOUR.kao; }));   // 前：zs < 0.15 だけ。盤面の紹介で子どもたちへ寄っている間（TOUR.kao）も隠す   // 寄る間は、名札を隠す（2026-12-17）   // zs：寄り具合（0〜1、なめらかに）／zf：遠さの倍率
    { const ame = typeof byoAme === 'function' && byoAme(); if (ame !== AME && masuNow !== 'ji') masuAme(AME = ame); }   // 病気の子の番の間は、天気のマスを全部雨の絵に
    if (KIN3) KIDS.forEach((K, i) => KIN3.tick(K, S.kids[i], cam, dt));   // ポリゴンの菌
    ring.visible = !!cur && S.phase !== 'end';
    if (cur) { ring.position.set(cur.root.position.x, cur.root.position.y + 0.065, cur.root.position.z);   /* 前：y + 0.03。2026-12-20「カーソルの丸がマスの下にある」：マスの札（足もとから +0.05）より下で隠れていたので、札の上へ */ ring.material.color.set(S.kids[KIDS.indexOf(cur)].color); ring.scale.setScalar(KID_K * (1 + 0.08 * Math.sin(clock.elapsedTime * 5))); }
    const wantAt = tmp, wantPos = new THREE.Vector3(), near = (VIEW.mode !== 'all' || ZOOM.i >= 0) && !!cur; let wantYaw = Math.PI;   // 前：near = VIEW.mode !== 'all' && !!cur
    // 近く：番の子のうしろから、進む向きを見る（歩いている間は歩く向き、止まっている間はこれから進む道の向き）。向きはゆっくり変えるので、角ではその子を中心に街が回って見える
    if (near) wantYaw = cur.queue.length && cur.dir !== undefined ? cur.dir : headYaw(S.kids[KIDS.indexOf(cur)].pos);
    { let dy = wantYaw - VIEW.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); VIEW.yaw += dy * (VIEW.first ? 1 : Math.min(1, dt * CAM.turn)); }
    // 回る中心（VIEW.c）は番の子の足もと。見る点とカメラは、中心から向き（VIEW.yaw）で決まる位置に置く（別々に追いかけさせると、回っている間にカメラの向きが遅れて、子が中心からずれた）
    if (cur) { if (!VIEW.c) VIEW.c = cur.root.position.clone(); else VIEW.c.lerp(cur.root.position, VIEW.first ? 1 : Math.min(1, dt * 5)); }
    VIEW.mix += ((near ? 0 : 1) - VIEW.mix) * (VIEW.first ? 1 : Math.min(1, dt * 3.2));   // 0＝近く／1＝街の全体（切り替えは、なめらかに混ぜる）
    // 2026-12-11 から：カメラは、進む向きから CAM.mawari だけ回った所に置く（顔が見えるよう、ななめ前から）。見る点は今までどおり、子どもの少し先
    //   前の置き方（うしろから）：wantPos.set(wantAt.x - fx * CAM.near[2] + fz * CAM.near[0], wantAt.y + CAM.near[1], wantAt.z - fz * CAM.near[2] - fx * CAM.near[0]);
    if (VIEW.c) { const c = VIEW.c, fx = Math.sin(VIEW.yaw), fz = Math.cos(VIEW.yaw), bx = Math.sin(VIEW.yaw + (CAM.mawari || 0)), bz = Math.cos(VIEW.yaw + (CAM.mawari || 0));
      // 前（2026-12-17 まで）：wantAt.set(c.x + fx * CAM.fwd, 0.5, c.z + fz * CAM.fwd); wantPos.set(wantAt.x - bx * CAM.near[2] + bz * CAM.near[0], wantAt.y + CAM.near[1], wantAt.z - bz * CAM.near[2] - bx * CAM.near[0]); }
      // const fw = CAM.fwd * (1 - zs), ny = CAM.near[1] * zf, nz = CAM.near[2] * zf, nx = CAM.near[0] * zf;   // 1 番目（2026-12-17）：遠さを縮めるだけ
      const ZN = ZOOM.hen ? ZOOM_HEN : ZOOM_NEAR, ZY = ZOOM.hen ? ZOOM_HEN_Y : ZOOM_Y, fw = CAM.fwd * (1 - zs), nx = CAM.near[0] + (ZN[0] - CAM.near[0]) * zs, ny = CAM.near[1] + (ZN[1] - CAM.near[1]) * zs, nz = CAM.near[2] + (ZN[2] - CAM.near[2]) * zs;   // ゴールした子へ寄る時：見る点を子どもの上へ寄せ、遠さを縮める（寄っていない時は前と同じ）
      wantAt.set(c.x + fx * fw, 0.5 + (ZY - 0.5) * zs, c.z + fz * fw); wantPos.set(wantAt.x - bx * nz + bz * nx, wantAt.y + ny, wantAt.z - bz * nz - bx * nx); }
    else { wantAt.set(...CAM.all.at); wantPos.set(...CAM.all.pos); }
    /* 前の決め（北が上のまま、番の子と ahead マス先のまん中を見る）：
    else { const ci = KIDS.indexOf(cur), far = NODES[Math.min(NODES.length - 1, S.kids[ci].pos + CAM.ahead)].pos;
      const me = cur.root.position;
      wantAt.copy(me).add(far).multiplyScalar(0.5).setY(0.5); wantAt.z -= CAM.back;
      wantAt.x = Math.max(me.x - CAM.keep[0], Math.min(me.x + CAM.keep[0], wantAt.x)); wantAt.z = Math.max(me.z - CAM.keep[1], Math.min(me.z + CAM.keep[2], wantAt.z)); wantPos.copy(wantAt).add(new THREE.Vector3(...CAM.near)); } */
    VIEW.first = false;
    VIEW.at.copy(wantAt).lerp(ALL_AT, VIEW.mix); VIEW.pos.copy(wantPos).lerp(ALL_POS, VIEW.mix); cam.position.copy(VIEW.pos); cam.lookAt(VIEW.at);
    // VIEW.camYaw = Math.atan2(VIEW.at.x - VIEW.pos.x, VIEW.at.z - VIEW.pos.z);   // カメラが本当に見ている向き   ← 前（2026-12-17 まで）
    // 盤面の紹介の間は、紹介のカメラ（TOUR.pos・TOUR.at）へ、TOUR.k だけ混ぜる（2026-12-17）
    let kp = VIEW.pos, ka = VIEW.at;
    if (TOUR.on) { tourTick(raw); if (TOUR.on) { kp = TOUR.mp.copy(VIEW.pos).lerp(TOUR.pos, TOUR.k); ka = TOUR.ma.copy(VIEW.at).lerp(TOUR.at, TOUR.k); cam.position.copy(kp); cam.lookAt(ka); } }
    VIEW.camYaw = Math.atan2(ka.x - kp.x, ka.z - kp.z);   // カメラが本当に見ている向き
    plates.forEach(p => { p.rotation.z = VIEW.camYaw - Math.PI; });              // マスの札の字を、カメラから見て立てる
    // 子どもを隠している建物を透かす：カメラから子どもへ線を引き、途中で建物の箱に当たったら、その建物をうすくする
    if (BUILDS.length) {
      BUILDS.forEach(B => { B.hide = false; });
      if (!TOUR.on) KIDS.forEach(K => SEE.heights.forEach(h => {   // 盤面の紹介の間は、透かさない（カメラが子どもから遠く離れるので。2026-12-17）
        seeTo.copy(K.root.position); seeTo.y += h; seeDir.copy(seeTo).sub(cam.position); const len = seeDir.length(); seeRay.set(cam.position, seeDir.divideScalar(len));
        BUILDS.forEach(B => { if (!B.hide && (!B.near || Math.hypot(K.root.position.x - B.at.x, K.root.position.z - B.at.z) < B.near) && (B.boxes || [B.box]).some(bx => seeRay.intersectBox(bx, seeHit) && seeHit.distanceTo(cam.position) < len - 0.05)) B.hide = true; });   // boxes：箱がいくつかある物（ゴールのゲート。2026-12-11）
      }));
      BUILDS.forEach(B => { const want = B.hide ? SEE.op : 1; if (B.op === want) return;
        B.op += (want - B.op) * Math.min(1, dt * 10); if (Math.abs(B.op - want) < 0.01) B.op = want;
        const thin = B.op < 1; B.mats.forEach(m => { const t = thin || !!m.userData.sukeru; m.opacity = B.op; if (m.transparent !== t) { m.transparent = t; m.depthWrite = !t; m.needsUpdate = true; } }); });
    }
    renderer.render(scene, cam);
  }
  M.sync(); frame();
  if (typeof map3dReady === 'function') map3dReady();   // 盤に知らせる（3D の街に切り替える）
})();
