// 中学期の盤（board_chuu.html）の、娘が歩く所（2026-12-24「中学期の盤を作って」）。街そのものは machi3d_chuu.js（作られる物）、こちらは手で直してよい
//   街（1 マス 0.8）の中に、小学期の街（1 マス 2.6）と同じものさしの入れ物 KO を縮めて置き、娘・カメラの決めは、小学期の街（machi3d_shou.js）と同じ数を使う
//   小学期とちがう所：道は曲がった線（D.segs の P）に沿って歩く／分かれ道が 6 か所／番の子とカメラの間にある物（デッキ・高架・建物・木）を、丸く抜いて見せる
//   娘の影は、足もとの丸い影（街の影は 1 回だけ作るので、動く影は無い）。体は、2026-12-27 から中学期の 6 人（前は幼稚園児）
window.CHUU_BAN = ({ THREE, GLTFLoader, S: MACHI, cam, R3, D, e: wrap, ctl }) => {
  const M = window.MAP3D, SP = 2.6, U = 0.8 / SP, PS = 0.62, KID_BIG = 1.6, KID_K = KID_BIG / 1.2, KID_H = 1.7321 * PS * KID_BIG;   // U：街のものさし ÷ 小学期のものさし
  const CDN = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3GwpWtG5fM78b93azm2hwNWzjTa/';
  // ↓ ここから nameTag までは、小学期の街（machi3d_shou.js）の写し。数の由来は、あちらと幼児期の街（machi3d.js）のコメント
  // 2026-12-27「中学期の盤も入れ替えて」：中学期の 6 人（1P 赤・2P 緑・3P 青・4P 紫）に入れ替え。前の幼稚園児の体は、幼児期の街（machi3d.js）と同じ物
  //   もとは preview/meshy7/ の glb（名前は下の右はし）。凹凸の絵を抜いて軽くし、骨と動きの名前を幼児期の体と同じ物に付け替えた物（dougu/chuu_karui.mjs）を CDN に上げてある。右の数 k は、preview/meshy7.html で決めた、6 人の身長をそろえる倍率（首の付け根でそろえる）
  // 2026-12-27「赤は保険で置く形にして、紺で決定」「ギャルは紺のカーディガンで、6人とも盤に入れて」：地は紺、差し色が 1P 赤・2P 深緑・3P くすんだ水色・4P 藤色（ギャルは、カーディガンだけ紺で、ほかは前の色）。作り方は dougu/chuu_kon_zenin.js
  //   前の鮮やかな色（保険）の番号は dougu/chuu_iro/_cdn_kon.json の mae と、この行の一つ前のコミット（49c5aed）
  // 2026-12-29「OK、ギャルは決まりで、中学期の盤と対決に入れ替えて」：6 人とも私服の SD（約 2.8 頭身・背 118cm）に。1P 赤・2P 緑・3P 青・4P 紫（ギャルと芸術は薄い色）。軽くした物（dougu/chuu_3d/ban）を CDN に上げてある。前の表（仮の制服）は下に残す
  const KID_SRC = {
    '元気少女': ['85ff51fa-a541-4796-8595-8a249701b756', ['1b4e4bca-9d01-456f-a0dd-e22a60929e31', '49cf558e-77d9-45d7-929c-71df2806be57', 'fbf353e6-b20b-4ddb-909d-f08a2ca8dd85', '9c5b2bff-909f-414e-a277-ba1320340ed0'], 1],   // map/jh/genki_chuu_1p〜4p_ashi2
    'お嬢様': ['0a73c6f1-80fc-472c-8a4e-83d7584111ca', ['e11aa98c-cc6a-4222-9f70-09d6f0a004df', '6b5624a7-f3fa-4fe5-9ce1-f9a0c9985540', '4bdf997e-136e-4b15-abce-0a3a914a415e', 'f3d8edab-510f-4b16-8f46-6df3af2dda83'], 1],   // map/jh/ojou_chuu_1p〜4p
    '秀才少女': ['eb50383c-c5e4-4293-b68f-5aeebdc312ba', ['9ed31b17-2d67-4863-a02c-ba3e676d89ec', 'bf21dfd5-3a93-449a-ba61-3bb1093d36fb', '38e05e34-b206-4973-89e2-8540976ccd01', 'b17280a1-36b6-4f08-a842-7c3496ee93e9'], 1],   // map/jh/shusai_chuu_1p〜4p
    'ギャル少女': ['0821ba87-3dc2-4adb-a3f1-c9b3d54ccebe', ['d7398871-3c11-4ffa-b8a3-7cd95f417484', 'c055a2ba-143d-4c8b-be08-21f3d2957639', '937fa583-64ff-4d8d-9478-264fe52e6ae9', 'cfe64edb-7311-4506-bf05-ab44cb05efb2'], 1],   // map/jh/gal_chuu_1p〜4p
    '芸術少女': ['243e4072-2265-44c1-8b35-3a14281e7f32', ['22e3e3b3-3627-4625-86cf-83a3f093b159', '21d3b2ce-11e5-4458-8408-c35f0d109317', '8a0d22f9-978f-40c9-a5d0-c6a9fbb7ffb1', 'dba86c12-2a14-421e-925a-aae47b4adec1'], 1],   // map/jh/art_chuu_1p〜4p
    'わんぱく少女': ['0f556e5c-ea42-4720-a945-8d027bafad95', ['8a1bde53-12a7-42fb-a6a2-e486f7cc18a2', '94806f08-b229-4069-8e1e-7283c9cf1514', '0b293d1d-21dd-4a24-a469-b561478d9177', 'a96cb4bd-b992-4eee-80ba-f23f976674d1'], 1],   // map/jh/wanpaku_chuu_1p〜4p
  };
  /* 前（仮の制服。2026-12-29 まで）
  const KID_SRC = {
    '元気少女': ['a9938aa9-475f-4eb6-91cf-762e03e23c26', ['9c45b63d-d60e-4bd8-a82b-f11bdabf4a8e', 'd4d87f4d-a22d-40ca-a33c-b021b3311be3', '3085caac-179c-4ac9-95b5-d9e8f24c8351', '9469ddfe-3b9d-43e8-abbe-aab78a2a9dca'], 0.78],   // genki_jh_user_v6
    'お嬢様': ['8ed6759a-ed82-4add-bda1-f055e7da6946', ['f1c46d1d-7800-4624-a543-ab20a786db6e', 'd8977744-55de-4b69-a418-1105b28f01ff', '6e23e7d8-e1b0-4cfe-95b7-d643fa1ad851', '24699b3a-e38c-42c5-a6a8-3e14b4f00fe1'], 1.005],   // ojou_jh_user_v4
    '秀才少女': ['1c3e762c-a423-4235-a425-b5b9cf617ddd', ['aefc3fbe-ead6-42d4-b244-b5f979d08dc1', '9cf7a65a-9758-4f9b-8c97-5562d70d7e29', 'f6737abd-9e3d-4d28-b7f2-723d64cde490', '6dab0647-b5ca-4eae-b4ba-bf5f74911c41'], 0.748],   // shusai_jh_user_v4
    'ギャル少女': ['fb1585c7-7fb3-429d-90a6-2e4021b06496', ['a7a2b14a-814a-4b92-8fe0-c778836177dc', 'ce38f126-87ab-4b0c-8dca-b6c030a41a73', 'f36851e8-1b8c-4948-8ed0-08685afc6cb8', '2a525e39-7fd7-4187-9457-f41d5c979e03'], 0.989],   // gal_jh_user_v3
    '芸術少女': ['73fadd84-b5ff-49e1-8cd9-e05954f5330a', ['92b59995-4919-4b89-aa6f-64ce6f3d188b', '4af133c6-f6b9-4656-bf83-3d39f1870c0e', 'a1633632-af5a-4d2f-9e9d-5d9ba9e78c96', '54260260-5e0f-4225-ba57-be305895760c'], 1.018],   // art_jh_user_v3
    'わんぱく少女': ['f6a253a3-2c3a-41cc-a793-f48e9b37103d', ['0fbd7baf-72cf-4e5b-9349-2a532aa5b40e', '352fc164-d0cd-4f67-b28a-900de06248f2', '367313f0-48cb-494c-8ed3-5ebbc6645407', '57fa86e3-7440-48c7-9c62-173c45d54777'], 1.067],   // wanpaku_jh_user_v5
  };
  */
  // 前（幼稚園児の体）：const KID_ADJ = { 'ギャル少女': 0.9 };   大きさは、首の骨の高さが 0.438 × KID_H になるように合わせていた
  //   KID_M：1 m が街のいくつになるか（幼児期・小学期の街の子と同じ倍率。時期ごとに、本当の身長の分だけ伸びる：幼児 0.93 m → 小学生 1.16 m → 中学生 1.3 m）
  const KID_M = 1.507, KID_SE = 1.18 * KID_M, /* 前の体は 1.31（2026-12-29） */ KID_NOBI = KID_SE - 1.407;   // KID_SE：背の高さ／KID_NOBI：幼稚園児の体より高くなった分（名札・寄りのカメラを、その分だけ上げる）
  // 絵の部品が細かく、小さく映すと隣の部品の色が混ざるので、縮め方を 2 段弱める（小学期の街と同じ）
  const KID_KUKKIRI = x => { x.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n diffuseColor *= texture2D(map, vMapUv, -2.0);\n#endif'); }; x.customProgramCacheKey = () => 'kid-kukkiri'; };
  const SLOT = [[-0.5, 0.45], [0.5, 0.45], [-0.5, -0.5], [0.5, -0.5]];   // 1 マスを 4 つに分けて立つ（幼児期の街と同じ）
  const FONT = '"Yu Gothic UI","Meiryo","Segoe UI",sans-serif';
  function textTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const KID_MOVE = 'Skip';
  const moveClip = K => { const n = K.actions && K.actions[KID_MOVE] ? KID_MOVE : 'Run'; wrap.dataset.kidMove = n; return n; };
  const KID_NAT = { Skip: 0.96, Run: 3.6 }, /* 仮の制服の体：{ Skip: 1.52, Run: 5.2 }、KID_SKIP_MAX = 1.5。2026-12-29：SD は脚が短いので測り直した ／ 前（幼稚園児の体）：{ Skip: 0.93, Run: 2.8 * PS * KID_BIG }。2026-12-27：中学生は脚が長いので、足の速さを測り直した（dougu/ashi.mjs） */ KID_SKIP_MAX = 1.8, KID_RUN_MAX = 1.9, KID_HOLD = 0.4;
  function moveAnim(K, speed, run) {                   // speed：進む速さ（1 秒あたり）→ [動きの名前, 回す速さ]
    if (run && K.actions && K.actions.Run) { wrap.dataset.kidMove = 'Run'; return ['Run', Math.max(0.6, Math.min(KID_RUN_MAX, speed / KID_NAT.Run))]; }
    const n = moveClip(K), k = speed / KID_NAT[n];
    if (n === 'Skip' && k > KID_SKIP_MAX && K.actions.Run) { wrap.dataset.kidMove = 'Run'; return ['Run', Math.min(KID_RUN_MAX, speed / KID_NAT.Run)]; }
    return [n, Math.max(0.6, Math.min(n === 'Skip' ? KID_SKIP_MAX : KID_RUN_MAX, k))];
  }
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
  function nameTag(k, i) {
    const tex = textTex(256, 72, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.94)'; rrect(g, 3, 3, w - 6, h - 6, 30); g.fill(); g.lineWidth = 6; g.strokeStyle = k.color; g.stroke();
      g.fillStyle = k.color; g.beginPath(); g.arc(38, h / 2, 17, 0, 7); g.fill(); g.fillStyle = '#1c1f26'; g.font = `700 36px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(`${i + 1}P ${k.name}`, 64, h / 2 + 2, w - 78); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.scale.set(0.96, 0.27, 1); s.position.y = 1.3 * KID_K + KID_NOBI; s.renderOrder = 10; return s;
  }
  // ↑ 写しはここまで
  ctl.enabled = false; cam.fov = 32; cam.near = 0.08; cam.far = 260; cam.updateProjectionMatrix();
  const KO = new THREE.Group(); KO.scale.setScalar(U); MACHI.add(KO);
  const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 1, metalness: 0 });

  // ---- 道。マスは、盤の masuOf が返す { id: 区間, i: 区間の何番目（区間の終わりの大きなマスは最後の番号）, kind } で呼ぶ ----
  const SEG = Object.fromEntries(D.segs.map(s => [s.a + '-' + s.b, s])), CELL = {}, kageMake = u => Math.max(0, Math.min(70, u));
  const cellAt = q => CELL[q.id + '_' + q.i] ||= (() => { const s = SEG[q.id], u = s.U[q.i], b = D.BASHO[kagi(q)], a = s.P[kageMake(u - 2)], c = s.P[kageMake(u + 2)];
    return { q, s, u, age: b.y - s.P[u].y, gx: b.gx, gz: b.gz, yaw: Math.atan2(c.x - a.x, c.z - a.z), pos: new THREE.Vector3(b.x, b.y, b.z).divideScalar(U) }; })();
  const cellOf = k => cellAt(masuOfKid(k));
  // 道の線 s の u（0〜70）の所に、i 番の子が立つ位置。A・B：前後のマス（高さと傾きを、f でなめらかにつなぐ）
  const tatsu = (s, u, i, A, B, f, out) => { const x = Math.min(69.999, Math.max(0, u)), n = Math.floor(x), P = s.P[n], Q = s.P[n + 1], r = x - n, ox = SLOT[i][0], oz = SLOT[i][1], ma = (a, b) => a + (b - a) * f;
    return out.set((P.x + (Q.x - P.x) * r) / U + ox, (P.y + (Q.y - P.y) * r + ma(A.age, B.age)) / U + ma(A.gx, B.gx) * ox + ma(A.gz, B.gz) * oz + 0.03, (P.z + (Q.z - P.z) * r) / U + oz); };
  const standPos = (c, i, out = new THREE.Vector3()) => tatsu(c.s, c.u, i, c, c, 0, out);
  const START = cellAt({ id: 's-a', i: 0 });

  // ---- 娘と、番の子の足もとの輪・丸い影 ----
  const KIDS = [];
  const kageTex = (() => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; const r = g.createRadialGradient(32, 32, 4, 32, 32, 31); r.addColorStop(0, 'rgba(30,25,20,.5)'); r.addColorStop(1, 'rgba(30,25,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const kageGeo = new THREE.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2), kageMat = new THREE.MeshBasicMaterial({ map: kageTex, transparent: true, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2f6fd0', transparent: true, opacity: 0.85, depthWrite: false })); ring.visible = false; ring.renderOrder = 2; KO.add(ring);
  const UE = new THREE.Vector3(0, 1, 0), nor = new THREE.Vector3();
  // 娘のモデルを 1 人分読む（2026-12-26：変身でも使うので、makeKids の中から出した。中身は同じ）。読めない時は null。tex：色の絵が届いたら済む
  const KID_YOMI = {}, kidYomu = (genre, i) => KID_YOMI[genre + i] ||= new Promise(res => {
      const K = {}, src = KID_SRC[genre]; if (!src) return res(null);
      new GLTFLoader().load(CDN + src[0] + '.zip', gltf => {   // 大きさの合わせ方・材質の直しは、小学期の街と同じ
        const m = gltf.scene, gbox = new THREE.Box3(); let neckY = null;
        m.traverse(o => { if (o.isMesh && /^Icosphere/.test(o.name)) o.visible = false; else if (o.isMesh) { o.geometry.computeBoundingBox(); gbox.union(o.geometry.boundingBox); o.frustumCulled = false; } });
        m.traverse(o => { if (!o.isSkinnedMesh || neckY !== null || /^Icosphere/.test(o.name)) return; const b = o.skeleton.bones.findIndex(x => x.name === 'neck'); if (b >= 0) neckY = o.skeleton.boneInverses[b].clone().invert().elements[13]; });
        const sc = KID_M * src[2];   // 前：((neckY !== null && neckY - gbox.min.y > 0.1) ? 0.438 / (neckY - gbox.min.y) : 1 / (gbox.max.y - gbox.min.y)) * (KID_ADJ[genre] || 1) * KID_H（2026-12-27。理由は KID_M の所）
        m.scale.setScalar(sc); m.position.y = -gbox.min.y * sc;
        m.traverse(o => { if (o.isMesh && !/^Icosphere/.test(o.name)) [].concat(o.material).forEach(x => { x.metalness = 0; x.roughness = 1; x.metalnessMap = null; x.roughnessMap = null; x.emissiveMap = null; x.emissive.setRGB(0, 0, 0); KID_KUKKIRI(x); x.needsUpdate = true; }); });
        K.tex = new Promise(ok => new THREE.TextureLoader().load(CDN + src[1][i] + '.jpg', t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.traverse(o => { if (o.isMesh && !/^Icosphere/.test(o.name)) [].concat(o.material).forEach(x => { x.map = t; x.needsUpdate = true; }); }); ok(); }, undefined, ok));
        K.mixer = new THREE.AnimationMixer(m); K.actions = {}; gltf.animations.forEach(c => { K.actions[c.name] = K.mixer.clipAction(c); });
        m.updateMatrixWorld(true); K.baseY = m.position.y; K.hane = 0; K.haneOf = haneCurve(m, K.actions.Skip);
        K.model = m; res(K);
      }, undefined, () => { delete KID_YOMI[genre + i]; res(null); });
  });
  function kidNoseru(K, D) {                            // 読んだモデルを、その子に載せる（前のモデルか駒は外す）
    if (K.model) { K.mixer.stopAllAction(); K.root.remove(K.model); } if (K.pawn) { K.root.remove(K.pawn); K.pawn = null; }
    Object.assign(K, { mixer: D.mixer, actions: D.actions, baseY: D.baseY, hane: 0, haneOf: D.haneOf, model: D.model, cur: null }); K.root.add(D.model);
  }
  function makeKids() {
    S.kids.forEach((k, i) => {
      const root = new THREE.Group(), K = { root, yaw: 0, queue: [], cell: START, move: null };
      const pawn = K.pawn = new THREE.Group();                  // モデルが読めるまでの駒
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.5, 16), mat(k.color)); body.position.y = 0.25;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), mat(k.color)); head.position.y = 0.62; pawn.add(body, head); root.add(pawn);
      const kage = K.kage = new THREE.Mesh(kageGeo, kageMat); kage.position.y = 0.04; kage.renderOrder = 1; root.add(kage);
      K.tag = nameTag(k, i); root.add(K.tag); standPos(START, i, root.position); KO.add(root); KIDS.push(K);
      kidYomu(k.genre, i).then(D => { if (D && !K.model) { kidNoseru(K, D); play(K, K.queue.length ? moveClip(K) : 'Idle'); } });   // 読めない時は駒のまま
    });
  }

  // ---- 手前にある物を抜く：カメラと番の子を結ぶ線のまわり（半径 uR）で、番の子の足もとより上にあり、体を隠している街の部品だけを、描かない（カメラと足を結ぶ線より下の物は、隠していないので残す）。ふちは、点々でぼかす ----
  const MADO = { uMe: { value: new THREE.Vector3() }, uR: { value: 0 } };
  const NUKU = `{ vec3 mF = -vViewPosition, mQ = (viewMatrix * vec4(uMe, 1.)).xyz; float mL = length(mQ), mT = dot(mF, mQ) / mL;
    if (uR > 0. && smoothstep(.4, .58, length(mF) / mL) <= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard;      // カメラのすぐ前にある物（屋上・車）は、画面をふさぐので描かない
    if (uR > 0. && mT < mL - .22 && cameraPosition.y + dot(mF, viewMatrix[1].xyz) > max(uMe.y - .05, mix(cameraPosition.y, uMe.y - .28, mT / mL))) { float mD = length(mF - mQ / mL * mT); if (smoothstep(uR * .72, uR, mD) <= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard; } }`;
  const patch = sh => { sh.uniforms.uMe = MADO.uMe; sh.uniforms.uR = MADO.uR; sh.fragmentShader = 'uniform vec3 uMe; uniform float uR;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + NUKU); };
  MACHI.children.forEach(o => { if (o !== KO) o.traverse(x => { if (x.isMesh) [].concat(x.material).forEach(m => { if (m.isMeshStandardMaterial) { m.onBeforeCompile = patch; m.needsUpdate = true; } }); }); });
  const FUDA = MACHI.children.filter(o => o.isSprite).concat(D.MICHINA.children); D.MICHINA.visible = true;   // スタート・ゴール・道の名前の札：街の全体と、紹介の間だけ出す

  // ---- 盤面の紹介（小学期の街と同じ流れ：ゴール → 道をさかのぼって飛ぶ → スタートに立つ子どもたちへ寄る → 番のカメラへもどる）----
  //   道が 12 通りあるので、飛ぶのは、街の真ん中を通る 1 本（ビジネス街 → 空中デッキ → 駅前 → 歩道橋）だけ。ほかの道は、はじめに街の全体で見せる
  const TOUR_T = { hairu: 0.9, zen: 2.6, goal: 1.6, haya: 15, yoru: 1.4, up: 1.8, modoru: 1.4 }, TOUR_CAM = { h: 15, back: 12, fwd: 1.5, furi: 0.6, mado: 4 }, TOUR_UP = { y: 1.0 + KID_NOBI / 2, dist: 5.3 + KID_NOBI, h: 1.5 }, MAWARI = 150 * Math.PI / 180;
  const V = () => new THREE.Vector3(), TOUR = { on: false, dan: '', t: 0, k: 0, k0: 1, sq: -1, kao: false, short: false, cb: null, res: null, pos: V(), at: V(), mp: V(), ma: V(), a: V(), b: V(), c: V() };
  const LEG = (() => { const p = [], na = []; ['i-z', 'e-i', 'b-e', 'a-b', 's-a'].forEach((id, n) => { for (let u = 70; u >= (n < 4 ? 1 : 0); u--) { p.push(SEG[id].P[u].clone().divideScalar(U)); na.push(n + 1); } }); na[0] = 0; na[na.length - 1] = 6;
    const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + p[i].distanceTo(p[i - 1])); return { p, na, l, len: l.at(-1), T: l.at(-1) / TOUR_T.haya }; })();
  const JI = ['ゴール', ...['i-z', 'e-i', 'b-e', 'a-b', 's-a'].map(id => id === 's-a' ? 'スタートの通り' : CHUU_NA[id][0]), 'スタート'];
  const legI = s => { let i = 0; while (i < LEG.l.length - 2 && LEG.l[i + 1] < s) i++; return i; };
  const legPoint = (s, out) => { s = Math.max(0, Math.min(LEG.len, s)); const i = legI(s); return out.copy(LEG.p[i]).lerp(LEG.p[i + 1], (s - LEG.l[i]) / (LEG.l[i + 1] - LEG.l[i] || 1)); };
  function tourFly(u, pos, at) { const s = u * LEG.len, c = legPoint(s, TOUR.c), a = legPoint(s - TOUR_CAM.mado, TOUR.a), b = legPoint(s + TOUR_CAM.mado, TOUR.b);
    const dx = (b.x - a.x) / Math.max(1e-6, Math.hypot(b.x - a.x, b.z - a.z)), yaw = Math.PI + TOUR_CAM.furi * -dx, fx = Math.sin(yaw), fz = Math.cos(yaw);   // 奥（ゴールの側）を向いたまま、進む方へ首を振る
    at.set(c.x + fx * TOUR_CAM.fwd, c.y + 0.5, c.z + fz * TOUR_CAM.fwd); pos.set(at.x - fx * TOUR_CAM.back, at.y + TOUR_CAM.h, at.z - fz * TOUR_CAM.back); }
  function tourUp(pos, at) { const c = TOUR.c.set(0, 0, 0); if (KIDS.length) { KIDS.forEach(K => c.add(K.root.position)); c.multiplyScalar(1 / KIDS.length); } else c.copy(START.pos);
    const yaw = START.yaw + MAWARI, bx = Math.sin(yaw), bz = Math.cos(yaw); at.set(c.x, c.y + TOUR_UP.y, c.z); pos.set(at.x - bx * TOUR_UP.dist, at.y + TOUR_UP.h, at.z - bz * TOUR_UP.dist); }
  const ALL_AT = new THREE.Vector3(0, 0.2, 0.4).divideScalar(U), ALL_POS = new THREE.Vector3(-1.5, 30, 32).divideScalar(U), allPos = out => out.copy(ALL_POS).sub(ALL_AT).multiplyScalar(Math.max(1, 1.62 / cam.aspect)).add(ALL_AT);   // 街の全体：縦長の画面では、横が切れないように離れる
  const tourEnd = () => { TOUR.on = false; TOUR.k = 0; TOUR.dan = ''; TOUR.kao = false; const r = TOUR.res; TOUR.res = null; if (TOUR.cb) TOUR.cb('owari', -1); if (r) r(); };
  function tourTick(dt) {
    const T = TOUR_T, sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const ez = (x, a = 0.12) => { const v = 1 / (1 - a); return x < a ? v * x * x / (2 * a) : x > 1 - a ? 1 - v * (1 - x) * (1 - x) / (2 * a) : v * (x - a / 2); };
    const dan = d => { if (TOUR.dan !== d) { TOUR.dan = d; if (TOUR.cb) TOUR.cb(d, TOUR.sq); } }, masu = sq => { if (sq !== TOUR.sq) { TOUR.sq = sq; if (TOUR.cb) TOUR.cb('masu', sq); } };
    TOUR.t += dt; let t = TOUR.t;
    if (TOUR.dan === 'modoru') { TOUR.k = TOUR.k0 * (1 - sm(t / T.modoru)); if (t >= T.modoru) tourEnd(); return; }
    if (t < T.zen) { TOUR.k = sm(t / T.hairu); if (!TOUR.short) TOUR.k = 1; dan('zen'); allPos(TOUR.pos); TOUR.at.copy(ALL_AT); return; }
    TOUR.k = 1; if (TOUR.short) { TOUR.k0 = 1; TOUR.t = 0; dan('modoru'); return; }
    t -= T.zen;
    if (t < T.goal) { tourFly(0, TOUR.mp, TOUR.ma); allPos(TOUR.pos).lerp(TOUR.mp, sm(t / 1.2)); TOUR.at.copy(ALL_AT).lerp(TOUR.ma, sm(t / 1.2)); dan('goal'); masu(0); return; }
    t -= T.goal;
    if (t < LEG.T) { const u = ez(t / LEG.T); tourFly(u, TOUR.pos, TOUR.at); dan('tobu'); masu(LEG.na[legI(u * LEG.len)]); return; }
    t -= LEG.T;
    if (t < T.yoru + T.up) { TOUR.kao = true; tourFly(1, TOUR.pos, TOUR.at); tourUp(TOUR.mp, TOUR.ma); const k = sm(t / T.yoru); TOUR.pos.lerp(TOUR.mp, k); TOUR.at.lerp(TOUR.ma, k); masu(JI.length - 1); dan(t < T.yoru ? 'yoru' : 'up'); return; }
    TOUR.k0 = 1; TOUR.t = 0; TOUR.kao = false; dan('modoru');
  }

  // ---- 盤とのやりとり（小学期の街と同じ名前・同じ決め）----
  const CAM = { near: [0, 6.6, 8.6], fwd: 1.2, mawari: MAWARI, turn: 2.6 }, VIEW = { mode: 'near', yaw: START.yaw, look: START.yaw + MAWARI, mix: 0, c: null, first: true, pos: V(), at: V(), all: V() };   // near の高さ：小学期は 5.6。まわりの建物が高いので、少し上から見る
  const ZOOM = { i: -1, want: 0, k: 0 }, ZOOM_Y = 1.15 + KID_NOBI, ZOOM_IN = 900, ZOOM_OUT = 900, ZOOM_NEAR = [0, 0.15, 2.0], ZOOM_HEN = [0, 0.7, 5.2 + KID_NOBI], ZOOM_HEN_Y = 0.62 + KID_NOBI / 2;   // HEN：変身の時の寄り（幼児期の街と同じ。2026-12-26）
  let camYaw = 0, eYaw = 0;

  // ---- 乗り物カード（2026-12-25。乗り物の動きは norimono_ugoki.js。盤からは erabu → noru の順に呼ぶ）----
  //   乗り物は、行き先までのマスで決まる：4 マスまではキックボード、8 マスまでは自転車、9 マスからタクシー。歩道橋を渡る時は、車では行けないので、9 マスからでも自転車（Claude の仮）
  const UE2 = { w: 0, want: 0, yaw: Math.PI, pos: V(), q: new THREE.Quaternion() }, hashira = r => r * r * (3 - 2 * r); let UG = null, ERABU = null, YOKE = null;
  const yomuJs = src => new Promise(ok => { const s = document.createElement('script'); s.src = src; s.onload = s.onerror = ok; document.body.appendChild(s); });
  const norimonoYomu = () => (norimonoYomu.p ||= (async () => { await Promise.all([window.NORIMONO_UGOKI || yomuJs('norimono_ugoki.js'), window.MACHI_NORIMONO_GLB || yomuJs('machi_norimono_data.js')]); UG = window.NORIMONO_UGOKI({ THREE, GLTFLoader, oku: KO }); await UG.yomu(); return UG; })().catch(e => { console.error(e); return null; }));
  // 道すじ：from マス目の立ち位置から、マスの真ん中を通って、to マス目の立ち位置まで。mae・ato：その前後（タクシーが来る所・去る所）
  function michisuji(michi, i, from, to, yose = 1) {   // yose：立ち位置へ寄せる割合。タクシーは −0.35（子どもと反対の側へ少し寄せて、横に停まる）
    const P = [], nagasa = naga(michi), a0 = Math.max(0, from - 2), b0 = Math.min(nagasa, to + 2); let A = cellAt(masuOf(michi, a0)), hashi = false; const kado = {};
    const ireru = (s, u, A, B, f) => { const x = Math.min(69.999, Math.max(0, u)), n = Math.floor(x), p = s.P[n], q = s.P[n + 1], r = x - n; P.push(new THREE.Vector3((p.x + (q.x - p.x) * r) / U, (p.y + (q.y - p.y) * r + A.age + (B.age - A.age) * f) / U + 0.03, (p.z + (q.z - p.z) * r) / U)); };
    ireru(A.s, A.u, A, A, 0); if (a0 === from) kado.from = 0;
    for (let m = a0 + 1; m <= b0; m++) { const B = cellAt(masuOf(michi, m)), uu = A.s === B.s ? A.u : 0, N = Math.max(1, Math.ceil((B.u - uu) / 0.8)); for (let j = 1; j <= N; j++) { const u = uu + (B.u - uu) * j / N; ireru(B.s, u, A, B, j / N); if (m > from && m <= to && B.s.P[Math.round(Math.min(70, u))].uki > 0.35) hashi = true; } A = B; if (m === from) kado.from = P.length - 1; if (m === to) kado.to = P.length - 1; }
    const nagasaOf = () => { const l = [0]; for (let j = 1; j < P.length; j++) l.push(l[j - 1] + P[j].distanceTo(P[j - 1])); return l; };
    let l = nagasaOf(); const s0 = l[kado.from], s1 = l[kado.to], C = [cellAt(masuOf(michi, from)), cellAt(masuOf(michi, to))];
    P.forEach((p, j) => { const g = Math.max(0, 1 - Math.abs(l[j] - s0) / 2.4), h = Math.max(0, 1 - Math.abs(l[j] - s1) / 2.4), c = g > h ? C[0] : C[1], w = hashira(Math.max(g, h)); p.x += SLOT[i][0] * w * yose; p.z += SLOT[i][1] * w * yose; p.y += (c.gx * SLOT[i][0] + c.gz * SLOT[i][1]) * w * yose; });   // 立ち位置は、マスの真ん中から少しずれている
    l = nagasaOf(); const S0 = l[kado.from], L = l[kado.to] - S0, all = l[l.length - 1];
    const ten = (s, out) => { s += S0; if (s <= 0 || s >= all) { const e = s <= 0 ? 0 : P.length - 1, d = s <= 0 ? P[1].clone().sub(P[0]) : P[e].clone().sub(P[e - 1]); return out.copy(P[e]).addScaledVector(d.normalize(), s <= 0 ? s : s - all); } let a = 0, b = l.length - 1; while (b - a > 1) { const c = (a + b) >> 1; if (l[c] <= s) a = c; else b = c; } return out.copy(P[a]).lerp(P[b], (s - l[a]) / (l[b] - l[a] || 1)); };
    const v0 = V(), v1 = V();
    return { L, hashi, at(s) { ten(s - 0.45, v0); ten(s + 0.45, v1); const dx = v1.x - v0.x, dy = v1.y - v0.y, dz = v1.z - v0.z; return { p: ten(s, V()), yaw: Math.atan2(dx, dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; } };
  }
  // 乗り物が通る間、道に立っている子は、横へよけて、通り過ぎたら戻る
  const YK = V(), YH = V();
  function yokeTick(dt) {
    KIDS.forEach((K, j) => { if (K.noru || K.hakobu || K.queue.length || (!YOKE && !K.yoke)) return; standPos(K.cell, j, YH); const y = K.yoke ||= { x: 0, z: 0 }; let wx = 0, wz = 0;
      if (YOKE && j !== YOKE.i) for (let d = -1.2; d <= 1.2 + YOKE.v * 0.4; d += 0.25) { const q = YOKE.R.at(YOKE.s + d), dx = YH.x - q.p.x, dz = YH.z - q.p.z; if (Math.abs(q.p.y - YH.y) > 1.2 || dx * dx + dz * dz > 1.4) continue; const nx = Math.cos(q.yaw), nz = -Math.sin(q.yaw), yoko = dx * nx + dz * nz, soto = YOKE.haba + 0.35 - Math.abs(yoko); if (soto > Math.hypot(wx, wz)) { const g = yoko < 0 ? -1 : 1; wx = nx * g * soto; wz = nz * g * soto; } }
      const mx = wx - y.x, mz = wz - y.z, m = Math.hypot(mx, mz), k = Math.min(1, dt * 9); y.x += mx * k; y.z += mz * k; if (K.actions) { if (m > 0.12) play(K, 'Run', 1.3); else if (K.cur === K.actions.Run) play(K, 'Idle'); }
      K.root.position.set(YH.x + y.x, YH.y, YH.z + y.z); if (!YOKE && m < 0.01) { K.yoke = null; K.root.position.copy(YH); } });
  }
  // 行けるマスに重ねる札：マスの印と、何マス先か。建物や線路のかげでも見えるように、いちばん手前に描く
  function iroFuda(o, k, e) { const c = document.createElement('canvas'), g = c.getContext('2d'), t = new THREE.CanvasTexture(c); c.width = c.height = 192; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const kaku = im => { g.clearRect(0, 0, 192, 192); g.save(); g.beginPath(); g.arc(96, 96, 84, 0, 7); g.fillStyle = '#fff'; g.fill(); g.clip(); if (im) g.drawImage(im, 12, 12, 168, 168); g.restore(); g.lineWidth = 12; g.strokeStyle = k.color; g.beginPath(); g.arc(96, 96, 86, 0, 7); g.stroke();
      g.beginPath(); g.arc(142, 142, 44, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 7; g.stroke(); g.fillStyle = '#1c1f26'; g.font = `700 ${o.n > 9 ? 50 : 60}px "Segoe UI",${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.n, 142, 146); t.needsUpdate = true; };
    kaku(null); const src = e(o.q); if (src) { const im = new Image(); im.onload = () => kaku(im); im.src = src; } return t; }
  // 暗い幕（2026-12-26 ぴったり「６以内のマス目以外が少し暗く」）：画面いっぱいの黒い幕に、選べるマスと、自分の居る所だけ、ふちのやわらかい丸い穴を開ける。マスの場所は毎こま画面の上で計り直す（カメラが動いている間も合う）
  const ANA = 32, KURAI = 0.5; let MAKU = null;
  function makuDasu(P) {                                  // P：明るく残す所 { x, y, z, r }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uK: { value: 0 }, uA: { value: 1 }, uN: { value: Math.min(ANA, P.length) }, uP: { value: Array.from({ length: ANA }, () => new THREE.Vector3()) } },
      vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 v;uniform float uK,uA;uniform int uN;uniform vec3 uP[${ANA}];void main(){float a=1.;for(int i=0;i<${ANA};i++){if(i>=uN)break;vec2 d=(v-uP[i].xy)*vec2(uA,1.);a=min(a,smoothstep(uP[i].z,uP[i].z*1.16,length(d)));}gl_FragColor=vec4(.04,.06,.14,a*uK);}` }));
    m.frustumCulled = false; m.renderOrder = 15; MACHI.add(m); return { m, P: P.slice(0, ANA) };
  }
  function makuTick() { const U3 = MAKU.m.material.uniforms, p = V(), q = V(), yoko = V().set(1, 0, 0).applyQuaternion(cam.quaternion); cam.updateMatrixWorld(); U3.uA.value = cam.aspect; U3.uK.value = KURAI * UE2.w;
    MAKU.P.forEach((a, n) => { p.set(a.x, a.y, a.z); q.copy(p).addScaledVector(yoko, a.r).project(cam); p.project(cam); U3.uP.value[n].set(p.x, p.y, Math.hypot((q.x - p.x) * cam.aspect, q.y - p.y)); });
    if (!ERABU && UE2.w === 0) { MACHI.remove(MAKU.m); MAKU.m.geometry.dispose(); MAKU.m.material.dispose(); MAKU = null; } }
  function erabu(i, L, opt) {
    const k = S.kids[i], K = KIDS[i], el = R3.domElement, $id = x => document.getElementById(x), ookisa = opt.kurai ? 1.9 : 2.3, B = L.map(o => { const b = D.BASHO[o.key], m = new THREE.Mesh(new THREE.PlaneGeometry(b.r * ookisa, b.r * ookisa).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: iroFuda(o, k, opt.e), transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); m.position.set(b.x, b.y + 0.02, b.z); m.renderOrder = 20;
      if (opt.kurai) { const z = b.r * ookisa / 192, g = new THREE.CircleGeometry(47.5 * z, 32), u = g.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, (94.5 + 95 * u.getX(j)) / 192, (2.5 + 95 * u.getY(j)) / 192); const kazu = new THREE.Mesh(g.rotateX(-Math.PI / 2), m.material); kazu.position.set(46 * z, 0, 46 * z); kazu.renderOrder = 25; m.add(kazu); }   // 何マス先かの数字：隣のマスの印に隠れないように、もう一度いちばん手前に描く
      MACHI.add(m); return { o, b, m }; });
    // カメラ：居るマスと、行けるマスが、上下の帯をよけて全部入る高さ
    //   画面の上になる向きは、奥（−z）か、右（+x。縦長の画面で、横に長い範囲を大きく見せる）の、低くて済む方
    const pts = B.map(a => a.b).concat({ x: K.root.position.x * U, z: K.root.position.z * U }), tv = Math.tan(cam.fov * Math.PI / 360), h = wrap.clientHeight, ue = 74 / h, sita = (wrap.clientWidth < 600 ? 120 : 84) / h;
    const muki = [[0, -1], [1, 0]].map(([fx, fz]) => { const F = pts.map(p => p.x * fx + p.z * fz), Y = pts.map(p => -p.x * fz + p.z * fx), f0 = Math.min(...F) - 0.75, f1 = Math.max(...F) + 0.75, y0 = Math.min(...Y) - 0.95, y1 = Math.max(...Y) + 0.95;
      return { fx, fz, f: (f0 + f1) / 2, y: (y0 + y1) / 2, H: Math.max(6, (f1 - f0) / (1 - ue - sita) / 2 / tv, (y1 - y0) / 2 / (tv * cam.aspect)) }; }), A = muki[1].H < muki[0].H * 0.8 ? muki[1] : muki[0], H = A.H, af = A.f - H * tv * (sita - ue), at = new THREE.Vector3(af * A.fx - A.y * A.fz, 0.3, af * A.fz + A.y * A.fx);
    UE2.yaw = Math.atan2(A.fx, A.fz); B.forEach(a => { a.m.rotation.y = UE2.yaw - Math.PI; });
    UE2.pos.set(at.x - A.fx * H * 0.06, H + 0.3, at.z - A.fz * H * 0.06); UE2.q.setFromRotationMatrix(new THREE.Matrix4().lookAt(UE2.pos, at, new THREE.Vector3(A.fx, 0, A.fz)));
    const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), hit = V(), sasu = ev => { const r = el.getBoundingClientRect(); mouse.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, cam); let best = null, bd = Infinity; B.forEach(a => { if (!ray.ray.intersectPlane(new THREE.Plane(UE, -a.b.y), hit)) return; const d = Math.hypot(hit.x - a.b.x, hit.z - a.b.z); if (d < a.b.r * 1.35 && d < bd) { bd = d; best = a; } }); return best; };
    if (opt.kurai) { if (MAKU) MACHI.remove(MAKU.m); const p = K.root.position; MAKU = makuDasu([{ x: p.x * U, y: p.y * U, z: p.z * U, r: 0.28 }, ...B.map(a => ({ x: a.b.x, y: a.b.y, z: a.b.z, r: a.b.r }))]); }
    const annai = opt.annai || 'どこまで乗る？<br>光っているマスを押してください', E = ERABU = { B, ima: null, t: 0 }, tip = $id('mapTip');
    const mise = a => { E.ima = a; $id('ikiTx').innerHTML = a ? opt.ji(a.o) : annai; };
    return new Promise(ok => {
      const move = ev => { if (tip) tip.style.display = 'none'; if (ev.pointerType !== 'mouse' || E.fix) return; const a = sasu(ev); if (a !== E.ima) mise(a); el.style.cursor = a ? 'pointer' : ''; };
      const click = ev => { if (UE2.w < 0.9) return; const a = sasu(ev); if (!a) return; if (ev.pointerType === 'mouse' || a === E.ima) return sumu(a.o); mise(a); $id('ikiGo').hidden = false; };   // 指の時は、1 回目で選び、もう 1 回か「ここへ行く」で決める（押しまちがいを防ぐ）
      const ban = setInterval(() => { if (!wrap.clientWidth) sumu(null); }, 250);
      const sumu = o => { clearInterval(ban); el.removeEventListener('pointermove', move); el.removeEventListener('click', click); el.style.cursor = ''; $id('ikiBar').hidden = true; ERABU = null; UE2.want = 0; B.forEach(a => { MACHI.remove(a.m); a.m.geometry.dispose(); a.m.material.map.dispose(); a.m.material.dispose(); }); setTimeout(() => ok(o), 500); };
      el.addEventListener('pointermove', move); el.addEventListener('click', click); $id('ikiGo').hidden = true; $id('ikiGo').onclick = () => { if (E.ima) sumu(E.ima.o); }; $id('ikiYame').onclick = () => sumu(null); mise(null); $id('ikiBar').hidden = false; UE2.want = 1;
    });
  }
  function erabuTick(dt) { const d = dt / 0.6; UE2.t = Math.max(0, Math.min(1, (UE2.t || 0) + (UE2.want ? d : -d))); UE2.w = hashira(UE2.t);
    if (ERABU) { ERABU.t += dt; ERABU.B.forEach(a => { const h = a === ERABU.ima; a.m.material.opacity = Math.min(1, ERABU.t / 0.4) * (h ? 1 : ERABU.ima ? 0.6 : 0.88 + 0.12 * Math.sin(ERABU.t * 5)); const s = a.m.scale.x + ((h ? 1.25 : 1) - a.m.scale.x) * 0.3; a.m.scale.set(s, 1, s); a.m.renderOrder = h ? 21 : 20; }); } }
  // 2026-12-25「横断歩道を通行中は必ず、車道を赤にして欲しい」：横断歩道の上を動いている子が居る間は、盤の番に関わらず、車道は赤のまま（wataruNaka）。渡る前は、車が居なくなるまで必ず待つ（wataruMae。前は 4〜5 秒で待つのをやめていた）
  const MATU = new Set(), odAt = id => D.OD.find(o => o.key === id);
  const wataruNaka = id => MATU.has(id) || KIDS.some(K => { if (!(K.queue.length || K.hakobu || K.noru) || K.ooki > 0) return false; const c = odAt(id).c, d = odAt(id).d, p = K.root.position, x = p.x * U - c.x, z = p.z * U - c.z; return Math.abs(x * d[0] + z * d[1]) < 0.6 && Math.abs(x * d[1] - z * d[0]) < 0.6; });
  async function wataruMae(id) { MATU.add(id); const t0 = performance.now(); let t1 = t0;
    while (!M.aiteru(id) && wrap.clientWidth) { await new Promise(r => setTimeout(r, 80)); if (performance.now() - t1 > 12000 && D.SG[id].hito === 'ao') { t1 = performance.now(); const c = odAt(id).c; D.KURUMA.forEach(k => { if (k.deta && Math.hypot(k.x - c.x, k.z - c.z) < 0.5 + k.h) { k.deta = false; k.g.visible = false; k.kyoka.clear(); k.matsu = 0; k.hayasa = 0; } }); } }   // 12 秒たっても車が動けない時は、その車を片付ける（起きたことは無い。止まったままにしないための備え）
    MATU.delete(id); }
  async function noru(i, michi, from, to, n, shurui) {   // shurui：'kick'・'jitensha'・'taxi'（2026-12-26 から、カードで決まる）。無ければ、前の決まりでマスの数から選ぶ
    const K = KIDS[i], N = await norimonoYomu(), owari = cellAt(masuOf(michi, to)); if (!K) return; if (N) N.audioOn();
    { const o = performance.now() + 8000; while (!K.model && wrap.clientWidth && performance.now() < o) await new Promise(r => setTimeout(r, 100)); }   // 娘のモデルが読めるまで待つ（乗っている途中で読み終わると、動きが入れ替わって止まる）。読めない時は、乗り物を出さずに着く
    let R = michisuji(michi, i, from, to); const kind = shurui || (n <= 4 ? 'kick' : n <= 8 || R.hashi ? 'jitensha' : 'taxi'); if (kind === 'taxi') R = michisuji(michi, i, from, to, -0.35);
    for (const t of tomeMasu(michi)) if (t.p >= from && t.p < to) await wataruMae(t.id);   // 渡る横断歩道から、車が居なくなるまで待つ
    if (N && K.model && wrap.clientWidth) { wrap.dataset.norimono = kind; YOKE = { i, R, s: 0, v: 0, haba: kind === 'taxi' ? N.TAXI.haba + 0.1 : 0.3 }; await N.hashiru(kind, K, R, { ima(s, v) { YOKE.s = s; YOKE.v = v; K.dir = R.at(s + v * 0.35).yaw; }, yame: () => !wrap.clientWidth, tsuku: standPos(owari, i, V()) }); YOKE = null; }
    K.cell = owari; standPos(owari, i, K.root.position); K.yaw = K.model ? K.model.rotation.y : 0; if (K.actions) { K.cur = null; K.mixer.stopAllAction(); play(K, 'Idle'); }
  }
  // ---- ほかのカードの動き（2026-12-25）。動いている間は K.hakobu に、今の時刻から居場所を決める物を入れる ----
  const matte = t => new Promise(ok => setTimeout(ok, t));
  // 寄り道：来た道を歩いて戻る。michi は戻る前の道の並び
  async function modoru(i, michi, from, to) {
    const K = KIDS[i], owari = cellAt(masuOf(michi, to)); if (!K) return; const R = michisuji(michi, i, to, from), T = 480 * (from - to);
    for (const t of tomeMasu(michi)) if (t.p >= to && t.p < from) await wataruMae(t.id);
    const t0 = performance.now(); play(K, ...moveAnim(K, R.L / (T / 1000), false)); K.hakobu = now => { const q = R.at(R.L * (1 - Math.min(1, (now - t0) / T))); K.root.position.copy(q.p); K.yaw = q.yaw + Math.PI; };
    await matte(T); K.hakobu = null; K.cell = owari; standPos(owari, i, K.root.position); play(K, 'Idle');
  }
  // 全員シャッフル：街の全体を見せて、子どもたちが空でぐるっと回り、新しい場所へ下りる。盤が居場所を替えた後に呼ぶ。I：動く子の番号
  async function mazeru(I) {
    const mae = VIEW.mode, T = 2600, c = V(), L = I.map(i => { const K = KIDS[i], a = K.root.position.clone(), cell = cellOf(S.kids[i]); c.add(a); return { K, i, a, cell, b: standPos(cell, i, V()) }; }); c.multiplyScalar(1 / L.length); VIEW.mode = 'all'; await matte(1000);
    const t0 = performance.now(); L.forEach(({ K, a, b }, n) => { play(K, 'Wave'); K.hakobu = now => { const x = Math.min(1, (now - t0) / T), e = hashira(x), h = Math.sin(Math.PI * x), g = Math.PI * 2 * e, r = 1 - 0.55 * h, px = (a.x + (b.x - a.x) * e - c.x) * r, pz = (a.z + (b.z - a.z) * e - c.z) * r;
      K.root.position.set(c.x + px * Math.cos(g) - pz * Math.sin(g), a.y + (b.y - a.y) * e + h * (9 + n * 1.6), c.z + px * Math.sin(g) + pz * Math.cos(g)); K.ooki = hashira(Math.max(0, Math.min(1, (now - t0) / 350, 1 - (now - t0 - T - 500) / 800))); K.root.scale.setScalar(1 + 8 * K.ooki); K.yaw = x < 1 ? now / 220 + n : camYaw + Math.PI; }; });   // 街の全体では小さくて見えないので、下りてカメラが寄るまで、大きくしておく
    await matte(T + 400); VIEW.mode = mae; await matte(950); L.forEach(({ K, i, cell }) => { K.hakobu = null; K.ooki = 0; K.root.scale.setScalar(1); K.cell = cell; standPos(cell, i, K.root.position); play(K, 'Idle'); }); await matte(400);
  }
  const KIN3 = window.KIN && KIN.poly ? KIN.poly(THREE) : null;   // 肩に載る菌（kin.js。2026-12-28）
  // 名札の上に出す、カードの印
  function shirushi(K, L) {
    const key = L.map(a => a[0]).join(); if (K.mkKey === key) return; K.mkKey = key; if (K.mk) { K.root.remove(K.mk); K.mk.material.map.dispose(); K.mk.material.dispose(); K.mk = null; } if (!L.length) return;
    const haba = L.map(KIN.haba), H = KIN.TAKASA(L), w = haba.reduce((a, b) => a + b + 8, -8), tex = textTex(w, H, g => { let x = 0; L.forEach((a, n) => { KIN.kaku(g, rrect, FONT, a, x, H); x += haba[n] + 8; }); });   // 絵は kin.js（2026-12-28 菌をアイコンに）
    K.mk = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); K.mk.renderOrder = 10; K.mk.userData = { w: w * 0.00375, h: H * 0.00375 }; K.root.add(K.mk);
  }
  // 押しボタンを押すしぐさ（2026-12-25 信号の勝負）：近い方の信号の柱を向いて、右手を伸ばす。腕の動きは、元の動きの後に上から重ねる
  const UD = { a: V(), b: V(), t: V(), q: new THREE.Quaternion(), p: new THREE.Quaternion() };
  function udeNobasu(K) { const w = K.ude.w; for (const [n, m] of [['RightArm', 'RightForeArm'], ['RightForeArm', 'RightHand']]) { const x = K.model.getObjectByName(n), y = K.model.getObjectByName(m); if (!x || !y) return;
      x.getWorldPosition(UD.a); y.getWorldPosition(UD.b).sub(UD.a).normalize(); UD.t.set(Math.sin(K.model.rotation.y), 0.12, Math.cos(K.model.rotation.y)).normalize(); UD.q.setFromUnitVectors(UD.b, UD.t).slerp(new THREE.Quaternion(), 1 - w);
      x.parent.getWorldQuaternion(UD.p); x.quaternion.premultiply(UD.p.clone().invert().multiply(UD.q).multiply(UD.p)); x.updateMatrixWorld(true); } }
  async function osu(i, id, ima) {                       // ima：ボタンに手が届いた時に呼ぶ（信号が変わり始める）
    const K = KIDS[i]; if (!K || !K.model || !wrap.clientWidth) { ima(); return; } const p = K.root.position, h = D.HASHIRA.filter(h => h.o.key === id).sort((a, b) => Math.hypot(a.x / U - p.x, a.z / U - p.z) - Math.hypot(b.x / U - p.x, b.z / U - p.z))[0], t0 = performance.now();
    K.ude = { w: 0, yaw: Math.atan2(h.x / U - p.x, h.z / U - p.z), t0 }; await matte(750); ima(); await matte(650); K.ude = null;
  }
  let AME = false;
  function banTick(raw, dt) {
    erabuTick(dt); { const ame = byoAme(); if (ame !== AME) D.masuAme(AME = ame); }   // 病気の子の番の間は、天気のマスを全部雨の絵に
    D.ugoku(dt, id => S.kids.length ? shingoAo(id) || wataruNaka(id) : !!CHUU_SHINGO[id].ao);     // 走る車と信号。歩く人の信号の色は、盤の shingoAo が決める
    KIDS.forEach((K, i) => { const q = K.queue[0];
      if (K.hakobu) K.hakobu(performance.now());         // カードで動いている間
      else if (q) {
        if (!K.move) { K.move = { t: 0 }; play(K, ...moveAnim(K, (q.haba || SP) / (q.ms / 1000), q.run)); }
        K.move.t += raw * 1000; const f = Math.min(1, K.move.t / q.ms), u = q.A.uu + (q.B.u - q.A.uu) * f, n = Math.max(0, Math.min(69, Math.floor(u))), P = q.B.s.P[n], Q = q.B.s.P[n + 1];
        tatsu(q.B.s, u, i, q.A.c, q.B, f, K.root.position); K.yaw = K.dir = Math.atan2(Q.x - P.x, Q.z - P.z);
        if (f >= 1) { K.queue.shift(); K.move = null; K.hold = 0; if (!K.queue.length) { if (q.more) K.hold = KID_HOLD; else play(K, 'Idle'); } }
      } else if (K.hold > 0) { K.hold -= raw; if (K.hold <= 0) play(K, 'Idle'); }
      else K.yaw = K.ude ? K.ude.yaw : camYaw + Math.PI;                     // 止まっている間は、カメラの方を向く
      if (K.noru) K.kage.quaternion.identity(); else nor.set(-K.cell.gx, 1, -K.cell.gz).normalize(), K.kage.quaternion.setFromUnitVectors(UE, nor);
      if (K.model) { let dy = K.yaw - K.model.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); K.model.rotation.y += dy * Math.min(1, dt * 12); }
      if (K.mixer) K.mixer.update(dt);
      if (K.ude && K.model) { const t = (performance.now() - K.ude.t0) / 1000; K.ude.w = hashira(Math.max(0, Math.min(1, (t - 0.3) / 0.35, (1.4 - t) / 0.3))); if (K.ude.w > 0) { K.root.updateMatrixWorld(true); udeNobasu(K); } }
      if (K.model && K.haneOf) { const sk = K.actions.Skip; K.hane = K.cur === sk ? K.haneOf() * sk.getEffectiveWeight() : K.hane * Math.max(0, 1 - dt * 12); K.model.position.y = K.baseY + K.hane; }
    });
    yokeTick(dt);
    const ci = ZOOM.i >= 0 ? ZOOM.i : S.turn, cur = KIDS[ci], near = (VIEW.mode !== 'all' || ZOOM.i >= 0) && !!cur;
    ZOOM.k += (ZOOM.want - ZOOM.k) * Math.min(1, dt * 4); const zs = ZOOM.k * ZOOM.k * (3 - 2 * ZOOM.k), tooi = TOUR.on ? (TOUR.dan === 'zen' ? 1 : 0) : Math.max(VIEW.mix, UE2.w * 0.45);
    KIDS.forEach(K => { K.tag.visible = zs < 0.15 && !TOUR.kao; const o = (1 + 2.6 * tooi) * (1 + 0.9 * (K.ooki || 0)) / K.root.scale.x; K.tag.scale.set(0.96 * o, 0.27 * o, 1); if (K.mk) { K.mk.visible = K.tag.visible; K.mk.scale.set(K.mk.userData.w * o, K.mk.userData.h * o, 1); K.mk.position.y = K.tag.position.y + 0.25 * o; } });
    if (KIN3) KIDS.forEach((K, i) => KIN3.tick(K, S.kids[i], cam, dt));   // 肩の菌
    ring.visible = !!cur && S.phase !== 'end' && !TOUR.on && !cur.noru && !cur.hakobu;
    if (cur) { const p = cur.root.position; ring.position.set(p.x, p.y + 0.06, p.z); ring.material.color.set(S.kids[ci].color); ring.scale.setScalar(KID_K * (1 + 0.08 * Math.sin(performance.now() / 200)) * (1 + 1.5 * VIEW.mix)); ring.quaternion.copy(cur.kage.quaternion); }
    if (near) { const want = (cur.queue.length || cur.noru) && cur.dir !== undefined ? cur.dir : cur.cell.yaw; let dy = want - VIEW.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); VIEW.yaw += dy * (VIEW.first ? 1 : Math.min(1, dt * CAM.turn));
      let dl = (cur.cell.q.kind === 'goal' ? Math.PI : VIEW.yaw + CAM.mawari) - VIEW.look; dl = Math.atan2(Math.sin(dl), Math.cos(dl)); VIEW.look += dl * (VIEW.first ? 1 : Math.min(1, dt * CAM.turn * 2)); }   // ゴールだけは、いつもの向きだと奥の時計塔とホテルの中から見る形になるので、手前から時計塔を背にして見る
    if (cur) { if (!VIEW.c) VIEW.c = cur.root.position.clone(); else VIEW.c.lerp(cur.root.position, VIEW.first ? 1 : Math.min(1, dt * (cur.noru ? 9 : 5))); }   // 乗り物は速いので、カメラも速く付いていく
    VIEW.mix += ((near ? 0 : 1) - VIEW.mix) * (VIEW.first ? 1 : Math.min(1, dt * 3.2)); allPos(VIEW.all);
    if (VIEW.c) { const c = VIEW.c, fx = Math.sin(VIEW.yaw), fz = Math.cos(VIEW.yaw), bx = Math.sin(VIEW.look), bz = Math.cos(VIEW.look), ZN = ZOOM.hen ? ZOOM_HEN : ZOOM_NEAR, ZY = ZOOM.hen ? ZOOM_HEN_Y : ZOOM_Y, mz = i => CAM.near[i] + (ZN[i] - CAM.near[i]) * zs, fw = CAM.fwd * (1 - zs), ny = mz(1), nz = mz(2);
      VIEW.at.set(c.x + fx * fw, c.y + 0.5 + (ZY - 0.5) * zs, c.z + fz * fw); VIEW.pos.set(VIEW.at.x - bx * nz, VIEW.at.y + ny, VIEW.at.z - bz * nz); }
    else { VIEW.at.copy(ALL_AT); VIEW.pos.copy(VIEW.all); }
    VIEW.first = false; VIEW.at.lerp(ALL_AT, VIEW.mix); VIEW.pos.lerp(VIEW.all, VIEW.mix);
    if (TOUR.on) { tourTick(raw); cam.position.copy(VIEW.pos).lerp(TOUR.pos, TOUR.k); TOUR.ma.copy(VIEW.at).lerp(TOUR.at, TOUR.k); } else { cam.position.copy(VIEW.pos); TOUR.ma.copy(VIEW.at); }
    cam.position.multiplyScalar(U); TOUR.ma.multiplyScalar(U); cam.lookAt(TOUR.ma); camYaw = Math.atan2(TOUR.ma.x - cam.position.x, TOUR.ma.z - cam.position.z);
    if (UE2.w > 0) { cam.position.lerp(UE2.pos, UE2.w); cam.quaternion.slerp(UE2.q, UE2.w); if (UE2.w > 0.5) camYaw = UE2.yaw; } if (MAKU) makuTick();   // 乗り物カード：行き先を選ぶ間は、上から見る（奥が画面の上）
    // 抜く所：番の子（紹介で飛ぶ間は、街をそのまま見せる）
    MADO.uR.value = cur && !(TOUR.on && !TOUR.kao) && VIEW.mix < 0.5 && UE2.w < 0.2 ? 0.62 : 0; if (cur) { MADO.uMe.value.copy(cur.root.position).multiplyScalar(U); MADO.uMe.value.y += 0.28; }
    FUDA.forEach(s => { s.visible = TOUR.on ? TOUR.dan === 'zen' : VIEW.mix > 0.6; });
    let d = camYaw - eYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > 0.03) { eYaw = camYaw; D.eMuki(camYaw - Math.PI); }   // マスの絵は、カメラから見て立つように回す
  }
  const kumiai = D.kazu;
  Object.assign(M, {
    ready: true, KIN3, cam, KIDS, VIEW, CAM, TOUR, MADO, D, R3,   // ほとんどは確かめ用
    sync() { if (!KIDS.length && S.kids.length) makeKids(); KIDS.forEach((K, i) => { shirushi(K, shirushiOf(S.kids[i]).filter(a => !a[2]));   /* 菌は、名札の印でなく肩のポリゴンで出す（KIN3。2026-12-28） */ const c = cellOf(S.kids[i]); if (K.queue.length || K.hakobu || K.cell === c) return; K.cell = c; standPos(c, i, K.root.position); }); },
    // 1 マス進む。盤が k.pos を進めた後に呼ぶ。返すのは、着くまでの時間
    step(i, ms, more, run) { const K = KIDS[i]; if (!K) return ms; const B = cellOf(S.kids[i]), c = K.cell; K.cell = B; const uu = c.s === B.s ? c.u : 0, t = Math.max(60, ms * Math.max(1, (B.u - uu) / 70 * B.s.L / 0.95)); K.queue.push({ A: { c, uu }, B, ms: t, haba: (B.u - uu) / 70 * B.s.L / U, more: !!more, run: !!run }); return t; },   // 前の区間の終わり（分かれ道など）からは、次の区間の始め（0）から歩く
    aiteru: id => D.SG[id].hito === 'ao' && D.aiteru(id),        // 横断歩道：歩く人の信号が青で、車が居ない
    norimonoYomu, erabu, noru, michisuji, UE2,                    // 乗り物カード
    osu, wataruMae, hito: id => D.SG[id].hito === 'ao', okure(id, t) { D.SG[id].okure = t; },   // 信号の勝負：押しボタン／歩く人の青／車が止まり始めてから、歩く人が青になるまでの秒
    modoru, mazeru, miru(i) { ZOOM.i = i; ZOOM.want = 0; },       // 寄り道・全員シャッフル／番でない子を映す（−1 で、番の子へもどる）
    view(mode) { VIEW.mode = mode; },
    // 性格の変身（2026-12-26。henshin.js から。幼児期の街と同じ）
    kawaruYomu: (i, genre) => kidYomu(genre, i).then(D => D && D.tex),
    async kawaru(i, genre, ms, kae) { const K = KIDS[i], D = await Promise.race([kidYomu(genre, i), new Promise(r => setTimeout(r, 1500, null))]); if (!K) return kae();
      await HENSHIN.hikari(THREE, { scene: KO, obj: () => K.model || K.root, at: K.root.position, h: KID_SE, iro: HENSHIN.IRO[genre], ms, kae() { if (D) kidNoseru(K, D); play(K, 'Wave'); kae(); } });
      setTimeout(() => { if (!K.queue.length && !K.hakobu && !K.noru && ZOOM.i !== i) play(K, 'Idle'); }, 1100); },
    zoom(i, hold = 2000, hen = false) { ZOOM.i = i; ZOOM.want = 1; ZOOM.hen = hen; const K = KIDS[i]; if (K && !hen) play(K, 'Wave');
      const yoso = hen ? KIDS.filter(o => o !== K && o.root.visible && o.root.position.distanceTo(K.root.position) < 3) : []; yoso.forEach(o => { o.root.visible = false; });   // 変身の時は、手前の子がかぶらないように、そばの子を隠す
      return new Promise(res => setTimeout(() => { ZOOM.want = 0; yoso.forEach(o => { o.root.visible = true; }); if (K && !K.queue.length) play(K, 'Idle'); setTimeout(() => { ZOOM.i = -1; res(); }, ZOOM_OUT); }, ZOOM_IN + hold)); },
    shoukai(opt = {}) { if (TOUR.on) return Promise.resolve(); Object.assign(TOUR, { on: true, dan: '', t: 0, k: 0, k0: 1, sq: -1, kao: false, short: !!opt.short, cb: opt.onDan || null }); return new Promise(res => { TOUR.res = res; }); },
    shoukaiSkip() { if (TOUR.on && TOUR.dan !== 'modoru') { TOUR.k0 = TOUR.k; TOUR.t = 0; TOUR.kao = false; TOUR.dan = 'modoru'; if (TOUR.cb) TOUR.cb('modoru', TOUR.sq); } },
    shoukaiYame() { if (TOUR.on) tourEnd(); },
    shoukaiJi() { return { zen: `ゴールまで ${kumiai.min}〜${kumiai.max} マス（分かれ道 ${kumiai.wakare} か所）`, masu: i => JI[i] || null }; },
  });
  // マスに矢印を乗せると、何のマスかが読める（字は、盤のページの masuTip が決める）
  { const tip = document.getElementById('mapTip'), ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), h = V(), L = Object.entries(D.BASHO);
    R3.domElement.addEventListener('pointermove', ev => { if (!tip) return; const r = R3.domElement.getBoundingClientRect(); mouse.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, cam);
      let best = null, bd = Infinity; L.forEach(([key, b]) => { if (!ray.ray.intersectPlane(new THREE.Plane(UE, -b.y), h) || Math.hypot(h.x - b.x, h.z - b.z) > b.r) return; const d = h.distanceTo(cam.position); if (d < bd) { bd = d; best = key; } });
      if (!best) { tip.style.display = 'none'; return; }
      tip.innerHTML = masuTip(best); tip.style.display = 'block'; tip.style.left = Math.min(r.width - 250, Math.max(6, ev.clientX - r.left + 14)) + 'px'; tip.style.top = Math.max(6, ev.clientY - r.top - 54) + 'px'; });
    R3.domElement.addEventListener('pointerleave', () => { if (tip) tip.style.display = 'none'; }); }
  const okuru = () => { const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return; R3.setPixelRatio(Math.min(2, devicePixelRatio)); R3.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  new ResizeObserver(okuru).observe(wrap); okuru(); M.sync();
  const clock = new THREE.Clock();
  R3.setAnimationLoop(() => { const raw = Math.min(clock.getDelta(), 0.5), dt = Math.min(raw, 0.1); if (document.hidden || !wrap.clientWidth) return; banTick(raw, dt); R3.render(MACHI, cam); });
  wrap.dataset.buildings = 1; map3dReady();              // 盤に知らせる（3D の街に切り替える）
};
