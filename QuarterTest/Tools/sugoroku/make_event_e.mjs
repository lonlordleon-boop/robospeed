// イベントの絵（背景の上に重ねる、キャラごとの透明の PNG）の「中身のはんい」を測って、event_e_data.js に書き出す。
//   使い方： node make_event_e.mjs      （Tools/sugoroku の中で。event_e/<イベント>_<キャラ>.png を全部読む）
//
// なぜ要るか：絵は 1 枚ずつ作るので、同じ場面でもキャラごとに、わくの中の位置と大きさが少しずつ違う。
//   わくで置くと、性格を切り替えた時にキャラが動いたり、大きさが変わったりする。
//   そこで、透明でない部分（中身）のはんいを測っておき、event.html は「中身」の位置と大きさで置く。
//   絵を作り直したら、このスクリプトを回し直す（数字は絵から測るので、手では書かない）。
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
// 2026-12-13：ページが読む絵は event_e/ の WebP になった（make_webp.mjs）。測るのは、元の PNG を置いた event_e_moto/。
//   WebP は幅を 1920 に縮めてあるが、置き場所は割合で決めるので、元の PNG で測った数字のままでよい。前は path.join(DIR, 'event_e')
const E = path.join(DIR, 'event_e_moto');
const CHARA = ['genki', 'shusai', 'ojou', 'gal', 'art', 'wanpaku'];
const SHIKII = 40;   // これより濃い点を「中身」と数える（0〜255）。ふちのぼかしや、うすい影は入れない

// PNG を RGBA に開く（8 ビットの RGB・RGBA、インターレースなしだけ。Nano Banana 3 の出力はこれ）
function yomu(file) {
  const b = fs.readFileSync(file); let p = 8, w = 0, h = 0, ct = 0, bd = 0, il = 0; const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), typ = b.toString('ascii', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (typ === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bd = d[8]; ct = d[9]; il = d[12]; }
    if (typ === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  if (bd !== 8 || (ct !== 6 && ct !== 2) || il) throw new Error(`読めない形の PNG：${file}（深さ ${bd}・型 ${ct}・インターレース ${il}）`);
  const ch = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), st = w * ch, a = new Uint8Array(w * h).fill(255);
  let prev = Buffer.alloc(st);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)], line = Buffer.from(raw.subarray(y * (st + 1) + 1, (y + 1) * (st + 1)));
    for (let i = 0; i < st; i++) {
      const l = i >= ch ? line[i - ch] : 0, u = prev[i], c = i >= ch ? prev[i - ch] : 0; let v = line[i];
      if (f === 1) v += l; else if (f === 2) v += u; else if (f === 3) v += (l + u) >> 1;
      else if (f === 4) { const pp = l + u - c, pa = Math.abs(pp - l), pb = Math.abs(pp - u), pc = Math.abs(pp - c); v += (pa <= pb && pa <= pc) ? l : (pb <= pc ? u : c); }
      line[i] = v & 255;
    }
    if (ch === 4) for (let x = 0; x < w; x++) a[y * w + x] = line[x * 4 + 3];
    prev = line;
  }
  return { w, h, a, toumei: ch === 4 };
}

const out = {}, chuui = [];
for (const f of fs.readdirSync(E).sort()) {
  // 2026-12-13：小学期のイベントは id に _ が入る（s_dodge など）ので、キャラの前の _ までを全部 id とみなす。前は /^([a-z0-9]+)_([a-z]+)\.png$/（_ の無い id だけ読んでいた）
  const m = /^([a-z0-9][a-z0-9_]*)_([a-z]+)\.png$/.exec(f);   // _mihon_… （見本）は頭が _ なので、ここで外れる
  if (!m || !CHARA.includes(m[2]) || m[1] === 'settei' || m[1] === 'shousettei') continue;   // settei_<キャラ>.png・shousettei_<キャラ>.png（小学期）は設定画（重ねる絵ではない）
  const A = yomu(path.join(E, f)); let x0 = A.w, y0 = A.h, x1 = -1, y1 = -1, su = 0;
  for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) if (A.a[y * A.w + x] > SHIKII) { su++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) { chuui.push(`${f}：中身が無い（全部が透明）`); continue; }
  if (!A.toumei || su > A.w * A.h * 0.95) chuui.push(`${f}：背景が透明になっていない`);
  // 16:9 の絵は、枠いっぱいに置くアップの絵（小学期。2026-12-13）。わざと下のふちまで描くので、ふちの注意は出さない
  if (A.w / A.h < 1.7 && (x0 === 0 || y0 === 0 || x1 === A.w - 1 || y1 === A.h - 1)) chuui.push(`${f}：中身が絵のふちに当たっている（切れているかもしれない）`);
  out[`${m[1]}_${m[2]}`] = [A.w, A.h, x0, y0, x1, y1];
}
const keys = Object.keys(out);
const txt = `// make_event_e.mjs が書き出す。手で直さない。
// イベントの絵（event_e/<イベント>_<キャラ>.png）の [絵の幅, 絵の高さ, 中身の左, 上, 右, 下]（単位はピクセル）
const EVENT_E = {
${keys.map(k => `  ${k}: [${out[k].join(', ')}],`).join('\n')}
};
`;
fs.writeFileSync(path.join(DIR, 'event_e_data.js'), txt);
console.log(`event_e_data.js に ${keys.length} 枚ぶんを書いた`);
const ev = [...new Set(keys.map(k => k.replace(/_[a-z]+$/, '')))];   // 前は k.split('_')[0]（_ の入った小学期の id が切れてしまう）
for (const e of ev) { const nai = CHARA.filter(c => !out[`${e}_${c}`]); if (nai.length) chuui.push(`${e}：絵が無いキャラ ${nai.join('・')}`); }
console.log(chuui.length ? '気をつける所：\n  ' + chuui.join('\n  ') : '気をつける所：なし');
