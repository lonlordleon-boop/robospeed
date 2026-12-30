// ---- 観察（双六案 2026-12-11）----
// このファイルは make_kansatsu.mjs が、公園のページ（../preview/park12.html）の写しの中（「描画」の前）へ差し込む。単独では動かない。
// 双六のチェックポイントで開く「見るだけ」の場面：サイコロも手番も無く、4 人が自分で行き先を決めて公園で遊ぶ。
// 行き先の選びやすさは能力で変わる（育ち具合が遊び方に出る）。数はどれも仮。
// 2026-12-11「ターン的には2ターン程度におさめ、双六に戻るくらいが良い」「公園のマスにステータスを仕込まなくても良いけど、行動の結果はステータスに反映して欲しい」
//   → 1 回の観察で、1 人 WATCH_ACTS 回だけ遊ぶ。遊び終わるたびに、その遊びの結果（gain）を能力に足し、双六の盤へ知らせる。マスそのものには能力を持たせない。
const WATCH_KIND = {   // 行き先の種類：名前・選びやすさに効く能力（能力 × この数を足す）・着いてから遊び終わるまでの秒・遊び終わった時の言葉と、能力に足す数
  swing:  { name: 'ブランコ',       w: { 感性: 1, 魅力: 0.5 },   stay: [3, 4.5],   done: 'ブランコをこいだ',           gain: { 感性: 2 } },
  slide:  { name: 'すべり台',       w: { 精神力: 1, 体力: 0.5 }, stay: [1.5, 2.5], done: 'すべり台をすべった',         gain: { 精神力: 2 } },
  gym:    { name: 'ジャングルジム', w: { 体力: 1, 精神力: 0.5 }, stay: [2.5, 3.5], done: 'ジャングルジムに登った',     gain: { 体力: 2 } },
  bar:    { name: '鉄棒',           w: { 体力: 1.2 },            stay: [1.5, 2.5], done: '鉄棒で遊んだ',               gain: { 体力: 2 } },
  sand:   { name: '砂場',           w: { 感性: 1, 知性: 0.5 },   stay: [3, 4.5],   done: '砂場で遊んだ',               gain: { 感性: 2 } },
  pond:   { name: '池と花壇',       w: { 知性: 1, 品格: 0.7 },   stay: [2, 3],     done: '池と花壇をながめた',         gain: { 知性: 2 } },
  friend: { name: '友だちのそば',   w: { 魅力: 1, 品格: 0.3 },   stay: [2, 3],     done: '友だちとおしゃべりした',     gain: { 魅力: 2 } },
  // 2026-12-31「てっぺんで叫んだを、双六の公園でも起きるようにして」：築山のてっぺんを行き先に足した。はじめて登った時は、叫んで一枚絵（元の公園の「止まったマスの出来事」と同じ絵・セリフ・+4）。
  //   同じ子の 2 回目からは「景色を覚えた」（元の公園と同じ。数は、ほかの遊びにそろえて +2）。選びやすさ（w）は仮
  top:    { name: '築山のてっぺん', w: { 精神力: 0.8, 感性: 0.3 }, stay: [0.8, 1.2], done: 'てっぺんで叫んだ',         gain: { 精神力: 4 } },
  keshiki: { name: '築山のてっぺん', w: {},                      stay: [0, 0],     done: '景色を覚えた',               gain: { 知性: 2 }, pick: false },
  walk:   { name: 'おさんぽ',       w: {},                       stay: [1, 2],     done: '公園をおさんぽした',         gain: { 体力: 1 } },
  // 2026-12-11「おじいちゃんおばあちゃんのイベントや、シーソーのイベントも足して欲しい」
  //   出来事そのもの（水をくみに走る・宝物を掘る・男の子と遊ぶ・一枚絵）は公園のページの作りをそのまま使う。event: true は 4 人で 1 回だけの出来事（結果は、出来事を見終えた時に入る）
  seesaw:  { name: 'シーソー',         w: { 魅力: 1, 体力: 0.3 },   stay: [4, 6], done: 'シーソーで遊んだ',                 gain: { 魅力: 2 } },
  boy:     { name: 'シーソー',         w: {},                       stay: [0, 0], done: 'シーソーの男の子と友達になった',   gain: { 魅力: 3, 精神力: 2 }, event: true, pick: false },   // シーソーへ行った子が、男の子と遊ぶと起きる（自分からは選ばない）
  grandma: { name: 'お婆ちゃんの所',   w: { 品格: 1, 精神力: 0.5 }, stay: [1, 2], done: 'お婆ちゃんに水を飲ませてあげた',   gain: { 品格: 3, 精神力: 2 }, event: true },
  grandpa: { name: 'お爺ちゃんの所',   w: { 知性: 0.7, 感性: 0.7 }, stay: [1, 2], done: 'お爺ちゃんの宝物を見つけた',       gain: { 感性: 3, 知性: 2 },   event: true },
  // 最終の公園の緊急ミッション「犬から逃げろ」の結果（自分からは選ばない。数は仮）
  escape:  { name: '', w: {}, stay: [0, 0], done: '犬から逃げ切った', gain: { 体力: 2, 精神力: 2 }, pick: false, flat: true },   // flat：止まった子でも 2 倍にしない
  caught:  { name: '', w: {}, stay: [0, 0], done: '犬につかまった',   gain: { 精神力: -2 },        pick: false, flat: true },
};
// ---- 最終の公園：緊急ミッション「犬から逃げろ」（2026-12-11）----
// 「最終の公園で、緊急イベント「犬から逃げろ」を発生させて欲しい。その際、プレイヤーたちに「娘を逃がすために、誘導（マス目を押す）」を案内して欲しい。」
// 2 回ずつ遊び終わったあとに起こす。犬・逃げ方・30 秒の数え方は公園のページの作り（startMission）をそのまま使う。
// → 2026-12-11：遊びは挟まない。公園に入ったらすぐ、4 人を真ん中に置いて始める（下の watchMissionGather）
// 人の子は、左の札で選んでマスを押すと、そこへ走る。選んでいない子と CPU の子は自分で逃げる。始まる前に案内を出し、「はじめる」を押すまで待つ（全員 CPU なら自分で始まる）
// want：この観察で起こすか（双六の盤が最終の公園の時に知らせる。単独で試す時は kansatsu.html?mission=1）／state：off → guide（案内）→ run（逃げている）→ done
const WATCH_MISSION = { want: new URLSearchParams(location.search).has('mission'), state: 'off', autoT: 0, autoWait: 4, queue: null };   // queue：走っている途中の子に押したマス（着いたら、そこへ向かう）
// マスを押した時（犬から逃げろの間だけ呼ばれる）：選んでいる子を、そのマスへ走らせる。走っている途中なら、今の 1 歩が済んでから向かう
const watchCanGo = ch => !ch.segs && !actBusy(ch) && !(ch.ride && ch.ride.phase !== 'ride');
function watchTap(t) {
  if (!watchMissionOn()) return watchHandTap(t);     // 公園マス：親の指示を待っている子の行き先（2026-12-11）
  if (watchCanGo(CHARS[selected])) { WATCH_MISSION.queue = null; actOnTile(t); }
  else WATCH_MISSION.queue = { i: selected, t };
}
const WATCH_FORCE = (new URLSearchParams(location.search).get('force') || '').split(',');   // 確かめ用：kansatsu.html?force=grandma,grandpa,seesaw,bar で、1P〜4P の最初の行き先を決め打ちにする
const WATCH_JOIN = 4;                                // シーソーで誰かが 1 人で待っている時、ほかの子がシーソーを選びやすくなる倍率
// 2026-12-12「公園マスのイベントは全員強制参加にして、１ターンのみにする」「対決も同じ形で、対決マスにして、乗ったプレイヤーが対決種目を決める」
//   → 公園マスにぴったり止まった時だけ、全員で公園へ。1 人 1 回だけ遊ぶ。止まった子（host）は、遊んだ結果が 2 倍。
//   → 対決マスも同じ形：止まった子が種目を決め、全員で対決する（遊びは無し）。数はどれも仮
const WATCH_ACTS = 1;                                // 1 回の公園で、1 人が遊ぶ回数（これが済んだら双六にもどる）
const WATCH_HOST_MUL = 2;                            // 公園マスに止まった子の、結果の倍率
const WATCH_DUEL_NAME = { balloon: '風船ふくらまし', amida: '鉄骨あみだ', daruma: 'だるまさんが転んだ', nawa: '大縄跳び' };
// 次に始まる 1 回の中身（双六の盤が kansatsu-stats で知らせる。単独で試す時は ?host=0、?taiketsu=daruma）
const WATCH_NEXT = (() => { const q = new URLSearchParams(location.search), h = q.get('host'), d = q.get('taiketsu');
  return { acts: WATCH_ACTS, host: h !== null && h !== '' && +h >= 0 && +h < 4 ? +h : null, duel: WATCH_DUEL_NAME[d] ? d : null }; })();
// 2026-12-11 公園マスの「指示するか、任せるか」（「指示すると裏ステータスのカルマが貯まる」「全員、指示するか任せるか選択させた方が良い」→「それで入れて」）
//   選ぶのと、カルマ・聞くかどうかを決めるのは双六の盤（board.html の pickOrders）。ここは、盤から届いた行き先（orders）へ、その子の最初の 1 回だけ向かわせる。
//   orders：1P〜4P の行き先（WATCH_KIND の名前。任せた子・聞かなかった子は null ＝ 今までどおり自分で決める）／react：その時の娘の反応（動き出す時に、頭の上に出す）
//   指示できるのは WATCH_ORDER_OK だけ。お年寄り・シーソーの男の子の出来事は「任せた時だけ」なので、指示された子は、お年寄りの前のマスにも止まらない
//   指示された所がずっと空かない時（ほかの子が先に使って、そのまま居る）は、WATCH_ORDER_TRY 回ためしてから、あきらめて自分で決める（公園の回が終わらなくなるのを防ぐ）
//   単独で試す時は kansatsu.html?shiji=hand,,pond,（1P は公園のマスを押して指示、3P は池と花壇、2P・4P は任せる）
// 2026-12-11「指示内容は書かなくていい。指示するか任せるかの二択でいい。実際に公園のマス目をクリックすることで、選んだとしたい。」
//   → 人の親は、盤では「指示する／任せる」だけを選ぶ（orders は 'hand'）。公園に入ってから、遊ばせたい所のマスを押すと、それが指示になる（下の watchHandTap）。
//   → 遊具の名前が届くのは、CPU の親の指示だけ
const WATCH_ORDER_OK = ['swing', 'slide', 'gym', 'bar', 'sand', 'pond', 'friend', 'top', 'hand'];   // 'hand' のほかは、双六の盤（board.html の ORDERS）と同じ並びにする
const WATCH_ORDER_TRY = 6;
const WATCH_REACT = { sunao: 'はーい！', shibu: '……はーい', kikanai: 'やだ！　じぶんで きめる' };
const watchOrderList = a => [0, 1, 2, 3].map(i => Array.isArray(a) && WATCH_ORDER_OK.includes(a[i]) ? a[i] : null);
WATCH_NEXT.orders = watchOrderList((new URLSearchParams(location.search).get('shiji') || '').split(','));
WATCH_NEXT.react = WATCH_NEXT.orders.map(k => k ? 'sunao' : null);
const watchElderFront = t => ['grandma', 'grandpa'].some(k => ELDER_EV[k] && ELDER_EV[k].front[0] === t.c && ELDER_EV[k].front[1] === t.r);
// 対決：state は off → gather（遊具から降りて集まる）→ play（公園のページの対決）→ done。unit：順位 1 つぶんで動く量（4 人なら +3・+1・−1・−3）
const WATCH_DUEL = { want: null, state: 'off', t: 0, unit: 1, rows: [] };   // rows：結果の札に出す、子ごとの順位と動いた能力
const WATCH_BASE = 3;                                // どの行き先にも最初からある選びやすさ（能力が低くても、たまには行く）
const WATCH_POW = v => v * v / 10;                   // 能力の足し算をこの形で効かせる（2 乗：能力が 2 倍なら 4 倍選びやすい。育ちの差がはっきり出るように）
const WATCH_SAME = 0.25;                             // 直前と同じ種類は選びにくくする倍率
const WATCH_RUN = { run: 14, skip: 8 };              // 体力がこの数以上なら走る・スキップ（それより低いと歩く）
const WATCH_ST = { on: false, wait: [0, 0, 0, 0], goal: [null, null, null, null], why: [null, null, null, null], follow: null, sig: '', t: 0, label: '', acts: WATCH_ACTS, host: null,   // acts：この回に 1 人が遊ぶ回数／host：マスに止まった子
                   busy: [false, false, false, false], res: [[], [], [], []], chg: [{}, {}, {}, {}], fin: false,     // busy：遊びの途中／res：この観察で遊び終わったもの／chg：この観察で動いた能力／fin：全員が済んだ
                   ev: [null, null, null, null], evT: [0, 0, 0, 0], idle: [0, 0, 0, 0] };   // ev：出来事の途中（grandma／grandpa／grandpaDig＝話を聞いて宝さがし中／boy）。途中の子は、出来事が済むまで次を決めない
// 池・花壇のとなりの歩けるマス（ながめる場所）。橋の上も入る
const WATCH_POND = META.tiles.filter(t => t.walk && !t.start && DIRS.some(d => { const n = tileAt(t.c + d[0], t.r + d[1]); return n && (n.label === '池' || n.label === '花壇'); }));
const watchRand = (a, b) => a + Math.random() * (b - a);
const watchFreeTile = (i, t) => t.walk && !CHARS.some((o, k) => k !== i && o.at[0] === t.c && o.at[1] === t.r) && !(CHARS[i].at[0] === t.c && CHARS[i].at[1] === t.r);
const watchPickOne = a => a[Math.floor(Math.random() * a.length)];
// 落ち着いているか（歩いていない・遊具の乗り降りの途中でない）。落ち着いている間だけ、次を決めるまでの秒を減らす
const watchSettled = ch => !!ch.root && !ch.segs && !ch.next && !actBusy(ch) && !(ch.ride && ch.ride.phase !== 'ride');
function watchNowKind(ch) {                          // 今していること（行き先の種類で）
  if (ch.ride) return 'swing';
  if (ch.act) return ch.act.kind === 'dig' ? 'sand' : ch.act.kind === 'elder' ? ch.act.who : ch.act.kind;
  return null;
}
// お年寄りの出来事がもう済んでいる（4 人で 1 回だけ）なら、行き先の候補から外す
const watchGone = k => (k === 'grandma' || k === 'grandpa') && (!ELDERS[k] || ELDER_EV[k].by !== null);
// シーソーで、子が 1 人で待っているか（i のほかに）
const watchSeesawWaiting = i => ['L', 'R'].some(sd => typeof SEESAW.users[sd] === 'number' && SEESAW.users[sd] !== i && SEESAW.seated[sd]) && ['L', 'R'].some(sd => SEESAW.users[sd] === null);
// その種類で、今から行けるマス（空いていなければ null）
function watchTileFor(i, kind) {
  const lab = s => META.tiles.filter(t => t.label === s);
  if (kind === 'swing') { const c = [8, 9].filter(c => swings[c] && swings[c].occupant === null); if (!c.length) return null; const c1 = watchPickOne(c); return lab('ブランコ').find(t => t.c === c1) || null; }
  if (kind === 'slide') return play.slide === null ? lab('すべり台')[0] : null;
  if (kind === 'gym') return play.gym === null ? lab('ジャングルジム')[0] : null;
  if (kind === 'bar') { const r = [4, 5].filter(r => BARS[r] && BARS[r].user === null); if (!r.length) return null; const r1 = watchPickOne(r); return lab('鉄棒').find(t => t.r === r1) || null; }
  if (kind === 'seesaw') return SEESAW.pivot && ['L', 'R'].some(sd => SEESAW.users[sd] === null) ? lab('シーソー')[0] || null : null;
  if (kind === 'grandma' || kind === 'grandpa') { if (watchGone(kind)) return null; const f = ELDER_EV[kind].front, t = tileAt(f[0], f[1]); return t && watchFreeTile(i, t) ? t : null; }   // ベンチの前のマスで止まると、公園のページの出来事が始まる
  let pool = [];
  if (kind === 'sand') pool = lab('砂場');
  else if (kind === 'pond') pool = WATCH_POND;
  else if (kind === 'top') pool = lab('築山（てっぺん）');
  else if (kind === 'friend') CHARS.forEach((o, k) => { if (k !== i && !o.segs) DIRS.forEach(d => { const t = tileAt(o.at[0] + d[0], o.at[1] + d[1]); if (t) pool.push(t); }); });
  else pool = META.tiles.filter(t => t.walk && !t.start);
  pool = pool.filter(t => watchFreeTile(i, t));
  return pool.length ? watchPickOne(pool) : null;
}
// i の子を、マス t へ向かわせる。何か始まったら true（自分で決めた時も、親がマスを押した時も、ここを通る）
function watchStart(i, t) {
  const ch = CHARS[i];
  const sig = () => [!!ch.segs, !!ch.next, ch.act ? ch.act.kind + ch.act.phase : '', ch.ride ? ch.ride.phase : '', ch.at.join()].join('|');
  const before = sig(), keepSel = selected, keepClip = moveClip;
  moveClip = ch.stats.体力 >= WATCH_RUN.run ? 'Run' : ch.stats.体力 >= WATCH_RUN.skip ? 'Skip' : 'Walk_Child';
  selected = i; actOnTile(t); selected = keepSel; moveClip = keepClip;   // 人がマスを押した時と同じ道を通す（選ぶ子と歩き方だけ、この子のものに差し替える）
  return sig() !== before;
}
// ---- 親がマスを押して指示する（2026-12-11）----
// hand[i]：i の子が、親の指示（マスを押す）を待っている。待っている子は、自分では動かない。左の札で子を選び、公園のマスを押す
// 押せるのは、遊具・砂場・池や花壇（そのそばのマスでもよい）・友だち（そのとなりのマスでもよい）。何も無いマスは受けつけない（押しまちがいで 1 回を使わないように）
// シーソーとお年寄りの前は、任せた時だけの出来事の場所なので、指示では行けない
// → 2026-12-11「公園の指示する、人間のイベント選べないの？」：この決まりは外した。シーソー（男の子）・お婆ちゃん・お爺ちゃんも、押せば指示できる（ベンチのマスでも、その前のマスでもよい）。
//   「出来事は任せた時だけ」は、カルマが入る前に私が足した「任せる得」。指示の代償がカルマになったので、要らなくなった。お年寄りの出来事が 4 人で 1 回だけなのは今までどおり（済んでいたら、押しても受けつけない）
WATCH_ST.hand = [false, false, false, false];
const watchHandOn = () => !watchMissionOn() && WATCH_ST.hand.some(Boolean);
function watchTapOn() { return WATCH_MISSION.state === 'run' || watchHandOn(); }                     // マスを押せる間か（知らせ・矢印の下のマスの色も、この間だけ出す）
function watchTapOk() { return WATCH_MISSION.state === 'run' ? !cpuOn(selected) && !MISSION.caught.has(selected) : watchHandOn() && WATCH_ST.hand[selected]; }
function watchHandNext(quiet) {                      // 次に指示する子を選び、見出しに案内を出す。quiet：待っている子がいなければ、見出しには触らない
  const w = [0, 1, 2, 3].filter(i => WATCH_ST.hand[i]);
  if (w.length && !WATCH_ST.hand[selected]) selected = w[0];
  if (w.length) $('watchLabel').textContent = `${childName(selected)}ちゃんに指示：遊ばせたい所のマスを押してください`;
  else if (!quiet) $('watchLabel').textContent = WATCH_ST.baseLabel || '全員で 1 回ずつ遊びます';
  WATCH_ST.sig = '';
}
function watchHandTarget(i, t) {                     // 押したマス → 行き先の種類と、実際に向かうマス。指示できない所は kind が null（why に、その訳）
  const near = (c, r, pool) => pool.filter(p => watchFreeTile(i, p)).sort((a, b) => Math.hypot(a.c - c, a.r - r) - Math.hypot(b.c - c, b.r - r))[0] || null;
  const play = playKindOf(t);
  const eld = ['grandma', 'grandpa'].find(k => { const f = ELDER_EV[k] && ELDER_EV[k].front; return f && ((f[0] === t.c && f[1] === t.r) || (t.label === 'ベンチ' && Math.abs(f[0] - t.c) + Math.abs(f[1] - t.r) === 1)); });
  if (eld) { const who = eld === 'grandma' ? 'お婆ちゃん' : 'お爺ちゃん', f = tileAt(...ELDER_EV[eld].front);
    if (watchGone(eld)) return { kind: null, why: `${who}の出来事は、もう済んでいます` };
    return f && watchFreeTile(i, f) ? { kind: eld, t: f } : { kind: null, why: `${who}の前が、空いていません` }; }
  if (play === 'seesaw') return { kind: 'seesaw', t };
  if (swingColOf(t) !== null) return { kind: 'swing', t };
  if (play) return { kind: play, t };
  if (t.label === '砂場') return { kind: 'sand', t };
  if (t.label === '築山（てっぺん）') return watchFreeTile(i, t) ? { kind: 'top', t } : { kind: null, why: 'そのマスは、空いていません' };
  if (t.label === '池' || t.label === '花壇') { const p = near(t.c, t.r, WATCH_POND); return p ? { kind: 'pond', t: p } : { kind: null, why: '池と花壇のそばが、空いていません' }; }
  if (WATCH_POND.includes(t)) return { kind: 'pond', t };
  const on = CHARS.findIndex((o, k) => k !== i && !o.segs && o.at[0] === t.c && o.at[1] === t.r);   // 友だちのいるマスを押した：そのとなりへ
  if (on >= 0) { const p = near(CHARS[i].at[0], CHARS[i].at[1], DIRS.map(d => tileAt(t.c + d[0], t.r + d[1])).filter(Boolean)); return p ? { kind: 'friend', t: p } : { kind: null, why: '友だちのとなりが、空いていません' }; }
  if (t.walk && CHARS.some((o, k) => k !== i && !o.segs && DIRS.some(d => o.at[0] + d[0] === t.c && o.at[1] + d[1] === t.r))) return { kind: 'friend', t };
  return { kind: null, why: '遊具・砂場・築山のてっぺん・池や花壇・友だち・お年寄りを押してください' };
}
function watchHandTap(t) {
  const i = selected, ch = CHARS[i]; if (!WATCH_ST.hand[i] || !t) return;
  const g = watchHandTarget(i, t); if (!g.kind) return flash(g.why);
  const tell = ok => { try { parent.postMessage({ type: 'kansatsu-shiji', i, name: WATCH_KIND[g.kind].name, ok, react: r }, '*'); } catch (e) { /* 単独で開いた時は相手がいない */ } };
  const r = WATCH_ST.react[i] || 'sunao';
  if (r === 'kikanai') {                             // 聞かない：このあと、任せた時と同じに自分で決める
    showSpeech(i, WATCH_REACT.kikanai, ch.color, 2400); WATCH_ST.react[i] = null; WATCH_ST.hand[i] = false; WATCH_ST.wait[i] = 1.6; tell(false);
    return watchHandNext();
  }
  if (!watchStart(i, g.t)) return;                   // 行けなかった（使っている子がいる・道が無い）：訳は公園のページが知らせる。もう一度、押してもらう
  showSpeech(i, WATCH_REACT[r], ch.color, 2400); WATCH_ST.react[i] = null; WATCH_ST.hand[i] = false;
  WATCH_ST.goal[i] = g.kind; WATCH_ST.why[i] = '指示'; WATCH_ST.busy[i] = true; WATCH_ST.wait[i] = watchRand(...WATCH_KIND[g.kind].stay); tell(true);
  watchHandNext();
}
function watchDecide(i) {
  const ch = CHARS[i], now = watchNowKind(ch), last = WATCH_ST.goal[i];
  if (WATCH_ST.react && WATCH_ST.react[i]) { showSpeech(i, WATCH_REACT[WATCH_ST.react[i]], ch.color, 2400); WATCH_ST.react[i] = null; }   // 指示への反応（すなお・しぶしぶ・聞かない）
  const cands = Object.entries(WATCH_KIND).filter(([k, K]) => k !== now && K.pick !== false && !watchGone(k)).map(([k, K]) => {
    const parts = Object.entries(K.w).map(([s, m]) => [s, ch.stats[s] * m]);
    const top = parts.sort((a, b) => b[1] - a[1])[0];
    return { k, w: (WATCH_BASE + WATCH_POW(parts.reduce((a, p) => a + p[1], 0))) * (k === last ? WATCH_SAME : 1) * (k === 'seesaw' && watchSeesawWaiting(i) ? WATCH_JOIN : 1), why: top ? top[0] : null };
  });
  let r = Math.random() * cands.reduce((a, c) => a + c.w, 0), pick = cands[cands.length - 1];
  for (const c of cands) { r -= c.w; if (r <= 0) { pick = c; break; } }
  const forced = WATCH_ST.res[i].length === 0 && cands.find(c => c.k === WATCH_FORCE[i]); if (forced) pick = forced;
  const ord = WATCH_ST.res[i].length === 0 && WATCH_ST.order ? WATCH_ST.order[i] : null;   // 親の指示（最初の 1 回だけ）
  const giveUp = () => { if (ord && ++WATCH_ST.orderTry[i] >= WATCH_ORDER_TRY) { WATCH_ST.order[i] = null; showSpeech(i, 'あいてなかった…', ch.color, 2200); } WATCH_ST.wait[i] = 0.5; };
  if (ord) pick = { k: ord, w: 0, why: '指示' };
  const t = watchTileFor(i, pick.k);                 // （はじめは、指示された子をお年寄りの前に止まらせない行がここにあった。「出来事は任せた時だけ」をやめたので外した）
  if (!t) return giveUp();                           // 空いていない：少し待って選び直す
  if (!watchStart(i, t)) return giveUp();                                 // 何も始まらなかった（道が無いなど）：選び直す
  WATCH_ST.goal[i] = pick.k; WATCH_ST.why[i] = pick.why; WATCH_ST.busy[i] = true;
  WATCH_ST.wait[i] = watchRand(...WATCH_KIND[pick.k].stay);
}
// 遊び終わった：その遊びの結果を能力に足し（0 より下へは行かない）、双六の盤へ知らせる
function watchPay(i, kind = WATCH_ST.goal[i], text = null) {   // kind・text：出来事（お年寄り・男の子）の時は、向かっていた行き先の代わりに、その出来事の結果を入れる
  const ch = CHARS[i], K = WATCH_KIND[kind], moved = {};
  const mul = WATCH_ST.host === i && !K.flat ? WATCH_HOST_MUL : 1;   // マスに止まった子は、遊んだ結果が 2 倍
  const done = (text || K.done) + (mul > 1 ? `（${mul} 倍）` : '');
  Object.entries(K.gain).forEach(([s, v0]) => { const v = v0 * mul, b = ch.stats[s]; ch.stats[s] = Math.max(0, b + v); if (ch.stats[s] !== b) { moved[s] = ch.stats[s] - b; WATCH_ST.chg[i][s] = (WATCH_ST.chg[i][s] || 0) + moved[s]; } });
  WATCH_ST.busy[i] = false; WATCH_ST.res[i].push({ text: done, delta: moved }); WATCH_ST.sig = '';
  try { parent.postMessage({ type: 'kansatsu-gain', i, text: done, delta: moved }, '*'); } catch (e) { /* 単独で開いた時は相手がいない */ }
  return moved;
}
// 出来事が済んだ：結果を入れ、頭の上にも出す。少し間をおいてから次を決める
function watchEventDone(i, kind, text = null) {
  const moved = watchPay(i, kind, text);
  WATCH_ST.goal[i] = kind; WATCH_ST.ev[i] = null; WATCH_ST.wait[i] = 2.5;
  showSpeech(i, `${text || WATCH_KIND[kind].done}！　${Object.entries(moved).map(([s, v]) => `${s} +${v}`).join('・')}`, CHARS[i].color, 2600);
}
// 築山のてっぺんに着いた（2026-12-31）：はじめてなら叫んで一枚絵（CPU の子は絵なし）、見たことがあれば景色をながめる
function watchTop(i) {
  const ch = CHARS[i], g = GENRES[ch.genre].name, yk = YAHOO_KEY[g], name = childName(i);
  ch.yahooSeen = ch.yahooSeen || new Set();
  if (!yk || ch.yahooSeen.has(g)) return watchEventDone(i, 'keshiki');
  ch.yahooSeen.add(g); WATCH_ST.ev[i] = 'top'; WATCH_ST.evT[i] = 0; WATCH_ST.idle[i] = 0; WATCH_ST.sig = '';
  showEventScene('yahoo', [
    { text: `${name}ちゃんは、築山のてっぺんに登った。公園じゅうが見わたせる。` },
    { who: name, text: YAHOO_LINE[yk] },
    { text: '大きな声を出したら、なんだか心がスッキリした。' },
  ], () => watchEventDone(i, 'top'), cpuOn(i), `../sugoroku/event_e/k_yahoo_${yk}.webp`);   // 今の服の娘（色違いは無し。天候イベントの絵と同じ）
}
// 公園のページが「大きな出来事」の能力を入れる所（bigGain）から呼ばれる。観察では公園の側の数は使わず、ここの結果（gain）を入れる
function watchBig(i, key) {
  if (key === 'grandpa') { WATCH_ST.ev[i] = 'grandpaDig'; WATCH_ST.evT[i] = 0; WATCH_ST.idle[i] = 0; WATCH_ST.sig = ''; return ''; }   // 話を聞いた：このあと砂場へ行って宝物を掘る（結果は、見つけた時）
  const kind = key === 'friend' ? 'boy' : key === 'treasure' ? 'grandpa' : key === 'grandma' ? 'grandma' : null;
  if (kind) watchEventDone(i, kind);
  return '';
}
// 1 回の観察を始める（双六から能力が届いた時・単独で開いた時・「もう一度見る」）
function watchSession() {
  CHARS.forEach((ch, i) => { WATCH_ST.wait[i] = 0.6 + i * 0.7; WATCH_ST.busy[i] = false; WATCH_ST.res[i] = []; WATCH_ST.chg[i] = {}; });   // 少しずつずれて動き出す
  WATCH_ST.fin = false; WATCH_ST.sig = ''; $('watchAgain').style.display = 'none';
  WATCH_DUEL.want = WATCH_NEXT.duel; WATCH_DUEL.state = 'off'; WATCH_ST.host = WATCH_NEXT.host; WATCH_ST.acts = WATCH_DUEL.want || WATCH_MISSION.want ? 0 : WATCH_NEXT.acts;   // 対決の回は、遊びは無し。最終の公園（犬から逃げろ）も、遊びを挟まずにすぐ始める（2026-12-11）
  WATCH_ST.order = WATCH_DUEL.want ? [null, null, null, null] : WATCH_NEXT.orders.slice(); WATCH_ST.orderTry = [0, 0, 0, 0];   // 親の指示（2026-12-11）
  WATCH_ST.react = WATCH_DUEL.want ? [null, null, null, null] : WATCH_NEXT.react.slice();
  WATCH_ST.hand = WATCH_ST.order.map((o, i) => o === 'hand' && !cpuOn(i)); WATCH_ST.order = WATCH_ST.order.map(o => o === 'hand' ? null : o); watchHandNext(true);   // 親がマスを押して指示する子
  if (WATCH_ST.order.some(Boolean)) CHARS.forEach((ch, i) => { WATCH_ST.wait[i] = WATCH_ST.order[i] ? 0.4 + i * 0.2 : WATCH_ST.wait[i] + 1.4; });   // 指示された子が先に動き出す（自分で決める子に、遊具を先に取られないように）
  WATCH_MISSION.state = 'off'; $('watchGuide').style.display = 'none'; const gb = $('watchGuideBox'); if (gb) gb.remove();
  WATCH_MISSION.gatherT = null; watchMissionCover(WATCH_MISSION.want && !WATCH_DUEL.want);   // 最終の公園：4 人を真ん中に置き終わるまで、公園の絵に札をかぶせておく
  WATCH_DUEL.rows = []; $('watchHead').querySelector('b').textContent = WATCH_DUEL.want ? '対決マス' : '公園のようす'; $('watchAll').style.display = WATCH_DUEL.want ? 'none' : '';
  watchDuelCover();
}
// 2026-12-12「対決マスに止まると公園が映る。公園を経由しないようにして欲しい」：対決の回は、公園を映さない。
//   対決の場面（VS の画面・種目の場面）が出ていない間は、公園の絵の上に札をかぶせる：始まる前は種目の名前、終わったあとは結果の表。負けた子が公園で 1 マスどく動きも、対決の回ではしない
function watchDuelCover() {
  const D = WATCH_DUEL; let el = $('duelCover');
  if (el && el.style.position) el.style.position = el.style.zIndex = '';   // ページの始めの、全体をおおう札から、いつもの札へ（2026-12-24）
  if (!D.want || VS.active || BALLOON.active || AM.active || DR.active || NW.active) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = document.createElement('div'); el.id = 'duelCover'; view.appendChild(el); }
  const done = D.state === 'done', key = D.want + (done ? ':done:' + D.rows.length : ':ready:' + WATCH_ST.host);
  if (el.dataset.key !== key) {
    el.dataset.key = key;
    const h = WATCH_ST.host, rows = D.rows.slice().sort((a, b) => a.ord - b.ord);
    el.innerHTML = `<div class="dcBox"><div class="dcTtl">${done ? '対決の結果' : '対決'}</div><div class="dcGame">${WATCH_DUEL_NAME[D.want]}</div>` + (!done
      ? `<div class="dcSub">${h !== null && CHARS[h] ? childName(h) + 'ちゃんが決めた種目です。' : ''}まもなく始まります…</div>`
      : rows.length ? `<table class="dcRows">${rows.map(r => `<tr><td class="pl">${r.place}</td><td><i style="background:${CHARS[r.k].color}"></i>${childName(r.k)}ちゃん</td><td class="dl ${r.d > 0 ? 'dcUp' : r.d < 0 ? 'dcDown' : ''}">${r.stat} ${r.d > 0 ? '+' : r.d < 0 ? '−' : '±'}${Math.abs(r.d)}</td></tr>`).join('')}</table>`
      : '<div class="dcSub">対決はできませんでした</div>') + '</div>';
  }
  el.style.display = '';
}
// ---- 対決マス：全員で対決（種目は、止まった子が双六の盤で決める）----
// 対決そのもの（VS の画面・4 つの種目・CPU の動かし方）は公園のページの作りをそのまま使う。同時に動く種目（だるまさんが転んだ・大縄跳び）は、公園と同じく先頭の 1 人だけが手で動かす
const watchPlain = ch => !!ch.root && !ch.segs && !ch.next && !ch.act && !ch.ride;
function watchDuelStep(dt) {
  const D = WATCH_DUEL;
  if (D.state === 'off') {                           // まず、遊具から降りる（この間は、種目の札をかぶせてあって公園は見えない）
    D.state = 'gather'; D.t = 0; watchFollow(null);
    CHARS.forEach(ch => { ch.next = null; stopDig(ch); gymLeave(ch); if (ch.ride) startGetOff(ch, null); else if (ch.act && ch.act.kind === 'seesaw' && ch.act.phase === 'ride') seesawGetOff(ch, null); });
    $('watchLabel').textContent = `対決：${WATCH_DUEL_NAME[D.want]}`; WATCH_ST.sig = '';
  } else if (D.state === 'gather') {                 // 全員が地面に立ったら始める（15 秒たっても降りられない子がいたら、立っている子だけで）
    D.t += dt;
    const ok = CHARS.map((ch, i) => i).filter(i => watchPlain(CHARS[i]));
    if (D.t < 0.6 || (ok.length < CHARS.length && D.t < 15)) return;
    if (ok.length < 2) { D.state = 'done'; return; }
    let who = [...ok]; const h = WATCH_ST.host;
    if (h !== null && who.includes(h)) who = [h, ...who.filter(k => k !== h)];   // 止まった子が先頭（同時に動く種目を、手で動かす子）
    if (cpuOn(who[0])) { const x = who.findIndex(k => !cpuOn(k)); if (x > 0) who.unshift(who.splice(x, 1)[0]); }   // 先頭が CPU なら、人の子を先頭に（公園と同じ決まり）
    window.PARKMAP_FORCE_GAME = D.want; startVs(who); D.state = 'play'; WATCH_ST.sig = '';
  } else if (D.state === 'play') {                   // 公園のページの対決が終わるのを待つ
    const tx = document.querySelector('.balloonGame .turn');   // 結果の文の「○○ちゃんがどく」は公園での決まりなので、対決の回では外す
    if (tx && tx.textContent.includes('がどく')) tx.textContent = tx.textContent.replace(/。[^。]*がどく$/, '');
    if (VS.active || BALLOON.active || AM.active || DR.active || NW.active) return;
    window.PARKMAP_FORCE_GAME = ''; D.state = 'done'; WATCH_ST.sig = '';
  }
}
// 公園のページが対決の勝ち負けで能力を動かす所（duelSettle）から呼ばれる。順位の数え方は公園と同じ（2 人ずつの組で、上の子 +unit・下の子 −unit。2 人とも失敗なら 2 人とも −unit）
function watchDuelSettle(results, text, game) {
  const out = {}, net = new Map(results.map(r => [r.k, 0])), stat = DUEL_STAT[game] || '精神力', ok = results.filter(r => !r.fail);
  for (let x = 0; x < results.length; x++) for (let y = x + 1; y < results.length; y++) {
    const a = results[x], b = results[y];
    const [da, db] = a.fail && b.fail ? [-1, -1] : a.fail ? [-1, 1] : b.fail ? [1, -1] : a.rank < b.rank ? [1, -1] : a.rank > b.rank ? [-1, 1] : [0, 0];
    net.set(a.k, net.get(a.k) + da); net.set(b.k, net.get(b.k) + db);
  }
  results.forEach(r => {
    const ch = CHARS[r.k], b = ch.stats[stat]; ch.stats[stat] = Math.max(0, b + net.get(r.k) * WATCH_DUEL.unit);
    const d = ch.stats[stat] - b, moved = d ? { [stat]: d } : {};
    if (d) WATCH_ST.chg[r.k][stat] = (WATCH_ST.chg[r.k][stat] || 0) + d;
    const done = `${WATCH_DUEL_NAME[game] || text}：${r.fail ? '失敗' : (1 + ok.filter(o => o.rank < r.rank).length) + ' 着'}`;
    WATCH_ST.res[r.k].push({ text: done, delta: moved });
    WATCH_DUEL.rows.push({ k: r.k, place: r.fail ? '失敗' : (1 + ok.filter(o => o.rank < r.rank).length) + ' 着', ord: r.fail ? 99 : ok.filter(o => o.rank < r.rank).length, d, stat });
    try { parent.postMessage({ type: 'kansatsu-gain', i: r.k, text: done, delta: moved }, '*'); } catch (e) { /* 単独で開いた時は相手がいない */ }
    if (d) out[r.k] = `　${stat} ${d > 0 ? '+' : '−'}${Math.abs(d)}`;
  });
  WATCH_ST.sig = ''; return out;
}
// ---- 犬から逃げろ：案内 → 始める → 結果 ----
const watchHumans = () => CHARS.map((ch, i) => i).filter(i => !cpuOn(i));
const watchTellMission = () => { try { parent.postMessage({ type: 'kansatsu-mission', state: WATCH_MISSION.state, humans: watchHumans().map(i => childName(i)) }, '*'); } catch (e) { /* 単独で開いた時は相手がいない */ } };
function watchGuideText() {                          // 札の上に出しておく、誘導のしかた
  const hs = watchHumans(), el = $('watchGuide');
  el.style.display = watchMissionOn() ? '' : 'none'; $('watchPanel').classList.toggle('ms', watchMissionOn());   // 逃げている間は、札を小さくして 4 人とも見えるようにする（遊んだ結果の行をたたむ）
  if (!watchMissionOn()) return;
  el.innerHTML = hs.length
    ? `<b>娘を逃がすために、誘導してください</b><span>① 下の札を押して、自分の娘を選ぶ</span><span>② 逃がしたい先のマス目を押す（娘がそこへ走ります）</span><small>いま誘導する子：${hs.includes(selected) ? childName(selected) + 'ちゃん' : '—'}（押したマスに着くと、次に押すまでそこで待ちます）</small><small>選んでいない子と CPU の子は、自分で逃げます</small>`
    : '<b>犬から逃げろ！</b><span>4 人とも CPU なので、みんな自分で逃げます。</span>';
}
// 2026-12-11「ゴールでの公園緊急ミッションに関して、一度、行動があってから起きているのを無くし、すぐに始めて欲しい。ただし、娘たちをマップ中央に配置してスタートすること。」
//   最終の公園は、遊びを挟まない（watchSession で acts を 0 にする）。公園に入ったら、まず 4 人を公園の真ん中のマス（WATCH_CENTER）に置き、それから案内を出す。
//   前の公園で遊具に乗ったままの子は、対決の回と同じやり方で先に降ろす（置くのは、地面に立った子だけ。15 秒たっても降りられない子は、その場から始める）。
//   降りるのを待つ間と、置く瞬間は、公園の絵に札をかぶせて見せない（子が急に場所を変わるのが見えないように）
const WATCH_CENTER = (() => { const q = (new URLSearchParams(location.search).get('chuo') || '').split(',').map(x => x.split('.').map(Number));   // 確かめ用：kansatsu.html?mission=1&chuo=10.9,2.1,2.2,9.8（1P〜4P を置くマスを差し替える）
  return q.length === 4 && q.every(p => p.length === 2 && tileAt(p[0], p[1]) && tileAt(p[0], p[1]).walk) ? q : [[4, 5], [5, 5], [6, 5], [7, 5]]; })();   // 1P〜4P を置くマス：公園の真ん中を横切る園路に、左から横 1 列。犬の入り口（上の辺）から 5 マス
function watchMissionCover(on) {
  let el = $('missionCover');
  if (!on) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = document.createElement('div'); el.id = 'missionCover'; el.innerHTML = '<div class="dcBox"><div class="dcTtl">最終の公園</div><div class="dcGame">緊急ミッション</div><div class="dcSub">娘たちが、公園の真ん中に集まります</div></div>'; view.appendChild(el); }
  el.style.display = '';
}
function watchMissionGather(dt) {
  const M = WATCH_MISSION;
  if (CHARS.some(ch => !ch.root)) return;            // キャラの読み込み中（単独で開いた直後）
  if (M.gatherT === null) {                          // まず、遊具から降りる
    M.gatherT = 0; watchFollow(null);
    CHARS.forEach(ch => { ch.next = null; stopDig(ch); gymLeave(ch); if (ch.ride) startGetOff(ch, null); else if (ch.act && ch.act.kind === 'seesaw' && ch.act.phase === 'ride') seesawGetOff(ch, null); });
  }
  M.gatherT += dt;
  if (M.gatherT < 0.3 || (!CHARS.every(watchPlain) && M.gatherT < 15)) return;
  CHARS.forEach((ch, i) => {                         // 地面に立った子を、真ん中のマスへ置く。カメラの方（+z）を向いて立つ
    if (!watchPlain(ch)) return;
    ch.at = WATCH_CENTER[i].slice(); placeChar(ch);
    ch.yaw = 0; ch.yawTarget = 0; ch.root.rotation.set(0, 0, 0); playAnim(ch, 'Idle', 0);
  });
  M.gatherT = null; watchMissionCover(false); watchMissionGuide();
}
function watchMissionGuide() {                       // 2 回ずつ遊び終わった：案内を出して、「はじめる」を待つ（→ 2026-12-11：遊びは挟まない。4 人を真ん中に置いた直後に呼ばれる）
  WATCH_MISSION.state = 'guide'; WATCH_MISSION.autoT = 0;
  watchFollow(null);                                 // 公園の全体が見える大きさにもどす（どのマスも押せるように）
  CHARS.forEach(ch => { if (ch.ride) startGetOff(ch, null); else if (ch.act && ch.act.kind === 'seesaw' && ch.act.phase === 'ride') seesawGetOff(ch, null); });   // ブランコ・シーソーの子は降りておく（乗ったままだと逃げられない）
  const hs = watchHumans(); if (hs.length && !hs.includes(selected)) selected = hs[0];
  $('optGrid').checked = true; applyTileView();      // 押す所が分かるように、マス目の線を出す
  $('watchLabel').textContent = '緊急ミッション：犬から逃げろ！';
  const box = document.createElement('div'); box.id = 'watchGuideBox';
  box.innerHTML = `<h3>緊急ミッション：犬から逃げろ！</h3>
    <p>このあと、犬が公園に入ってきます。<b>30 秒</b>のあいだ、つかまらないように逃げます。</p>
    ${hs.length ? `<p class="lead">娘を逃がすために、誘導してください。</p>
    <ol><li>左の札を押して、<b>自分の娘を選ぶ</b>（${hs.map(i => `<i style="border-color:${CHARS[i].color}">${childName(i)}ちゃん</i>`).join(' ')}）</li><li>逃がしたい先の<b>マス目を押す</b>（娘がそこへ走ります）</li></ol>
    <p class="sub">選んだ子は、押したマスに着くと、次に押すまでそこで待ちます。選んでいない子と CPU の子は、自分で逃げます。すべり台は逃げ道に使えます。</p>
    <button id="watchGo">はじめる</button>` : `<p class="sub">4 人とも CPU なので、みんな自分で逃げます。まもなく始まります。</p>`}`;
  box.onpointerdown = box.onpointerup = ev => ev.stopPropagation();
  view.appendChild(box);
  if (hs.length) $('watchGo').onclick = watchMissionStart;
  WATCH_ST.sig = ''; watchCards(); watchGuideText(); watchTellMission();
}
// 公園のページの startMission が始めるのを断る訳（同じ順に確かめる。公園のページの知らせ（flash）は、ここでは出さない決まりなので、文を読めない）
function watchMissionWhyNot() {
  if (!DOG.obj) return '犬の準備中';
  if (CHARS.some(ch => !ch.root)) return 'キャラの読み込み中';
  if (introActive()) return '開始の演出の途中';
  const on = [[BALLOON, '風船ふくらまし'], [VS, '対決の前の画面'], [AM, '鉄骨あみだ'], [DR, 'だるまさんが転んだ'], [NW, '大縄跳び']].filter(x => x[0].active).map(x => x[1]);
  return on.length ? '対決が終わっていない：' + on.join('・') : '訳は不明';
}
function watchMissionStart() {
  if (WATCH_MISSION.state !== 'guide') return;
  const gb = $('watchGuideBox'); if (gb) gb.remove();
  startMission();                                    // 公園のページの緊急ミッション（犬が入り口から走り込み、30 秒数える）
  if (!MISSION.on) {                                 // 犬の準備ができていないなどで始められなかった：結果なしで終える
    // 2026-12-11「今、バグって緊急が発生していないので調査をして欲しい」：黙って終わると訳が分からないので、公園のページが出した訳（flash の文）を双六の盤へ知らせて、記録に残す
    try { parent.postMessage({ type: 'kansatsu-mission', state: 'skip', why: watchMissionWhyNot(), humans: [] }, '*'); } catch (e) { /* 単独で開いた時は相手がいない */ }
    return watchMissionEnd(true);
  }
  WATCH_MISSION.state = 'run'; WATCH_ST.sig = ''; watchCards(); watchGuideText(); watchTellMission();
}
function watchMissionEnd(skipped = false) {          // 30 秒たった・全員つかまった（公園のページの stopMission から呼ばれる）
  if (WATCH_MISSION.state === 'done') return;
  WATCH_MISSION.state = 'done'; WATCH_MISSION.queue = null;
  $('optGrid').checked = false; applyTileView(); hoverTile = null; showInfo(null); showRoute(null);
  if (!skipped) CHARS.forEach((ch, i) => watchPay(i, MISSION.caught.has(i) ? 'caught' : 'escape'));   // 逃げ切ったか、つかまったかを能力へ
  WATCH_ST.sig = ''; watchCards(); watchGuideText(); watchTellMission();
}
function watchDoing(ch, i) {
  if (WATCH_MISSION.want && !WATCH_DUEL.want && WATCH_MISSION.state === 'off') return '公園の真ん中に集まっています';   // 最終の公園：4 人を真ん中に置くまでの間（札をかぶせている間）
  if (WATCH_ST.hand[i]) return selected === i ? '指示を待っています：公園のマスを押す' : '指示を待っています（札を押して選ぶ）';
  if (ch.ride) return ch.ride.phase === 'ride' ? 'ブランコをこいでいます' : 'ブランコに乗り降りしています';
  if (ch.act) {
    const k = ch.act.kind;
    if (k === 'dig') return WATCH_ST.ev[i] === 'grandpaDig' ? '砂場で宝物をさがしています' : '砂場で遊んでいます';
    if (k === 'gym') return ch.act.phase === 'sing' ? 'ジャングルジムの上で歌っています' : 'ジャングルジムを登り降りしています';
    if (k === 'bar') return '鉄棒で遊んでいます';
    if (k === 'slide') return 'すべり台で遊んでいます';
    if (k === 'seesaw') return ch.act.phase !== 'ride' ? 'シーソーに乗り降りしています' : SEESAW.users.R === 'friend' ? '男の子とシーソーで遊んでいます' : SEESAW.rocking ? '友だちとシーソーで遊んでいます' : 'シーソーで友だちを待っています';
    if (k === 'elder') {
      const p = ch.act.phase;
      if (ch.act.who === 'grandpa') return 'お爺ちゃんの話を聞いています';
      if (ch.act.mode !== 'event') return 'お婆ちゃんと話しています';
      return p === 'go' || p === 'scoop' ? 'お婆ちゃんの水をくみに行っています' : p === 'back' || p === 'face' ? '水を持って戻っています' : p === 'scene' ? 'お婆ちゃんに水を飲ませています' : 'お婆ちゃんと話しています';
    }
  }
  if (WATCH_ST.ev[i] === 'grandpaDig') return 'お爺ちゃんの宝物をさがしに砂場へ';
  const g = WATCH_ST.goal[i];
  if (ch.segs || ch.next) return g === 'walk' ? 'おさんぽしています' : g ? WATCH_KIND[g].name + 'へ向かっています' : '歩いています';
  if (g === 'pond') return '池と花壇をながめています';
  if (g === 'top' || g === 'keshiki') return '築山のてっぺんにいます';
  if (g === 'friend') return '友だちのそばにいます';
  return 'ひと休みしています';
}
const watchMissionOn = () => WATCH_MISSION.state === 'guide' || WATCH_MISSION.state === 'run';
function watchMissionDoing(i) {                      // 犬から逃げろの間の、札の文
  if (WATCH_MISSION.state === 'guide') return cpuOn(i) ? 'CPU：自分で逃げます' : selected === i ? '誘導する子（マスを押して逃がす）' : '誘導できます（札を押して選ぶ）';
  if (MISSION.caught.has(i)) return '犬につかまりました';
  if (cpuOn(i)) return 'CPU：自分で逃げています';
  return selected === i ? '誘導中：逃がしたいマスを押す' : '自分で逃げています（札を押すと誘導）';
}
function watchCards() {
  const box = $('watchCards'); if (!box) return;
  const ms = watchMissionOn(), dm = !!WATCH_DUEL.want && WATCH_DUEL.state !== 'done';
  const rows = CHARS.map((ch, i) => ({ i, name: childName(i), ms, host: WATCH_ST.host === i, dm, one: WATCH_ST.acts <= 1,
    doing: !ch.root ? '読み込み中…' : ms ? watchMissionDoing(i) : dm ? (WATCH_DUEL.state === 'play' ? `対決中：${WATCH_DUEL_NAME[WATCH_DUEL.want]}` : '対決の準備をしています') : watchDoing(ch, i), why: (ch.segs || ch.next || ch.ride || ch.act) ? WATCH_ST.why[i] : null,
    stats: STATS.map(s => ch.stats[s]), top: topStat(ch), on: ms ? selected === i && !cpuOn(i) : watchHandOn() ? selected === i && WATCH_ST.hand[i] : WATCH_ST.follow === i, res: WATCH_ST.res[i], chg: WATCH_ST.chg[i], end: WATCH_ST.res[i].length >= WATCH_ST.acts }));
  const chip = d => Object.entries(d).map(([s, v]) => `<i${v < 0 ? ' class="dn"' : ''}>${s} ${v > 0 ? '+' : '−'}${Math.abs(v)}</i>`).join('');
  const sig = JSON.stringify(rows); if (sig === WATCH_ST.sig) return; WATCH_ST.sig = sig;   // 中身が変わった時だけ書き直す
  box.innerHTML = rows.map(r => `<button class="wcard${r.on ? ' on' : ''}" data-i="${r.i}" style="border-left-color:${CHARS[r.i].color}" title="${r.ms ? '押すと、この子を誘導する（CPU の子は選べません）' : '押すと、この子を近くで見る'}">
      <span class="wname">${r.name}ちゃん<small>${GENRES[CHARS[r.i].genre].name}</small>${r.host && !(WATCH_MISSION.want && !WATCH_DUEL.want) ? `<em class="whost">${WATCH_DUEL.want ? '種目を決めた子' : 'マスに止まった子：結果 ' + WATCH_HOST_MUL + ' 倍'}</em>` : ''}</span>
      <span class="wdo">${r.ms || r.dm ? `<b>${r.doing}</b>` : r.end ? (WATCH_DUEL.want ? '対決がおわりました' : '遊び終わりました') : `${r.doing}${r.why ? `<i>${r.why}</i>` : ''}`}<small${r.ms || r.dm || r.end || r.one ? ' hidden' : ''}>${Math.min(WATCH_ST.acts, r.res.length + (r.end ? 0 : 1))}／${WATCH_ST.acts} 回目</small></span>
      ${r.res.map(x => `<span class="wres">${x.text}${chip(x.delta)}</span>`).join('')}
      <span class="wst">${STATS.map((s, k) => `<span class="${s === r.top ? 'top' : ''}${r.chg[s] > 0 ? ' up' : r.chg[s] < 0 ? ' down' : ''}"><em>${s}</em>${r.stats[k]}</span>`).join('')}</span>
    </button>`).join('');
  box.querySelectorAll('.wcard').forEach(b => b.onclick = () => {
    const i = +b.dataset.i;
    if (watchMissionOn()) { if (!cpuOn(i) && !MISSION.caught.has(i)) { selected = i; WATCH_ST.sig = ''; watchCards(); watchGuideText(); } return; }   // 犬から逃げろの間：押した札の子を誘導する
    if (WATCH_ST.hand[i]) { selected = i; return watchHandNext(); }   // 指示を待っている子の札：この子に指示する
    watchFollow(WATCH_ST.follow === i ? null : i);
  });
  $('watchAll').disabled = WATCH_ST.follow === null;
}
function watchFollow(i) {                            // 1 人を近くで見る（公園の「Unity と同じ大きさ」＋追いかける）／null で全体にもどす
  WATCH_ST.follow = i;
  if (i === null) $('zoomAll').click(); else { selected = i; if (zoomMode !== 'game') $('zoomGame').click(); else followNow(); }
  watchCards();
}
function watchSetStats(list) {                       // 双六から受け取った能力を入れる（名前・キャラは開いた時に決まっている）
  if (!Array.isArray(list)) return;
  CHARS.forEach((ch, i) => { const st = list[i]; if (st) STATS.forEach(s => { if (Number.isFinite(+st[s])) ch.stats[s] = Math.max(0, Math.round(+st[s])); }); });
  WATCH_ST.sig = '';
}
function startWatch() {
  if (WATCH_ST.on) return;
  WATCH_ST.on = true;
  $('optGrid').checked = false; applyTileView();     // マスの線は消す（見るだけなので）
  removeItem();                                      // 早い者勝ちの光る物も出さない
  $('watchPanel').style.display = '';
  watchSession();
  watchCards();
  try { parent.postMessage({ type: 'kansatsu-ready' }, '*'); } catch (e) { /* 単独で開いた時は相手がいない */ }
}
// ---- 1 回だけの出来事が済んだか（2026-12-23「OK、公園の出来事も保存に入れて」）----
//   双六の盤（board.html）の「途中の保存」に入れるため、済んだ物が変わるたびに盤へ知らせ（kansatsu-sumi）、続きから始めた時は、盤から受け取って（kansatsu-stats の sumi）同じ形にもどす。
//   grandma・grandpa・boy：その出来事を見た子の番号（まだなら null）／takara：お爺ちゃんの宝物が見つかったか／bar・yahoo：1 人に 1 回だけの一枚絵（鉄棒・てっぺん）を見たか
const WATCH_SUMI = { on: false, boy: false, sig: '' };   // on：盤から 1 度受け取ったか（受け取る前に知らせると、保存してあった印を「まだ」で上書きしてしまう）／boy：男の子を消すのを待っている（モデルを読み込むのが、知らせより後になることがある）
const watchSumi = () => ({ grandma: ELDER_EV.grandma.by, grandpa: ELDER_EV.grandpa.by, takara: ELDER_EV.grandpa.found, boy: FRIEND.by,
  bar: CHARS.map(ch => !!(ch.barSeen && ch.barSeen.size)), yahoo: CHARS.map(ch => !!(ch.yahooSeen && ch.yahooSeen.size)) });
function watchSumiTell() {
  if (!WATCH_SUMI.on) return;
  const d = watchSumi(), sig = JSON.stringify(d); if (sig === WATCH_SUMI.sig) return; WATCH_SUMI.sig = sig;
  try { parent.postMessage({ type: 'kansatsu-sumi', sumi: d }, '*'); } catch (e) { /* 単独で開いた時は相手がいない */ }
}
function watchSumiIreru(d) {                         // もう済んでいる物は、そのまま（続けて遊んでいる時に届いても、何も変わらない）
  WATCH_SUMI.on = true; if (!d) return;
  const ko = v => Number.isInteger(v) && !!CHARS[v];
  ['grandma', 'grandpa'].forEach(k => { if (ELDER_EV[k].by === null && ko(d[k])) { ELDER_EV[k].by = d[k]; if (k === 'grandpa') ELDER_EV.grandpa.found = !!d.takara; } });
  if (FRIEND.by === null && ko(d.boy)) { FRIEND.by = d.boy; WATCH_SUMI.boy = true; }
  [['bar', 'barSeen'], ['yahoo', 'yahooSeen']].forEach(([a, b]) => CHARS.forEach((ch, i) => { if (Array.isArray(d[a]) && d[a][i]) (ch[b] = ch[b] || new Set()).add(GENRES[ch.genre].name); }));
  watchSumiBoy();
}
function watchSumiBoy() {                            // 男の子は、出来事のあとは居ない（startFriendEvent の終わりと同じ）
  if (!WATCH_SUMI.boy || !FRIEND.on) return;
  WATCH_SUMI.boy = false; FRIEND.on = false; if (FRIEND.obj) FRIEND.obj.visible = false;
  if (SEESAW.users[FRIEND.side] === 'friend') { SEESAW.users[FRIEND.side] = null; SEESAW.seated[FRIEND.side] = false; }
}
function updateWatch(dt) {
  if (!WATCH_ST.on) return;
  watchSumiBoy(); watchSumiTell();
  CHARS.forEach((ch, i) => {
    const a = ch.act;
    if (!WATCH_ST.ev[i]) {                           // 出来事が始まったか（お年寄りの前で止まった・男の子とシーソーに乗った）。向かっていた行き先と関係なく、たまたま止まった時も同じ
      if (a && a.kind === 'elder' && a.mode === 'event') WATCH_ST.ev[i] = a.who;
      else if (a && a.kind === 'seesaw' && a.friendT !== undefined) WATCH_ST.ev[i] = 'boy';
      if (WATCH_ST.ev[i]) { WATCH_ST.evT[i] = 0; WATCH_ST.idle[i] = 0; WATCH_ST.sig = ''; }
    }
    if (WATCH_ST.ev[i]) {                            // 出来事の途中：済むまで（watchBig が呼ばれるまで）次を決めない
      WATCH_ST.evT[i] += dt;
      const still = !ch.segs && !ch.next && !ch.act && !ch.ride && !document.querySelector('.evscene');
      WATCH_ST.idle[i] = still ? WATCH_ST.idle[i] + dt : 0;
      if (WATCH_ST.ev[i] === 'grandpaDig' && WATCH_ST.idle[i] > 1.5) watchEventDone(i, 'grandpa', 'お爺ちゃんの話を聞いた');   // 砂場へ行けなかった時：話を聞いた所までを結果にする
      else if (WATCH_ST.idle[i] > 4 || WATCH_ST.evT[i] > 90) { WATCH_ST.ev[i] = null; WATCH_ST.busy[i] = false; WATCH_ST.wait[i] = 0.5; }   // 何かで止まってしまった時の出口（結果なしで、選び直す）
      return;
    }
    if (WATCH_ST.hand[i]) return;                    // 親の指示（マスを押す）を待っている
    if (!watchSettled(ch) || (!WATCH_ST.busy[i] && WATCH_ST.res[i].length >= WATCH_ST.acts)) return;   // 決めた回数を遊び終わった子は、その場にいる
    WATCH_ST.wait[i] -= dt;
    if (WATCH_ST.wait[i] > 0) return;
    if (WATCH_ST.busy[i] && WATCH_KIND[WATCH_ST.goal[i]].event) WATCH_ST.busy[i] = false;   // お年寄りの所へ行ったが、出来事は起きなかった（先にほかの子が済ませた）：結果なしで選び直す
    if (WATCH_ST.busy[i] && WATCH_ST.goal[i] === 'top') return watchTop(i);   // 築山のてっぺん（2026-12-31）
    if (WATCH_ST.busy[i]) watchPay(i);               // 今の遊びが終わった：結果を能力へ
    if (WATCH_ST.res[i].length < WATCH_ST.acts) watchDecide(i); else WATCH_ST.sig = '';
  });
  if (!WATCH_ST.fin && CHARS.every((ch, i) => !WATCH_ST.busy[i] && WATCH_ST.res[i].length >= WATCH_ST.acts) && !document.querySelector('.evscene')) {   // 全員が遊び終わった（一枚絵が出ている間は、閉じるまで待つ）
    if (WATCH_DUEL.want && WATCH_DUEL.state !== 'done') watchDuelStep(dt);          // 対決マス：集まって、対決
    else if (WATCH_MISSION.want && WATCH_MISSION.state === 'off') watchMissionGather(dt);   // 最終の公園：4 人を真ん中に置いてから、犬から逃げろの案内へ（前は、ここで watchMissionGuide() をじかに呼んでいた）
    else if (WATCH_MISSION.want && WATCH_MISSION.state === 'guide') { if (!watchHumans().length) { WATCH_MISSION.autoT += dt; if (WATCH_MISSION.autoT >= WATCH_MISSION.autoWait) watchMissionStart(); } }   // 全員 CPU：案内を読む間だけ待って、自分で始める
    else if (WATCH_MISSION.want && WATCH_MISSION.state === 'run') {   // 逃げている間：公園のページの updateMission が進める。ここでは、走っている途中に押されたマスへ向かわせるだけ
      const q = WATCH_MISSION.queue;
      if (q && MISSION.caught.has(q.i)) WATCH_MISSION.queue = null;
      else if (q && watchCanGo(CHARS[q.i])) { const keep = selected; selected = q.i; actOnTile(q.t); selected = keep; WATCH_MISSION.queue = null; }
    }
    else {
    WATCH_ST.fin = true; $('watchLabel').textContent = WATCH_DUEL.want ? '対決：おわり' : WATCH_MISSION.want ? '犬から逃げろ：おわり' : `${WATCH_ST.acts} 回ずつ遊びました`; WATCH_ST.sig = ''; watchCards();
    if (window.parent === window) $('watchAgain').style.display = '';
    try { parent.postMessage({ type: 'kansatsu-finished' }, '*'); } catch (e) { /* 単独で開いた時は相手がいない */ }
    }
  }
  watchDuelCover();
  WATCH_ST.t += dt; if (WATCH_ST.t >= 0.25) { WATCH_ST.t = 0; watchCards(); }
}
$('watchAll').onclick = () => watchFollow(null);
$('watchAgain').onclick = () => { $('watchLabel').textContent = '子どもたちが自分で遊びます'; watchSession(); };
if (window.parent === window) $('watchHome').style.display = '';   // 単独で開いた時だけ、ハブへのリンクを出す（双六から開いた時は、双六の側に「双六にもどる」がある）
addEventListener('message', ev => {                  // 双六の盤（board.html）から：能力と見出し／見せる・隠す
  const m = ev.data; if (!m) return;
  if (m.type === 'kansatsu-show') {                  // 隠れている間は絵を止める（子どもたちもその場で止まり、次に見せた時に続きから動く）
    renderer.setAnimationLoop(m.on ? WATCH_LOOP : null); if (m.on) { clock.getDelta(); resize(); }
    return;
  }
  if (m.type !== 'kansatsu-stats') return;
  watchSumiIreru(m.sumi);                            // 途中の保存から始めた時：済んだ出来事（2026-12-23）
  watchSetStats(m.stats);
  if (typeof m.mission === 'boolean') WATCH_MISSION.want = m.mission;   // 最終の公園かどうか
  WATCH_NEXT.acts = Number.isInteger(m.acts) && m.acts >= 0 ? m.acts : WATCH_ACTS;   // この回の中身：遊ぶ回数・止まった子・対決の種目
  WATCH_NEXT.host = Number.isInteger(m.host) && CHARS[m.host] ? m.host : null;
  WATCH_NEXT.duel = WATCH_DUEL_NAME[m.duel] ? m.duel : null;
  WATCH_NEXT.orders = watchOrderList(m.orders);      // 親の指示と、娘の反応（公園マスの時だけ届く。届かなければ、全員が自分で決める）
  WATCH_NEXT.react = [0, 1, 2, 3].map(i => Array.isArray(m.react) && WATCH_REACT[m.react[i]] ? m.react[i] : null);
  watchSession();                                    // 能力が届いた時が、1 回の観察の始まり
  if (typeof m.label === 'string') $('watchLabel').textContent = m.label;
  WATCH_ST.baseLabel = typeof m.label === 'string' ? m.label : ''; watchHandNext(true);   // 指示を待っている子がいれば、見出しは案内にする
  watchCards();
});

// ---- 対決の「意気込むポーズ」の直し（2026-12-11）----
// 「対決の際でのポージングなんだけど、挙げた手が顔面に重なるのを何とかして欲しい」
// 意気込むポーズ（Duel_Ready：左手を腰に、右手で相手を指す）は、VS の画面と、各種目の始まりで使う。相手を指す右手が顔の高さにあり、正面から見ると顔に重なっていた。
// 公園のページの動きのデータ（../preview/play_clips_data.js）は書き換えない。キャラごとに動きを登録する時（make_kansatsu.mjs が差し込む）に、右の上腕の向きだけを直した写しを作る。
// down：腕を下げる角度／out：腕を外（その子の右）へ開く角度。どちらも体の向きで測る（前が +z、上が +y、その子の右が −x）。ひじから先の曲げ方・左手・体は変えない
// 確かめ用：kansatsu.html?pose=下げる,開く（度）
const WATCH_POSE = (() => { const p = (new URLSearchParams(location.search).get('pose') || '').split(',').map(Number); return { down: Number.isFinite(p[0]) && p.length > 1 ? p[0] : 45, out: Number.isFinite(p[1]) ? p[1] : 0 }; })();   // 決めた数：下げる 45 度・開く 0 度（30 度では、手があごに重なった。4 人とも顔が全部見えるのは 45 度から）
function watchDuelPose(clip, root) {
  const arm = root.getObjectByName('RightArm'), find = n => clip.tracks.find(t => t.name === n + '.quaternion'), armT = arm && find('RightArm');
  if (!armT || (!WATCH_POSE.down && !WATCH_POSE.out)) return clip;
  const chain = []; for (let o = arm.parent; o && o !== root; o = o.parent) chain.unshift(o);   // 体の付け根から肩まで。動きのある骨は動きの値を、無いものは今の向きを使う
  const ip = chain.map(o => { const t = find(o.name); return t ? t.createInterpolant() : null; });
  const rad = d => d * Math.PI / 180, fix = new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(WATCH_POSE.down), rad(-WATCH_POSE.out), 0, 'YXZ'));
  const P = new THREE.Quaternion(), q = new THREE.Quaternion(), v = armT.values.slice();
  for (let i = 0; i < armT.times.length; i++) {
    P.identity(); chain.forEach((o, k) => { if (ip[k]) q.fromArray(ip[k].evaluate(armT.times[i])); else q.copy(o.quaternion); P.multiply(q); });   // 肩までの向き（体の中で）
    q.fromArray(v, i * 4); q.premultiply(P).premultiply(fix).premultiply(P.clone().invert()).normalize(); q.toArray(v, i * 4);                    // 体の向きで回してから、骨の向きへ戻す
  }
  return new THREE.AnimationClip(clip.name, clip.duration, clip.tracks.map(t => t === armT ? new THREE.QuaternionKeyframeTrack(t.name, t.times.slice(), v) : t));
}
// 確かめ用の出口（公園のページは module なので、外からは中の名前が見えない）。pick(i)：指示する子を選ぶ／tap(t)：マスを押したことにする／target(i, t)：そのマスを押すと、どの遊びになるか
window.__watch = { ST: WATCH_ST, MS: WATCH_MISSION, CENTER: WATCH_CENTER, DOG, PARK_MISSION: MISSION, DUEL: WATCH_DUEL, flags: () => ({ balloon: BALLOON.active, vs: VS.active, amida: AM.active, daruma: DR.active, nawa: NW.active, mission: MISSION.on, dog: !!DOG.obj }), KIND: WATCH_KIND, POND: WATCH_POND, tap: watchTap, target: watchHandTarget, elderFront: watchElderFront, pick: i => { selected = i; watchHandNext(); }, selected: () => selected };
