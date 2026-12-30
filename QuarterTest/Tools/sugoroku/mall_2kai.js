// モールの 2 階（下図）。2026-12-30「こんな感じで２階の歩くスペースを開けた状態で、２階部分の作成を」
// 床の上の場所は u（手前のふちに沿って 0〜1）・v（奥行き 0〜1）・h（高さ、画素）で決める。店の前の線 v=TV より手前と、左の端 u<TU は通路
window.kai2=(o,lay)=>{
// 「一階の床と平行でない部分を修正し」（12/30）：mall_heikou.html では window.MALL で、1 階の床と同じ向きの F・U・V を渡す。無い時は前のまま
const G0=window.MALL||{},F=G0.F||[353,459],U=G0.U||[1098,-261],V=G0.V||[-273,-92],KU=G0.U?U[1]/U[0]:-.2377,KV=G0.V?V[1]/V[0]:.337,TV=.42,TU=.13,H=160,AK=122,LN='#5b4636';   // H：階の高さ、AK：店の入り口の高さ（上は看板）
let Z=0;   // 階の床の高さ（3 階を描く間だけ H+6）
// 「ゲーセンの横の壁要らない。ゲーセンも大き目で」（12/30）：GE＝ゲームセンターの右の端、GV＝奥の壁。ほかの 3 店は幅を US 倍にして右へ詰める（tsume）。前の版：dougu/_bak_1230_mall/mall_2kai_7_gesen_mae.js
const US=.873,GE=.502,GV=1.5;let un=1;const tsume=f=>{un=US;f();un=1;};
const W0=.28,p=(u,v,h=0)=>[F[0]+(1-(1-u)*un)*U[0]+v*V[0],F[1]+(1-(1-u)*un)*U[1]+v*V[1]-h-Z],J=L=>L.map(q=>q.map(n=>n.toFixed(1)).join()).join(' ');
const P=(L,f,w=.9,e='')=>o.push(`<polygon points="${J(L)}" fill="${f}" stroke="${w?LN:'none'}" stroke-width="${w}" stroke-linejoin="round" ${e}/>`);
const mae=(u0,u1,v,h0,h1,f,w)=>P([p(u0,v,h0),p(u1,v,h0),p(u1,v,h1),p(u0,v,h1)],f,w),yoko=(u,v0,v1,h0,h1,f,w)=>P([p(u,v0,h0),p(u,v1,h0),p(u,v1,h1),p(u,v0,h1)],f,w),ue=(u0,u1,v0,v1,h,f,w)=>P([p(u0,v0,h),p(u1,v0,h),p(u1,v1,h),p(u0,v1,h)],f,w);
const hako=(u0,u1,v0,v1,h0,h1,a,b,c,w=.8)=>{yoko(u0,v0,v1,h0,h1,c,w);mae(u0,u1,v0,h0,h1,b,w);ue(u0,u1,v0,v1,h1,a,w);};   // a 上・b 前・c 左の横
const men=(u,v,h,s)=>{const q=p(u,v,h);o.push(`<g transform="matrix(1 ${KU} 0 1 ${q[0].toFixed(1)} ${q[1].toFixed(1)})">${s}</g>`)};   // 前向きの面に絵を貼る
const migi=(u,v,h,s)=>{const q=p(u,v,h);o.push(`<g transform="matrix(1 ${KV} 0 1 ${q[0].toFixed(1)} ${q[1].toFixed(1)})">${s}</g>`)};   // 店の右の壁（この角度でいちばんよく見える）に絵を貼る
const migitana=(u,v0,v1,h,dan,iro,c1,c2)=>{hako(u-.018,u,v0,v1,0,h,c1,c2,c1);for(let i=0;i<dan;i++){const a=4+i*(h-6)/dan,b=a+(h-6)/dan-4;yoko(u-.018,v0+.012,v1-.012,a,b,'#f6e8d0',.4);const n=Math.round((v1-v0)/.036);for(let k=0;k<n;k++){const d=(v1-v0-.03)/n,x=v0+.015+k*d;yoko(u-.018,x,x+d*.8,a+.5,a+(b-a)*(.6+.3*((k*7+i*3)%5)/5),iro[(k*3+i*5+(k>>2))%iro.length],.35);}}};
const kage=(u0,u1,v0,v1)=>P([p(u0,v0),p(u1,v0),p(u1,v1),p(u0,v1)],'rgba(90,55,25,.16)',0);
const ki=(u,v,s=1)=>{const q=p(u,v);o.push(`<g transform="translate(${q[0].toFixed(1)} ${q[1].toFixed(1)}) scale(${s})" stroke="${LN}" stroke-width=".9"><ellipse cx="0" cy="0" rx="17" ry="6" fill="rgba(90,55,25,.18)" stroke="none"/><path d="M-10 -21L10 -21L8 0Q0 4 -8 0Z" fill="#ddd3c8"/><ellipse cx="0" cy="-21" rx="10" ry="3.2" fill="#5d4330"/><path d="M-1.5 -21L-1 -38L1.5 -38L2 -21Z" fill="#7c5a3b"/><path d="M0 -76C7 -74 12 -64 15 -54C20 -46 17 -36 10 -34C4 -30 -5 -30 -10 -34C-18 -36 -20 -46 -15 -54C-12 -64 -7 -74 0 -76Z" fill="#6da443"/><path d="M-3 -70C3 -66 6 -60 4 -54M-10 -52C-5 -56 2 -54 5 -47M-8 -40C-2 -45 6 -43 10 -39" fill="none" stroke="#95c763" stroke-width="3" stroke-linecap="round"/></g>`)};
// 「大抵、背もたれは無い。クッションのありそうなものに」（12/30）
const benchi=(u,v,c)=>{const a=.074,b=.1,[c1,c2,c3,c4]=c;kage(u-.004,u+a+.008,v-.03,v+b);hako(u+.004,u+a-.004,v+.01,v+b-.01,0,8,'#4b4f55','#3e4247','#33363b',.6);
const q=(x,y,h)=>p(x,y,h),m=(L,f)=>o.push(`<path d="${L}" fill="${f}" stroke="${LN}" stroke-width=".9" stroke-linejoin="round"/>`),s=n=>n.map(k=>k.toFixed(1)).join(' ');
for(const [x0,x1] of [[u+a/2,u+a],[u,u+a/2]]){const A=q(x0,v+b,8),B=q(x0,v,8),D=q(x1,v,8),E=q(x1,v+b,8),up=k=>[k[0],k[1]-15],A2=up(A),B2=up(B),D2=up(D),E2=up(E),mid=(i,j,dx,dy)=>[(i[0]+j[0])/2+dx,(i[1]+j[1])/2+dy];
m(`M${s(A)}L${s(B)}Q${s(mid(B,B2,1.5,0))} ${s(B2)}L${s(A2)}Q${s(mid(A,A2,-2.5,0))} ${s(A)}Z`,c3);m(`M${s(B)}L${s(D)}Q${s(mid(D,D2,2.5,0))} ${s(D2)}L${s(B2)}Q${s(mid(B,B2,1.5,0))} ${s(B)}Z`,c2);
m(`M${s(A2)}Q${s(mid(A2,B2,0,-1.5))} ${s(B2)}Q${s(mid(B2,D2,0,-1.5))} ${s(D2)}Q${s(mid(D2,E2,0,-3))} ${s(E2)}Q${s(mid(E2,A2,0,-3))} ${s(A2)}Z`,c1);
const c0=mid(A2,D2,0,-1);o.push(`<path d="M${s(mid(A2,B2,6,0))}Q${s(mid(A2,D2,0,-6))} ${s(mid(E2,D2,-6,-1))}" fill="none" stroke="${c4}" stroke-width="2.6" stroke-linecap="round" opacity=".7"/><ellipse cx="${c0[0].toFixed(1)}" cy="${c0[1].toFixed(1)}" rx="2.2" ry="1.2" fill="${c3}"/>`);}};

// 店：[u0,u1,名前,看板の色,文字の色,奥の壁,床,中身]
const tana=(u0,u1,v0,v1,h,dan,iro,ki1='#c99a68',ki2='#ab7b4b')=>{hako(u0,u1,v0,v1,0,h,ki1,'#8a6340',ki2);for(let i=0;i<dan;i++){const a=4+i*(h-6)/dan,b=a+(h-6)/dan-4;mae(u0+.003,u1-.003,v0,a,b,'#f3e2c8',.4);const n=Math.round((u1-u0)/.0085);for(let k=0;k<n;k++){const x=u0+.004+k*(u1-u0-.008)/n;mae(x,x+(u1-u0-.008)/n*.82,v0,a+.5,a+(b-a)*(.62+.3*((k*7+i*3)%5)/5),iro[(k*3+i*5+(k>>2))%iro.length],.35);}}};
const M=[];
// 「ゲームセンターをそんな感じで作るなよ」（12/30）：前の版（紺の壁・豆電球）は dougu/_bak_1230_mall/mall_2kai_1.js。白くて明るい、前が全部開いた店にし、クレーンゲームを通路ごとに奥へ並べる
const nui=(q,c,r=4.6)=>o.push(`<g transform="translate(${q[0].toFixed(1)} ${q[1].toFixed(1)})" fill="${c}" stroke="${LN}" stroke-width=".5"><circle cx="${-r*.7}" cy="${-r*.75}" r="${r*.42}"/><circle cx="${r*.7}" cy="${-r*.75}" r="${r*.42}"/><circle r="${r}"/><g fill="#3a2c24" stroke="none"><circle cx="${-r*.35}" cy="${-r*.1}" r=".7"/><circle cx="${r*.35}" cy="${-r*.1}" r=".7"/><ellipse cy="${r*.3}" rx="1" ry=".7"/></g></g>`);
const kure=(u,v,c,cd,k)=>{const u1=u+.04,v1=v+.128;hako(u,u1,v,v1,0,34,'#ffffff','#eceef1','#f7f8fa',.7);yoko(u,v+.008,v1-.008,3,9,c,0);mae(u+.003,u1-.003,v,3,9,cd,0);
yoko(u,v+.012,v+.05,12,25,'#4b5058',.5);                                       // 景品の取り出し口
hako(u-.007,u,v+.056,v1-.01,26,31,'#ffffff',cd,c,.6);{const a=p(u-.0035,v+.08,32),b=p(u-.0035,v+.1,32);o.push(`<circle cx="${a[0]}" cy="${a[1]}" r="1.7" fill="#e84a5f"/><circle cx="${b[0]}" cy="${b[1]}" r="1.7" fill="#3f8fd8"/>`);}   // 操作の台
P([p(u1,v,34),p(u1,v1,34),p(u1,v1,88),p(u1,v,88)],'#fdf6e6',.5);mae(u,u1,v1,34,88,'#fff9ec',.5);
for(let i=0;i<8;i++)nui(p(u+.008+(i%2)*.014+(i>>2)*.003,v1-.02-(i>>1)*.028,39+(i%2)*3+(i%3)),['#e9b98a','#fff','#f4a9bd','#a9cfe8','#f6dc8a','#c9b2e0'][(i+k)%6]);
{const a=p(u+.02,v+.064,86);o.push(`<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}v13m-7 9l1.5 -7l5.5 -2l5.5 2l1.5 7" fill="none" stroke="#7b858d" stroke-width="1.5"/>`);}
yoko(u,v,v1,34,88,'rgba(222,240,246,.28)',.8);mae(u,u1,v,34,88,'rgba(214,234,242,.34)',.8);P([p(u,v+.1,88),p(u,v+.08,88),p(u,v+.05,34),p(u,v+.07,34)],'rgba(255,255,255,.45)',0);
hako(u,u1,v,v1,88,102,'#ffffff',cd,c,.7);yoko(u,v+.014,v1-.014,92,98,'#fffdf2',0);};
M.push([TU,GE,'ゲームセンター','#ffffff','#ffffff','#f3ece2','#e9e4dc',()=>{
 for(let i=0;i<9;i++)P([p(TU+.02+i*.042,TV),p(TU+.028+i*.042,TV),p(TU+.028+i*.042,GV),p(TU+.02+i*.042,GV)],i%2?'#cfe3ea':'#f3d3d8',0);   // 床の細い帯
 yoko(GE,TV,GV,60,70,'#f29ab0',0);yoko(GE,TV,GV,72,76,'#7fc4dc',0);mae(TU,GE,GV,60,70,'#f29ab0',0);mae(TU,GE,GV,72,76,'#7fc4dc',0);
 // 右の壁ぎわ：写真シールの機械
 for(const v of [1.03,.79,.55]){hako(.456,.498,v,v+.2,0,100,'#ffffff','#f1edf4','#fbf8fc',.7);yoko(.456,v+.012,v+.1,6,82,'#f7bfd0',.6);for(let i=1;i<5;i++)yoko(.456,v+.012+i*.0176,v+.014+i*.0176,6,82,'#e79db5',0);yoko(.456,v+.112,v+.188,30,82,'#d9eef6',.6);nui(p(.456,v+.15,56),'#fff',7);yoko(.456,v+.01,v+.19,86,96,'#ef7f9f',.5);}
 // 左の奥：太鼓のゲーム
 hako(.15,.215,1.38,1.48,0,104,'#ffffff','#e4574c','#c9433a',.7);mae(.156,.209,1.38,52,92,'#bfe6f2',.6);mae(.16,.205,1.38,80,88,'#fff',0);for(const u of [.166,.199]){const q=p(u,1.33,34),g=p(u,1.33);o.push(`<path d="M${q[0]} ${q[1]}V${g[1]}" stroke="#4b5058" stroke-width="4"/><ellipse cx="${q[0]}" cy="${q[1]+5}" rx="13" ry="8" fill="#c9433a" stroke="${LN}" stroke-width=".8"/><ellipse cx="${q[0]}" cy="${q[1]}" rx="13" ry="7" fill="#fff6df" stroke="${LN}" stroke-width=".8"/>`);}
 // クレーンゲーム：背中合わせにせず、左向きに 4 列
 [[.378,'#8fce8a','#5fa35c',6],[.300,'#74bfe0','#4f9dc2',5],[.222,'#f3a24e','#d18236',4]].forEach(([u,c,d,n],r)=>{kage(u-.012,u+.044,.47,.46+n*.155);for(let i=n-1;i>=0;i--)kure(u,.48+i*.155,c,d,r*2+i);});
 // 左の手前：円盤を打ち合う台（低いので奥が見える）とクレーンゲーム
 kage(.142,.202,1.0,1.28);hako(.146,.196,1.02,1.26,0,24,'#4f9dc2','#f7f8fa','#eceef1',.8);P([p(.15,1.035,24.5),p(.192,1.035,24.5),p(.192,1.245,24.5),p(.15,1.245,24.5)],'#e9f6fb',.6);o.push(`<path d="M${p(.15,1.14,24.5)}L${p(.192,1.14,24.5)}" stroke="#e4574c" stroke-width="1.500"/>`);for(const [u,v,k] of [[.168,1.07,'#e4574c'],[.176,1.2,'#3f8fd8'],[.172,1.12,'#f2b233']]){const q=p(u,v,26);o.push(`<ellipse cx="${q[0]}" cy="${q[1]}" rx="4.500" ry="2.200" fill="${k}" stroke="${LN}" stroke-width=".6"/>`);}
 kage(.13,.186,.47,.93);for(const [i,v] of [.79,.635,.48].entries())kure(.142,v,'#ef7f9f','#cf5f80',4+i);
}]);
const gita=(u,v,h,c,g=men)=>g(u,v,h,`<path d="M-1.3 -44H1.3V-18H-1.3Z" fill="#6b4425" stroke="${LN}" stroke-width=".5"/><path d="M-2.4 -51H2.4L1.8 -44H-1.8Z" fill="#3b2818"/><path d="M0 -21C6 -22 7 -15 5 -11C10 -7 8 2 0 2C-8 2 -10 -7 -5 -11C-7 -15 -6 -22 0 -21Z" fill="${c}" stroke="${LN}" stroke-width=".8"/><circle cy="-9" r="2.4" fill="#3b2818"/>`);
M.push([.46,.63,'楽器','#7a2f2a','#ffe9c4','#ecd2a8','#d9b688',()=>{
 for(let i=0;i<6;i++)gita(.63,.93-i*.082,66,['#d98a3c','#b3392f','#e7c45c','#3f6fa8','#c26b2e','#2f2f35'][i],migi);
 for(let i=0;i<6;i++)gita(.63,.93-i*.082,10,['#8c4a22','#e7b45c','#c94b3c','#d98a3c','#49505a','#e3a04a'][i],migi);
 for(let i=0;i<8;i++)gita(.485+i*.0195,.985,64,['#d98a3c','#b3392f','#e7c45c','#3f6fa8','#c26b2e','#2f2f35','#d98a3c','#7fae5a'][i]);
 for(let i=0;i<7;i++)gita(.49+i*.0195,.985,12,['#8c4a22','#e7b45c','#c94b3c','#d98a3c','#49505a','#e3a04a','#8c4a22'][i]);
 // ドラム・電子ピアノ・譜面の棚
 {const d=(u,v,h,rx,hh,c)=>{const q=p(u,v,h);o.push(`<g transform="translate(${q[0].toFixed(1)} ${q[1].toFixed(1)})" stroke="${LN}" stroke-width=".8"><path d="M${-rx} ${-hh}V0A${rx} ${rx*.38} 0 0 0 ${rx} 0V${-hh}" fill="${c}"/><ellipse cy="${-hh}" rx="${rx}" ry="${rx*.38}" fill="#fbf6ec"/></g>`)};d(.60,.68,30,9,10,'#c9333a');d(.575,.68,30,9,10,'#c9333a');d(.605,.60,0,12,24,'#c9333a');d(.572,.60,0,10,20,'#c9333a');
 men(.587,.6,0,`<circle cy="-15" r="15" fill="#c9333a" stroke="${LN}"/><circle cy="-15" r="12" fill="#fbf6ec" stroke="${LN}" stroke-width=".6"/>`);for(const u of [.563,.618]){const q=p(u,.64,58);o.push(`<path d="M${q}v52" stroke="#8b939a" stroke-width="1.5"/><ellipse cx="${q[0]}" cy="${q[1]}" rx="11" ry="3.4" fill="#e7c14d" stroke="${LN}" stroke-width=".7"/>`);}}
 kage(.475,.535,.5,.6);hako(.48,.53,.52,.6,0,30,'#3a3a40','#2c2c31','#222');hako(.478,.532,.5,.6,30,37,'#2f2f34','#1f1f23','#1a1a1d');P([p(.482,.505,37.5),p(.528,.505,37.5),p(.528,.55,37.5),p(.482,.55,37.5)],'#fff',.5);for(let i=1;i<14;i++){const u=.482+i*.0033;P([p(u,.525,38),p(u+.0014,.525,38),p(u+.0014,.55,38),p(u,.55,38)],'#222',0);}
}]);
M.push([.64,.81,'スポーツ','#1f6fae','#ffffff','#dbe8ef','#cfd9dd',()=>{
 for(let i=0;i<4;i++)migi(.81,.9-i*.115,86,`<path d="M-10 -18L-5 -22H5L10 -18L14 -8L9 -5V13H-9V-5L-14 -8Z" fill="${['#e4574c','#fff','#3f7fc1','#f2b233'][i]}" stroke="${LN}" stroke-width=".8"/><path d="M-3 -9h6v11h-6z" fill="none" stroke="${i===1?'#3f7fc1':'#fff'}" stroke-width="2"/>`);
 migitana(.81,.5,.95,54,2,['#e4574c','#3f7fc1','#f0f0f0','#f2b233','#49a06b'],'#c3ced5','#93a3ad');
 tana(.655,.725,.93,.99,96,4,['#e4574c','#3f7fc1','#f0f0f0','#f2b233','#49a06b']);
 // 掛けたユニフォーム
 for(let i=0;i<5;i++)men(.745+i*.0135,.985,70,`<path d="M-7 -20L-3 -23H3L7 -20L10 -12L6 -10V4H-6V-10L-10 -12Z" fill="${['#e4574c','#fff','#3f7fc1','#f2b233','#49a06b'][i]}" stroke="${LN}" stroke-width=".7"/><path d="M-2 -10h4v8h-4z" fill="none" stroke="${i===1?'#3f7fc1':'#fff'}" stroke-width="1.6"/>`);
 for(let i=0;i<4;i++)men(.75+i*.016,.985,20,`<ellipse cy="-24" rx="5.5" ry="8" fill="rgba(255,255,255,.75)" stroke="${['#e4574c','#3f7fc1','#49a06b','#f2b233'][i]}" stroke-width="1.8"/><path d="M0 -16V-2" stroke="#333" stroke-width="2.4"/>`);
 // ボールのかご・シューズの台
 kage(.735,.80,.52,.68);hako(.74,.792,.54,.66,0,30,'#a7b3ba','#c9d2d7','#94a1a9');for(let i=0;i<8;i++){const q=p(.746+(i%4)*.0125,.57+(i>>2)*.05,36);o.push(`<g transform="translate(${q[0].toFixed(1)} ${q[1].toFixed(1)})"><circle r="7" fill="${['#e88a3a','#fff','#ffe066','#fff'][(i+(i>>2))%4]}" stroke="${LN}" stroke-width=".8"/><path d="M-6 -2Q0 2 6 -2M0 -7V7" fill="none" stroke="${LN}" stroke-width=".6"/></g>`);}
 kage(.655,.715,.5,.64);hako(.66,.71,.52,.62,0,22,'#f5f5f2','#dfe5e8','#bcc7cd');hako(.665,.705,.57,.62,22,36,'#f5f5f2','#dfe5e8','#bcc7cd');for(let i=0;i<6;i++){const q=p(.668+(i%3)*.0145,i<3?.6:.54,i<3?37:23);o.push(`<path transform="translate(${q[0].toFixed(1)} ${q[1].toFixed(1)}) skewY(-13)" d="M-7 0V-6H-3L2 -3Q7 -2 7 0Z" fill="${['#e4574c','#3f7fc1','#49a06b','#f2b233','#fff','#8a63b8'][i]}" stroke="${LN}" stroke-width=".7"/>`);}
}]);
M.push([.82,1,'文房具','#f0b93a','#5a3b12','#fbeecb','#e9d3a4',()=>{
 migitana(1,.47,.93,104,4,['#f27d72','#6db6e0','#f7cf59','#8fce8a','#c79be0','#fff','#f7a6c1'],'#e2bd86','#b98d54');
 tana(.835,.985,.94,.99,98,4,['#f27d72','#6db6e0','#f7cf59','#8fce8a','#c79be0','#fff','#f7a6c1']);
 kage(.84,.9,.62,.76);tana(.845,.9,.66,.74,52,2,['#6db6e0','#f27d72','#fff','#f7cf59','#8fce8a'],'#f2dcb4','#d6b27c');
 kage(.918,.99,.5,.66);hako(.922,.985,.53,.65,0,38,'#fff6df','#e5c58e','#c9a467');for(let i=0;i<9;i++){const q=p(.93+(i%5)*.0115,i<5?.62:.565,38);o.push(i%2?`<g transform="translate(${q[0].toFixed(1)} ${q[1].toFixed(1)})"><path d="M-3.4 -12L-2 -3M0 -14V-3M3.4 -12L2 -3" stroke="${['#e4574c','#3f7fc1','#49a06b'][i%3]}" stroke-width="1.7"/><path d="M-4 -6H4L3.4 1H-3.4Z" fill="#fff" stroke="${LN}" stroke-width=".6"/></g>`:`<path transform="translate(${q[0].toFixed(1)} ${q[1].toFixed(1)}) skewY(-13)" d="M-5 -5H5V0H-5Z" fill="${['#f7a6c1','#8fce8a','#6db6e0','#c79be0','#f7cf59'][i>>1]}" stroke="${LN}" stroke-width=".6"/>`);}
}]);

// 左右へ続く建物（名前の無い店。行き先ではない）。右はステージの後ろへ、左は奥へ
const K3=window.kai3&&new URLSearchParams(location.search).get('kai3')!=='0';   // 3 階があるか
lay('2_tsuzuki');
{const T=TV-.012,OK=K3?1.3:1.8,gl='rgba(205,232,236,.3)';
o.push('<g clip-path="url(#sora)">');mae(1,1.8,T,0,H,'#efdcc0');
for(const [a,b,c,k,s] of [[1.03,1.19,'#8a5a3a','#f0d3a0','#b5764a'],[1.225,1.4,'#5d6f7c','#d9e4e6','#e9eef0'],[1.435,1.62,'#6d7a52','#efe0b4','#7d8c5e']]){mae(a,b,T,0,AK,k);mae(a,b,T,0,40,'rgba(150,100,60,.22)',0);for(let i=0;i<9;i++){const u=a+.008+i*(b-a-.02)/9,h=[46,62,38,70,52,66,44,58,50][i];mae(u,u+(b-a)/13,T,12,12+h,['#d98f76','#8db5b0','#e7c480','#c9a0b4','#9db877'][(i*2)%5],.4);}mae(a,b,T,0,AK,gl);mae(a,b,T,0,13,c);for(let i=0;i<=4;i++){const u=a+(b-a)*i/4;mae(u-.0018,u+.0018,T,0,AK,c,.5);}hako(a-.004,b+.004,T-.02,T,AK+3,H-5,s,s,s);}
P([p(1,T,H),p(1.8,T,H),p(1.8,T,H+6),p(1,T,H+6)],'#f3dfc6');ue(.99,OK,T,1,H+6,'#ecd8b8',0);o.push(`<path d="M${p(.9,1,H+6)}L${p(OK,1,H+6)}" stroke="${LN}" stroke-width="1.1"/>`);o.push('</g>');
const W=.28;yoko(TU,GV,2.8,0,H,'#e6cda8');
for(const [a,b,c,k,s] of [[1.6,2.05,'#8a5a3a','#f0d3a0','#c08552']]){yoko(TU,a,b,0,AK,k);for(let i=0;i<7;i++){const v=a+.03+i*(b-a-.05)/7;yoko(TU,v,v+(b-a)/10,12,56+(i*13)%30,['#d98f76','#8db5b0','#e7c480','#c9a0b4','#9db877'][(i*2)%5],.4);}yoko(TU,a,b,0,AK,gl);yoko(TU,a,b,0,13,c);for(let i=0;i<=3;i++){const v=a+(b-a)*i/3;yoko(TU,v-.006,v+.006,0,AK,c,.5);}yoko(TU-.008,a-.01,b+.01,AK+3,H-5,s);}
P([p(TU,1,H),p(TU,2.8,H),p(TU,2.8,H+6),p(TU,1,H+6)],'#e3c6a1');ue(TU,W,.98,2.8,H+6,'#ecd8b8',0);o.push(`<path d="M${p(TU,1,H+6)}L${p(TU,2.8,H+6)}M${p(W,1,H+6)}L${p(W,2.8,H+6)}" stroke="${LN}" stroke-width="1.1"/>`);}
lay('2_mise_naka');
o.push('<defs>');M.forEach(([u0,u1],i)=>{un=i?US:1;const L=i?[p(u0,TV),p(u1,TV),p(u1,TV,AK),p(u0,TV,AK)]:[p(u0,GV),p(u0,TV),p(u1,TV),p(u1,TV,AK),p(u0,TV,AK),p(u0,GV,AK)];un=1;o.push(`<clipPath id="m${i}"><polygon points="${J(L)}"/>${i?'':''}</clipPath>`)});o.push('<linearGradient id="akari" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3cf" stop-opacity=".55"/><stop offset=".5" stop-color="#fff3cf" stop-opacity="0"/></linearGradient></defs>');
M.slice().reverse().forEach(m=>{const i=M.indexOf(m),[u0,u1,,,,kabe,yuka,naka]=m;const oku=i?1:GV;un=i?US:1;o.push(`<g clip-path="url(#m${i})">`);mae(u0,u1,oku,0,H,kabe,.8);P([p(u1,TV),p(u1,oku),p(u1,oku,H),p(u1,TV,H)],kabe,.8);P([p(u1,TV),p(u1,oku),p(u1,oku,H),p(u1,TV,H)],'rgba(90,55,25,.12)',0);ue(u0,u1,TV,oku,0,yuka,.8);
naka();P([p(u0,TV),p(u1,TV),p(u1,TV,AK),p(u0,TV,AK)],'url(#akari)',0);o.push('</g>');un=1;});
lay('2_mise');
// 店の正面：柱と看板。上は 3 階の床になる
ue(TU,1,TV,1,H,'#ead6b6',1.1);
// 「入り口部分は、この絵を参考にして欲しい」「そのまま作れという意味じゃない」：店ごとに看板と入り口の形を変え、ガラスのショーウインドーと開いた入り口を組み、間に壁をはさむ
{const T=TV-.012;yoko(TU,T,GV,AK,H,'#ffffff');yoko(TU,T,GV,AK+1,AK+4,'#ef7f9f',0);yoko(TU,T,GV,H-5,H-2,'#74bfe0',0);yoko(TU,GV-.012,GV,0,AK,'#f4f4f2',.6);mae(TU,1,T,AK,H,'#efdcc0');
const mado=(a,b,c,koshi)=>{mae(a,b,T,0,koshi,c);mae(a,b,T,koshi,AK-3,'rgba(205,232,236,.26)',.8);const n=Math.max(1,Math.round((b-a)*1098/46));for(let k=0;k<n;k++){const u=a+(b-a)*(k+.55)/n,d=.012;P([p(u,T,AK-6),p(u+d*.8,T,AK-6),p(u-d*.4,T,koshi+3),p(u-d*1.2,T,koshi+3)],'rgba(255,255,255,.3)',0);}
 for(let k=0;k<=n;k++){const u=a+(b-a)*k/n;mae(u-.0016,u+.0016,T,0,AK-3,c,.6);}mae(a,b,T,AK-5,AK,c,.6);};
const waku=(a,b,c)=>{mae(a,b,T,AK-5,AK,c,.6);for(const u of [a,b])mae(u-.0022,u+.0022,T,0,AK,c,.6);};
const ji=(u,h,s,c,z,sp=2)=>{const q=p(u,T-.02,h-6);o.push(`<text transform="matrix(1 ${KU} 0 1 ${q[0].toFixed(1)} ${q[1].toFixed(1)})" text-anchor="middle" font-family="'Yu Gothic UI',Meiryo,sans-serif" font-weight="700" font-size="${z}" letter-spacing="${sp}" fill="${c}">${s}</text>`)};
const hako2=(a,b,h0,h1,c,d)=>{const v=T-.02;yoko(a,v,T,h0,h1,d);mae(a,b,v,h0,h1,c);ue(a,b,v,T,h1,d);};   // 壁から少し出た看板
// 店の間の壁
un=US;
for(const [x0,x1] of [[.432,.468],[.622,.648],[.802,.828],[.99,1]])mae(x0,x1,T,0,AK,'#efdcc0',0);
for(const x of [.432,.468,.622,.648,.802,.828,.99])P([p(x,T,0),p(x,T,AK),p(x,T,AK)],LN,.8);
un=1;
// ゲームセンター：入り口は枠だけで全部開ける。白い看板に、1 字ずつ色を変えた文字
mae(GE-.0022,GE+.0022,T,0,AK,'#f4f4f2',.6);{hako2(TU+.002,GE,AK+1,H-2,'#ffffff','#d9dcdf');mae(TU+.002,GE,T-.02,AK+1,AK+4,'#ef7f9f',0);mae(TU+.002,GE,T-.02,H-5,H-2,'#74bfe0',0);
ji(.316,AK+15,[...'ゲームセンター'].map((c,i)=>`<tspan fill="${['#e8557c','#f08c2e','#e0ad1c','#58a94a','#2f97c9','#7a68c4','#e8557c'][i]}">${c}</tspan>`).join(''),'#333',25,9);}
un=US;
// 楽器：こげ茶の木の枠。左はショーウインドー、右が入り口。看板は低めの木の板
mado(.468,.548,'#6b4028',18);waku(.548,.622,'#6b4028');hako2(.466,.624,AK+2,H-4,'#6b4028','#4e2d1b');ji(.547,AK+11,'楽器','#ffe9c4',22,14);   // →「大きさやで、店のサイズに合わせて」（12/30）：入り口の幅にしたのは読み違い。看板を店の幅いっぱい・文房具と同じ高さに   // 「スポーツ店、楽器店の看板を入り口に合わせて」（12/30）：看板の幅を入り口の幅に。前は .472〜.618（ショーウインドーの上まで）と .678〜.772。前の版：dougu/_bak_1230_mall/mall_2kai_9_kanban_mae.js
// スポーツ：両わきがガラスで、まん中が入り口。壁に小さな白い札
mado(.648,.688,'#4a6b86',12);mado(.762,.802,'#4a6b86',12);waku(.688,.762,'#4a6b86');hako2(.646,.804,AK+2,H-4,'#ffffff','#cfd8de');ji(.727,AK+11,'スポーツ','#1f6fae',21,6);
// 文房具：左が入り口、右はショーウインドー。明るい木の看板
waku(.828,.892,'#a8743f');mado(.892,.99,'#a8743f',18);hako2(.826,.992,AK+2,H-4,'#d79a4e','#a8743f');ji(.888,AK+10,'文房具','#fffaf0',20,5);
// 壁の明かり
for(const x of [.45,.635,.815]){const q=p(x,T,84);o.push(`<ellipse cx="${q[0]}" cy="${q[1]}" rx="17" ry="26" fill="#ffe9a8" opacity=".35"/><path d="M${q[0]-3} ${q[1]-7}h6v14h-6z" fill="#fff3c8" stroke="${LN}" stroke-width=".8"/>`);}
un=1;
// 左の壁と絵の板は無し（12/30「ゲーセンの横の壁要らない」）
P([p(TU,T,H),p(1,T,H),p(1,T,H+6),p(TU,T,H+6)],'#f3dfc6');P([p(TU,T,H),p(TU,1,H),p(TU,1,H+6),p(TU,T,H+6)],'#e3c6a1');ue(TU,1,T,1,H+6,'#ecd8b8',0);o.push(`<path d="M${p(1,T,H+6)}L${p(TU,T,H+6)}L${p(TU,1,H+6)}M${p(W0,1,H+6)}L${p(1,1,H+6)}" fill="none" stroke="${LN}" stroke-width="1.1"/>`);}
// 3 階（mall_3kai.js）。2 階の通路・エスカレーターより後ろなので、ここで描く
if(window.kai3&&new URLSearchParams(location.search).get('kai3')!=='0'){Z=H+6;window.kai3(o,lay,{p,P,mae,yoko,ue,hako,men,migi,migitana,tana,kage,nui,benchi,J,LN,TU});Z=0;}
// 通路に落ちる店の明かりと影
lay('2_tsuuro');
P([p(TU,TV-.012),p(1,TV-.012),p(1,TV-.05),p(TU,TV-.05)],'rgba(90,55,25,.13)',0);
// 「植木は消して」（12/30）：2 階には鉢植えを置かない
[[.885,'#c9785f',.045],[.62,'#6f9a96',.13],[.25,'#c9785f',.13]].forEach(([u,k,v])=>benchi(u,v,k==='#c9785f'?['#d98f76','#c4775e','#a9614a','#efb7a3']:['#8db5b0','#739c97','#5c827d','#b9d6d2']));
// 「ゲーセン横のエスカレーターを下りに変え」（12/30）：ここは 3 階からの下り
// （前の決まり）ゲームセンターの横：3 階への上り専用エスカレーター 1 台（12/30「ゲーセンの横にのぼり用のエスカレーターを」）
lay('2_esu');
{const a=.075,b=.12,v0=.34,v1=.88,N=14,HT=H+6,R1=23,at=(u,k,h=0)=>p(u,v0+(v1-v0)*k,HT*k+h);
kage(a-.01,b+.012,v0-.02,v1+.1);
hako(a+.012,b-.012,v1+.02,v1+.08,0,HT-(K3?22:14),'#e2d2ba','#d9c4a4','#c9b08c',.8);                                  // 上の乗り口を支える柱
if(!K3){P([p(a,v1,HT-14),p(a,1,HT-14),p(a,1,HT),p(a,v1,HT)],'#d8c3a2');P([p(a,v1,HT-14),p(TU,v1,HT-14),p(TU,v1,HT),p(a,v1,HT)],'#e6d3b4');ue(a,TU,v1,1,HT,'#ecd8b8',1);}   // 上の乗り口（3 階の床へつながる）
P([p(a,v0,0),at(a,0,8),at(a,1,8),at(a,1,-14),p(a,v0+.05,0)],'#c3cbd1',.9);                                       // 左の横の板
const ita=(u,al)=>{const d='M'+[p(u,v0-.05,3),p(u,v0-.055,R1-7)].map(q=>q.map(n=>n.toFixed(1)).join(' ')).join('L')+'Q'+[p(u,v0-.052,R1+4),p(u,v0-.03,R1+4)].map(q=>q.map(n=>n.toFixed(1)).join(' ')).join(' ')+'L'+[at(u,.02,R1+4),at(u,1,R1+3),p(u,v1+.05,HT+R1+3)].map(q=>q.map(n=>n.toFixed(1)).join(' ')).join('L')+'Q'+[p(u,v1+.075,HT+R1+3),p(u,v1+.075,HT+4)].map(q=>q.map(n=>n.toFixed(1)).join(' ')).join(' ');
P([p(u,v0-.05,2),p(u,v0-.05,R1+2),at(u,.02,R1+4),at(u,1,R1+3),p(u,v1+.07,HT+R1+1),p(u,v1+.07,HT+2),at(u,1,6),at(u,0,4)],`rgba(205,226,232,${al})`,0);
P([p(u,v0-.05,0),p(u,v0-.05,5),at(u,.01,7),at(u,1,8),p(u,v1+.07,HT+5),p(u,v1+.07,HT),at(u,1,2),at(u,.01,0)],'#dde3e6',.8);
o.push(`<path d="${d}" fill="none" stroke="#39434b" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#8d98a1" stroke-width="1.3" stroke-linejoin="round" transform="translate(-.4 -.9)"/>`);};
ue(a,b,v0-.05,v0,2,'#a9b3ba',.8);ita(b,.6);
for(let i=N-1;i>=0;i--){const x=v0+(v1-v0)*i/N,y=v0+(v1-v0)*(i+1)/N,h=HT*(i+1)/N,g=HT*i/N;mae(a,b,x,g,h,'#5d6a74',.6);ue(a,b,x,y,h,'#93a0a9',.6);mae(a+.0005,b-.0005,x,h-1.6,h-.4,'#e6c65a',0);}
ita(a,.3);
}
// 「下りと言ってた文房具前のエスカレーターを登りにする」（12/30）：ここは上り。レイヤーの名前 esu_kudari は前のまま
// （前の決まり）文房具店の前：3 階からの下り専用エスカレーター 1 台（12/30「下り用のエスカレーターを文房具店の前、椅子とガラスの間に」）。ガラスに沿って右の上から左の下へ
lay('2_esu_kudari');
{const a=.025,b=.165,u0=.775,u1=.962,N=14,HT=H+6,R1=23,T=TV-.012,S=n=>n.map(q=>q.map(k=>k.toFixed(1)).join(' ')),at=(k,h,v)=>p(u0+(u1-u0)*k,v,HT*k+h);
kage(u0-.02,1,a-.01,b+.02);
hako(.974,.994,a+.04,b-.04,0,HT-(K3?22:14),'#e2d2ba','#d9c4a4','#c9b08c',.8);                                             // 上の乗り口を支える柱
const te=(u,v0,v1)=>{yoko(u,v0,v1,HT,HT+R1+2,'rgba(205,226,232,.42)',0);for(let k=0;k<=3;k++){const v=v0+(v1-v0)*k/3;P([p(u,v,HT),p(u,v+.006,HT),p(u,v+.006,HT+R1+2),p(u,v,HT+R1+2)],'#8d98a1',.5);}o.push(`<path d="M${S([p(u,v0,HT+R1+3),p(u,v1,HT+R1+3)]).join('L')}" stroke="#6b4a33" stroke-width="4"/><path d="M${S([p(u,v0,HT+R1+3.5),p(u,v1,HT+R1+3.5)]).join('L')}" stroke="#c9946a" stroke-width="2.2"/>`);};
if(!K3){te(1,b,T);hako(u1,1,a,T,HT-14,HT,'#ecd8b8','#e6d3b4','#d8c3a2',1);}te(u1,b+.01,K3?.29:T);   // 3 階がある時は、右は丸々 3 階の床（mall_3kai.js）                                    // 3 階の床へ渡る通路
const ita=(v,al)=>{const m=[p(u0-.012,v,3),p(u0-.0135,v,R1-7),p(u0-.013,v,R1+4),p(u0-.007,v,R1+4),at(.02,R1+4,v),at(1,R1+3,v),p(u1+.014,v,HT+R1+3),p(u1+.021,v,HT+R1+3),p(u1+.021,v,HT+4)],s=S(m),d=`M${s[0]}L${s[1]}Q${s[2]} ${s[3]}L${s[4]}L${s[5]}L${s[6]}Q${s[7]} ${s[8]}`;
P([p(u0-.012,v,2),p(u0-.012,v,R1+2),m[4],m[5],p(u1+.02,v,HT+R1+1),p(u1+.02,v,HT+2),at(1,6,v),at(0,4,v)],`rgba(205,226,232,${al})`,0);
P([p(u0-.012,v,0),p(u0-.012,v,5),at(.01,7,v),at(1,8,v),p(u1+.02,v,HT+5),p(u1+.02,v,HT),at(1,2,v),at(.01,0,v)],'#dde3e6',.8);
o.push(`<path d="${d}" fill="none" stroke="#39434b" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#8d98a1" stroke-width="1.3" stroke-linejoin="round" transform="translate(-.4 -.9)"/>`);};
ita(b,.6);
for(let i=N-1;i>=0;i--){const x=u0+(u1-u0)*i/N,y=u0+(u1-u0)*(i+1)/N,h=HT*(i+1)/N,g=HT*i/N;yoko(x,a,b,g,h,'#5d6a74',.6);ue(x,y,a,b,h,'#93a0a9',.6);yoko(x,a+.002,b-.002,h-1.6,h-.4,'#e6c65a',0);}
ue(u0-.012,u0,a,b,2,'#a9b3ba',.8);
P([at(0,0,a),at(0,8,a),at(1,8,a),at(1,-14,a),p(u0+.018,a,0)],'#cfd6db',.9);ita(a,.3);}
};
