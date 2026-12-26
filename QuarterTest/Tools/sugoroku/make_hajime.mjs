// 通しの「はじまり」のページを作る（双六案 2026-12-12）。
//   「乳児期は作り直しだが、スタート画面からの流れは前の開発段階と同じと思ってもらっていい。詳しくはpreviewフォルダーのdesign.htmlを見て欲しい。
//     ということで、スタートから乳児期、小学期を繋げて欲しい。」
//   → 聞いて決めてもらった事：「小学期」は今の盤（board.html）のこと／乳児期は、作り直すまで、前の乳児期の双六をそのまま入れる／作り方は観察のページと同じ（preview は書き換えない）。
// 前の開発段階のページ（../preview/opening.html・../preview/babysugoroku.html）を読み、つなぎ先だけ書き替えて、このフォルダに書き出す。
//   hajime.html：タイトル → 人数 → 遊ぶ長さ（2026-12-24）→ 名前・お父さん役かお母さん役か → 誕生の絵と 1 千万円 → 願い → （乳児期の双六へ）
//     2026-12-12「通しの乳児期を新しい盤に切り替えて」：行き先を、前の乳児期の双六（nyuuji.html）から、新しい乳児期の盤（board_nyuuji.html）にした。
//     nyuuji.html は、前と同じく作るが、通しからは通らない（ハブからも開いていない写し）
//   nyuuji.html：乳児期の双六 → ハイハイレース → 1 歳の誕生日・選び取りのカード・変身 → （幼児期の双六 board.html へ）
// 前のページそのものは書き換えない。前の側を直したら、これをもう一度走らせると写しにも入る。
//   使い方（このフォルダで）: node make_hajime.mjs
// 書き足す場所は、前のページの中の決まった 1 行を目印にしている。目印が見つからない（前の側が変わった）時は、止まってどの目印かを言う。
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));

function make(from, to, edits) {
  let s = fs.readFileSync(path.join(here, '../preview/' + from), 'utf8').replace(/\r\n/g, '\n'), n = 0;
  const rep = (a, b, what) => { const c = s.split(a).length - 1; if (c !== 1) throw new Error(`${from}：目印が ${c} か所（1 か所のはず）：${what}`); s = s.replace(a, () => b); n++; };
  // 絵・音・データは前のフォルダから読む（このページは sugoroku フォルダにあるので、相対の読み先を preview へ向ける）
  rep('<meta charset="utf-8">\n', `<meta charset="utf-8">\n<!-- このファイルは make_hajime.mjs が ../preview/${from} から作る。直接直さない（直す所は make_hajime.mjs） -->\n<base href="../preview/">\n`, 'meta charset');
  rep('  <a href="index.html">← ハブへ戻る</a>', '  <a href="../sugoroku/tooshi.html">← 通しの入口へ戻る（双六案）</a>', 'ハブへ戻る');
  edits(rep, g => { s = g(s); });
  fs.writeFileSync(path.join(here, to), s);
  console.log(`${to} を書いた（${from} から。書き足し ${n} か所・${s.length} 文字）`);
}

// ---- はじまりに足す、遊ぶ長さの画面（2026-12-24）----
//   目安の時間は、2026-12-24 の通しの実測（1 人 33.3 分・4 人 55.4 分＝標準・CPU 普通）から。CPU を速くすると 1 人の CPU につき 2.8 分（みじかいは 2.3 分）短い。みじかいは、周の数の計算（約 14 周 → 約 10 周）から。
//   小学期の「対決」「みんなで」を作ったら 3〜6 分延びるので、MODE_FUN を直す
const MODE_CSS = String.raw`  /* 遊ぶ長さ（双六案 2026-12-24） */
  .modes{display:grid;grid-template-columns:1fr 1fr;gap:2cqw;width:min(80cqw,820px)}
  .mode{font:inherit;text-align:left;padding:1.8cqw 2.2cqw;background:#fff;border:3px solid var(--line);border-radius:14px;cursor:pointer;color:var(--ink);display:flex;flex-direction:column;gap:.4cqw}
  .mode:hover{border-color:#b6bdca}
  .mode.on{border-color:var(--accent);background:#f2f7ff}
  .mode b{font-size:clamp(17px,2.8cqw,34px);line-height:1.3}
  .mode strong{font-size:clamp(15px,2.2cqw,27px);color:var(--accent)}
  .mode span{font-size:clamp(12px,1.5cqw,18px);color:var(--sub);line-height:1.5}
  .hayasa{display:flex;align-items:center;gap:1cqw;font-size:clamp(13px,1.7cqw,20px);font-weight:600}
  .hayasa[hidden]{display:none}
  .hayasa button{font:inherit;padding:.25em 1.2em;border:2px solid var(--line);background:#fff;border-radius:99px;cursor:pointer;color:var(--ink)}
  .hayasa button.on{border-color:var(--accent);background:var(--accent);color:#fff}
`;
const MODE_HTML = String.raw`    <!-- 遊ぶ長さ（双六案 2026-12-24） -->
    <section class="scr soft" id="sMode" hidden>
      <p class="ttl">どのくらい遊びますか？</p>
      <div class="modes" id="modeBtns" role="group" aria-label="遊ぶ長さ">
        <button type="button" class="mode" data-m="mijikai"><b>みじかい</b><strong></strong><span>小学期は、駅前のゴールまでの道が短くなります</span></button>
        <button type="button" class="mode" data-m="hyoujun"><b>標準</b><strong></strong><span>小学期は長い道。出来事がたくさん起きます</span></button>
      </div>
      <div class="hayasa" id="hayasa" role="group" aria-label="CPU の番の速さ">CPU の番<button type="button" data-f="1">速い</button><button type="button" data-f="0">普通</button></div>
      <div class="row"><button class="btn" id="modeBack">人数にもどる</button><button class="btn primary" id="modeOk">決定</button></div>
    </section>
`;
const MODE_JS = String.raw`// ---- 遊ぶ長さと、CPU の番の速さ（双六案 2026-12-24）----
const SETTEI = { mode: 'hyoujun', fast: OTOSET.v.fast };   // 速さの最初は、ホームの設定（settei.js）で選んだ方
const MODE_FUN = { mijikai: { hito1: 22.8, hito: 9, osoi: 2.3 }, hyoujun: { hito1: 25, hito: 10.1, osoi: 2.8 } };   // 目安の分：1 人の時／人が 1 人増えるごと／CPU を普通の速さにした時の、CPU 1 人ごと
let modeN = 1;
function modeDasu() {
  document.querySelectorAll('#modeBtns .mode').forEach(b => {
    const f = MODE_FUN[b.dataset.m], on = b.dataset.m === SETTEI.mode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    b.querySelector('strong').textContent = '約 ' + Math.round((f.hito1 + f.hito * (modeN - 1) + (SETTEI.fast ? 0 : f.osoi * (4 - modeN)))) + ' 分';
  });
  document.querySelectorAll('#hayasa button').forEach(b => { const on = (b.dataset.f === '1') === SETTEI.fast; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  $('hayasa').hidden = modeN === 4;   // 4 人とも人の時は、CPU がいない
}
function modeHe(n) { modeN = n; modeDasu(); show('sMode'); $('modeOk').focus(); }
document.querySelectorAll('#modeBtns .mode').forEach(b => b.onclick = () => { SETTEI.mode = b.dataset.m; modeDasu(); });
document.querySelectorAll('#hayasa button').forEach(b => b.onclick = () => { OTOSET.set('fast', b.dataset.f === '1'); });
OTOSET.kiku(v => { SETTEI.fast = v.fast; modeDasu(); });
$('modeBack').onclick = () => show('sCount');
$('modeOk').onclick = () => startGame(modeN);
`;

// ---- 見た目をホーム画面にそろえる（2026-12-26「OK、全部進めて、見た目もホームにそろえて」）----
//   画面いっぱいに出し、ホームの背景をぼかした上に、クリーム色の札。押す所はホームと同じオレンジ。試作の見出し・説明・かかった時間は隠す（消してはいない）
//   大きさの単位 cqw（16:9 の枠の幅の 1%）は、枠が画面いっぱいになったので、画面に 16:9 を収めた時の幅の 1%（--k）に読み替える（下の zenbu）
const HOME_CSS = String.raw`
  /* ---- ホームにそろえる（双六案 2026-12-26） ---- */
  :root{--ink:#5b4032;--sub:#75574a;--line:#ead9c6;--accent:#cf5a10}
  body{overflow:hidden;background:#f3e6dc} main{padding:0;margin:0;max-width:none} h1,.lead,main>label,main>.card,#sumTime{display:none!important}
  #stage{position:fixed;inset:0;overflow:clip;width:auto;aspect-ratio:auto;border:0;border-radius:0;container-type:size;background:#f7ece3}
  #stage::before{content:"";position:absolute;inset:-24px;background:url(../sugoroku/menu_e/ho_youji.webp) 50% 60%/cover;filter:blur(7px) brightness(1.06);opacity:.85}
  .scr{--k:min(1cqw,1.778cqh)}
  .scr.soft{inset:auto;left:50%;top:50%;transform:translate(-50%,-50%);width:max-content;max-width:calc(100% - 24px);max-height:calc(100% - 20px);overflow:auto;justify-content:safe center;
    background:rgba(255,250,244,.96);border-radius:26px;box-shadow:0 0 0 3px #fff,0 14px 40px rgba(80,45,25,.32);padding:calc(2.6 * var(--k)) calc(4 * var(--k))}
  .scr.soft{animation:fudaIn .28s ease-out} @keyframes fudaIn{from{opacity:0;margin-top:14px}} @media (prefers-reduced-motion:reduce){.scr.soft{animation:none}}
  header{position:fixed;inset:0 0 auto;z-index:5;max-width:none;padding:12px;display:flex;justify-content:space-between;pointer-events:none}
  header>a,header>button{pointer-events:auto;margin:0;height:46px;border:1.5px solid #fff;border-radius:99px;background:rgba(255,250,245,.9);box-shadow:0 4px 12px rgba(80,45,25,.24);color:var(--ink);font:700 15px/1 inherit;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:6px;padding:0 18px;text-decoration:none}
  header>button{width:46px;padding:0;justify-content:center} header>button img{height:28px}
  button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #2f6fd0;outline-offset:2px}
  .btn{border:0;border-radius:99px;background:#eadfd2;font-weight:800;min-height:44px;padding:.5em 1.6em} .btn:hover{filter:brightness(1.04)}
  .btn.primary{background:linear-gradient(#e8761c,#cf5a10);box-shadow:0 4px 0 #a8450a,0 8px 14px rgba(80,40,10,.25);text-shadow:0 1px 2px rgba(110,40,0,.5)} .btn.primary:active{transform:translateY(3px);box-shadow:0 1px 0 #a8450a}
  #countBtns{gap:calc(1.6 * var(--k))} #countBtns .btn{display:flex;flex-direction:column;align-items:center;gap:8px;min-width:max(132px,calc(14 * var(--k)));padding:14px 12px 12px;border-radius:20px;font-size:clamp(17px,calc(2.1 * var(--k)),27px);background:#fff;color:var(--ink);text-shadow:none;box-shadow:0 0 0 2px var(--line),0 4px 0 #e3c3a2} #countBtns .btn:hover,#countBtns .btn:focus-visible{box-shadow:0 0 0 3px #f79a35,0 4px 0 #e3c3a2}
  .kaoN{display:flex;justify-content:center} .kaoN img{width:46px;height:46px;border-radius:50%;border:3px solid var(--iro);background:#d9ecfa} .kaoN img+img{margin-left:-20px}
  .mode{border-radius:20px;border-color:var(--line)} .mode.on{background:#fff3e6} .mode:hover,.choice:hover{border-color:#f79a35;background:#fff9f1}
  .hayasa button,.cands button,.parentSel button{min-height:40px} .cands button{background:#fff;font-size:clamp(13px,calc(1.3 * var(--k)),16px);padding:.15em .9em}
  .nameBox{background:none;border:0;padding:0!important} .nameBox input{background:#fff;color:var(--ink);border:2px solid var(--line);border-radius:12px}
  .choice{border-radius:18px;border-color:var(--line);min-height:48px;box-shadow:0 3px 0 #ead0b4} .choice i{background:#ffe6cd;color:#a8450a}
  .bar{background:#efe3d5} table.sum th{background:#f7ebdc} #viewer{background:radial-gradient(circle at 50% 45%,#fff,#fdeedd);width:calc(30 * var(--k));height:calc(38 * var(--k))} #result{max-width:calc(100% - 230px)}
  #sTitle .btn{font-size:clamp(18px,calc(2.4 * var(--k)),30px)} #sTitle{position:absolute}
  @media (max-aspect-ratio:1/1){
    .scr.soft{width:calc(100% - 24px);max-height:calc(100% - 140px);padding:22px 16px;gap:16px} .ttl{font-size:20px} .sub{font-size:13px}
    #countBtns{display:grid;grid-template-columns:1fr 1fr;gap:12px;width:100%} .modes{grid-template-columns:1fr;width:100%;gap:12px} .mode{padding:12px 16px}
    .nameBox{width:100%;grid-template-columns:auto minmax(0,1fr);gap:10px 12px} .nameBox input{font-size:18px} .cands{gap:7px;margin-top:-2px} .parentSel{gap:8px} .parentSel button{padding:.25em .9em}
    .choices{grid-template-columns:1fr;width:100%;gap:10px} .choice{padding:9px 14px;gap:12px;font-size:15px}
    #result{flex-direction:column;gap:14px} #result{max-width:none} #viewer{width:100%;height:min(26cqh,280px);flex:none} .resBox{width:100%;gap:8px} .stats{font-size:14px;gap:4px 10px}
    #birth{justify-content:center;gap:14px} #birthCanvas{position:static;height:auto;object-fit:contain;box-shadow:0 0 0 3px #fff,0 10px 26px rgba(80,45,25,.3)} .money{top:70px;right:12px} .msgWin{margin:0;width:calc(100% - 24px);min-height:110px;padding:14px 18px;font-size:17px}
    table.sum{width:100%} table.sum tbody,table.sum tr{display:block} table.sum tr{padding:8px 12px;border-bottom:1px solid var(--line)} table.sum tr:first-child{display:none} table.sum td{display:inline-block;white-space:normal;border:0;padding:2px 12px 2px 0;font-size:14px}
    .logoWrap img{width:88cqw} #sTitle{gap:26px}
  }
  @media (max-height:520px) and (min-aspect-ratio:1/1){
    header>a{width:46px;padding:0;justify-content:center} header>a span{display:none} .scr.soft{max-width:calc(100% - 140px);padding:10px 22px;gap:8px;border-radius:20px} .ttl{font-size:18px} .btn{min-height:40px}
    .hayasa button,.cands button{min-height:32px} #sName .nameBox{gap:4px 14px;padding:0} #sName{gap:6px} .nameBox{width:min(64cqw,560px)} .nameBox input{font-size:16px;padding:.15em .6em} .cands{flex-wrap:nowrap;overflow:hidden;margin-top:0} .parentSel button{min-height:36px;padding:0 1.2em}
    .choices{width:min(70cqw,640px);gap:8px} .choice{min-height:44px;padding:4px 12px} .mode{padding:8px 14px} #result{max-width:calc(100% - 140px)} #viewer{height:min(300px,66cqh)} .resBox{gap:5px} .stats{font-size:12.5px;gap:1px 10px} #result .ttl{font-size:16px}
    table.sum{width:100%;font-size:12px} table.sum th,table.sum td{padding:.35em .5em} table.sum td:nth-child(6){white-space:normal}
  }
`;
// 人数のボタンの顔（1P〜4P の服の色の赤ちゃん。絵は dougu/menu_nyuuji.js）
const NINZU_JS = String.raw`// 双六案：人数のボタンに、その人数ぶんの赤ちゃんの顔を出す
document.querySelectorAll('#countBtns .btn').forEach((b, i) => { const s = document.createElement('span'); s.className = 'kaoN'; for (let n = 0; n <= i; n++) { const e = new Image(); e.src = '../sugoroku/menu_e/kao_nyuuji_' + (n + 1) + '.webp'; e.alt = ''; e.style.setProperty('--iro', PLAYER_COLORS[n]); s.append(e); } b.prepend(s); });
$('hajiSet').onclick = OTOSET.mado;   // 右上の歯車：音などの設定（settei.js）

`;

// ---- はじまり（オープニング）----
make('opening.html', 'hajime.html', (rep, zenbu) => {
  rep('<title>ゲーム開始の流れ（試作）</title>', '<title>はじまり：名前・誕生・願い（双六案）</title>', 'title');
  // 見た目をホームにそろえる（HOME_CSS の説明を見る）。戻るボタンと、設定の歯車。nyuuji.html には入れない
  rep('<a href="../sugoroku/tooshi.html">← 通しの入口へ戻る（双六案）</a>', '<a href="../sugoroku/tooshi.html" aria-label="戻る">←<span>通しの入口</span></a><button type="button" id="hajiSet" aria-label="設定"><img src="../sugoroku/menu_e/i_set.webp" alt=""></button>', '戻ると設定');
  // 願いを選ぶ間に、赤ちゃんを先に読んでおく（2026-12-26。前は、結果の画面に替わる時に読んで、背景だけの画面が 0.2 秒見えていた）
  rep("  show('sWish');\n", "  show('sWish'); setTimeout(() => { if (!$('sWish').hidden) loadBaby(players[cur].i); }, 350);\n", '赤ちゃんを先に');
  rep("    shown = m; mixer = m.mixer; scene.add(m.root); $('viewerMsg').hidden = true;\n    m.crawl.reset", "    shown = m; mixer = m.mixer; scene.add(m.root); $('viewerMsg').hidden = true; if ($('result').hidden) { renderer.setSize(400, 400, false); renderer.render(scene, cam); }\n    m.crawl.reset", '先に 1 度描く');
  // 幕（maku.js。2026-12-26）：?ninzu=1 の時に、タイトルが一瞬見えないように。背景の絵が読めたら開ける
  rep('<style>\n', '<script src="../sugoroku/maku.js"></script>\n<style>\n', '幕');
  rep('<script src="baby_data.js"></script>', '<script src="../sugoroku/settei.js"></script>\n<script src="baby_data.js"></script>', '設定の部品');
  // このページは通し専用なので、いつも次（乳児期の双六）へつなぐ。単独で試すのは、前のフォルダの opening.html
  rep("const FLOW = new URLSearchParams(location.search).has('flow');", "const FLOW = true;   // 双六案：いつも乳児期の双六へつなぐ（前：new URLSearchParams(location.search).has('flow')）", 'FLOW');
  rep("  location.href = 'babysugoroku.html?flow=1';", "  MAKU.iku('../sugoroku/board_nyuuji.html?flow=1');   // 双六案：このフォルダの乳児期の盤へ（前：babysugoroku.html?flow=1。その次は ../sugoroku/nyuuji.html?flow=1）", '乳児期の双六へ');
  // 2026-12-26「ホームで「はじめる」を押したら、何人で遊ぶか？に行って欲しい」：ホーム（home.html）から ?ninzu=1 で来た時は、タイトルをとばして人数から。上の戻り先もホームにする
  rep("// ---- 人数 ----\n", `// 双六案：ホームから来た時（?ninzu=1）は、人数から始める
if (new URLSearchParams(location.search).has('ninzu')) { show('sCount'); const a = document.querySelector('header a'); a.href = '../sugoroku/home.html'; a.lastChild.textContent = 'ホーム'; }
{ const i = new Image(); i.src = '../sugoroku/menu_e/ho_youji.webp'; Promise.race([i.decode().catch(() => 0), new Promise(r => setTimeout(r, 2500))]).then(MAKU.akeru); }   // 幕は、背景の絵が読めてから開ける（2026-12-26）

// ---- 人数 ----
`, '人数から始める');
  // 2026-12-24「OK、CPUの速さの引き継ぎとモードを選ぶ画面を入れて」：人数の次に、遊ぶ長さと CPU の番の速さを選ぶ画面を足す。選んだ物は sugoroku_settei で、3 つの盤へ渡す
  rep('  /* 名前 */\n', MODE_CSS + '\n  /* 名前 */\n', 'モードの画面の見た目');
  rep('    <!-- 1. 名前 -->\n', MODE_HTML + '\n    <!-- 1. 名前 -->\n', 'モードの画面');
  rep('  b.onclick = () => startGame(n);\n', '  b.onclick = () => modeHe(n);   // 双六案：人数の次は、遊ぶ長さ（前：startGame(n)）\n', '人数のボタン');
  rep('// ---- 1. 名前 ----\n', NINZU_JS + MODE_JS + '\n// ---- 1. 名前 ----\n', 'モードの画面の動き');
  rep("  try {\n    sessionStorage.setItem('oyako_handoff'", "  try {\n    sessionStorage.setItem('sugoroku_settei', JSON.stringify(SETTEI));   // 双六案：遊ぶ長さと CPU の番の速さ\n    sessionStorage.setItem('oyako_handoff'", '設定を渡す');
  // 2026-12-26「初期値が高過ぎるのかな？」：最初の能力 35 と 10 → 14 と 10（盤の STAT_HIGH・STAT_BASE と同じ）。棒は 20 を右はしにして、差が見えるようにする
  rep('s === w.stat ? 35 : 10', 's === w.stat ? 14 : 10', '最初の能力');
  rep("p.stats[STAT_NAMES[j]] + '%'", "Math.min(100, p.stats[STAT_NAMES[j]] * 5) + '%'", '能力の棒');
  zenbu(t => t.replace(/([\d.]+)cqw/g, (m, n) => `calc(${n} * var(--k))`).replace('</style>', () => HOME_CSS + '</style>'));
});

// ---- 乳児期の双六（前の開発段階の物。作り直すまで、そのまま入れる）----
make('babysugoroku.html', 'nyuuji.html', rep => {
  rep('<title>乳児期の双六（試作）</title>', '<title>乳児期の双六（双六案の通し）</title>', 'title');
  rep('      <p class="sub">このあと育児ポートフォリオ（<a href="portfolio.html">portfolio.html</a>）→ 公園（<a href="park12.html">park12.html</a>）</p>',
      '      <p class="sub">このあと、幼児期の双六へ進みます。</p>', 'おわりの札の案内');
  // 盤にはお金の仕組みが無いので、変身のあとの「かかったお金 → スクラッチ宝くじ」は通らない（育児ポートフォリオも通らない）
  //   変身のあとの「次へ」も、この中に入れた（すぐ後ろの「次は 2P の番です／次へ」と、同じ画面で 2 回続くため）
  rep("  await stButtons([{ label: '次へ', value: true }]);\n  // ここからも同じステータス画面の中で", "  if (false) {   // 双六案：盤にお金の仕組みが無いので、かかったお金の計算とスクラッチ宝くじは通らない（この if の中）\n  await stButtons([{ label: '次へ', value: true }]);\n  // ここからも同じステータス画面の中で", 'かかったお金');
  rep("  } else $('stSub').textContent = 'スクラッチ宝くじは買わなかった';\n", "  } else $('stSub').textContent = 'スクラッチ宝くじは買わなかった';\n  }   // 双六案：通らない所は、ここまで\n", 'スクラッチ');
  // おわりの表：お金の列は出さない（かかったお金を引いていないので、人の子と CPU の子で額が食い違う。盤には渡さない数字）。CPU の子は、公園でなく幼児期の双六から加わる
  rep('</style>\n', '  /* 双六案：おわりの表の、お金の列（いちばん右）は出さない */\n  #sumTable th:last-child,#sumTable td:last-child{display:none}\n</style>\n', 'お金の列');
  rep('CPU（公園から参加）', 'CPU（幼児期の双六から参加）', 'CPU の子の札');
  // おわりのボタン：幼児期の双六（board.html）へ。名前・役（お父さん／お母さん）・キャラ・能力を渡す。CPU の子も、おわりの表と同じ名前・キャラ・能力で渡す。お金は、盤に仕組みが無いので渡さない
  rep("if (FLOW) {\n  $('again').textContent = '育児ポートフォリオへ';", "if (true) {   // 双六案：単独で開いた時も、おわりは幼児期の双六へつなぐ（前：if (FLOW)）\n  $('again').textContent = '幼児期の双六へ';   // 前：'育児ポートフォリオへ'", 'おわりのボタン');
  rep("    try { sessionStorage.setItem('oyako_portfolio', JSON.stringify(kids)); } catch (e) { /* 覚えられない時は、育児ポートフォリオが仮の4人で始まる */ }\n    location.href = 'portfolio.html?flow=1';",
      "    try { sessionStorage.setItem('sugoroku_handoff', JSON.stringify(kids)); } catch (e) { /* 覚えられない時は、盤が 4 人の設定の画面から始まる */ }\n    location.href = '../sugoroku/board.html?flow=1';   // 双六案：前は oyako_portfolio に覚えて portfolio.html?flow=1 へ", '盤へ渡す');
});
