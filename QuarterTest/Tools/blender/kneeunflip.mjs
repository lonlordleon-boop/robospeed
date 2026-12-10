// 歩きのがたつきを直す。glb の動きの数字だけを書き換える（形・重み・絵・骨・ほかの動きはそのまま）。3 つの直しを選んでかける：
// 1) ひざの逆折れ（いつもかける）：ひざが逆向き（前へ「く」の字）に折れているコマを、正しい向き（後ろへ折れる）に直す。
//    園児期の歩きは、足の裏を床に合わせる直し（clipalign.py）で、脚がほぼ伸びたコマのひざを逆向きに曲げていた（真横から見ないと分からない。正面からは同じに見える）。
//    → 股関節と足首の位置・足の向きはそのまま、ひざだけを「股関節と足首を結ぶ線」の反対側へ写す（太もも・すねの長さも同じ）。
//    ※ 逆折れは「止まった姿勢からの蝶番の角度の＋−」で見ている。止まった姿勢で脚の骨がまっすぐな子（園児期の秀才・お嬢）にしか使えない。
//      元気・わんぱく（ひざの骨が前へ 2〜3cm 出ている）・ギャル（後ろへ 4cm）は、まっすぐより伸びただけのコマまで逆折れと数えて、正しいひざを逆に折ってしまう。
//      → knee=keep を付けて、ひざの向きには触らない（2026-12-05）。
// 2) hips=smooth：腰の高さの道すじ（1 コマで 1.5〜2cm 上下する段がある）を輪としてならす（となりのコマと 1:2:1 で混ぜるのを PASSES 回。上下の弾みの形は残す）。足首の位置・足の向きはそのまま、ひざの曲げで合わせる。
//    脚が今より伸びる側へは、伸びきる手前（股関節〜足首が脚の長さの REACH 倍）までしか上げない。
// 3) seam=retime：最後のコマが最初のコマと同じ姿勢に書き換えてあり、最後の 1 コマで 2 コマ分動いてから 1 コマ止まっていた（1 周ごとにカクッ）。
//    時刻を 0 から始め、最後の区間だけ 2 コマ分の長さにする（1 周の長さは同じ。姿勢は変えない）。
// スカートの骨（SkirtFL・SkirtFR・SkirtB）は、ももの角度が変わったコマだけ決め直す：
//   skirt=delta KF KB … 前の骨は自分の側のももが動いた角度 × KF、後ろの骨は左右のももが動いた角度の合計 × KB だけ回す（お嬢。clipalign.py と同じ決め方）
//   skirt=drive KF KB … 前の骨は max(0, KF ×（ももの前への角度 − すき間の角度）)、後ろの骨は min(腰の傾き, KB ×（後ろへ振った方のもも ＋ すき間の角度）)（秀才。skirtdrive.py と同じ決め方。
//                        すき間の角度は、直していないコマ（前）・直す前のコマ（後ろ）から求める）
// 使い方: node kneeunflip.mjs in.glb out.glb Walk [knee=keep] [skirt=delta|drive KF KB] [hips=smooth[,REACH 0.985[,PASSES 2]]] [seam=retime]
import fs from 'fs';
const argv = process.argv.slice(2); const [src, dst, clip] = argv; const opt = argv.slice(3);
const si = opt.findIndex(o => o.startsWith('skirt=')); const skirtMode = si >= 0 ? opt[si] : null; const KF = si >= 0 ? parseFloat(opt[si + 1]) : 0, KB = si >= 0 ? parseFloat(opt[si + 2]) : 0;
const hipsOpt = opt.find(o => o.startsWith('hips=smooth')); const REACH = hipsOpt && hipsOpt.split(',')[1] ? parseFloat(hipsOpt.split(',')[1]) : 0.985; const PASSES = hipsOpt && hipsOpt.split(',')[2] ? parseInt(hipsOpt.split(',')[2]) : 2; const retime = opt.includes('seam=retime');
const buf = fs.readFileSync(src); const jl = buf.readUInt32LE(12); const j = JSON.parse(buf.slice(20, 20 + jl).toString('utf8')); const binOff = 20 + jl + 8;
const accOff = i => { const a = j.accessors[i], bv = j.bufferViews[a.bufferView]; return binOff + (bv.byteOffset || 0) + (a.byteOffset || 0); };
const accN = i => ({ SCALAR: 1, VEC3: 3, VEC4: 4 }[j.accessors[i].type]);
const rd = i => { const a = j.accessors[i], n = accN(i), o = accOff(i); const out = new Float32Array(a.count * n); for (let k = 0; k < out.length; k++) out[k] = buf.readFloatLE(o + k * 4); return out; };
const an = j.animations.find(a => a.name === clip); if (!an) throw new Error('動きがない: ' + clip);
const N = j.nodes.length; const parent = new Array(N).fill(-1); j.nodes.forEach((n, i) => (n.children || []).forEach(c => parent[c] = i));
for (const n of j.nodes) if (n.scale && (Math.abs(n.scale[0] - n.scale[1]) > 1e-5 || Math.abs(n.scale[0] - n.scale[2]) > 1e-5)) throw new Error('縦横で違う拡大縮小のある骨: ' + n.name);   // 全体を同じ倍率で縮める（Armature）のは扱える
// 同じ数字の列をほかの動きと共有していないこと（共有していたら、書き換えるとほかの動きも変わってしまう）
const useOut = {}, useIn = {}; for (const a of j.animations) { const ins = new Set(); for (const s of a.samplers) { useOut[s.output] = (useOut[s.output] || 0) + 1; ins.add(s.input); } for (const i of ins) useIn[i] = (useIn[i] || 0) + 1; }
const ch = {}; let K = 0; const dirty = new Set();
for (const c of an.channels) { const s = an.samplers[c.sampler]; const t = rd(s.input); (ch[c.target.node] ||= {})[c.target.path] = { acc: s.output, o: rd(s.output), n: accN(s.output), keys: t.length }; if (t.length > K) K = t.length; }
const V = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; } };
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const conj = q => [-q[0], -q[1], -q[2], q[3]];
const qnorm = q => { const l = Math.hypot(...q); return q.map(v => v / l); };
const qrot = (q, v) => { const [x, y, z, w] = q; const ux = y * v[2] - z * v[1], uy = z * v[0] - x * v[2], uz = x * v[1] - y * v[0]; const uux = y * uz - z * uy, uuy = z * ux - x * uz, uuz = x * uy - y * ux; return [v[0] + 2 * (w * ux + uux), v[1] + 2 * (w * uy + uuy), v[2] + 2 * (w * uz + uuz)]; };
const qaxis = (ax, ang) => { const s = Math.sin(ang / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(ang / 2)]; };
const qarc = (a, b) => { a = V.norm(a); b = V.norm(b); const c = V.cross(a, b); return qnorm([c[0], c[1], c[2], 1 + V.dot(a, b)]); };   // a を b へ回す一番短い回転
const id = n => j.nodes.findIndex(x => (x.name || '').split(':').pop() === n);
const local = (node, path, k, rest) => { const c = !rest && ch[node] && ch[node][path]; if (!c) return j.nodes[node][path] || (path === 'rotation' ? [0, 0, 0, 1] : [0, 0, 0]); const kk = c.keys === K ? k : 0; return Array.from(c.o.slice(kk * c.n, kk * c.n + c.n)); };
const chk = (c, node) => { if (c.keys !== K) throw new Error('コマ数の合わない骨: ' + j.nodes[node].name); if (useOut[c.acc] > 1) throw new Error('数字の列を共有している骨: ' + j.nodes[node].name); dirty.add(c); };
const setRot = (node, k, q) => { const c = ch[node].rotation; chk(c, node); if (k > 0) { let d = 0; for (let a = 0; a < 4; a++) d += q[a] * c.o[(k - 1) * 4 + a]; if (d < 0) q = q.map(v => -v); } for (let a = 0; a < 4; a++) c.o[k * 4 + a] = q[a]; };
const pose = (k, rest) => { const wp = new Array(N), wq = new Array(N), ws = new Array(N); const go = i => { if (wp[i]) return; const t = local(i, 'translation', k, rest), r = local(i, 'rotation', k, rest), sc = (j.nodes[i].scale || [1])[0]; const p = parent[i]; if (p < 0) { wp[i] = t; wq[i] = r; ws[i] = sc; } else { go(p); wp[i] = V.add(wp[p], qrot(wq[p], V.mul(t, ws[p]))); wq[i] = qmul(wq[p], r); ws[i] = ws[p] * sc; } }; for (let i = 0; i < N; i++) go(i); return { wp, wq, ws }; };
const hinge = (node, k) => { let q = qmul(conj(j.nodes[node].rotation || [0, 0, 0, 1]), local(node, 'rotation', k)); if (q[3] < 0) q = q.map(v => -v); return 2 * Math.atan2(q[0], q[3]) * 180 / Math.PI; };
const deg = r => r * 180 / Math.PI, pitch = v => deg(Math.atan2(v[2], -v[1]));   // 下向きの線が前（+z）へ振れた角度
const R = pose(0, true);
const lift = (p, s) => pitch(V.sub(p.wp[id(s + 'Leg')], p.wp[id(s + 'UpLeg')])) - pitch(V.sub(R.wp[id(s + 'Leg')], R.wp[id(s + 'UpLeg')]));
const bonePitch = (p, n) => { const i = id(n); return pitch(qrot(qmul(p.wq[i], conj(R.wq[i])), [0, -1, 0])); };
const SIDES = ['Right', 'Left']; const skirtF = { Right: 'SkirtFR', Left: 'SkirtFL' }; const hasSkirt = id('SkirtB') >= 0 && skirtMode;
const mm = v => (v * 1000).toFixed(0);
// 直す前の角度を全コマぶん取っておく
const before = []; for (let k = 0; k < K; k++) { const p = pose(k); before.push({ lift: { Right: lift(p, 'Right'), Left: lift(p, 'Left') }, hips: bonePitch(p, 'Hips'), F: hasSkirt ? { Right: bonePitch(p, 'SkirtFR'), Left: bonePitch(p, 'SkirtFL') } : null, B: hasSkirt ? bonePitch(p, 'SkirtB') : 0, knee: { Right: hinge(id('RightLeg'), k), Left: hinge(id('LeftLeg'), k) } }); }
// ---- 1) ひざの逆折れ。ひざの向きの＋−は、動き全体で多い方を「正しい向き」とする
const flagged = { Right: [], Left: [] };
for (const s of SIDES) { const hs = before.map(b => b.knee[s]); const sg = hs.reduce((a, v) => a + v, 0) >= 0 ? 1 : -1; hs.forEach((h, k) => { if (h * sg < -0.5) flagged[s].push(k); }); }
console.log('UNFLIP', src.split(/[\\/]/).pop(), clip, 'コマ', K, '逆折れ 右', flagged.Right.join(',') || 'なし', '左', flagged.Left.join(',') || 'なし');
if (opt.includes('knee=keep')) { console.log('  knee=keep：ひざの向きは直さない（上のコマは蝶番の角度が逆のコマ。直していない）'); flagged.Right = []; flagged.Left = []; }
let maxErr = 0;
for (const s of SIDES) for (const k of flagged[s]) {
  const p = pose(k); const iT = id(s + 'UpLeg'), iS = id(s + 'Leg'), iF = id(s + 'Foot');
  const H = p.wp[iT], Kn = p.wp[iS], A = p.wp[iF]; const v = V.sub(Kn, H), d = V.norm(V.sub(A, H));
  const v2 = V.sub(V.mul(d, 2 * V.dot(v, d)), v); const K2 = V.add(H, v2);          // ひざを H–A の線の反対側へ（同じ面の中で）
  const Wt = qnorm(qmul(qarc(v, v2), p.wq[iT])); const Ws = qnorm(qmul(qarc(V.sub(A, Kn), V.sub(A, K2)), p.wq[iS])); const Wf = p.wq[iF];
  setRot(iT, k, qnorm(qmul(conj(p.wq[parent[iT]]), Wt))); setRot(iS, k, qnorm(qmul(conj(Wt), Ws))); setRot(iF, k, qnorm(qmul(conj(Ws), Wf)));
  const p2 = pose(k); maxErr = Math.max(maxErr, V.len(V.sub(p2.wp[iF], A)), V.len(V.sub(p2.wp[id(s + 'ToeBase')], p.wp[id(s + 'ToeBase')])));
}
console.log('  足首・つま先の位置のずれ 最大 ' + (maxErr * 1000).toFixed(3) + 'mm');
// ---- 2) 腰の高さをなめらかに
if (hipsOpt) {
  const iH = id('Hips'); const c = ch[iH].translation; chk(c, iH); const M = K - 1;      // 最後のコマ＝最初のコマなので M コマで 1 周
  const ps = []; for (let k = 0; k < M; k++) ps.push(pose(k));
  const sc = ps[0].ws[parent[iH]]; if (Math.abs(ps[0].wq[parent[iH]][3]) < 0.99999) throw new Error('腰の親が回っている');
  const y0 = ps.map(p => p.wp[iH][1]);
  // 上げてよい高さの上限：どちらの脚も、股関節〜足首が max(今の長さ, 脚の長さ × REACH) を超えない
  const ymax = ps.map((p, k) => { let lim = 1e9; for (const s of SIDES) { const H = p.wp[id(s + 'UpLeg')], Kn = p.wp[id(s + 'Leg')], A = p.wp[id(s + 'Foot')]; const L = V.len(V.sub(Kn, H)) + V.len(V.sub(A, Kn)); const dm = Math.max(V.len(V.sub(A, H)), L * REACH); const dxz2 = (A[0] - H[0]) ** 2 + (A[2] - H[2]) ** 2; lim = Math.min(lim, y0[k] + (A[1] + Math.sqrt(Math.max(0, dm * dm - dxz2))) - H[1]); } return lim; });
  const sm = y => y.map((v, k) => 0.25 * y[(k + M - 1) % M] + 0.5 * v + 0.25 * y[(k + 1) % M]);
  let y = y0.slice(); for (let it = 0; it < PASSES; it++) y = sm(y);      // 山と谷の形は残し、1 コマだけの段をならす（かけ過ぎると上下の弾みが消えて平らになる）
  const over = Math.max(0, ...y.map((v, k) => v - ymax[k])); y = y.map(v => v - over);
  const step = a => Math.max(...a.map((v, k) => Math.abs(a[(k + 1) % M] - v)));
  console.log('  腰の高さ（mm）前 ' + y0.map(mm).join(' ')); console.log('  腰の高さ（mm）後 ' + y.map(mm).join(' ')); console.log('  1 コマの上下の最大 ' + (step(y0) * 1000).toFixed(1) + ' → ' + (step(y) * 1000).toFixed(1) + 'mm、上限まで下げた量 ' + (over * 1000).toFixed(1) + 'mm');
  let e2 = 0; const kneeLog = { Right: [], Left: [] };
  for (let kk = 0; kk < K; kk++) { const k = kk % M; const p = ps[k]; const dy = y[k] - y0[k];
    const tgt = {}; for (const s of SIDES) tgt[s] = { A: p.wp[id(s + 'Foot')], Wf: p.wq[id(s + 'Foot')], toe: p.wp[id(s + 'ToeBase')] };
    c.o[kk * 3 + 1] = (kk === M ? c.o[1] : c.o[kk * 3 + 1] + dy / sc);
    for (const s of SIDES) { const q = pose(kk); const iT = id(s + 'UpLeg'), iS = id(s + 'Leg'), iF = id(s + 'Foot'); const H = q.wp[iT], Kn = q.wp[iS], Ac = q.wp[iF], A = tgt[s].A;
      const L1 = V.len(V.sub(Kn, H)), L2 = V.len(V.sub(Ac, Kn)); const dv = V.sub(A, H); const d = Math.min(V.len(dv), L1 + L2 - 1e-7); const dh = V.norm(dv);
      const ca = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))); const al = Math.acos(ca);
      let pv = V.sub(V.sub(Kn, H), V.mul(dh, V.dot(V.sub(Kn, H), dh))); if (V.len(pv) < 1e-5 * L1) { pv = V.sub([0, 0, 1], V.mul(dh, dh[2])); } pv = V.norm(pv);     // ひざの出る側は今のまま（まっすぐなら前へ）
      const K2 = V.add(H, V.add(V.mul(dh, L1 * Math.cos(al)), V.mul(pv, L1 * Math.sin(al))));
      const Wt = qnorm(qmul(qarc(V.sub(Kn, H), V.sub(K2, H)), q.wq[iT])); const Ws = qnorm(qmul(qarc(V.sub(Ac, Kn), V.sub(A, K2)), q.wq[iS]));
      setRot(iT, kk, qnorm(qmul(conj(q.wq[parent[iT]]), Wt))); setRot(iS, kk, qnorm(qmul(conj(Wt), Ws))); setRot(iF, kk, qnorm(qmul(conj(Ws), tgt[s].Wf)));
      const q2 = pose(kk); e2 = Math.max(e2, V.len(V.sub(q2.wp[iF], A)), V.len(V.sub(q2.wp[id(s + 'ToeBase')], tgt[s].toe))); kneeLog[s].push(hinge(iS, kk).toFixed(0)); }
  }
  console.log('  足首・つま先の位置のずれ 最大 ' + (e2 * 1000).toFixed(3) + 'mm'); for (const s of SIDES) console.log('  ひざの曲げ ' + (s === 'Right' ? '右' : '左') + ' 前 ' + before.map(b => b.knee[s].toFixed(0)).join(' ') + '\n             後 ' + kneeLog[s].join(' '));
}
// ---- スカートの骨：ももの角度が変わったコマだけ決め直す
if (hasSkirt) {
  const after = []; for (let k = 0; k < K; k++) { const p = pose(k); after.push({ Right: lift(p, 'Right'), Left: lift(p, 'Left') }); }
  const frames = []; for (let k = 0; k < K; k++) if (SIDES.some(s => Math.abs(after[k][s] - before[k].lift[s]) > 0.2)) frames.push(k);
  const flipFrames = [...flagged.Right, ...flagged.Left];
  const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
  const mF = {}, mB = {};
  if (skirtMode === 'skirt=drive') for (const s of SIDES) {
    mF[s] = med(before.filter((b, k) => !flipFrames.includes(k) && b.F[s] > 2).map(b => b.lift[s] - b.F[s] / KF));
    mB[s] = med(before.filter((b, k) => flagged[s].includes(k) && b.B < b.hips - 2 && b.lift[s] <= Math.min(b.lift.Right, b.lift.Left) + 1e-6).map(b => b.B / KB - b.lift[s]));
    console.log('  ' + s + ' すき間の角度 前 ' + (mF[s] === null ? '—' : mF[s].toFixed(1)) + '° 後ろ ' + (mB[s] === null ? '—' : mB[s].toFixed(1)) + '°');
  }
  const turn = (name, k, target) => {      // スカートの骨を、体の横の軸まわりに回して前後の角度を target にする
    const i = id(name); let p = pose(k); const side = V.norm(V.sub(p.wp[id('LeftUpLeg')], p.wp[id('RightUpLeg')])); const cur = bonePitch(p, name); const dlt = (target - cur) * Math.PI / 180;
    let best = null; for (const sg of [1, -1]) { const W = qnorm(qmul(qaxis(side, sg * dlt), p.wq[i])); const pit = pitch(qrot(qmul(W, conj(R.wq[i])), [0, -1, 0])); if (!best || Math.abs(pit - target) < best.e) best = { e: Math.abs(pit - target), W }; }
    setRot(i, k, qnorm(qmul(conj(p.wq[parent[i]]), best.W))); return best.e;
  };
  let e = 0; const log = [];
  for (const k of frames) { const L = after[k]; const b = before[k]; const t = {};
    if (skirtMode === 'skirt=delta') { for (const s of SIDES) t[skirtF[s]] = b.F[s] + KF * (L[s] - b.lift[s]); t.SkirtB = b.B + KB * ((L.Right - b.lift.Right) + (L.Left - b.lift.Left)); }
    else { for (const s of SIDES) t[skirtF[s]] = Math.max(0, mF[s] === null ? 0 : KF * (L[s] - mF[s])); let back = b.hips; for (const s of SIDES) if (mB[s] !== null) back = Math.min(back, KB * (L[s] + mB[s])); t.SkirtB = back; }
    for (const [n, tg] of Object.entries(t)) e = Math.max(e, turn(n, k, tg));
    log.push(`${k}: もも 右 ${b.lift.Right.toFixed(0)}→${L.Right.toFixed(0)} 左 ${b.lift.Left.toFixed(0)}→${L.Left.toFixed(0)} / 前右 ${b.F.Right.toFixed(0)}→${t.SkirtFR.toFixed(0)} 前左 ${b.F.Left.toFixed(0)}→${t.SkirtFL.toFixed(0)} 後ろ ${b.B.toFixed(0)}→${t.SkirtB.toFixed(0)}`);
  }
  console.log('  スカートの骨を決め直したコマ（角度°）\n    ' + log.join('\n    ')); console.log('  スカートの角度の合わせ残り 最大 ' + e.toFixed(3) + '°');
}
// ---- 書き戻す（数字の列はその場で）
const out = Buffer.from(buf); let changed = 0;
for (const c of dirty) { const o = accOff(c.acc); for (let k = 0; k < c.o.length; k++) { const old = out.readFloatLE(o + k * 4); if (old !== Math.fround(c.o[k])) { out.writeFloatLE(c.o[k], o + k * 4); changed++; } } }
// ---- 3) 輪のつなぎ目：時刻を 0 から、最後の区間だけ 2 コマ分に
let result = out;
if (retime) {
  // 最後のコマが最初のコマと同じ姿勢であること（そうでない動きにかけると、かえって 1 コマ分遅くなる）
  let seam = 0; for (const node of Object.keys(ch)) for (const c of Object.values(ch[node])) if (c.keys === K) { if (c.n === 4) { let d = 0; for (let a = 0; a < 4; a++) d += c.o[a] * c.o[(K - 1) * 4 + a]; seam = Math.max(seam, 1 - Math.abs(d)); } else for (let a = 0; a < c.n; a++) seam = Math.max(seam, Math.abs(c.o[a] - c.o[(K - 1) * c.n + a]) / 100); }
  if (seam > 0.02) throw new Error('最後のコマが最初のコマと違う（差 ' + seam.toFixed(3) + '）。seam=retime はかけられない');
  const ins = [...new Set(an.samplers.map(s => s.input))]; let dt = 0;
  for (const i of ins) { if (useIn[i] > 1) throw new Error('時刻の列をほかの動きと共有している'); const t = rd(i); if (t.length === K) dt = t[1] - t[0]; }
  const tOld = [], tNew = [];
  for (const i of ins) { const a = j.accessors[i], o = accOff(i), n = a.count; const t = rd(i); let nt;
    if (n === K) nt = Array.from({ length: K }, (_, k) => k < K - 1 ? k * dt : K * dt); else if (n === 2) nt = [0, K * dt]; else throw new Error('時刻の列のコマ数が合わない: ' + n);
    for (let k = 0; k < n; k++) out.writeFloatLE(nt[k], o + k * 4); a.min = [Math.fround(nt[0])]; a.max = [Math.fround(nt[n - 1])]; if (n === K) { tOld.push(t[0], t[K - 2], t[K - 1]); tNew.push(nt[0], nt[K - 2], nt[K - 1]); } }
  console.log('  時刻 前 ' + tOld.map(v => v.toFixed(4)).join(' / ') + ' → 後 ' + tNew.map(v => v.toFixed(4)).join(' / ') + '（最初 / 最後の 1 つ前 / 最後。1 周 ' + (K * dt).toFixed(4) + ' 秒）');
  // 時刻の最小・最大を書いた説明（JSON）が変わるので、入れ物を組み直す（数字の入った部分はそのまま）
  let js = Buffer.from(JSON.stringify(j), 'utf8'); if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
  const bin = out.slice(binOff - 8); const head = Buffer.alloc(20); head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + js.length + bin.length, 8); head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4E4F534A, 16);
  result = Buffer.concat([head, js, bin]);
}
fs.writeFileSync(dst, result); console.log('SAVED', dst, result.length, '書き換えた数字', changed);
