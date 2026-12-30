// 公園の出来事の一覧（場所ごと）。公園イベント（basho_event.html?basho=koen）が見せるための物。
//   2026-12-31「公園に入ったら「遊ぶ」「緊急」とあるところに追加で「公園イベント」を追加して欲しい」
//   ★ 本物は koen_e.html の WATCH_KIND（能力）と showEventScene（セリフ）。ここはその写しなので、あちらを変えたら、ここも直す（公園のページは、この表を読まない）。
//   絵（event_e/k_*.webp）は、公園のページの一枚絵（../preview の event_*.png・events/yahoo3_*・bar_*。立ち絵は 1P の色）を軽くした写し
(() => {
const W = ['genki', 'shusai', 'ojou', 'gal', 'art', 'wanpaku'], TATI = 'left:32%;bottom:4%;height:84%;transform:translateX(-50%)';
window.KOEN_BASHO = [
  { basho: 'お婆ちゃんの所', ev: [
    { id: 'k_obaachan', yoi: true, name: 'お婆ちゃんに水を飲ませてあげた', d: { 品格: 3, 精神力: 2 }, memo: '4 人で 1 回だけ', tx: '「み、水…」。水飲み場へ走って、両手で水をくんで、お婆ちゃんに飲ませてあげた。', e: { bg: 'k_obaachan' } }] },
  { basho: 'お爺ちゃんの所', ev: [
    { id: 'k_ojiichan', yoi: true, name: 'お爺ちゃんの宝物を見つけた', d: { 感性: 3, 知性: 2 }, memo: '4 人で 1 回だけ', tx: '「砂場に宝物を埋めた、お主に見つけることは出来るかな？」。話を聞いたら、砂場へ走って、宝物を掘り出す。', e: { bg: 'k_ojiichan' } }] },
  { basho: 'シーソー', ev: [
    { id: 'k_otokonoko', yoi: true, name: 'シーソーの男の子と友達になった', d: { 魅力: 3, 精神力: 2 }, memo: '4 人で 1 回だけ', tx: '男の子とギッコンバッタン。「楽しかったよ、またな！」', e: { bg: 'k_otokonoko' } },
    { id: 'k_seesaw', yoi: true, name: 'シーソーで遊んだ', d: { 魅力: 2 }, tx: '男の子が帰ったあとは、2 人で遊ぶ。' }] },
  { basho: '鉄棒', ev: [
    { id: 'k_bar', yoi: true, name: '鉄棒で遊んだ', d: { 体力: 2 }, memo: '絵が出るのは、その子が初めて決めた時だけ', tx: '鉄棒でくるりと回って、ぴたっと着地した。「決まったー！」', e: { bg: 'k_bar_bg', bgst: 'object-position:50% 80%', ch: 'k_bar', st: TATI.replace('bottom:4%', 'bottom:16%').replace('height:84%', 'height:82%'), who: W } }] },
  { basho: '築山', ev: [
    { id: 'k_yahoo', yoi: true, name: 'てっぺんで叫んだ', d: { 精神力: 4 }, memo: '1 人 1 回だけ（性格が変わると、もう 1 回）', tx: '築山のてっぺんに登った。公園じゅうが見わたせる。「ヤッホーーー！」', e: { bg: 'k_yahoo_bg', ch: 'k_yahoo', st: TATI.replace('32%', '60%'), who: W } },
    { id: 'k_keshiki', yoi: true, name: '景色を覚えた', d: { 知性: 2 }, tx: '同じ子が、もう一度てっぺんに登った時。' }] },
  { basho: 'ブランコ', ev: [{ id: 'k_swing', yoi: true, name: 'ブランコをこいだ', d: { 感性: 2 } }] },
  { basho: 'すべり台', ev: [{ id: 'k_slide', yoi: true, name: 'すべり台をすべった', d: { 精神力: 2 } }] },
  { basho: 'ジャングルジム', ev: [{ id: 'k_gym', yoi: true, name: 'ジャングルジムに登った', d: { 体力: 2 } }] },
  { basho: '砂場', ev: [{ id: 'k_sand', yoi: true, name: '砂場で遊んだ', d: { 感性: 2 } }] },
  { basho: '池と花壇', ev: [{ id: 'k_pond', yoi: true, name: '池と花壇をながめた', d: { 知性: 2 } }] },
  { basho: '友だちのそば', ev: [{ id: 'k_friend', yoi: true, name: '友だちとおしゃべりした', d: { 魅力: 2 } }] },
  { basho: 'おさんぽ', ev: [{ id: 'k_walk', yoi: true, name: '公園をおさんぽした', d: { 体力: 1 } }] },
];
})();
