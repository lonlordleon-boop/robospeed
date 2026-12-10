// 各コマで、ひざが「股関節と足首を結ぶ線」より前（＋）か後ろ（−）に何 mm あるか。後ろ＝逆折れ。止まった姿勢（rest）の値も出す
// 使い方: node kneeside.mjs file.glb Walk
import fs from 'fs';
const [f, clip] = process.argv.slice(2);
const buf = fs.readFileSync(f); const jl = buf.readUInt32LE(12); const j = JSON.parse(buf.slice(20, 20 + jl).toString('utf8')); const bin = buf.slice(20 + jl + 8);
const acc = i => { const a = j.accessors[i], bv = j.bufferViews[a.bufferView]; const n = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type]; const off = bin.byteOffset + (bv.byteOffset || 0) + (a.byteOffset || 0); return { n, count: a.count, d: new Float32Array(bin.buffer.slice(off, off + a.count * n * 4)) }; };
const an = j.animations.find(a => a.name === clip); const N = j.nodes.length;
const parent = new Array(N).fill(-1); j.nodes.forEach((n, i) => (n.children || []).forEach(c => parent[c] = i));
const ch = {}; let K = 0;
for (const c of an.channels) { const s = an.samplers[c.sampler]; const t = acc(s.input), o = acc(s.output); (ch[c.target.node] ||= {})[c.target.path] = { t: t.d, o: o.d, n: o.n }; if (t.count > K) K = t.count; }
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qrot = (q, v) => { const [x, y, z, w] = q; const ux = y * v[2] - z * v[1], uy = z * v[0] - x * v[2], uz = x * v[1] - y * v[0]; const uux = y * uz - z * uy, uuy = z * ux - x * uz, uuz = x * uy - y * ux; return [v[0] + 2 * (w * ux + uux), v[1] + 2 * (w * uy + uuy), v[2] + 2 * (w * uz + uuz)]; };
const val = (node, path, k, def) => { const c = k >= 0 && ch[node] && ch[node][path]; if (!c) return j.nodes[node][path] || def; const kk = c.t.length === K ? k : 0; return Array.from(c.o.slice(kk * c.n, kk * c.n + c.n)); };
const id = n => j.nodes.findIndex(x => (x.name || '').split(':').pop() === n);
const side = k => {
  const wp = new Array(N), wq = new Array(N), ws = new Array(N);
  const go = i => { if (wp[i]) return; const t = val(i, 'translation', k, [0, 0, 0]), r = val(i, 'rotation', k, [0, 0, 0, 1]), s = val(i, 'scale', k, [1, 1, 1]); const p = parent[i];
    if (p < 0) { wp[i] = t; wq[i] = r; ws[i] = s; } else { go(p); const ts = [t[0] * ws[p][0], t[1] * ws[p][1], t[2] * ws[p][2]]; const rt = qrot(wq[p], ts); wp[i] = [wp[p][0] + rt[0], wp[p][1] + rt[1], wp[p][2] + rt[2]]; wq[i] = qmul(wq[p], r); ws[i] = [ws[p][0] * s[0], ws[p][1] * s[1], ws[p][2] * s[2]]; } };
  for (let i = 0; i < N; i++) go(i);
  const g = n => wp[id(n)].map(v => v * 1000);
  return ['Right', 'Left'].map(s => { const H = g(s + 'UpLeg'), Kn = g(s + 'Leg'), A = g(s + 'Foot'); const d = [A[0] - H[0], A[1] - H[1], A[2] - H[2]], L = Math.hypot(...d); const u = d.map(v => v / L); const v = [Kn[0] - H[0], Kn[1] - H[1], Kn[2] - H[2]]; const t = v[0] * u[0] + v[1] * u[1] + v[2] * u[2]; const off = [v[0] - t * u[0], v[1] - t * u[1], v[2] - t * u[2]];
    // 前の向き：線に直角で、体の前（+z）に近い向き
    const fz = [0 - u[2] * u[0], 0 - u[2] * u[1], 1 - u[2] * u[2]]; const fl = Math.hypot(...fz); const fw = fz.map(x => x / fl); const lat = [u[1] * fw[2] - u[2] * fw[1], u[2] * fw[0] - u[0] * fw[2], u[0] * fw[1] - u[1] * fw[0]];
    return { fwd: off[0] * fw[0] + off[1] * fw[1] + off[2] * fw[2], lat: off[0] * lat[0] + off[1] * lat[1] + off[2] * lat[2], th: Math.hypot(...v), sh: Math.hypot(Kn[0] - A[0], Kn[1] - A[1], Kn[2] - A[2]), L }; });
};
const r0 = side(-1); const rows = []; for (let k = 0; k < K; k++) rows.push(side(k));
const p = a => a.map(x => x.toFixed(0).padStart(4)).join('');
console.log('SIDE ' + f.split(/[\/]/).pop() + ' ' + clip + '  止まった姿勢 右 前 ' + r0[0].fwd.toFixed(0) + ' 横 ' + r0[0].lat.toFixed(0) + ' / 左 前 ' + r0[1].fwd.toFixed(0) + ' 横 ' + r0[1].lat.toFixed(0) + '（mm）  もも ' + r0[0].th.toFixed(0) + ' すね ' + r0[0].sh.toFixed(0));
console.log('  右ひざ 前後', p(rows.map(r => r[0].fwd))); console.log('  右ひざ 横  ', p(rows.map(r => r[0].lat)));
console.log('  左ひざ 前後', p(rows.map(r => r[1].fwd))); console.log('  左ひざ 横  ', p(rows.map(r => r[1].lat)));
