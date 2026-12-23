// 縄跳び（小学期の「対決」の体力の種目）のルールと順位の計算だけ。画面・操作・音は nawatobi.html
// 2026-12-24「じゃ、仮に大縄跳びでなく、通常の縄跳びなら、同時に行える？」「OK、縄跳びの試しのページを作って」
// 分けた訳：「一台で多人数の場合は、１Pから順番に交代」「多台数でのプレイの場合は、それぞれの画面で同時プレイにしたい」
//   → 1 台の交代でも、1 人 1 台の同時でも、この同じ計算を使う（1 人分ずつ別々に進むので、ほかの子の様子や通信の遅れに左右されない。やりとりは記録だけで足りる）
// 数は、どれも Claude の仮
window.NAWATOBI = (() => {
  const K = {
    LIMIT: 15,                                   // 1 人の時間（秒）
    P0: 0.86, PMIN: 0.52, HAYAKU: 0.97,          // 縄が 1 回まわる時間：はじめ・いちばん速い時・1 回跳ぶごとに掛ける数（続けて跳ぶほど速い）
    A1: 0.42, H1: 0.22,                          // ふつうに跳ぶ：浮いている時間・高さ
    A2: 0.62, H2: 0.42, NAGA: 0.17, NIJUU: 0.28, // 二重跳び：浮いている時間・高さ・これより長く押したら二重跳び・1 回目と 2 回目に縄が通る間
    YOKE: 0.14,                                  // 縄が通る時に、これより高く浮いていれば跳べている
    KOKERU: 0.9,                                 // ひっかかって止まる時間
    MAE: 0.1,                                    // 着地の少し前に押しても、着地してすぐ跳ぶ
    DT: 1 / 240,
  };
  const yama = (t, A, H) => t <= 0 || t >= A ? 0 : 4 * H * (t / A) * (1 - t / A);
  // 1 人分。t：はじまってからの秒／phi：縄（0＝足元を通った所、1＝次に足元へ来る所）／n：跳んだ回数
  function make() { return { t: 0, owari: false, phi: 0.03, P: K.P0, nokori: K.P0 * 0.97, n: 0, tsuzuki: 0, saikou: 0, nijuu: 0, koketa: 0, jump: null, kokeru: 0, osu: false, buf: -9, ato: 9, koto: [] }; }
  const takasa = S => { const j = S.jump; if (!j) return 0; const a = yama(j.t, K.A1, K.H1); if (!j.dai) return a; const g = Math.min(1, (j.t - j.dai) / 0.12); return a + (yama(j.t, K.A2, K.H2) - a) * g; };
  function tobu(S) { S.jump = { t: 0, dai: 0, kai: 0 }; S.koto.push('tobu'); }
  function osu(S) { if (S.owari) return; S.osu = true; if (S.kokeru > 0) return; if (S.jump) { S.buf = S.t; return; } tobu(S); }
  function hanasu(S) { S.osu = false; }
  function koma(S) {
    const d = K.DT; S.t += d; S.ato += d;
    if (S.t >= K.LIMIT) { S.owari = true; S.osu = false; S.koto.push('owari'); return; }
    if (S.kokeru > 0) { S.kokeru -= d; if (S.kokeru <= 0) { S.kokeru = 0; S.P = K.P0; S.phi = 0; S.nokori = S.P; S.koto.push('saikai'); } return; }
    const j = S.jump;
    if (j) {
      j.t += d;
      if (!j.dai && S.osu && j.t >= K.NAGA) { j.dai = j.t; S.koto.push('takaku'); if (j.kai > 0) S.nokori = Math.max(0.1, K.NIJUU - S.ato); }   // もう 1 回目が通った後なら、2 回目を急がせる
      if (j.t >= (j.dai ? K.A2 : K.A1)) { S.jump = null; S.koto.push('chakuchi'); if (S.t - S.buf <= K.MAE) { S.buf = -9; tobu(S); } }
    }
    S.phi += (1 - S.phi) * Math.min(1, d / S.nokori); S.nokori -= d;
    if (S.nokori > 1e-9) return;
    // 縄が足元に来た
    if (takasa(S) > K.YOKE) {
      const q = S.jump; q.kai++; S.n++; S.tsuzuki++; S.saikou = Math.max(S.saikou, S.tsuzuki); S.P = Math.max(K.PMIN, S.P * K.HAYAKU); S.ato = 0; S.phi = 0;
      S.nokori = q.dai && q.kai === 1 ? K.NIJUU : S.P; if (q.dai && q.kai === 2) { S.nijuu++; S.koto.push('nijuu'); } S.koto.push('toutta');
    } else { S.kokeru = K.KOKERU; S.jump = null; S.tsuzuki = 0; S.koketa++; S.osu = false; S.buf = -9; S.phi = 1; S.koto.push('kokeru'); }
  }
  // dt 秒進める。起きた事の名前の並びを返す（音・絵の合図に使う）
  function step(S, dt) { S.amari = (S.amari || 0) + dt; while (S.amari >= K.DT && !S.owari) { S.amari -= K.DT; koma(S); } const k = S.koto; S.koto = []; return k; }
  // 今押すと跳べるか（ボタンを光らせる）
  const imada = S => !S.owari && !S.jump && !S.kokeru && S.nokori > 0.1 && S.nokori < 0.32;
  // CPU：押す時がずれる。速いほどずれが大きい。二重跳びは時々
  function cpu(rnd = Math.random) { return { ude: 0.04 + rnd() * 0.025, dai: 0.06 + rnd() * 0.16, plan: null, rnd }; }
  function cpuUgoku(C, S) {
    if (S.osu && S.jump && S.jump.t >= C.nagasa) hanasu(S);
    if (S.jump || S.kokeru || S.owari) { C.plan = null; return; }
    if (!C.plan) { const g = (C.rnd() + C.rnd() + C.rnd() - 1.5) / 0.5, dai = C.rnd() < C.dai; C.plan = { dai, mae: (dai ? 0.17 : 0.21) + g * (C.ude + 0.05 * Math.max(0, (K.P0 - S.P) / K.P0)) }; }
    if (S.nokori <= C.plan.mae) { C.nagasa = C.plan.dai ? 0.25 : 0.07; C.plan = null; osu(S); }
  }
  // CPU の記録だけを、いっぺんに出す（1 台で交代の時は、CPU の番を待たせない）
  function cpuKiroku(rnd = Math.random) { const S = make(), C = cpu(rnd); while (!S.owari) { cpuUgoku(C, S); step(S, 1 / 60); } return kiroku(S); }
  const kiroku = S => ({ n: S.n, saikou: S.saikou, nijuu: S.nijuu, koketa: S.koketa });
  // 順位と能力：双六案の幼児期の対決と同じ（2 人ずつ比べて、上の子 +1・下の子 −1。4 人なら +3・+1・−1・−3。同じ回数は同じ順位で、その組は動かない）
  //   前：TEN = 3（+9・+3・−3・−9）。古い公園のページ（DUEL_UNIT）の数だった。双六案では kansatsu_add.js の WATCH_DUEL.unit = 1（2026-12-24 に合わせた）
  const TEN = 1, STAT = '体力';
  function junni(list) { return list.map(a => ({ ...a, juni: 1 + list.filter(b => b.n > a.n).length, ten: TEN * list.reduce((s, b) => s + Math.sign(a.n - b.n), 0) })); }
  return { K, STAT, make, osu, hanasu, step, takasa, imada, cpu, cpuUgoku, cpuKiroku, kiroku, junni };
})();
