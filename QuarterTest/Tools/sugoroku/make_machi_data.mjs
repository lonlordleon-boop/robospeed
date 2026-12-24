// 街の建物（Meshy-7 で作った glb）を、ページが読める 1 つのファイル machi_data.js にまとめる。
//   使い方：このフォルダで  node make_machi_data.mjs
//   元：tatemono_glb/*.glb（Meshy から落としたまま。1 軒 3〜4MB、色の絵は 2048 の JPEG）
//   先：machi_data.js（window.MACHI_GLB = { 名前: glb を base64 にした文字 }）
// ページはファイルとして直接開かれる（file://）ので、同じフォルダの glb は読めない。文字にして JS に埋め込む。
// 色の絵は 1024 に縮める（街では建物が小さく映るので足りる。10 軒で 34MB → 8MB ほど）。
// 縮めるのには、入っている Chrome を画面なしで使う（新しい道具は入れない）。元の glb は書き換えない。
// 2026-12-11 塀の部品（hei_glb/*.glb）も、同じやり方で machi_hei_data.js（window.MACHI_HEI_GLB）にまとめる。小さく映るので絵は 512。
// 2026-12-11「全体的に三角形が多く感じる」：塀の部品は、三角形を減らした物（hei_karui_glb/。make_hei_karui.py が作る）に同じ名前があれば、そちらを使う（alt）。
//   元の hei_glb は残してあるので、hei_karui_glb の物をどければ元に戻る。絵は、決めた大きさより小さければ引き伸ばさない。
// 2026-12-11 駐車場の車（kuruma_glb/*.glb）も、同じやり方で machi_kuruma_data.js（window.MACHI_KURUMA_GLB）にまとめる。家よりずっと小さく映るので絵は 512。
// 2026-12-11 ゴールの通過ゲート（gate_glb/*.glb）も、同じやり方で machi_gate_data.js（window.MACHI_GATE_GLB）にまとめる。子どもがくぐる時に近くで映るので絵は 1024。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const QUALITY = 0.86, PORT = 9341;
// まとめる組：元のフォルダ → 先のファイル（name：window に置く名前／size：色の絵の大きさ／what：数えかた）
const JOBS = [
  { src: 'tatemono_glb', alt: 'tatemono_karui_glb', out: 'machi_data.js', name: 'MACHI_GLB', size: 1024, title: '街の建物のモデル', unit: '軒' },   // 2026-12-11「次は建物を軽くしてみて」：軽くした物（tatemono_karui_glb/。make_tatemono_karui.py が作る）に同じ名前があれば、そちらを使う。どければ元に戻る
  { src: 'hei_glb', alt: 'hei_karui_glb', out: 'machi_hei_data.js', name: 'MACHI_HEI_GLB', size: 512, title: '塀の部品のモデル', unit: '個' },
  { src: 'kuruma_glb', out: 'machi_kuruma_data.js', name: 'MACHI_KURUMA_GLB', size: 512, title: '車のモデル', unit: '台' },   // 2026-12-11 駐車場の車（Meshy-7、1 台 三角 3,000）
  { src: 'gate_glb', out: 'machi_gate_data.js', name: 'MACHI_GATE_GLB', size: 1024, title: 'ゴールのゲートのモデル', unit: '個' },   // 2026-12-11「ゴールに通過ゲートのようなものがほしい」（Meshy-7、三角 4,000）
  { src: 'tatemono_shou_glb', alt: 'tatemono_shou_karui_glb', out: 'machi_shou_data.js', nuku: ['29_tawaman.glb'] /* 2026-12-24 タワマンは中学期へ移した */, name: 'MACHI_SHOU_GLB', size: 1024, title: '小学期の街の建物のモデル', unit: '軒' },   // 2026-12-17 小学期の街の建物（Meshy 7.5 → make_tatemono_karui.py を TATE_KI=shou で軽くした物）
  { src: 'norimono_glb', out: 'machi_norimono_data.js', name: 'MACHI_NORIMONO_GLB', size: 1024, title: '乗り物カードの乗り物のモデル', unit: '台' },   // 2026-12-12 乗り物カードのタクシー（Meshy 7.5 を Meshy のサイトで三角 10,000 に減らした物）。乗っている間は近くで映るので絵は 1024
  { src: 'tatemono_chuu_karui_glb', tasu: ['tatemono_shou_karui_glb/29_tawaman.glb', 'tatemono_shou_karui_glb/25_densha.glb'], out: 'machi_chuu_data.js', name: 'MACHI_CHUU_GLB', size: 1024, chiisaku: /^(c|k)\d/, title: '中学期の街の建物のモデル', unit: '個' },   // 2026-12-24「OK、中学期の街に置いてみて」。軽くした物だけ（元は 1 個 60MB）。tasu：ほかのフォルダーから足す物／chiisaku：車と木は絵を半分の大きさに
];
// 2026-12-12 名前（例：norimono_glb）を渡すと、その組だけ作る（ほかの組のファイルは書き換えない）。渡さなければ全部
const ONLY = process.argv[2];
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

// glb を、JSON と、bufferView ごとのバイト列に分ける
function readGlb(file) {
  const b = fs.readFileSync(file);
  if (b.readUInt32LE(0) !== 0x46546c67) throw new Error(file + ' は glb ではない');
  const jl = b.readUInt32LE(12), json = JSON.parse(b.slice(20, 20 + jl).toString('utf8'));
  const bin = b.slice(20 + jl + 8, 20 + jl + 8 + b.readUInt32LE(20 + jl));
  const views = json.bufferViews.map(v => bin.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength));
  return { json, views };
}
// bufferView を詰め直して glb にする（絵を入れ替えると長さが変わるので、位置を全部書き直す）
function writeGlb({ json, views }) {
  let off = 0; const parts = [];
  views.forEach((v, i) => { const pad = (4 - off % 4) % 4; if (pad) { parts.push(Buffer.alloc(pad)); off += pad; } json.bufferViews[i].byteOffset = off; json.bufferViews[i].byteLength = v.length; parts.push(v); off += v.length; });
  const tail = (4 - off % 4) % 4; if (tail) { parts.push(Buffer.alloc(tail)); off += tail; }
  json.buffers = [{ byteLength: off }];
  let js = Buffer.from(JSON.stringify(json), 'utf8'); if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + off, 8);
  const jh = Buffer.alloc(8); jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
  const bh = Buffer.alloc(8); bh.writeUInt32LE(off, 0); bh.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([head, jh, js, bh, ...parts]);
}
// 2026-12-12 軽い版の屋根に、真っ黒な三角形が出た（和風・二階が小さい家）。調べたら、頂点の「絵の向き（接線）」が長さゼロの所で、
//   three.js が凹凸の絵の向きを計算できず、その三角形を黒く描いていた（Blender は、面の向きと頂点の向きが直角の所で接線をゼロにして書き出す）。
//   ゼロの頂点だけ、同じ三角形の他の頂点の接線（無ければ頂点の向きに直角な線）で埋める。ほかの頂点は書き換えない。直した数を返す
function naosuSessen(g) {
  const J = g.json; let n = 0;
  const yomu = (ai) => { const a = J.accessors[ai], bv = J.bufferViews[a.bufferView], k = { VEC3: 3, VEC4: 4, SCALAR: 1 }[a.type]; return { a, buf: g.views[a.bufferView], off: a.byteOffset || 0, st: bv.byteStride || k * (a.componentType === 5126 ? 4 : a.componentType === 5125 ? 4 : a.componentType === 5123 ? 2 : 1), k }; };
  for (const m of J.meshes || []) for (const p of m.primitives) {
    if (p.attributes.TANGENT === undefined || p.attributes.NORMAL === undefined) continue;
    const T = yomu(p.attributes.TANGENT), N = yomu(p.attributes.NORMAL); if (T.a.componentType !== 5126 || N.a.componentType !== 5126) continue;
    const get = (A, i) => { const o = A.off + i * A.st; return [0, 1, 2].map(c => A.buf.readFloatLE(o + c * 4)); }, len = v => Math.hypot(v[0], v[1], v[2]);
    const zero = []; for (let i = 0; i < T.a.count; i++) if (!(len(get(T, i)) > 0.5)) zero.push(i);
    if (!zero.length) continue;
    const tonari = new Map(zero.map(i => [i, []]));
    if (p.indices !== undefined) { const I = yomu(p.indices), rd = (j) => { const o = I.off + j * I.st; return I.a.componentType === 5125 ? I.buf.readUInt32LE(o) : I.a.componentType === 5123 ? I.buf.readUInt16LE(o) : I.buf.readUInt8(o); };
      for (let j = 0; j + 2 < I.a.count; j += 3) { const t = [rd(j), rd(j + 1), rd(j + 2)]; for (const v of t) if (tonari.has(v)) tonari.get(v).push(...t.filter(x => x !== v)); } }
    for (const i of zero) {
      const nv = get(N, i); let best = null;
      for (const c of [...tonari.get(i).map(x => get(T, x)), [1, 0, 0], [0, 1, 0], [0, 0, 1]]) { const d = c[0] * nv[0] + c[1] * nv[1] + c[2] * nv[2], t = [c[0] - nv[0] * d, c[1] - nv[1] * d, c[2] - nv[2] * d], l = len(t); if (l > 0.3 && len(c) > 0.5) { best = t.map(x => x / l); break; } }
      if (!best) continue;
      const o = T.off + i * T.st; best.forEach((x, c) => T.buf.writeFloatLE(x, o + c * 4)); if (!(Math.abs(T.buf.readFloatLE(o + 12)) > 0.5)) T.buf.writeFloatLE(1, o + 12); n++;
    }
  }
  return n;
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'machi_chrome_'));
const chrome = spawn(CHROME, ['--headless=new', '--no-first-run', '--user-data-dir=' + tmp, '--remote-debugging-port=' + PORT, 'about:blank'], { stdio: 'ignore' });
try {
  let target = null;
  for (let i = 0; i < 40 && !target; i++) { await sleep(500); try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(t => t.type === 'page'); } catch (e) {} }
  if (!target) throw new Error('Chrome を開けなかった');
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const wait = new Map();
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } };
  const call = (method, params = {}) => new Promise(r => { const n = ++id; wait.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  // 絵を SIZE に縮めて JPEG にする（Chrome のキャンバスで）
  async function shrink(bytes, mime, SIZE) {
    const expr = `(async () => { const im = new Image(); im.src = 'data:${mime};base64,${bytes.toString('base64')}'; await im.decode();
      const c = document.createElement('canvas'); c.width = Math.min(${SIZE}, im.naturalWidth); c.height = Math.min(${SIZE}, im.naturalHeight); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
      return im.naturalWidth + 'x' + im.naturalHeight + '|' + c.toDataURL('image/jpeg', ${QUALITY}).split(',')[1]; })()`;
    const m = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    const v = m.result?.result?.value; if (typeof v !== 'string') throw new Error('絵を縮められなかった ' + JSON.stringify(m).slice(0, 300));
    const [from, b64] = v.split('|'); return { from, bytes: Buffer.from(b64, 'base64') };
  }

  for (const { src: SRC, alt: ALT, out: OUT, name: NAME, size: SIZE, title, unit, nuku = [], tasu = [], chiisaku } of JOBS) {
  if (!fs.existsSync(SRC) || (ONLY && ONLY !== SRC)) continue;
  const out = {}; let total = 0;
  for (const ff of [...fs.readdirSync(SRC).filter(f => f.endsWith('.glb') && !nuku.includes(f)).sort(), ...tasu]) {
    const f = path.basename(ff), from = ff !== f ? path.dirname(ff) : ALT && fs.existsSync(path.join(ALT, f)) ? ALT : SRC;   // 三角形を減らした物があれば、そちら
    const g = readGlb(path.join(from, f)), name = f.replace(/^\d+_/, '').replace(/\.glb$/, '');
    // 2026-12-11 透ける絵（金網の網の目。材質が BLEND・MASK の物）は、PNG のまま入れる。JPEG にすると透けが消え、Chrome で縮めると透けた所の色が黒になって、ふちが黒くにじむ
    const sukeru = new Set(); (g.json.materials || []).forEach(m => { const t = m.alphaMode && m.alphaMode !== 'OPAQUE' && m.pbrMetallicRoughness && m.pbrMetallicRoughness.baseColorTexture; if (t) sukeru.add(g.json.textures[t.index].source); });
    for (const [ix, im] of (g.json.images || []).entries()) {
      if (im.bufferView === undefined) continue;
      if (sukeru.has(ix)) { const b = g.views[im.bufferView]; if ((im.mimeType || '') !== 'image/png' || b.readUInt32BE(16) > SIZE || b.readUInt32BE(20) > SIZE) throw new Error(name + ' の透ける絵は、' + SIZE + ' 以下の PNG で作っておく'); console.log(`  ${name}  透ける絵 ${b.readUInt32BE(16)}x${b.readUInt32BE(20)} ${(b.length / 1024).toFixed(0)}KB（そのまま）`); continue; }
      const before = g.views[im.bufferView], r = await shrink(before, im.mimeType || 'image/jpeg', chiisaku && chiisaku.test(f) ? SIZE / 2 : SIZE);
      g.views[im.bufferView] = r.bytes; im.mimeType = 'image/jpeg';
      console.log(`  ${name}  絵 ${r.from} ${(before.length / 1024).toFixed(0)}KB → ${SIZE} ${(r.bytes.length / 1024).toFixed(0)}KB`);
    }
    const sessen = naosuSessen(g); if (sessen) console.log(`  ${name}  長さゼロの接線を直した ${sessen} 頂点`);
    const glb = writeGlb(g); out[name] = glb.toString('base64'); total += glb.length;
    console.log(`${name}  ${from === SRC ? '' : '（' + from + '）'}${(fs.statSync(path.join(from, f)).size / 1048576).toFixed(2)}MB → ${(glb.length / 1048576).toFixed(2)}MB`);
  }
  const text = '// ' + title + '（make_machi_data.mjs が作る。手では書き換えない）\nwindow.' + NAME + ' = {\n' + Object.entries(out).map(([k, v]) => `  ${k}: '${v}',`).join('\n') + '\n};\n';
  fs.writeFileSync(OUT, text);
  console.log(`作った ${OUT}  ${Object.keys(out).length} ${unit}  glb の合計 ${(total / 1048576).toFixed(1)}MB  ファイル ${(text.length / 1048576).toFixed(1)}MB`);
  }
  ws.close();
} finally { chrome.kill(); await sleep(400); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {} }
