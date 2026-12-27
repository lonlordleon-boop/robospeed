// 式の絵（入園式・入学式・卒園式・卒業式）の決まり。式の絵のチェック（shiki.html）と、盤（board.html）が読む。絵は shiki_e/ に置く。
//   2026-12-13「式の絵を盤につないで」：はじめは shiki.html の中に書いていた物を、ここへ移した（盤と同じ数・同じ置き方にするため）。
//   名前は、盤のページの名前（S・E・okiba・CHARA など）とぶつからないよう、頭に SHIKI／shiki を付けてある。
//   決まっている事（ユーザーの言葉）は、shiki.html の上のコメントに書いてある。
// 絵の中身のはんい [絵の幅, 絵の高さ, 中身の左, 上, 右, 下]（絵から測った数。手で変えない）。ここに無い絵は「まだ」
const SHIKI_E = {
  nyuen_genki: [1664, 2496, 428, 254, 1397, 2420],
  nyuen_shusai: [1664, 2496, 382, 195, 1262, 2420],
  nyuen_ojou: [1664, 2496, 402, 266, 1277, 2420],
  nyuen_gal: [1664, 2496, 263, 182, 1476, 2420],
  nyuen_art: [1664, 2496, 355, 202, 1326, 2421],
  nyuen_wanpaku: [1664, 2496, 390, 198, 1247, 2421],
  oya_mama: [1664, 2496, 486, 132, 1140, 2424],
  oya_papa: [1664, 2496, 528, 116, 1157, 2428],
  // 私立の園服（背景が私立の時に、上の絵の代わりに使う）
  nyuen_genki_shiritsu: [1664, 2496, 249, 137, 1424, 2420],
  nyuen_shusai_shiritsu: [1664, 2496, 399, 182, 1225, 2420],
  nyuen_ojou_shiritsu: [1664, 2496, 419, 267, 1261, 2420],
  nyuen_gal_shiritsu: [1664, 2496, 249, 174, 1424, 2420],
  nyuen_art_shiritsu: [1664, 2496, 377, 191, 1311, 2420],
  nyuen_wanpaku_shiritsu: [1664, 2496, 404, 184, 1237, 2421],
  nyugaku_genki: [1664, 2496, 424, 259, 1149, 2428],
  nyugaku_shusai: [1664, 2496, 474, 225, 1154, 2427],
  nyugaku_ojou: [1664, 2496, 488, 205, 1194, 2433],
  nyugaku_gal: [1664, 2496, 409, 234, 1235, 2427],
  nyugaku_art: [1664, 2496, 470, 170, 1204, 2425],
  nyugaku_wanpaku: [1664, 2496, 499, 206, 1159, 2422],
  // 中学校の入学式（2026-12-27）。公立の制服＝紺のセーラー。6 人とも元気少女の絵の服・ポーズに合わせたので、体の大きさと足の位置は同じ（髪の高さだけ違う）
  nyugaku_chuu_genki: [1664, 2496, 425, 260, 1139, 2429, 852],
  nyugaku_chuu_shusai: [1664, 2496, 522, 226, 1139, 2430, 852],
  nyugaku_chuu_ojou: [1664, 2496, 488, 206, 1196, 2430, 852],
  nyugaku_chuu_gal: [1664, 2496, 410, 236, 1235, 2429, 852],
  nyugaku_chuu_art: [1664, 2496, 473, 170, 1143, 2429, 852],
  nyugaku_chuu_wanpaku: [1664, 2496, 522, 204, 1139, 2429, 852],
  // 中学校の入学式・私立の制服＝クリーム色のブレザー（2026-12-28「私立の制服、３０番で。」）。公立の絵の服だけ替えたので、大きさと足の位置は同じ
  nyugaku_chuu_genki_shiritsu: [1664, 2496, 424, 260, 1135, 2429, 852],
  nyugaku_chuu_shusai_shiritsu: [1664, 2496, 513, 226, 1135, 2429, 852],
  nyugaku_chuu_ojou_shiritsu: [1664, 2496, 488, 207, 1196, 2429, 852],
  nyugaku_chuu_gal_shiritsu: [1664, 2496, 410, 235, 1235, 2429, 852],
  nyugaku_chuu_art_shiritsu: [1664, 2496, 474, 170, 1143, 2429, 852],
  nyugaku_chuu_wanpaku_shiritsu: [1664, 2496, 513, 204, 1135, 2429, 852],
  // 証書を受け取る絵は、7 つ目が「足のまん中」
  // 2026-12-27 卒業式の元気・お嬢様・秀才・芸術は、制服らしくない服の絵に替えた（「ギャルとわんぱく以外は、制服の感じが強めなので、服を改めて考えたい」）。前の絵と数字は dougu/_bak_1227_sotsu
  sotsugyou_genki: [1664, 2496, 249, 121, 1468, 2429, 653],
  sotsugyou_shusai: [1664, 2496, 240, 138, 1539, 2429, 662],
  sotsugyou_ojou: [1664, 2496, 342, 187, 1496, 2412, 731],
  sotsugyou_gal: [1664, 2496, 256, 138, 1539, 2429, 662],
  sotsugyou_art: [1664, 2496, 281, 149, 1493, 2423, 694],
  sotsugyou_wanpaku: [1664, 2496, 356, 76, 1539, 2429, 661],
  // 中学校の卒業式（公立の制服。2026-12-27）。6 人とも元気少女の絵の服・ポーズに合わせたので、証書と足の位置は同じ
  sotsugyou_chuu_genki: [1664, 2496, 249, 122, 1467, 2426, 652],
  sotsugyou_chuu_shusai: [1664, 2496, 248, 173, 1467, 2427, 652],
  sotsugyou_chuu_ojou: [1664, 2496, 248, 140, 1467, 2427, 652],
  sotsugyou_chuu_gal: [1664, 2496, 248, 123, 1467, 2427, 652],   // 2026-12-28 卒業式だけ新しい髪（茶色から金色）に描き直した。前の絵と数字は dougu/_bak_1228_chuushiritsu
  sotsugyou_chuu_art: [1664, 2496, 248, 126, 1467, 2427, 653],
  sotsugyou_chuu_wanpaku: [1664, 2496, 249, 112, 1466, 2426, 652],
  // 中学校の卒業式・私立の制服（2026-12-28）
  sotsugyou_chuu_genki_shiritsu: [1664, 2496, 247, 122, 1467, 2427, 652],
  sotsugyou_chuu_shusai_shiritsu: [1664, 2496, 248, 173, 1467, 2427, 653],
  sotsugyou_chuu_ojou_shiritsu: [1664, 2496, 248, 140, 1467, 2427, 653],
  sotsugyou_chuu_gal_shiritsu: [1664, 2496, 247, 123, 1467, 2427, 652],
  sotsugyou_chuu_art_shiritsu: [1664, 2496, 248, 126, 1466, 2426, 652],
  sotsugyou_chuu_wanpaku_shiritsu: [1664, 2496, 247, 111, 1467, 2427, 652],
  sotsuen_genki: [1664, 2496, 189, 201, 1502, 2413, 713],
  sotsuen_shusai: [1664, 2496, 349, 209, 1502, 2413, 713],
  sotsuen_ojou: [1664, 2496, 254, 205, 1502, 2413, 713],
  sotsuen_gal: [1664, 2496, 168, 200, 1502, 2413, 713],
  sotsuen_art: [1664, 2496, 311, 153, 1502, 2413, 713],
  sotsuen_wanpaku: [1664, 2496, 327, 137, 1502, 2413, 713],
  // 私立の園服（公立の絵の服だけを替えて作ったので、姿勢と証書の位置は同じ）
  sotsuen_genki_shiritsu: [1664, 2496, 189, 201, 1502, 2413, 713],
  sotsuen_shusai_shiritsu: [1664, 2496, 351, 209, 1502, 2413, 713],
  sotsuen_ojou_shiritsu: [1664, 2496, 254, 205, 1502, 2413, 713],
  sotsuen_gal_shiritsu: [1664, 2496, 168, 200, 1502, 2413, 713],
  sotsuen_art_shiritsu: [1664, 2496, 311, 153, 1502, 2413, 713],
  sotsuen_wanpaku_shiritsu: [1664, 2496, 327, 137, 1502, 2413, 713],
  sotsugyou_oya: [2720, 1530, 382, 238, 2428, 1529],
  nyugaku_mama: [1664, 2496, 520, 101, 1143, 2428],
  kanban_nyuen: [1530, 2720, 272, 75, 1257, 2644],
  kanban_nyugaku: [1530, 2720, 213, 151, 1316, 2643],
  kanban_sotsugyou: [1530, 2720, 438, 151, 1091, 2642],
  kanban_sotsuen: [1530, 2720, 255, 152, 1274, 2644],
};
// 式ごとの決まり
//   bg ：ある背景（true）
//   hito：重ねる順（後ろ → 手前）。k＝絵の名前（ko: true は娘。絵は <式>_<キャラ>.png。kanban: true は看板で、「看板 なし」で消える）
//         x＝中身のまん中（左から ％）、y＝中身の下のふち（下から ％）、h＝中身の高さ（枠の高さの ％）、kage＝足もとの影の幅 ％（無ければ影なし）、flip＝左右を返す
//         r＝中身の右のふち（左から ％）。x の代わりに書く。証書の先を、先生の手に合わせる時に使う
//         betsu＝娘ごとの置き場所の違い（{ キャラ: { y, h } }）。書いた子だけ、その数に替わる
//   miru：式の絵のチェック（shiki.html）で出す名前。盤で出すのは name のまま（2026-12-27。小学校と中学校を見分けるため）
//   fukuBetsu：公立と私立で娘の服が違う式。私立の絵（<式>_<キャラ>_shiritsu）がまだ無い間は、公立の服の娘を代わりに出さない
const SHIKI = {
  nyuen: { name: '入園式', bg: { kouritsu: true, shiritsu: true },
    // 2026-12-13 はじめは パパ 87・ママ 80・娘 47 で置いたが、門の柱より背が高く見えたので、少し小さくした
    hito: [{ k: 'kanban_nyuen', kanban: true, x: 88, y: 3, h: 70, kage: 15 },
      { k: 'oya_mama', x: 37, y: 4, h: 71, kage: 15 }, { k: 'oya_papa', x: 63, y: 4, h: 77, kage: 15 }, { ko: true, x: 50, y: 2.5, h: 42, kage: 11 }] },
  // 入学式のパパは、入園式と同じ絵（前の絵でも同じ紺のスーツ）。ママは入学式の服の絵
  nyugaku: { name: '入学式', miru: '小学校の入学式', bg: { kouritsu: true, shiritsu: true },
    hito: [{ k: 'kanban_nyugaku', kanban: true, x: 86.5, y: 5, h: 74, kage: 17 },
      { k: 'nyugaku_mama', x: 35, y: 4, h: 82, kage: 16 }, { k: 'oya_papa', x: 62, y: 4, h: 88, kage: 16 }, { ko: true, x: 49, y: 2.5, h: 58, kage: 12 }] },
  // 卒園式：卒業式と同じ作り（園長先生は背景に描いてある）。両親の絵は、卒業式と同じ物（うしろ姿）
  sotsuen: { name: '卒園式', bg: { kouritsu: true, shiritsu: true },
    hito: [{ k: 'kanban_sotsuen', kanban: true, x: 9, y: 9, h: 62, kage: 13 },
      //   6 人とも、元気少女の絵をポーズの手本にして作ったので、証書の位置は同じ。芸術少女・わんぱく少女は、はねた髪のぶんだけ中身が高いので、体の大きさがそろうよう少し大きく置く
      { ko: true, r: 58.6, y: 8.5, h: 60, kage: 11, betsu: { art: { h: 61.3 }, wanpaku: { h: 61.7 } } }, { k: 'sotsugyou_oya', x: 66, y: 0, h: 42, flip: true }] },
  // 卒業式：校長先生は背景に描いてある。娘は、証書の右のふちが校長先生の手に届く所に置く。両親は手前（客席）から、娘の方を見上げている
  //   両親の絵は右上を見上げる向きなので、左右を返して（flip）娘の方を向かせている
  //   2026-12-13 娘は、はじめ まん中を 49 に合わせていた（元気少女）。腕の伸ばし方が子で少し違うので、証書の右のふち（58.6）で合わせる形に変えた。元気少女の位置は同じ
  sotsugyou: { name: '卒業式', miru: '小学校の卒業式', bg: { kouritsu: true, shiritsu: true },
    hito: [{ k: 'kanban_sotsugyou', kanban: true, x: 8, y: 9, h: 70, kage: 9 },
      //   証書の先の高さは、先生の手（下から 53％ あたり）に合わせる。元気少女は証書を斜め上に持っている（足もとから 68％ の高さ）ので 66・8.5（見本で OK をもらった数のまま）。
      //   ほかの 5 人は、平らに低く持っている（60％ の高さ）ので、少し大きく・少し奥（校長先生の足と同じ線）に置いて、手に届かせる。わんぱく少女は、はねた髪のぶんだけ大きく（芸術少女も。2026-12-27）
      { ko: true, r: 58.6, y: 10.5, h: 70, kage: 13, betsu: { genki: { y: 8.5, h: 66 }, wanpaku: { h: 71 }, art: { h: 71 } } }, { k: 'sotsugyou_oya', x: 66, y: 0, h: 42, flip: true }] },
  // 中学校の入学式・卒業式（2026-12-27「まず、中学の公立私立の背景を描こう」「式の絵のチェックに入れてね」）。看板と両親は小学校の式と同じ絵。中学期の盤 board_chuu.html が読む
  //   h は、体の大きさが元気少女（69）とそろうよう、髪の高さの分だけ変えてある
  nyugaku_chuu: { name: '入学式', miru: '中学校の入学式', fukuBetsu: true, bg: { kouritsu: true, shiritsu: true },
    hito: [{ k: 'kanban_nyugaku', kanban: true, x: 86.5, y: 5, h: 74, kage: 17 },
      { k: 'nyugaku_mama', x: 35, y: 4, h: 82, kage: 16 }, { k: 'oya_papa', x: 62, y: 4, h: 88, kage: 16 },
      { ko: true, x: 49, y: 2.5, h: 69, kage: 12, betsu: { ojou: { h: 70.7 }, wanpaku: { h: 70.8 }, shusai: { h: 70.1 }, gal: { h: 69.7 }, art: { h: 71.8 } } }] },
  //   卒業式：校長先生の手の位置は、小学校の背景と同じ。小学生（66）より大きく置く分、足を少し手前（下）にして、証書の先の高さを手に合わせる。h は、体の大きさがそろうよう髪の高さの分だけ変えてある
  sotsugyou_chuu: { name: '卒業式', miru: '中学校の卒業式', fukuBetsu: true, bg: { kouritsu: true, shiritsu: true },
    hito: [{ k: 'kanban_sotsugyou', kanban: true, x: 8, y: 9, h: 70, kage: 9 },
      { ko: true, r: 58.6, y: 5.8, h: 70, kage: 13, betsu: { ojou: { h: 69.5 }, wanpaku: { h: 70.3 }, shusai: { h: 68.5 }, gal: { h: 70 }, art: { h: 69.9 } } }, { k: 'sotsugyou_oya', x: 66, y: 0, h: 42, flip: true }] },
};
const SHIKI_BG = { kouritsu: '公立', shiritsu: '私立' };
const shikiKoKey = (s, c) => `${s}_${c}`;
// 背景ごとに服が違う絵（<式>_<キャラ>_<背景>.png）があれば、それを使う。無ければ、ふつうの絵
const shikiKoE = (s, c, b) => SHIKI_E[`${s}_${c}_${b}`] || (SHIKI[s].fukuBetsu && b !== 'kouritsu') ? `${s}_${c}_${b}` : `${s}_${c}`;
// 中身の置き場所から、絵そのものの left・bottom・height（％）を出す（枠は 16:9）。返すのは [絵の style, 影のまん中（左から ％）]
function shikiOkiba(key, o) {
  const [W, H, a0, y0, a1, y1, ashi] = SHIKI_E[key], ih = o.h * H / (y1 - y0 + 1), iw = ih * (W / H) * (9 / 16);
  const x0 = o.flip ? W - 1 - a1 : a0, x1 = o.flip ? W - 1 - a0 : a1;   // 左右を返す時は、中身のはんいも返す
  const left = o.r != null ? o.r - (x1 + 1) / W * iw : o.x - (x0 + x1 + 1) / 2 / W * iw;   // r があれば右のふちで、無ければまん中で合わせる
  const kx = left + (ashi != null ? (o.flip ? W - 1 - ashi : ashi) : (x0 + x1 + 1) / 2) / W * iw;   // 影は、足のまん中（測ってあれば）。無ければ中身のまん中
  return [`height:${ih.toFixed(2)}%;left:${left.toFixed(2)}%;bottom:${(o.y - (H - 1 - y1) / H * ih).toFixed(2)}%${o.flip ? ';transform:scaleX(-1)' : ''}`, kx];
}
// 足もとの影（kx＝影のまん中。y は中身の置き場所と同じ）
const shikiKage = (o, kx) => o.kage ? `<div class="kage" style="left:${kx.toFixed(2)}%;bottom:${o.y + 0.6}%;width:${o.kage}%"></div>` : '';
// 舞台の中身（背景 → 看板 → 人）の HTML。枠（16:9・position:relative・overflow:hidden）は、使うページが用意する。
//   s＝式（nyuen・nyugaku・sotsuen・sotsugyou）、b＝背景（kouritsu・shiritsu）、c＝娘（genki など）、kanban＝看板を出すか
//   背景か、娘の絵が無い時は ''（shiki.html は、その時「まだ作っていません」を自分で出す）
function shikiStage(s, b, c, kanban = true) {
  const S0 = SHIKI[s]; if (!S0 || !S0.bg[b]) return '';
  const k0 = shikiKoKey(s, c), kk = shikiKoE(s, c, b);
  // 服が違う絵は、帽子などで中身の高さが変わる。体の大きさが同じになるよう、中身の高さの比で h を直す
  const hi = k => SHIKI_E[k][5] - SHIKI_E[k][3] + 1, bai = SHIKI_E[k0] && SHIKI_E[kk] && kk !== k0 ? hi(kk) / hi(k0) : 1;
  return `<img class="bg" src="shiki_e/bg_${s}_${b}.png" alt="">`
    + S0.hito.map(o0 => { let o = o0.ko && o0.betsu && o0.betsu[c] ? { ...o0, ...o0.betsu[c] } : o0; const k = o.ko ? kk : o.k; if (o.ko && bai !== 1) o = { ...o, h: o.h * bai }; if (!SHIKI_E[k] || (o.kanban && !kanban)) return ''; const [st, kx] = shikiOkiba(k, o); return shikiKage(o, kx) + `<img src="shiki_e/${k}.png" style="${st}" alt="">`; }).join('');
}
// その場面で使う絵のファイル（先に読んでおく時に使う）
function shikiSrcs(s, b, c) {
  const S0 = SHIKI[s]; if (!S0 || !S0.bg[b]) return [];
  return ['bg_' + s + '_' + b].concat(S0.hito.map(o => o.ko ? shikiKoE(s, c, b) : o.k).filter(k => SHIKI_E[k])).map(k => 'shiki_e/' + k + '.png');
}
