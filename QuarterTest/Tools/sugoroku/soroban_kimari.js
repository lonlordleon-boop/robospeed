// そろばん（小学期の「対決」の知性の種目）のルールと順位の計算だけ。画面・操作・音は soroban.html
// 2026-12-24「計算リレーを習い事で予定していたそろばんにしようかと思ってる」→「OK、そろばんの試しのページを作って」
// 縄跳び（nawatobi_kimari.js）と同じ分け方：1 台の交代でも、1 人 1 台の同時でも、この同じ計算を使う。数は、どれも Claude の仮
window.SOROBAN = (() => {
  const K = {
    LIMIT: 30,             // 1 人の時間（秒）
    KETA: 3,               // けたの数
    TOMARU: 0.18,          // 答えの形で、これだけ止まっていたら正解（玉を動かす途中で、たまたま通った数を正解にしない）
    MARU: 0.45,            // 正解の丸を見せる時間（この間は動かせない。時間は進む）
  };
  // 問題の型。何問目かで決まるので、数は人ごとに違っても、難しさ（答えを作る時に動かす回数・くり上がりの有無）は同じ
  //   tsukuru：その数を作る／tasu：足し算。ans は、答えの上のけたからの範囲。b：足す数の範囲。kuri：一の位のくり上がり
  const G = [
    { t: 'tsukuru', ans: [[6, 9]] },
    { t: 'tsukuru', ans: [[1, 5], [6, 9]] },
    { t: 'tasu', ans: [[6, 9]], b: [1, 5], kuri: false },
    { t: 'tasu', ans: [[1, 5], [6, 9]], b: [2, 5], kuri: false },
    { t: 'tasu', ans: [[1, 1], [1, 5]], b: [3, 9], kuri: true },
    { t: 'tasu', ans: [[3, 5], [6, 9]], b: [11, 25], kuri: false },
    { t: 'tasu', ans: [[2, 5], [1, 5]], b: [6, 9], kuri: true },
    { t: 'tasu', ans: [[5, 5], [1, 5]], b: [16, 38], kuri: true },
    { t: 'tsukuru', ans: [[1, 5], [6, 9], [1, 5]] },
  ], KURIKAESHI = [5, 6, 7, 8];                    // 9 問を解いたら、後ろの 4 つの型をくり返す
  const kata = i => i < G.length ? G[i] : G[KURIKAESHI[(i - G.length) % KURIKAESHI.length]];
  const ran = ([a, b], rnd) => a + Math.floor(rnd() * (b - a + 1));
  function mondai(i, rnd = Math.random, mae = null) {
    const g = kata(i);
    for (let n = 0; n < 500; n++) {
      const kotae = g.ans.reduce((v, r) => v * 10 + ran(r, rnd), 0); if (kotae === mae) continue;
      if (g.t === 'tsukuru') return { shiki: String(kotae), kotae, t: g.t };
      const b = ran(g.b, rnd), a = kotae - b; if (a < 1 || (g.kuri !== (a % 10 + b % 10 >= 10)) || (!g.kuri && b % 10 === 0)) continue;
      return { shiki: `${a} ＋ ${b}`, kotae, t: g.t };
    }
    throw new Error('問題が作れない ' + i);
  }
  // 1 人分。tama：けたごとに { go: 五玉を下ろしたか, ichi: 上げた一玉の数 }（左が大きい位）
  const zero = () => Array.from({ length: K.KETA }, () => ({ go: 0, ichi: 0 }));
  function make(rnd = Math.random) { return { rnd, t: 0, owari: false, tama: zero(), n: 0, saigo: 0, q: mondai(0, rnd), tome: 0, maru: 0, koto: [] }; }
  const atai = S => S.tama.reduce((v, k) => v * 10 + k.go * 5 + k.ichi, 0);
  // 玉を動かす。keta：左から何けた目か／dan：-1＝五玉、0〜3＝一玉（0 が、いちばん上）／muki：1＝上へ、-1＝下へ、0＝押しただけ（反対の側へ）
  function ugokasu(S, keta, dan, muki = 0) {
    if (S.owari || S.maru > 0) return false; const k = S.tama[keta]; if (!k) return false; const m = k.go + '/' + k.ichi;
    if (dan < 0) k.go = muki ? (muki < 0 ? 1 : 0) : 1 - k.go;
    else { const ue = muki ? muki > 0 : k.ichi <= dan; k.ichi = ue ? Math.max(k.ichi, dan + 1) : Math.min(k.ichi, dan); }   // 上げると、上の玉もいっしょに上がる。下ろすと、下の玉もいっしょに下りる
    if (m === k.go + '/' + k.ichi) return false; S.tome = 0; return true;
  }
  function harau(S) { if (S.owari || S.maru > 0) return; S.tama = zero(); S.tome = 0; }
  // dt 秒進める。起きた事の名前の並びを返す
  function step(S, dt) {
    if (S.owari) return []; S.koto = []; S.t += dt;
    if (S.t >= K.LIMIT) { S.t = K.LIMIT; S.owari = true; return ['owari']; }
    if (S.maru > 0) { S.maru -= dt; if (S.maru <= 0) { S.maru = 0; S.tama = zero(); S.q = mondai(S.n, S.rnd, S.q.kotae); S.koto.push('tsugi'); } }
    else if (atai(S) === S.q.kotae) { S.tome += dt; if (S.tome >= K.TOMARU) { S.tome = 0; S.n++; S.saigo = S.t; S.maru = K.MARU; S.koto.push('seikai'); } }
    return S.koto;
  }
  const kiroku = S => ({ n: S.n, saigo: Math.round(S.saigo * 10) / 10 });
  // 答えを作るのに、玉を動かす回数（0 は 0 回、1〜5 は 1 回、6〜9 は 2 回）
  const tesuu = v => String(v).split('').reduce((s, c) => s + (+c === 0 ? 0 : +c <= 5 ? 1 : 2), 0);
  // CPU の記録だけを、いっぺんに出す。1 問の時間＝読む・考える＋動かす回数
  function cpuKiroku(rnd = Math.random) {
    const ude = 0.8 + rnd() * 0.5; let t = 0, n = 0, saigo = 0;
    for (;;) { const q = mondai(n, rnd), g = kata(n), kangae = g.t === 'tsukuru' ? 0.7 : g.kuri ? 1.7 : 1.1; t += ude * (kangae + 0.5 * tesuu(q.kotae)) * (0.8 + rnd() * 0.5) + K.TOMARU; if (t >= K.LIMIT) break; n++; saigo = t; t += K.MARU; }
    return { n, saigo: Math.round(saigo * 10) / 10 };
  }
  // 順位と能力：ほかの対決と同じ（2 人ずつ比べて +1・−1。4 人なら +3・+1・−1・−3）。解いた数が同じなら、最後の 1 問を早く解いた子が上。それも同じなら同じ順位（0 問どうしも同じ）
  const TEN = 1, STAT = '知性', kuraberu = (a, b) => Math.sign(a.n - b.n) || (a.n ? Math.sign(b.saigo - a.saigo) : 0);
  function junni(list) { return list.map(a => ({ ...a, juni: 1 + list.filter(b => kuraberu(b, a) > 0).length, ten: TEN * list.reduce((s, b) => s + kuraberu(a, b), 0) })); }
  return { K, G, STAT, mondai, make, atai, ugokasu, harau, step, kiroku, tesuu, cpuKiroku, junni };
})();
