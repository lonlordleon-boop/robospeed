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
  edits(rep);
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
const SETTEI = { mode: 'hyoujun', fast: true };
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
document.querySelectorAll('#hayasa button').forEach(b => b.onclick = () => { SETTEI.fast = b.dataset.f === '1'; modeDasu(); });
$('modeBack').onclick = () => show('sCount');
$('modeOk').onclick = () => startGame(modeN);
`;

// ---- はじまり（オープニング）----
make('opening.html', 'hajime.html', rep => {
  rep('<title>ゲーム開始の流れ（試作）</title>', '<title>はじまり：名前・誕生・願い（双六案）</title>', 'title');
  // このページは通し専用なので、いつも次（乳児期の双六）へつなぐ。単独で試すのは、前のフォルダの opening.html
  rep("const FLOW = new URLSearchParams(location.search).has('flow');", "const FLOW = true;   // 双六案：いつも乳児期の双六へつなぐ（前：new URLSearchParams(location.search).has('flow')）", 'FLOW');
  rep("  location.href = 'babysugoroku.html?flow=1';", "  location.href = '../sugoroku/board_nyuuji.html?flow=1';   // 双六案：このフォルダの乳児期の盤へ（前：babysugoroku.html?flow=1。その次は ../sugoroku/nyuuji.html?flow=1）", '乳児期の双六へ');
  // 2026-12-24「OK、CPUの速さの引き継ぎとモードを選ぶ画面を入れて」：人数の次に、遊ぶ長さと CPU の番の速さを選ぶ画面を足す。選んだ物は sugoroku_settei で、3 つの盤へ渡す
  rep('  /* 名前 */\n', MODE_CSS + '\n  /* 名前 */\n', 'モードの画面の見た目');
  rep('    <!-- 1. 名前 -->\n', MODE_HTML + '\n    <!-- 1. 名前 -->\n', 'モードの画面');
  rep('  b.onclick = () => startGame(n);\n', '  b.onclick = () => modeHe(n);   // 双六案：人数の次は、遊ぶ長さ（前：startGame(n)）\n', '人数のボタン');
  rep('// ---- 1. 名前 ----\n', MODE_JS + '\n// ---- 1. 名前 ----\n', 'モードの画面の動き');
  rep("  try {\n    sessionStorage.setItem('oyako_handoff'", "  try {\n    sessionStorage.setItem('sugoroku_settei', JSON.stringify(SETTEI));   // 双六案：遊ぶ長さと CPU の番の速さ\n    sessionStorage.setItem('oyako_handoff'", '設定を渡す');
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
