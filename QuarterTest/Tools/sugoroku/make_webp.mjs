// イベントの絵を、元の PNG（event_e_moto/）から、軽い WebP（event_e/）に書き出す。
//   使い方： node make_webp.mjs      （Tools/sugoroku の中で。新しく出来た・直した PNG だけを書き出す）
//            node make_webp.mjs zenbu （全部を書き出し直す）
//
// なぜ要るか（2026-12-13「イベントは、もっともっと増える。容量的なことを考えながら進めてくれ。」）：
//   2720×1530 の PNG のままだと、背景 1 枚が 7〜10 MB、キャラの透明の絵が 1 枚 1〜7 MB あった（全部で 2.9 GB）。
//   WebP（品質 85）で、幅を 1920 までにすると、背景が 0.3〜0.5 MB、キャラの絵が 0.1 MB ほどになる。
//   ・透明（アルファ 0）な所の色は、書き出す時に 0 になる（元の絵の色を隠して持たない）。
//   ・元の PNG は event_e_moto/ にそのまま残す。絵を作り直す時は、PNG を event_e_moto/ に置いてから、これを回す。
//   ・絵の中身のはんい（event_e_data.js）は make_event_e.mjs が event_e_moto/ の PNG から測る（幅を縮めても、割合は同じ）。
//   ・書き出しには、この PC の Chrome（画面なし）を使う。新しいライブラリは入れていない。
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const MOTO = path.join(DIR, 'event_e_moto'), E = path.join(DIR, 'event_e');
const HABA = 1920, HINSHITSU = 0.85, PORT = 9361;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const zenbu = process.argv[2] === 'zenbu';

const list = fs.readdirSync(MOTO).filter(f => /\.png$/i.test(f)).sort().filter(f => {
  const o = path.join(E, f.replace(/\.png$/i, '.webp'));
  return zenbu || !fs.existsSync(o) || fs.statSync(o).mtimeMs < fs.statSync(path.join(MOTO, f)).mtimeMs;
});
if (!list.length) { console.log('書き出す絵はありません（全部そろっている）'); process.exit(0); }
console.log(`${list.length} 枚を書き出す`);

// event_e_moto のフォルダを file:// で開く（同じ所の絵を canvas で読むため、--allow-file-access-from-files を付ける）
const yuuza = path.join(process.env.TEMP || DIR, 'make_webp_chrome');
const chrome = spawn(CHROME, ['--headless=new', '--mute-audio', '--no-first-run', '--allow-file-access-from-files', '--user-data-dir=' + yuuza, '--remote-debugging-port=' + PORT, 'file:///' + MOTO.replace(/\\/g, '/') + '/'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws;
try {
  let t = null;
  for (let i = 0; i < 40 && !t; i++) { await sleep(500); try { t = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(x => x.type === 'page'); } catch (e) {} }
  if (!t) throw new Error('Chrome が開けなかった');
  ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const wait = new Map();
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } };
  const call = (method, params = {}) => new Promise(r => { const n = ++id; wait.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  await sleep(800);
  const kansuu = `async (f, haba, q) => {
    const im = new Image(); im.src = encodeURIComponent(f); await im.decode();
    const s = Math.min(1, haba / im.naturalWidth), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/webp', q));
    const u = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
    return u.slice(u.indexOf(',') + 1);
  }`;
  let mae = 0, ato = 0;
  for (const [i, f] of list.entries()) {
    const m = await call('Runtime.evaluate', { expression: `(${kansuu})(${JSON.stringify(f)}, ${HABA}, ${HINSHITSU})`, awaitPromise: true, returnByValue: true });
    const v = m.result && m.result.result && m.result.result.value;
    if (typeof v !== 'string') { console.log(`  書き出せなかった：${f}`, JSON.stringify(m.result && m.result.exceptionDetails || m).slice(0, 200)); continue; }
    const o = path.join(E, f.replace(/\.png$/i, '.webp'));
    fs.writeFileSync(o, Buffer.from(v, 'base64'));
    mae += fs.statSync(path.join(MOTO, f)).size; ato += fs.statSync(o).size;
    if ((i + 1) % 50 === 0) console.log(`  ${i + 1} / ${list.length}`);
  }
  console.log(`書き出した：PNG ${(mae / 1048576).toFixed(0)} MB → WebP ${(ato / 1048576).toFixed(1)} MB`);
} finally { if (ws) ws.close(); chrome.kill(); }
