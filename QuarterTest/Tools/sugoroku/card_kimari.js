// 双六を有利に運ぶカードの決まり（2026-12-25「OK、まず中学期の盤に乗り物カードを入れて」）。中学期の盤が読む。小学期の盤にも、あとで同じ物をつなぐ
//   カードの一覧と、案の効き目は card.html。ここには、盤で動く物だけを書く。遊ぶ人に見せる文に、裏のステータスの言葉は入れない
//   nedan：定価（万円。2026-12-25「この売り場と値段で」）。売り場は card_uriba.js
//   obi：絵の下の帯の場所（%。card.html と同じ数）。2026-12-26 に、絵の枠を「進む」「のろのろ」の柄にそろえて描き直した（「最近作ったモノを柄のベースとして、作り直して欲しい」）ので、どれも同じ数。前の絵 card_e/○○_B.png も残してある
window.CARD = {
  // 「進む」の 4 枚（2026-12-26「キックボードを出た目の＋４、自転車を＋７、タクシーを＋１０にしようかと思ってる」「OK、この4枚で決めて」「ぴったりは赤い印で決めて、中学期の盤に入れて」）。tasu：スロットの出た目に足す数
  //   ぴったり：「６マスまでなら何処でも停まれるカード…真上視点に変わり、６以内のマス目以外が少し暗く表示される」
  pittari: { na: 'ぴったり', nedan: 40, e: 'card_e/susumu_pittari_1.png', obi: [22.3, 55, 85.6], keitou: '進む', max: 6, koka: '6 マス先までの、好きなマスへ行けます。', chuui: 'その番は、スロットを回しません。信号は、手前までです。' },
  kick: { na: 'キックボード', nedan: 40, e: 'card_e/susumu_kick_1.png', obi: [22.3, 55, 85.6], keitou: '進む', tasu: 4, koka: '出た目に 4 を足して進みます。', chuui: '信号は、止まらずに通れます。' },
  jitensha: { na: '自転車', nedan: 60, e: 'card_e/susumu_jitensha_1.png', obi: [22.3, 55, 85.6], keitou: '進む', tasu: 7, koka: '出た目に 7 を足して進みます。', chuui: '信号は、止まらずに通れます。' },
  taxi: { na: 'タクシー', nedan: 80, e: 'card_e/susumu_taxi_2.png', obi: [22.3, 55, 85.6], keitou: '進む', tasu: 10, koka: '出た目に 10 を足して進みます。', chuui: '信号は、止まらずに通れます。' },
  // mukashi：前の形。売り場には並べない（2026-12-26 に上の 3 枚に分けた。前の保存で持っている子は、そのまま使える）
  norimono: { mukashi: true, na: '乗り物', nedan: 80, e: 'card_e/norimono_B.png', obi: [21, 58, 81.9], keitou: '進む', max: 12, koka: '12 マス先までの、好きなマスまで乗り物で行けます。', chuui: 'その番は、スロットを回しません。信号は、そのまま通れます。' },
  // ↓ 残りの 7 枚（2026-12-25「残りの7枚も入れて」）。jama：相手を選ぶ、じゃまのカード／jidou：持っているだけで効くので「使う」が無い
  ohirune: { na: 'お昼寝', nedan: 10, e: 'card_e/fuchi_ohirune_1.png', obi: [22.3, 55, 85.6], keitou: 'じゃま', jama: true, koka: '選んだ子は、次の番を 1 回休みます。', chuui: '' },
  yorimichi: { na: '寄り道', nedan: 10, e: 'card_e/fuchi_yorimichi_1.png', obi: [22.3, 55, 85.6], keitou: 'じゃま', jama: true, modoru: 3, koka: '選んだ子を、3 マス戻します。', chuui: '戻ったマスの出来事は起きません。' },
  gouu: { na: 'ゲリラ豪雨', nedan: 10, e: 'card_e/fuchi_gouu_1.png', obi: [22.3, 55, 85.6], keitou: 'じゃま', jama: true, koka: '選んだ子が次に止まる晴れか曇りのマスが、雨になります。', chuui: '「晴れ間」を持っている子に使うと、打ち消し合って、どちらも消えます。' },
  // kai：効く回数（2026-12-25 に決めた効き目。値段は 2026-12-26「OK、この値段で両方の盤にのろのろを入れて」。試算は dougu/_noronoro_an.mjs）
  noronoro: { na: 'のろのろ', nedan: 10, e: 'card_e/noronoro_B.png', obi: [22.3, 55, 85.6], keitou: 'じゃま', jama: true, kai: 2, koka: '選んだ子は、2 回の間、1〜3 マスしか進めません。', chuui: 'スロットが、真ん中の 1 本だけになります。病気の子には使えません。' },
  omamori: { na: 'お守り', nedan: 20, e: 'card_e/fuchi_omamori_1.png', obi: [22.3, 55, 85.6], keitou: 'じゃま', jidou: true, koka: '「お昼寝」「寄り道」「ゲリラ豪雨」「のろのろ」を、1 回防ぎます。', chuui: '「全員シャッフル」は防げません。' },
  shuffle: { na: '全員シャッフル', nedan: 30, e: 'card_e/fuchi_shuffle_1.png', obi: [22.3, 55, 85.6], keitou: 'みんなを動かす', koka: '全員の居場所を、ばらばらに入れかえます。', chuui: '入れかわった場所から、スロットを回します。ゴールした子は動きません。' },
  harema: { na: '晴れ間', nedan: 30, e: 'card_e/fuchi_harema_1.png', obi: [22.3, 55, 85.6], keitou: '天気', koka: '次に止まる曇りか雨のマスが、晴れになります。', chuui: '' },
  nijuumaru: { na: '二重丸', nedan: 30, e: 'card_e/fuchi_nijuumaru_1.png', obi: [22.3, 55, 85.6], keitou: '天気', koka: '次の晴れのマスで、上がる分が 2 倍になります。', chuui: '' },
  // warikomi：自分の番でなく、ほかの子が対決マスに止まった時に使うカード（持っているカードの一覧に、「使う」の代わりに出す字）。2026-12-26「OK、この値段で両方の盤に対決の指名を入れて」。聞く所は盤の shimei
  shimei: { na: '対決の指名', nedan: 10, e: 'card_e/fuchi_shimei_1.png', obi: [22.3, 55, 85.6], keitou: '対決', warikomi: 'その時が来たら、使うか聞きます', koka: 'ほかの子が対決のマスに止まった時、代わりに種目を選べます。', chuui: '自分が止まった時は、使わずに選べます。' },
  // maeDake：盤の前の売り場だけで買える（途中で買えると、ビリになりそうな子が買うだけで得をする）。kin：ビリの時にもらえる額（万円）。2026-12-26。判定は盤の hokenMiru、試算は dougu/_biri_an.mjs
  biri: { na: 'ビリ保険', nedan: 150, e: 'card_e/fuchi_biri_5.png', obi: [22.3, 55, 85.6], keitou: 'お金', jidou: true, maeDake: true, kin: 300, koka: 'ビリで終わったら、300万円もらえます。', chuui: 'ビリでなければ、何ももらえません。' },
  // nanmai：同じ時期に何枚でも買える（2026-12-25「OK、この形でワクチンカードを中学期の盤に入れて」）
  wakuchin: { na: 'ワクチン', nedan: 10, e: 'card_e/fuchi_wakuchin_1.png', obi: [22.3, 55, 85.6], keitou: '病気', jidou: true, nanmai: true, koka: '雨で菌が付く時に、自動で 1 枚使われて、菌を 1 つ防ぎます。', chuui: '病気になった後は、効きません。' },
};
// 名札などに出す印（子どものデータの名前 → 字と色）。お守りだけは、持っている間ずっと出す
window.CARD_SHIRUSHI = { omamori: ['お守り', '#b8486c'], wakuchin: ['ワクチン', '#2b7f5f'], harema: ['晴れ間', '#b86e00'], nijuumaru: ['二重丸', '#b86e00'], ohirune: ['お昼寝', '#6257ad'], gouu: ['ゲリラ豪雨', '#41607f'], noronoro: ['のろのろ', '#7a6240'], biri: ['ビリ保険', '#3d5a80'] };
(() => {
  const st = document.createElement('style'); st.textContent = `
  .cd{position:relative;display:block;container-type:inline-size;aspect-ratio:832/1248;border-radius:10px;overflow:hidden} .cd img{display:block;width:100%;height:100%}
  .cd .na{position:absolute;transform:translateY(-52%);display:flex;justify-content:center;white-space:nowrap;line-height:1;font-size:var(--fs,9.6cqw);font-weight:700;color:#8a5a3c;font-family:"Yu Gothic UI","Hiragino Maru Gothic ProN",sans-serif}
  .cardMai{display:grid;grid-template-columns:72px 1fr;gap:12px;padding:8px 0;align-items:center;border-top:1px solid var(--line)} .cardMai:first-of-type{border-top:0} .cardMai>div{display:grid;grid-template-columns:1fr auto;column-gap:10px;align-items:center} .cardMai>div>*{grid-column:1} .cardMai h3{margin:0 0 2px;font-size:16px} .cardMai p{margin:0 0 2px;font-size:14px;line-height:1.5} .cardMai .ko{font-size:12.5px;color:var(--sub)} .cardMai .btn{grid-column:2;grid-row:1/4;padding:9px 14px}
  .cardKo{font-size:14.5px;font-weight:700;margin:12px 0 2px;display:flex;align-items:center;gap:6px} .cardKo:first-child{margin-top:0}
  .kou,.pk .kou{display:inline-block;font-size:11.5px;font-weight:700;line-height:1;color:#fff;border-radius:9px;padding:3px 7px 4px;margin-left:4px;white-space:nowrap;vertical-align:1px}
  .cardMai .ji{font-size:13px;font-weight:700;color:var(--sub);margin:0}
  #cardFx{position:fixed;inset:0;z-index:43;display:none;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:rgba(24,30,46,.42);overflow:hidden} #cardFx.on{display:flex}
  #cardFx .wa{position:absolute;left:50%;top:46%;width:min(78%,560px);aspect-ratio:1;margin:calc(min(78%,560px) / -2) 0 0 calc(min(78%,560px) / -2);border-radius:50%;background:radial-gradient(circle,rgba(255,246,208,.9) 0,rgba(255,232,150,.4) 42%,rgba(255,232,150,0) 68%)}
  #cardFx .cd{height:58%;max-height:420px;box-shadow:0 12px 30px rgba(0,0,0,.35)} #cardFx .hikari{position:absolute;inset:0;overflow:hidden}
  #cardFx .hikari::before{content:"";position:absolute;top:-30%;height:160%;width:42%;left:calc(var(--x,-60) * 1%);background:linear-gradient(100deg,rgba(255,255,255,0),rgba(255,255,255,.8),rgba(255,255,255,0));transform:rotate(16deg)}
  #cardFx .tx{position:relative;font-size:20px;font-weight:700;color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.55);padding:0 12px;text-align:center} #cardFx .tx i{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:8px;border:2px solid #fff}
  #ikiBar{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);z-index:14;display:flex;align-items:center;gap:10px;background:#fff;border:1px solid var(--line);border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.2);padding:8px 10px 8px 16px;width:max-content;max-width:calc(100% - 20px)} #ikiBar[hidden]{display:none}
  #ikiBar .tx{font-size:15px;line-height:1.4} #ikiBar .tx b{font-size:17px} #ikiBar .btn{white-space:nowrap;flex:none} @media (max-width:600px){ #ikiBar{flex-wrap:wrap;justify-content:center;padding:8px 12px} #ikiBar .tx{flex:1 0 100%;text-align:center} #ikiBar .tx br{display:none} #ikiBar .tx b,#ikiBar .tx .aka{margin:0 .5em 0 0} }
  body.ikisaki #hudBtns,body.ikisaki #last,body.ikisaki #menuBtn{visibility:hidden}`; document.head.appendChild(st);
  CARD.e = key => { const c = CARD[key]; return `<span class="cd"><img src="${c.e}" alt=""><b class="na" style="left:${c.obi[0]}%;width:${c.obi[1]}%;top:${c.obi[2]}%${c.na.length > 5 ? ';--fs:7.4cqw' : ''}">${c.na}</b><i class="hikari"></i></span>`; };
  let actx = null; const ease = x => x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2, back = x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
  const tween = (dur, f) => new Promise(ok => { const t0 = performance.now(); let sumi = false; (function tick() { if (sumi) return; const x = Math.min(1, (performance.now() - t0) / 1000 / dur); f(x); if (x >= 1) { sumi = true; ok(); } else { let y = false; const g = () => { if (!y) { y = true; clearTimeout(tm); tick(); } }, tm = setTimeout(g, 60); requestAnimationFrame(g); } })(); });
  function chime() {                                   // カードを使った時の音（高い音を 3 つ、短く。norimono.html と同じ）
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); const t = actx.currentTime; [[1318.5, 0], [1760, 0.09], [2637, 0.18]].forEach(([f, d]) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + d); g.gain.linearRampToValueAtTime(0.06, t + d + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.5); o.connect(g).connect(actx.destination); o.start(t + d); o.stop(t + d + 0.55); }); } catch (e) { /* 鳴らせなくても、遊びには関わらない */ } }
  // カードを使った時の演出（norimono.html の cardFx と同じ。1.6 秒）
  CARD.fx = async (key, k, moji, nagaku = 0) => {   // moji：出す文を変える時（お守りが守った時など）／nagaku：読む文が長い時に、止めておく時間を足す（ミリ秒）
    let fx = document.getElementById('cardFx'); if (!fx) { fx = document.createElement('div'); fx.id = 'cardFx'; document.body.appendChild(fx); }
    fx.innerHTML = `<div class="wa"></div>${CARD.e(key)}<div class="tx"><i style="background:${k.color}"></i>${moji || `${k.name}ちゃんが 「${CARD[key].na}」カードを使った！`}</div>`;
    const cd = fx.querySelector('.cd'), wa = fx.querySelector('.wa'), hk = fx.querySelector('.hikari'); fx.style.opacity = 0; fx.classList.add('on'); chime();
    await tween(0.38, x => { const e = back(x); fx.style.opacity = Math.min(1, x * 2.5); cd.style.transform = `translateY(${(1 - e) * 46}px) scale(${0.35 + 0.65 * e}) rotate(${(1 - e) * -8}deg)`; wa.style.transform = `scale(${0.4 + 0.6 * x})`; });
    await tween(0.5, x => { hk.style.setProperty('--x', -60 + 220 * x); wa.style.transform = `scale(${1 + 0.2 * x})`; });
    await new Promise(r => setTimeout(r, 450 + nagaku));
    await tween(0.3, x => { const e = ease(x); cd.style.transform = `translateY(${-70 * e}px) scale(${1 - 0.45 * e})`; fx.style.opacity = 1 - e; });
    fx.classList.remove('on');
  };
})();
