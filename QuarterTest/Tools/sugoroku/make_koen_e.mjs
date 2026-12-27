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
// 時期ごとの娘の体（2026-12-27「対決の体もそろえて」）。小学期・中学期の盤が鉄骨あみだを開く時は ?karada=shou・chuu を付けるので、その時期の体（kid_karada.js）にする。無ければ、今までどおり幼稚園児
rep('<script src="../sugoroku/koen_e_add.js"></script>', '<script src="../sugoroku/kid_karada.js"></script>\n<script src="../sugoroku/koen_e_add.js"></script>', '体の表');
rep("function kidSrc(genre, color) {", "const KARADA = window.KID_KARADA && KID_KARADA[new URLSearchParams(location.search).get('karada')] || null;   // 時期ごとの娘の体（kid_karada.js）。幼児期は null\nfunction kidSrc(genre, color) {", '体を選ぶ');
rep("  const G = GENRES[genre], m = !KIDS_OLD && KIDS_M7[G.name];\n", "  const G = GENRES[genre], m = !KIDS_OLD && KIDS_M7[G.name], w = KARADA && KARADA.kids[G.name];\n  if (w) return { url: CDN + w[0] + '.zip', tex: CDN + w[1][color] + '.jpg', scaleAdj: 1 };\n", '体の読み先');
rep("const kidSizeAdj = ch => (!KIDS_OLD", "const kidSizeAdj = ch => (!KARADA && !KIDS_OLD", '大きさの手直し');
// 絵の部品が細かいので、縮め方を 2 段弱める（盤の街と同じ）
// 2026-12-27：幼児期の娘も SD になり、下の 2 つは kansatsu.html に入れた（どの時期の体にも効く）
// rep("    m.userData.kid = true; m.needsUpdate = true; }); });\n", "    m.userData.kid = true; m.needsUpdate = true;\n    if (KARADA) { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\\n diffuseColor *= texture2D(map, vMapUv, -2.0);\\n#endif'); }; m.customProgramCacheKey = () => 'kid-kukkiri'; } }); });\n", 'くっきり');
// rep("t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace;\n", "t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; if (KARADA) t.anisotropy = 8;\n", '絵');
// 小学生の体は背骨が 2 本（腰 → Spine → Spine02 → 首。幼児・中学生は 腰 → Spine02 → Spine01 → Spine → 首）。下の 1 本はそのまま、上の 2 本の曲がりは 1 本にまとめて写す
rep("function retargetClip(clip, src, dst) {\n", `function sebone2(clip, src) {
  const T = n => clip.tracks.find(t => t.name === n + '.quaternion'), a = T('Spine02'), b = T('Spine01'), c = T('Spine'); if (!a || !b || !c) return null;
  const sa = (n, q) => { const S = src[n]; return q.premultiply(S.q.clone().invert()).premultiply(S.arm).multiply(S.arm.clone().invert()); };   // 素の姿勢からの回転（体の空間で）
  const ib = b.createInterpolant(), v = c.values.slice(), q = new THREE.Quaternion(), p = new THREE.Quaternion();
  for (let i = 0; i < c.times.length; i++) sa('Spine01', q.fromArray(ib.evaluate(c.times[i]))).multiply(sa('Spine', p.fromArray(c.values, i * 4))).toArray(v, i * 4);
  const w = a.values.slice(); for (let i = 0; i < w.length; i += 4) sa('Spine02', q.fromArray(a.values, i)).toArray(w, i);
  return { Spine: [a.times, w], Spine02: [c.times, v] };   // 受け側の骨の名前 → 体の空間での回転
}
function retargetClip(clip, src, dst) {
`, '背骨 2 本');
rep("  const ratio = dst.Hips.p.length() / Math.max(1e-6, src.Hips.p.length());\n  clip.tracks.forEach(tr => {\n    const [name, prop] = tr.name.split('.');\n", `  const ratio = dst.Hips.p.length() / Math.max(1e-6, src.Hips.p.length());
  const se2 = !dst.Spine01 && dst.Spine02 && src.Spine01 ? sebone2(clip, src) : null;
  if (se2) Object.entries(se2).forEach(([n, [times, w]]) => { const D = dst[n], ai = D.arm.clone().invert(), v = w.slice();
    for (let i = 0; i < v.length; i += 4) q.copy(D.q).multiply(ai).multiply(d.fromArray(w, i)).multiply(D.arm).normalize().toArray(v, i);
    tracks.push(new THREE.QuaternionKeyframeTrack(n + '.quaternion', times.slice(), v)); });
  clip.tracks.forEach(tr => {
    const [name, prop] = tr.name.split('.'); if (se2 && se2[name] && prop === 'quaternion') return;
`, '背骨 2 本を使う');
// 鉄骨あみだ：頭の大きさは幼児期と同じで、背だけ伸ばす（幼児は 0.934 m を 1.7 に映している）
rep("    const k2 = 1.7 / Math.max(0.1, top * 1.25) * kidSizeAdj(ch);\n", "    const k2 = KARADA ? (KARADA.kids[GENRES[ch.genre].name][2] || 1) * 1.7 / 0.934 / s0 : 1.7 / Math.max(0.1, top * 1.25) * kidSizeAdj(ch);\n", 'あみだの背');
// VS の画面の背：新しい体は、わんぱくの待機が腰を落とした構えなので、その場で測らず、体の表の背で合わせる
rep("    const k2 = tall / Math.max(0.1, top * 1.25) * kidSizeAdj(ch);\n", "    const k2 = KARADA ? tall / KARADA.se * (KARADA.kids[GENRES[ch.genre].name][2] || 1) / r.scale.x : tall / Math.max(0.1, top * 1.25) * kidSizeAdj(ch);\n", 'VS の背');
// 対決の動き（意気込むポーズなど）が娘に付いてから始める。前は、体が先に読み終わると、VS の画面が待機のままだった。4 秒待っても付かない時は、そのまま始める
rep("if (WATCH) startWatch(); else", "if (WATCH) Promise.race([Promise.all([SWING_SRC, PLAY_SRC, OLD_CLIP_SRC].map(p => p && p.catch(() => null))), new Promise(r => setTimeout(r, 4000))]).then(() => setTimeout(startWatch)); else", '動きを待つ');
fs.writeFileSync(path.join(here, 'koen_e.html'), s);
console.log('koen_e.html を書き出した（差し込み ' + n + ' か所）');
