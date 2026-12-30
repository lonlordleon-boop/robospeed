// 盤の画面とメニューの見た目（2026-12-26「凄い良くなった！　DEFを混ぜることは出来ないか？」→「OK、その順番で幼児期の盤に組み込んで」）
//   見本は menu_an.html の G 案。娘・左上の名札・下のまん中のオレンジのボタンは、いつも同じ所。まん中だけが「街」と「地図のメニュー」で変わる。
//   使う側（board.html・board_shou.html・board_chuu.html・board_nyuuji.html。2026-12-26「OK、小学期の盤にも組み込んで」「OK、小学生の絵を仮に使って中学期の盤にも組み込んで」「OK、乳児期の盤にも組み込んで」）：この下の id を持つ部品を #game の中に置き、draw() と turnText() の終わりで hudG() を呼ぶ。S・STATS・GOAL・evKey・fmtMoney は盤の物を読む。
//   絵は menu_e/（作り方：dougu/menu_ko.js・dougu/menu_machi.mjs・dougu/menu_kiru.mjs）。セリフは Claude の仮
const MENU_G = {
  machi: 'menu_e/machi_youji.webp',                    // 街の全体の絵。街を直したら dougu/menu_machi.mjs で撮り直し、下の basho も写す
  basho: [[.208,.802],[.291,.802],[.375,.802],[.458,.802],[.542,.802],[.625,.802],[.709,.802],[.792,.802],[.789,.718],[.786,.637],[.782,.557],[.702,.557],[.621,.557],[.54,.557],[.46,.557],[.379,.557],[.298,.557],[.218,.557],[.221,.479],[.224,.402],[.227,.328],[.305,.328],[.383,.328],[.461,.328],[.539,.328],[.617,.328],[.695,.328],[.773,.328],[.77,.255],[.767,.183],[.765,.113]],   // マスの場所（絵の中の割合）
  serifu: { 元気少女: 'よーし、回すよ！', 秀才少女: 'よく見て、止めるね', お嬢様: 'それでは、まいります', ギャル少女: 'いい目、出しちゃうよ！', 芸術少女: 'どんな目が出るかな', わんぱく少女: 'いっくぞー！' },
 // ↓ 盤ごとに違う所。小学期の盤は、始めに Object.assign(MENU_G, …) で入れ替える
 mk: 1.19, my: .455, mi: '#5a6d35', mb: '100%', ks: 1, kx: 0, ky: 0,                                // 地図の大きさ（枠の幅の何倍か）／枠のまん中に来る高さ（絵の中の割合）／街の外の色／絵の下の、街の無い所を街の外の色でかくす高さ
 fuku: k => evKey(k) + (k.kinder === 'private' ? '_shiritsu' : ''),                              // 園服：私立幼稚園の子は、私立の園服
 tokoro: k => MENU_G.basho[k.pos] || MENU_G.basho[0], kagi: k => k.pos,                          // 地図の中の場所／同じマスかどうか
 nokori: k => GOAL - k.pos, goalJi: k => `ゴールまで ${GOAL - k.pos} マス`,
 minnaJi: 'みんな、ここにいるよ！',                       // メニューを開いている間の、娘のひと言
 kaoJi: null,                                         // 顔の丸の下に出す字（乳児期は、みんな同じ赤ちゃんなので 1P〜4P）
 shirushi: null,                                      // 効いているカード・菌・病気の印（名札の下）。無い盤は null
};
document.head.insertAdjacentHTML('beforeend', `<style>
#game{--u:clamp(.62px,min(100vw / 1280,100dvh / 720),1.5px);--fu:#5b4032;--oy:calc((100dvh - 720 * var(--u)) / 2);color:var(--fu)}
#game .hud,#game #hudBtns{position:absolute;color:var(--fu);background:rgba(255,250,245,.86);border:1.5px solid rgba(255,255,255,.95);box-shadow:0 calc(4 * var(--u)) calc(12 * var(--u)) rgba(80,45,25,.24);font-family:inherit}
#game .hud{cursor:pointer;z-index:16}
#game button:focus-visible{outline:3px solid #2f6fd0;outline-offset:2px}
.kaoG{display:block;border-radius:50%;overflow:hidden;flex:none;background:#d9ecfa;border:calc(4 * var(--u)) solid var(--iro,#d9537f);width:var(--d);height:var(--d)} .kaoG img{display:block;width:100%;height:100%}
.kazuG{position:absolute;min-width:calc(23 * var(--u));height:calc(23 * var(--u));padding:0 calc(5 * var(--u));border-radius:99px;background:#d63a53;color:#fff;font:700 calc(14 * var(--u))/calc(20 * var(--u)) inherit;font-size:calc(14 * var(--u));line-height:calc(20 * var(--u));font-weight:700;text-align:center;border:1.5px solid #fff;font-style:normal}
/* 左上の名札 */
#game #hudTurn{left:calc(12 * var(--u));top:calc(12 * var(--u));min-height:calc(76 * var(--u));max-width:calc(396 * var(--u));border-radius:calc(40 * var(--u));display:flex;align-items:center;gap:calc(10 * var(--u));padding:calc(4 * var(--u)) calc(22 * var(--u)) calc(4 * var(--u)) calc(6 * var(--u));text-align:left;line-height:1.3}
#game #hdKao{--d:calc(64 * var(--u))} #game #hdKao:empty{display:none}
#game #hudTurn .j{min-width:0} #game #hudTurn .j>*{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} #game #hudTurn .j>:empty{display:none}
#game #turnName{font-size:max(14px,calc(20 * var(--u)));font-weight:700} #game #turnName .dot{display:none}
#game #hdGoal,#game #turnSub{font-size:max(11.5px,calc(13.5 * var(--u)));font-weight:600;color:#6d4f3d}
/* 番の間の文（CPU が回します・N マス進む・病気になった など）は、ボタン・スロット・演出・印で分かるので出さない（2026-12-29「説明の重複は好ましくない。…説明文などは蛇足でしかない」）。街の無い「マスの一覧」の時だけ出す */
#game:not(.ichi) #hudTurn .j>#turnSub.ura{display:none}
/* 名札の中の印（効いているカード・菌・病気）。2026-12-29「○○ちゃんの番の囲いの中に入れて」。前は、名札のすぐ下に重ねていた（top:96・left:20） */
#game #hudTurn .j>#hdShirushi{display:flex;flex-wrap:wrap;gap:4px;margin-top:calc(2 * var(--u));pointer-events:none} #game #hudTurn .j>#hdShirushi:empty{display:none} #hdShirushi .kou{margin:0;font-size:max(12px,calc(13.5 * var(--u)));padding:4px 9px 5px;border-radius:99px;border:1.5px solid #fff;box-shadow:0 2px 6px rgba(60,30,20,.25)} #game #turnName .kou{display:none} #game:is([data-ph=shiki],[data-ph=end],.me) #hudTurn .j>#hdShirushi{display:none}
/* 右上の設定・上の能力 */
#game #setBtn{right:calc(12 * var(--u));top:calc(12 * var(--u));width:max(44px,calc(62 * var(--u)));height:max(44px,calc(62 * var(--u)));border-radius:50%;padding:0} #setBtn img{display:block;height:64%;margin:auto}
#game #hdNou{left:calc(50% - 230 * var(--u));top:calc(18 * var(--u));width:calc(460 * var(--u));height:calc(62 * var(--u));border-radius:calc(16 * var(--u));display:grid;grid-template-columns:repeat(6,1fr);align-items:center;text-align:center;padding:0}
#hdNou span{position:relative;font-size:max(10.5px,calc(12.5 * var(--u)));font-weight:700;line-height:1.2;white-space:nowrap} #hdNou b{display:block;font-size:max(16px,calc(21 * var(--u)));line-height:1.15;color:#2e2a33;font-variant-numeric:tabular-nums} #hdNou span+span{border-left:1px solid rgba(91,64,50,.16)} #hdNou .u b{color:var(--up)} #hdNou .d b{color:var(--down)} #hdNou em{font-style:normal;font-size:.68em;margin-left:.15em}
/* 娘と、ひと言 */
#hdKo{position:absolute;left:0;top:calc(100% - 720 * var(--u));height:calc(1000 * var(--u));max-width:none;transform-origin:0 0;transform:translate(calc(-14 * var(--u)),calc(372 * var(--u))) scale(.52) translate(calc(var(--kx,0) * var(--u)),calc(var(--ky,0) * var(--u))) scale(var(--ks,1));z-index:11;pointer-events:none;filter:drop-shadow(0 0 2px #fff) drop-shadow(0 6px 10px rgba(60,30,20,.3));transition:transform .5s cubic-bezier(.2,.75,.25,1),opacity .2s}
#hdKo.kawaru{animation:koIn .3s ease-out} @keyframes koIn{from{opacity:0;margin-left:calc(-60 * var(--u))}}
#hdFuki{position:absolute;left:calc(262 * var(--u));bottom:calc(206 * var(--u));z-index:11;border-radius:calc(18 * var(--u));background:rgba(255,253,250,.96);padding:calc(9 * var(--u)) calc(16 * var(--u));font-size:max(12.5px,calc(16 * var(--u)));font-weight:700;line-height:1.45;box-shadow:0 3px 10px rgba(80,40,30,.22);white-space:nowrap;pointer-events:none} #hdFuki:empty{display:none}
#hdFuki::after{content:"";position:absolute;right:100%;bottom:calc(12 * var(--u));border:calc(8 * var(--u)) solid transparent;border-right-color:rgba(255,253,250,.96)}
/* 下の 3 つのボタン */
#game #hudBtns{left:calc(50% - 250 * var(--u));right:auto;bottom:0;width:calc(500 * var(--u));height:calc(80 * var(--u));border-bottom:0;border-radius:calc(26 * var(--u)) calc(26 * var(--u)) 0 0;z-index:12;display:block;transition:transform .35s} #game.me #hudBtns{transform:translateY(200%)}
#hudBtns .side,.maruG{cursor:pointer;font-family:inherit}
#hudBtns .side{position:absolute;bottom:0;width:calc(160 * var(--u));height:100%;border:0;background:none;color:var(--fu);font-weight:800;font-size:max(12px,calc(14.5 * var(--u)));line-height:1.2;white-space:nowrap;padding:0} #hudBtns .side img{display:block;height:calc(46 * var(--u));margin:0 auto calc(2 * var(--u))} #hudBtns #cardBtn{left:calc(10 * var(--u))} #game #hudBtns #menuBtn{top:auto;z-index:auto;display:block;right:calc(10 * var(--u))} #hudBtns .kazuG{top:calc(3 * var(--u));left:calc(50% + 20 * var(--u))}
#game #die{display:none}   /* 出た数は、オレンジのボタンの中に出す */
.maruG{position:absolute;left:50%;bottom:calc(12 * var(--u));margin-left:calc(-72 * var(--u));width:calc(144 * var(--u));height:calc(144 * var(--u));border-radius:50%;border:calc(6 * var(--u)) solid #fff;color:#fff;font-weight:800;font-size:max(13px,calc(20 * var(--u)));line-height:1.15;padding:0;background:radial-gradient(circle at 50% 22%,#ffc673,transparent 52%),linear-gradient(#f79a35,#dd6212);box-shadow:0 0 0 calc(3 * var(--u)) #d96a18,0 calc(7 * var(--u)) 0 calc(2 * var(--u)) #b9540d,0 calc(12 * var(--u)) calc(18 * var(--u)) rgba(80,40,10,.45);text-shadow:0 2px 3px #8f3f08,0 0 4px #b5520a}
.maruG:active:not(:disabled){transform:translateY(calc(5 * var(--u)))} .maruG img{display:block;height:calc(66 * var(--u));margin:calc(-6 * var(--u)) auto 0} .maruG u{display:block;text-decoration:none;font-size:calc(52 * var(--u));line-height:1}
#rollBtn:not(:disabled)::before{content:"";position:absolute;inset:calc(-14 * var(--u));border-radius:50%;border:calc(4 * var(--u)) solid rgba(255,190,90,.9);animation:hiroG 1.8s ease-out infinite} @keyframes hiroG{0%{transform:scale(.9);opacity:1}80%,100%{transform:scale(1.12);opacity:0}}
#rollBtn:disabled{cursor:default;color:var(--fu);text-shadow:none;background:linear-gradient(#fbf6ef,#e6dccf);box-shadow:0 0 0 calc(3 * var(--u)) #cdbfae,0 calc(5 * var(--u)) 0 calc(2 * var(--u)) #b3a492,0 calc(10 * var(--u)) calc(16 * var(--u)) rgba(80,40,10,.3);font-size:max(12px,calc(16 * var(--u)))} #rollBtn .kaoG{--d:calc(66 * var(--u));margin:calc(-4 * var(--u)) auto calc(3 * var(--u))}
/* メニュー */
#game #menu{position:absolute;inset:0;width:auto;max-height:none;z-index:14;overflow:hidden;border:0;border-radius:0;box-shadow:none;background:#e9dfd0;transform:none;visibility:hidden;opacity:0;transition:opacity .25s,visibility .25s} #game #menu.on{visibility:visible;opacity:1}
#menu .bokasu{position:absolute;inset:-6%;background:var(--machi) center/cover;filter:blur(14px);opacity:.5}
#mpG{--mw:calc(476 * var(--u));--mh:calc(456 * var(--u));--ms:min(var(--mw) * var(--mk,1.19),(var(--mh) - 14 * var(--u)) * 1.3);position:absolute;left:calc(50% - 226 * var(--u));top:calc(98 * var(--u) + var(--oy));width:var(--mw);height:var(--mh);border-radius:calc(30 * var(--u));border:calc(7 * var(--u)) solid #fffaf4;box-shadow:0 0 0 calc(3 * var(--u)) #e9b98a,0 calc(14 * var(--u)) calc(26 * var(--u)) rgba(90,50,20,.4);overflow:hidden;background:var(--mi,#5a6d35);transform:scale(1.25);transition:transform .45s cubic-bezier(.2,.75,.25,1)} #menu.on #mpG{transform:none}
#mpG .e{position:absolute;width:var(--ms);height:var(--ms);left:calc(50% - var(--ms) / 2);top:calc(50% - var(--ms) * var(--my,.455));background:linear-gradient(transparent var(--mb,100%),var(--mi,#5a6d35) var(--mb,100%)),var(--machi) 0 0/100% 100%}
#mpG .koma{position:absolute;transform:translate(-50%,-100%);border:0;background:none;padding:0;cursor:pointer;--d:calc(46 * var(--u))} #mpG .koma .kaoG{border-width:calc(3 * var(--u));box-shadow:0 0 0 calc(2 * var(--u)) #fff,0 4px 8px rgba(0,0,0,.4)} #mpG .koma.ima{--d:calc(62 * var(--u));z-index:2} #mpG .koma.ima .kaoG{border-width:calc(5 * var(--u))} #mpG .koma::after{content:"";display:block;margin:1px auto 0;width:0;border:calc(8 * var(--u)) solid transparent;border-top:calc(11 * var(--u)) solid #fff;border-bottom:0}
#game #menu .mi{position:absolute;width:calc(158 * var(--u));height:calc(142 * var(--u));left:calc(50% + 274 * var(--u) + (var(--c2) * 176 + var(--off)) * var(--u));top:calc((98 + var(--r2) * 158) * var(--u) + var(--oy));background:rgba(255,250,244,.97);border:0;border-radius:calc(20 * var(--u));box-shadow:0 0 0 calc(3 * var(--u)) #fff,0 calc(6 * var(--u)) 0 calc(2 * var(--u)) #e3c3a2,0 calc(12 * var(--u)) calc(18 * var(--u)) rgba(90,50,20,.26);text-align:center;color:var(--fu);padding:0;font-family:inherit;transform:translateX(calc(50 * var(--u)));transition:transform .4s cubic-bezier(.2,.75,.25,1)} #game #menu.on .mi{transform:none} #game #menu.on .mi:active{transform:translateY(calc(4 * var(--u)))} #game #menu .mi:hover{background:#fff}
#menu .mi>img{display:block;height:calc(68 * var(--u));margin:0 auto calc(2 * var(--u))} #menu .mi .san{display:flex;justify-content:center;align-items:center;height:calc(70 * var(--u))} #menu .mi .san .kaoG{--d:calc(42 * var(--u));border:2px solid #fff;margin:0 calc(-5 * var(--u))} #menu .mi b{display:block;font-size:max(12.5px,calc(17 * var(--u)));line-height:1.25;white-space:nowrap} #menu .mi small{display:block;font-size:max(11px,calc(12.5 * var(--u)));line-height:1.3;font-weight:600;color:#7d5d49;white-space:nowrap} #menu .mi .kazuG{top:calc(-8 * var(--u));right:calc(-7 * var(--u))} #menu .kazuG:empty,#hudBtns .kazuG:empty{display:none}
#game.me #hdKo{z-index:15;transform:translate(calc(50vw - 726 * var(--u)),calc(84 * var(--u))) scale(.92) translate(calc(var(--kx,0) * var(--u)),calc(var(--ky,0) * var(--u))) scale(var(--ks,1))}
#game.me #hdFuki{z-index:15;left:calc(50% - 610 * var(--u));bottom:auto;top:calc(100% - 606 * var(--u))} #game.me #hdFuki::after{right:auto;left:calc(150 * var(--u));bottom:calc(-15 * var(--u));border-right-color:transparent;border-top-color:rgba(255,253,250,.96)}
#game.me #last{display:none}
/* 番の外（入園式・盤面の紹介・願い）は、名札だけ。スロットの間は、ひと言とその場の知らせを隠す。おわりは、まん中のボタンなし */
#game[data-ph=shiki] :is(#hudBtns,#hdNou,#hdKo,#hdFuki,#setBtn){display:none} #game.kara #hudTurn{display:none} #game[data-ph=slot]:not(.me) #hdFuki{display:none} #game[data-ph=end] :is(#rollBtn,#hdFuki){display:none}
/* その場の知らせ：前は左下。娘が左下に来たので、上のまん中へ */
#game #last{left:50%;bottom:auto;top:calc(92 * var(--u));transform:translateX(-50%);width:max-content;max-width:min(calc(100% - 20px),760px);border-color:#fff;border-radius:14px;color:#33261f}
#game #board{padding:max(150px,calc(150 * var(--u))) 12px calc(220 * var(--u))} #game.ichi:not(.me) :is(#hdKo,#hdFuki){display:none}   /* マスの一覧では、娘がマスに重なるので出さない */
#shSkip{white-space:nowrap;flex:none}
#game.ari #last{top:calc(128 * var(--u))}
/* 信号の勝負（中学期）：札は前と同じ形のまま、メニューより下に。スマホでは、娘と能力をかくす */
#game #shingo{z-index:13;background:rgba(255,253,250,.97);cursor:default} body.shingoOn #hdFuki{display:none}
@media (max-width:1000px){body.shingoOn #game:not(.me) #hdKo{display:none}} @media (max-aspect-ratio:1/1){body.shingoOn #game #hdNou{display:none}}
/* ぴったりの行き先を選ぶ間は、街だけを見せる（名札は残す） */
/* ハイハイレース（乳児期）：名札だけ残す */
#game[data-ph=race] :is(#hudBtns,#hdNou,#hdKo,#hdFuki,#setBtn){display:none}
body.ikisaki #game :is(#hdKo,#hdFuki,#hdNou,#setBtn,#hudBtns){visibility:hidden}
#game :is(.win,.swin){z-index:17;top:calc(86 * var(--u));bottom:calc(14 * var(--u));border-color:#e6d6c4;color:var(--ink)}
#wSet #mapBar{flex-wrap:wrap;margin:0 0 14px}
/* 縦長（スマホ） */
@media (max-aspect-ratio:1/1){
#game{--u:clamp(.72px,min(100vw / 390,100dvh / 700),1.7px)}
#game #hudTurn{min-height:calc(64 * var(--u));max-width:calc(100% - 84 * var(--u));gap:calc(8 * var(--u));padding-right:calc(18 * var(--u))} #game #hdKao{--d:calc(54 * var(--u))} #game #turnName{font-size:calc(17 * var(--u))} #game #hdGoal,#game #turnSub{font-size:calc(12 * var(--u))} #game #setBtn{width:calc(54 * var(--u));height:calc(54 * var(--u))}
#game #hdNou{left:calc(50% - 185 * var(--u));width:calc(370 * var(--u));top:auto;bottom:calc(146 * var(--u));height:calc(54 * var(--u));z-index:12} #hdNou span{font-size:calc(12 * var(--u))} #hdNou b{font-size:calc(20 * var(--u))} #game.me #hdNou{display:none}
#game #hudBtns{left:0;width:100%;border-radius:calc(24 * var(--u)) calc(24 * var(--u)) 0 0} #hudBtns .side{width:calc(122 * var(--u))} #hudBtns #cardBtn{left:calc(50% - 190 * var(--u))} #game #hudBtns #menuBtn{right:calc(50% - 190 * var(--u))} .maruG{width:calc(128 * var(--u));height:calc(128 * var(--u));margin-left:calc(-64 * var(--u));bottom:calc(10 * var(--u));font-size:calc(18 * var(--u))} .maruG img{height:calc(58 * var(--u))} #rollBtn:disabled{font-size:calc(15 * var(--u))} #rollBtn .kaoG{--d:calc(58 * var(--u))}
#hdKo{transform:translate(calc(-46 * var(--u)),calc(374 * var(--u))) scale(.38) translate(calc(var(--kx,0) * var(--u)),calc(var(--ky,0) * var(--u))) scale(var(--ks,1))} #hdFuki{left:calc(150 * var(--u));bottom:calc(214 * var(--u));font-size:calc(14 * var(--u))}
#mpG{--mw:calc(362 * var(--u));--mh:min(calc(362 * var(--u)),calc(100dvh - 432 * var(--u)));left:calc(50% - 181 * var(--u));top:calc(84 * var(--u));border-width:calc(6 * var(--u));border-radius:calc(24 * var(--u))} #mpG .koma{--d:calc(36 * var(--u))} #mpG .koma.ima{--d:calc(48 * var(--u))}
#game #menu .mi{width:calc(114 * var(--u));height:calc(84 * var(--u));left:calc(50% + (var(--c3) * 124 - 181) * var(--u));top:calc((97 + var(--r3) * 96) * var(--u) + min(362 * var(--u),100dvh - 432 * var(--u)));border-radius:calc(16 * var(--u))} #menu .mi>img{height:calc(42 * var(--u))} #menu .mi .san{height:calc(44 * var(--u))} #menu .mi .san .kaoG{--d:calc(30 * var(--u))} #menu .mi b{font-size:calc(13.5 * var(--u))} #menu .mi small{font-size:calc(11.5 * var(--u))}
#game.me #hdKo{transform:translate(calc(50vw - 239 * var(--u)),calc(548 * var(--u))) scale(.36) translate(calc(var(--kx,0) * var(--u)),calc(var(--ky,0) * var(--u))) scale(var(--ks,1))} #game.me #hdFuki{display:none} #menu .maruG{width:calc(118 * var(--u));height:calc(118 * var(--u));margin-left:calc(-59 * var(--u))}
#game[data-ph=slot]:not(.me) :is(#hdKo,#hdNou){display:none}
#game #last{top:calc(86 * var(--u))} #game.ari #last{top:calc(100 * var(--u))} #game :is(.win,.swin){top:calc(80 * var(--u))}
}
/* 横長で低い（スマホの横向き）：メニューは地図とボタンだけ */
@media (max-height:520px) and (min-aspect-ratio:1/1){
#game{--u:clamp(.62px,min(100vw / 900,100dvh / 520),1px)}
#game #hdNou{left:auto;right:calc(12 * var(--u) + 52px);width:calc(430 * var(--u))} #game #hudTurn{max-width:calc(100% - 520 * var(--u) - 50px)}
#hdKo{transform:translate(calc(-14 * var(--u)),calc(452 * var(--u))) scale(.42) translate(calc(var(--kx,0) * var(--u)),calc(var(--ky,0) * var(--u))) scale(var(--ks,1))} #hdFuki{left:calc(210 * var(--u));bottom:calc(140 * var(--u))}
.maruG{width:calc(126 * var(--u));height:calc(126 * var(--u));margin-left:calc(-63 * var(--u))} .maruG img{height:calc(54 * var(--u))}
#mpG{--mh:calc(100dvh - 104 * var(--u));--mw:calc(100dvh - 60 * var(--u));left:calc(50% - 430 * var(--u));top:calc(90 * var(--u))}
#game #menu .mi{left:calc(50% + (var(--c3) * 134 + 38) * var(--u));top:calc((94 + var(--r3) * 134) * var(--u));width:calc(122 * var(--u));height:calc(118 * var(--u))} #menu .mi>img{height:calc(54 * var(--u))} #menu .mi .san{height:calc(56 * var(--u))}
#menu .maruG{left:calc(50% + 233 * var(--u));bottom:calc(16 * var(--u))} #game.me :is(#hdKo,#hdFuki){display:none}
}
@media (max-width:1000px){#game[data-ph=slot]:not(.me) #hdKo{display:none}}
@media (prefers-reduced-motion:reduce){#rollBtn::before,#hdKo.kawaru{animation:none!important} #hdKo,#mpG,#menu .mi,#hudBtns{transition:none!important}}
</style>`);

// ks・kx・ky：立ち絵を、絵の中で寄せる倍率とずらし（絵の高さ＝1000 の目盛り）。2026-12-30「小学期の立ち絵だけ、お尻辺りから上の画像になっているので、他の期間同様に腰から上に」→ 小学期だけ board_shou.html で指定（絵は同じ枠でも体が小さく描いてあるため）
const gEl = id => document.getElementById(id);
const gFuku = k => MENU_G.fuku(k);
// 病気の間の、辛い表情の絵（2026-12-29「表示してる立ち絵を辛い表情に変えて欲しい」）。ko_…_byou・kao_…_byou がある子だけ。無い子は、いつもの絵のまま。作り方は dougu/tsurai_utsusu.js
const BYOU_E = ['genki', 'ojou', 'shusai', 'gal', 'art', 'wanpaku'].flatMap(n => [n, n + '_shiritsu', 'shou_' + n, ...[1, 2, 3, 4].map(j => `chuus_${n}_${j}`)]);   // 幼児（公立・私立）・小学生・中学生（1P〜4P）の全員（2026-12-29「残り17枚を描いて」）。乳児は病気にならない
const gByo = k => !!window.KIN && KIN.shirushi(k).some(a => a[2] && a[2].byo), gE = k => gFuku(k) + (!BYOU_E.includes(gFuku(k)) ? '' : gByo(k) ? '_byou' : gHyo && gHyo.k === k ? '_' + gHyo.h : '');   // gByo：左上の菌が赤くなるのと同じ時に、顔も変わる
// 止まったマスの内容で変わる表情（2026-12-30「病気になった時と同様に、止まったマス目の内容によって、表情を変えて欲しい」「OK、入れて」）。絵は ko_…_<表情>・kao_…_<表情>（yorokobi 大よろこび・shonbori しょんぼり・kyoton きょとん・yaruki やる気。BYOU_E と同じ子にある。作り方は dougu/hyoujou_utsusu.mjs）
//   盤から hyoujou('yaruki') のように呼ぶ。今の番の子だけに付き、次の番の頭（スロットを回す前）で、いつもの笑顔に戻る（hudG の中）。病気の間は、辛い顔が優先
//   晴れ＝大よろこび／雨＝しょんぼり／曇り＝きょとん → 上がれば大よろこび・下がればしょんぼり／対決＝やる気 → 1〜2 着 大よろこび・3〜4 着 しょんぼり／みんなで・ゴール＝大よろこび／踏切・信号で止められた＝きょとん
let gHyo = null; const HYO_T = { hare: 'yorokobi', ame: 'shonbori', kumori: 'kyoton' }, HYO_MODOSU = ['roll', 'michi', 'henshin', 'shiki', 'end'], gHyoYonda = new Map();
function hyoujou(h) { const k = S.kids && S.kids[S.turn]; gHyo = h && k ? { k, h, ba: S.phase } : null; hudG(); }   // ba：付けた時の場面。そこから一度ほかの場面へ移った後で、番の頭の場面（HYO_MODOSU）に来たら戻す
const hyoujouTenki = t => hyoujou(HYO_T[t]);                                                    // 天気のマスに止まった時
const hyoujouKekka = d => { const v = d && typeof d === 'object' ? Object.values(d).reduce((a, x) => a + x, 0) : d; if (v) hyoujou(v > 0 ? 'yorokobi' : 'shonbori'); };   // 能力が上がったか下がったか（数か、{ 能力: 数 }）
const hyoujouJuni = L => { const a = (L || []).find(x => x.i === S.turn); if (a) hyoujou(a.juni <= 2 ? 'yorokobi' : 'shonbori'); };   // 対決の順位（止まった子）
const kaoG = k => `<span class="kaoG" style="--iro:${k.color}"><img src="menu_e/kao_${gE(k)}.webp" alt="">${MENU_G.kaoJi ? `<i class="pn">${MENU_G.kaoJi(k)}</i>` : ''}</span>`;
const gIre = (id, h) => { const e = gEl(id); if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } };   // 変わった時だけ入れ替える（押している途中で、ボタンの中身が作り直されないように）
let gKo = '', gLogMita = -1, gYomi = null;
// 名札・能力・娘・ボタン・メニューの中身を、今の番の子に合わせる
function hudG() {
  if (!S.kids || !S.kids.length || !S.kids[S.turn]) return;
  const k = S.kids[S.turn], g = gEl('game'), ph = !S.phase || S.phase === 'shoukai' || S.phase === 'setup' ? 'shiki' : S.phase, me = g.classList.contains('me'), ban = ph !== 'shiki' && ph !== 'end' && ph !== 'race';
  if (gHyo && gHyo.ba !== null && S.phase !== gHyo.ba) gHyo.ba = null;
  if (gHyo && (gHyo.k !== k || gHyo.ba === null && HYO_MODOSU.includes(ph))) gHyo = null;   // 番が変わった・次の番が始まった：いつもの笑顔に戻す
  if (BYOU_E.includes(gFuku(k)) && !gHyoYonda.has(gFuku(k))) gHyoYonda.set(gFuku(k), ['ko_', 'kao_'].flatMap(t => ['yorokobi', 'shonbori', 'kyoton', 'yaruki'].map(h => { const i = new Image(); i.src = `menu_e/${t}${gFuku(k)}_${h}.webp`; return i; })));   // 今の番の子の表情を、先に読んでおく（絵は持ったままにする：手放すと、切り替えの瞬間に空になる事があった）
  if (!gYomi) gYomi = S.kids.flatMap(o => ['ko_', 'kao_'].flatMap(t => ['', ...(window.KIN && BYOU_E.includes(gFuku(o)) ? ['_byou'] : [])].map(b => { const i = new Image(); i.src = `menu_e/${t}${gFuku(o)}${b}.webp`; return i; })));   // 番が変わった時にすぐ出るように、先に読んでおく
  for (const [n, v] of [['--machi', `url(${MENU_G.machi})`], ['--mk', MENU_G.mk], ['--my', MENU_G.my], ['--mi', MENU_G.mi], ['--mb', MENU_G.mb], ['--ks', MENU_G.ks], ['--kx', MENU_G.kx], ['--ky', MENU_G.ky]]) if (g.style.getPropertyValue(n) !== String(v)) g.style.setProperty(n, v);
  g.classList.toggle('ichi', typeof mapView !== 'undefined' && mapView === 'list');
  g.dataset.ph = ph; g.classList.toggle('kara', !gEl('turnName').textContent);
  gIre('hdKao', ban ? kaoG(k) : '');
  gEl('hdGoal').textContent = ban ? `${k.goal ? 'ゴールしました' : MENU_G.goalJi(k)}・${fmtMoney(k.money)}` : '';
  if (gEl('hdShirushi')) { const h = ban && MENU_G.shirushi ? MENU_G.shirushi(k) : ''; gIre('hdShirushi', h); g.classList.toggle('ari', !!h); }
  gIre('hdNou', STATS.map(s => { const c = (S.chg || {})[S.turn + s]; return `<span class="${c > 0 ? 'u' : c < 0 ? 'd' : ''}">${s}<b>${k.stats[s]}${c ? `<em>${c > 0 ? '+' : '−'}${Math.abs(c)}</em>` : ''}</b></span>`; }).join(''));
  const ko = gEl('hdKo'), src = `menu_e/ko_${gE(k)}.webp`;
  if (gKo !== src + S.turn) { gKo = src + S.turn; ko.src = src; ko.classList.remove('kawaru'); void ko.offsetWidth; ko.classList.add('kawaru'); }
  gEl('hdFuki').textContent = me ? MENU_G.minnaJi : ph === 'roll' && !gByo(k) ? MENU_G.serifu[k.genre] || '' : '';   // 病気の間は、元気なひと言を出さない
  gIre('rollBtn', ph === 'move' ? `<u>${S.dice}</u>マス` : ph === 'roll' && !k.cpu ? '<img src="menu_e/i_coin.webp" alt="">スロットを<br>回す' : `${kaoG(k)}${k.name}<br>の番`);
  // 地図：同じマスに居る子は、横へ少しずらす
  gIre('mpKo', S.kids.map((o, i) => { const b = MENU_G.tokoro(o), n = S.kids.filter(x => MENU_G.kagi(x) === MENU_G.kagi(o)), j = n.indexOf(o) - (n.length - 1) / 2;
    return `<button class="koma${i === S.turn && ban ? ' ima' : ''}" data-i="${i}" aria-label="${o.name}ちゃんのステータス" style="left:${b[0] * 100 + j * 8}%;top:${b[1] * 100}%">${kaoG(o)}</button>`; }).join(''));
  const top = STATS.reduce((a, s) => k.stats[s] > k.stats[a] ? s : a);
  gEl('miStat').textContent = `${top}がいちばん`; gEl('miMinna').textContent = `${k.name}は ${1 + S.kids.filter(o => MENU_G.nokori(o) < MENU_G.nokori(k)).length} 番目`;
  gIre('miKao', S.kids.filter(o => o !== k).map(kaoG).join(''));
  if (gLogMita < 0) gLogMita = S.log.length; if (gEl('wLog').classList.contains('on')) gLogMita = S.log.length;
  const atara = Math.max(0, S.log.length - gLogMita); gEl('miLogN').textContent = atara || ''; gEl('miLog').textContent = atara ? `新しい出来事 ${atara}` : 'これまでの出来事';
  const ichi = typeof mapView !== 'undefined' && mapView === 'list' && !!window.MAP3D; gEl('miIchi').textContent = ichi ? '街を見る' : 'マスの一覧'; gEl('miIchi2').textContent = ichi ? '3D の街にもどる' : '晴れ・雨など';
}
function menuG(on) { gEl('menu').classList.toggle('on', on); gEl('game').classList.toggle('me', on); gEl('menuBtn').setAttribute('aria-expanded', String(on)); hudG(); }

// ---- スロットの「ここを押して！」（2026-12-26「スロットを知らない人の為にストップボタンを「此処を押せ」的な演出を入れて欲しい。」）----
//   次に止めるボタン（まだ回っている中で一番左。スペースキーと同じ）を光の輪で目立たせ、指の絵と「ここを押して！」の札で押す所を教える。止める順番は、今までどおり自由。
//   指と札は、その子の初めの 2 回（1 つの通しの中で数える）はすぐ出す。慣れた後は邪魔になるので、2.5 秒押さない時だけ出す。輪は毎回。CPU の番と、押し終わった後は出さない（回数・秒は Claude の仮）
//   札は、リールの下の段（通り過ぎた絵柄）にだけかぶる。まん中の段と、これから来る上の段は隠さない。4 つの盤の slMark から slOse() を呼ぶ
document.head.insertAdjacentHTML('beforeend', `<style>
#slMachine .slStop.tsugi{animation:osuB 1s ease-in-out infinite} @keyframes osuB{50%{filter:brightness(1.18) saturate(1.25)}}
#slMachine .slStop.tsugi::after{content:"";position:absolute;inset:-4%;border-radius:50%;border:calc(var(--sw) * .009) solid #ff8a1f;animation:osuW 1s ease-out infinite;pointer-events:none} @keyframes osuW{from{transform:none;opacity:1}to{transform:scale(1.45);opacity:0}}
#slOse{position:absolute;left:0;top:0;width:0;height:100%;z-index:3;pointer-events:none;transition:left .18s ease-out} #slOse[hidden]{display:none}
#slOse b{position:absolute;bottom:29.5%;left:0;transform:translateX(-50%);white-space:nowrap;padding:.22em .7em;border-radius:99px;background:#ff7a1a;color:#fff;font-weight:800;font-size:max(12px,calc(var(--sw) * .036));line-height:1.35;box-shadow:0 0 0 2px #fff,0 2px 6px rgba(80,40,10,.4);animation:osuF 1s ease-in-out infinite}
#slOse b::after{content:"";position:absolute;left:50%;top:calc(100% - 1px);margin-left:-.4em;border:.4em solid transparent;border-top-color:#ff7a1a;border-bottom:0}
#slOse svg{position:absolute;left:calc(var(--sw) * -.022);top:78.5%;width:calc(var(--sw) * .1);height:auto;filter:drop-shadow(0 2px 3px rgba(60,30,10,.45));animation:osuT 1s ease-in-out infinite}
@keyframes osuT{0%,100%{transform:translate(18%,20%) rotate(-14deg)}45%,60%{transform:rotate(-14deg)}} @keyframes osuF{50%{transform:translate(-50%,-8%)}}
@media (prefers-reduced-motion:reduce){#slOse :is(b,svg),#slMachine .slStop.tsugi,#slMachine .slStop.tsugi::after{animation:none}}
</style>`);
let oseT = 0, oseMae = null;                           // oseMae：数え終わった回（1 回に 1 度だけ数える）
function slOse() {
  const B = [...document.querySelectorAll('#slMachine .slStop')], cpu = S.kids[S.turn].cpu, n = cpu ? -1 : B.findIndex(b => !b.classList.contains('off'));
  B.forEach((b, i) => b.classList.toggle('tsugi', i === n)); clearTimeout(oseT);
  let e = document.getElementById('slOse');
  if (!e) { e = document.createElement('div'); e.id = 'slOse'; e.hidden = true; e.setAttribute('aria-hidden', 'true');
    e.innerHTML = '<b>ここを押して！</b><svg viewBox="0 0 64 84"><path d="M22 6c5 0 8 3.500 8 8v22c1.500-2 4-3 6.500-2.500 3 .5 4.700 2.300 5.300 4.500 1.700-1.300 4-1.600 6-.8 2.600 1 3.900 3 4.200 5.300 4.500-1.200 9 1.500 9 7V58c0 8-3 13-6 17v6H25v-6C18 69 10 60 5 52c-2.500-4-1-8 2.500-9.300 2.700-1 5 .1 6.500 2.300V14c0-4.500 3-8 8-8z" fill="#fff5e9" stroke="#6b4226" stroke-width="3.500" stroke-linejoin="round"/><path d="M30 36v13M42 39v11M52.200 43v9" fill="none" stroke="#6b4226" stroke-width="3" stroke-linecap="round"/><path d="M23 73h34v9H23z" fill="#ff9d4d" stroke="#6b4226" stroke-width="3.500" stroke-linejoin="round"/></svg>';
    document.getElementById('slMachine').append(e); }
  if (n < 0) { e.hidden = true; if (cpu || B.every(b => b.classList.contains('off'))) oseMae = null; return; }
  e.style.left = [26.2, 50.1, 74][n] + '%';
  if (oseMae === null) { const key = 'sugoroku_ose'; let k = {}; try { k = JSON.parse(sessionStorage.getItem(key)) || {}; } catch (x) { /* 覚えられない時は、毎回すぐ出す */ }
    const na = S.turn + S.kids[S.turn].name; k[na] = (k[na] || 0) + 1; oseMae = k[na]; try { sessionStorage.setItem(key, JSON.stringify(k)); } catch (x) { /* 同じ */ } }
  if (oseMae <= 2) e.hidden = false; else { e.hidden = true; oseT = setTimeout(() => { e.hidden = false; }, 2500); }
}
