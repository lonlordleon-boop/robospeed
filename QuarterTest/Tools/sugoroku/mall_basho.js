// ショッピングモールの出来事の一覧（場所ごと）。モールで遊ぶ（mall_asobi.html。中学期の盤の「みんなで」）が読む。
//   2026-12-31「モールの出来事の案を考えて」「OK、文と能力だけ先に入れて」：形は学校の出来事（gakkou_basho.js）と同じ。良い＝合計 +3、悪い＝−2（止まった子は 2 倍）。
//   絵は 1 つずつ足している（e を足すと出る。学校と同じ { bg, ch, st }。who は絵がある娘で、無い子は今までどおり文だけ）。店の中まで入って娘はアップ、ほかの店は入れない（2027-01-01）。tx の文は Claude の仮
//   勝負の出来事（クレーンゲーム・大盛りラーメン・ダンス）の 3 つは候補のままで、まだ入れていない
window.MALL_BASHO = [
  { basho: '雑貨屋', ev: [
    { id: 'm_present', yoi: true, name: '友だちの誕生日プレゼントを、じっくり選んだ', d: { 品格: 2, 感性: 1 }, tx: 'あの子の好きな色は、どれだったかな。3 周まわって、やっと決めた。',
      e: { bg: 'bg_m_zakka', ch: 'm_present', st: 'left:0;top:0;width:100%;height:100%', who: ['genki', 'shusai', 'ojou', 'gal', 'art', 'wanpaku'] } },
    { id: 'm_watta', yoi: false, name: '棚のガラスの置物を、落として割った', d: { 品格: -2 }, tx: 'かばんが当たって、がちゃん。店員さんに、何度も頭を下げた。',
      e: { bg: 'bg_m_zakka_watta', ch: 'm_watta', st: 'left:0;top:0;width:100%;height:100%', who: ['genki', 'shusai', 'ojou', 'gal', 'art', 'wanpaku'] } }] },
  { basho: '婦人服', ev: [
    { id: 'm_shichaku', yoi: true, name: '試着した服を、店員さんにほめられた', d: { 魅力: 2, 感性: 1 }, tx: 'カーテンを開けたら、「すごくお似合いです」。鏡の前で、もう一度くるっと回った。',
      e: { bg: 'bg_m_fuku', ch: 'm_shichaku', st: 'left:50.15%;bottom:-11.07%;height:96.35%;filter:drop-shadow(0 5px 8px rgba(70,40,40,.3))', who: ['genki', 'shusai', 'ojou', 'gal', 'art', 'wanpaku'] } },
    { id: 'm_manekin', yoi: false, name: 'マネキンを店員さんだと思って、話しかけた', d: { 精神力: -2 }, tx: '「すみません、これの小さいの、ありますか」。返事がない。よく見たら、マネキンだった。',
      e: { bg: 'bg_m_manekin', ch: 'm_manekin', st: 'left:47.24%;bottom:-7.81%;height:96.35%;filter:drop-shadow(0 5px 8px rgba(70,40,40,.3))', who: ['genki', 'shusai', 'ojou', 'gal', 'art', 'wanpaku'] } }] },
  { basho: 'コスメ', ev: [
    { id: 'm_lip', yoi: true, name: '色つきリップを、はじめて自分で選んだ', d: { 魅力: 3 }, tx: '何色も見くらべて、うすいピンクに決めた。鏡の中の自分が、少しだけちがって見えた。',
      e: { bg: 'bg_m_kagami', ch: 'm_lip2', st: 'left:0;top:0;width:100%;height:100%', who: ['genki', 'shusai', 'ojou', 'gal', 'art', 'wanpaku'] } },
    { id: 'm_nurisugi', yoi: false, name: 'はじめてリップを塗っている所を、友だちに見られた', d: { 魅力: -2 }, tx: '鏡の前でそっと塗っていたら、後ろから笑い声。振り向くと、友だちがいた。顔がまっ赤になった。',
      e: { bg: 'bg_m_mirareta', ch: 'm_mirareta2', st: 'left:0;top:0;width:100%;height:100%', who: ['genki', 'shusai', 'ojou', 'gal', 'art', 'wanpaku'] } }] },
  { basho: 'フードコート', ev: [
    { id: 'm_seki', yoi: true, name: 'お年寄りに、席をゆずった', d: { 品格: 2, 魅力: 1 }, tx: 'おぼんを持ったまま、席をさがしている人がいた。「ここ、どうぞ」と、すぐに立てた。' },
    { id: 'm_tabesugi', yoi: false, name: 'クレープの食べすぎで、おなかが痛くなった', d: { 体力: -2 }, tx: 'いちごの次に、チョコも食べた。3 つ目のとちゅうで、動けなくなった。' }] },
  { basho: '本屋', ev: [
    { id: 'm_sankousho', yoi: true, name: '立ち読みのつもりが、参考書を買って帰った', d: { 知性: 3 }, tx: '苦手な所が、すらすら分かる。気づいたら、レジにならんでいた。',
      e: { bg: 'bg_m_honya', ch: 'm_sankousho', st: 'left:57%;bottom:0;height:94%;transform:translateX(-50%)', who: ['genki', 'shusai', 'ojou', 'gal', 'art', 'wanpaku'] } },
    { id: 'm_shinkan', yoi: false, name: 'マンガの新刊に夢中で、集合時間を忘れた', d: { 品格: -2 }, tx: '「あと 1 ページだけ」のはずだった。待ち合わせの場所で、みんながずっと待っていた。',
      e: { bg: 'bg_m_honya', ch: 'm_shinkan', st: 'left:56%;bottom:-4.5%;height:98%;transform:translateX(-50%)', who: ['genki', 'shusai', 'ojou', 'gal', 'art', 'wanpaku'] } }] },
  { basho: 'ステージ', ev: [
    { id: 'm_uta', yoi: true, name: '飛び入りの歌の大会で、拍手をもらった', d: { 精神力: 2, 魅力: 1 }, tx: '足がふるえたけれど、さいごまで歌いきった。知らない人まで、手をたたいてくれた。' },
    { id: 'm_kashi', yoi: false, name: 'マイクを持ったら、歌詞がとんだ', d: { 精神力: -2 }, tx: '頭の中が、まっ白。曲だけが、どんどん先へ進んでいった。' }] },
  { basho: 'ゲームセンター', ev: [
    { id: 'm_shashin', yoi: true, name: '友だちと、写真シールをとった', d: { 魅力: 2, 感性: 1 }, tx: 'せまい中に、ぎゅうぎゅうづめ。落書きの時間が、いちばんもり上がった。',
      e: { bg: 'bg_m_shashin', ch: 'm_shashin', st: 'left:0;top:0;width:100%;height:100%', who: ['genki', 'shusai', 'ojou', 'gal', 'art', 'wanpaku'] } },
    { id: 'm_crane', yoi: false, name: 'クレーンゲームで、おこづかいを使い切った', d: { 精神力: -2 }, tx: '「次は、ぜったい取れる」。何回も言って、さいふが空になった。',
      e: { bg: 'bg_m_crane', ch: 'm_crane', st: 'left:0;top:0;width:100%;height:100%', who: ['genki', 'shusai', 'ojou', 'gal', 'art', 'wanpaku'] } }] },
  { basho: '楽器店', ev: [
    { id: 'm_guitar', yoi: true, name: '試しにひいたギターで、きれいな和音が鳴った', d: { 感性: 3 }, tx: '指の置き方を教わって、じゃらん。胸の奥まで、音がひびいた。' },
    { id: 'm_sawaru', yoi: false, name: '高いギターにさわろうとして、止められた', d: { 品格: -2 }, tx: '手をのばしたら、「声をかけてくださいね」。値札を見て、あわてて手を引っこめた。' }] },
  { basho: 'スポーツ店', ev: [
    { id: 'm_kutsu', yoi: true, name: '部活のくつを、はきくらべて選んだ', d: { 体力: 2, 知性: 1 }, tx: '足の形をはかってもらって、5 足ためした。店の中を軽く走ったら、足が前に出た。' },
    { id: 'm_kutsuzure', yoi: false, name: '新しいくつで、くつずれした', d: { 体力: -2 }, tx: 'うれしくて、すぐにはいて歩き回った。帰りには、かかとがひりひりした。' }] },
  { basho: '文房具店', ev: [
    { id: 'm_pen', yoi: true, name: '書きやすいペンで、ノートがきれいになった', d: { 知性: 2, 感性: 1 }, tx: 'ためし書きの紙が、うずまきだらけ。その日のノートは、見返すのが楽しみになった。' },
    { id: 'm_seal', yoi: false, name: 'シールを買いすぎて、ノートを買い忘れた', d: { 知性: -2 }, tx: '家に帰って、ふくろを開けた。かわいいシールが 6 枚。ノートは、1 冊も無かった。' }] },
  { basho: '映画館', ev: [
    { id: 'm_naita', yoi: true, name: '映画で、となりの友だちと一緒に泣いた', d: { 感性: 2, 精神力: 1 }, tx: 'そっと横を見たら、友だちもハンカチで涙をふいていた。明るくなって、二人で笑った。',
      e: { bg: 'bg_m_eiga_up', ch: 'm_naita', st: 'left:0;top:0;width:100%;height:100%', who: ['genki', 'shusai', 'ojou', 'gal', 'art', 'wanpaku'] } },
    { id: 'm_neta', yoi: false, name: '映画が始まったら、すぐ寝てしまった', d: { 感性: -2 }, tx: '暗くて、いすがふかふか。起きたら、終わりの文字が流れていた。',
      e: { bg: 'bg_m_eiga', ch: 'm_neta', st: 'left:59.85%;bottom:-.5%;height:80%;transform:translateX(-50%);filter:brightness(.95) drop-shadow(0 .45cqw .6cqw rgba(30,5,15,.55))', who: ['genki', 'shusai', 'ojou', 'gal', 'art', 'wanpaku'] } }] },
  { basho: '猫カフェ', ev: [
    { id: 'm_hiza', yoi: true, name: 'じっと待っていたら、猫がひざに乗ってきた', d: { 感性: 2, 品格: 1 }, tx: '動かないように、息までひそめた。ひざの上で、ごろごろと音がした。',
      e: { bg: 'bg_m_neko', ch: 'm_hiza', st: 'left:73%;bottom:-10%;height:112%;transform:translateX(-50%)', who: ['genki', 'shusai', 'ojou', 'gal', 'art', 'wanpaku'] } },
    { id: 'm_hikkaki', yoi: false, name: '追いかけ回して、猫にひっかかれた', d: { 体力: -2 }, tx: 'だっこしたくて、つい追いかけた。手のこうに、赤い線が 3 本ついた。',
      e: { bg: 'bg_m_neko', ch: 'm_hikkaki', st: 'left:73%;bottom:-3%;height:104%;transform:translateX(-50%)', who: ['genki', 'shusai', 'ojou', 'gal', 'art', 'wanpaku'] } }] },
];
