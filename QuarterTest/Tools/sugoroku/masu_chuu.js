// 双六の盤のマス（中学期）。街（machi3d_chuu.js）と盤（board_chuu.html）が読む。2026-12-24「OK、この並びで…」で決まった並び（試算と決まりは dougu/chuu_masu_an.mjs）
//   区間は「from-to」。字は道の順で、最後の 1 つは、着いた所の大きなマス（分かれ道・合流・ゴール）。同じ所へ何本も着くので、最後の字は、着く所ごとに同じにする
//   字：h 晴れ／k 曇り／a 雨／t 対決／m みんなで／g ゴール（スタートのマスは、ここには入れない）
//   2026-12-25「OK、この道とマスの並びで街と盤を作り直して」：a-d・d-g ＋3、c-e ＋6、g-z ＋1 マス（図と試算は dougu/make_chuu_michi_zu.mjs）
// 2026-12-25「OK、12マスの替えと病気を中学期の盤に入れて」：左（アーケード〜音楽通り）の晴れを 3 つ雨に、近道と右奥の雨を 9 つ晴れにした（道の強さの差を 18 点 → 8 点に。試算は dougu/_chuu_balance.mjs）
//   前：a-d：h m h k h h t h a h m h h／d-g：h k h a h m h h k h t h h k／g-z：h h k h a h m h t h k h a h h m h h g／b-g：h a t h a k m a h k／h-z：a h a t h a k g／i-z：h h k h t h a h h m h k h a h t h h g／e-i：h a k t h a h a k／i-h：h a k h t h a h h k m／b-e：h a k h m h a t h k
window.CHUU_MASU = {
  's-a': 'h h k h a h k',
  'a-d': 'h m h k h a t h a h m h h',
  'd-g': 'h k h a h m h a k h t h h k',
  'a-b': 'a h t k a h a t k',
  'b-e': 'h h k h m h a t h k',
  'b-g': 'h a t h h k m a h k',
  'a-c': 'h h k h m h a h h t k',
  'c-e': 'h h k h m h a h h t h k h m h k',
  'c-f': 'h h m h k h a h h t h h',
  'f-i': 'h k h h a h m h k h t k',
  'e-h': 'a t h a k h a h m',
  'e-i': 'h h k t h h h h k',
  'g-h': 'h a h t a h k a m',
  'i-h': 'h h k h t h h h h k m',
  'g-z': 'h h k h a h m h t a k h a h h m h h g',
  'i-z': 'h h k h t h h h h m h k h a h t h h g',
  'h-z': 'a h h t h a k g',
};
// 横断歩道の信号。2026-12-24「OK、赤なら手前で止まって番が終わる方で、1組作って見せて」→「近道側を信号に、遠回り側を歩道橋にしよう」
//   区間：{ tome: 手前のマスの番号（街の側 make_chuu_haichi.mjs の oudan から計算した物と同じにする。確かめは dougu/chuu_kuruma_hashiru.mjs）, ao: 1P の 1 周目に赤なら 0・青なら 1 }。番ごとに入れ替わり、同じ子から見ると 1 周ごとに替わる
//   同じ車道の信号は、同じ色にそろえる（中の横の車道 b-g・e-h は、たての車道と逆）
window.CHUU_SHINGO = { 'a-b': { tome: 4, ao: 0 }, 'b-g': { tome: 1, ao: 1 }, 'e-h': { tome: 1, ao: 1 }, 'i-h': { tome: 5, ao: 0 }, 'h-z': { tome: 3, ao: 0 } };
// 道の名前と、分かれ道の窓に出す、ひとこと（Claude の仮）。前（近道がデッキだった時）：a-b 歩道橋・b-e 空中デッキ・c-e 公園の横の坂・e-h 大階段
window.CHUU_NA = {
  's-a': ['スタートから', ''],
  'a-d': ['アーケード', '商店街を抜けて、歩道橋を渡る'],
  'd-g': ['古着の通り', '古着の店が並ぶ'],
  'a-b': ['駅前通り', '信号を渡って、駅前へ'],
  'b-e': ['駅前広場', '駅の前を通る'],
  'b-g': ['高架下', '信号を渡って、線路の下へ'],
  'a-c': ['公園通り', '歩道橋を渡って、公園の前へ'],
  'c-e': ['公園の横', '公園の横を回って、駅前へ'],
  'c-f': ['映画館通り', '歩道橋を渡って、映画館の前へ'],
  'f-i': ['星の通り', '歩道橋を渡って、右奥へ'],
  'e-h': ['駅の横道', '信号を渡って、駅の裏へ'],
  'e-i': ['空中デッキ', '交差点の上を渡って、右奥へ'],
  'g-h': ['駅の裏', '駅の裏を通る'],
  'i-h': ['並木道', '信号を渡って、駅の裏へ'],
  'g-z': ['音楽通り', '歩道橋を渡って、左奥を回る'],
  'i-z': ['ビジネス街', '歩道橋を渡って、ビルの間へ'],
  'h-z': ['大通り', '信号を渡って、ゴールへまっすぐ'],
};
