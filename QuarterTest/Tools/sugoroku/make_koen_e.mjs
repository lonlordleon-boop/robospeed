// 公園の「1 枚絵＋動く物だけポリゴン」の試しのページ（koen_e.html）を作る（双六案 2026-12-14）。
// 2026-12-14「うん、幼児期の公園で1枚試して。３Dも一応、残してはおいてね。」
// → 3D の公園（kansatsu.html）は書き換えない。kansatsu.html を読み、koen_e_add.js を差し込んだ写しを koen_e.html に書き出す。
//   kansatsu.html を作り直したら（make_kansatsu.mjs）、これももう一度走らせる。
//   使い方（このフォルダで）: node make_koen_e.mjs
//   絵は koen_e_data.js（window.KOEN_E に data URL）。file:// で開くので、絵のファイルを直接は読めない。
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
let s = fs.readFileSync(path.join(here, 'kansatsu.html'), 'utf8').replace(/\r\n/g, '\n');
let n = 0;
const rep = (a, b, what) => { const c = s.split(a).length - 1; if (c !== 1) throw new Error(`目印が ${c} か所（1 か所のはず）：${what}`); s = s.replace(a, () => b); n++; };

rep('<title>観察：公園（双六案）</title>', '<title>公園の 1 枚絵の試し（双六案）</title>', 'title');
// base が ../preview/ なので、sugoroku の物は ../sugoroku/ から読む
// settei.js：音の大きさ・公園の曲（ホームの設定。2026-12-26）
// koen_e_kasane_data.js（koen_e6 の上で遊具を消した直しの絵）は、背景を描き直したので読まない（2026-12-14「レイヤーで消すより描き直す方が良いな」）
rep('<script type="importmap">', '<script src="../sugoroku/settei.js"></script>\n<script src="../sugoroku/koen_e_add.js"></script>\n<script src="../sugoroku/koen_e_data.js"></script>\n<script src="../sugoroku/koen_e_toshiyori_data.js"></script>\n<script type="importmap">', 'importmap');
rep('  mergeStaticScenery(root);        // 動かない景色をまとめる（ここより後で個別に触らないこと）\n',
    '  if (window.__koenMaeMatome) window.__koenMaeMatome({ THREE, root, SEESAW, BARS });   // 1 枚絵の試し：まとめる前に、ポリゴンで残す物を抜く（koen_e_add.js）\n' +
    '  mergeStaticScenery(root);        // 動かない景色をまとめる（ここより後で個別に触らないこと）\n' +
    '  if (window.__koenE) window.__koenE({ THREE, root, scene, cam, controls, renderer, N, T });   // 1 枚絵の試し（koen_e_add.js）\n', 'mergeStaticScenery');
// お年寄りのモデルを koen_e_add.js に知らせる（2026-12-14：お年寄りは絵に描き、3D は奥行きだけにする）
rep('      ELDERS[name] = { obj: o, c, r };\n', '      ELDERS[name] = { obj: o, c, r };\n      if (window.__koenElder) window.__koenElder(o);   // 1 枚絵の試し（koen_e_add.js）\n', 'ELDERS');
// CPU の子の一枚絵は見せない（2026-12-26「公園や学校でも、CPUのイベント絵は見せなくていい」）。出来事と能力の動きは同じで、絵と文だけをとばす。前は、CPU の子の絵も自動で流していた
rep("function showEventScene(key, lines, onClose, auto = false, charSrc = null) {\n", "function showEventScene(key, lines, onClose, auto = false, charSrc = null) {\n  if (auto) return onClose();        // CPU の子：絵は見せない（2026-12-26）\n", 'showEventScene');
// 本番の見た目（koen_e_honban.js。2026-12-26）
rep('</style>\n\n<header>', '</style>\n<script src="../sugoroku/koen_e_honban.js"></script>\n\n<header>', '見た目');
rep("  const sig = JSON.stringify(rows); if (sig === WATCH_ST.sig) return;", "  if (window.__koenHonban) window.__koenHonban(watchHandOn(), dm);\n  const sig = JSON.stringify(rows); if (sig === WATCH_ST.sig) return;", '札');
rep('<ol><li>左の札を押して、', '<ol><li>札を押して、', '案内の札');   // 札は四隅にある
// 対決の舞台は、VS の画面の間に作っておく（2026-12-26「何かがチラリと見える」：前は、舞台へ移る時に作り、背景の絵が読めるまでの 0.2 秒、箱で組んだ前の舞台が見えていた）
rep("  if (m.type !== 'kansatsu-stats') return;\n", "  if (m.type !== 'kansatsu-stats') return;\n  if (m.duel === 'balloon' && !ROOM.built) buildRoom(); if (m.duel === 'amida' && !AM.built) buildAmidaStatic(); if (m.duel === 'nawa' && !NW.built) buildNawa(); if (m.duel === 'daruma' && !DR.built) buildDaruma();\n", '舞台を先に作る');
// 双六の盤で変身した子を、公園の娘にも（2026-12-26。盤は henshin.js）。公園の中の演出はせず、隠れている間にモデルだけ入れ替える。遊んでいる途中なら、終わるまで待つ
rep("  if (m.type !== 'kansatsu-stats') return;\n", "  if (m.type === 'kansatsu-genre') { if (Array.isArray(m.genre)) m.genre.forEach((g, i) => watchKawaru(i, g)); return; }\n  if (m.type !== 'kansatsu-stats') return;\n", '変身の知らせ');
rep('function watchSetStats(list) {', `async function watchKawaru(i, name) {
  const ch = CHARS[i], to = GENRES.findIndex(g => g.name === name); if (!ch || to < 0) return;
  ch.kawaruTo = to; if (to === ch.genre) return;
  let model; try { model = await loadGenreModel(to, i); } catch (e) { return; }                        // 読めない時は、前の姿のまま遊べる
  while (!ch.root || ch.segs || ch.ride || ch.act) await new Promise(r => setTimeout(r, 300));
  if (ch.kawaruTo !== to || ch.genre === to) return;
  const y = ch.root.position.y + ch.footY; swapModel({ i, to, model }); ch.root.position.y = y - ch.footY; ch.persona = GENRE_STAT[to]; ch.pendingPersona = null;
  const src = kidSrc(to, i); ch.url = src.url; ch.tex = src.tex; ch.scaleAdj = src.scaleAdj; WATCH_ST.sig = '';
}
function watchSetStats(list) {`, '変身の入れ替え');
fs.writeFileSync(path.join(here, 'koen_e.html'), s);
console.log('koen_e.html を書き出した（差し込み ' + n + ' か所）');
