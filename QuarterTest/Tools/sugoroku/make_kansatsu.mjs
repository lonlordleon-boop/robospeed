// 観察のページ（kansatsu.html）を作る（双六案 2026-12-11）。
// 公園のページ（../preview/park12.html）を読み、「見るだけの形」に必要な所だけ書き足して kansatsu.html に書き出す。
// 公園のページそのものは書き換えない。公園の側を直したら、これをもう一度走らせると観察にも入る。
//   使い方（このフォルダで）: node make_kansatsu.mjs
// 書き足す場所は、公園のページの中の決まった 1 行を目印にしている。目印が見つからない（公園の側が変わった）時は、止まってどの目印かを言う。
// 自動で遊ぶ仕組みの中身は kansatsu_add.js にある。
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let s = fs.readFileSync(path.join(here, '../preview/park12.html'), 'utf8').replace(/\r\n/g, '\n');
const add = fs.readFileSync(path.join(here, 'kansatsu_add.js'), 'utf8').replace(/\r\n/g, '\n');
let n = 0;
const rep = (a, b, what) => { const c = s.split(a).length - 1; if (c !== 1) throw new Error(`目印が ${c} か所（1 か所のはず）：${what}`); s = s.replace(a, () => b); n++; };

// 1) 絵・音・データは公園のフォルダから読む（このページは sugoroku フォルダにあるので、相対の読み先を preview へ向ける）
rep('<meta charset="utf-8">\n', '<meta charset="utf-8">\n<!-- このファイルは make_kansatsu.mjs が ../preview/park12.html から作る。直接直さない（直す所は make_kansatsu.mjs と kansatsu_add.js） -->\n<base href="../preview/">\n', 'meta charset');
rep('<title>公園マップ（12×12）</title>', '<title>観察：公園（双六案）</title>', 'title');

// 2) 見た目：公園のテスト用のパネルと説明は隠し、左上に 4 人の札を出す
rep('</style>\n', `  /* ---- 観察（双六案）---- */
  body.watch #hud{display:none}
  body.watch main{gap:0}
  #watchPanel{flex:none;width:300px;max-height:100vh;overflow:auto;padding:10px;display:flex;flex-direction:column;gap:6px;font-size:13px}
  @media (max-width:820px){ #watchPanel{width:auto;max-height:none} #watchCards{display:grid !important;grid-template-columns:1fr 1fr} body.watch #view{min-height:56vh} }
  #watchHead{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px;background:rgba(255,255,255,.95);border:1px solid var(--line);border-radius:8px;padding:6px 10px}
  #watchHead b{font-size:14.5px}
  #watchHead span{color:var(--sub);font-size:12.5px;flex:1}
  #watchCards{display:flex;flex-direction:column;gap:5px}
  .wcard{display:flex;flex-direction:column;gap:1px;text-align:left;font:inherit;color:var(--ink);background:rgba(255,255,255,.95);border:1px solid var(--line);border-left:5px solid #999;border-radius:8px;padding:6px 10px;cursor:pointer}
  .wcard:hover,.wcard.on{border-color:var(--accent)}
  #watchCards .wcard.on{background:#eef4fd;color:var(--ink);box-shadow:0 0 0 2px rgba(47,111,208,.25)}   /* 公園のページの button.on（青地に白字）を打ち消す */
  .wname{font-weight:700;font-size:14.5px}
  .wname small{font-weight:400;color:var(--sub);font-size:12px;margin-left:6px}
  .whost{font-style:normal;font-weight:700;font-size:11.5px;color:#8a5a00;background:#fff3d6;border-radius:4px;padding:1px 6px;margin-left:6px;white-space:nowrap}
  .wdo{font-size:13px}
  .wdo small{color:var(--sub);font-size:11.5px;margin-left:6px;white-space:nowrap}
  .wres{font-size:12.5px;color:#3d4350}
  .wres::before{content:'✓ ';color:#1f7a4d;font-weight:700}
  .wres i{font-style:normal;font-size:11.5px;font-weight:700;color:#1f7a4d;background:#e6f4ec;border-radius:4px;padding:1px 6px;margin-left:6px;white-space:nowrap}
  .wres i.dn{color:#b42318;background:#fdecea}   /* 下がった能力は赤（2026-12-12「赤に直して」） */
  .wst .up{color:#1f7a4d} .wst .down{color:#b42318}
  .wdo i{font-style:normal;font-size:11.5px;font-weight:700;color:#1f7a4d;background:#e6f4ec;border-radius:4px;padding:1px 6px;margin-left:6px}
  .wst{display:grid;grid-template-columns:repeat(6,1fr);gap:2px;margin-top:3px;font-variant-numeric:tabular-nums}
  .wst span{display:flex;flex-direction:column;align-items:center;font-size:14px;font-weight:700;line-height:1.25;border-radius:4px;padding:1px 0}
  .wst em{font-style:normal;font-weight:400;font-size:10.5px;color:var(--sub)}
  .wst .top{background:#fff3d6}
  /* 犬から逃げろ：誘導の案内 */
  #watchGuide{display:flex;flex-direction:column;gap:2px;background:#fff8e1;border:1px solid #f2c300;border-radius:8px;padding:7px 10px;font-size:13px;line-height:1.45}
  #watchGuide b{font-size:14px} #watchGuide small{color:var(--sub);font-size:12px;margin-top:2px}
  /* 対決マス：公園を映さないための札（始まる前は種目の名前、終わったあとは結果の表）。対決の場面の窓（z-index 7）より下、公園の絵と吹き出しより上 */
  #duelCover,#missionCover{position:absolute;inset:0;z-index:6;background:var(--bg);display:flex;align-items:center;justify-content:center}
  .dcBox{background:#fff;border:1px solid var(--line);border-radius:14px;padding:20px 28px 22px;width:min(92%,460px);text-align:center;box-shadow:0 4px 18px rgba(0,0,0,.08)}
  .dcTtl{font-size:14px;color:var(--sub);font-weight:700;letter-spacing:.08em}
  .dcGame{font-size:26px;font-weight:800;margin:2px 0 10px;color:var(--ink)}
  .dcSub{font-size:14px;color:var(--sub)}
  .dcRows{width:100%;border-collapse:collapse}
  .dcRows td{padding:9px 6px;border-top:1px solid var(--line);font-size:16px;text-align:left;color:var(--ink)}
  .dcRows td.pl{font-weight:800;font-size:18px;width:4.4em;font-variant-numeric:tabular-nums}
  .dcRows td.dl{text-align:right;font-weight:700;font-size:17px;font-variant-numeric:tabular-nums;white-space:nowrap}
  .dcRows i{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:7px}
  .dcUp{color:#1f7a4d!important} .dcDown{color:#b42318!important}
  /* 2026-12-11：4 人が公園の真ん中から始まるようになったので、案内の箱は右上へ寄せた（前は left:50%;top:50%;transform:translate(-50%,-50%) で真ん中。真ん中の 4 人が箱に隠れた） */
  #watchGuideBox{position:absolute;right:12px;top:12px;z-index:8;width:min(92%,470px);background:#fff;border:2px solid #f2c300;border-radius:14px;padding:16px 20px 18px;box-shadow:0 8px 30px rgba(0,0,0,.3);font-size:14.5px;line-height:1.6;color:var(--ink)}
  #watchGuideBox h3{margin:0 0 6px;font-size:19px} #watchGuideBox p{margin:4px 0} #watchGuideBox .lead{font-weight:700;font-size:16px;margin-top:10px}
  #watchGuideBox ol{margin:4px 0 6px;padding-left:22px} #watchGuideBox li{margin:3px 0}
  #watchGuideBox i{font-style:normal;font-weight:700;border-bottom:3px solid #999;white-space:nowrap}
  #watchGuideBox .sub{color:var(--sub);font-size:13px}
  #watchGuideBox button{display:block;margin:12px auto 0;font:inherit;font-size:16px;font-weight:700;padding:9px 44px;border-radius:10px;border:1px solid var(--accent);background:var(--accent);color:#fff;cursor:pointer}
  .wdo b{font-weight:700}
  #watchPanel.ms .wres{display:none}
  #watchBtns{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
  #watchBtns button,#watchBtns a{white-space:nowrap}
  #watchBtns button,#watchBtns a{font:inherit;font-size:13px;padding:6px 12px;border-radius:8px;border:1px solid var(--line);background:#fff;color:var(--ink);cursor:pointer;text-decoration:none}
  #watchBtns button:disabled{color:var(--sub);cursor:default}
</style>
`, '</style>');
rep('<main>\n  <div id="view">\n', `<main>
  <div id="watchPanel" style="display:none">
    <div id="watchHead"><b>公園のようす</b><span id="watchLabel">子どもたちが自分で遊びます</span></div>
    <div id="watchGuide" style="display:none"></div>
    <div id="watchCards"></div>
    <div id="watchBtns"><button id="watchAll" disabled>全体を見る</button><button id="watchAgain" style="display:none">もう一度見る</button><a id="watchHome" href="../sugoroku/index.html" style="display:none">双六案ハブへ</a></div>
  </div>
  <div id="view">
`, 'main の先頭');

// 3) 見るだけの形にする切り替え。4 人の名前・キャラ・能力は、双六の盤が ?kids=（JSON）で渡す。無ければ公園の仮の 4 人
rep("if (DUEL_ONLY) { window.PARKMAP_FORCE_GAME =", "const WATCH = true;   // 観察（双六案）：見るだけ。開始の演出・手番・対決は起こさない。お年寄り・シーソーの男の子の出来事は起きる（2026-12-11）\ndocument.body.classList.add('duelOnly', 'watch');\nif (DUEL_ONLY) { window.PARKMAP_FORCE_GAME =", 'DUEL_ONLY');
rep("// 単独で開いた時も、通しと同じ表示・同じ動きにする（ユーザーの指示 2026-09-27。", "if (WATCH) { try { const h = JSON.parse(new URLSearchParams(location.search).get('kids') || 'null'); if (Array.isArray(h) && h.length === CHARS.length) PARK_HANDOFF = h; } catch (e) { /* 読めない時は仮の 4 人 */ } }\n// 単独で開いた時も、通しと同じ表示・同じ動きにする（ユーザーの指示 2026-09-27。", 'PARK_TRIAL_KIDS の前');
rep("if (DUEL_ONLY) setTimeout(() => duelTest(DUEL_ONLY_N), 400); else if (PARK_HANDOFF) startIntro(false);", "if (WATCH) startWatch(); else if (DUEL_ONLY) setTimeout(() => duelTest(DUEL_ONLY_N), 400); else if (PARK_HANDOFF) startIntro(false);", '読み込みが済んだ時');
// お年寄り・シーソーの男の子の出来事（2026-12-11「おじいちゃんおばあちゃんのイベントや、シーソーのイベントも足して欲しい」）：公園のページの作りをそのまま動かす。
//   能力は公園の側の数（bigGain）ではなく、観察の結果（kansatsu_add.js の watchBig）として入れる。一枚絵は押さなくても自分で進み、「ターンはここまで」の行は出さない
// 対決マス（2026-12-12）：勝ち負けの能力は、公園の側の数（±3 ずつ）ではなく、観察の側（kansatsu_add.js の watchDuelSettle。±1 ずつ）で入れて、双六の盤へ知らせる
rep("function duelSettle(results, text, game) {", "function duelSettle(results, text, game) {\n  if (WATCH) return watchDuelSettle(results, text, game);\n", 'duelSettle');
// 対決マスでは公園を映さないので、負けた子が公園で 1 マスどく動きもしない（2026-12-12）
rep("function stepAside(l, from) {\n", "function stepAside(l, from) {\n  if (WATCH && WATCH_DUEL.want) return;\n", 'stepAside');
rep("function bigGain(i, key, quiet = false) {", "function bigGain(i, key, quiet = false) {\n  if (WATCH) return watchBig(i, key);", 'bigGain');
rep("if ($('optTurn').checked) bigGain(i, 'treasure');", "if (WATCH || $('optTurn').checked) bigGain(i, 'treasure');", '宝物を見つけた時');
rep("function showEventScene(key, lines, onClose, auto = false, charSrc = null) {", "function showEventScene(key, lines, onClose, auto = false, charSrc = null) {\n  if (WATCH) { auto = true; lines = lines.filter(L => !L.text.includes('ターンはここまで')); }\n", '一枚絵');
rep("function duelOff() { return MISSION.on ||", "function duelOff() { return WATCH || MISSION.on ||", 'duelOff');
rep("function updateRace(dt) {\n  RACE.t += dt;", "function updateRace(dt) {\n  if (WATCH) return;\n  RACE.t += dt;", 'updateRace');
rep("function flash(text) { $('msg')", "function flash(text) { if (WATCH && !watchTapOn()) return; $('msg')", 'flash');   // 犬から逃げろの間だけ、押した時の知らせ（「使えません」など）を出す → 2026-12-11：公園マスで、親の指示を待っている間も出す（watchTapOn）
rep("renderer.domElement.addEventListener('pointermove', ev => { hoverTile = pick(ev);", "renderer.domElement.addEventListener('pointermove', ev => { if (WATCH && !watchTapOn()) return; hoverTile = pick(ev);", 'pointermove');
rep("  if (introActive()) return introClick(ev);\n", "  if (WATCH && !watchTapOk()) return;   // 観察：押しても子どもは動かさない（回す・拡大はできる）。犬から逃げろの間は、選んだ人の子をマスへ走らせる。公園マスで親の指示を待っている間は、押したマスが指示になる（2026-12-11）\n  if (introActive()) return introClick(ev);\n", 'pointerup');
// 2026-12-11「対決の際でのポージングなんだけど、挙げた手が顔面に重なるのを何とかして欲しい」：意気込むポーズ（Duel_Ready）の右腕の向きを、キャラごとに動きを登録する所で直す（kansatsu_add.js の watchDuelPose）
rep("actions[c.name] = mixer.clipAction(retargetClip(c, src.rest, rest)); }));", "actions[c.name] = mixer.clipAction(WATCH && c.name === 'Duel_Ready' ? watchDuelPose(retargetClip(c, src.rest, rest), root) : retargetClip(c, src.rest, rest)); }));", '意気込むポーズ');
// 犬から逃げろ（最終の公園。2026-12-11）：終わったあとは、公園のステージ終わりの流れ（占い・費用・スクラッチ）へは行かず、結果を観察の札と双六の盤へ入れる
rep("  actOnTile(p.userData.tile);\n});", "  if (WATCH) return watchTap(p.userData.tile);\n  actOnTile(p.userData.tile);\n});", 'マスを押した時');
rep("  if (!byUser) setTimeout(stageEndFlow, 1800);", "  if (WATCH) return watchMissionEnd();\n  if (!byUser) setTimeout(stageEndFlow, 1800);", 'ミッションの終わり');
// 一枚絵が出ている間は、公園の時間を止める（絵で隠れている間に、ほかの子の遊びを見逃さないように）
rep("  const dt = rawDt * ($('optSlow').checked && !introActive() ? 0.4 : 1);", "  const dt = WATCH && document.querySelector('.evscene') ? 0 : rawDt * ($('optSlow').checked && !introActive() ? 0.4 : 1);", '一枚絵の間は止める');
// 2026-12-24「公園の絵がちらっと映るのをやめて欲しい」：対決だけを開いた時（?taiketsu=…）は、キャラを読み込んでいる間も公園が見えていた。ページのいちばん始めから、札で全体をおおう（中身は watchDuelCover が入れ替える）
rep('<div id="view">\n', `<div id="view">
    <script>if (['balloon', 'amida', 'daruma', 'nawa'].includes(new URLSearchParams(location.search).get('taiketsu'))) { const c = document.createElement('div'); c.id = 'duelCover'; c.style.cssText = 'position:fixed;z-index:99'; c.innerHTML = '<div class="dcBox"><div class="dcTtl">対決</div><div class="dcSub">用意しています…</div></div>'; document.getElementById('view').appendChild(c); }</script>
`, '対決だけの時の始めの札');
rep("  updateTurn(dt);\n  updateRace(dt);\n", "  updateTurn(dt);\n  updateWatch(dt);\n  updateRace(dt);\n", '描画の輪');
rep("// ---- 描画 ----\n", add + "// ---- 描画 ----\n", '描画の前');
// 描画の輪に名前を付ける（隠れている間は止め、見せる時にまた回すため）
rep("renderer.setAnimationLoop(() => {\n  const rawDt", "const WATCH_LOOP = () => {\n  const rawDt", '描画の輪の始め');
rep("});\n</script>", "};\nrenderer.setAnimationLoop(WATCH_LOOP);\n</script>", '描画の輪の終わり');

// 4) 園児期の 5 人は、歩きを直した版（2026-12-05。meshy7.html の 元気 v18・お嬢 v16・秀才 v17・ギャル v14・わんぱく v21）を読む
[['0ea6bb97-c953-4bbc-9de1-37c7757c9407', 'dd7f5a33-0465-4541-bd62-943f79ee48c3', '元気'], ['f94037ad-5ef8-4b93-bddf-f35e71395e9e', 'cd9879f4-d9ab-443d-8131-cdc62176d3b5', 'お嬢'],
 ['cdb0b8e8-45e1-415d-b895-7e9a5e77fce8', 'c3aacf9a-a6b5-438a-abbc-f21d23820e16', '秀才'], ['746dcb98-e8cb-49cd-94ad-f1a5afe8212b', 'c26b1fb0-c327-4ca4-983c-c4842fcec0aa', 'ギャル'],
 ['d0594ee3-11fc-4ee8-8a32-216193527341', 'a0b675fb-d663-4b2c-aabb-e1d9b2f86f80', 'わんぱく']].forEach(([a, b, who]) => rep(`'${a}.zip'`, `'${b}.zip'`, who + ' のモデル'));

fs.writeFileSync(path.join(here, 'kansatsu.html'), s);
console.log('作った kansatsu.html  書き足した所 ' + n + ' か所  ' + s.length + ' 文字');
