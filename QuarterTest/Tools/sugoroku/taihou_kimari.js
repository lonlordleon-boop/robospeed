// 大砲スイッチ（「対決」の種目の試し）のルールと順位の計算だけ。画面・操作・音は taihou.html
// 2026-12-24「昔作ったゲームでは、大砲に娘を詰めて、下にスイッチが10個ほど並び、ロシアンルーレットな感じで、当たると娘が発射し、着地点のプールにプカプカと浮かぶってのがあったんだけど、それ作れる？」「３Dで無くても良い」
// 決まり：スイッチ 10 個のうち 3 個が当たり。順番に 1 つずつ押し、当たりを押した子が飛んで抜ける。最後まで残った子が 1 着。
//   当たりがちょうど 3 個なので、必ず 1 人だけ残る（同じ順位は出ない）。
//   先に押す子が少し損（1 着の割合は 最初の子 22%・最後の子 29%）なので、押す順番は毎回くじで決める。数は、どれも Claude の仮
window.TAIHOU = (() => {
  const K = { SW: 10, ATARI: 3, NIN: 4 }, STAT = '精神力', TEN = [0, 3, 1, -1, -3];   // 1〜4 着の能力（ほかの種目と同じ +3・+1・−1・−3）
  const mazeru = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // jun：押す順番／ima：jun の何番目の番か／sw：スイッチ（atari：当たりか・osu：押した子）／juni：子ごとの順位（0＝まだ残っている）
  function make(rnd = Math.random) { return { jun: mazeru([0, 1, 2, 3], rnd), ima: 0, sw: mazeru([...Array(K.SW).keys()].map(i => i < K.ATARI), rnd).map(atari => ({ atari, osu: -1 })), juni: Array(K.NIN).fill(0), owari: false }; }
  const dare = S => S.jun[S.ima], nokori = S => S.juni.filter(j => !j).length, akari = S => S.sw.map((w, i) => w.osu < 0 ? i : -1).filter(i => i >= 0), atariNokori = S => S.sw.filter(w => w.atari && w.osu < 0).length;
  // スイッチを押す → { dare, atari }。もう押した所・終わった後は null
  function osu(S, i) {
    const w = S.sw[i]; if (S.owari || !w || w.osu >= 0) return null; const d = dare(S); w.osu = d;
    if (w.atari) { S.juni[d] = nokori(S); if (nokori(S) === 1) { S.juni[S.juni.indexOf(0)] = 1; S.owari = true; } }
    if (!S.owari) do S.ima = (S.ima + 1) % K.NIN; while (S.juni[dare(S)]);
    return { dare: d, atari: w.atari };
  }
  const cpuErabu = (S, rnd = Math.random) => { const a = akari(S); return a[Math.floor(rnd() * a.length)]; };   // CPU も当たりは知らない
  const junni = S => S.juni.map((juni, i) => ({ i, juni, ten: TEN[juni] }));
  return { K, STAT, make, dare, nokori, akari, atariNokori, osu, cpuErabu, junni };
})();
