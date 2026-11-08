// 習い事のミニゲーム（1人用）。達成すると、その子の能力が上がる。
// このファイルは keiko.html（テスト用のページ）と park12.html（公園のステージ）の両方から読む。
// 中身を直す時は、ここ1か所だけを直せば両方に効く。
//
// 使い方：
//   KEIKO.open('juku', {
//     view: 置き場所の要素（position が relative の箱）,
//     name: 'さくら', color: '#e5484d',          // 表示に使う（省略できる）
//     sfx:  { put(n), end(cleared), note(hz, dur), ng() },   // 音（どれも省略できる）
//     ear:  true,                                // 音が出せるか（false なら、ピアノはお手本で鍵盤を光らせる）
//     onEnd(res) { ... }                         // 終わった時に呼ばれる
//   });
//   res = { key, cleared, timeUp, gave, secs, stat, gain, bonus, word }
//   ・cleared：うまくいった　・timeUp：時間切れ　・gave：とちゅうでやめた
//   ・stat／gain：上がる能力と、その量（当てはめるのは呼んだ側の仕事）
//
//   遊ばずに、能力から結果を出すこともできる：
//   KEIKO.auto('juku', { 知性: 12, ... })  →  同じ形の res が返る（auto: true が付く）
window.KEIKO = (function () {
  'use strict';

  // ---- 習い事の一覧（増やす時はここに足す）----
  const LIST = [
    { key: 'juku', name: '塾', game: '4×4 ミニナンプレ', stat: '知性', ready: true,
      desc: 'たて・よこ・2×2の太わくに、1〜4を1つずつ入れる。盤は毎回ランダムに作る。' },
    { key: 'soroban', name: 'そろばん', game: 'たし算（珠を弾く）', stat: '知性', ready: true,
      desc: '読み上げられた数を、そろばんの珠を動かして足し引きする。1問5秒。答えられなければ、お手本で珠が動く。' },
    { key: 'piano', name: 'ピアノ', game: 'まねっこ（音を聞き比べてさがす）', stat: '感性', ready: true,
      desc: 'お手本の音を、耳でさがして同じ順に弾く。合っていたら1音ずつ伸びていく。' },
    { key: 'dance', name: 'ダンス', game: '振り付けをなぞる', stat: '感性', ready: true,
      desc: '先生が振り付けを見せる。同じ並びになるようにカードを選び、娘が通しでおどる。そろばんと同じで6回。' },
    { key: 'karate', name: '空手', game: '手伝いが型になる', stat: '精神力', ready: true,
      desc: '道場のそうじを言われるままにくりかえす。その動きが、そのまま受けの型になっている。最後に5本の組手。' },
    { key: 'kart',  name: 'ゴーカート', game: '検定（コースの一部を走る）', stat: '体力', ready: true,
      desc: 'カート教室の検定。コーナーなど短い課題を 1 つ走り、タイムで金・銀・銅。コースアウトは失敗で、スタートからやり直し（持ち時間内なら何度でも）。中身は kart3d.js（3D）。' },
    { key: 'shuji', name: '習字', game: '（これから）', stat: '品格', ready: false, desc: '未作成。' },
    { key: 'swim',  name: '水泳', game: 'クロール', stat: '体力', ready: false, skip: true,
      desc: '見送り。連打が中心で、遊ぶ側の判断がほとんど無かった。中身は openSwim に残してある。' }
  ];

  // ---- 上がる量の決まり ----
  // 習い事は「通うこと」に意味があるので、うまくいかなくても必ず JOIN 点は入る。
  // そのうえで、出来に応じたボーナス（0〜4）を足す。とちゅうでやめた時だけ、参加の分より少ない
  //
  // ★どの習い事でも、参加の分とボーナスの段は同じにする（どれかに通うと得をする・損をする、が起きないように）
  //   4 … とてもうまくいった（ほぼ完璧・とても速い）
  //   3 … うまくいった
  //   2 … やりとげた
  //   1 … とちゅうまで出来た
  //   0 … ほとんど進めなかった
  //   どの習い事も、最低でも JOIN 点（+2）、いちばん良くて JOIN+4（+6）になる
  const JOIN = 2, GAVE = 1;
  const sum = (how, bonus) => how.gave ? GAVE : JOIN + bonus;

  // ---- 見た目（このファイルから1回だけ入れる）----
  const CSS = `
  .keiko{position:absolute;inset:0;z-index:8;background:rgba(20,24,32,.45);display:flex;align-items:center;justify-content:center}
  .keiko .box{background:#fff;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.3);padding:12px 18px 10px;width:min(92%,332px);text-align:center;
              font:14px/1.7 "Segoe UI","Yu Gothic UI","Meiryo",system-ui,sans-serif;color:#1c1f26}
  .keiko h3{margin:0 0 2px;font-size:17px}
  .keiko .who{font-size:12px;font-weight:700}
  .keiko .sub{margin:0;font-size:12px;color:#666;line-height:1.5}
  .keiko .tmr{font-size:13px;color:#555;font-variant-numeric:tabular-nums;margin:4px 0 0;min-height:1.3em}
  .keiko .tmr.low{color:#e5484d;font-weight:700}
  .keiko .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:2px;width:216px;margin:6px auto 0;background:#1c1f26;padding:3px;border-radius:8px}
  .keiko .grid i{display:flex;align-items:center;justify-content:center;height:50px;background:#fff;font-style:normal;font-size:26px;font-weight:800;
                 color:#2f6fd0;cursor:pointer;user-select:none;border-radius:3px}
  .keiko .grid i.fixed{background:#eef1f5;color:#1c1f26;cursor:default}
  .keiko .grid i.sel{outline:3px solid #2f6fd0;outline-offset:-3px}
  .keiko .grid i.bad{color:#e5484d}
  .keiko .grid i:nth-child(4n+2){margin-right:3px}
  .keiko .grid i:nth-child(n+5):nth-child(-n+8){margin-bottom:3px}
  .keiko .pad{display:flex;gap:6px;justify-content:center;margin:8px 0 0}
  .keiko .pad button{font:inherit;font-size:18px;font-weight:800;padding:6px 0;width:44px;border:1px solid #d8dce4;border-radius:7px;background:#fff;cursor:pointer}
  .keiko .pad button:hover{border-color:#2f6fd0}
  .keiko .pad button.del{font-size:13px;font-weight:400;width:54px}
  .keiko .soro{position:relative;margin:10px auto 0;width:max-content;background:#8a5a2b;border:5px solid #5d3718;border-radius:10px;
                padding:21px 7px 7px;display:flex;gap:3px;box-shadow:inset 0 2px 6px rgba(0,0,0,.25)}
  .keiko .soro .bar{position:absolute;left:5px;right:5px;top:78px;height:8px;background:#5d3718;border-radius:2px;z-index:3;
                    box-shadow:0 1px 2px rgba(0,0,0,.35)}
  .keiko .soro .col{position:relative;width:56px;height:170px}
  .keiko .soro .rod{position:absolute;left:26px;top:2px;bottom:2px;width:4px;background:#5d3718;border-radius:2px}
  .keiko .soro .bd{position:absolute;left:6px;width:44px;height:18px;border-radius:9px/7px;cursor:pointer;z-index:4;
                   background:linear-gradient(#3b4250,#1c1f26);border:1px solid #11141a;transition:top .09s ease-out;
                   box-shadow:0 1px 2px rgba(0,0,0,.4)}
  .keiko .soro .bd:active{filter:brightness(1.3)}
  .keiko .soro .bd.ng{background:linear-gradient(#e2564f,#a81f1f);border-color:#7a1414;box-shadow:0 0 9px rgba(229,72,77,.95)}
  .keiko .soro .fig{position:absolute;left:0;right:0;top:-18px;text-align:center;font-size:11px;color:#e8d5c0}
  .keiko .task{font-size:15px;font-weight:700;margin:8px 0 0;min-height:1.5em}
  .keiko .task b{font-size:26px;color:#2f6fd0;font-variant-numeric:tabular-nums}
  .keiko .keys{display:flex;gap:6px;justify-content:center;margin:10px 0 0}
  .keiko .keys button{font:inherit;width:44px;height:98px;border:1px solid #d8dce4;border-radius:5px 5px 8px 8px;background:#fff;cursor:pointer;
                      display:flex;align-items:flex-end;justify-content:center;padding:0 0 8px;font-size:13px;font-weight:700;color:#6b7280;transition:background .08s}
  .keiko .keys button.on{background:#dbe9ff;border-color:#2f6fd0;color:#2f6fd0}
  .keiko .keys button.ng{background:#ffe3e3;border-color:#e5484d;color:#e5484d}
  .keiko .slots{display:flex;gap:5px;justify-content:center;margin:9px 0 0;min-height:32px}
  .keiko .slots i{display:flex;align-items:center;justify-content:center;width:30px;height:30px;border:2px solid #e2e6ec;border-radius:6px;
                  font-style:normal;font-size:14px;font-weight:700;color:#2f6fd0;background:#fff}
  .keiko .slots i.now{border-color:#f59e0b;background:#fff7e6}
  .keiko .slots i.ng{border-color:#e5484d;color:#e5484d;background:#ffe3e3}
  .keiko .row2{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:9px 0 0}
  .keiko .row2 button{font:inherit;font-size:12.5px;padding:5px 9px;border:1px solid #d8dce4;border-radius:7px;background:#fff;cursor:pointer}
  .keiko .row2 button:hover:not(:disabled){border-color:#2f6fd0}
  .keiko .row2 button:disabled{color:#9aa4b2;cursor:default}
  .keiko .row2 button.ok{background:#2f6fd0;border-color:#2f6fd0;color:#fff;font-weight:600}
  .keiko .row2 button.ok:disabled{background:#eef1f5;border-color:#d8dce4;color:#9aa4b2}
  .keiko .pool{position:relative;height:56px;margin:8px 0 0;border-radius:8px;overflow:hidden;
                border:1px solid #bcd7ef;background:repeating-linear-gradient(90deg,#dceafa 0 14px,#d2e4f8 14px 28px)}
  .keiko .pool .ln{position:absolute;left:0;right:0;top:50%;height:2px;margin-top:-1px;background:rgba(255,255,255,.7)}
  .keiko .pool .gl{position:absolute;top:0;bottom:0;right:0;width:6px;background:repeating-linear-gradient(#e5484d 0 6px,#fff 6px 12px)}
  .keiko .pool .sw{position:absolute;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;
                   background:#2f6fd0;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.25);transition:left .12s linear}
  .keiko .pool .sw.br{background:#f59e0b}
  .keiko .meters{display:flex;align-items:center;gap:8px;margin:6px 0 0;font-size:12.5px;color:#555}
  .keiko .meters .dist{font-variant-numeric:tabular-nums;font-weight:700;color:#1c1f26;white-space:nowrap}
  .keiko .meters .bar{flex:1;height:9px;background:#eef1f5;border-radius:5px;overflow:hidden}
  .keiko .meters .bar b{display:block;height:100%;background:#1f7a4d;border-radius:5px;transition:width .15s}
  .keiko .meters .bar.low b{background:#e5484d}
  .keiko .swbtns{display:flex;gap:6px;justify-content:center;margin:9px 0 0}
  .keiko .swbtns button{font:inherit;font-size:14px;font-weight:700;padding:10px 0;width:92px;border:1px solid #d8dce4;border-radius:8px;
                        background:#fff;cursor:pointer;touch-action:none;user-select:none}
  .keiko .swbtns button.on{background:#dbe9ff;border-color:#2f6fd0;color:#2f6fd0}
  .keiko .swbtns button.br{color:#9aa4b2}
  .keiko .swbtns button.br.now{background:#fff3d6;border-color:#f59e0b;color:#b45309}
  .keiko .road{display:block;width:100%;margin:8px 0 0;border-radius:8px;border:1px solid #bcc6d4;background:#8fcf6a}
  .keiko .gauge{display:flex;align-items:center;gap:8px;margin:6px 0 0;font-size:12.5px;color:#555}
  .keiko .gauge .n{font-variant-numeric:tabular-nums;font-weight:700;color:#1c1f26;white-space:nowrap}
  .keiko .ktpad{display:flex;gap:6px;justify-content:center;margin:9px 0 0}
  .keiko .ktpad button{font:inherit;font-size:16px;font-weight:700;padding:12px 0;border:1px solid #d8dce4;border-radius:8px;background:#fff;
                       cursor:pointer;touch-action:none;user-select:none;width:66px}
  .keiko .ktpad button.ka{width:132px;color:#1f7a4d}
  .keiko .ktpad button.on{background:#dbe9ff;border-color:#2f6fd0;color:#2f6fd0}
  .keiko .turn{font-weight:700;font-size:14px;margin:6px 0 0;min-height:2.8em;line-height:1.4}
  .keiko .btns{display:flex;gap:10px;justify-content:center;margin:6px 0 2px}
  .keiko .chstage{display:block;margin:6px auto 0;border-radius:10px;background:#f2f4f8;width:300px;max-width:100%}
  .keiko .chsay{margin:5px 0 0;font-size:15px;font-weight:800;min-height:1.5em;line-height:1.5}
  .keiko .krstage{display:block;margin:6px auto 0;border-radius:10px;background:#f6f2ea;width:300px;max-width:100%}
  .keiko .krsay{margin:5px 0 0;font-size:15px;font-weight:800;min-height:1.5em;line-height:1.5}
  .keiko .krpad{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:5px 0 0}
  .keiko .krpad button{font:inherit;padding:9px 0;border:2px solid #d8dce4;border-radius:8px;background:#fff;cursor:pointer;
                       display:flex;flex-direction:column;align-items:center;gap:1px;line-height:1.1}
  .keiko .krpad button b{font-size:15px}
  .keiko .krpad button span{font-size:10px;color:#9aa4b2}
  .keiko .krpad button.on{background:#fdecec;border-color:#e5484d}
  .keiko .krcnt{display:flex;gap:10px;justify-content:center;margin:5px 0 0;font-size:12px;font-weight:700}
  .keiko .krcnt .me{color:#1f7a4d}
  .keiko .krcnt .you{color:#e5484d}
  .keiko .chslots{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:5px 0 0}
  .keiko .chslots .sl{font:inherit;padding:3px 0 4px;border:2px solid #d8dce4;border-radius:7px;background:#fff;cursor:pointer;
                      display:flex;flex-direction:column;align-items:center;line-height:1.1}
  .keiko .chslots .sl i{font-style:normal;font-size:9px;color:#9aa4b2}
  .keiko .chslots .sl span{font-size:11.5px;font-weight:700}
  .keiko .chslots .sl.on{border-color:#2f6fd0;background:#eef3fb}
  .keiko .chslots .sl.now{border-color:#e08a1e;background:#fdf3e3}
  .keiko .chcards{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:5px 0 0}
  .keiko .chcards .cd{font:inherit;font-size:12px;font-weight:700;padding:5px 0;border:2px solid #d8dce4;border-radius:7px;background:#fff;cursor:pointer}
  .keiko .chcards .cd:hover{background:#f6f8fc}
  .keiko .btns .primary{border-color:#2f6fd0;color:#2f6fd0;font-weight:700}
  .keiko .btns button:disabled{opacity:.45;cursor:default}
  .keiko .dnstage{display:block;margin:8px auto 0;border-radius:10px 10px 0 0;background:#f2f4f8;width:300px;max-width:100%}
  .keiko .dnlane{display:block;margin:0 auto;border-radius:0 0 10px 10px;width:300px;max-width:100%}
  .keiko .dnj{font-size:15px;font-weight:800;min-height:1.4em;margin:5px 0 0}
  .keiko .dnpad{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:6px 0 0}
  .keiko .dnpad button{font:inherit;padding:9px 0;border:2px solid #d8dce4;border-radius:8px;background:#fff;cursor:pointer;
                       display:flex;flex-direction:column;align-items:center;gap:1px;line-height:1.1}
  .keiko .dnpad button b{font-size:17px;letter-spacing:.5px}
  .keiko .dnpad button span{font-size:10.5px;color:#4b515c}
  .keiko .dnpad button.on{background:#eef3fb;transform:translateY(1px)}
  .keiko .btns button{font:inherit;font-size:14px;padding:6px 14px;border:1px solid #d8dce4;border-radius:7px;background:#fff;cursor:pointer}
  .keiko .btns button:hover{border-color:#2f6fd0}`;
  function ensureStyle() {
    if (document.getElementById('keikoStyle')) return;
    const st = document.createElement('style'); st.id = 'keikoStyle'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  // ---- 4×4 ナンプレの盤を作る ----
  // たて4マス・よこ4マス・2×2の太わくのどれにも、1〜4が1つずつ入る。
  // 作り方：まず完成した盤をランダムに組み、そこから数字を1つずつ消していく。
  // 消しても答えが1通りのままなら消し、2通り以上になるなら戻す。残りが keep 個になるまでくり返す。
  function nplOk(g, r, c, v) {                                      // そのマスに v を置けるか
    for (let k = 0; k < 4; k++) if (g[r * 4 + k] === v || g[k * 4 + c] === v) return false;
    const br = r & 2, bc = c & 2;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) if (g[(br + a) * 4 + bc + b] === v) return false;
    return true;
  }
  function nplCount(g) {                                            // 答えが何通りあるか（2つ見つけたら打ち切る）
    const i = g.indexOf(0); if (i < 0) return 1;
    let n = 0;
    for (let v = 1; v <= 4 && n < 2; v++) if (nplOk(g, i >> 2, i & 3, v)) { g[i] = v; n += nplCount(g); g[i] = 0; }
    return n;
  }
  function nplFull() {                                              // 完成した盤をランダムに作る
    const g = new Array(16).fill(0);
    (function fill(i) {
      if (i >= 16) return true;
      const vs = [1, 2, 3, 4].sort(() => Math.random() - 0.5);
      for (const v of vs) if (nplOk(g, i >> 2, i & 3, v)) { g[i] = v; if (fill(i + 1)) return true; g[i] = 0; }
      return false;
    })(0);
    return g;
  }
  function nplMake(keep) {
    const sol = nplFull(), puz = sol.slice(), order = [...Array(16).keys()].sort(() => Math.random() - 0.5);
    let given = 16;
    for (const i of order) {
      if (given <= keep) break;
      const back = puz[i]; puz[i] = 0;
      if (nplCount(puz.slice()) === 1) given--; else puz[i] = back;
    }
    return { sol, puz, given };
  }
  function nplBad(g) {                                              // 同じ行・列・太わくで重なっている数字の場所
    const bad = new Set();
    const look = list => {
      for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++)
        if (g[list[a]] && g[list[a]] === g[list[b]]) { bad.add(list[a]); bad.add(list[b]); }
    };
    for (let k = 0; k < 4; k++) {
      look([0, 1, 2, 3].map(x => k * 4 + x));                       // よこ
      look([0, 1, 2, 3].map(x => x * 4 + k));                       // たて
      const br = (k >> 1) * 2, bc = (k & 1) * 2;
      look([[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => (br + a) * 4 + bc + b));   // 太わく
    }
    return bad;
  }

  // ---- 塾：ミニナンプレを開く ----
  const JK_KEEP = 6, JK_LIMIT = 90;                                 // ヒントの数・持ち時間（秒）
  function openJuku(opts) {
    const m = nplMake(JK_KEEP);
    const st = { sol: m.sol, puz: m.puz, cur: m.puz.slice(), sel: -1, t: 0, on: true, el: null, timer: 0 };
    const sfx = opts.sfx || {};
    ensureStyle();

    const el = document.createElement('div'); el.className = 'keiko';
    el.innerHTML = '<div class="box"><h3>塾　ミニナンプレ</h3>' +
      '<p class="sub"><span class="who"></span>たて・よこ・太いわくの中に、1〜4を1つずつ入れる</p>' +
      '<div class="tmr"></div><div class="grid"></div>' +
      '<div class="pad"><button data-n="1">1</button><button data-n="2">2</button><button data-n="3">3</button>' +
      '<button data-n="4">4</button><button class="del" data-n="0">消す</button></div>' +
      '<div class="turn"></div><div class="btns"><button class="give">やめる</button></div></div>';
    const who = el.querySelector('.who');
    if (opts.name) { who.textContent = opts.name + 'ちゃん　'; if (opts.color) who.style.color = opts.color; }

    const grid = el.querySelector('.grid');
    for (let i = 0; i < 16; i++) { const c = document.createElement('i'); c.dataset.i = i; grid.appendChild(c); }
    grid.onpointerdown = ev => {
      const c = ev.target.closest('i'); if (!c) return;
      ev.preventDefault(); const i = +c.dataset.i;
      if (st.puz[i]) return;                                        // はじめから入っている数字は動かせない
      st.sel = i; draw();                                          // 押したマスを必ず選ぶ（同じマスを押した時に外れると、入れ直しづらい）
    };
    el.querySelector('.pad').onpointerdown = ev => {
      const b = ev.target.closest('button'); if (!b) return;
      ev.preventDefault(); put(+b.dataset.n);
    };
    el.querySelector('.give').onclick = () => finish({ gave: true });
    (opts.view || document.body).appendChild(el);
    st.el = el;
    addEventListener('keydown', key);
    st.timer = setInterval(tick, 100);
    draw();

    function key(ev) {
      if (!st.on) return;
      if (ev.key >= '1' && ev.key <= '4') { ev.preventDefault(); put(+ev.key); }
      else if (ev.key === 'Backspace' || ev.key === 'Delete' || ev.key === '0') { ev.preventDefault(); put(0); }
    }
    function put(n) {
      if (!st.on || st.sel < 0 || st.puz[st.sel]) return;
      st.cur[st.sel] = n;
      if (sfx.put) sfx.put(n);
      if (n) {                                                      // 入れたら、次の空いているマスへ
        const e = [...Array(16).keys()].find(i => !st.puz[i] && !st.cur[i]);
        st.sel = e === undefined ? -1 : e;
      }
      draw();
      if (st.cur.every(v => v) && nplBad(st.cur).size === 0) finish({ cleared: true });
    }
    function tick() {
      if (!st.on) return;
      st.t += 0.1;
      if (st.t >= JK_LIMIT) return finish({ timeUp: true });
      const left = Math.max(0, JK_LIMIT - st.t), t = el.querySelector('.tmr');
      t.textContent = '残り ' + left.toFixed(1) + ' 秒';
      t.classList.toggle('low', left <= 15);
    }
    function draw() {
      const bad = nplBad(st.cur);
      el.querySelectorAll('.grid i').forEach((c, i) => {
        c.textContent = st.cur[i] || '';
        c.classList.toggle('fixed', !!st.puz[i]);
        c.classList.toggle('sel', st.sel === i);
        c.classList.toggle('bad', !st.puz[i] && bad.has(i));
      });
      const rest = 16 - st.cur.filter(v => v).length;
      el.querySelector('.turn').textContent = bad.size ? '赤いところが重なっています' : rest ? 'あと ' + rest + ' マス' : '';
    }
    function finish(how) {
      if (!st.on) return;
      st.on = false;
      clearInterval(st.timer); removeEventListener('keydown', key);
      if (st.el) st.el.remove(); st.el = null;
      const left = Math.max(0, JK_LIMIT - st.t);
      const bonus = how.cleared ? (left >= 60 ? 4 : left >= 45 ? 3 : left >= 30 ? 2 : 1) : 0;   // 速く解けるほど大きい（30秒／45秒／60秒で区切る）
      const gain = sum(how, bonus);
      const word = how.cleared ? (left >= 60 ? 'すらすら解けた！' : left >= 45 ? 'よく解けた' : left >= 30 ? 'できた！' : 'ぎりぎり解けた')
                 : how.timeUp ? '時間切れ…' : 'とちゅうでやめた';
      if (sfx.end) sfx.end(!!how.cleared);
      if (opts.onEnd) opts.onEnd({
        key: 'juku', cleared: !!how.cleared, timeUp: !!how.timeUp, gave: !!how.gave,
        secs: +st.t.toFixed(1), left: +left.toFixed(1), stat: '知性', gain, bonus, word
      });
    }
    return { close: () => finish({ gave: true }), state: st };
  }

  // ---- ピアノ：まねっこ（耳でさがす）----
  // ピアノがお手本を鳴らす。鍵盤は光らないので、どの音だったかは耳で聞き分ける。
  // 鍵盤を押すとその音が鳴り、下のマスに並ぶ。ちがうと思ったら「けす」で戻せるので、押しながらさがしてよい。
  // 聞き直している間も時計は進むので、耳が良い人ほど先へ進める。差は「当たるかどうか」ではなく「速さ」に出る。
  // 「ぜんぶ きく」でお手本を鳴らし直せる。「この音 きく」なら、今さがしている1音だけを鳴らす。
  // 鍵盤はド・レ・ミ・ソ・ラの5つだけなので、どう並んでも外れて聞こえない。並びは毎回その場で作る。
  // 3音から始めて、合っていたら1音ずつ増え、6音まで届いたら達成。持ち時間は全体で90秒
  const PI_KEYS = [                                                 // 鍵盤（名前と高さ）
    { nm: 'ド', hz: 523.25 }, { nm: 'レ', hz: 587.33 }, { nm: 'ミ', hz: 659.25 },
    { nm: 'ソ', hz: 783.99 }, { nm: 'ラ', hz: 880.00 }
  ];
  const PI_START = 3, PI_MAX = 6, PI_GAP = 0.55, PI_DUR = 0.45, PI_LIMIT = 100;   // 始めの音数・達成する音数・鳴らす間かく・1音の長さ・持ち時間（秒）
  function openPiano(opts) {
    const st = { seq: [], put: [], playAt: -1, best: 0, phase: 'listen', on: true, t: 0, left: PI_LIMIT, el: null, tick: 0, jobs: [] };
    const sfx = opts.sfx || {};
    const ear = opts.ear !== false;                                 // 音が出せるか。出せない時だけ、お手本で鍵盤を光らせる
    ensureStyle();

    const el = document.createElement('div'); el.className = 'keiko';
    el.innerHTML = '<div class="box"><h3>ピアノ　まねっこ</h3>' +
      '<p class="sub"><span class="who"></span>' + (ear ? 'お手本の音を、鍵盤と聞き比べてさがす' : '光った鍵盤を、同じ順に押す') + '</p>' +
      '<div class="tmr"></div><div class="keys"></div><div class="slots"></div>' +
      '<div class="row2"><button class="again">ぜんぶ きく</button><button class="one">この音 きく</button>' +
      '<button class="del">けす</button><button class="ok" disabled>これでいい</button></div>' +
      '<div class="turn"></div><div class="btns"><button class="give">やめる</button></div></div>';
    const who = el.querySelector('.who');
    if (opts.name) { who.textContent = opts.name + 'ちゃん　'; if (opts.color) who.style.color = opts.color; }

    const keys = el.querySelector('.keys');
    PI_KEYS.forEach((k, i) => { const b2 = document.createElement('button'); b2.dataset.i = i; b2.textContent = k.nm; keys.appendChild(b2); });
    keys.onpointerdown = ev => { const b2 = ev.target.closest('button'); if (!b2) return; ev.preventDefault(); press(+b2.dataset.i); };
    el.querySelector('.again').onclick = () => { if (st.phase === 'answer') play(); };
    el.querySelector('.one').onclick = () => hear();
    el.querySelector('.del').onclick = () => { if (st.phase === 'answer' && st.put.length) { st.put.pop(); draw(); } };
    el.querySelector('.ok').onclick = () => judge();
    el.querySelector('.give').onclick = () => finish({ gave: true });
    (opts.view || document.body).appendChild(el);
    st.el = el;
    addEventListener('keydown', key);
    st.tick = setInterval(tick, 100);
    next(true);

    function key(ev) {                                              // キーボードでも弾ける（1〜5・Backspace・Enter）
      if (!st.on) return;
      if (ev.key >= '1' && ev.key <= '5') { ev.preventDefault(); press(+ev.key - 1); }
      else if (ev.key === 'Backspace') { ev.preventDefault(); if (st.phase === 'answer' && st.put.length) { st.put.pop(); draw(); } }
      else if (ev.key === 'Enter') { ev.preventDefault(); judge(); }
      else if (ev.key === ' ') { ev.preventDefault(); hear(); }
    }
    function later(fn, sec) { const id = setTimeout(() => { if (st.on) fn(); }, sec * 1000); st.jobs.push(id); return id; }
    function clearJobs() { st.jobs.forEach(clearTimeout); st.jobs = []; }
    function lamp(i, cls, sec) {
      const b2 = keys.children[i]; if (!b2) return;
      b2.classList.add(cls);
      later(() => b2.classList.remove(cls), sec);
    }
    function pick(prev) {                                           // 同じ音が続くと聞き分けにくいので避ける
      let n = Math.floor(Math.random() * PI_KEYS.length);
      if (prev !== undefined && n === prev) n = (n + 1 + Math.floor(Math.random() * (PI_KEYS.length - 1))) % PI_KEYS.length;
      return n;
    }
    function next(first) {
      if (first) { st.seq = []; for (let k = 0; k < PI_START; k++) st.seq.push(pick(st.seq[k - 1])); }
      else st.seq.push(pick(st.seq[st.seq.length - 1]));
      play();
    }
    function play() {                                               // お手本を鳴らす（鍵盤は光らせない）
      clearJobs();
      st.phase = 'listen'; st.put = []; st.playAt = -1; draw();
      st.seq.forEach((v, k) => later(() => {
        if (sfx.note) sfx.note(PI_KEYS[v].hz, PI_DUR);
        if (!ear) lamp(v, 'on', PI_DUR * 0.8);                      // 音が出せない時だけ光らせる
        st.playAt = k; draw();
      }, 0.5 + k * PI_GAP));
      later(() => { st.phase = 'answer'; st.playAt = -1; draw(); }, 0.5 + st.seq.length * PI_GAP + 0.2);
    }
    function hear() {                                               // 今さがしている1音だけを鳴らし直す（鍵盤と直接聞き比べられる）
      if (!st.on || st.phase !== 'answer' || st.put.length >= st.seq.length) return;
      const v = st.seq[st.put.length];
      if (sfx.note) sfx.note(PI_KEYS[v].hz, PI_DUR);
      if (!ear) lamp(v, 'on', PI_DUR * 0.8);
      const d = el.querySelectorAll('.slots i')[st.put.length];
      if (d) { d.classList.add('now'); later(() => d.classList.remove('now'), PI_DUR); }
    }
    function press(i) {                                             // 鍵盤を押す＝音をさがす。入れた音は下のマスに並ぶ
      if (!st.on || st.phase !== 'answer' || st.put.length >= st.seq.length) return;
      if (sfx.note) sfx.note(PI_KEYS[i].hz, 0.35);
      lamp(i, 'on', 0.25);
      st.put.push(i); draw();
    }
    function judge() {                                              // 「これでいい」を押した時だけ答え合わせ
      if (!st.on || st.phase !== 'answer' || st.put.length !== st.seq.length) return;
      const ng = st.put.findIndex((v, k) => v !== st.seq[k]);
      if (ng >= 0) {                                                // ちがった
        st.phase = 'over'; draw();
        el.querySelectorAll('.slots i')[ng].classList.add('ng');
        if (sfx.ng) sfx.ng();
        return later(() => finish({}), 1.0);
      }
      st.best = st.seq.length;
      st.phase = 'listen'; draw();
      if (st.best >= PI_MAX) return later(() => finish({ cleared: true }), 0.5);
      later(() => next(false), 0.8);
    }
    function tick() {
      if (!st.on) return;
      st.t += 0.1; st.left -= 0.1;
      if (st.left <= 0) return finish({ timeUp: true });
      const t = el.querySelector('.tmr');
      t.textContent = '残り ' + st.left.toFixed(1) + ' 秒';
      t.classList.toggle('low', st.left <= 15);
    }
    function draw() {
      const sl = el.querySelector('.slots');
      if (sl.children.length !== st.seq.length) {
        sl.innerHTML = '';
        for (let k = 0; k < st.seq.length; k++) sl.appendChild(document.createElement('i'));
      }
      [...sl.children].forEach((d, k) => {
        d.className = st.phase === 'listen' && k === st.playAt ? 'now' : '';
        d.textContent = k < st.put.length ? PI_KEYS[st.put[k]].nm : '';
      });
      const ans = st.phase === 'answer';
      el.querySelector('.again').disabled = !ans;
      el.querySelector('.one').disabled = !ans || st.put.length >= st.seq.length;
      el.querySelector('.del').disabled = !ans || !st.put.length;
      el.querySelector('.ok').disabled = !ans || st.put.length !== st.seq.length;
      el.querySelector('.turn').textContent =
        st.phase === 'listen' ? 'きいてね…（' + st.seq.length + '音）'
        : st.phase === 'answer' ? (st.put.length < st.seq.length ? '「この音 きく」と鍵盤を聞き比べてさがす' : '合っていたら「これでいい」')
        : 'ちがった…';
    }
    function finish(how) {
      if (!st.on) return;
      st.on = false;
      clearJobs(); clearInterval(st.tick); removeEventListener('keydown', key);
      if (st.el) st.el.remove(); st.el = null;
      const bonus = how.cleared ? 4 : Math.max(0, Math.min(4, st.best - 2));   // 6音で4、5音で3、4音で2、3音で1、それ未満は0
      const gain = sum(how, bonus);
      const word = how.cleared ? 'ぜんぶ弾けた！' : st.best ? st.best + '音まで弾けた' : 'むずかしかった…';
      if (sfx.end) sfx.end(!!how.cleared);
      if (opts.onEnd) opts.onEnd({
        key: 'piano', cleared: !!how.cleared, timeUp: !!how.timeUp, gave: !!how.gave,
        secs: +st.t.toFixed(1), best: st.best, stat: '感性', gain, bonus, word
      });
    }
    return { close: () => finish({ gave: true }), state: st };
  }

  // ---- 水泳：クロール（見送り。一覧からは外してある）----
  // ひだり・みぎを交かんに押して進む。同じ側を続けて押しても進まない（ただの連打にならないように）。
  // 何かきかに一度、「いき」が光る。そこで息つぎを決めるとスタミナが戻り、逃すと減る。
  // スタミナが減ると、1かきで進む距離が短くなる。25mを泳ぎきるまでの速さで、体力の上がる量が決まる
  const SW_GOAL = 25, SW_LIMIT = 60, SW_STEP = 0.32, SW_DRAIN = 4;     // 距離（m）・持ち時間（秒）・1かきで進む距離（m）・1秒あたりに減るスタミナ
  const SW_MIN = 0.18;                                                 // 次のかきまでの、いちばん短い間かく（秒）。これより速く押しても進まない
  const SW_EVERY = 6, SW_WIN = 1.4, SW_UP = 28, SW_DOWN = 25;          // 何かきごとに息つぎか・息つぎの受付時間（秒）・決めた時に戻る量・逃した時に減る量
  function openSwim(opts) {
    const st = { on: true, t: 0, left: SW_LIMIT, dist: 0, stam: 100, side: -1, strokes: 0, lastAt: -9,
                 brAt: -1, brOn: false, msg: '', el: null, tick: 0, jobs: [] };
    const sfx = opts.sfx || {};
    ensureStyle();

    const el = document.createElement('div'); el.className = 'keiko';
    el.innerHTML = '<div class="box"><h3>水泳　クロール</h3>' +
      '<p class="sub"><span class="who"></span>ひだり・みぎ を交かんに押して進む。「いき」が光ったら息つぎ</p>' +
      '<div class="tmr"></div>' +
      '<div class="pool"><i class="ln"></i><span class="gl"></span><i class="sw"></i></div>' +
      '<div class="meters"><span class="dist"></span><span class="bar"><b></b></span></div>' +
      '<div class="swbtns"><button class="l">ひだり</button><button class="br">いき</button><button class="r">みぎ</button></div>' +
      '<div class="turn"></div><div class="btns"><button class="give">やめる</button></div></div>';
    const who = el.querySelector('.who');
    if (opts.name) { who.textContent = opts.name + 'ちゃん　'; if (opts.color) who.style.color = opts.color; }

    const btns = el.querySelector('.swbtns');
    btns.onpointerdown = ev => {
      const b = ev.target.closest('button'); if (!b) return;
      ev.preventDefault();
      if (b.classList.contains('br')) breath(); else stroke(b.classList.contains('l') ? 0 : 1);
    };
    el.querySelector('.give').onclick = () => finish({ gave: true });
    (opts.view || document.body).appendChild(el);
    st.el = el;
    addEventListener('keydown', key);
    st.tick = setInterval(tick, 100);
    draw();

    function key(ev) {                                              // キーボード：←→でかき、スペースで息つぎ
      if (!st.on) return;
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); stroke(0); }
      else if (ev.key === 'ArrowRight') { ev.preventDefault(); stroke(1); }
      else if (ev.key === ' ') { ev.preventDefault(); breath(); }
    }
    function later(fn, sec) { const id = setTimeout(() => { if (st.on) fn(); }, sec * 1000); st.jobs.push(id); return id; }
    function lamp(sel, sec) {
      const b = el.querySelector('.swbtns .' + sel); if (!b) return;
      b.classList.add('on'); later(() => b.classList.remove('on'), sec);
    }
    function speed() { return st.stam >= 60 ? 1 : st.stam >= 30 ? 0.6 : 0.3; }     // ばてると、1かきで進む距離が短くなる
    function stroke(side) {
      if (!st.on) return;
      if (side === st.side) {                                       // 同じ側を続けて押しても進まない（交かんに押す）
        st.msg = '交かんに押す！'; draw(); return;
      }
      const now = performance.now() / 1000;
      if (now - st.lastAt < SW_MIN) return;                         // 速すぎるかきは、手が回りきらないので進まない
      st.lastAt = now;
      st.side = side; st.strokes++;
      st.dist = Math.min(SW_GOAL, st.dist + SW_STEP * speed());
      if (sfx.put) sfx.put(1);
      lamp(side ? 'r' : 'l', 0.12);
      st.msg = '';
      if (st.strokes % SW_EVERY === 0 && !st.brOn) openBreath();     // 何かきかに一度、息つぎが来る
      draw();
      if (st.dist >= SW_GOAL) finish({ cleared: true });
    }
    function openBreath() {
      st.brOn = true; st.brAt = st.t;
      later(() => {                                                 // 受付時間のうちに押さなければ、逃したことになる
        if (!st.brOn) return;
        st.brOn = false; st.stam = Math.max(0, st.stam - SW_DOWN);
        st.msg = '息つぎ できなかった…'; if (sfx.ng) sfx.ng();
        draw();
      }, SW_WIN);
    }
    function breath() {
      if (!st.on) return;
      if (!st.brOn) { st.msg = 'まだ息つぎじゃない'; draw(); return; }
      st.brOn = false;
      st.stam = Math.min(100, st.stam + SW_UP);
      st.msg = 'いい息つぎ！';
      if (sfx.note) sfx.note(880, 0.15);
      lamp('br', 0.2);
      draw();
    }
    function tick() {
      if (!st.on) return;
      st.t += 0.1; st.left -= 0.1;
      st.stam = Math.max(0, st.stam - SW_DRAIN * 0.1);
      if (st.left <= 0) return finish({ timeUp: true });
      draw();
    }
    function draw() {
      const t = el.querySelector('.tmr');
      t.textContent = '残り ' + Math.max(0, st.left).toFixed(1) + ' 秒';
      t.classList.toggle('low', st.left <= 10);
      const sw = el.querySelector('.pool .sw');
      sw.style.left = (6 + st.dist / SW_GOAL * 88) + '%';
      sw.classList.toggle('br', st.brOn);
      el.querySelector('.dist').textContent = st.dist.toFixed(1) + ' / ' + SW_GOAL + ' m';
      const bar = el.querySelector('.meters .bar');
      bar.classList.toggle('low', st.stam < 30);
      bar.querySelector('b').style.width = st.stam + '%';
      el.querySelector('.swbtns .br').classList.toggle('now', st.brOn);
      el.querySelector('.turn').textContent = st.brOn ? '息つぎ！' : (st.msg || 'ひだり・みぎ を交かんに押す');
    }
    function finish(how) {
      if (!st.on) return;
      st.on = false;
      st.jobs.forEach(clearTimeout); clearInterval(st.tick); removeEventListener('keydown', key);
      if (st.el) st.el.remove(); st.el = null;
      const gain = how.cleared ? (st.t <= 28 ? 6 : st.t <= 38 ? 4 : 3) : (st.dist >= SW_GOAL * 0.6 ? 2 : 1);   // 速いほど多い。泳ぎきれなくても、進んだ分は少し入る
      const word = how.cleared ? (st.t <= 28 ? 'すいすい泳げた！' : '泳ぎきった！')
                 : how.gave ? 'とちゅうでやめた' : st.dist.toFixed(1) + 'm で時間切れ…';
      if (sfx.end) sfx.end(!!how.cleared);
      if (opts.onEnd) opts.onEnd({
        key: 'swim', cleared: !!how.cleared, timeUp: !!how.timeUp, gave: !!how.gave,
        secs: +st.t.toFixed(1), dist: +st.dist.toFixed(1), stat: '体力', gain, word
      });
    }
    return { close: () => finish({ gave: true }), state: st };
  }

  // ---- ゴーカート ----
  // 上から見たコースを1周する。アクセルを押している間だけ速くなり、離すと落ちていく。左右で曲がる。
  // 曲がれる速さには限りがあるので（1秒に横へ KT_STEER メートルまで）、きついカーブほど手前で離さないと曲がりきれない。
  // コースから出ると草の上を走ることになり、大きく減速する。コースは毎回その場で作る（直線ときついカーブの並びがランダム）。
  // 決まった距離を走りきるまでの速さで、上がる量が決まる
  const KT_LEN = 400, KT_LIMIT = 60;                                // コースの長さ（m）・持ち時間（秒）
  const KT_W = 3.4, KT_VMAX = 18, KT_ACC = 11, KT_DRAG = 0.4;       // コースの半分の幅（m）・いちばん速い速さ（m/秒）・加速・空気の抵抗
  const KT_OFFV = 2.5, KT_OFFD = 16, KT_STEER = 4.0;                  // 草の上での速さの上限・草の上での減速・1秒に曲がれる横の距離（m）
  function kartCourse(len) {                                        // コースの真ん中の線を、1mごとに作る
    const c = new Float32Array(len + 90), segs = [];
    let total = 0, dir = Math.random() < 0.5 ? 1 : -1;
    while (total < c.length) {
      const sl = 28 + Math.random() * 40;                            // 直線
      segs.push({ s: 0, n: sl }); total += sl;
      const cn = 34 + Math.random() * 46;                            // カーブ。0.26 より曲がっていると、全開（18m/秒）では曲がりきれない
      segs.push({ s: dir * (0.26 + Math.random() * 0.16), n: cn }); total += cn;
      dir = -dir;                                                    // 左右を交互にして、コースが片側へ寄りきらないようにする
    }
    let x = 0, slope = 0, i = 0, left = segs[0].n;
    for (let d = 0; d < c.length; d++) {
      if (left <= 0 && i < segs.length - 1) { i++; left = segs[i].n; }
      left--;
      slope += Math.max(-0.022, Math.min(0.022, segs[i].s - slope));   // 急に曲がらず、少しずつ曲がり始める
      x += slope; c[d] = x;
    }
    return c;
  }
  function openKart(opts) {
    // 2026-11-07「カートは、ちゃんとしたレースゲームとして作っておきたい」：3D の検定（kart3d.js）が読まれていればそちらを呼ぶ。
    // 読まれていなければ（kart3d.js の無いページ）、下の 2D の試作のまま
    if (window.KART3D) return window.KART3D.open(opts);
    const course = kartCourse(KT_LEN);
    const st = { on: true, t: 0, left: KT_LIMIT, dist: 0, v: 0, kx: 0, off: false, offN: 0, msg: '', el: null, raf: 0, last: 0, course };
    const sfx = opts.sfx || {};
    const hold = { l: false, r: false, a: false };
    const ptr = new Map();
    ensureStyle();

    const el = document.createElement('div'); el.className = 'keiko';
    el.innerHTML = '<div class="box"><h3>ゴーカート</h3>' +
      '<p class="sub"><span class="who"></span>アクセルで進み、左右で曲がる。カーブの手前で離す</p>' +
      '<div class="tmr"></div>' +
      '<canvas class="road" width="300" height="170"></canvas>' +
      '<div class="gauge"><span class="n dist"></span><span class="n spd"></span></div>' +
      '<div class="ktpad"><button class="kl" data-k="l">◀</button><button class="kr" data-k="r">▶</button>' +
      '<button class="ka" data-k="a">アクセル</button></div>' +
      '<div class="turn"></div><div class="btns"><button class="give">やめる</button></div></div>';
    const who = el.querySelector('.who');
    if (opts.name) { who.textContent = opts.name + 'ちゃん　'; if (opts.color) who.style.color = opts.color; }

    const pad = el.querySelector('.ktpad');
    function set(k, v) {
      hold[k] = v;
      const b = pad.querySelector('[data-k="' + k + '"]'); if (b) b.classList.toggle('on', v);
    }
    pad.addEventListener('pointerdown', ev => {                     // 指ごとに覚えるので、曲がりながらアクセルも押せる
      const b = ev.target.closest('button'); if (!b) return;
      ev.preventDefault(); ptr.set(ev.pointerId, b.dataset.k); set(b.dataset.k, true);
      try { b.setPointerCapture(ev.pointerId); } catch (e) { /* 使えなくても動く */ }
    });
    const up = ev => { const k = ptr.get(ev.pointerId); if (k) { ptr.delete(ev.pointerId); set(k, false); } };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    el.querySelector('.give').onclick = () => finish({ gave: true });
    (opts.view || document.body).appendChild(el);
    st.el = el;
    addEventListener('keydown', kd); addEventListener('keyup', ku);

    const cv = el.querySelector('.road'), cx = cv.getContext('2d');
    const PX = 300 / 22, PY = 142 / 40, KY = 142;                   // 横の縮尺（1mあたり）・たての縮尺・カートの位置
    st.last = performance.now();
    st.raf = requestAnimationFrame(step);

    function kd(ev) {
      if (!st.on) return;
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); set('l', true); }
      else if (ev.key === 'ArrowRight') { ev.preventDefault(); set('r', true); }
      else if (ev.key === ' ' || ev.key === 'ArrowUp') { ev.preventDefault(); set('a', true); }
    }
    function ku(ev) {
      if (ev.key === 'ArrowLeft') set('l', false);
      else if (ev.key === 'ArrowRight') set('r', false);
      else if (ev.key === ' ' || ev.key === 'ArrowUp') set('a', false);
    }
    function center(d) {                                            // その地点でのコースの真ん中
      const i = Math.max(0, Math.min(course.length - 1, Math.round(d)));
      return course[i];
    }
    function step(now) {
      if (!st.on) return;
      const dt = Math.min(0.05, (now - st.last) / 1000); st.last = now;
      st.t += dt; st.left -= dt;
      // 速さ
      if (hold.a) st.v += KT_ACC * dt;
      st.v -= KT_DRAG * st.v * dt;
      if (st.off) { st.v -= KT_OFFD * dt; st.v = Math.min(st.v, KT_OFFV); }   // 草の上は大きく落ちる
      st.v = Math.max(0, Math.min(KT_VMAX, st.v));
      // 曲がる（止まっているとほとんど曲がれない）
      const turn = (hold.r ? 1 : 0) - (hold.l ? 1 : 0);
      st.kx += turn * KT_STEER * Math.min(1, st.v / 5) * dt;
      st.dist += st.v * dt;
      const was = st.off;
      st.off = Math.abs(st.kx - center(st.dist)) > KT_W;
      if (st.off && !was) { st.offN++; st.msg = 'コースアウト！'; if (sfx.ng) sfx.ng(); }
      if (!st.off && was) st.msg = '';
      draw();
      if (st.dist >= KT_LEN) return finish({ cleared: true });
      if (st.left <= 0) return finish({ timeUp: true });
      st.raf = requestAnimationFrame(step);
    }
    function sx(mx) { return 150 + (mx - st.kx) * PX; }
    function sy(dd) { return KY - dd * PY; }
    function draw() {
      cx.fillStyle = '#8fcf6a'; cx.fillRect(0, 0, 300, 170);        // 草
      cx.beginPath();                                               // コース
      for (let dd = -6; dd <= 40; dd++) { const c = center(st.dist + dd); cx.lineTo(sx(c - KT_W), sy(dd)); }
      for (let dd = 40; dd >= -6; dd--) { const c = center(st.dist + dd); cx.lineTo(sx(c + KT_W), sy(dd)); }
      cx.closePath(); cx.fillStyle = '#5b6470'; cx.fill();
      cx.strokeStyle = 'rgba(255,255,255,.75)'; cx.lineWidth = 2; cx.setLineDash([6, 8]);   // 真ん中の線
      cx.beginPath();
      for (let dd = -6; dd <= 40; dd++) { const c = center(st.dist + dd); cx.lineTo(sx(c), sy(dd)); }
      cx.stroke(); cx.setLineDash([]);
      if (st.dist + 40 >= KT_LEN) {                                 // ゴール
        const dd = KT_LEN - st.dist, c = center(KT_LEN);
        cx.fillStyle = '#e5484d'; cx.fillRect(sx(c - KT_W), sy(dd) - 3, KT_W * 2 * PX, 6);
      }
      cx.fillStyle = st.off ? '#e5484d' : '#2f6fd0';                // カート
      cx.strokeStyle = '#fff'; cx.lineWidth = 2;
      cx.beginPath(); cx.roundRect ? cx.roundRect(150 - 8, KY - 11, 16, 22, 4) : cx.rect(150 - 8, KY - 11, 16, 22);
      cx.fill(); cx.stroke();
      const t = el.querySelector('.tmr');
      t.textContent = '残り ' + Math.max(0, st.left).toFixed(1) + ' 秒';
      t.classList.toggle('low', st.left <= 10);
      el.querySelector('.dist').textContent = Math.floor(st.dist) + ' / ' + KT_LEN + ' m';
      el.querySelector('.spd').textContent = Math.round(st.v * 3.6) + ' km/h';
      el.querySelector('.turn').textContent = st.msg || (st.off ? 'コースにもどって！' : 'カーブの手前でアクセルを離す');
    }
    function finish(how) {
      if (!st.on) return;
      st.on = false;
      cancelAnimationFrame(st.raf);
      removeEventListener('keydown', kd); removeEventListener('keyup', ku);
      removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (st.el) st.el.remove(); st.el = null;
      const bonus = how.cleared ? (st.t <= 30 ? 4 : st.t <= 35 ? 3 : st.t <= 42 ? 2 : 1) : 0;   // 速いほど大きい（30秒／35秒／42秒で区切る）
      const gain = sum(how, bonus);
      const word = how.cleared ? (st.t <= 30 ? 'きれいに走れた！' : st.t <= 35 ? '気持ちよく走れた' : st.t <= 42 ? '走りきった！' : 'なんとか走りきった')
                 : how.gave ? 'とちゅうでやめた' : Math.floor(st.dist) + 'm で時間切れ…';
      if (sfx.end) sfx.end(!!how.cleared);
      if (opts.onEnd) opts.onEnd({
        key: 'kart', cleared: !!how.cleared, timeUp: !!how.timeUp, gave: !!how.gave,
        secs: +st.t.toFixed(1), dist: Math.floor(st.dist), offN: st.offN, stat: '体力', gain, bonus, word
      });
    }
    return { close: () => finish({ gave: true }), state: st };
  }

  // ---- そろばん ----
  // 3けたのそろばん。上の珠（五玉）が5、下の珠（一玉）が1つずつ1。
  // 読み上げられた数を、珠を動かして足し引きする。引き算もランダムに混ざる（答えがマイナスにならない数だけ選ぶ）。
  // 今いくつかは画面に出さない（そろばんの上だけで見る）。
  // 1問につき SR_ASK 秒。そのうちに合わせられなければ、CPU がお手本として珠を1つずつ動かし、次の問題へ進む。
  // 止まってしまわず必ず先へ進むので、動かし方を見て覚えられる。上がる量は「自分で弾けた問題の数」で決まる
  const SR_COLS = 3, SR_N = 5, SR_ASK = 5, SR_STEP = 0.75;          // けた数・問題の数・1問の持ち時間（秒）・お手本の1手ごとの間かく（秒）
  const SR_FIG = ['百', '十', '一'];
  function openSoro(opts) {
    const ops = [];                                                // 問題を作る。3回に1回くらい引き算を混ぜる
    let run = 0;
    for (let i = 0; i < SR_N; i++) {
      const minus = i > 0 && run >= 8 && Math.random() < 0.35;      // 1問めと、残りが少ない時は足し算だけ
      const v = minus ? 4 + Math.floor(Math.random() * Math.min(45, run - 3))   // 引く数は、答えがマイナスにならない範囲から
                      : 4 + Math.floor(Math.random() * 45);
      run += minus ? -v : v;
      ops.push({ minus, v, goal: run });
    }
    const st = { ops, step: 0, goal: ops[0].goal, cols: [], selfN: 0, demo: false, ask: SR_ASK, msg: '', ng: new Set(),
                 on: true, t: 0, el: null, tick: 0, jobs: [] };
    for (let i = 0; i < SR_COLS; i++) st.cols.push({ five: 0, low: 0 });
    const sfx = opts.sfx || {};
    ensureStyle();

    const el = document.createElement('div'); el.className = 'keiko';
    el.innerHTML = '<div class="box"><h3>そろばん</h3>' +
      '<p class="sub"><span class="who"></span>読み上げられた数を、珠を動かして足していく</p>' +
      '<div class="tmr"></div><div class="task"></div>' +
      '<div class="soro"><i class="bar"></i></div>' +
      '<div class="turn"></div><div class="btns"><button class="give">やめる</button></div></div>';
    const who = el.querySelector('.who');
    if (opts.name) { who.textContent = opts.name + 'ちゃん　'; if (opts.color) who.style.color = opts.color; }

    const soro = el.querySelector('.soro');
    for (let i = 0; i < SR_COLS; i++) {                              // けたを作る（左が百のくらい）
      const col = document.createElement('div'); col.className = 'col'; col.dataset.i = i;
      col.innerHTML = '<i class="rod"></i>';
      const up = document.createElement('i'); up.className = 'bd up'; col.appendChild(up);
      for (let k = 0; k < 4; k++) { const bd = document.createElement('i'); bd.className = 'bd lo'; bd.dataset.k = k; col.appendChild(bd); }
      const fig = document.createElement('span'); fig.className = 'fig'; fig.textContent = SR_FIG[i]; col.appendChild(fig);
      soro.appendChild(col);
    }
    soro.onpointerdown = ev => {
      const bd = ev.target.closest('.bd'); if (!bd || st.demo) return;   // お手本の間はさわれない
      ev.preventDefault();
      const i = +bd.parentElement.dataset.i, c = st.cols[i];
      if (bd.classList.contains('up')) c.five = c.five ? 0 : 1;     // 五玉は、下ろす／上げる
      else { const k = +bd.dataset.k; c.low = c.low >= k + 1 ? k : k + 1; }   // 一玉は、押した珠までを上げる（すでに上がっていれば、そこまで下ろす）
      if (sfx.put) sfx.put(1);
      check();
    };
    el.querySelector('.give').onclick = () => finish({ gave: true });
    (opts.view || document.body).appendChild(el);
    st.el = el;
    st.tick = setInterval(tick, 100);
    draw();

    function later(fn, sec) { const id = setTimeout(() => { if (st.on) fn(); }, sec * 1000); st.jobs.push(id); return id; }
    function value() {                                              // 今そろばんが表している数
      let v = 0;
      for (let i = 0; i < SR_COLS; i++) v += (st.cols[i].five * 5 + st.cols[i].low) * Math.pow(10, SR_COLS - 1 - i);
      return v;
    }
    function check() {
      draw();
      if (st.demo || value() !== st.goal) return;
      st.selfN++;                                                   // 自分で弾けた
      if (sfx.note) sfx.note(880, 0.12);
      next();
    }
    function next() {
      st.step++;
      if (st.step >= SR_N) return finish({ done: true });
      st.goal = st.ops[st.step].goal;
      st.ask = SR_ASK;
      draw();
    }
    // お手本の手順を組む。珠算のやり方どおりに、上のくらいから順に足し引きする
    function digits(n) {                                             // 数を、けたごとの珠の形にする
      const out = [];
      for (let i = 0; i < SR_COLS; i++) { const d = Math.floor(n / Math.pow(10, SR_COLS - 1 - i)) % 10; out.push({ five: d >= 5 ? 1 : 0, low: d % 5 }); }
      return out;
    }
    function plan(v, minus, base) {
      const cols = digits(base), out = [];
      const prev = cols.map(c => ({ five: c.five, low: c.low }));    // 1手前の形。動いた珠を見つけて赤くするために持っておく
      const put = (i, msg) => {
        const ng = [];
        if (prev[i].five !== cols[i].five) ng.push(i + '-up');
        if (prev[i].low !== cols[i].low) {
          const a = Math.min(prev[i].low, cols[i].low), b = Math.max(prev[i].low, cols[i].low);
          for (let k = a; k < b; k++) ng.push(i + '-lo-' + k);
        }
        prev[i] = { five: cols[i].five, low: cols[i].low };
        out.push({ i, five: cols[i].five, low: cols[i].low, msg, ng });
      };
      const say = msg => out.push({ hold: true, msg, keep: true });
      for (let i = 0; i < SR_COLS; i++) {
        const d = Math.floor(v / Math.pow(10, SR_COLS - 1 - i)) % 10;
        if (!d) continue;
        if (minus) subBorrow(cols, i, d, out, put, say, '');
        else addDigit(cols, i, d, out, put, say, '');
      }
      return out;
    }
    function subBorrow(cols, i, d, out, put, say, pre) {              // そのくらいから d を引く（足りなければ、上のくらいから1くり下げる）
      if (i < 0 || d <= 0) return;
      const c = cols[i], cur = c.five * 5 + c.low, fig = SR_FIG[i] + 'のくらい';
      if (cur >= d) return subDigit(cols, i, d, out, put, say, pre + fig);
      say(pre + fig + 'は ' + cur + ' から ' + d + ' を引けないので、上のくらいから1くり下げる');
      subBorrow(cols, i - 1, 1, out, put, say, 'くり下がり：');
      addDigit(cols, i, 10 - d, out, put, say, '', fig + 'に ' + (10 - d) + ' を足す');
    }
    function addDigit(cols, i, d, out, put, say, pre, label) {       // そのくらいに d を足す（label があれば、それを見出しに使う）
      if (i < 0 || d <= 0) return;
      const c = cols[i], cur = c.five * 5 + c.low, fig = SR_FIG[i] + 'のくらい', head = label || (pre + fig);
      if (cur + d > 9) {                                             // 10の補数：上のくらいへ1くり上げて、この桁から (10−d) を取る
        say(head + 'は ' + cur + ' に ' + d + ' を足せないので、上のくらいへ1くり上げる');
        addDigit(cols, i - 1, 1, out, put, say, 'くり上がり：');
        subDigit(cols, i, 10 - d, out, put, say, fig + 'から ' + (10 - d) + ' を取る');
      } else if (c.low + d <= 4) {                                   // そのまま一玉で足せる
        c.low += d; put(i, head + '：一玉を ' + d + ' つ上げる');
      } else if (d >= 5) {                                           // 五玉を下ろして、残りを一玉で足す
        c.five = 1; put(i, head + '：五玉を下ろす（＋5）');
        if (d - 5 > 0) { c.low += d - 5; put(i, '一玉を ' + (d - 5) + ' つ上げる'); }
      } else {                                                       // 5の補数：5を入れて (5−d) を取る
        say(head + '：一玉が足りないので「5を入れて ' + (5 - d) + ' を取る」');
        c.five = 1; put(i, '五玉を下ろす（＋5）');
        c.low -= (5 - d); put(i, '一玉を ' + (5 - d) + ' つ下ろす（−' + (5 - d) + '）');
      }
    }
    function subDigit(cols, i, k, out, put, say, pre) {              // そのくらいから k を取る
      const c = cols[i];
      if (c.low >= k) { c.low -= k; put(i, pre + '：一玉を ' + k + ' つ下ろす'); }
      else if (k >= 5) {
        c.five = 0; put(i, pre + '：五玉を上げる（−5）');
        if (k - 5 > 0) { c.low -= (k - 5); put(i, '一玉を ' + (k - 5) + ' つ下ろす'); }
      } else {                                                       // 5の補数：5を取って (5−k) を入れる
        say(pre + '：一玉が足りないので「5を取って ' + (5 - k) + ' を入れる」');
        c.five = 0; put(i, '五玉を上げる（−5）');
        c.low += (5 - k); put(i, '一玉を ' + (5 - k) + ' つ上げる');
      }
    }
    function demo() {                                               // 時間内に合わせられなかった時、CPU が手順どおりに弾いて見せる
      st.demo = true; st.msg = ''; draw();
      const op = st.ops[st.step], base = st.step === 0 ? 0 : st.ops[st.step - 1].goal;
      const steps = [];
      if (value() !== base) {                                        // こちらが動かした珠を、1つずつ戻してから手順を見せる
        const now = st.cols.map(c => ({ five: c.five, low: c.low })), want = digits(base), all = [];
        const keys = [];
        for (let i = 0; i < SR_COLS; i++) {
          const k5 = now[i].five !== want[i].five ? [i + '-up'] : [];
          const lo = [];
          if (now[i].low !== want[i].low) {
            const a = Math.min(now[i].low, want[i].low), b = Math.max(now[i].low, want[i].low);
            for (let k = a; k < b; k++) lo.push(i + '-lo-' + k);
          }
          all.push({ k5, lo }); keys.push(...k5, ...lo);
        }
        steps.push({ hold: true, msg: '動かした所を、いちど ' + base + ' にもどすね', ng: [] });
        for (let i = 0; i < SR_COLS; i++) {                           // 赤くするのは、その時に直している珠だけ
          if (all[i].k5.length) { now[i].five = want[i].five; steps.push({ i, five: now[i].five, low: now[i].low, msg: SR_FIG[i] + 'のくらい：五玉をもどす', ng: all[i].k5 }); }
          if (all[i].lo.length) { now[i].low = want[i].low; steps.push({ i, five: now[i].five, low: now[i].low, msg: SR_FIG[i] + 'のくらい：一玉をもどす', ng: all[i].lo }); }
        }
        steps.push({ hold: true, msg: 'ここから、やり直すね', ng: [] });
      }
      steps.push(...plan(op.v, op.minus, base));
      let k = 0;
      const run = () => {
        if (!st.on) return;
        if (k >= steps.length) { st.demo = false; st.msg = ''; st.ng.clear(); return next(); }
        const p = steps[k++];
        st.msg = p.msg;
        if (!p.keep) st.ng = new Set(p.ng || []);                    // 赤くするのは、その手順で動かした珠だけ（説明だけの手順では、直前の赤を残す）
        if (!p.hold) {
          if (p.all) p.all.forEach((c, i) => { st.cols[i].five = c.five; st.cols[i].low = c.low; });
          else { st.cols[p.i].five = p.five; st.cols[p.i].low = p.low; }
          if (sfx.put) sfx.put(1);
        }
        draw();
        later(run, p.hold ? SR_STEP * 1.2 : SR_STEP);
      };
      later(run, 0.5);
    }
    function tick() {
      if (!st.on || st.demo) return;                                // お手本の間は、時間を止める
      st.t += 0.1; st.ask -= 0.1;
      if (st.ask <= 0) return demo();
      draw();
    }
    function draw() {
      el.querySelectorAll('.soro .col').forEach((col, i) => {
        const c = st.cols[i];
        const up = col.querySelector('.up');
        up.style.top = (c.five ? 38 : 2) + 'px';                      // 下ろすと横木にくっつく
        up.classList.toggle('ng', st.ng.has(i + '-up'));
        col.querySelectorAll('.lo').forEach((bd, k) => {
          bd.style.top = (k < c.low ? 66 + k * 19 : 95 + k * 19) + 'px';   // 上げた珠は横木にくっつき、そうでない珠は下に並ぶ
          bd.classList.toggle('ng', st.ng.has(i + '-lo-' + k));
        });
      });
      const t = el.querySelector('.tmr');
      t.textContent = st.demo ? 'お手本' : '残り ' + Math.max(0, st.ask).toFixed(1) + ' 秒';
      t.classList.toggle('low', !st.demo && st.ask <= 2);
      const task = el.querySelector('.task'); task.innerHTML = '';
      const op = st.ops[Math.min(st.step, SR_N - 1)];
      const lead = document.createElement('span');
      lead.textContent = (st.step + 1) + '問め　' + (st.demo ? 'こたえは ' : op.minus ? '−' : '＋');
      const num = document.createElement('b');
      num.textContent = st.demo ? st.goal : op.v;
      task.append(lead, num);
      el.querySelector('.turn').textContent = st.demo ? (st.msg || '珠の動かし方を見てね')
        : '珠を動かして' + (op.minus ? '引く' : '足す') + '（あと ' + (SR_N - st.step) + ' 問）';
    }
    function finish(how) {
      if (!st.on) return;
      st.on = false;
      st.jobs.forEach(clearTimeout); clearInterval(st.tick);
      if (st.el) st.el.remove(); st.el = null;
      const n = st.selfN;
      const bonus = how.gave ? 0 : n >= SR_N ? 4 : n >= 4 ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0;   // 自分で弾けた問題の数で決まる（5問で4、4問で3、2〜3問で2、1問で1）
      const gain = sum(how, bonus);
      const word = how.gave ? 'とちゅうでやめた'
                 : n >= SR_N ? 'ぜんぶ自分で弾けた！'
                 : n ? n + '問 自分で弾けた' : 'お手本を見て覚えた';
      if (sfx.end) sfx.end(n >= 4);
      if (opts.onEnd) opts.onEnd({
        key: 'soroban', cleared: n >= 4, timeUp: false, gave: !!how.gave,
        secs: +st.t.toFixed(1), selfN: n, stat: '知性', gain, bonus, word
      });
    }
    return { close: () => finish({ gave: true }), state: st };
  }

  // ---- 空手（手伝いが型になる稽古）----
  // 前半：道場の手伝いを3つ、言われるままに くりかえす。単調で、我慢が要る。
  //       この時、娘の動きはそのまま「受け」の形になっている（言葉では教えない。動きの高さを見せるだけ）
  // 中盤：先生が急に打ってくる。娘は考えずに受けてしまう。ここで手伝いと段の対応を出す
  // 後半：組手5本。飛んでくる段に合う「手伝いのボタン」で受ける
  // 我慢して続けたことが、あとで効いてくる形にしてある
  const KA_CHORES = [                                               // 手伝いと、それが対応する段
    { name: '落ち葉', say: '落ち葉を掃く！', lvName: '下段', lv: 2, col: '#1f7a4d', hz: 392.00 },   // ほうきで地面を払う＝下段払い
    { name: '窓ふき', say: '窓を拭く！',     lvName: '中段', lv: 1, col: '#2f6fd0', hz: 493.88 },   // 胸の高さで横に拭く＝中段受け
    { name: '洗たく', say: '洗濯物を干す！', lvName: '上段', lv: 0, col: '#e08a1e', hz: 587.33 }    // さおにかけるので腕が上がる＝上段受け
  ];
  const KA_LVY = [-48, -32, -14];                                   // 上段・中段・下段の高さ
  const KA_TRAIN = 12, KA_STEP = 1.15;                              // 手伝いの回数・1回の持ち時間（秒）
  const KA_BOUTS = 5, KA_READY = [0.7, 1.4], KA_GUARD = 1.6, KA_SHOW = 1.7;   // 組手の本数・構えの長さ・受けるまで・結果を見せる時間（秒）

  function openKata(opts) {
    const sfx = opts.sfx || {};
    ensureStyle();
    const st = { on: true, phase: 'train', step: 0, want: -1, good: 0, bout: 0, mine: 0, his: 0,
                 real: -1, msg: '', sub: '', tp: 'kamae', kp: 'kamae', tlv: -1, klv: -1, know: false,
                 until: 0, el: null, tick: 0, t0: performance.now() };
    const kidCol = opts.color || '#e5484d';

    const el = document.createElement('div'); el.className = 'keiko';
    el.innerHTML = '<div class="box"><h3>空手</h3>' +
      '<p class="sub"><span class="who"></span>まずは道場の手伝いから</p>' +
      '<div class="tmr"></div>' +
      '<canvas class="krstage" width="300" height="122"></canvas>' +
      '<div class="krsay"></div>' +
      '<div class="krpad"></div>' +
      '<div class="krcnt"></div>' +
      '<div class="turn"></div><div class="btns"><button class="give">やめる</button></div></div>';
    const who = el.querySelector('.who');
    if (opts.name) { who.textContent = opts.name + 'ちゃん　'; who.style.color = kidCol; }

    const pad = el.querySelector('.krpad');
    KA_CHORES.forEach((c, i) => {
      const b = document.createElement('button'); b.dataset.c = i;
      b.style.borderColor = c.col; b.style.color = c.col;
      b.innerHTML = '<b></b><span></span>';
      b.querySelector('b').textContent = c.name;
      b.querySelector('span').textContent = i + 1;
      pad.appendChild(b);
    });
    pad.addEventListener('pointerdown', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      ev.preventDefault(); press(+b.dataset.c);
    });
    el.querySelector('.give').onclick = () => finish({ gave: true });
    (opts.view || document.body).appendChild(el);
    st.el = el;
    addEventListener('keydown', key);
    const cv = el.querySelector('.krstage'), cx = cv.getContext('2d');
    st.tick = setInterval(tick, 50);
    order();

    function key(ev) {
      if (!st.on) return;
      const k = ev.key;
      if (k >= '1' && k <= '3') { ev.preventDefault(); press(+k - 1); }
    }
    function wait(sec) { st.until = performance.now() + sec * 1000; }
    function left() { return Math.max(0, (st.until - performance.now()) / 1000); }
    // ---- 前半：手伝いを言いつけられる ----
    function order() {
      if (st.step >= KA_TRAIN) return reveal();
      let c = Math.floor(Math.random() * KA_CHORES.length);
      if (c === st.want) c = (c + 1 + Math.floor(Math.random() * 2)) % KA_CHORES.length;   // 同じ手伝いは続けない
      st.want = c; st.phase = 'train'; st.msg = ''; st.kp = 'kamae'; st.klv = -1;
      st.sub = KA_CHORES[c].say;
      if (sfx.note) sfx.note(330, 0.1);
      wait(KA_STEP); draw();
    }
    // ---- 中盤：急に打たれて、体が勝手に受ける ----
    function reveal() {
      st.phase = 'reveal'; st.real = 0; st.tp = 'attack'; st.tlv = 0;
      st.kp = 'guard'; st.klv = 0; st.know = true;
      st.msg = 'そのまま！';
      st.sub = '手伝いの動きは、そのまま受けの形になっていた';
      if (sfx.note) sfx.note(880, 0.18);
      wait(3.4); draw();
    }
    function bout() {
      if (st.bout >= KA_BOUTS) return finish({ done: true });
      st.phase = 'ready'; st.real = -1; st.msg = '';
      st.tp = 'kamae'; st.kp = 'kamae'; st.tlv = -1; st.klv = -1;
      st.sub = '構えて…';
      wait(KA_READY[0] + Math.random() * (KA_READY[1] - KA_READY[0]));
      draw();
    }
    function tick() {
      if (!st.on) return;
      if (left() > 0) return draw();
      if (st.phase === 'train') {                                   // 手伝いを し損ねた
        st.msg = 'よそ見をした'; st.step++;
        st.phase = 'wait'; wait(0.6);
      } else if (st.phase === 'reveal') {
        st.sub = ''; st.msg = ''; bout();
      } else if (st.phase === 'ready') {                            // 打ってくる
        st.real = Math.floor(Math.random() * 3);
        st.phase = 'guard'; st.tp = 'wind'; st.tlv = st.real;
        st.sub = ''; wait(KA_GUARD);
        if (sfx.note) sfx.note(220, 0.08);
      } else if (st.phase === 'guard') {                            // 受けられなかった
        st.tp = 'attack'; st.his++;
        st.msg = lvName(st.real) + 'が来た。受けが間に合わなかった';
        if (sfx.ng) sfx.ng();
        st.phase = 'over'; wait(KA_SHOW);
      } else if (st.phase === 'wait') { order(); }
      else if (st.phase === 'over') { st.bout++; bout(); }
      draw();
    }
    function lvName(lv) { return ['上段', '中段', '下段'][lv]; }
    function chOf(lv) { return KA_CHORES.findIndex(c => c.lv === lv); }
    function press(c) {
      if (!st.on) return;
      if (st.phase === 'train') {
        st.kp = 'guard'; st.klv = KA_CHORES[c].lv;
        if (c === st.want) { st.good++; st.msg = ''; if (sfx.put) sfx.put(1); }
        else { st.msg = 'ちがう手伝い'; if (sfx.put) sfx.put(0); }
        st.step++; st.phase = 'wait'; wait(0.45);
        return draw();
      }
      if (st.phase === 'guard') {
        st.kp = 'guard'; st.klv = KA_CHORES[c].lv; st.tp = 'attack';
        if (KA_CHORES[c].lv === st.real) {
          st.mine++; st.msg = lvName(st.real) + 'を受けた！　一本';
          if (sfx.note) sfx.note(880, 0.16);
        } else {
          st.his++; st.msg = lvName(st.real) + 'が来た。「' + KA_CHORES[chOf(st.real)].name + '」で受ける所だった';
          if (sfx.ng) sfx.ng();
        }
        st.phase = 'over'; wait(KA_SHOW);
        return draw();
      }
    }
    // ★仮組★ 先生と娘は、いまは丸と線で描いている。あとで娘の絵に差し替える。
    //   差し替える所は、この drawFighter の中だけ。渡しているのは
    //   「どこに・どの大きさで・何色で・どちら向きで・どの構えか・どの段か」だけなので、
    //   構えごとの絵（構え・引き・突き・受け の4種類）が出来たら、そのまま当てはめられる。
    //   手伝いの動きと受けの動きは同じものを使う（それがこのゲームの肝）。
    function drawFighter(x, base, sc, col, face, pose, lv) {
      const y = KA_LVY[lv >= 0 ? lv : 1];
      cx.fillStyle = 'rgba(0,0,0,.14)';
      cx.beginPath(); cx.ellipse(x, base + 3, 15 * sc, 4 * sc, 0, 0, 7); cx.fill();
      cx.save();
      cx.translate(x, base); cx.scale(sc * face, sc);
      cx.strokeStyle = col; cx.lineWidth = 4; cx.lineCap = 'round'; cx.lineJoin = 'round';
      cx.beginPath(); cx.moveTo(0, -46); cx.lineTo(0, -18); cx.stroke();
      cx.beginPath(); cx.moveTo(-11, 0); cx.lineTo(0, -18); cx.lineTo(11, 0); cx.stroke();
      cx.beginPath();
      if (pose === 'attack') { cx.moveTo(-8, -34); cx.lineTo(2, -36); cx.moveTo(2, -36); cx.lineTo(22, y); }
      else if (pose === 'wind') { cx.moveTo(-16, y - 4); cx.lineTo(-4, -34); cx.moveTo(-4, -34); cx.lineTo(8, -36); }
      else if (pose === 'guard') { cx.moveTo(-8, -34); cx.lineTo(4, -36); cx.moveTo(4, -36); cx.lineTo(15, y); }
      else { cx.moveTo(-10, -36); cx.lineTo(0, -34); cx.moveTo(0, -34); cx.lineTo(10, -38); }
      cx.stroke();
      cx.beginPath(); cx.arc(0, -55, 9, 0, 7); cx.fillStyle = col; cx.fill();
      cx.restore();
    }
    function draw() {
      cx.fillStyle = '#f6f2ea'; cx.fillRect(0, 0, 300, 122);
      cx.fillStyle = '#e8ded0'; cx.fillRect(0, 100, 300, 22);
      drawFighter(100, 100, 0.92, '#6b7280', 1, st.tp, st.tlv);
      drawFighter(200, 100, 0.92, kidCol, -1, st.kp, st.klv);
      if (st.phase === 'train' && st.want >= 0) {                   // どの手伝いをする所か（高さで見せる）
        const c = KA_CHORES[st.want];
        cx.strokeStyle = c.col; cx.lineWidth = 3; cx.setLineDash([4, 4]);
        cx.beginPath(); cx.arc(212, 100 + KA_LVY[c.lv], 15, 0, 7); cx.stroke();
        cx.setLineDash([]);
      }
      if (st.phase === 'guard' && st.real >= 0) {                   // 打ってくる段
        const y = 100 + KA_LVY[st.real], col = KA_CHORES[chOf(st.real)].col;
        cx.fillStyle = col;
        cx.beginPath(); cx.arc(122, y, 9, 0, 7); cx.fill();
        cx.strokeStyle = col; cx.lineWidth = 4;
        cx.beginPath(); cx.arc(122, y, 16, 0, 7); cx.stroke();
        cx.font = 'bold 15px sans-serif'; cx.textAlign = 'left'; cx.fillStyle = col;
        cx.fillText(lvName(st.real), 142, y + 5);
      }
      cx.font = '10px sans-serif'; cx.textAlign = 'center';
      cx.fillStyle = '#6b7280'; cx.fillText('先生', 100, 116);
      cx.fillStyle = kidCol; cx.fillText(opts.name ? opts.name + 'ちゃん' : 'あなた', 200, 116);

      const say = el.querySelector('.krsay');
      say.textContent = st.msg || st.sub || '　';
      say.style.color = st.msg ? (st.msg.indexOf('一本') >= 0 || st.msg === 'そのまま！' ? '#1f7a4d' : '#e5484d') : '#1c1f26';
      const t = el.querySelector('.tmr');
      t.textContent = st.phase === 'train' ? '手伝い ' + Math.min(KA_TRAIN, st.step + 1) + '／' + KA_TRAIN
                    : st.phase === 'guard' ? '残り ' + left().toFixed(1) + ' 秒'
                    : st.phase === 'reveal' ? '　' : (st.bout + 1) + '本め';
      t.classList.toggle('low', st.phase === 'guard' && left() <= 0.5);
      el.querySelector('.krcnt').innerHTML = st.know
        ? '<span class="me">一本 ' + st.mine + '</span><span class="you">取られ ' + st.his + '</span>'
        : '<span class="me">できた ' + st.good + '／' + KA_TRAIN + '</span>';
      el.querySelector('.turn').textContent =
        st.phase === 'train' || st.phase === 'wait' ? '言われた手伝いのボタンを押す'
        : st.phase === 'reveal' ? '落ち葉＝下段　窓ふき＝中段　洗たく＝上段'
        : st.phase === 'ready' ? '構えて…'
        : st.phase === 'guard' ? 'その段に合う手伝いのボタンで受ける' : '　';
      el.querySelectorAll('.krpad button').forEach((b, i) => {      // 気づいたあとは、ボタンに段も出す
        b.querySelector('span').textContent = st.know ? (i + 1) + '・' + KA_CHORES[i].lvName : String(i + 1);
      });
    }
    function finish(how) {
      if (!st.on) return;
      st.on = false;
      clearInterval(st.tick);
      removeEventListener('keydown', key);
      if (st.el) st.el.remove(); st.el = null;
      const n = st.mine;
      // ボーナスの段は、ほかの習い事と同じ 0〜4
      const bonus = how.gave ? 0 : n >= KA_BOUTS ? 4 : n >= 4 ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0;
      const gain = sum(how, bonus);
      const word = how.gave ? 'とちゅうでやめた'
                 : n >= KA_BOUTS ? 'ぜんぶ受けきった！'
                 : n ? n + '本 受けた' : '受けられなかった…';
      if (sfx.end) sfx.end(n >= 4);
      if (opts.onEnd) opts.onEnd({
        key: 'karate', cleared: n >= 4, timeUp: false, gave: !!how.gave,
        secs: +((performance.now() - st.t0) / 1000).toFixed(1), mine: n, his: st.his, good: st.good,
        stat: '精神力', gain, bonus, word
      });
    }
    return { close: () => finish({ gave: true }), state: st };
  }

  // ---- 空手（組手：読み合い／保留）----
  // 目線と体の構えを見わける遊び。作ってみたが、まず「手伝いが型になる」形を見たいとのことで保留。
  // 中身は消していない。KEIKO.open('karate_yomi') で呼べる
  // 道場で先生と5本の組手。上段・中段・下段の3つだけ。
  //  1) 「構えて…」の間に手を出すと先走りで一本取られる（我慢）
  //  2) 先生の目線が先に出る。ただし3割はうそ
  //  3) そのあと体の構えが出る。こちらは必ず本当。ここから短い間に受ける場所を決める
  //  4) 受け止めると先生の体勢が崩れるので、空いた所へ打ち返して一本
  // 目ではなく体を見て、短い間に決める遊び。待てるかどうかが要るので精神力に当てた
  const KR_BOUTS = 5;                                               // 本数
  const KR_READY = [0.9, 2.0];                                      // 「構えて…」の長さ（秒。この幅でランダム）
  const KR_EYE = 0.6;                                               // 目線が出てから、体の構えが出るまで（秒）
  const KR_GUARD = 1.8, KR_HIT = 1.6;                               // 受けを決めるまで・打ち返すまで（秒）
  const KR_SHOW = 1.9;                                              // 結果を見せている時間（秒）
  const KR_LIE = 0.3;                                               // 目線がうそをつく割合
  const KR_LV = [                                                   // 段。色はボタンと合わせてある
    { name: '上段', y: -48, col: '#e08a1e', hz: 587.33 },
    { name: '中段', y: -32, col: '#2f6fd0', hz: 493.88 },
    { name: '下段', y: -14, col: '#1f7a4d', hz: 392.00 }
  ];

  function openKarate(opts) {
    const sfx = opts.sfx || {};
    ensureStyle();
    const st = { on: true, bout: 0, mine: 0, his: 0, phase: 'ready', eye: -1, real: -1, open: -1,
                 until: 0, msg: '', sub: '', tp: 'kamae', kp: 'kamae', tlv: -1, klv: -1,
                 el: null, tick: 0, t0: performance.now() };
    const kidCol = opts.color || '#e5484d';

    const el = document.createElement('div'); el.className = 'keiko';
    el.innerHTML = '<div class="box"><h3>空手</h3>' +
      '<p class="sub"><span class="who"></span>先生と5本の組手。目ではなく<b>体</b>を見る</p>' +
      '<div class="tmr"></div>' +
      '<canvas class="krstage" width="300" height="122"></canvas>' +
      '<div class="krsay"></div>' +
      '<div class="krpad"></div>' +
      '<div class="krcnt"></div>' +
      '<div class="turn"></div><div class="btns"><button class="give">やめる</button></div></div>';
    const who = el.querySelector('.who');
    if (opts.name) { who.textContent = opts.name + 'ちゃん　'; who.style.color = kidCol; }

    const pad = el.querySelector('.krpad');
    KR_LV.forEach((lv, i) => {
      const b = document.createElement('button'); b.dataset.l = i;
      b.style.borderColor = lv.col; b.style.color = lv.col;
      b.innerHTML = '<b></b><span></span>';
      b.querySelector('b').textContent = lv.name;
      b.querySelector('span').textContent = i + 1;
      pad.appendChild(b);
    });
    pad.addEventListener('pointerdown', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      ev.preventDefault(); press(+b.dataset.l);
    });
    el.querySelector('.give').onclick = () => finish({ gave: true });
    (opts.view || document.body).appendChild(el);
    st.el = el;
    addEventListener('keydown', key);
    const cv = el.querySelector('.krstage'), cx = cv.getContext('2d');
    st.tick = setInterval(tick, 50);
    bout();

    function key(ev) {
      if (!st.on) return;
      const k = ev.key;
      if (k >= '1' && k <= '3') { ev.preventDefault(); press(+k - 1); }
    }
    function wait(sec) { st.until = performance.now() + sec * 1000; }
    function left() { return Math.max(0, (st.until - performance.now()) / 1000); }
    function bout() {
      if (st.bout >= KR_BOUTS) return finish({ done: true });
      st.phase = 'ready'; st.eye = -1; st.real = -1; st.open = -1;
      st.tp = 'kamae'; st.kp = 'kamae'; st.tlv = -1; st.klv = -1;
      st.msg = ''; st.sub = st.bout === 0 ? '目線はうそのことがある。体の構えを見て受ける' : '構えて…　まだ手を出さない';
      wait(KR_READY[0] + Math.random() * (KR_READY[1] - KR_READY[0]));
      draw();
    }
    function tick() {
      if (!st.on) return;
      if (left() > 0) return draw();
      if (st.phase === 'ready') {                                   // 目線が出る（3割はうそ）
        st.real = Math.floor(Math.random() * 3);
        st.eye = Math.random() < KR_LIE ? (st.real + 1 + Math.floor(Math.random() * 2)) % 3 : st.real;
        st.phase = 'eye'; st.sub = '目線が動いた'; wait(KR_EYE);
        if (sfx.put) sfx.put(0);
      } else if (st.phase === 'eye') {                              // 体の構えが出る（こちらは本当）
        st.phase = 'guard'; st.tp = 'wind'; st.tlv = st.real;
        st.sub = '体が動いた！ どこを受ける？'; wait(KR_GUARD);
        if (sfx.note) sfx.note(220, 0.08);
      } else if (st.phase === 'guard') {                            // 受けられなかった
        st.tp = 'attack'; st.tlv = st.real; st.kp = 'kamae';
        st.his++; st.msg = KR_LV[st.real].name + 'が来た。受けが間に合わなかった'; over(KR_SHOW);
        if (sfx.ng) sfx.ng();
      } else if (st.phase === 'counter') {                          // 打ち返せなかった
        st.msg = '打ち返せなかった（空いていたのは ' + KR_LV[st.open].name + '）'; over(KR_SHOW);
      } else if (st.phase === 'over') { st.bout++; bout(); }
      draw();
    }
    function over(sec) { st.phase = 'over'; wait(sec); }
    function press(l) {
      if (!st.on) return;
      if (st.phase === 'ready') {                                   // 我慢できずに手を出した
        st.kp = 'hit'; st.klv = l; st.tp = 'attack'; st.tlv = Math.floor(Math.random() * 3);
        st.his++; st.msg = '先走り！ まだ先生は動いていない';
        if (sfx.ng) sfx.ng();
        return over(KR_SHOW);
      }
      if (st.phase === 'eye' || st.phase === 'guard') {
        st.kp = 'guard'; st.klv = l; st.tp = 'attack'; st.tlv = st.real;
        if (l !== st.real) {
          st.his++;
          st.msg = KR_LV[st.real].name + 'が来た。' + KR_LV[l].name + 'で受けたので、一本取られた'
                 + (st.eye !== st.real ? '（目線はうそ）' : '');
          if (sfx.ng) sfx.ng();
          return over(KR_SHOW);
        }
        st.tp = 'broken';                                           // 受け止めた。崩れて、どこかが空く
        st.open = (st.real + 1 + Math.floor(Math.random() * 2)) % 3;
        st.msg = KR_LV[st.real].name + 'を受けた！ 空いた所へ打ち返す';
        if (sfx.note) sfx.note(660, 0.1);
        st.phase = 'counter'; wait(KR_HIT);
        return draw();
      }
      if (st.phase === 'counter') {
        st.kp = 'hit'; st.klv = l;
        if (l === st.open) { st.mine++; st.msg = '一本！　' + KR_LV[l].name + 'が決まった'; if (sfx.note) sfx.note(880, 0.16); }
        else { st.msg = '外れた（空いていたのは ' + KR_LV[st.open].name + '）'; if (sfx.put) sfx.put(0); }
        return over(KR_SHOW);
      }
    }
    // ★仮組★ 先生と娘は、いまは丸と線で描いている。あとで娘の絵に差し替える。
    //   差し替える所は、この drawFighter の中だけ。渡しているのは
    //   「どこに・どの大きさで・何色で・どちら向きで・どの構えか・どの段か」だけなので、
    //   構えごとの絵（構え・引き・突き・受け・崩れ の5種類）が出来たら、そのまま当てはめられる。
    function drawFighter(x, base, sc, col, face, pose, lv) {
      const y = KR_LV[lv >= 0 ? lv : 1].y;
      cx.fillStyle = 'rgba(0,0,0,.14)';
      cx.beginPath(); cx.ellipse(x, base + 3, 15 * sc, 4 * sc, 0, 0, 7); cx.fill();
      cx.save();
      cx.translate(x, base); cx.scale(sc * face, sc);
      if (pose === 'broken') cx.rotate(-0.22);                      // 崩れたら、のけぞる
      cx.strokeStyle = col; cx.lineWidth = 4; cx.lineCap = 'round'; cx.lineJoin = 'round';
      cx.beginPath(); cx.moveTo(0, -46); cx.lineTo(0, -18); cx.stroke();                     // 体
      cx.beginPath(); cx.moveTo(-11, 0); cx.lineTo(0, -18); cx.lineTo(11, 0); cx.stroke();   // 足
      cx.beginPath();                                                                        // 腕
      if (pose === 'attack' && lv === 2) { cx.moveTo(-8, -34); cx.lineTo(4, -38); cx.moveTo(4, -30); cx.lineTo(20, y); }
      else if (pose === 'attack' || pose === 'hit') { cx.moveTo(-8, -34); cx.lineTo(2, -36); cx.moveTo(2, -36); cx.lineTo(22, y); }
      else if (pose === 'wind') { cx.moveTo(-16, y - 4); cx.lineTo(-4, -34); cx.moveTo(-4, -34); cx.lineTo(8, -36); }
      else if (pose === 'guard') { cx.moveTo(-8, -34); cx.lineTo(4, -36); cx.moveTo(4, -36); cx.lineTo(13, y); }
      else if (pose === 'broken') { cx.moveTo(-14, -48); cx.lineTo(-2, -36); cx.moveTo(-2, -36); cx.lineTo(10, -48); }
      else { cx.moveTo(-10, -36); cx.lineTo(0, -34); cx.moveTo(0, -34); cx.lineTo(10, -38); } // 構え
      cx.stroke();
      cx.beginPath(); cx.arc(0, -55, 9, 0, 7); cx.fillStyle = col; cx.fill();                // 頭
      cx.restore();
    }
    function draw() {
      cx.fillStyle = '#f6f2ea'; cx.fillRect(0, 0, 300, 122);        // 道場の床
      cx.fillStyle = '#e8ded0'; cx.fillRect(0, 100, 300, 22);
      drawFighter(100, 100, 0.92, '#6b7280', 1, st.tp, st.tlv);
      drawFighter(200, 100, 0.92, kidCol, -1, st.kp, st.klv);
      if (st.phase === 'eye' && st.eye >= 0) {                      // 目線（うそのことがある）。細く小さく出す
        const lv = KR_LV[st.eye];
        cx.strokeStyle = lv.col; cx.lineWidth = 2; cx.setLineDash([3, 3]);
        cx.beginPath(); cx.moveTo(112, 45); cx.lineTo(186, 100 + lv.y); cx.stroke();
        cx.setLineDash([]);
        cx.beginPath(); cx.arc(186, 100 + lv.y, 4, 0, 7); cx.fillStyle = lv.col; cx.fill();
        cx.font = 'bold 12px sans-serif'; cx.textAlign = 'left'; cx.fillStyle = lv.col;
        cx.fillText('目：' + lv.name + '？', 196, 104 + lv.y);
      }
      if (st.phase === 'guard' && st.real >= 0) {                   // 体の構え（必ず本当）。大きく出す
        const lv = KR_LV[st.real];
        cx.fillStyle = lv.col;                                     // 先生の頭と重ならないよう、少し前に出す
        cx.beginPath(); cx.arc(122, 100 + lv.y, 9, 0, 7); cx.fill();
        cx.strokeStyle = lv.col; cx.lineWidth = 4;
        cx.beginPath(); cx.arc(122, 100 + lv.y, 16, 0, 7); cx.stroke();
        cx.font = 'bold 15px sans-serif'; cx.textAlign = 'left'; cx.fillStyle = lv.col;
        cx.fillText('体：' + lv.name, 142, 105 + lv.y);
      }
      if (st.phase === 'counter' && st.open >= 0) {                 // 崩れて空いた所
        const lv = KR_LV[st.open];
        cx.strokeStyle = '#e5484d'; cx.lineWidth = 3; cx.setLineDash([5, 4]);
        cx.beginPath(); cx.arc(106, 100 + lv.y, 15, 0, 7); cx.stroke();
        cx.setLineDash([]);
        cx.font = 'bold 14px sans-serif'; cx.textAlign = 'left'; cx.fillStyle = '#e5484d';
        cx.fillText('あき：' + lv.name, 126, 105 + lv.y);
      }
      cx.font = '10px sans-serif'; cx.textAlign = 'center';
      cx.fillStyle = '#6b7280'; cx.fillText('先生', 100, 116);
      cx.fillStyle = kidCol; cx.fillText(opts.name ? opts.name + 'ちゃん' : 'あなた', 200, 116);

      const say = el.querySelector('.krsay');
      say.textContent = st.msg || st.sub || '　';
      say.style.color = st.msg ? (st.msg.indexOf('一本！') === 0 ? '#1f7a4d' : st.msg.indexOf('受けた') === 0 ? '#2f6fd0' : '#e5484d') : '#1c1f26';
      const t = el.querySelector('.tmr');
      const show = st.phase === 'guard' || st.phase === 'counter';
      t.textContent = show ? '残り ' + left().toFixed(1) + ' 秒' : (st.bout + 1) + '本め';
      t.classList.toggle('low', show && left() <= 0.4);
      el.querySelector('.krcnt').innerHTML =
        '<span class="me">一本 ' + st.mine + '</span><span class="you">取られ ' + st.his + '</span>';
      el.querySelector('.turn').textContent =
        st.phase === 'ready' ? '先に手を出すと、先走りで一本取られる'
        : st.phase === 'eye' ? '目線はうそのことがある。体を待つ'
        : st.phase === 'guard' ? '同じ段のボタンで受ける'
        : st.phase === 'counter' ? '赤い所へ打ち返す'
        : '　';
      // 打ち返す所はボタンでは光らせない（先生の体の赤い丸を見て決める）
    }
    function finish(how) {
      if (!st.on) return;
      st.on = false;
      clearInterval(st.tick);
      removeEventListener('keydown', key);
      if (st.el) st.el.remove(); st.el = null;
      const n = st.mine;
      // ボーナスの段は、ほかの習い事と同じ 0〜4
      const bonus = how.gave ? 0 : n >= KR_BOUTS ? 4 : n >= 4 ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0;
      const gain = sum(how, bonus);
      const word = how.gave ? 'とちゅうでやめた'
                 : n >= KR_BOUTS ? 'ぜんぶ一本！'
                 : n ? n + '本 取った' : '一本も取れなかった…';
      if (sfx.end) sfx.end(n >= 4);
      if (opts.onEnd) opts.onEnd({
        key: 'karate', cleared: n >= 4, timeUp: false, gave: !!how.gave,
        secs: +((performance.now() - st.t0) / 1000).toFixed(1), mine: n, his: st.his,
        stat: '精神力', gain, bonus, word
      });
    }
    return { close: () => finish({ gave: true }), state: st };
  }

  // ---- ダンス（先生の振り付けを なぞる）----
  // 先生がまず手本を見せる。動きながら「ステップ！」と言うだけで、その言葉は画面に残さない。
  // 見せ終わったら、同じ並びになるようにカードを選び、娘が通しでおどる。
  // そろばんと同じで6回。合わなかった回は、先生がもう一度お手本を見せてから次へ進む（止まらない）。
  const CHO_ROUNDS = 5, CHO_LEN = [3, 4, 5, 6, 7];                  // 回数・回ごとの手数
  const CHO_ASK = 8, CHO_ASK_PER = 1;                               // 持ち時間は「8秒＋1手につき1秒」（3手で11秒、7手で15秒）
  const CHO_STEP = 0.75, CHO_BEAT = 0.55;                           // お手本の1手ごとの間かく・本番の1手ごとの間かく（秒）
  const CHO_MOVES = [                                               // 6つの動き
    { name: 'ステップ', col: '#2f6fd0', hz: 392.00 },
    { name: 'クラップ', col: '#0f7d8c', hz: 440.00 },
    { name: 'ウェーブ', col: '#b8632a', hz: 349.23 },
    { name: 'ターン',   col: '#1f7a4d', hz: 493.88 },
    { name: 'ジャンプ', col: '#e08a1e', hz: 587.33 },
    { name: 'ポーズ',   col: '#7c3aed', hz: 783.99 }
  ];
  function choMake(len) {                                           // お手本の並びを作る。同じ動きは続けない
    const out = [];
    for (let i = 0; i < len; i++) {
      let m = Math.floor(Math.random() * CHO_MOVES.length);
      if (i && m === out[i - 1]) m = (m + 1 + Math.floor(Math.random() * (CHO_MOVES.length - 1))) % CHO_MOVES.length;
      out.push(m);
    }
    return out;
  }

  function openChoreo(opts) {
    const sfx = opts.sfx || {};
    ensureStyle();
    const st = { on: true, t: 0, round: 0, phase: 'show', ans: [], put: [], selfN: 0,
                 say: '', ask: CHO_ASK + CHO_ASK_PER * CHO_LEN[0], tp: -1, kp: -1, el: null, tick: 0, jobs: [] };
    const kidCol = opts.color || '#e5484d';
    const t0w = performance.now();                                  // かかった時間（点には使わない）

    const el = document.createElement('div'); el.className = 'keiko';
    el.innerHTML = '<div class="box"><h3>ダンス</h3>' +
      '<p class="sub"><span class="who"></span>先生の振り付けを見て、同じ並びにする</p>' +
      '<div class="tmr"></div>' +
      '<canvas class="chstage" width="300" height="112"></canvas>' +
      '<div class="chsay"></div>' +
      '<div class="chslots"></div>' +
      '<div class="chcards"></div>' +
      '<div class="turn"></div>' +
      '<div class="btns"><button class="del">けす</button><button class="go primary">これで踊る</button><button class="give">やめる</button></div></div>';
    const who = el.querySelector('.who');
    if (opts.name) { who.textContent = opts.name + 'ちゃん　'; who.style.color = kidCol; }

    const slots = el.querySelector('.chslots');
    for (let i = 0; i < CHO_LEN[CHO_LEN.length - 1]; i++) {         // いちばん長い回のぶんだけ作っておき、回ごとに出し入れする
      const b = document.createElement('button'); b.className = 'sl'; b.dataset.i = i;
      b.innerHTML = '<i></i><span></span>';
      b.querySelector('i').textContent = i + 1;
      slots.appendChild(b);
    }
    const cards = el.querySelector('.chcards');
    CHO_MOVES.forEach((mv, i) => {
      const b = document.createElement('button'); b.className = 'cd'; b.dataset.m = i;
      b.textContent = mv.name; b.style.borderColor = mv.col; b.style.color = mv.col;
      cards.appendChild(b);
    });
    cards.onclick = ev => { const b = ev.target.closest('.cd'); if (b) put(+b.dataset.m); };
    el.querySelector('.del').onclick = () => back();
    el.querySelector('.go').onclick = () => go();
    el.querySelector('.give').onclick = () => finish({ gave: true });
    (opts.view || document.body).appendChild(el);
    st.el = el;
    addEventListener('keydown', key);
    st.tick = setInterval(tick, 100);
    const cv = el.querySelector('.chstage'), cx = cv.getContext('2d');
    start();

    function later(fn, sec) { const id = setTimeout(() => { if (st.on) fn(); }, sec * 1000); st.jobs.push(id); return id; }
    function len() { return CHO_LEN[Math.min(st.round, CHO_ROUNDS - 1)]; }
    function askTime() { return CHO_ASK + CHO_ASK_PER * len(); }    // 手数が多い回ほど、覚える時間もいる
    function key(ev) {
      if (!st.on) return;
      const k = ev.key;
      if (k >= '1' && k <= '6') { ev.preventDefault(); return put(+k - 1); }
      if (k === 'Backspace' || k === 'Delete') { ev.preventDefault(); return back(); }
      if (k === 'Enter') { ev.preventDefault(); return go(); }
    }
    function tick() {
      if (!st.on) return;
      st.t += 0.1;
      if (st.phase !== 'ask') return;                               // お手本と本番の間は、時間を止める
      st.ask -= 0.1;
      if (st.ask <= 0) { st.say = '時間だよ。もういちど見せるね'; return show(true); }
      draw();
    }
    function start() { st.ans = choMake(len()); show(false); }
    // ---- 先生がお手本を見せる。言葉はその場で言うだけで、画面には残さない ----
    function show(again) {
      st.phase = 'show'; st.put = []; st.kp = -1;
      if (!again) st.say = (st.round + 1) + '回め、見ててね';
      draw();
      let k = 0;
      const run = () => {
        if (!st.on) return;
        if (k >= st.ans.length) {
          st.tp = -1; st.say = ''; draw();                          // 言った言葉は消す
          return later(() => {
            if (again) return next();
            st.phase = 'ask'; st.ask = askTime(); draw();
          }, 0.7);
        }
        const m = st.ans[k++];
        st.tp = m; st.say = CHO_MOVES[m].name + '！';
        if (sfx.note) sfx.note(CHO_MOVES[m].hz, 0.16);
        draw();
        later(run, CHO_STEP);
      };
      later(run, again ? 0.9 : 1.1);
    }
    function put(m) {
      if (!st.on || st.phase !== 'ask' || st.put.length >= len()) return;
      st.put.push(m); st.kp = m;                                    // 押すと、その場で娘がその動きをする
      if (sfx.note) sfx.note(CHO_MOVES[m].hz, 0.14);
      draw();
    }
    function back() {
      if (!st.on || st.phase !== 'ask' || !st.put.length) return;
      st.put.pop(); st.kp = -1;
      if (sfx.put) sfx.put(0);
      draw();
    }
    // ---- 娘が、選んだ並びを通しでおどる ----
    function go() {
      if (!st.on || st.phase !== 'ask' || st.put.length < len()) return;
      st.phase = 'dance'; st.say = ''; draw();
      let k = 0;
      const run = () => {
        if (!st.on) return;
        if (k >= st.put.length) { st.kp = -1; draw(); return later(judge, 0.4); }
        const m = st.put[k++];
        st.kp = m;
        if (sfx.note) sfx.note(CHO_MOVES[m].hz, 0.16);
        draw();
        later(run, CHO_BEAT);
      };
      later(run, 0.4);
    }
    function judge() {
      const ok = st.put.length === st.ans.length && st.put.every((v, i) => v === st.ans[i]);
      if (ok) {
        st.selfN++; st.say = 'そろってた！'; st.phase = 'wait';
        if (sfx.note) sfx.note(880, 0.14);
        draw();
        return later(next, 1.1);
      }
      st.say = 'おしい。もういちど見せるね';
      if (sfx.ng) sfx.ng();
      draw();
      later(() => show(true), 1.2);
    }
    function next() {
      st.round++;
      if (st.round >= CHO_ROUNDS) return finish({ done: true });
      st.ans = choMake(len());
      show(false);
    }
    // ★仮組★ 先生と娘は、いまは丸と線で描いている。あとで娘の絵に差し替える。
    //   差し替える所は、この drawKid の中だけ。渡しているのは
    //   「どこに・どの大きさで・何色で・どの動きか（-1 は待ち）」だけなので、
    //   動きごとの絵（待ち＋6つの動きで7種類）が出来たら、そのまま当てはめられる。
    function drawKid(x, base, sc, col, m, ph) {
      const on = m >= 0;
      const bob = on ? 0 : Math.sin(ph * Math.PI * 2) * 2;
      const lift = m === 4 ? 12 : 0;                                // ジャンプの時だけ体が浮く
      cx.fillStyle = 'rgba(0,0,0,.14)';
      cx.beginPath(); cx.ellipse(x, base + 3, 14 * sc, 4 * sc, 0, 0, 7); cx.fill();
      cx.save();
      cx.translate(x, base - bob - lift); cx.scale(sc, sc);
      if (m === 3) cx.scale(0.5, 1);                                // ターンは体を細く見せて、回っている感じを出す
      cx.strokeStyle = col; cx.lineWidth = 4; cx.lineCap = 'round'; cx.lineJoin = 'round';
      cx.beginPath(); cx.moveTo(0, -46); cx.lineTo(0, -20); cx.stroke();
      const ARM = [[-17, -40, 17, -40],                             // ステップ
                   [-9, -44, 9, -44],                               // クラップ（手を前で合わせる）
                   [-20, -50, 20, -34],                             // ウェーブ（かたほうを上げる）
                   [-19, -46, 19, -46],                             // ターン
                   [-14, -54, 14, -54],                             // ジャンプ
                   [-17, -54, 13, -32]];                            // ポーズ
      const LEG = [[-14, 0, 14, 0], [-7, 0, 7, 0], [-10, 0, 8, 0], [-6, 0, 6, 0], [-13, -7, 13, -7], [-4, 0, 12, 0]];
      const arm = on ? ARM[m] : [-13, -31, 13, -31];
      const leg = on ? LEG[m] : [-8, 0, 8, 0];
      cx.beginPath(); cx.moveTo(arm[0], arm[1]); cx.lineTo(0, -39); cx.lineTo(arm[2], arm[3]); cx.stroke();
      cx.beginPath(); cx.moveTo(leg[0], leg[1]); cx.lineTo(0, -20); cx.lineTo(leg[2], leg[3]); cx.stroke();
      cx.beginPath(); cx.arc(0, -55, 9, 0, 7); cx.fillStyle = col; cx.fill();
      cx.restore();
    }
    function draw() {
      cx.fillStyle = '#f2f4f8'; cx.fillRect(0, 0, 300, 112);
      cx.fillStyle = '#e3e7ee'; cx.fillRect(0, 94, 300, 18);
      drawKid(92, 94, 0.88, '#6b7280', st.tp, st.t / 0.6);
      drawKid(208, 94, 0.88, kidCol, st.kp, st.t / 0.6);
      cx.font = '10px sans-serif'; cx.textAlign = 'center';
      cx.fillStyle = '#6b7280'; cx.fillText('先生', 92, 108);
      cx.fillStyle = kidCol; cx.fillText(opts.name ? opts.name + 'ちゃん' : 'あなた', 208, 108);
      // ---- 先生のセリフ（その場かぎり。見せ終わると消える）----
      const say = el.querySelector('.chsay');
      say.textContent = st.say || '　';
      say.style.color = st.phase === 'show' && st.tp >= 0 ? CHO_MOVES[st.tp].col : '#1c1f26';
      // ---- マス ----
      const n = len();
      el.querySelectorAll('.chslots .sl').forEach((b, i) => {
        b.style.display = i >= n ? 'none' : '';                      // hidden だけでは、CSS の display:flex に負けて消えない
        const v = st.put[i];
        b.classList.toggle('on', st.phase === 'ask' && i === st.put.length);
        b.classList.toggle('now', st.phase === 'dance' && i === st.put.length - 1);
        const sp = b.querySelector('span');
        sp.textContent = v === undefined ? '—' : CHO_MOVES[v].name;
        sp.style.color = v === undefined ? '#b6bcc7' : CHO_MOVES[v].col;
      });
      // ---- 文字 ----
      const t = el.querySelector('.tmr');
      t.textContent = st.phase === 'ask' ? '残り ' + Math.max(0, st.ask).toFixed(1) + ' 秒'
                    : st.phase === 'show' ? 'お手本' : 'おどっているところ';
      t.classList.toggle('low', st.phase === 'ask' && st.ask <= 4);
      el.querySelector('.turn').textContent =
        st.phase === 'show' ? '先生の動きを見ておぼえる（' + (st.round + 1) + '／' + CHO_ROUNDS + '回め）'
        : st.phase === 'ask' ? (st.put.length < n ? 'おなじ並びにカードを入れる（あと ' + (n - st.put.length) + ' つ）' : '「これで踊る」を押してね')
        : '　';
      const ask = st.phase === 'ask';
      el.querySelector('.go').disabled = !ask || st.put.length < n;
      el.querySelector('.del').disabled = !ask || !st.put.length;
      el.querySelectorAll('.chcards .cd').forEach(b => { b.disabled = !ask || st.put.length >= n; });
    }
    function finish(how) {
      if (!st.on) return;
      st.on = false;
      clearInterval(st.tick); st.jobs.forEach(clearTimeout);
      removeEventListener('keydown', key);
      if (st.el) st.el.remove(); st.el = null;
      const n = st.selfN;
      // ボーナスの段は、ほかの習い事と同じ 0〜4（そろばんと同じ並び）
      const bonus = how.gave ? 0 : n >= CHO_ROUNDS ? 4 : n >= 4 ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0;   // 5回で4、4回で3、2〜3回で2、1回で1
      const gain = sum(how, bonus);
      const word = how.gave ? 'とちゅうでやめた'
                 : n >= CHO_ROUNDS ? 'ぜんぶ そろった！'
                 : n ? n + '回 そろった' : 'お手本を見ておぼえた';
      if (sfx.end) sfx.end(n >= 4);
      if (opts.onEnd) opts.onEnd({
        key: 'dance', cleared: n >= 4, timeUp: false, gave: !!how.gave,
        secs: +((performance.now() - t0w) / 1000).toFixed(1), selfN: n,
        stat: '感性', gain, bonus, word
      });
    }
    return { close: () => finish({ gave: true }), state: st };
  }

  // ---- ダンス（掛け合いリズム／保留）----
  // 先生の1小節を、同じリズムで返す遊び。作ってみたが、思っていた形と違ったので一覧から外してある。
  // 中身は消していない。KEIKO.open('dance_beat') で呼べる
  // 先生が1小節おどってみせ、同じリズムを返す（掛け合い）。動きは4つ、ボタンで出す。
  // 印は帯を右から流れてくるので、覚えていなくても見て押せる（覚えゲームにしない）。
  // 曲はこのファイルの中で作っている（外の曲は使わない）。音を出さなくても、帯と拍の点を見れば遊べる。
  // 時間の見かたは大縄跳びと同じで、音の時計で動かし、耳と目のずれを差し引いている。
  const DN_BPM = 100, DN_BEAT = 60 / DN_BPM, DN_BAR = DN_BEAT * 4, DN_SETS = 4;
  const DN_LEAD = 1.6;                                              // 帯の右はしから真ん中の枠まで、何秒ぶん見せるか
  const DN_GOOD = 0.09, DN_OK = 0.18;                               // 「ぴったり」「おしい」と見なす幅（秒）
  const DN_VIEW = 0.025;                                            // 描いてから画面に出るまでの遅れ
  const DN_MOVES = [                                                // 4つの動き。帯の印にも、この文字がそのまま出る
    { name: 'ステップ', key: 'D', col: '#2f6fd0', hz: 392.00 },
    { name: 'ターン',   key: 'F', col: '#1f7a4d', hz: 493.88 },
    { name: 'ジャンプ', key: 'J', col: '#e08a1e', hz: 587.33 },
    { name: 'ポーズ',   key: 'K', col: '#7c3aed', hz: 783.99 }
  ];
  // 押すキー。左手が D F、右手が J K（マウスでは4つを押し分けられないので、キーボードを主にする）。
  // 1〜4 と ←↓↑→ でも遊べるようにしてある
  const DN_KEYS = { d: 0, f: 1, j: 2, k: 3, '1': 0, '2': 1, '3': 2, '4': 3,
                    arrowleft: 0, arrowdown: 1, arrowup: 2, arrowright: 3 };
  const DN_BASS = [130.81, 174.61, 146.83, 196.00];                 // 曲の低い音（ド・ファ・レ・ソ）を1小節ずつ

  // 1小節ぶんのリズムを作る。n 個の印を置く。eighth が true なら、拍の裏にも置く
  function dnPattern(n, eighth) {
    const rest = [];
    for (let b = 0; b < 4; b++) { if (b) rest.push(b); if (eighth) rest.push(b + 0.5); }
    const at = [0];                                                 // 1拍めは必ず置く（入りが分かりやすい）
    while (at.length < n && rest.length) {
      const i = Math.floor(Math.random() * rest.length), s = rest[i];
      rest.splice(i, 1);
      if (at.some(p => Math.abs(p - s) < 0.5)) continue;            // 近すぎる所は避ける
      at.push(s);
    }
    at.sort((a, b) => a - b);
    let last = -1;
    return at.map(p => {
      let m = Math.floor(Math.random() * DN_MOVES.length);
      if (m === last) m = (m + 1 + Math.floor(Math.random() * 3)) % DN_MOVES.length;   // 同じ動きが続かないようにする
      last = m;
      return { beat: p, move: m };
    });
  }

  let dnCtx = null;                                                 // 曲を鳴らすための音の箱（1つだけ作って使い回す）
  function openDance(opts) {
    const sfx = opts.sfx || {};
    const snd = opts.ear !== false;                                 // 音を出せるか（出せない時は、帯だけで遊ぶ）
    ensureStyle();

    // ---- 曲の組み立て（カウント1小節 → お手本1小節 → 自分の番1小節 …）----
    const bars = [], notes = [], teach = [];
    let bt = DN_BAR;
    for (let s = 0; s < DN_SETS; s++) {
      const pat = dnPattern([2, 3, 4, 4][s], s >= 2);               // 回を追うごとに増やす
      const tb = bt, pb = bt + DN_BAR;
      bars.push({ t: tb, kind: 'teach' }, { t: pb, kind: 'play' });
      pat.forEach(p => {
        teach.push({ t: tb + p.beat * DN_BEAT, move: p.move });
        notes.push({ t: pb + p.beat * DN_BEAT, move: p.move, set: s, hit: null });   // hit: 2 ぴったり／1 おしい／0 ずれた・ぬけ
      });
      bt = pb + DN_BAR;
    }
    const BARN = bars.length + 1, END = bt + 0.7;

    // ---- 音 ----
    let ctx = null, master = null;
    if (snd) {
      try {
        ctx = dnCtx || (dnCtx = new (window.AudioContext || window.webkitAudioContext)());
        if (ctx.state === 'suspended') ctx.resume();
        master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      } catch (e) { ctx = null; master = null; }
    }
    function pref(k) { try { const v = +localStorage.getItem(k); return isFinite(v) ? v : 0; } catch (e) { return 0; } }
    // 音が耳に届くまでの遅れ。大縄跳びの「音のずれ直し」で合わせた値をそのまま使う
    const lat = ctx ? (ctx.baseLatency || 0) + (ctx.outputLatency || 0) + pref('park12.sndOfs') / 1000 : 0;
    const tapLag = pref('park12.tapOfs') / 1000;                    // 押してから届くまでの遅れ（判定にだけ使う）
    const t0 = (ctx ? ctx.currentTime : performance.now() / 1000) + 0.6;
    let t0p = performance.now() / 1000 + 0.6, useCtx = !!ctx;      // 予備の時計。どちらも −0.6 秒から始まる
    const clock = () => useCtx ? ctx.currentTime - lat - t0 : performance.now() / 1000 - t0p;
    function checkCtx() {                                           // 音の箱が動き出さない時は、音をあきらめて画面だけで進める
      if (!useCtx || ctx.state === 'running') return;
      if (performance.now() / 1000 - t0p > 1.2) { const c = clock(); useCtx = false; t0p = performance.now() / 1000 - c; }
    }
    function tone(hz, at, dur, type, vol) {
      if (!ctx) return;
      try {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type || 'triangle'; o.frequency.setValueAtTime(hz, at);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(vol, at + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        o.connect(g); g.connect(master); o.start(at); o.stop(at + dur + 0.05);
      } catch (e) { /* 鳴らせなくても遊べる */ }
    }
    // 曲はぜんぶ先に予約しておく（コマ送りで鳴らすと、ばらついて合わなくなる）
    for (let b = 0; b < BARN; b++) {
      const at = t0 + b * DN_BAR;
      tone(DN_BASS[b % 4], at, 0.55, 'sine', 0.18);
      for (let k = 0; k < 4; k++) tone(b === 0 ? 1200 : 1500, at + k * DN_BEAT, 0.035, 'square', k === 0 ? 0.06 : 0.035);
    }
    teach.forEach(n => tone(DN_MOVES[n.move].hz, t0 + n.t, 0.15, 'triangle', 0.22));

    // ---- 画面 ----
    const st = { on: true, raf: 0, judge: '', jcol: '', jt: -9, set: 0, tp: { m: -1, t: -9 }, kp: { m: -1, t: -9 }, el: null, notes, teach };
    const el = document.createElement('div'); el.className = 'keiko';
    el.innerHTML = '<div class="box"><h3>ダンス</h3>' +
      '<p class="sub"><span class="who"></span>先生と同じリズムで返す</p>' +
      '<div class="tmr"></div>' +
      '<canvas class="dnstage" width="300" height="140"></canvas>' +
      '<canvas class="dnlane" width="300" height="50"></canvas>' +
      '<div class="dnj"></div>' +
      '<div class="dnpad"></div>' +
      '<div class="turn"></div><div class="btns"><button class="give">やめる</button></div></div>';
    const who = el.querySelector('.who');
    const kidCol = opts.color || '#e5484d';
    if (opts.name) { who.textContent = opts.name + 'ちゃん　'; who.style.color = kidCol; }

    const pad = el.querySelector('.dnpad');
    DN_MOVES.forEach((mv, i) => {
      const b = document.createElement('button');
      b.dataset.m = i; b.style.borderColor = mv.col; b.style.color = mv.col;
      b.innerHTML = '<b></b><span></span>';
      b.querySelector('b').textContent = mv.key;
      b.querySelector('span').textContent = mv.name;
      pad.appendChild(b);
    });
    pad.addEventListener('pointerdown', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      ev.preventDefault(); press(+b.dataset.m);
    });
    el.querySelector('.give').onclick = () => finish({ gave: true });
    (opts.view || document.body).appendChild(el);
    st.el = el;
    addEventListener('keydown', kd);

    const cv = el.querySelector('.dnstage'), cx = cv.getContext('2d');
    const lc = el.querySelector('.dnlane'), lx = lc.getContext('2d');
    st.raf = requestAnimationFrame(step);

    function kd(ev) {
      if (!st.on || ev.repeat) return;
      const m = DN_KEYS[String(ev.key).toLowerCase()]; if (m === undefined) return;
      ev.preventDefault(); press(m);
    }
    function flash(word, col) { st.judge = word; st.jcol = col; st.jt = clock(); }
    function press(m) {
      if (!st.on) return;
      const now = clock() - tapLag;                                 // 押してから届くまでの遅れを引いてから見る
      st.kp = { m, t: clock() };                                    // 娘はすぐ動く（待たせると押した気がしない）
      const mv = DN_MOVES[m];
      if (ctx) tone(mv.hz, ctx.currentTime, 0.12, 'triangle', 0.2);
      const b = pad.querySelector('[data-m="' + m + '"]');
      if (b) { b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 90); }
      let best = null, bd = 9;
      notes.forEach(n => {                                          // いちばん近い、まだ見ていない印をさがす
        if (n.hit !== null) return;
        const d = Math.abs(n.t - now);
        if (d < bd) { bd = d; best = n; }
      });
      if (!best || bd > DN_OK * 1.7) return flash('ずれた', '#e5484d');
      if (best.move !== m) { best.hit = 0; return flash('ちがう動き', '#e5484d'); }
      if (bd <= DN_GOOD) { best.hit = 2; flash('ぴったり', '#1f7a4d'); }
      else if (bd <= DN_OK) { best.hit = 1; flash('おしい', '#e08a1e'); }
      else { best.hit = 0; flash('ずれた', '#e5484d'); }
    }
    function step() {
      if (!st.on) return;
      checkCtx();
      st.aud = useCtx;                                              // 音の時計で動いているか（調べる時に見る）
      const now = clock();
      notes.forEach(n => { if (n.hit === null && now > n.t + DN_OK * 1.7) { n.hit = 0; flash('ぬけた', '#e5484d'); } });
      teach.forEach(n => { if (!n.done && now >= n.t) { n.done = true; st.tp = { m: n.move, t: now }; } });
      st.set = Math.max(0, Math.min(DN_SETS - 1, Math.floor((now - DN_BAR) / (DN_BAR * 2))));
      draw(now);
      if (now >= END) return finish({ done: true });
      st.raf = requestAnimationFrame(step);
    }
    // ★仮組★ 先生と娘は、いまは丸と線で描いている。あとで娘の絵に差し替える。
    //   差し替える所は、この drawDancer の中だけ。呼ぶ側からは
    //   「だれを・どこに・どの動きで・動いている最中かどうか」だけを渡しているので、
    //   動きごとの絵（待ち・ステップ・ターン・ジャンプ・ポーズの5種類）が出来たら、そのまま置きかえられる。
    function drawDancer(x, base, col, m, on, ph) {
      const bob = on ? 0 : Math.sin(ph * Math.PI * 2) * 2.2;        // 待っている間は軽く上下する
      const lift = on && m === 2 ? 13 : 0;                          // ジャンプの時だけ体が浮く
      cx.fillStyle = 'rgba(0,0,0,.14)';                             // 影
      cx.beginPath(); cx.ellipse(x, base + 3, 15, 4, 0, 0, 7); cx.fill();
      cx.save();
      cx.translate(x, base - bob - lift);
      if (on && m === 1) cx.scale(0.5, 1);                          // ターンは体を細く見せて、回っている感じを出す
      cx.strokeStyle = col; cx.lineWidth = 4; cx.lineCap = 'round'; cx.lineJoin = 'round';
      cx.beginPath(); cx.moveTo(0, -46); cx.lineTo(0, -20); cx.stroke();                     // 体
      const arm = on ? [[-17, -40, 17, -40], [-19, -46, 19, -46], [-14, -54, 14, -54], [-17, -54, 13, -32]][m]
                     : [-13, -31, 13, -31];
      cx.beginPath(); cx.moveTo(arm[0], arm[1]); cx.lineTo(0, -39); cx.lineTo(arm[2], arm[3]); cx.stroke();   // 腕
      const leg = on ? [[-14, 0, 14, 0], [-6, 0, 6, 0], [-13, -7, 13, -7], [-4, 0, 12, 0]][m]
                     : [-8, 0, 8, 0];
      cx.beginPath(); cx.moveTo(leg[0], leg[1]); cx.lineTo(0, -20); cx.lineTo(leg[2], leg[3]); cx.stroke();   // 足
      cx.beginPath(); cx.arc(0, -55, 9, 0, 7); cx.fillStyle = col; cx.fill();                 // 頭
      cx.restore();
    }
    function draw(now) {
      // ---- 上：先生と娘 ----
      cx.fillStyle = '#f2f4f8'; cx.fillRect(0, 0, 300, 140);
      cx.fillStyle = '#e3e7ee'; cx.fillRect(0, 118, 300, 22);       // 床
      const ph = now / DN_BEAT;
      const ton = now - st.tp.t < 0.3, kon = now - st.kp.t < 0.3;
      drawDancer(95, 118, '#6b7280', st.tp.m, ton, ph);
      drawDancer(205, 118, kidCol, st.kp.m, kon, ph);
      cx.font = '11px sans-serif'; cx.textAlign = 'center'; cx.fillStyle = '#6b7280';
      cx.fillText('先生', 95, 134);
      cx.fillStyle = kidCol; cx.fillText(opts.name ? opts.name + 'ちゃん' : 'あなた', 205, 134);
      // ---- 下：リズムの帯 ----
      const tv = now + DN_VIEW;                                     // 画面に出るまでの遅れの分だけ先を描く
      const px = t => 150 + (t - tv) * (150 / DN_LEAD);
      lx.fillStyle = '#1c1f26'; lx.fillRect(0, 0, 300, 50);
      lx.fillStyle = 'rgba(255,255,255,.28)';                       // 拍の点（音を出さない人は、これで拍を取る）
      for (let b = Math.max(0, Math.floor((tv - 0.4) / DN_BEAT)); b * DN_BEAT < tv + DN_LEAD + 0.4; b++) {
        const x = px(b * DN_BEAT);
        lx.fillRect(x - 1, b % 4 === 0 ? 8 : 14, 2, b % 4 === 0 ? 34 : 22);
      }
      lx.strokeStyle = '#fff'; lx.lineWidth = 2;                    // 押す枠
      lx.strokeRect(150 - 13, 6, 26, 38);
      const mark = (n, own) => {
        const x = px(n.t); if (x < -20 || x > 320) return;
        const mv = DN_MOVES[n.move];
        lx.beginPath(); lx.arc(x, 25, 11, 0, 7);
        if (!own) {                                                 // お手本は うすく塗って輪郭を付ける（自分の番のものと見分ける）
          lx.fillStyle = mv.col + '59'; lx.fill();
          lx.strokeStyle = mv.col; lx.lineWidth = 2; lx.stroke();
        } else if (n.hit === null) { lx.fillStyle = mv.col; lx.fill(); }
        else { lx.fillStyle = n.hit === 2 ? '#1f7a4d' : n.hit === 1 ? '#e08a1e' : '#4b515c'; lx.fill(); }
        lx.fillStyle = '#fff';                                      // 番号は、どちらも白（暗い帯の上でいちばん読みやすい）
        lx.font = 'bold 12px sans-serif'; lx.textAlign = 'center'; lx.textBaseline = 'middle';
        lx.fillText(mv.key, x, 25);
        if (own && n.hit !== null && n.hit > 0) {                   // 取れた印には、小さく点を付ける
          lx.beginPath(); lx.arc(x, 39, 2.5, 0, 7); lx.fillStyle = n.hit === 2 ? '#43c07a' : '#f0b24a'; lx.fill();
        }
      };
      teach.forEach(n => mark(n, false));
      notes.forEach(n => mark(n, true));
      // ---- 文字 ----
      const tm = el.querySelector('.tmr');
      tm.textContent = '残り ' + Math.max(0, END - now).toFixed(1) + ' 秒';
      tm.classList.toggle('low', END - now <= 5);
      const j = el.querySelector('.dnj');
      if (now - st.jt < 0.6) { j.textContent = st.judge; j.style.color = st.jcol; } else j.textContent = '';
      const cnt = ' （' + Math.min(DN_SETS, st.set + 1) + '／' + DN_SETS + '回め）';
      el.querySelector('.turn').textContent =
        now < DN_BAR ? 'もうすぐ はじまるよ（キーボードは D F J K）'
        : nowKind(now) === 'teach' ? 'お手本を見てね' + cnt : 'あなたの番！' + cnt;
    }
    function nowKind(now) {                                         // 今が「お手本」か「自分の番」か
      const k = Math.floor((now - DN_BAR) / DN_BAR);
      return k % 2 === 0 ? 'teach' : 'play';
    }
    function finish(how) {
      if (!st.on) return;
      st.on = false;
      cancelAnimationFrame(st.raf);
      removeEventListener('keydown', kd);
      if (ctx && master) { try { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(0, ctx.currentTime); master.disconnect(); } catch (e) { /* 止められなくてもよい */ } }
      if (st.el) st.el.remove(); st.el = null;
      const pts = notes.reduce((a, n) => a + (n.hit > 0 ? n.hit : 0), 0);
      const max = notes.length * 2, rate = max ? pts / max : 0;
      const bonus = how.gave ? 0 : rate >= 0.9 ? 4 : rate >= 0.7 ? 3 : rate >= 0.5 ? 2 : rate >= 0.25 ? 1 : 0;
      const gain = sum(how, bonus);
      const cleared = !how.gave && rate >= 0.5;
      const word = how.gave ? 'とちゅうでやめた'
                 : rate >= 0.9 ? 'ぴったり合っていた！'
                 : rate >= 0.7 ? 'よく合っていた'
                 : rate >= 0.5 ? 'おどりきった'
                 : rate >= 0.25 ? 'ところどころ合った' : 'リズムが合わなかった…';
      if (sfx.end) sfx.end(cleared);
      if (opts.onEnd) opts.onEnd({
        key: 'dance', cleared, timeUp: false, gave: !!how.gave,
        secs: +Math.max(0, Math.min(END, clock())).toFixed(1),
        pts, notes: notes.length, rate: +rate.toFixed(2), stat: '感性', gain, bonus, word
      });
    }
    return { close: () => finish({ gave: true }), state: st };
  }

  // ---- おまかせ：遊ばずに、その子の能力から結果を出す ----
  // 能力が高いほど良い結果になるが、毎回そのとおりにはならない（1割5分ずつ、上下にぶれる）。
  // 遊んだ時と同じ形で返すので、受け取る側は同じ扱いでよい
  const AUTO_TIER = [[20, 4], [14, 3], [9, 2], [5, 1]];             // 能力がこれ以上なら、ボーナスはこの大きさ
  function auto(key, stats) {
    const L = LIST.find(x => x.key === key && x.ready); if (!L) return null;
    const v = (stats && stats[L.stat]) || 0;
    let bonus = 0;
    for (const [need, b] of AUTO_TIER) if (v >= need) { bonus = b; break; }
    const luck = Math.random();
    if (luck < 0.15) bonus = Math.max(0, bonus - 1);                // 調子が悪い日
    else if (luck > 0.85) bonus = Math.min(4, bonus + 1);           // 調子が良い日
    const word = bonus >= 4 ? 'とてもうまくいった！' : bonus >= 2 ? 'うまくいった' : bonus >= 1 ? 'まあまあだった' : 'うまくいかなかった…';
    return { key, auto: true, cleared: bonus > 0, timeUp: false, gave: false, stat: L.stat, gain: JOIN + bonus, bonus, base: v, word };
  }

  // ---- 外から使う口 ----
  function open(key, opts) {
    if (key === 'juku') return openJuku(opts || {});
    if (key === 'soroban') return openSoro(opts || {});
    if (key === 'piano') return openPiano(opts || {});
    if (key === 'swim') return openSwim(opts || {});
    if (key === 'kart') return openKart(opts || {});
    if (key === 'karate') return openKata(opts || {});
    if (key === 'karate_yomi') return openKarate(opts || {});       // 保留にした、読み合いの組手
    if (key === 'dance') return openChoreo(opts || {});
    if (key === 'dance_beat') return openDance(opts || {});         // 保留にした、掛け合いリズムの方
    return null;
  }
  return { VER: '2026-11-07a', LIST, open, auto, JOIN, GAVE, SR_N, nplMake, nplBad, nplCount, JK_KEEP, JK_LIMIT, PI_KEYS, PI_MAX, PI_LIMIT, SW_GOAL, SW_LIMIT, KT_LEN, KT_LIMIT, kartCourse, DN_BEAT, DN_BAR, DN_SETS, DN_MOVES, dnPattern, CHO_ROUNDS, CHO_LEN, CHO_ASK, CHO_ASK_PER, CHO_MOVES, choMake, KR_BOUTS, KR_LV, KR_GUARD, KR_HIT, KR_LIE, KA_CHORES, KA_TRAIN, KA_BOUTS, KA_GUARD };
})();
