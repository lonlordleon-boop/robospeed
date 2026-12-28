// たたいて・かぶって・ジャンケンポン（「対決」の種目）のルールと順位の計算だけ。画面・操作・音は tataite.html
// 2026-12-29「対決に、叩いて被ってジャンケンポンを入れたい。仕様としては、ジャンケンは自動で行われ、勝ちか負けかを咄嗟に判断して、ピコピコハンマーかヘルメットかをプレイヤーが選ぶ。」
// 縄跳び・そろばんと同じ分け方：1 台の交代でも、1 人 1 台の同時でも、この同じ計算を使う。数と、動く能力（感性）は、どれも Claude の仮
window.TATAITE = (() => {
  const K = {
    KAI: 6,                                    // 1 人の勝負の回数。勝ちと負けは、どちらも 2 回以上
    AITE: [1.9, 1.7, 1.5, 1.35, 1.2, 1.05],    // 相手が動くまでの時間（秒）。だんだん速くなる。これより早く、正しい方を選べば成功
    KAKE: 1.65, KAKE_AIKO: 0.8,                // 掛け声の長さ（「ポン！」で手が出る）。あいこの後は「あいこで しょ！」
    AIKO: 0.95, AIKO_MAX: 2,                   // あいこを見せる時間（この間に押すとお手つき）／1 人の番に出る、あいこの回数の上限
    MISE: 1.15,                                // 結果を見せる時間
  };
  const TE = ['グー', 'チョキ', 'パー'];        // a が b に勝つ ＝ (a + 1) % 3 === b
  const shoubu = (a, b) => a === b ? 0 : (a + 1) % 3 === b ? 1 : -1;
  // 1 人の番の、出る手の並び。勝ち負けは先に決めておき（運で片寄らないように）、それに合う手を出す。{ a: 自分の手, b: 相手の手, k: 1 勝ち／-1 負け／0 あいこ, kai: 何回目の勝負か }
  function narabi(rnd = Math.random) {
    const kachi = 2 + Math.floor(rnd() * (K.KAI - 3)), L = Array.from({ length: K.KAI }, (_, i) => i < kachi ? 1 : -1);
    for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    const aiko = new Set(); for (let n = 1 + Math.floor(rnd() * K.AIKO_MAX); n > 0; n--) aiko.add(1 + Math.floor(rnd() * (K.KAI - 1)));   // 1 回目には出さない
    return L.flatMap((k, kai) => { const te = q => { const a = Math.floor(rnd() * 3); return { a, b: q === 0 ? a : q > 0 ? (a + 1) % 3 : (a + 2) % 3, k: q, kai }; }; return aiko.has(kai) ? [te(0), te(k)] : [te(k)]; });
  }
  // 1 人分。ba：kake（掛け声）→ erabu（手が出た。選べる）→ mise（結果）。あいこは kake → aiko → 次の手
  const make = (rnd = Math.random) => ({ L: narabi(rnd), i: 0, ba: 'kake', t: 0, n: 0, byou: 0, rekishi: [], owari: false, koto: [] });
  const ima = S => S.L[S.i], kakeN = S => S.i && S.L[S.i - 1].k === 0 ? K.KAKE_AIKO : K.KAKE;
  function kimaru(S, kekka) { const ok = kekka === 'atari' || kekka === 'fusegi'; if (ok) { S.n++; S.byou += S.t; } S.rekishi.push({ kekka, ok, byou: ok ? S.t : null }); S.ba = 'mise'; S.t = 0; S.koto.push(kekka); }
  // 選ぶ。te：'tataku'（ハンマー）か 'kaburu'（ヘルメット）。手が出る前に押した物は、数えない。返す物：受け付けたか
  function erabu(S, te) {
    if (S.owari) return false; const k = ima(S).k;
    if (S.ba === 'aiko') { while (ima(S).k === 0) S.i++; kimaru(S, 'otetsuki'); return true; }   // あいこでお手つき：この回は失敗
    if (S.ba !== 'erabu') return false;
    kimaru(S, k > 0 ? (te === 'tataku' ? 'atari' : 'kachi_kabutta') : (te === 'kaburu' ? 'fusegi' : 'make_tataita')); return true;
  }
  // dt 秒進める。起きた事の名前の並びを返す（erabu で起きた事も、次の step で返る）
  function step(S, dt) {
    if (S.owari) return []; S.t += dt; const q = ima(S);
    if (S.ba === 'kake' && S.t >= kakeN(S)) { S.t = 0; S.ba = q.k ? 'erabu' : 'aiko'; S.koto.push('pon'); }
    else if (S.ba === 'aiko' && S.t >= K.AIKO) { S.i++; S.t = 0; S.ba = 'kake'; S.koto.push('tsugi'); }
    else if (S.ba === 'erabu' && S.t >= K.AITE[q.kai]) kimaru(S, q.k > 0 ? 'fusegareta' : 'tatakareta');
    else if (S.ba === 'mise' && S.t >= K.MISE) { S.i++; S.t = 0; if (S.i >= S.L.length) { S.owari = true; S.koto.push('owari'); } else { S.ba = 'kake'; S.koto.push('tsugi'); } }
    const r = S.koto; S.koto = []; return r;
  }
  const maru2 = v => Math.round(v * 100) / 100, kiroku = S => ({ n: S.n, byou: S.n ? maru2(S.byou / S.n) : 0 });   // byou：成功した時の、平均の速さ
  // CPU の記録だけを、いっぺんに出す
  function cpuKiroku(rnd = Math.random) {
    const ude = 0.8 + rnd() * 0.35; let n = 0, b = 0;
    for (let i = 0; i < K.KAI; i++) { const t = ude * (0.75 + rnd() * 0.55); if (t < K.AITE[i] && rnd() > 0.14) { n++; b += t; } }
    return { n, byou: n ? maru2(b / n) : 0 };
  }
  // 順位と能力：ほかの対決と同じ（2 人ずつ比べて +1・−1。4 人なら +3・+1・−1・−3）。成功の回数が同じなら、平均が速い子が上。それも同じなら同じ順位
  const TEN = 1, STAT = '感性', kuraberu = (a, b) => Math.sign(a.n - b.n) || (a.n ? Math.sign(b.byou - a.byou) : 0);
  const junni = list => list.map(a => ({ ...a, juni: 1 + list.filter(b => kuraberu(b, a) > 0).length, ten: TEN * list.reduce((s, b) => s + kuraberu(a, b), 0) }));
  return { K, TE, STAT, shoubu, narabi, make, ima, kakeN, erabu, step, kiroku, cpuKiroku, junni };
})();
