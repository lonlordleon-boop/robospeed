// 公園・対決の、本番の見た目（2026-12-26「公園および対決だが、通しでやる場合は本番用のフォーマットにして欲しい」）
//   前は、左に試し用の白い欄（名前・していること・能力の表）、右下に「絵 → 3D」「マス目」のボタンがあり、絵は残りの幅だけに出ていた。
//   → 絵を画面いっぱいに出し、4 人の札は空いている四隅（せまい画面は上に 2 × 2）へ。能力の表は出さず、動いた分だけを札に出す。色と形は盤（menu_ban.js）にそろえる。
//   単独で開いた時も同じ見た目（違うのは、ハブへのリンクと、試し用のボタンが出る事だけ）。make_koen_e.mjs が koen_e.html へ差し込む
(function () {
  const KAO = { 元気少女: 'genki', お嬢様: 'ojou', 秀才少女: 'shusai', ギャル少女: 'gal', 芸術少女: 'art', わんぱく少女: 'wanpaku' };
  const KARADA = new URLSearchParams(location.search).get('karada'), FUKU = KARADA === 'chuu' ? 'chuus_' : KARADA === 'shou' ? 'shou_' : '', BAN = i => KARADA === 'chuu' ? '_' + (i + 1) : '';   // 札の顔（2026-12-27「札の顔も小学生の絵に替えて」）：小学期・中学期の盤から開いた時は、盤と同じ小学生・中学生の絵。中学生は 1P〜4P で制服の色が違うので、番号が付く（BAN。2026-12-27）。→ 2026-12-29 中学生は私服（chuus）に
  let K = null; try { K = JSON.parse(new URLSearchParams(location.search).get('kids') || 'null'); } catch (e) { /* 読めない時は、ページの仮の 4 人 */ }
  if (!Array.isArray(K) || K.length !== 4) K = ['元気少女', '秀才少女', 'お嬢様', 'ギャル少女'].map(genre => ({ genre }));
  const st = document.createElement('style');
  st.textContent = `
  body.watch{--u:clamp(.72px,min(100vw / 1280,100vh / 660),1.4px);--fu:#5b4032}
  body.watch main{position:relative;display:block;height:100vh;padding:0;overflow:hidden}
  body.watch #view{position:absolute;inset:0;min-height:0;height:auto;border:0;border-radius:0}
  body.watch #watchPanel{position:absolute;inset:0;width:auto;max-height:none;overflow:visible;padding:0;background:none;z-index:6;pointer-events:none;color:var(--fu)}
  body.watch:has(:is(.evscene,.vsIntro)) #watchPanel{display:none!important}
  #watchPanel>*{pointer-events:auto}
  #watchHead{display:none;position:absolute;left:50%;bottom:calc(14 * var(--u));transform:translateX(-50%);max-width:calc(100% - 24px);background:rgba(255,250,245,.95);border:1.5px solid #fff;border-radius:calc(28 * var(--u));padding:calc(10 * var(--u)) calc(26 * var(--u));box-shadow:0 calc(4 * var(--u)) calc(12 * var(--u)) rgba(80,45,25,.24)}
  body.shijiChuu #watchHead{display:block} #watchHead b{display:none} #watchHead span{color:var(--fu);font-size:max(14px,calc(17 * var(--u)));font-weight:700}
  #watchCards{display:grid!important;grid-template:auto auto/auto auto;grid-auto-flow:column;justify-content:space-between;align-items:start;gap:calc(12 * var(--u));padding:calc(12 * var(--u));pointer-events:none}
  #watchCards .wcard{pointer-events:auto;position:relative;width:calc(262 * var(--u));min-height:calc(66 * var(--u));justify-content:center;color:var(--fu);background:rgba(255,250,245,.9);border:1.5px solid rgba(255,255,255,.95);border-left-color:#fff!important;border-radius:calc(34 * var(--u)) calc(16 * var(--u)) calc(16 * var(--u)) calc(34 * var(--u));padding:calc(5 * var(--u)) calc(12 * var(--u)) calc(5 * var(--u)) calc(74 * var(--u));box-shadow:0 calc(4 * var(--u)) calc(12 * var(--u)) rgba(80,45,25,.24)}
  #watchCards .wcard::before{content:"";position:absolute;left:calc(4 * var(--u));top:50%;transform:translateY(-50%);width:calc(58 * var(--u));height:calc(58 * var(--u));box-sizing:border-box;border-radius:50%;border:calc(4 * var(--u)) solid var(--iro);background:#d9ecfa var(--kao) center/cover}
  #watchCards .wcard.on{background:#fff4d8;border-color:#f0a63a;color:var(--fu);box-shadow:0 0 0 calc(3 * var(--u)) rgba(240,166,58,.45)}
  .wcard .wname{font-size:max(13px,calc(16 * var(--u)));line-height:1.25} .wcard .wname small,.wcard .wst{display:none}
  .wcard .whost{font-size:max(10.5px,calc(11.5 * var(--u)));color:#fff;background:#e88a1c;border-radius:9px;padding:1px 7px}
  .wcard .wdo{font-size:max(11.5px,calc(13 * var(--u)));line-height:1.35} .wcard .wdo b{font-weight:600} .wcard .wres{font-size:max(11.5px,calc(13 * var(--u)));line-height:1.35;color:var(--fu)}
  #watchCards .wcard:has(.wres) .wdo{display:none} #watchPanel.ms .wcard .wdo{display:block!important}
  body.duelIma #watchCards .wdo,body.shijiChuu #watchCards .on .wdo{display:none}
  #watchGuide{display:none!important}
  #watchBtns{position:absolute;left:calc(12 * var(--u));bottom:calc(12 * var(--u))} #watchBtns button:disabled{display:none}
  #watchBtns button,#watchBtns a{font-size:max(13px,calc(15 * var(--u)));font-weight:700;color:var(--fu);background:rgba(255,250,245,.92);border:1.5px solid #fff;border-radius:99px;padding:calc(9 * var(--u)) calc(20 * var(--u));box-shadow:0 calc(3 * var(--u)) calc(9 * var(--u)) rgba(80,45,25,.24)}
  /* 案内・結果・対決の窓 */
  #duelCover,#missionCover{background:linear-gradient(#cfe6f3,#fbf3e6)}
  .dcBox,#watchGuideBox{background:#fffaf4;border:2px solid #fff;border-radius:22px;color:var(--fu);box-shadow:0 0 0 3px #f0dcc4,0 10px 26px rgba(90,50,20,.28)}
  .dcTtl,.dcSub,#watchGuideBox .sub{color:#7d5d49} .dcGame,.dcRows td,#watchGuideBox{color:var(--fu)} .dcRows td{border-color:#eadbc9}
  #watchGuideBox{top:calc(188 * var(--u));max-height:calc(100% - 200 * var(--u));overflow:auto;box-sizing:border-box}
  #watchGuideBox button{border:0;border-radius:99px;background:linear-gradient(#ffa63d,#e8751a);box-shadow:0 4px 0 #b9560c}
  .balloonGame .box{background:#fffaf4;color:var(--fu);border:2px solid #fff;border-radius:22px;box-shadow:0 0 0 3px #f0dcc4,0 10px 26px rgba(90,50,20,.28);padding:12px 18px}
  .balloonGame h3{font-size:18px} .balloonGame .turn{font-size:17px} .balloonGame :is(.vs,.count,.tmr){color:#7d5d49;font-size:13.5px}
  .balloonGame .btns button{font-weight:700;font-size:16px;color:#fff;border:0;border-radius:99px;padding:10px 22px;background:linear-gradient(#ffa63d,#e8751a);box-shadow:0 3px 0 #b9560c;text-shadow:0 1px 1px rgba(120,50,0,.5)} .balloonGame .btns .pass{color:var(--fu);background:#f3e6d6;box-shadow:0 3px 0 #d3bfa6;text-shadow:none}
  .balloonGame .btns button:disabled{opacity:.45}
  @media (min-aspect-ratio:1/1){ .amidaGame{justify-content:flex-end} .amidaGame .box{margin-right:10px;box-sizing:border-box;width:min(30%,390px);min-width:250px;padding:10px 12px} .amidaGame .btns{gap:6px} .amidaGame .btns button{padding:9px 0;flex:1;min-width:0;font-size:15px} .amidaGame .map svg{max-width:100%} }   /* 鉄骨あみだ：窓を右へ寄せ、並んだ娘と鉄骨を見せる */
  @media (max-height:480px){ #watchGuideBox{z-index:8;top:8px;max-height:calc(100% - 16px);padding:10px 18px} #watchGuideBox :is(h3,p,ol){margin-top:0;margin-bottom:5px} #watchGuideBox h3{font-size:17px} #watchGuideBox :is(p,li){font-size:13.5px;line-height:1.5} #watchGuideBox button{padding:9px 36px}
    .amidaGame .box{padding:6px 10px;margin-bottom:6px} .amidaGame :is(.vs,.map+.turn+.count){display:none} .amidaGame h3{font-size:15px} .amidaGame .map svg{height:88px} .amidaGame .turn{font-size:14px} }   /* 背の低い画面：窓が上で切れないように */
  @media (max-aspect-ratio:1/1){
    body.watch{--u:clamp(.8px,100vw / 390,1.6px)}
    #watchCards{grid-template:auto auto/1fr 1fr;grid-auto-flow:row;gap:calc(8 * var(--u)) calc(6 * var(--u));padding:calc(8 * var(--u)) calc(6 * var(--u))}
    #watchCards .wcard{width:auto;min-height:calc(58 * var(--u));padding-left:calc(56 * var(--u));padding-right:calc(6 * var(--u))}
    .amidaGame .box{box-sizing:border-box;padding:10px 12px} .amidaGame .btns{gap:6px} .amidaGame .btns button{padding:10px 0;flex:1;min-width:0;font-size:15px}
    #watchCards .wcard::before{width:calc(46 * var(--u));height:calc(46 * var(--u))} .wcard .whost{display:table;margin:1px 0 0;font-size:0} .wcard .whost::after{content:'結果 2 倍';font-size:11px} body.duelIma .whost::after{content:'種目を決めた子'} .wcard .wdo i{display:none}
    .missionTimer{top:calc(172 * var(--u))}
    #watchGuideBox{left:0;right:0;margin:auto;top:calc(160 * var(--u))}
  }`;
  document.head.appendChild(st);
  K.forEach((k, i) => st.sheet.insertRule(`#watchCards .wcard[data-i="${i}"]{--iro:${['#e8618c', '#3f9b5a', '#3a7bd5', '#8d5bd6'][i]};--kao:url("../sugoroku/menu_e/kao_${FUKU}${KAO[k.genre] || 'genki'}${BAN(i)}.webp")}`, st.sheet.cssRules.length));
  addEventListener('message', ev => { const m = ev.data; if (m && m.type === 'kansatsu-genre' && Array.isArray(m.genre)) m.genre.forEach((g, i) => { if (KAO[g]) for (const r of st.sheet.cssRules) if (r.selectorText === `#watchCards .wcard[data-i="${i}"]`) r.style.setProperty('--kao', `url("../sugoroku/menu_e/kao_${FUKU}${KAO[g]}${BAN(i)}.webp")`); }); });   // 双六の盤で変身した子の、札の顔（2026-12-26）
  // 指示を待っている間だけ下の案内を出す・対決の間は「対決中」の字を札に出さない（watchCards から呼ばれる）
  window.__koenHonban = (shiji, duel) => { document.body.classList.toggle('shijiChuu', shiji); document.body.classList.toggle('duelIma', duel); };
  // 一枚絵・VS の画面が出ている間を、盤に知らせる（盤の札とボタンをどけるため）
  let kakusu = false;
  document.addEventListener('DOMContentLoaded', () => new MutationObserver(() => { const on = !!document.querySelector('.evscene,.vsIntro'); if (on !== kakusu) { kakusu = on; parent.postMessage({ type: 'kansatsu-kakusu', on }, '*'); } }).observe(document.body, { childList: true, subtree: true }));
  window.__koenTameshi = window.parent === window;      // 「絵 → 3D」「マス目」は、単独で開いた時だけ
})();
