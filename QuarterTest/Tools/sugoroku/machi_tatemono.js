// 街の建物（Meshy-7 のモデル）を、マス目に合わせた大きさで出す。マップ（machi3d.js）と確認ページ（tatemono.html）が同じ物を使う。
//   2026-12-11「少し丸みを帯びた建物や車、きちんと区画整理された道、こんな感じの街並みが良い」
//   2026-12-11「大きさの基準はマス目に合わせて良いが、最大４マス分の建物もあっていい」
// モデルは machi_data.js（window.MACHI_GLB）に埋め込んである（ファイルとして直接開いても読めるように）。
// 普通の <script src> で読む（module のファイルは file:// では読めない）。three.js は呼ぶ側が渡す。
(function () {
  const SP = 2.6;                                      // マスの間隔（machi3d.js と同じ）
  const KID_H = 1.7321 * 0.62 * 1.2;                   // マップの子どもの背（machi3d.js の KID_H と同じ）
  const EDGE = 0.5;                                    // 敷地のふちに残すすき間（左右・前後の合計）
  // 建物の種類。lot：敷地（横×奥、マスの数）／yaw：正面（入口）を手前（+z）へ向ける回し方（度）／top：高さの上限（奥の通りのマスを隠さないように）
  const KINDS = {
    ie_ao:    { name: '青い屋根の家', lot: [1, 1], yaw: 0 },
    ie_aka:   { name: '赤い屋根の家', lot: [1, 1], yaw: 0 },
    youchien: { name: '幼稚園',       lot: [2, 2], yaw: 0, top: 3.1 },
    honya:    { name: '本屋',         lot: [1, 1], yaw: 0 },
    byouin:   { name: '病院',         lot: [2, 2], yaw: 0, top: 4.6 },
    yaoya:    { name: '八百屋',       lot: [1, 1], yaw: 0 },
    fukuya:   { name: '洋服屋',       lot: [1, 1], yaw: 0 },
    ongaku:   { name: '音楽教室',     lot: [1, 1], yaw: 0 },
    panya:    { name: 'パン屋',       lot: [1, 1], yaw: 0 },
    mansion:  { name: 'マンション',   lot: [1, 1], yaw: 0 },
    // 2026-12-11「通常の家の種類を増やしたいので、１０軒ほど…作成して」→「全て採用する。Meshy７で作成を」
    ie_midori:     { name: '緑の屋根の家',   lot: [1, 1], yaw: 0 },
    ie_hiraya:     { name: '平屋',           lot: [1, 1], yaw: 0 },
    ie_mizuiro:    { name: '水色の家',       lot: [1, 1], yaw: 0 },
    ie_pink:       { name: 'ピンクの家',     lot: [1, 1], yaw: 0 },
    ie_katanagare: { name: '片流れ屋根の家', lot: [1, 1], yaw: 0 },
    ie_lji:        { name: 'L 字の家',       lot: [1, 1], yaw: 0 },
    ie_hako:       { name: '箱形の家',       lot: [1, 1], yaw: 0 },
    ie_wafu:       { name: '和風の家',       lot: [1, 1], yaw: 0 },
    ie_kon:        { name: '紺の屋根の家',   lot: [1, 1], yaw: 0 },
    ie_mint:       { name: 'ミント色の家',   lot: [1, 1], yaw: 0 },
    // 2026-12-11「家のバリエーションが似通ってる。写真１のような二階部分が一回り小さくなってる家も欲しいし、写真２や３のような日本で最近流行ってるような家のデザインも欲しい」→「新しい家は、全て採用する」
    //   横に長い家は 2 マスの敷地。奥行きのある家（1.5）は、街のふちの列（うしろが空いている所）に置く。top は 2 階建ての高さ（ほかの家と同じ 2.4 前後）にそろえるため
    ie_wafu_dan:    { name: '和風・二階が小さい家', lot: [2, 1.3], yaw: 0, top: 2.45 },
    ie_geya:        { name: '下屋のある家',         lot: [2, 1.5], yaw: 0, top: 2.4 },
    ie_hiraya_loft: { name: '平屋＋小さな二階',     lot: [2, 1.3], yaw: 0, top: 1.95 },
    ie_ishibari:    { name: '片流れ・石張りの家',   lot: [1, 1], yaw: 0 },
    ie_kuro:        { name: '黒い金属壁の家',       lot: [1, 1], yaw: 0 },
    ie_sankaku:     { name: '軒のない三角屋根の家', lot: [1, 1], yaw: 0 },
    ie_hako_kasane: { name: '箱を重ねた家',         lot: [2, 1.5], yaw: 0, top: 2.45 },
    ie_cube:        { name: '四角い家',             lot: [1, 1], yaw: 0 },
  };
  // 塀（家の囲い）。2026-12-11「レンガ、ブロック、コンクリート、木、金網など、実在するモノを作成し、囲う範囲を可変できるように、パーツで作成して欲しい」
  //   部品は 3 つ：kabe（まっすぐな部分）・hashira（角の柱）・mon（門。柱 2 本つき）。モデルは machi_hei_data.js（window.MACHI_HEI_GLB）。
  //   h：まっすぐな部分の高さ（家の高さ 2.4 に対して。レンガは腰、ほかは胸の高さの絵）。柱と門はその HASHIRA_UP 倍の高さにそろえる
  const HEI = {
    renga:    { name: 'レンガ',       h: 0.42 },
    block:    { name: 'ブロック',     h: 0.50 },
    concrete: { name: 'コンクリート', h: 0.50 },
    ki:       { name: '木',           h: 0.50 },
    kanaami:  { name: '金網',         h: 0.55 },
  };
  const HASHIRA_UP = 1.2, MON_UP = 1.3;

  // モデルを読んで、種類ごとのひな形を作る。返す物：{ make(名前) → 置ける Group（足もとの真ん中が原点、正面は +z）, size(名前) → { w, d, h } }
  async function load(THREE, GLTFLoader) {
    const data = window.MACHI_GLB; if (!data) throw new Error('machi_data.js が読めていない');
    const tpl = {}, dims = {};
    await Promise.all(Object.entries(KINDS).map(async ([key, k]) => {
      if (!data[key]) return;
      const bin = Uint8Array.from(atob(data[key]), ch => ch.charCodeAt(0));
      const gltf = await new GLTFLoader().parseAsync(bin.buffer, '');
      const turn = new THREE.Group(); turn.add(gltf.scene); turn.rotation.y = k.yaw * Math.PI / 180;
      gltf.scene.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; o.material.roughness = 1; o.material.metalness = 0; if (o.material.map) o.material.map.anisotropy = 4; });
      turn.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(turn), s = b.getSize(new THREE.Vector3());
      const fit = Math.min((k.lot[0] * SP - EDGE) / s.x, (k.lot[1] * SP - EDGE) / s.z, k.top ? k.top / s.y : Infinity);
      turn.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);   // 足もとの真ん中を原点に
      const root = new THREE.Group(); root.add(turn); root.scale.setScalar(fit);
      tpl[key] = root; dims[key] = { w: s.x * fit, d: s.z * fit, h: s.y * fit };
    }));
    // 塀の部品のひな形（足もとの真ん中が原点、長さは x 向き）。高さを HEI の h に合わせる
    const hdata = window.MACHI_HEI_GLB || {}, hei = {};
    await Promise.all(Object.entries(HEI).flatMap(([key, k]) => [['kabe', k.h], ['hashira', k.h * HASHIRA_UP], ['mon', k.h * MON_UP]].map(async ([part, h]) => {
      const src = hdata[key + '_' + part]; if (!src) return;
      const bin = Uint8Array.from(atob(src), ch => ch.charCodeAt(0));
      const gltf = await new GLTFLoader().parseAsync(bin.buffer, '');
      gltf.scene.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; o.material.roughness = 1; o.material.metalness = 0; if (o.material.map) o.material.map.anisotropy = 4; });
      gltf.scene.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(gltf.scene), s = b.getSize(new THREE.Vector3()), fit = h / s.y;
      gltf.scene.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
      const root = new THREE.Group(); root.add(gltf.scene); root.scale.setScalar(fit);
      (hei[key] = hei[key] || {})[part] = { root, len: s.x * fit, thick: s.z * fit, h };
    })));
    const hasHei = key => !!(hei[key] && hei[key].kabe && hei[key].hashira);
    // 囲いを作る：横 w × 奥 d の四角（外のり）を塀で囲う。原点は四角の真ん中、正面（通り側）は +z。
    //   まっすぐな部分は、辺の長さに合う数だけ並べ、すき間が出ないよう長さを少し伸び縮みさせる（これで囲う広さを自由に変えられる）。
    //   opt.gate：門の位置（正面の辺の 0〜1。0.5 で真ん中、null で門なし）／opt.sides：作る辺（f 正面・b 奥・l 左・r 右。となりと共有する辺は省ける）
    function makeHei(key, w, d, opt = {}) {
      const P = hei[key], g = new THREE.Group(); g.userData.hei = key; if (!hasHei(key)) return g;
      const sides = opt.sides || 'fblr', gate = opt.gate === undefined ? 0.5 : opt.gate, pw = P.hashira.len;
      const put = (tp, x, z, yaw, sx = 1) => { const o = tp.root.clone(); o.scale.x *= sx; const t = new THREE.Group(); t.add(o); t.position.set(x, 0, z); t.rotation.y = yaw; g.add(t); };
      // a から b まで（辺に沿った位置）を、まっすぐな部分で埋める。at(t) は辺に沿った位置 → [x, z]
      const run = (a, b, at, yaw) => { const len = b - a; if (len < 0.12) return; const n = Math.max(1, Math.round(len / P.kabe.len)), one = len / n;
        for (let i = 0; i < n; i++) { const [x, z] = at(a + one * (i + 0.5)); put(P.kabe, x, z, yaw, one / P.kabe.len); } };
      const hx = w / 2, hz = d / 2, in0 = pw / 2;   // 柱の幅のぶん、辺の両はしを空ける
      if (sides.includes('f')) {
        if (gate !== null && P.mon) { const gw = P.mon.len, gx = (gate - 0.5) * Math.max(0, w - pw - gw - 0.3);
          put(P.mon, gx, hz, 0); run(-hx + in0, gx - gw / 2, t => [t, hz], 0); run(gx + gw / 2, hx - in0, t => [t, hz], 0);
        } else run(-hx + in0, hx - in0, t => [t, hz], 0);
      }
      if (sides.includes('b')) run(-hx + in0, hx - in0, t => [t, -hz], 0);
      if (sides.includes('l')) run(-hz + in0, hz - in0, t => [-hx, t], Math.PI / 2);
      if (sides.includes('r')) run(-hz + in0, hz - in0, t => [hx, t], Math.PI / 2);
      // 角の柱：その角につながる辺が 1 つでもあれば立てる
      [[-1, 1, 'fl'], [1, 1, 'fr'], [-1, -1, 'bl'], [1, -1, 'br']].forEach(([sx, sz, ab]) => { if (sides.includes(ab[0]) || sides.includes(ab[1])) put(P.hashira, sx * hx, sz * hz, 0); });
      return g;
    }
    return {
      hei: makeHei, hasHei,
      heiSize: key => hasHei(key) ? { kabe: hei[key].kabe.len, thick: hei[key].kabe.thick, h: hei[key].kabe.h, hashira: hei[key].hashira.len, mon: hei[key].mon ? hei[key].mon.len : 0 } : null,
      make(key) { const g = new THREE.Group(); g.add(tpl[key].clone()); g.userData.kind = key; return g; },   // 形と絵は種類ごとに 1 つを使い回す
      size: key => dims[key],
      has: key => !!tpl[key],
    };
  }
  window.MACHI_TATEMONO = { SP, KID_H, KINDS, HEI, load };
})();
