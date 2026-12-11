// マスの絵（Higgsfield の Nano Banana 3 で作った案。masu_e/*.png）を、ページが読める 1 つのファイル machi_masu_data.js にまとめる。
//   使い方：このフォルダで  node make_masu_data.mjs
//   元：masu_e/b1_hare.png など（1024 の PNG、1 枚 1〜2MB。書き換えない）
//   先：machi_masu_data.js（window.MASU_E = { b: { hare: 'data:image/jpeg;base64,…', … }, c: { … } }）
// 2026-12-11「Bの立体は３Dマップに合っている気もする。一度、置いてみてもらうことできるかな？」：B（立体のおもちゃ）と C（絵本）を街のマスに置いて見比べるため。
// ページはファイルとして直接開かれる（file://）ので、同じフォルダの絵は 3D の板に貼れない。文字にして JS に埋め込む（建物の machi_data.js と同じ考え）。
// 絵は 512 に縮める（マス 1 つは画面で 200〜300 ピクセルほどにしか映らない）。縮めるのには、入っている Chrome を画面なしで使う（新しい道具は入れない）。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const SRC = 'masu_e', OUT = 'machi_masu_data.js', SIZE = 512, QUALITY = 0.88, PORT = 9343;
// 組：ファイル名の頭の字 → 絵のふちを何割切るか（C は、塗った枠の外に紙の余白があるので、少し内へ寄せる）
const SETS = { b: { crop: 0.004 }, c: { crop: 0.018 } };
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'masu_chrome_'));
const chrome = spawn(CHROME, ['--headless=new', '--no-first-run', '--user-data-dir=' + tmp, '--remote-debugging-port=' + PORT, 'about:blank'], { stdio: 'ignore' });
try {
  let target = null;
  for (let i = 0; i < 40 && !target; i++) { await sleep(500); try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(t => t.type === 'page'); } catch (e) {} }
  if (!target) throw new Error('Chrome を開けなかった');
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const wait = new Map();
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } };
  const call = (method, params = {}) => new Promise(r => { const n = ++id; wait.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  // 絵のふちを crop だけ切り、SIZE に縮めて JPEG にする（Chrome のキャンバスで）
  async function shrink(bytes, crop) {
    const expr = `(async () => { const im = new Image(); im.src = 'data:image/png;base64,${bytes.toString('base64')}'; await im.decode();
      const c = document.createElement('canvas'); c.width = c.height = ${SIZE}; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
      const w = im.naturalWidth, h = im.naturalHeight, k = ${crop}; g.drawImage(im, w * k, h * k, w * (1 - 2 * k), h * (1 - 2 * k), 0, 0, ${SIZE}, ${SIZE});
      return w + 'x' + h + '|' + c.toDataURL('image/jpeg', ${QUALITY}); })()`;
    const m = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    const v = m.result?.result?.value; if (typeof v !== 'string') throw new Error('絵を縮められなかった ' + JSON.stringify(m).slice(0, 300));
    const [from, url] = v.split('|'); return { from, url };
  }

  const out = {}; let n = 0;
  for (const f of fs.readdirSync(SRC).sort()) {
    const m = /^([a-z])\d+_([a-z]+)\.png$/.exec(f); if (!m || !SETS[m[1]]) continue;   // b1_hare.png → 組 b、名前 hare
    const before = fs.readFileSync(path.join(SRC, f)), r = await shrink(before, SETS[m[1]].crop);
    (out[m[1]] = out[m[1]] || {})[m[2]] = r.url; n++;
    console.log(`  ${f}  ${r.from} ${(before.length / 1024).toFixed(0)}KB → ${SIZE} ${(r.url.length * 0.75 / 1024).toFixed(0)}KB`);
  }
  const text = '// マスの絵（make_masu_data.mjs が作る。手では書き換えない）\nwindow.MASU_E = {\n' +
    Object.entries(out).map(([s, o]) => `  ${s}: {\n` + Object.entries(o).map(([k, v]) => `    ${k}: '${v}',`).join('\n') + '\n  },').join('\n') + '\n};\n';
  fs.writeFileSync(OUT, text);
  console.log(`作った ${OUT}  ${n} 枚  ファイル ${(text.length / 1048576).toFixed(2)}MB`);
  ws.close();
} finally { chrome.kill(); await sleep(400); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {} }
