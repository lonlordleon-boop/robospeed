// 乗り物カードの乗り物（キックボード・自転車・タクシー）の動き。make_norimono_ugoki.mjs が作る。直接は直さない（直す所：norimono.html か dougu/norimono_ugoki_ato.txt）
//   使い方：const N = NORIMONO_UGOKI({ THREE, GLTFLoader, oku })。oku：車を置く入れ物（子どもの root の親）。長さは、小学期の街のものさし（1 マス 2.6）
//   N.yomu()：モデルを読む／N.hashiru(kind, K, R, opt)：子 K を、道すじ R { L, at(s) → { p, yaw, pitch } } に沿って走らせる。終わったら解決する
window.NORIMONO_UGOKI = ({ THREE, GLTFLoader, oku }) => {

const TAXI = { kind: 'taxi', len: 1.15, mae: -1, speed: 13, kasoku: 28, kuru: 5, saru: 4.5, yoko: 0.2, door: 0.36, MAX: 12 };   // kasoku：出だしと停まる時の加速（1 秒あたりの速さの変わり方）
const GYA_K = TAXI.len / 1.5;
const GYA = { w0: 1.5 * GYA_K, w1: 1.0 * GYA_K, life: 0.9, off: 0.85 * GYA_K, h: 1.0 * GYA_K, rise: 0.45 * GYA_K, asp: 160 / 512, again: 0.55 };
async function loadTaxi() {
  if (!window.MACHI_NORIMONO_GLB) await new Promise(done => { const s = document.createElement('script'); s.src = 'machi_norimono_data.js'; s.onload = done; s.onerror = done; document.head.appendChild(s); });
  const bin = Uint8Array.from(atob(window.MACHI_NORIMONO_GLB[TAXI.kind]), ch => ch.charCodeAt(0)), o = (await new GLTFLoader().parseAsync(bin.buffer, '')).scene;
  o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.material) { m.material.metalness = 0; m.material.roughness = 0.85; } } });
  const bb = new THREE.Box3().setFromObject(o), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
  o.position.set(-c.x, -bb.min.y, -c.z); const g = new THREE.Group(); g.add(o); g.scale.setScalar(TAXI.len / sz.x); g.rotation.y = -TAXI.mae * Math.PI / 2;   // 前を +z へ
  TAXI.haba = sz.z * TAXI.len / sz.x / 2;              // 車の幅の半分（ほかの子がよける時に使う）
  const w = new THREE.Group(); w.add(g); return w;
}
function newCar() {                                    // 乗るたびに、色の材質を写してから出す（去る時にうすくするので）
  const car = tpl.clone(), mats = [];
  car.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); mats.push(m.material); } });
  car.userData.fade = a => mats.forEach(m => { m.transparent = a < 1; m.opacity = a; m.depthWrite = a >= 1; });
  return car;
}
// ---- 「ギャァァーッ」の文字（峠を走るの textTex と同じ描き方：太い書体を 1 文字ずつ大きさ・傾き・高さをばらつかせ、黒いふちの白い字）----
function textTex(str, w, h, size, rot, dy, lw, x0) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  let x = x0; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (let k = 0; k < str.length; k++) {
    g.font = 'italic 900 ' + size[k] + 'px "Yu Gothic UI","Meiryo","Hiragino Kaku Gothic ProN",sans-serif';
    const cw = g.measureText(str[k]).width;
    g.save(); g.translate(x + cw / 2, h / 2 + dy[k]); g.rotate(rot[k]); g.transform(1, 0, -0.18, 1, 0, 0);
    g.strokeStyle = '#11141c'; g.lineWidth = lw; g.strokeText(str[k], -cw / 2, 0);
    g.fillStyle = '#fff'; g.fillText(str[k], -cw / 2, 0);
    g.restore(); x += cw * 0.86;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let gyaTex = null, gyaI = 0;
// 車の斜め上（左右交互）に出て、ふるえながら大きくなって消える（0.9 秒）。車に付いていく
function gyaSpawn(scene, car) {
  if (!gyaTex) gyaTex = textTex('ギャァァーッ', 512, 160, [118, 104, 82, 86, 110, 92], [-0.10, 0.04, -0.06, 0.08, -0.03, 0.07], [6, -4, 14, 2, -6, 8], 16, 18);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: gyaTex, transparent: true, depthTest: false, depthWrite: false }));
  sp.renderOrder = 20; scene.add(sp);
  const side = gyaI++ % 2 ? 1 : -1, off = GYA.off + Math.random() * 0.25 * GYA_K, h = GYA.h + Math.random() * 0.2 * GYA_K, t0 = performance.now();
  sp.material.rotation = (Math.random() - 0.5) * 0.3 - side * 0.08;
  (function tick() {
    const a = Math.min(1, (performance.now() - t0) / 1000 / GYA.life), L = 1 - a, w = GYA.w0 + a * GYA.w1, y = car.rotation.y, sy = Math.sin(y), cy = Math.cos(y), j = () => (Math.random() - 0.5) * 0.05 * GYA_K;
    if (L <= 0) { scene.remove(sp); sp.material.dispose(); return; }
    sp.scale.set(w, w * GYA.asp, 1);
    sp.position.set(car.position.x + sy * 0.3 * GYA_K + cy * off * side + j(), car.position.y + h + a * GYA.rise + j(), car.position.z + cy * 0.3 * GYA_K - sy * off * side + j());
    sp.material.opacity = Math.min(1, L * 2.2); requestAnimationFrame(tick);
  })();
}
// タイヤの鳴く音（峠を走るの squeal と同じ音：1500→1250Hz を 0.3 秒。続けて鳴らす時は 0.32 秒あける）。音はボタンを押した時に用意する
let actx = null, sqBusy = false;
function audioOn() { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; } }
function squeal() {
  if (!actx || sqBusy) return; sqBusy = true;
  try { const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime; o.type = 'sine'; o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(1250, t + 0.25);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g); g.connect(actx.destination); o.start(); o.stop(t + 0.3); } catch (e) { /* 鳴らせなくても走れる */ }
  setTimeout(() => { sqBusy = false; }, 320);
}

// ---- キックボード ----
// 2026-12-12「次はキックボードと自転車も作って」→「蹴った方が見てて楽しいと思うんだ」：
//   試しのページ（norimono_e/kick_ugoki.html）で、さくら 1 人の動きを見てもらってから、ここへ入れた（「うん、進めて」）。
//   Meshy には蹴る動きが無いので、子どもの骨をここで曲げて作る：両手はハンドル、左足は板、右足で地面を蹴る。
//   蹴っている間は、足を地面に止めておく（体だけが前へ進むので、足が地面で滑らない）。速さが出たら両足で板に乗って滑り、遅くなったらまた蹴る。着く前に足を下ろして止まる。
// 長さは、その子の脚の長さ L（脚の付け根から足首まで）に対する割合。
//   grip：ハンドルの握りの高さ（板の上から。脚の付け根の高さに対する割合）／kagami：体を前へ倒す角度（ふだん・蹴っている間に足す分）
//   osu：蹴っている間の加速（1 秒あたり）／hayasa：滑る速さの目安（走り 3.25 と同じくらい）／nobi：蹴る足を、うしろへ伸ばせる長さ／masatsu：滑っている間に落ちる速さ
//   kaeri：蹴った足を前へ戻す秒／ukase：戻す時の足の高さ／tomaru：止まる時の、速さの落とし方（いちばん弱い時）
//   deru：キックボードが出てくる秒／noru・oriru：乗る・降りる形に変える秒／matsu：乗ってから最初に蹴るまでの秒／nagasa・haba：ほかの子がよける時の、キックボードの長さ・幅の半分
const KICK = { grip: 1.2, kagami: [0.10, 0.10], osu: 6.5, hayasa: 3.2, nobi: 0.95, masatsu: 0.55, kaeri: 0.36, ukase: 0.16, tomaru: 1.2,
               deru: 0.3, noru: 0.3, oriru: 0.3, matsu: 0.25, nagasa: 0.75, haba: 0.22 };
const KICK_DT = 1 / 120;                               // 動きを決める細かさ（秒）
let kickTpl = null, KS = null;                         // キックボードのモデルと、その形（板の高さ・握りの位置など。大きさ 1 の時）
async function loadKick() {
  const bin = Uint8Array.from(atob(window.MACHI_NORIMONO_GLB.kick), ch => ch.charCodeAt(0)), o = (await new GLTFLoader().parseAsync(bin.buffer, '')).scene;
  o.rotation.y = Math.PI / 2;                          // 前（モデルの -x）を +z へ
  o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  const g = new THREE.Group(); g.add(o); g.updateMatrixWorld(true);
  const pts = []; o.traverse(m => { if (!m.isMesh) return; const a = m.geometry.attributes.position; for (let n = 0; n < a.count; n += 2) pts.push(new THREE.Vector3().fromBufferAttribute(a, n).applyMatrix4(m.matrixWorld)); });
  const bb = new THREE.Box3().setFromPoints(pts), H = bb.max.y - bb.min.y, len = bb.max.z - bb.min.z, avg = (a, f) => a.reduce((s, p) => s + f(p), 0) / a.length;
  const top = pts.filter(p => p.y > bb.max.y - 0.04 * H), mid = pts.filter(p => p.z > bb.min.z + 0.3 * len && p.z < bb.min.z + 0.6 * len), deck = Math.max(...mid.map(p => p.y));
  const stem = pts.filter(p => p.y > deck + 0.1 * H && p.y < deck + 0.3 * H);
  KS = { y0: bb.min.y, deck, deckW: Math.max(...mid.filter(p => p.y > deck - 0.03 * H).map(p => Math.abs(p.x))), stemZ: avg(stem, p => p.z),
         gx: Math.max(...top.map(p => Math.abs(p.x))), gy: avg(top, p => p.y), gz: avg(top, p => p.z) };
  return g;
}
const kwp = o => o.getWorldPosition(new THREE.Vector3());
const kqa = new THREE.Quaternion(), kqb = new THREE.Quaternion();
function kRot(bone, q) {                               // 骨を、世界の向きで q だけ回す
  bone.parent.getWorldQuaternion(kqa); bone.getWorldQuaternion(kqb);
  bone.quaternion.copy(kqa.invert().multiply(q.clone().multiply(kqb))); bone.updateMatrixWorld(true);
}
function kAim(bone, from, to) {                        // 骨のつけ根から見て from の方にある物が、to の方を向くように回す
  const o = kwp(bone), a = from.clone().sub(o).normalize(), b = to.clone().sub(o).normalize();
  if (a.lengthSq() < 1e-9 || b.lengthSq() < 1e-9) return; kRot(bone, new THREE.Quaternion().setFromUnitVectors(a, b));
}
function kIk(a, b, c, T, P) {                          // 2 本の骨を曲げて、先（c）を T に届かせる。ひじ・ひざは P の側へ出す
  const A = kwp(a), la = kwp(b).distanceTo(A), lb = kwp(c).distanceTo(kwp(b)), d = T.clone().sub(A);
  const dist = Math.min(Math.max(d.length(), 1e-3), (la + lb) * 0.999), dn = d.normalize();
  const p = P.clone().sub(A); p.addScaledVector(dn, -p.dot(dn)).normalize();
  const cA = Math.min(1, Math.max(-1, (la * la + dist * dist - lb * lb) / (2 * la * dist))), sA = Math.sqrt(1 - cA * cA);
  kAim(a, kwp(b), A.clone().addScaledVector(dn, la * cA).addScaledVector(p, la * sA));
  kAim(b, kwp(c), A.clone().addScaledVector(dn, dist));
}
// 乗る子の用意：止まっている動き（Idle）を自分で読む道具と、骨・長さを測る（その子の足の長さに合わせて、キックボードの大きさも決める）
//   Idle は AnimationMixer を使わず、毎こま、すべての骨に書き込む。AnimationMixer は前と同じ値になる骨（Idle で動かない首など）には書き込まないので、
//   ここで足した曲げが残って積み重なり、試しのページでは頭が前へ倒れきった
function kickPrep(K) {
  const m = K.model, clip = K.actions.Idle.getClip(), dur = clip.duration, B = n => m.getObjectByName(n);
  const tracks = clip.tracks.map(tr => { const [bn, prop] = tr.name.split('.'); const o = m.getObjectByName(bn); return o && o[prop] ? { o, prop, ip: tr.createInterpolant() } : null; }).filter(Boolean);
  const idle = t => { t = ((t % dur) + dur) % dur; for (const x of tracks) x.o[x.prop].fromArray(x.ip.evaluate(t)); };
  const b = { hips: B('Hips'), sp2: [B('Spine02'), B('Spine')].find(o => o && o.parent === B('Hips')) || B('Spine02'), /* 腰のすぐ上の骨。幼児の体は Spine02、小学生の体は Spine（骨の名前の並びが逆。2026-12-27）。前：B('Spine02') */ neck: B('neck'), skirt: ['SkirtFL', 'SkirtFR', 'SkirtB'].map(B),   // スカートの骨（ひなた・みお・りんのモデル）
    L: { up: B('LeftUpLeg'), lo: B('LeftLeg'), ft: B('LeftFoot'), toe: B('LeftToeBase'), arm: B('LeftArm'), fa: B('LeftForeArm'), hand: B('LeftHand') },
    R: { up: B('RightUpLeg'), lo: B('RightLeg'), ft: B('RightFoot'), toe: B('RightToeBase'), arm: B('RightArm'), fa: B('RightForeArm'), hand: B('RightHand') } };
  const bones = []; m.traverse(o => { if (o.isBone) bones.push(o); });
  // 測る：子どもの向きを 0 にして、立った時（Idle の最初）の骨の位置を、子どもの足もと（K.root）から見る
  const r0 = K.root.rotation.y, m0 = m.rotation.y; K.root.rotation.y = 0; m.rotation.y = 0; idle(0); K.root.updateMatrixWorld(true);
  const lp = o => K.root.worldToLocal(kwp(o)), hp = lp(b.hips);
  const L = lp(b.L.up).distanceTo(lp(b.L.lo)) + lp(b.L.lo).distanceTo(lp(b.L.ft));
  const C = { L, ankle: lp(b.L.ft).y, hipJ: lp(b.L.up).y, hipsY: hp.y, jointR: lp(b.R.up).sub(hp), toeL: lp(b.L.toe).sub(lp(b.L.ft)), toeR: lp(b.R.toe).sub(lp(b.R.ft)) };
  K.root.rotation.y = r0; m.rotation.y = m0;
  // キックボードの大きさ：握りの高さが、板の上から 脚の付け根の高さ × grip になるように
  const s = KICK.grip * C.hipJ / (KS.gy - KS.deck);
  const kb = { s, deckY: (KS.deck - KS.y0) * s, deckW: KS.deckW * s, stemZ: KS.stemZ * s, grip: new THREE.Vector3(KS.gx * s, (KS.gy - KS.y0) * s, KS.gz * s) };
  const footLen = C.toeL.length() * 1.5;
  C.stand = new THREE.Vector3(0.02 * L, kb.deckY + C.ankle, kb.stemZ - footLen - 0.06 * L);   // 板の足（左）：つま先が柱の少し手前
  C.kickX = -(kb.deckW + 0.16 * L);                                                         // 蹴る足（右）：板の右の地面
  C.plant = new THREE.Vector3(C.kickX, C.ankle, C.stand.z + 0.05 * L);                      // 蹴る足を地面に着く所
  C.deck = new THREE.Vector3(-kb.deckW * 0.45, kb.deckY + C.ankle, C.stand.z - C.toeL.length() * 1.25 - 0.04 * L);   // 滑る間、蹴る足を置く所（板の上の、前の足のすぐうしろ）
  return { idle, b, bones, C, kb };
}
// 動き（速さと、蹴る足の様子）を、KICK_DT 秒ずつ進める。z：道すじの上で進んだ長さ／Lr：道すじの長さ／at(s)：道すじの上の位置と向き
// 蹴る足の様子：ji（地面に着いて止まっている）→ osu（地面に着いたまま、体が前へ進む＝蹴っている）→ nukeru（うしろ上へ抜ける）
//   → modoru（前へ戻して、また踏み込む）か noru（板に乗せる）→ ita（板に乗って滑る）→ bureki（速さを落とす）→ oriru（地面へ下ろして止まる）
function kickSim(P, Lr, at) {
  const C = P.C, L = C.L, S = { t: 0, z: 0, v: 0, st: 'ji', u: 0, from: null, fromVz: 0, lockW: null, foot: C.plant.clone(), done: false, stopT: 0 };
  const smooth = x => x * x * (3 - 2 * x), herm = (p0, p1, m0, m1, x) => { const x2 = x * x, x3 = x2 * x; return (2 * x3 - 3 * x2 + 1) * p0 + (x3 - 2 * x2 + x) * m0 + (-2 * x3 + 3 * x2) * p1 + (x3 - x2) * m1; };
  const moveTo = (to, dur, lift, endVz) => { const x = Math.min(1, S.u / dur), f = S.from, e = smooth(x);   // 宙の足を to へ。地面に着く時は、着いた瞬間に地面に対して止まる速さ（うしろ向き）で着く
    return new THREE.Vector3(f.x + (to.x - f.x) * e, f.y + (to.y - f.y) * e + lift * Math.sin(Math.PI * x) * (1 - 0.3 * x), herm(f.z, to.z, S.fromVz * dur, endVz * dur, x)); };
  const toW = (v, q) => new THREE.Vector3(q.p.x + v.x * Math.cos(q.yaw) + v.z * Math.sin(q.yaw), 0, q.p.z - v.x * Math.sin(q.yaw) + v.z * Math.cos(q.yaw));
  const toL = (w, q) => { const dx = w.x - q.p.x, dz = w.z - q.p.z; return { x: dx * Math.cos(q.yaw) - dz * Math.sin(q.yaw), z: dx * Math.sin(q.yaw) + dz * Math.cos(q.yaw) }; };
  const plant = () => { S.st = 'osu'; S.u = 0; S.foot = C.plant.clone(); S.lockW = toW(S.foot, at(S.z)); };
  S.step = () => {
    const left = Lr - S.z, stopDist = S.v * S.v / (2 * KICK.tomaru * 2.2) + 0.4;
    S.u += KICK_DT; S.t += KICK_DT;
    if (S.st === 'ji') { if (!S.done && S.t > KICK.matsu && left > 0.05) plant(); }
    else if (S.st === 'osu') {                         // 蹴る：足は地面に止めたまま
      S.v = Math.min(KICK.hayasa * 1.15, S.v + KICK.osu * KICK_DT);
      const l = toL(S.lockW, at(S.z)); S.foot.x = l.x; S.foot.z = l.z;
      if (S.foot.z < C.stand.z - KICK.nobi * L * 0.62 || S.u > 0.42 || left < 0.6) { S.st = 'nukeru'; S.u = 0; S.from = S.foot.clone(); S.fromVz = -S.v; }
    } else if (S.st === 'bureki' || S.st === 'oriru') S.v = Math.max(0, S.v - Math.max(KICK.tomaru, S.v * S.v / (2 * Math.max(0.03, left))) * KICK_DT);   // 着く所でちょうど止まる
    else S.v = Math.max(0, S.v - KICK.masatsu * KICK_DT);
    if (S.st === 'nukeru') {                           // 蹴り終わり：足はうしろ上へ抜ける
      S.foot = moveTo(new THREE.Vector3(C.kickX * 1.05, C.ankle + 0.24 * L, S.from.z - 0.16 * L), 0.2, 0.04 * L, 0);
      if (S.u >= 0.2) { S.u = 0; S.from = S.foot.clone(); S.fromVz = 0; S.st = (S.v < KICK.hayasa * 0.95 && left > stopDist + 2.5) ? 'modoru' : 'noru'; }
    } else if (S.st === 'modoru') {                    // 次の蹴りへ：前へ振り出して踏み込む
      S.foot = moveTo(C.plant, KICK.kaeri, KICK.ukase * L, -S.v);
      if (S.u >= KICK.kaeri) plant();
    } else if (S.st === 'noru') {                      // 板に乗せる
      S.foot = moveTo(C.deck, 0.32, 0.06 * L, 0);
      if (S.u >= 0.32) { S.st = 'ita'; S.u = 0; }
    } else if (S.st === 'ita') {                       // 両足で板に乗って滑る
      S.foot = C.deck.clone();
      if (left <= stopDist) { S.st = 'bureki'; S.u = 0; }
      else if (S.v < KICK.hayasa * 0.72 && S.u > 0.3 && left > stopDist + 2) { S.st = 'modoru'; S.u = 0; S.from = S.foot.clone(); S.fromVz = 0; }
    } else if (S.st === 'bureki') {                    // 止まる：速さを落とし、止まる少し前に足を地面へ下ろす
      S.foot = C.deck.clone();
      if (S.v < 0.45 || left < 0.25) { S.st = 'oriru'; S.u = 0; S.from = S.foot.clone(); S.fromVz = 0; }
    } else if (S.st === 'oriru') {
      S.foot = moveTo(C.plant, 0.3, 0.05 * L, -S.v);
      if (S.u >= 0.3) { S.v = 0; S.z = Lr; S.st = 'ji'; S.u = 0; S.done = true; S.foot = C.plant.clone(); }
    }
    if (S.done) S.stopT += KICK_DT;
    S.z = Math.min(Lr, S.z + S.v * KICK_DT);
  };
  return S;
}
// 乗っている形にする（いまの Idle の形の上に、腰・体の傾き・脚・腕を決める）
function kickPose(K, P, S, st, dt) {
  const { b, C, kb } = P, L = C.L, root = K.root, X = new THREE.Vector3(1, 0, 0), Yax = new THREE.Vector3(0, 1, 0), W = v => root.localToWorld(v.clone());
  root.updateMatrixWorld(true);
  // 腰の高さ：板の足のひざを少し曲げた高さ。蹴る足が地面へ届かない時は、届く所まで下げる（板の足のひざが深く曲がる）
  const hipsX = C.stand.x - 0.04 * L, hipsZ = C.stand.z - 0.1 * L, off = C.hipsY - C.hipJ, f = S.foot, jr = C.jointR, r = 0.975 * L;
  let want = C.stand.y + 0.9 * L + off; const dx = f.x - (hipsX + jr.x), dz = f.z - (hipsZ + jr.z);
  want = Math.min(want, dx * dx + dz * dz < r * r ? f.y + Math.sqrt(r * r - dx * dx - dz * dz) - jr.y : f.y - jr.y);
  st.hipY = st.hipY === undefined || want < st.hipY ? want : st.hipY + (want - st.hipY) * Math.min(1, dt * 10);
  b.hips.position.copy(b.hips.parent.worldToLocal(root.localToWorld(new THREE.Vector3(hipsX, st.hipY, hipsZ)))); b.hips.updateMatrixWorld(true);
  // 体を前へ倒し（蹴っている間は深く）、蹴る足の側へ少しひねる。顔は前へ向けたまま
  const lw = KICK.kagami[0] + (S.st === 'osu' ? KICK.kagami[1] : 0) + Math.min(0.06, S.v * 0.015);
  st.lean = st.lean === undefined ? lw : st.lean + (lw - st.lean) * Math.min(1, dt * 9);
  st.push = (st.push || 0) + ((S.st === 'osu' ? 1 : 0) - (st.push || 0)) * Math.min(1, dt * 10);
  const rq = root.getWorldQuaternion(new THREE.Quaternion()), ax = v => v.clone().applyQuaternion(rq);
  kRot(b.hips, new THREE.Quaternion().setFromAxisAngle(ax(X), st.lean * 0.6));
  kRot(b.hips, new THREE.Quaternion().setFromAxisAngle(Yax, -0.18 * st.push));
  kRot(b.sp2, new THREE.Quaternion().setFromAxisAngle(ax(X), st.lean * 0.4));
  kRot(b.neck, new THREE.Quaternion().setFromAxisAngle(ax(X), -st.lean * 0.7));
  // 脚：板の足は板の上、蹴る足は動きのとおり（ひざは前へ）
  const thigh = sd => kwp(b[sd].lo).sub(kwp(b[sd].up)).normalize(), d0L = thigh('L'), d0R = thigh('R');   // 曲げる前の、ももの向き（スカートを合わせる用）
  kIk(b.L.up, b.L.lo, b.L.ft, W(C.stand), W(new THREE.Vector3(C.stand.x + 0.1, C.stand.y + 0.4, C.stand.z + 1)));
  kIk(b.R.up, b.R.lo, b.R.ft, W(f), W(new THREE.Vector3(f.x - 0.15, f.y + 0.5, f.z + 1.2)));
  // スカート：ももが前・うしろへ出た分だけ、前のスカートはその側のももに、うしろのスカートは、よりうしろへ出たももに付いていかせる。
  //   スカートの骨を立った時のままにしておくと、前へ出たももがスカートを突き抜けて、白く見えた（試しのページで、ひなた・みおで確かめた）
  if (b.skirt[0] && b.skirt[1]) { const part = (q, k) => new THREE.Quaternion().slerp(q, k), qL = new THREE.Quaternion().setFromUnitVectors(d0L, thigh('L')), qR = new THREE.Quaternion().setFromUnitVectors(d0R, thigh('R'));
    kRot(b.skirt[0], part(qL, 0.85)); kRot(b.skirt[1], part(qR, 0.85));
    if (b.skirt[2]) kRot(b.skirt[2], part(root.worldToLocal(kwp(b.L.lo)).z < root.worldToLocal(kwp(b.R.lo)).z ? qL : qR, 0.7)); }
  // 足首：板の足は平ら。蹴る足は、地面か板にある間は平ら、宙にある間はつま先を少し下げる
  kAim(b.L.ft, kwp(b.L.toe), kwp(b.L.ft).add(ax(C.toeL)));
  const sole = (S.st === 'ita' || S.st === 'bureki') ? kb.deckY + C.ankle : C.ankle, air = Math.min(1, Math.max(0, (f.y - sole) / (0.12 * L)));
  kAim(b.R.ft, kwp(b.R.toe), kwp(b.R.ft).add(ax(C.toeR.clone().applyAxisAngle(X, 0.7 * air).applyAxisAngle(Yax, -0.15))));
  // 腕：両手でハンドルを握る（ひじは横・うしろへ）。手首は、指を前の下へ向ける（ハンドルを上からつかむ形）
  for (const [sd, sg] of [['L', 1], ['R', -1]]) {
    const a = b[sd]; kIk(a.arm, a.fa, a.hand, W(new THREE.Vector3(sg * kb.grip.x * 0.78, kb.grip.y - 0.02 * L, kb.grip.z - 0.03 * L)), kwp(a.arm).add(ax(new THREE.Vector3(sg * 0.6, -0.5, -0.6))));
    const cur = new THREE.Vector3(0, 1, 0).applyQuaternion(a.hand.getWorldQuaternion(new THREE.Quaternion()));
    kRot(a.hand, new THREE.Quaternion().setFromUnitVectors(cur, ax(new THREE.Vector3(-sg * 0.25, -0.75, 0.6).normalize())));
  }
}
// 2026-12-13「自転車OK,進めて」：試しのページ（norimono_e/jitensha_ugoki.html）で、さくら 1 人のこぐ動きを見てもらってから、ここへ入れた。
//   （その前に 2026-12-12「自転車を作って。もし、ダメだった場合は、自転車はマップの置物にするよ」）
//   Meshy にはこぐ動きが無いので、キックボードと同じく、子どもの骨をここで曲げて作る：サドルに座り、両手はハンドル、両足でペダルをこぐ。
//   止まっている間は左足を地面に着き、自転車を少し左へ傾ける。着く前にこぐのをやめて速さを落とし、左足を下ろして止まる。角では、曲がる側へ傾く。
//   自転車のモデル（norimono_glb/jitensha.glb）は、車輪もペダルもスタンドも 1 つの形にくっついているので、読み込む時に：
//     ・車輪の所の三角形だけを切り分けて、回せるようにする（位置と、ミントグリーンかどうかの色で見分ける）
//     ・元のペダル・クランク・下りたままのスタンドの三角形を外して、回るペダルを付け直す
//     ・ハンドルが約 11 度ねじれて作られているので、まっすぐに直す
//   glb のファイルそのものには手を入れていない。
// JM：自転車のモデルで測った数（前は -x、上は y、乗る子の左は +z。モデルを作り直したら測り直す）
//   y0：タイヤの下／fw・rw：前輪・後輪の中心（x, y。タイヤの外周に円を当てはめて測った）／r：タイヤの半径／rCut・zCut：車輪として切り分ける範囲（中心からの半径・横の幅の半分）
//   crank：ペダルの軸（x, y）／cl：クランクの長さ／pz：ペダルの真ん中の横の位置／saddle：座る所（x・サドルの上の高さ）
//   gripL・gripR：握りの真ん中（x, y, z。ねじれているので左右で x が違う）／bar：ハンドルを回す中心（x, z）／gripZ：まっすぐに直した後の、握りの横の位置／origin：乗っている子の足もとにする x
const JM = { y0: -0.678, fw: [-0.6061, -0.3312], rw: [0.6057, -0.3325], r: 0.3455, rCut: 0.3535, zCut: 0.055,
             crank: [0.092, -0.342], cl: 0.184, pz: 0.175, saddle: [0.38, 0.32], gripL: [-0.157, 0.59, 0.43], gripR: [-0.327, 0.58, -0.45], bar: [-0.242, -0.01], gripZ: 0.42, origin: 0.2 };
// JIT：こぐ動きの決めごと
//   hayasa：こいでいる時の速さ（走り 3.25・キックボード 3 前後より速く、タクシー 13 より遅く）／kasoku：こぎ出しの加速／bureki：止まる時の速さの落とし方
//   gear：ペダル 1 回転で車輪が何回転するか／a0：止まっている時のペダルの角度（右のペダルが前の上＝こぎ出す形）
//   hiza：ペダルがいちばん下の時の、脚の伸び具合（脚の長さに対して。これで自転車の大きさを決める）／sit：サドルの上から脚の付け根までの高さ（脚の長さに対して）
//   kagami：体を前へ倒す角度のいちばん小さい値（手がハンドルに届くまで、ここから深くする）／yure：こぐたびに腰が左右へゆれる角度
//   matsu：乗ってからこぎ出すまでの秒／ageru：左足を地面からペダルへ上げる秒／orosu：止まる時に左足を地面へ下ろす秒／katamuki：左足を着いている間、自転車を左へ傾ける角度
//   magari・magariMax：角で曲がる側へ傾ける強さと、そのいちばん大きい角度
//   deru：自転車が出てくる秒／noru・oriru：乗る・降りる形に変える秒／nagasa・haba：ほかの子がよける時の、自転車の長さ・幅の半分
const JIT = { hayasa: 4.4, kasoku: 4.5, bureki: 4, gear: 3, a0: 1.0, hiza: 0.94, sit: 0.12, kagami: 0.2, yure: 0.05, matsu: 0.2, ageru: 0.35, orosu: 0.3, katamuki: 0.15,
              magari: 0.017, magariMax: 0.28, deru: 0.3, noru: 0.35, oriru: 0.35, nagasa: 1.15, haba: 0.25 };
let jit = null;                                        // 自転車（1 台を使い回す）：{ holder, set(z, a, s) }
const jsm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
async function loadJit() {
  const bin = Uint8Array.from(atob(window.MACHI_NORIMONO_GLB.jitensha), ch => ch.charCodeAt(0)), src = (await new GLTFLoader().parseAsync(bin.buffer, '')).scene;
  let mesh = null; src.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
  const g0 = mesh.geometry, pos = g0.attributes.position, idx = g0.index.array;
  const P3 = n => [pos.getX(n), pos.getY(n), pos.getZ(n)], d = (q, c) => Math.hypot(q[0] - c[0], q[1] - c[1]);
  // 色でも見分ける：車体はミントグリーン、タイヤ・リム・スポーク・クランクは黒か灰色。位置だけで分けると、車輪のすぐ横を通る車体の棒（チェーンステー）が車輪といっしょに回った
  const img = mesh.material.map.image, cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const c2 = cv.getContext('2d', { willReadFrequently: true }); c2.drawImage(img, 0, 0); const px = c2.getImageData(0, 0, cv.width, cv.height).data, uv = g0.attributes.uv;
  const mintAt = (u, v) => { const n = (Math.min(cv.height - 1, Math.max(0, Math.floor(v * cv.height))) * cv.width + Math.min(cv.width - 1, Math.max(0, Math.floor(u * cv.width)))) * 4, r = px[n], g = px[n + 1], b = px[n + 2];
    return g > 120 && g >= r + 12 && g >= b - 6 && b >= r; };
  const mint = (a, b, c) => { const U = [a, b, c].map(n => [uv.getX(n), uv.getY(n)]), m = [(U[0][0] + U[1][0] + U[2][0]) / 3, (U[0][1] + U[1][1] + U[2][1]) / 3]; let n = mintAt(m[0], m[1]) ? 1 : 0;
    for (const p of U) if (mintAt(m[0] + (p[0] - m[0]) * 0.6, m[1] + (p[1] - m[1]) * 0.6)) n++; return n >= 2; };
  // 外す所：ペダルとクランク（軸のまわりで、車体より横に出ている所）・スタンド（軸のうしろ下の、左に出ている棒）・左のクランクの根もと（車体のすぐ横、軸の下）
  //   右はチェーンカバー（ミントグリーン）がクランクのすぐ内側にあるので、カバーは残す（色で見分ける）
  const kill = q => ((q[2] > 0.085 || q[2] < -0.1) && d(q, JM.crank) < 0.27) || (q[1] < -0.55 && q[2] > 0.1 && q[0] > 0 && q[0] < 0.35 && d(q, JM.rw) > JM.rCut)
    || (q[2] > 0.045 && q[0] > -0.02 && q[0] < 0.2 && q[1] < -0.385 && q[1] > -0.62);
  const killR = q => q[2] < -0.07 && d(q, JM.crank) < 0.27;   // 右のクランクの根もと（ミントグリーンでない三角形だけ外す）
  // 車輪の範囲：タイヤと軸のまわりは幅いっぱい、その間（スポーク）は細く（すぐ横をチェーンと車体の棒が通る）
  const inW = (q, c) => { const r = d(q, c); return r <= JM.rCut && Math.abs(q[2]) <= (r < 0.07 || r > 0.27 ? JM.zCut : 0.04); };
  const part = { body: [], fw: [], rw: [] };
  for (let t = 0; t < idx.length; t += 3) { const q = [P3(idx[t]), P3(idx[t + 1]), P3(idx[t + 2])], mt = mint(idx[t], idx[t + 1], idx[t + 2]);
    if (q.some(kill) || (!mt && q.some(killR))) continue;
    (!mt && q.every(v => inW(v, JM.fw)) ? part.fw : !mt && q.every(v => inW(v, JM.rw)) ? part.rw : part.body).push(idx[t], idx[t + 1], idx[t + 2]); }
  // ハンドルをまっすぐに：握りの高さから上の点を、ハンドルの中心のまわりに回す（左右の握りの前後がそろう角度。下へ行くほど回す量を減らして、柱となめらかにつなぐ）
  const th = Math.atan2(JM.gripL[0] - JM.gripR[0], JM.gripL[2] - JM.gripR[2]);
  for (let n = 0; n < pos.count; n++) { const [x, y, z] = P3(n), w = jsm(0.42, 0.52, y) * jsm(-0.42, -0.38, x); if (w <= 0) continue;
    const a = th * w, dx = x - JM.bar[0], dz = z - JM.bar[1]; pos.setXYZ(n, JM.bar[0] + dx * Math.cos(a) - dz * Math.sin(a), y, JM.bar[1] + dx * Math.sin(a) + dz * Math.cos(a)); }
  pos.needsUpdate = true;
  const mk = ix => { const g = new THREE.BufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(ix);
    const m = new THREE.Mesh(g, mesh.material); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; return m; };
  const model = new THREE.Group(); model.rotation.y = Math.PI / 2; model.position.set(0, -JM.y0, JM.origin);   // 前（-x）を +z へ。タイヤの下を高さ 0 に、origin を足もとに
  model.add(mk(part.body));
  const wheel = (ix, c) => { const pv = new THREE.Group(); pv.position.set(c[0], c[1], 0); const m = mk(ix); m.position.set(-c[0], -c[1], 0); pv.add(m); model.add(pv); return pv; };
  const fw = wheel(part.fw, JM.fw), rw = wheel(part.rw, JM.rw);
  // 回るペダル：軸・クランク 2 本・ペダル 2 枚（ペダルは、いつも水平になるよう逆に回す）
  const iron = new THREE.MeshStandardMaterial({ color: '#8f959c', metalness: 0.5, roughness: 0.45 }), kuro = new THREE.MeshStandardMaterial({ color: '#26282c', roughness: 0.8 }), daidai = new THREE.MeshStandardMaterial({ color: '#f08a24', roughness: 0.6 });
  const crank = new THREE.Group(); crank.position.set(JM.crank[0], JM.crank[1], 0); model.add(crank);
  const sh = o => { o.castShadow = true; return o; };
  const axle = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.25, 12), iron)); axle.rotation.x = Math.PI / 2; crank.add(axle);
  const peds = [];
  for (const sg of [1, -1]) {                            // sg ＝ 1：左、-1：右
    const arm = sh(new THREE.Mesh(new THREE.BoxGeometry(0.034, JM.cl + 0.03, 0.02), iron)); arm.position.set(0, -sg * JM.cl / 2, sg * 0.112); crank.add(arm);
    const ped = new THREE.Group(); ped.position.set(0, -sg * JM.cl, sg * JM.pz); crank.add(ped); peds.push(ped);
    ped.add(sh(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.032, 0.1), kuro)));
    for (const e of [1, -1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.02, 0.07), daidai); r.position.x = e * 0.066; ped.add(r); }
  }
  const holder = new THREE.Group(); holder.add(model);
  // set(z, a, s)：進んだ長さ z とペダルの角度 a に合わせて、車輪とペダルを回す（s：自転車の大きさ）
  return { holder, set(z, a, s) { fw.rotation.z = rw.rotation.z = z / (JM.r * s); crank.rotation.z = a; peds.forEach(p => { p.rotation.z = -a; }); } };
}
// 乗る子の用意：骨・長さ（キックボードと同じ道具で測る）と、その子の脚の長さに合わせた自転車の大きさ・座る所・握りの位置、体を倒す角度
function jitPrep(K) {
  const P = kickPrep(K), C = P.C, L = C.L; C.jx = Math.abs(C.jointR.x); C.toe = C.toeL.length();
  // 自転車の大きさ：ペダルがいちばん下の時に、脚が hiza まで伸びる大きさ（脚の付け根はサドルの少し上、足首はペダルの上）
  const legAt = s => { const hy = (JM.saddle[1] - JM.y0) * s + JIT.sit * L, hz = (JM.origin - JM.saddle[0]) * s, ay = (JM.crank[1] - JM.cl - JM.y0 + 0.016) * s + C.ankle, az = (JM.origin - JM.crank[0]) * s - C.toe * 0.55;
    return Math.hypot(hy - ay, hz - az, JM.pz * s - C.jx); };
  let lo = 0.2, hi = 0.9; for (let n = 0; n < 30; n++) { const md = (lo + hi) / 2; legAt(md) < JIT.hiza * L ? lo = md : hi = md; }
  const s = (lo + hi) / 2;
  P.bk = { s, seatY: (JM.saddle[1] - JM.y0) * s + JIT.sit * L, seatZ: (JM.origin - JM.saddle[0]) * s,
    grip: new THREE.Vector3(JM.gripZ * s, (JM.gripL[1] + JM.gripR[1]) / 2 * s - JM.y0 * s, (JM.origin - JM.bar[0]) * s) };
  // 体を倒す角度：手がハンドルに届くまで深くする（子どもの向きを 0 にして確かめ、終わったら骨を Idle の形に戻す）
  const m0 = K.model.rotation.y, z0 = K.root.rotation.z; K.model.rotation.y = 0; K.root.rotation.z = 0; const B0 = jitSim(1, s);
  for (let ln = JIT.kagami; ln <= 0.9; ln += 0.03) { P.lean = ln; P.idle(0); if (jitPose(K, P, B0, 0) < 0.004) break; }
  P.idle(0); K.model.rotation.y = m0; K.root.rotation.z = z0;
  return P;
}
// 動き（速さ・ペダルの角度・左足の様子）を、KICK_DT 秒ずつ進める。Lr：道すじの長さ／s：自転車の大きさ
// 様子：matsu（止まっている。左足は地面）→ kogu（こぐ。左足をペダルへ上げる）→ nagasu（こぐのをやめて、ペダルを水平にして速さを落とす）→ ashi（止まる少し前に、左足を地面へ下ろす）→ matsu
// g：左足が地面にどれだけ着いているか（0＝ペダルの上、1＝地面）／kogi：こいでいる度合い（腰のゆれに使う）
function jitSim(Lr, s) {
  const B = { t: 0, z: 0, v: 0, a: JIT.a0, st: 'matsu', g: 1, kogi: 0, done: false, stopT: 0 }, DT = KICK_DT, rate = v => v / (JM.r * s * JIT.gear);
  B.step = () => {
    const left = Lr - B.z; B.t += DT;
    if (B.st === 'matsu') { if (!B.done && B.t > JIT.matsu) B.st = 'kogu'; }
    else if (B.st === 'kogu') {
      B.v = Math.min(JIT.hayasa, B.v + JIT.kasoku * DT); B.a += rate(B.v) * DT; B.g = Math.max(0, B.g - DT / JIT.ageru);
      if (left <= B.v * B.v / (2 * JIT.bureki) + 0.3) B.st = 'nagasu';
    } else {                                             // nagasu・ashi：着く所でちょうど止まるように速さを落とす。ペダルは、次に水平になる所まで回して止める
      if (left > 0.004) B.v = Math.max(0.25, B.v - Math.max(0.2, B.v * B.v / (2 * left)) * DT); else { B.v = 0; B.z = Lr; }
      const tgt = Math.ceil((B.a - Math.PI / 2) / Math.PI - 1e-6) * Math.PI + Math.PI / 2; B.a = Math.min(tgt, B.a + Math.max(2.5, rate(B.v)) * DT);
      if (B.st === 'nagasu' && (B.v < 0.8 || left < 0.3)) B.st = 'ashi';
      if (B.st === 'ashi') { B.g = Math.min(1, B.g + DT / JIT.orosu); if (B.v === 0 && B.g >= 1) { B.st = 'matsu'; B.done = true; } }
    }
    if (B.done) B.stopT += DT;
    B.z = Math.min(Lr, B.z + B.v * DT);
    B.kogi += ((B.st === 'kogu' ? 1 : 0) - B.kogi) * Math.min(1, DT * 6);
  };
  return B;
}
// 乗っている形にする（いまの Idle の形の上に、腰・体の傾き・脚・腕を決める）。roll：自転車の傾き（K.root.rotation.z に入れてある値）→ 手が握りに届かなかった長さ
function jitPose(K, P, B, roll) {
  const { b, C, bk } = P, L = C.L, s = bk.s, root = K.root, V = (x, y, z) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), Z = V(0, 0, 1);
  root.updateMatrixWorld(true);
  const W = v => root.localToWorld(v.clone()), rq = root.getWorldQuaternion(new THREE.Quaternion()), ax = v => v.clone().applyQuaternion(rq);
  const turn = (bone, axis, ang) => kRot(bone, new THREE.Quaternion().setFromAxisAngle(ax(axis), ang));
  // 腰：サドルの上。こいでいる間は、踏みこむ足の側へ少し下がる（左右にゆれる）
  b.hips.position.copy(b.hips.parent.worldToLocal(W(V(0, bk.seatY + C.hipsY - C.hipJ, bk.seatZ)))); b.hips.updateMatrixWorld(true);
  turn(b.hips, X, P.lean * 0.5); turn(b.hips, Z, -Math.sin(B.a) * JIT.yure * B.kogi);
  turn(b.sp2, X, P.lean * 0.5); turn(b.sp2, Z, Math.sin(B.a) * JIT.yure * 0.6 * B.kogi);   // 上の体は、腰と逆へ少し戻す（頭はゆらさない）
  turn(b.neck, X, -P.lean * 0.8);                        // 顔は前へ向けたまま
  // 脚：足首をペダルの上へ。左足は、止まっている間は地面へ（つま先立ち）
  const thigh = sd => kwp(b[sd].lo).sub(kwp(b[sd].up)).normalize(), d0L = thigh('L'), d0R = thigh('R');   // 曲げる前の、ももの向き（スカートを合わせる用）
  const ped = (a, sg) => V(sg * JM.pz * s, (JM.crank[1] - JM.cl * Math.cos(a) - JM.y0 + 0.016) * s + C.ankle, (JM.origin - JM.crank[0] - JM.cl * Math.sin(a)) * s - C.toe * 0.55);
  const g = jsm(0, 1, B.g), pL = ped(B.a, 1), pR = ped(B.a + Math.PI, -1);
  // 地面の足の置き場（傾く前の向きで決めて、傾いた自転車から見た位置に直す）
  const gnd = V(JM.pz * s + 0.07 + 0.1 * L, C.ankle * 0.85 + C.toe * 0.5, bk.seatZ + 0.22 * L).applyAxisAngle(Z, -roll);
  const fL = pL.clone().lerp(gnd, g); fL.y += Math.sin(Math.PI * g) * 0.05 * L; fL.x += Math.sin(Math.PI * g) * 0.04 * L;
  kIk(b.L.up, b.L.lo, b.L.ft, W(fL), W(V(fL.x + 0.25 * L, fL.y + 0.4, fL.z + 1.2)));
  kIk(b.R.up, b.R.lo, b.R.ft, W(pR), W(V(pR.x - 0.25 * L, pR.y + 0.4, pR.z + 1.2)));
  // 足首：ペダルの上では、つま先を少し下げる。地面の足は、つま先立ち
  kAim(b.L.ft, kwp(b.L.toe), kwp(b.L.ft).add(ax(C.toeL.clone().applyAxisAngle(X, 0.15 + 0.4 * g))));
  kAim(b.R.ft, kwp(b.R.toe), kwp(b.R.ft).add(ax(C.toeR.clone().applyAxisAngle(X, 0.15))));
  // スカート（ひなた・みお・りん）：ももが前へ上がった分だけ、前のスカートはその側のももに、うしろのスカートは低いほうのももに付いていかせる
  if (b.skirt[0] && b.skirt[1]) { const part = (q, k) => new THREE.Quaternion().slerp(q, k), qL = new THREE.Quaternion().setFromUnitVectors(d0L, thigh('L')), qR = new THREE.Quaternion().setFromUnitVectors(d0R, thigh('R'));
    kRot(b.skirt[0], part(qL, 0.85)); kRot(b.skirt[1], part(qR, 0.85));
    if (b.skirt[2]) kRot(b.skirt[2], part(kwp(b.L.lo).y < kwp(b.R.lo).y ? qL : qR, 0.35)); }
  // 腕：両手で握りをつかむ（手首は、握りの少し上・うしろ。ひじは外・下へ）。指は前の下へ向ける
  let ude = 0;
  for (const [sd, sg] of [['L', 1], ['R', -1]]) {
    const a = b[sd], T = W(V(sg * bk.grip.x, bk.grip.y + 0.07 * L, bk.grip.z - 0.07 * L)); kIk(a.arm, a.fa, a.hand, T, kwp(a.arm).add(ax(V(sg * 0.7, -0.6, -0.3))));
    ude = Math.max(ude, kwp(a.hand).distanceTo(T));
    const cur = V(0, 1, 0).applyQuaternion(a.hand.getWorldQuaternion(new THREE.Quaternion()));
    kRot(a.hand, new THREE.Quaternion().setFromUnitVectors(cur, ax(V(-sg * 0.2, -0.7, 0.65).normalize())));
  }
  return ude;
}
// ---- 盤で走らせる ----
//   街の描く所が、毎こま K.mixer.update(dt) を呼ぶ。乗っている間はそれを差し替えて、位置と形をここで決める（試しのページと同じ）
let tpl = null, yomi = null;
const yomu = () => yomi ||= (async () => { tpl = await loadTaxi(); kickTpl = await loadKick(); jit = await loadJit(); })();
const easeBack = x => { const c = 1.6; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; }, sa = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const oku1 = (root, q) => { root.position.copy(q.p); root.rotation.set(-q.pitch, q.yaw, 0, 'YXZ'); };   // 坂では、乗り物ごと傾ける
// 道の曲がり具合から、タクシーのドリフト（頭を内へ振る角度）と速さを決めておく。at は曲がった道なので、角を探す代わりに、前後 1 の長さで向きがどれだけ変わるかを見る
function taxiRoute(R) {
  const d = 0.1, n = Math.max(2, Math.ceil(R.L / d)), P = Array.from({ length: n + 1 }, (_, i) => { const s = R.L * i / n; return { s, m: sa(R.at(s + 1).yaw, R.at(s - 1).yaw) }; });
  P.forEach((q, i) => { let a = 0, w = 0; for (let j = Math.max(0, i - 14); j <= Math.min(n, i + 6); j++) { a += P[j].m; w++; } q.slip = clamp(a / w * 0.75, -0.62, 0.62);
    q.v = Math.max(1.5, Math.min(TAXI.speed * (1 - 0.45 * Math.min(1, Math.abs(q.slip) / 0.5)), Math.sqrt(2 * TAXI.kasoku * q.s) + 1.5, Math.sqrt(2 * TAXI.kasoku * (R.L - q.s)) + 1.5)); });
  let t = 0; P.forEach((q, i) => { if (i) t += (q.s - P[i - 1].s) / ((q.v + P[i - 1].v) / 2); q.t = t; }); return { P, T: t };
}
// opt.ima(s, v)：いま居る所と速さ（盤の側が、カメラの向き・ほかの子のよけに使う）／opt.yame()：true を返したら、すぐ終わる（街を隠した時）
function hashiru(kind, K, R, opt = {}) {
  const root = K.root, real = K.mixer, haji = K.model ? K.model.rotation.y : 0; K.noru = kind; const okuru = opt.ima || (() => {});
  let katazuke = () => {}, sumu;
  const owari = new Promise(ok => { sumu = ok; }).then(() => { clearInterval(ban); K.mixer = real; katazuke(); const y = root.rotation.y; root.rotation.set(0, 0, 0, 'XYZ'); root.scale.setScalar(1); if (K.model) { K.model.rotation.y = kind === 'taxi' ? haji : y; K.model.visible = true; } K.noru = null; });
  const ban = setInterval(() => { if (opt.yame && opt.yame()) sumu(); }, 250);
  if (kind === 'taxi') {
    const car = newCar(), Q = taxiRoute(R), KURU = 0.7, NORI = 0.45, ORI = 0.45, SARU = 0.7, kid = root.children.filter(o => o !== K.tag); let T = 0, i = 0, kado = false, gyaT = -9; oku.add(car); car.userData.fade(0);
    const kage = K.kage.clone(); kage.scale.set(0.75, 1, 1.35); kage.position.y = 0.02; kage.quaternion.identity(); car.add(kage);
    const base = root.position.clone(), end = R.at(R.L).p.clone(), miseru = k => { kid.forEach(o => { o.visible = k > 0.01; }); if (K.model) K.model.scale.setScalar(ms0 * Math.max(0.001, k)); }, ms0 = K.model ? K.model.scale.x : 1;
    const oku2 = (q, slip) => { oku1(car, q); car.rotation.y += slip; };
    katazuke = () => { oku.remove(car); miseru(1); };
    K.mixer = { update(dt) { T += dt; if (real) real.update(dt); const t1 = KURU, t2 = t1 + NORI, t3 = t2 + Q.T, t4 = t3 + ORI, t5 = t4 + SARU;
      if (T < t1) { const x = T / t1, e = 1 - (1 - x) ** 2.4, q = R.at(-(1 - e) * 4); oku2(q, 0); car.userData.fade(Math.min(1, x * 3)); okuru(-(1 - e) * 4, 5); }          // うしろから来て、横に停まる
      else if (T < t2) { oku2(R.at(0), 0); car.userData.fade(1); const x = (T - t1) / NORI; miseru(1 - x); root.position.lerpVectors(base, R.at(0).p, x * x); okuru(0, 0); }                                                     // 乗る（小さくして消す）
      else if (T < t3) { miseru(0); const t = T - t2; while (i < Q.P.length - 2 && Q.P[i + 1].t < t) i++; const a = Q.P[i], b = Q.P[i + 1], u = clamp((t - a.t) / Math.max(1e-6, b.t - a.t), 0, 1), s = a.s + (b.s - a.s) * u, sl = a.slip + (b.slip - a.slip) * u;
        oku2(R.at(s), sl); root.position.copy(car.position); okuru(s, a.v);
        if (Math.abs(sl) > 0.3 && T - gyaT > (kado ? 0.8 : 0.3)) { gyaSpawn(oku, car); gyaT = T; kado = true; } if (Math.abs(sl) < 0.12) kado = false; if (Math.abs(sl) > 0.22) squeal(); }
      else if (T < t4) { oku2(R.at(R.L), 0); const x = Math.min(1, (T - t3) / ORI); root.position.lerpVectors(end, opt.tsuku || end, Math.min(1, x * 2.2)); miseru(easeBack(x)); okuru(R.L, 0); }                              // 降りる
      else if (T < t5) { miseru(1); root.position.copy(opt.tsuku || end); const x = (T - t4) / SARU; oku2(R.at(R.L + x * x * 4), 0); car.userData.fade(1 - Math.max(0, (x - 0.35) / 0.65)); okuru(R.L + x * x * 4, 4); }   // 走り去る
      else sumu(); } };
    return owari;
  }
  // キックボード・自転車：止まっている形と、乗っている形を混ぜて、乗り降りする
  const ji = kind === 'jitensha', P = ji ? jitPrep(K) : kickPrep(K), J = ji ? JIT : KICK, moto = J.hayasa; J.hayasa = clamp(R.L / (ji ? 4.6 : 3.6), moto, moto * (ji ? 1.9 : 1.5));   // 遠い時は速くして、待たせない
  const size = ji ? P.bk.s : P.kb.s, B = ji ? jitSim(R.L, P.bk.s) : kickSim(P, R.L, R.at), st = {}, T0 = 0.1 + J.noru; let holder;
  if (ji) { holder = jit.holder; jit.set(0, JIT.a0, P.bk.s); } else { const board = kickTpl.clone(); board.position.y = -KS.y0; holder = new THREE.Group(); holder.add(board); }
  holder.scale.setScalar(0.001); root.add(holder);
  katazuke = () => { J.hayasa = moto; root.remove(holder); };
  const snapQ = P.bones.map(() => new THREE.Quaternion()), snapH = new THREE.Vector3(), yaw0 = R.at(0).yaw; let T = 0, acc = 0, endT = null, roll = -JIT.katamuki;
  K.mixer = { update(dt) {
    T += dt; if (T >= T0) { acc += dt; while (acc >= KICK_DT) { B.step(); acc -= KICK_DT; } }
    const q = R.at(B.z); oku1(root, q); okuru(B.z, B.v); if (B.done && B.stopT > 0.15 && endT === null) endT = T;
    const wIn = clamp((T - 0.1) / J.noru, 0, 1), wOut = endT === null ? 1 : Math.max(0, 1 - (T - endT) / J.oriru), w = Math.min(wIn, wOut);
    const sIn = easeBack(Math.min(1, T / J.deru)), sOut = endT === null ? 1 : Math.max(0, 1 - Math.max(0, T - endT - J.oriru * 0.6) / 0.25); holder.scale.setScalar(Math.max(0.001, Math.min(sIn, sOut) * size));
    K.model.rotation.y = endT === null ? sa(haji, yaw0) * (1 - wIn) : 0;
    if (ji) { const dq = sa(R.at(B.z + 0.3).yaw, R.at(B.z - 0.3).yaw) / 2, want = -JIT.katamuki * jsm(0, 1, B.g) - clamp(JIT.magari * Math.min(moto * moto, B.v * B.v) * dq / 0.3, -JIT.magariMax, JIT.magariMax); roll += (want - roll) * Math.min(1, dt * 9); root.rotation.z = roll * w; }
    P.idle(T); if (ji) jit.set(B.z, B.a, P.bk.s); root.updateMatrixWorld(true);
    if (w > 0) { if (w < 1) { P.bones.forEach((bn, n) => snapQ[n].copy(bn.quaternion)); snapH.copy(P.b.hips.position); }
      if (ji) jitPose(K, P, B, root.rotation.z); else kickPose(K, P, B, st, dt);
      if (w < 1) { P.bones.forEach((bn, n) => bn.quaternion.copy(snapQ[n].clone().slerp(bn.quaternion, w))); P.b.hips.position.lerpVectors(snapH, P.b.hips.position, w); } }
    if (endT !== null && T - endT > J.oriru + 0.3) sumu(); } };
  return owari;
}
return { yomu, hashiru, audioOn, aru: () => !!(tpl && kickTpl && jit), TAXI, KICK, JIT, oto: () => actx };
};
