// モールの 3 階（下図）。2026-12-30「３階に着手して」。角度・部品は mall_2kai.js の物をそのまま使う（あちらの F・U・V を変えると一緒に動く）
// 床は 2 階の店の屋根の上。左の奥と、文房具店の前の 2 か所にエスカレーターが着く。左の端と手前を通路に空け、左から 猫カフェ → 名前なしの店 → トイレ → 映画館（マップの右奥。中にグッズ・ポップコーン）
window.kai3=(o,lay,B)=>{
const {p,P,mae,yoko,ue,hako,men,migi,migitana,tana,kage,nui,benchi,J,LN,TU}=B,E=.408,T=.72,L=.26,D=1.12,W=L+.1,AK=118,H=160;   // E：床の手前のふち、T：店の前の線、L：左の通路と店の境、D：店の奥の壁、W：左の並びの奥の壁
const s=q=>q.map(n=>n.toFixed(1)).join(' '),ten=(a,f)=>o.push(`<g transform="translate(${a[0].toFixed(1)} ${a[1].toFixed(1)})">${f}</g>`);
const ji=(u,v,h,t,c,z,sp=2)=>men(u,v,h,`<text text-anchor="middle" font-family="'Yu Gothic UI',Meiryo,sans-serif" font-weight="700" font-size="${z}" letter-spacing="${sp}" fill="${c}">${t}</text>`);
const neko=(q,c,k=1,m=1)=>ten(q,`<g transform="scale(${k*m} ${k})" stroke="${LN}" stroke-width=".8" stroke-linejoin="round"><path d="M7 -2C15 -1 15 -11 11 -13" fill="none" stroke="${LN}" stroke-width="4.4" stroke-linecap="round"/><path d="M7 -2C15 -1 15 -11 11 -13" fill="none" stroke="${c}" stroke-width="2.8" stroke-linecap="round"/><path d="M-6 0C-8 -9 -4 -14 0 -14C5 -14 9 -8 7 0Z" fill="${c}"/><path d="M-7 -18L-6.5 -26L-2 -23H2L6.5 -26L7 -18C7 -13 3 -11 0 -11C-3 -11 -7 -13 -7 -18Z" fill="${c}"/><g fill="#3a2c24" stroke="none"><circle cx="-2.8" cy="-18" r="1"/><circle cx="2.8" cy="-18" r="1"/><path d="M-1 -15.8h2l-1 1.2z"/></g></g>`);
// 店の中（入り口の形で切り抜く）
let n3=0;const naka=(a,b,d,kabe,yuka,f,K=AK,bw=b)=>{const id='n3_'+n3++;o.push(`<defs><clipPath id="${id}"><polygon points="${J([p(a,T),p(b,T),p(b,T,K),p(a,T,K)])}"/></clipPath></defs><g clip-path="url(#${id})">`);mae(a-.3,bw,d,0,H,kabe);yoko(bw,T,d,0,H,kabe);yoko(bw,T,d,0,H,'rgba(90,55,25,.12)',0);ue(a-.3,bw,T,d,0,yuka);f();P([p(a,T),p(b,T),p(b,T,K),p(a,T,K)],'url(#akari)',0);o.push('</g>');};
const mado=(a,b,c,k)=>{mae(a,b,T,0,k,c);mae(a,b,T,k,AK-4,'rgba(205,232,236,.24)');const n=Math.max(1,Math.round((b-a)*1098/48));for(let i=0;i<=n;i++){const u=a+(b-a)*i/n;mae(u-.0016,u+.0016,T,0,AK-4,c,.6);if(i<n){const x=u+(b-a)/n*.55;P([p(x,T,AK-8),p(x+.01,T,AK-8),p(x-.004,T,k+3),p(x-.014,T,k+3)],'rgba(255,255,255,.32)',0);}}mae(a,b,T,AK-5,AK,c,.6);};
const waku=(a,b,c,K=AK)=>{mae(a,b,T,K-5,K,c,.6);for(const u of [a,b])mae(u-.0022,u+.0022,T,0,K,c,.6);};
const ita=(a,b,h0,h1,c,d,e=.02)=>hako(a,b,T-e,T,h0,h1,d,c,d);   // 壁から出た看板

// 「横並びじゃない！　３階はステージの上を弧を描くように３階の床を描き、それと同じように弧を描いた映画館の入り口がある」（12/30）
// 弧：中心 (CU,CV)。角度 0＝奥の通路の続き（正面向き）、90＝右の手前へ向かう通路（左向き）。r の単位は u。横並びの版：dougu/_bak_1230_mall/mall_3kai_5_eiga_yokonarabi.js
const CU=.85,CV=-.592,YV=.255,R1=(E-CV)*YV,R2=(T-CV)*YV,DE=.1023,HA=-1.75;   // R1：床のふち（ガラス）、R2：映画館の正面、DE：映画館の奥の壁まで、HA：画面の外まで
const c=(r,a,h=0)=>p(CU+r*Math.sin(a*Math.PI/180),CV+r*Math.cos(a*Math.PI/180)/YV,h),ko=(r,a,b,h=0)=>{const n=Math.max(1,Math.ceil(Math.abs(b-a)/3));return Array.from({length:n+1},(_,i)=>c(r,a+(b-a)*i/n,h));};
const kabeA=(r,a,b,h0,h1,f,w)=>P([...ko(r,a,b,h0),...ko(r,b,a,h1)],f,w),yukaA=(r0,r1,a,b,h,f,w)=>P([...ko(r0,a,b,h),...ko(r1,b,a,h)],f,w);   // 弧の壁・弧の床
const hakoA=(a,b,d0,d1,h0,h1,ue3,mae3,yoko3,w=.8)=>{const e=(a+b)/2<45?a:b,r=R2+d0,q=R2+d1;P([c(r,e,h0),c(q,e,h0),c(q,e,h1),c(r,e,h1)],yoko3,w);kabeA(r,a,b,h0,h1,mae3,w);yukaA(r,q,a,b,h1,ue3,w);};
const menA=(r,a,h,g)=>{const q=c(r,a,h),k=a*Math.PI/180,G=window.MALL,x=Math.cos(k)+Math.sin(k)*273/1098/YV,y=G?(Math.cos(k)*G.U[1]-Math.sin(k)*G.V[1]/YV)/1098:-Math.cos(k)*.2377+Math.sin(k)*92/1098/YV;o.push(`<g transform="matrix(${x.toFixed(4)} ${y.toFixed(4)} 0 1 ${q[0].toFixed(1)} ${q[1].toFixed(1)})">${g}</g>`)};
// 「そのエスカレーターの右部分から、丸々三階の床」（12/30）：エスカレーターの着く所（u=UE）から右は、床をステージの真上まで広げる。R0：広げた所の弧。前の版（細い弧の通路）：dougu/_bak_1230_mall/mall_3kai_6_ko.js
const UE=.962,VE=.025,R0=.213,A0=Math.acos((VE-CV)*YV/R0)*180/Math.PI,K1=Math.asin((UE-CU)/R1)*180/Math.PI,VK=CV+R1*Math.cos(K1*Math.PI/180)/YV;
// 「ステージ上の床は、もっとあっていい。」（12/30）：床のふちを、ステージの梁のすぐ上まで手前へ広げる。FU＝ふちの線（画面の座標、床の高さ）。狭い版：dougu/_bak_1230_mall/mall_3kai_8_yuka_semai.js
// 「３階のステージの上、ステージの上あたりまで床を足して」（12/30）：mall_layer.html（元の絵の向き、window.MALL.gamen=1）では、床のふちを元の絵のステージの梁のすぐ上の線（画面の座標）にそのまま置き、下の壁とステージの柱の伸ばしも描く。MH＝前の向きから置き直す時だけ真
const MH=window.MALL&&!window.MALL.gamen;
const FU=(()=>{const mu=CU+R0*Math.sin(A0*Math.PI/180),A=MH?[353+1098*mu-273*VE,293-261*mu-92*VE]:p(mu,VE),B=[1480,105],r=[];for(let i=0;i<=8;i++){const k=i/8,m=1-k,w=[m*m*m,3*m*m*k,3*m*k*k,k*k*k],q=[A,[1438,75],[1445,98],B];r.push([0,1].map(j=>q.reduce((n,z,l)=>n+z[j]*w[l],0)));}for(let i=1;i<=24;i++){const k=i/24,m=1-k,w=[m*m,2*m*k,k*k],q=[B,[1740,139],[1998,232]];r.push([0,1].map(j=>q.reduce((n,z,l)=>n+z[j]*w[l],0)));}return MH?r.map(([x,y])=>{const X=x-353,Y=y-293,d=1098*-92-273*261;return p((X*-92+273*Y)/d,(1098*Y+261*X)/d);}):r;})();   // MALL の時は、前の向きの線を床の上の場所（u,v）に直してから新しい向きで置く
const migi3=h=>[p(UE,VK,h),p(UE,VE,h),...FU.map(q=>[q[0],q[1]-h])],fuchi=h=>[...ko(R1,0,K1,h),...migi3(h)];
lay('3_hashira');
// 床の下からステージの上のふちまでの壁（2 階の通路と店は、ここから右では見せない）
if(!MH){const w=migi3(-10).filter(q=>q[0]>=1462);P([[1451,w[0][1]],...w,[1930,221],[1855,206],[1840,202],[1841,187],[1803,178.5],[1783,184],[1783,187],[1503,127.5],[1503,110],[1471,103.5],[1451,109]],'#dcbd9b',.9);P([...migi3(-10).filter(q=>q[0]>=1462),...migi3(-30).filter(q=>q[0]>=1462).reverse()],'rgba(90,55,25,.16)',0);}
// ステージの柱を伸ばして、上の床を支える
if(!MH)for(const [x,w,y0,y1,b0,b1] of [[1451,52,22,118,119,148],[1784,56,96,196,196,226]])o.push(`<svg x="${x}" y="${y0}" width="${w}" height="${y1-y0}" viewBox="${x} ${b0} ${w} ${b1-b0}" preserveAspectRatio="none"><image href="mall_an/i_1kai_logo2.png" width="1920" height="1072"/></svg><path d="M${x} ${y0}V${y1}M${x+w} ${y0}V${y1}" stroke="${LN}" stroke-width="1" fill="none"/>`);
lay('3_yuka');
ue(TU,CU,E,T,0,'#ecd8b8',0);ue(TU,L,E,2.8,0,'#ecd8b8',0);
yukaA(R1,R2+.01,0,90,0,'#ecd8b8',0);ue(CU+R1,CU+R2+.01,HA,CV,0,'#ecd8b8',0);P([...migi3(0),p(CU+R1+.01,HA),p(CU+R1+.01,CV),...ko(R1+.01,90,K1)],'#ecd8b8',0);
for(let u=TU+.056;u<CU;u+=.056)o.push(`<path d="M${s(p(u,E))}L${s(p(u,T))}" stroke="#d3b48a" stroke-width=".8"/>`);
for(let v=E+.156;v<2.8;v+=.156)o.push(`<path d="M${s(p(TU,v))}L${s(p(v<T?CU:L,v))}" stroke="#d3b48a" stroke-width=".8"/>`);
o.push(`<defs><clipPath id="yukaM"><polygon points="${J([...migi3(0),p(CU+R2,HA),p(CU+R2,CV),...ko(R2,90,K1)])}"/></clipPath></defs><g clip-path="url(#yukaM)">`);for(const r of [R1-.047,R1-.094,R1-.141,R1-.188])o.push(`<path d="M${ko(r,0,90).map(s).join('L')}L${s(p(CU+r,HA))}" fill="none" stroke="#d3b48a" stroke-width=".8"/>`);for(let a=20;a<=90;a+=10)o.push(`<path d="M${s(c(.04,a))}L${s(c(R1,a))}" stroke="#d3b48a" stroke-width=".8"/>`);for(let v=CV-.22;v>HA;v-=.22)o.push(`<path d="M${s(p(CU+.04,v))}L${s(p(CU+R1,v))}" stroke="#d3b48a" stroke-width=".8"/>`);o.push('</g>');
for(let a=0;a<=90;a+=10)o.push(`<path d="M${s(c(R1,a))}L${s(c(R2,a))}" stroke="#d3b48a" stroke-width=".8"/>`);
o.push(`<path d="M${ko(R1,K1,90).map(s).join('L')}L${s(p(CU+R1,HA))}" fill="none" stroke="#d3b48a" stroke-width=".8"/>`);
for(const k of [.0398]){o.push(`<path d="M${ko(R1+k,0,90).map(s).join('L')}L${s(p(CU+R1+k,HA))}" fill="none" stroke="#d3b48a" stroke-width=".8"/>`);}
for(let v=CV-.22;v>HA;v-=.22)o.push(`<path d="M${s(p(CU+R1,v))}L${s(p(CU+R2,v))}" stroke="#d3b48a" stroke-width=".8"/>`);
P([p(L,T),p(CU,T),p(CU,T-.05),p(L-.012,T-.05),p(L-.012,2.8),p(L,2.8)],'rgba(90,55,25,.13)',0);yukaA(R2-.013,R2,0,90,0,'rgba(90,55,25,.13)',0);
// 床のふちの厚み（ステージの上へ張り出す所）
P([...fuchi(0),...fuchi(-15).reverse()],'#e9d2b0',1);P([...fuchi(0),...fuchi(-5).reverse()],'#f6e5cb',0);

// 「ゲーセン横のエスカレーターを下りに変え、映画館同様に床を大きくして１階の壁面の面に合わせて」（12/30）：左のエスカレーターの着く所（v=VL）から奥は、床を 1 階の壁の真上（u=0）まで広げる。前の版：dougu/_bak_1230_mall/mall_3kai_14_hidari_semai.js
const VL=.88,HF=(()=>{const r=[],a=.026,b=.1;for(let i=0;i<=6;i++){const k=i/6*Math.PI/2;r.push([a-a*Math.sin(k),VL+b-b*Math.cos(k)]);}return r;})();   // HF：左の手前の角の丸み（u,v）
{const fu2=h=>[p(TU,VL,h),...HF.map(q=>p(q[0],q[1],h)),p(0,2.8,h)];
hako(.012,.04,1.17,1.27,-H-6,-14,'#e2d2ba','#d9c4a4','#c9b08c',.8);
P([...fu2(-15),...fu2(-32).reverse()],'rgba(90,55,25,.16)',0);
P([...fu2(0),p(TU+.004,2.8),p(TU+.004,VL)],'#ecd8b8',0);
for(let v=E+.156*4;v<2.8;v+=.156)o.push(`<path d="M${s(p(0,v))}L${s(p(TU,v))}" stroke="#d3b48a" stroke-width=".8"/>`);o.push(`<path d="M${s(p(TU,VL))}L${s(p(TU,2.8))}" stroke="#d3b48a" stroke-width=".8"/>`);
P([...fu2(0),...fu2(-15).reverse()],'#e9d2b0',1);P([...fu2(0),...fu2(-5).reverse()],'#f6e5cb',0);}

// 「３階で終わりだから、天井は要らない」（12/30）：屋根は張らず、上の開いた箱にする。ここで奥の壁と仕切りを描き、手前の正面は後から重ねる。屋根のある版：dougu/_bak_1230_mall/mall_3kai_1_yane_ari.js
const fu='#fff3df',usu=(L4)=>P(L4,'rgba(90,55,25,.12)',0),ue2=(a,b,c,d)=>ue(a,b,c,d,H,fu,.8);
// 「猫カフェを大きくスペースを取って、壁を取り払って中を見れる状態に」（12/30）：となりの名前なしの店の所まで広げ、正面と左の壁は無し。NB：右の壁、DN：奥の壁。壁と窓のある版：dougu/_bak_1230_mall/mall_3kai_10_neko_kabe_ari.js
// 「もっと広げて」（12/30）：右はトイレの通路のきわまで、奥も深く。前の広さ：dougu/_bak_1230_mall/mall_3kai_11_neko_chuu.js
const NB=.763,DN=1.86;
lay('3_kabe');
for(const [a,b,k] of [[2.42,2.8,'#ead6e2'],[1.86,2.42,'#f3dcae']]){yoko(W,a,b,0,H,k);ue2(W,W+.009,a,b);mae(L,W,b,0,H,k);usu([p(L,b),p(W,b),p(W,b,H),p(L,b,H)]);ue2(L,W,b-.012,b+.012);}
// 映画館の奥の壁（弧）
yoko(CU+R2+DE,HA,CV,0,H,'#6b5245');kabeA(R2+DE,0,90,0,H,'#6b5245');P([...ko(R2+DE,0,90,H),p(CU+R2+DE,HA,H),p(CU+R2+DE+.009,HA,H),...ko(R2+DE+.009,90,0,H)],fu,.8);
for(const [a,b,k,q] of [[.763,CU,'#f3ebdc'],[L,NB,'#eadbcb',DN]]){const D=q||1.12;mae(a,b,D,0,H,k);ue2(a,b+.004,D,D+.035);yoko(b,T,D,0,H,k);usu([p(b,T),p(b,D),p(b,D,H),p(b,T,H)]);ue2(b-.004,b+.004,T,D);}
// 左右へ続く建物（名前の無い店。行き先ではない）
lay('3_tsuzuki');
{const gl='rgba(205,232,236,.3)',I=['#d98f76','#8db5b0','#e7c480','#c9a0b4','#9db877'];mae(NB,CU,T,0,H,'#efdcc0');
for(const [a,b,c,k,z] of []){mae(a,b,T,0,AK,k);for(let i=0;i<8;i++){const u=a+.01+i*(b-a-.02)/8;mae(u,u+(b-a)/12,T,14,58+(i*17)%30,I[(i*3)%5],.4);}mae(a,b,T,0,AK,gl);mae(a,b,T,0,14,c);for(let i=0;i<=3;i++){const u=a+(b-a)*i/3;mae(u-.0018,u+.0018,T,0,AK,c,.5);}ita(a-.004,b+.004,AK+4,H-6,z,z);}
yoko(L,DN,2.8,0,H,'#e6cda8');
for(const [a,b,c,k,z] of [[1.92,2.35,'#8a5a3a','#f0d3a0','#d9a35c']]){yoko(L,a,b,0,AK,k);for(let i=0;i<7;i++){const v=a+.03+i*(b-a-.05)/7;yoko(L,v,v+(b-a)/10,14,58+(i*17)%30,I[(i*3)%5],.4);}yoko(L,a,b,0,AK,gl);yoko(L,a,b,0,14,c);for(let i=0;i<=3;i++){const v=a+(b-a)*i/3;yoko(L,v-.006,v+.006,0,AK,c,.5);}yoko(L-.008,a-.01,b+.01,AK+4,H-6,z);}}

lay('3_mise');
// 映画館：「ちがう！　マップの右奥、イオンモールの映画館の作りを参考にして欲しい」（12/30）。モールの映画館に多い造り＝扉の無い広い入り口、上に細長い濃い帯と光る看板、暗めのロビーとじゅうたん、奥に横長の売店と明るい画面、券売機。右の先は画面の外で、描かない。実在の名前・ロゴ・色は使わない
// 「東宝シネマズな感じ」（12/30）：黒い帯に白く光る文字、こげ茶と温かい明かり、ワイン色の模様のじゅうたん、足元が光る横長の売店と上に並ぶ画面、黒い券売機、棚の光るグッズ売り場。前の色（灰色・赤白のしま）は _4_eiga_migioku.js
// 前の版：dougu/_bak_1230_mall/mall_3kai_3_eiga_mannaka.js（3 階の真ん中に置いた物）・_2_eiga_3tsu.js（入り口 3 つ）
const EA=14,EB=77,EK=132,EI=.077,KA=41,KB=50.5,KO='#3b3331';   // EA・EB：入り口（角度）、EK：入り口の高さ、EI：ロビーの奥の壁まで、KA・KB：上映室へ続く通路、KO：濃い壁の色
const hako5=(q,k)=>ten(q,`<g transform="scale(${k})" stroke="${LN}" stroke-width=".8"><path d="M-8 -16L-6 0H6L8 -16Z" fill="#fff"/><path d="M-5 -16L-3.8 0H-1.3L-1.7 -16ZM1.7 -16L1.3 0H3.8L5 -16Z" fill="#d9483f" stroke="none"/><g fill="#ffe89a" stroke-width=".6"><circle cx="-5" cy="-18" r="3.4"/><circle cx="5" cy="-18" r="3.4"/><circle cy="-19" r="3.8"/><circle cx="-2.5" cy="-23" r="3.2"/><circle cx="3" cy="-23" r="3.2"/></g></g>`);
kabeA(R2,0,90,0,H,KO);yoko(CU+R2,HA,CV,0,H,KO);
{const Q=R2+EI;o.push(`<defs><clipPath id="eiga"><polygon points="${J([...ko(R2,EA,EB),...ko(R2,EB,EA,EK)])}"/></clipPath></defs><g clip-path="url(#eiga)">`);
 kabeA(Q,-8,98,0,H,'#9a7150');yukaA(R2-.002,Q,-8,98,0,'#6e3138');
 // じゅうたんの柄
 for(let i=0;i<36;i++)for(let k=0;k<4;k++){const a=i*2.7+(k%2)*1.35,r=R2+.001+k*.0185,d=.0092;P([c(r+d,a),c(r,a+.95),c(r+d,a+1.9),c(r+2*d,a+.95)],['#8a4448','#5a2733','#a8703f','#5a2733'][(i+k*2)%4],0);}
 // 奥の壁のひし形の模様
 for(let i=0;i<20;i++)for(let k=0;k<4;k++){const a=22+i*1.7+(k%2)*.85,h=8+k*20;P([c(Q,a,h+10),c(Q,a+.85,h),c(Q,a+1.7,h+10),c(Q,a+.85,h+20)],(i+k)%2?'#a87d58':'#835d43',0);}
 // 上映室へ続く通路（その先は描かない）
 kabeA(Q,KA-.6,KB+.6,0,88,'#2c2422');kabeA(Q,KA,KB,0,82,'#231a1a',0);P([c(Q,KA),c(Q,KB),c(Q,KB-1,18),c(Q,KA+1,18)],'#6e3138',0);kabeA(Q,KA+1.2,KB-1.2,71,79,'#fff3dc',0);
 // 券売機 3 台
 for(const a of [36.4,32.3,28.2]){hakoA(a,a+3.1,EI-.013,EI-.003,0,58,'#4a4644','#262322','#1a1817');const r=R2+EI-.013;kabeA(r,a+.4,a+2.7,29,53,'#bfe6f2',.5);kabeA(r,a+.6,a+2.5,45,51,'#fff',0);kabeA(r,a+.4,a+2.7,18,23,'#6a6562',0);}
 // グッズ：左の奥。壁に隠れて一部だけ見える
 kabeA(Q,2,25.5,0,92,'#ffe9b8');hakoA(5,25,EI-.013,EI-.002,0,80,'#d9b27c','#8a6340','#ad8250');{const r=R2+EI-.013,I=['#f27d72','#6db6e0','#f7cf59','#8fce8a','#c79be0','#fff'];for(let i=0;i<4;i++){const h=4+i*18.5;kabeA(r,5.4,24.6,h,h+14.5,'#fff0cc',.4);for(let k=0;k<12;k++){const a=5.7+k*1.57;kabeA(r,a,a+1.25,h+.5,h+14.5*(.62+.3*((k*7+i*3)%5)/5),I[(k*3+i*5+(k>>2))%6],.35);}}}
 hakoA(13.5,24.5,.018,.036,0,30,'#fff6df','#d9b27c','#b98d54');for(let i=0;i<8;i++)nui(c(R2+(i<4?.031:.023),15+(i%4)*2.7,36),['#f4a9bd','#a9cfe8','#e9b98a','#fff','#f6dc8a','#c9b2e0','#fff','#e9b98a'][i],5.6);
 // ポップコーンの売店：右の奥。弧に沿った台（足元が光る）と、上に並ぶ画面。右は壁に隠れる
 kabeA(Q,53,98,0,92,'#a87a52');kabeA(Q,54,98,52,90,'#1f1b1a',.7);for(let i=0;i<8;i++){const a=54.8+i*5.2;kabeA(Q,a,a+4.7,56,86,['#f7c95c','#e8705c','#8fcfe0'][i%3],0);kabeA(Q,a,a+4.7,56,60,'#fff8e6',0);menA(Q,a+2.35,61,i%3===2?`<path d="M-4.500 -15H4.500L3 0H-3Z" fill="#fff" stroke="${LN}" stroke-width=".7"/><path d="M1 -15L2.500 -20" stroke="#d9483f" stroke-width="1.800"/>`:'<g transform="scale(.66)" stroke="#5b4636" stroke-width=".8"><path d="M-8 -16L-6 0H6L8 -16Z" fill="#fff"/><path d="M-5 -16L-3.8 0H-1.3L-1.7 -16ZM1.7 -16L1.3 0H3.8L5 -16Z" fill="#d9483f" stroke="none"/><g fill="#ffe89a"><circle cx="-5" cy="-18" r="3.4"/><circle cx="5" cy="-18" r="3.4"/><circle cy="-20" r="4"/></g></g>');}
 yukaA(R2+.028,R2+.038,54.5,98,0,'rgba(255,226,150,.4)',0);hakoA(55,98,.038,.055,0,40,'#8a5f3e','#f2e3cc','#c9b294');{const r=R2+.038,g=c(r,55),q=c(R2+.055,55);kabeA(r,55,98,0,6,'#fff0b8',0);kabeA(r,55,98,34,40,'#6b4630',.5);for(let a=60;a<98;a+=5)kabeA(r,a,a+.2,7,33,'#dcc8a8',0);}
 {const a=61.5,b=68.5,d=.041,e=.053;hakoA(a,b,d,e,40,48,'#4a4644','#262322','#1a1817');kabeA(R2+e,a,b,48,76,'#fff6d8',.5);for(let i=0;i<21;i++)ten(c(R2+.05-(i%3)*.0025,a+.7+(i%7)*.93,51+(i/7|0)*4+(i%2)*2),`<circle r="3.2" fill="${i%3?'#ffe48a':'#fff3bf'}" stroke="#c9973a" stroke-width=".5"/>`);P([c(R2+d,b,48),c(R2+e,b,48),c(R2+e,b,76),c(R2+d,b,76)],'rgba(222,240,246,.3)');kabeA(R2+d,a,b,48,76,'rgba(222,240,246,.3)');hakoA(a-.3,b+.3,d-.001,e,76,84,'#4a4644','#b8433a','#1a1817');}
 hako5(c(R2+.043,57,40),.9);hako5(c(R2+.043,59.6,40),.8);hako5(c(R2+.043,71.5,40),.9);
 // 並ぶための柱と赤いひも
 {const L5=[58,64,70].map(a=>c(R2+.017,a));for(const q of L5)o.push(`<path d="M${s(q)}v-24" stroke="#d8dbe0" stroke-width="2.200"/><ellipse cx="${q[0]}" cy="${q[1]}" rx="5" ry="2" fill="#d8dbe0" stroke="${LN}" stroke-width=".6"/>`);for(let i=0;i<2;i++){const a=L5[i],b=L5[i+1];o.push(`<path d="M${s([a[0],a[1]-23])}Q${s([(a[0]+b[0])/2,(a[1]+b[1])/2-13])} ${s([b[0],b[1]-23])}" fill="none" stroke="#c9473f" stroke-width="2.600"/>`);}}
 P([...ko(R2,EA,EB),...ko(R2,EB,EA,EK)],'url(#akari)',0);o.push('</g>');}
// トイレへの通路：「トイレはすぐじゃなくて、奥に隠れてるもんなんだよ。そこに通路作って、奥にトイレある案内を」（12/30）。トイレの入り口は見せない。すぐに入り口が見える版：dougu/_bak_1230_mall/mall_3kai_7_toire_sugu.js
const hito=`<g fill="#3f7fc1"><circle cy="-20" r="4"/><path d="M-5 -15H5V-4H3V5H.5V-4H-.5V5H-3V-4H-5Z"/></g><g transform="translate(17 0)" fill="#d9485f"><circle cy="-20" r="4"/><path d="M-3 -15H3L8 -3H-8ZM-3 -3H-.6V5H-3ZM.6 -3H3V5H.6Z"/></g>`;
naka(.772,.843,1.5,'#f1e4cd','#e3d2b4',()=>{
 for(let v=T+.09;v<1.4;v+=.09)o.push(`<path d="M${s(p(.7,v))}L${s(p(.843,v))}" stroke="#cdb894" stroke-width=".8"/>`);
 yoko(.843,T,1.4,0,26,'#d9c29c',.5);yoko(.843,T,1.4,26,29,'#a8835a',.4);
 // 奥ほど暗くする
 o.push('<defs><linearGradient id="oku" x1="1" y1="0" x2="0" y2="0"><stop offset=".1" stop-color="#5a3c22" stop-opacity="0"/><stop offset="1" stop-color="#5a3c22" stop-opacity=".5"/></linearGradient></defs>');P([p(.772,T),p(.843,T),p(.843,T,AK),p(.772,T,AK)],'url(#oku)',0);
 // 「トイレの案内あり過ぎ！」（12/30）：案内は上の看板「この奥」1 枚だけ。壁の案内板と、映画館の壁の「左にトイレ」は外した。3 枚の版：dougu/_bak_1230_mall/mall_3kai_9_annai_3mai.js
});
// 猫カフェ：キャットタワー・ソファ・丸い机と、猫
const maru=(u,v,h,r,c)=>{const q=p(u,v,h),g=p(u,v);o.push(`<ellipse cx="${g[0]}" cy="${g[1]}" rx="${r*.6}" ry="${r*.24}" fill="#8a6340"/><path d="M${s(g)}V${q[1].toFixed(1)}" stroke="#6b4a33" stroke-width="4"/><ellipse cx="${q[0]}" cy="${q[1]+2.5}" rx="${r}" ry="${r*.42}" fill="#a8743f" stroke="${LN}" stroke-width=".8"/><ellipse cx="${q[0]}" cy="${q[1]}" rx="${r}" ry="${r*.42}" fill="${c}" stroke="${LN}" stroke-width=".8"/>`);};
const tawa=(u,v,c)=>{for(const [du,dv,h] of [[.03,.05,92],[.008,.02,62],[.034,.01,34]]){const a=p(u+du,v+dv),b=p(u+du,v+dv,h);o.push(`<path d="M${s(a)}L${s(b)}" stroke="${LN}" stroke-width="7.4"/><path d="M${s(a)}L${s(b)}" stroke="#e6cfa4" stroke-width="5.8"/>`);hako(u+du-.013,u+du+.013,v+dv-.035,v+dv+.035,h,h+5,c,c,c,.8);}};
// 寝ている猫・クッション・猫のベッド
const nete=(q,c,k=1)=>ten(q,`<g transform="scale(${k})" stroke="${LN}" stroke-width=".8" stroke-linejoin="round"><ellipse cy="-5" rx="13" ry="6.500" fill="${c}"/><path d="M12 -4Q14 2 3 1" fill="none" stroke-width="4"/><path d="M12 -4Q14 2 3 1" fill="none" stroke="${c}" stroke-width="2.600" stroke-linecap="round"/><path d="M-14 -8L-14 -15L-10 -12H-6L-2 -15L-2 -8Q-3 -3 -8 -3Q-13 -3 -14 -8Z" fill="${c}"/><path d="M-11.500 -8q1.200 1.200 2.400 0M-6.500 -8q1.200 1.200 2.400 0" fill="none"/></g>`);
const zabu=(u,v,c,r=15)=>ten(p(u,v),`<ellipse cy="1" rx="${r+1}" ry="${r*.44}" fill="rgba(90,55,25,.2)"/><ellipse cy="-2" rx="${r}" ry="${r*.42}" fill="${c}" stroke="${LN}" stroke-width=".8"/><ellipse cy="-4" rx="${r*.8}" ry="${r*.27}" fill="rgba(255,255,255,.3)"/>`);
const kappu=(u,v)=>ten(p(u,v,26),`<path d="M-5 -8H5V-2Q5 1 0 1Q-5 1 -5 -2Z" fill="#fff" stroke="${LN}" stroke-width=".8"/><path d="M5 -6q5 0 0 5" fill="none" stroke="${LN}"/>`);
const isu=(u0,u1,v0,v1)=>{kage(u0-.004,u1+.006,v0-.02,v1);hako(u0,u1,v1-.05,v1,0,36,'#8db5b0','#7ba7a1','#5c827d');hako(u0,u1,v0,v1-.05,0,19,'#a5cac5','#739c97','#5c827d');};
const dan=(u,v,h,q,c,m)=>{hako(u,u+.042,DN-.075,DN,h,h+5,'#d9b27c','#b98d54','#a87d48',.6);q(p(u+.021,DN-.04,h+5),c,.8,m);};
// 「猫カフェ MOCHAを参考にして」（12/30）：造りだけ借りる（名前・ロゴは使わない）。まん中に板を組んだ大きな木と丸い台、枝から下がる金色の明かりと鳥かごの形のベッド、壁に沿った長いソファとクッション、寄せ木の床、雑誌の棚。前の中身（桃色のじゅうたん）：dougu/_bak_1230_mall/mall_3kai_12_neko_jutan.js
// 床：寄せ木（長さ 4・幅 1 の板をたがい違いに）。ふちの線だけで、壁は無し
ue(L,NB,T,DN,0,'#e8cda2',.8);o.push(`<defs><clipPath id="nekoyuka"><polygon points="${J([p(L,T),p(NB,T),p(NB,DN),p(L,DN)])}"/></clipPath></defs><g clip-path="url(#nekoyuka)">`);
{const a=.012,b=.047,I=['#e8cda2','#dfbf8e','#efd8b2','#d8b581'];for(let j=-5;j<28;j++)for(let k=-4;k<9;k++){const x=j+k*8,y=j;[[x,y,4,1],[x-1,y,1,4]].forEach(([X,Y,w,h],n)=>{if(X>43||X+w<0)return;ue(L+X*a,L+(X+w)*a,T+Y*b,T+(Y+h)*b,0,I[(j*3+k*5+n*2+40)%4],0);});}}
o.push('</g>');P([p(L,T),p(NB,T),p(NB,T+.022),p(L+.006,T+.022),p(L+.006,DN),p(L,DN)],'#a87d48',.6);
// 壁：下は縦の細い板
mae(L,NB,DN,0,52,'#d9b688',.6);for(let u=L+.0066;u<NB;u+=.0066)mae(u,u+.0016,DN,0,52,'#b98f5c',0);mae(L,NB,DN,52,55,'#a87d48',.4);
yoko(NB,T,DN,0,52,'#c9a474',.6);for(let v=T+.026;v<DN;v+=.026)yoko(NB,v,v+.007,0,52,'#a87d48',0);yoko(NB,T,DN,52,55,'#8f6a3c',.4);
dan(.665,DN,108,neko,'#fff',1);dan(.715,DN,84,nete,'#d99a55');
[[.90,78],[1.06,98],[1.22,116],[1.38,98],[1.54,80]].forEach(([v,h],i)=>{hako(NB-.022,NB,v,v+.1,h,h+5,'#e6cfa4','#c9a26c','#b98d54',.6);if(i%2===0)neko(p(NB-.012,v+.05,h+5),['#d99a55','','#fff','','#6b6f78'][i],.8,i===2?1:-1);});
// 雑誌の棚（奥の左）
kage(.275,.375,DN-.09,DN);tana(.28,.37,DN-.06,DN,92,4,['#d98f76','#8db5b0','#f0e6d6','#e7c480','#9db877','#c9a0b4','#6b6f78'],'#e0bd8a','#b98d54');neko(p(.31,DN-.03,92),'#d99a55',.85);
// 壁に沿った長いソファ：奥と右。クッションを並べる
const kush=(g,u,v,h,c,n)=>g(u,v,h,`<g transform="rotate(${n%2?9:-8})"><rect x="-9" y="-17" width="18" height="17" rx="4" fill="${c}" stroke="${LN}" stroke-width=".8"/>${n%3===0?'<path d="M-4.500 -16V-1M0 -16V-1M4.500 -16V-1" stroke="rgba(90,55,25,.3)" stroke-width="1.200"/>':''}</g>`),KI=['#fff6e6','#c9b79e','#8f9d7c','#f0dcc0','#7c8791','#e7c480'];
kage(.40,.76,DN-.24,DN);hako(.405,.755,DN-.17,DN,0,9,'#b98d54','#b98d54','#a87d48',.7);hako(.405,.755,DN-.045,DN,9,42,'#a9b797','#93a381','#7f8f6e',.8);hako(.405,.755,DN-.17,DN-.045,9,23,'#b9c6a8','#93a381','#7f8f6e',.8);
for(let i=1;i<6;i++)o.push(`<path d="M${s(p(.405+i*.058,DN-.17,9))}L${s(p(.405+i*.058,DN-.17,23))}L${s(p(.405+i*.058,DN-.045,23))}" stroke="#7f8f6e" stroke-width="1" fill="none"/>`);
for(let i=0;i<13;i++)if(i!==3&&i!==8)kush(men,.425+i*.0225,DN-.06,24,KI[(i*5)%6],i);nete(p(.493,DN-.11,23),'#fff',.95);
hako(.700,NB,1.02,DN-.16,0,9,'#b98d54','#b98d54','#a87d48',.7);hako(NB-.016,NB,1.02,DN-.03,9,42,'#a9b797','#93a381','#7f8f6e',.8);hako(.700,NB-.016,1.02,DN-.045,9,23,'#b9c6a8','#93a381','#7f8f6e',.8);
P([p(.7008,DN-.17,23.5),p(.7008,DN-.05,23.5),p(.68,DN-.05,23.5),p(.68,DN-.17,23.5)],'#b9c6a8',0);
for(let i=0;i<4;i++)o.push(`<path d="M${s(p(.700,1.17+i*.16,9))}L${s(p(.700,1.17+i*.16,23))}L${s(p(NB-.016,1.17+i*.16,23))}" stroke="#7f8f6e" stroke-width="1" fill="none"/>`);
for(let i=8;i>=0;i--)if(i!==2&&i!==6)kush(migi,NB-.022,1.07+i*.078,24,KI[(i*5+2)%6],i);nete(p(.722,1.53,23),'#d99a55',.95);neko(p(.722,1.23,23),'#fff',.95,-1);
// 小さな丸い机と丸いいす
const tsukue=(u,v)=>{maru(u,v,30,17,'#f3dcb0');ten(p(u-.004,v,30),`<path d="M-4 -7H4V-2Q4 1 0 1Q-4 1 -4 -2Z" fill="#fff" stroke="${LN}" stroke-width=".8"/><path d="M4 -5q4 0 0 4" fill="none" stroke="${LN}"/>`);},maruisu=(u,v,k)=>{const g=p(u,v);o.push(`<ellipse cx="${g[0]}" cy="${g[1]+1}" rx="13" ry="5.500" fill="rgba(90,55,25,.2)"/><path d="M${g[0]-11} ${g[1]-13}V${g[1]-2}A11 4.600 0 0 0 ${g[0]+11} ${g[1]-2}V${g[1]-13}" fill="#c9a474" stroke="${LN}" stroke-width=".8"/><ellipse cx="${g[0]}" cy="${g[1]-14}" rx="11.500" ry="5" fill="${k}" stroke="${LN}" stroke-width=".8"/>`);};
tsukue(.45,1.56);tsukue(.575,1.55);tsukue(.655,1.36);
maruisu(.315,1.50,'#b9c6a8');tsukue(.35,1.46);maruisu(.388,1.42,'#f0dcc0');
// まん中：丸い台と、板を組んだ大きな木
{const g=p(.495,1.2),X=g[0],Y=g[1],m=(x,y)=>[X+x,Y+y];
o.push(`<ellipse cx="${X}" cy="${Y+3}" rx="106" ry="38" fill="rgba(90,55,25,.18)"/><path d="M${X-98} ${Y-18}V${Y-2}A98 34 0 0 0 ${X+98} ${Y-2}V${Y-18}" fill="#c9a06a" stroke="${LN}" stroke-width="1"/>`);
for(let i=-9;i<=9;i++){const x=98*Math.sin(i*Math.PI/20),y=34*Math.cos(i*Math.PI/20);o.push(`<path d="M${X+x} ${Y-18+y}v16" stroke="#a87d48" stroke-width=".9"/>`);}
o.push(`<ellipse cx="${X}" cy="${Y-18}" rx="98" ry="34" fill="#ecd3a6" stroke="${LN}" stroke-width="1"/><ellipse cx="${X}" cy="${Y-18}" rx="87" ry="29" fill="#c4cfb2" stroke="#a9b797" stroke-width="1"/>`);
nete(m(-58,-20),'#6b6f78',1.05);neko(m(52,-26),'#d99a55',1.05,-1);
const B=Y-20;o.push(`<g transform="translate(${X} ${B}) scale(1.2) translate(${-X} ${-B})">`);const hon=(x0,y0,x1,y1,w,k)=>[LN,k].forEach((q,n)=>o.push(`<path d="M${(X+x0).toFixed(1)} ${(B+y0).toFixed(1)}L${(X+x1).toFixed(1)} ${(B+y1).toFixed(1)}" stroke="${q}" stroke-width="${n?w:w+1.7}" stroke-linecap="${n?'butt':'butt'}"/>`)),saki=[],G=['#e6cfa4','#d9b27c','#c99a62'];
const go=(x,y,a,l,w,d)=>{const r=a*Math.PI/180,x1=x+Math.cos(r)*l,y1=y-Math.sin(r)*l*.86;if(d<2){const n=a>90?1:-1;go(x1,y1,a+n*24,l*.68,w*.7,d+1);go(x1,y1,a-n*30,l*.62,w*.7,d+1);}else saki.push([x1,y1]);hon(x,y,x1,y1,w,G[d]);};
[[118,-12],[64,12],[142,-9],[38,9],[164,-6],[17,6]].forEach(([a,x],i)=>go(x*.6,-74-(i<2?12:i<4?6:0),a,i<2?40:44,7.4,0));
for(const [x0,x1,x2] of [[-19,-9,-11],[19,9,11],[-10,-4.500,-5],[10,4.500,5],[0,0,0]]){hon(x0,x0?2:4,x1,-40,8,x0<0?'#e6cfa4':x0?'#c99a62':'#d9b27c');hon(x1,-39,x2,-86,7.4,x0<0?'#e6cfa4':x0?'#c99a62':'#d9b27c');}
hon(-13,-40,13,-40,5,'#b98d54');hon(-13,-64,13,-64,5,'#b98d54');
// 木の途中の台と猫
for(const [x,y,c,k] of [[-30,-46,'#fff',1],[31,-58,'#6b6f78',-1]]){o.push(`<ellipse cx="${X+x}" cy="${B+y+3}" rx="19" ry="7" fill="#b98d54" stroke="${LN}" stroke-width=".9"/><ellipse cx="${X+x}" cy="${B+y}" rx="19" ry="7" fill="#f3dcb0" stroke="${LN}" stroke-width=".9"/>`);neko(m(x,B-Y+y+1),c,.95,k);}
// 枝の先から下がる金色の明かり
saki.forEach(([x,y],i)=>{if(i%2||Math.abs(x)>84)return;const l=10+(i*7)%19,a=X+x,b=B+y;o.push(`<path d="M${a} ${b}v${l}" stroke="#5b4636" stroke-width=".9"/><circle cx="${a}" cy="${b+l+9}" r="13" fill="#ffe9a8" opacity=".4"/><path d="M${a-1.800} ${b+l}h3.600q.6 5 4.400 9h-12.400q3.800 -4 4.400 -9z" fill="#dfae45" stroke="${LN}" stroke-width=".8"/><circle cx="${a}" cy="${b+l+10}" r="2.400" fill="#fff8dc"/>`);});
// 鳥かごの形のベッド
for(const [x,y,l,c] of [[-92,-112,26,'#d99a55'],[90,-108,22,'#fff']]){const a=X+x,b=B+y+l;o.push(`<path d="M${a} ${b-l}V${b}" stroke="#5b4636" stroke-width="1.200"/><path d="M${a-19} ${b+38}V${b+20}Q${a-19} ${b} ${a} ${b}Q${a+19} ${b} ${a+19} ${b+20}V${b+38}M${a} ${b}V${b+34}" fill="rgba(255,250,235,.35)" stroke="#8a6a3a" stroke-width="1.700"/><ellipse cx="${a}" cy="${b+38}" rx="20" ry="7" fill="#f0dcc0" stroke="${LN}" stroke-width=".9"/>`);nete([a,b+39],c,.95);o.push(`<path d="M${a-10} ${b+43}V${b+20}Q${a-10} ${b+4} ${a} ${b}Q${a+10} ${b+4} ${a+10} ${b+20}V${b+43}" fill="none" stroke="#8a6a3a" stroke-width="1.300"/><path d="M${a-20} ${b+38}A20 7 0 0 0 ${a+20} ${b+38}" fill="none" stroke="#8a6a3a" stroke-width="2.200"/>`);}
o.push('</g>');}
// 手前：受付の台、机、猫
kage(.655,.755,.78,.96);hako(.665,.745,.82,.92,0,38,'#f3dcb0','#c9a474','#b08a58');for(let u=.671;u<.744;u+=.0066)mae(u,u+.0016,.82,3,35,'#a87d48',0);hako(.715,.735,.85,.89,38,54,'#6b6f78','#4b4f55','#3a3e44',.6);{const q=p(.685,.87,38);o.push(`<path d="M${q[0]-5} ${q[1]}l1 -8h8l1 8z" fill="#fff" stroke="${LN}" stroke-width=".8"/><path d="M${q[0]} ${q[1]-8}q-8 -4 -7 -11q7 1 7 11q0 -11 8 -12q1 8 -8 12" fill="#8fae72" stroke="${LN}" stroke-width=".7"/>`);}
maruisu(.535,.86,'#f0dcc0');tsukue(.572,.84);maruisu(.61,.81,'#b9c6a8');
maruisu(.305,.96,'#f0dcc0');tsukue(.342,.93);maruisu(.38,.90,'#b9c6a8');neko(p(.38,.90,15),'#fff',.9,-1);
neko(p(.445,.84),'#6b6f78',1.05);{const q=p(.47,.81);o.push(`<circle cx="${q[0].toFixed(1)}" cy="${(q[1]-4).toFixed(1)}" r="4.500" fill="#e4574c" stroke="${LN}" stroke-width=".8"/>`);}nete(p(.29,1.2),'#d99a55',1);

lay('3_shoumen');
// 店の間の壁
for(const x of [CU])o.push(`<path d="M${s(p(x,T))}L${s(p(x,T,H))}" stroke="${LN}" stroke-width=".8"/>`);
// 映画館の入り口の両わきの、光るポスター
{const G=['<path d="M-7 -8L0 -30L7 -8Z" fill="#e4574c"/><circle cy="-36" r="4" fill="#fff"/>','<circle cy="-30" r="8" fill="#fff6d8"/><path d="M-11 -6Q0 -20 11 -6Z" fill="#4f8f6a"/>','<path d="M-9 -8L-3 -24L2 -14L6 -20L10 -8Z" fill="#5a4a86"/><circle cx="4" cy="-34" r="4.500" fill="#fff6d8"/>'];
for(const [a,k,g] of [[7.2,'#f3c27a',0],[81,'#8ec3d8',1]]){kabeA(R2,a,a+5,38,98,'#ffe9b0',.9);kabeA(R2,a+.45,a+4.55,42,94,k,0);menA(R2,a+2.5,49,G[g]);}
yoko(CU+R2,CV-.24,CV-.12,38,98,'#ffe9b0',.9);yoko(CU+R2,CV-.229,CV-.131,42,94,'#c9b2e0',0);migi(CU+R2,CV-.18,49,G[2]);}
// 猫カフェの正面と左の面は無し（上の「壁を取り払って」）。右の壁の手前の切り口
mae(NB-.004,NB+.004,T,0,H,fu,.8);
for(const x of []){const q=p(x,T,84);o.push(`<ellipse cx="${q[0]}" cy="${q[1]}" rx="15" ry="24" fill="#ffe9a8" opacity=".35"/><path d="M${q[0]-3} ${q[1]-7}h6v14h-6z" fill="#fff3c8" stroke="${LN}" stroke-width=".8"/>`);}
waku(.772,.843,'#c9ab7e');for(const a of [EA,EB])kabeA(R2,a-.4,a+.4,0,EK,'#1c1918',.6);
// 正面の壁の上のふち（屋根は無し）
P([p(L,DN,H),p(L+.009,DN,H),p(L+.009,2.8,H),p(L,2.8,H)],fu,.9);P([p(NB,T,H),p(CU,T,H),...ko(R2,0,90,H),p(CU+R2,HA,H),p(CU+R2+.009,HA,H),...ko(R2+.009,90,0,H),p(CU,T+.035,H),p(NB,T+.035,H)],fu,.9);
// 看板：猫カフェは耳の付いた形
{men(.478,DN-.02,96,`<path transform="scale(1.2)" d="M-78 0V-26Q-78 -32 -72 -32L-66 -48L-50 -32H50L66 -48L72 -32Q78 -32 78 -26V0Q78 4 74 4H-74Q-78 4 -78 0Z" fill="#fff7ea" stroke="${LN}" stroke-width="1.2" stroke-linejoin="round"/><path transform="scale(1.2)" d="M-66 -42L-69 -33H-57ZM66 -42L69 -33H57Z" fill="#f4a9bd"/><text y="-8" text-anchor="middle" font-family="'Yu Gothic UI',Meiryo,sans-serif" font-weight="700" font-size="27" letter-spacing="6" fill="#8a5a3a">猫カフェ</text>`);}
ita(.768,.847,AK+5,H-7,'#ffffff','#d5d0c4');men(.7795,T-.02,AK+17,'<g transform="scale(.72)">'+hito+'</g>');ji(.823,T-.02,AK+14,'この奥','#333',13.5,1);
// 映画館：入り口の上に、弧に沿った黒い帯と白く光る看板。名前は仮の文字
{const r=R2-.008;yukaA(r,R2,1,90,H+8,'#3a3533',.8);P([c(r,1,EK),c(R2,1,EK),c(R2,1,H+8),c(r,1,H+8)],'#141211');ue(CU+r,CU+R2,HA,CV,H+8,'#3a3533',.8);yoko(CU+r,HA,CV,EK,H+8,'#1c1918',0);kabeA(r,1,90,EK,H+8,'#1c1918',0);
o.push(`<path d="M${[...ko(r,1,90,EK),p(CU+r,HA,EK)].map(s).join('L')}M${[...ko(r,1,90,H+8),p(CU+r,HA,H+8)].map(s).join('L')}" fill="none" stroke="${LN}" stroke-width="1"/>`);
menA(r,34,EK+18,'<g transform="scale(.8)"><path d="M-24 -17H24V17H-24Z" fill="#fff3dc"/><path d="M-15 -10H15V10H-15Z" fill="#1c1918"/><path d="'+[-13,-5,3,11].map(y=>`M-21.500 ${y}h3.500v3h-3.500zM18 ${y}h3.500v3h-3.500z`).join('')+'" fill="#1c1918"/><path d="M-4 -6L6 0L-4 6Z" fill="#ffe08a"/></g>');
[...'映画館'].forEach((k,i)=>menA(r,43+i*7.6,EK+8,`<text text-anchor="middle" font-family="'Yu Gothic UI',Meiryo,sans-serif" font-weight="700" font-size="30" fill="#ffffff">${k}</text>`));}

lay('3_tsuuro');
// 「映画館前の椅子は、ガラスの前にガラスと平行に並べて」（12/30）：ふちの線 FU の傾きに合わせた長いす。x＝左の端（画面の座標）
const fuchiY=x=>{const i=FU.findIndex((q,k)=>k>7&&q[0]>=x),a=FU[i-1],b=FU[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);};
const nagaisu=(x,[c1,c2,c3,c4])=>{const U1=p(1,0),O=p(0,0),V1=p(0,1),ux=U1[0]-O[0],uy=U1[1]-O[1],vx=V1[0]-O[0],vy=V1[1]-O[1],det=ux*vy-uy*vx,dx=90,dy=fuchiY(x+90)-fuchiY(x);
 let a=(dx*vy-dy*vx)/det,b=(ux*dy-uy*dx)/det*YV;const n=Math.hypot(a,b);a/=n;b/=n;const muki=(m,k)=>[m*ux+k/YV*vx,m*uy+k/YV*vy],Lv=muki(a*.078,b*.078),Dv=muki(-b*.027,a*.027),A=[x+Dv[0]*.45,fuchiY(x)+Dv[1]*.45-3],q=(k,d,h)=>[A[0]+Lv[0]*k+Dv[0]*d,A[1]+Lv[1]*k+Dv[1]*d-h],m=(d,f)=>o.push(`<path d="${d}" fill="${f}" stroke="${LN}" stroke-width=".9" stroke-linejoin="round"/>`),mid=(i,j,e,f)=>[(i[0]+j[0])/2+e,(i[1]+j[1])/2+f];
 P([q(-.04,-.15,0),q(1.04,-.15,0),q(1.04,1.1,0),q(-.04,1.1,0)],'rgba(90,55,25,.16)',0);P([q(.05,.1,0),q(.95,.1,0),q(.95,.1,8),q(.05,.1,8)],'#3e4247',.6);P([q(.95,.1,0),q(.95,.9,0),q(.95,.9,8),q(.95,.1,8)],'#33363b',.6);
 for(const [k0,k1] of [[0,.5],[.5,1]]){const B=q(k0,0,8),C=q(k1,0,8),D=q(k1,1,8),E=q(k0,1,8),up=z=>[z[0],z[1]-15],B2=up(B),C2=up(C),D2=up(D),E2=up(E);
  m(`M${s(C)}L${s(D)}Q${s(mid(D,D2,2.5,0))} ${s(D2)}L${s(C2)}Q${s(mid(C,C2,1.5,0))} ${s(C)}Z`,c3);m(`M${s(B)}L${s(C)}Q${s(mid(C,C2,1.5,0))} ${s(C2)}L${s(B2)}Q${s(mid(B,B2,-2.5,0))} ${s(B)}Z`,c2);
  m(`M${s(B2)}Q${s(mid(B2,C2,0,-1))} ${s(C2)}Q${s(mid(C2,D2,1,-1.5))} ${s(D2)}Q${s(mid(D2,E2,0,-3))} ${s(E2)}Q${s(mid(E2,B2,-1,-1.5))} ${s(B2)}Z`,c1);
  const c0=mid(B2,D2,0,-1);o.push(`<path d="M${s(mid(B2,E2,6,-1))}Q${s(mid(B2,D2,0,-6))} ${s(mid(C2,D2,-6,-1))}" fill="none" stroke="${c4}" stroke-width="2.600" stroke-linecap="round" opacity=".7"/><ellipse cx="${c0[0].toFixed(1)}" cy="${c0[1].toFixed(1)}" rx="2.200" ry="1.200" fill="${c3}"/>`);}};
nagaisu(1530,['#d98f76','#c4775e','#a9614a','#efb7a3']);nagaisu(1665,['#8db5b0','#739c97','#5c827d','#b9d6d2']);

// ふちのガラス：手前は下りの渡り通路の所だけ、左はエスカレーターの所だけ開ける
lay('3_garasu');
{const R=26,te=(a,b)=>{P([a,b,[b[0],b[1]-R],[a[0],a[1]-R]],'rgba(205,226,232,.42)',0);const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/40)),at=k=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];if(Math.abs(b[0]-a[0])>16)for(let i=0;i<n;i++){const c=at((i+.35)/n),d=at((i+.55)/n);P([[c[0]+8,c[1]-R+2],[d[0]+8,d[1]-R+2],[d[0]-4,d[1]-1],[c[0]-4,c[1]-1]],'rgba(255,255,255,.35)',0);}for(let i=0;i<=n;i++){const c=at(i/n);P([[c[0]-1.1,c[1]],[c[0]+1.1,c[1]],[c[0]+1.1,c[1]-R],[c[0]-1.1,c[1]-R]],'#8d98a1',.5);}o.push(`<path d="M${s(a)}L${s(b)}" stroke="#71808c" stroke-width="1.6"/><path d="M${s([a[0],a[1]-R-1])}L${s([b[0],b[1]-R-1])}" stroke="#6b4a33" stroke-width="4"/><path d="M${s([a[0],a[1]-R-1.5])}L${s([b[0],b[1]-R-1.5])}" stroke="#c9946a" stroke-width="2.2"/>`);};
te(p(0,2.8),p(0,VL+.1));te(p(0,VL+.1),p(HF[3][0],HF[3][1]));te(p(HF[3][0],HF[3][1]),p(.026,VL));te(p(.026,VL),p(.068,VL));te(p(TU,VL),p(TU,E));te(p(TU,E),p(CU,E));
// 弧のガラス。エスカレーターの着く所だけ開ける（左わきの手すりは mall_2kai.js）
const teA=(r,a,b)=>{const n=Math.max(1,Math.round((b-a)*r/1.95));for(let i=0;i<n;i++)te(c(r,a+(b-a)*i/n),c(r,a+(b-a)*(i+1)/n));};teA(R1,0,K1);te(p(.98,VE),c(R0,A0));for(let i=0;i<FU.length-1;){const j=i<8?i+4:Math.min(i+2,FU.length-1);te(FU[i],FU[j]);i=j;}}
};
