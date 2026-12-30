// モールの 1 階（床と平行な組み直し）。2026-12-30「一階の床と平行でない部分を修正し、１階くらいのクオリティで全て仕上げて欲しい」
// 店の正面は今の絵を平行な面へ引き直した物（dougu/mall/heikou.mjs）、屋台・机・木は切り分けた物（mall_an/kiri）を床の上の同じ場所へ。場所は u・v・h（mall_2kai.js と同じ）。v のマイナスが広場
window.kai1=()=>{
const {F1,U,V,H1}=window.MALL,LN='#5b4636',o=[];
const p=(u,v,h=0)=>[F1[0]+u*U[0]+v*V[0],F1[1]+u*U[1]+v*V[1]-h],s=q=>q.map(n=>n.toFixed(1)).join(' '),J=L=>L.map(q=>q.map(n=>n.toFixed(1)).join()).join(' ');
const P=(L,f,w=.9)=>o.push(`<polygon points="${J(L)}" fill="${f}" stroke="${w?LN:'none'}" stroke-width="${w}" stroke-linejoin="round"/>`),l=(a,b,c,w)=>o.push(`<path d="M${s(a)}L${s(b)}" stroke="${c}" stroke-width="${w}" fill="none"/>`);
const mae=(u0,u1,v,h0,h1,f,w)=>P([p(u0,v,h0),p(u1,v,h0),p(u1,v,h1),p(u0,v,h1)],f,w),yoko=(u,v0,v1,h0,h1,f,w)=>P([p(u,v0,h0),p(u,v1,h0),p(u,v1,h1),p(u,v0,h1)],f,w),ue=(u0,u1,v0,v1,h,f,w)=>P([p(u0,v0,h),p(u1,v0,h),p(u1,v1,h),p(u0,v1,h)],f,w);
const hako=(u0,u1,v0,v1,h0,h1,a,b,c,w=.8)=>{yoko(u0,v0,v1,h0,h1,c,w);mae(u0,u1,v0,h0,h1,b,w);ue(u0,u1,v0,v1,h1,a,w);};
const kage=(u0,u1,v0,v1)=>ue(u0,u1,v0,v1,0,'rgba(90,55,25,.15)',0);
const mado=(h)=>{const r=o.splice(0).join('');return r;};
const L0=-.09,T0=-2.1,R0=1.25,V9=1.35;   // 土台の左・手前・右・奥
// ==== 床と土台
o.push('<defs><linearGradient id="yk1" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#f2d2ae"/><stop offset=".5" stop-color="#f6dcbb"/><stop offset="1" stop-color="#ecc9a0"/></linearGradient><clipPath id="yuka1"><polygon points="'+J([p(L0,T0),p(R0,T0),p(R0,0),p(0,0),p(0,V9),p(L0,V9)])+'"/></clipPath></defs>');
P([p(L0,V9,-26),p(L0,T0,-26),p(R0,T0,-26),p(R0,T0,-50),p(L0,T0,-50),p(L0,V9,-50)],'rgba(60,110,90,.18)',0);
yoko(L0,T0,V9,-26,0,'#8d7058');mae(L0,R0,T0,-26,0,'#9a7a5e');yoko(L0,T0,V9,-6,0,'#c79a68',.5);mae(L0,R0,T0,-6,0,'#d9a970',.5);
P([p(L0,T0),p(R0,T0),p(R0,0),p(0,0),p(0,V9),p(L0,V9)],'url(#yk1)',1);
o.push('<g clip-path="url(#yuka1)">');
{const a=.0503,b=.2;for(let i=-2;i<26;i++)for(let k=-11;k<7;k++){const n=(i*7+k*13+300)%11;if(n<4)ue(i*a,i*a+a,k*b,k*b+b,0,['rgba(255,246,226,.75)','rgba(206,150,98,.34)','rgba(255,236,204,.55)','rgba(196,150,104,.3)'][n],0);}
// 「まて！　一階、なんでこんなにクオリティ下がった！」（12/30）：前の絵のような、縦に落ちる映りこみを足す
o.push('<filter id="utsuri"><feGaussianBlur stdDeviation="3 7"/></filter><g filter="url(#utsuri)">');for(let i=0;i<60;i++){const q=p(-.05+((i*37)%100)/100*1.02,-.12-((i*53)%100)/100*1.75),w=9+(i*7)%16,h=26+(i*11)%40;o.push(`<rect x="${(q[0]-w/2).toFixed(1)}" y="${q[1].toFixed(1)}" width="${w}" height="${h}" fill="${i%3?'#fff6e2':'#d9a26c'}" opacity="${i%3?.7:.34}"/>`);}o.push('</g>');
for(let i=-2;i<27;i++)l(p(i*a,T0),p(i*a,V9),'#c9976a',.9);for(let k=-11;k<8;k++)l(p(L0,k*b),p(R0,k*b),'#c9976a',.9);
// 店の明かりの映りこみ
P([p(0,0),p(.33,0),p(.33,-.32),p(0,-.32)],'rgba(255,190,190,.2)',0);P([p(.44,0),p(1,0),p(1,-.3),p(.44,-.3)],'rgba(255,214,140,.22)',0);P([p(0,0),p(0,V9),p(L0,V9),p(L0,0)],'rgba(255,226,160,.22)',0);}
o.push('</g>');
// ==== 店の正面
mae(0,1,0,0,H1,'#e9cfab');const im=(n,q,e='')=>`<image href="${n}" x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}" preserveAspectRatio="none" ${e}/>`;
{const A=p(0,0,H1),B=p(1,0,0);o.push(im('mall_an/h_mae.png',MALL.mae));
o.push(im('mall_an/h_hidari.png',MALL.hidari));
// 左：となりの店（同じ絵の写し）
const d=[-273*.9,V[1]*.9];o.push(`<g clip-path="url(#h1l)"><g transform="translate(${d.map(n=>n.toFixed(1))})">${im('mall_an/h_hidari.png',MALL.hidari)}</g></g><defs><clipPath id="h1l"><rect x="-300" y="0" width="381" height="1000"/></clipPath></defs>`);
l(p(0,0),p(0,0,H1),LN,1);l(p(0,0),p(1,0),LN,.7);l(p(0,0),p(0,V9),LN,.7);l(p(0,1),p(0,1,H1),LN,1);
// 看板の文字の無い右の端：柱
hako(.985,1,-.03,0,0,H1,'#f3dfc6','#efdcc0','#dcc09a');}
// ==== ステージ（右の壁 u=1、左向き）
{const A=-.2,B=-1.42,HW=H1+166-12,migi=(v,h,g)=>{const q=p(.998,v,h);o.push(`<g transform="matrix(1 ${V[1]/V[0]} 0 1 ${s(q)})">${g}</g>`)};
yoko(1,-2.4,0,0,HW,'#e3c7a3');yoko(1,-2.4,0,0,14,'#c9a57c',.6);for(let v=-2.2;v<0;v+=.4)yoko(1,v,v+.004,14,HW,'#cfae86',0);
// 幕と柱
for(const v of [A+.02,B-.16]){hako(.975,1,v,v+.13,0,HW,'#f3e3cc','#f0dcc0','#dcc09a');}
// 画面
yoko(.998,B+.1,A-.1,30,196,'#fff3e0',.8);o.push(`<defs><linearGradient id="gamen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a678d6"/><stop offset=".4" stop-color="#f2a7cf"/><stop offset="1" stop-color="#d458ae"/></linearGradient></defs>`);yoko(.997,B+.12,A-.12,34,192,'url(#gamen)',.6);
{const a=p(.997,(A+B)/2,112);o.push(`<g transform="matrix(1 ${V[1]/V[0]} 0 1 ${s(a)})"><ellipse rx="112" ry="52" fill="#ffe9e4" opacity=".55"/><path d="M-134 40Q-20 90 134 -30V79H-134Z" fill="#e886c6" opacity=".45"/><path d="M-134 -79H30Q-60 -50 -134 0Z" fill="#8d62c9" opacity=".4"/></g>`);}
for(const v of [A-.02,B+.02]){yoko(.99,v-.05,v+.05,20,205,'#cdb27c',.8);for(let i=-2;i<3;i++)yoko(.989,v+i*.02,v+i*.02+.003,22,203,'#a98f5c',0);}
// 台
kage(.80,1,B-.06,A+.04);hako(.82,.996,B,A,0,24,'#e3ab68','#8f5c33','#96623a',1);{for(let i=0;i<70;i++){const v=B+.03+((i*29)%100)/100*(A-B-.06),u=.825+((i*41)%100)/100*.13;l(p(u,v,24),p(Math.min(.994,u+.05),v,24),i%2?'rgba(150,92,44,.45)':'rgba(255,222,160,.6)',1.3);}for(let i=0;i<5;i++){const c=p(.9,A-.2-i*.21,24);o.push(`<ellipse cx="${c[0]}" cy="${c[1]}" rx="46" ry="17" fill="#fff0bd" opacity=".42"/>`);}}o.push('<g>');for(let v=B+.07;v<A;v+=.07)l(p(.82,v,24),p(.996,v,24),'#b57a42',1);o.push('</g>');yoko(.82,B,A,20,24,'#e0b57c',.4);
// 骨組みと照明
const hone=(a,b,w=9)=>{const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.round(Math.hypot(dx,dy)/13),L=Math.hypot(dx,dy),k=[Math.abs(dx)<2?w:0,Math.abs(dx)<2?0:w];let d=`M${s(a)}L${s(b)}M${s([a[0]+k[0],a[1]+k[1]])}L${s([b[0]+k[0],b[1]+k[1]])}`;for(let i=0;i<n;i++){const x=j=>[a[0]+dx*j/n,a[1]+dy*j/n],q=x(i),r=x(i+1);d+=i%2?`M${s([q[0]+k[0],q[1]+k[1]])}L${s(r)}`:`M${s(q)}L${s([r[0]+k[0],r[1]+k[1]])}`;}o.push(`<path d="${d}" stroke="#2f353c" stroke-width="3.200" fill="none"/><path d="${d}" stroke="#7f8992" stroke-width="1.200" fill="none"/>`);};
const TH=196,q=[p(.93,A-.05,24),p(.93,B+.05,24),p(.93,A-.05,TH),p(.93,B+.05,TH)];hone(q[2],q[0]);hone(q[3],q[1]);hone(q[2],q[3]);
for(let i=0;i<7;i++){const v=A-.14-i*.155,a=p(.93,v,TH-10);o.push(`<path d="M${s(a)}l-16 60h40l-14 -60z" fill="#ffe08a" opacity=".42"/><path d="M${s(a)}v7" stroke="#333" stroke-width="2"/><path d="M${(a[0]-7).toFixed(1)} ${(a[1]+7).toFixed(1)}l12 -3l4 13l-12 4z" fill="#3a3f46" stroke="#22262b"/><ellipse cx="${a[0]+1}" cy="${a[1]+20}" rx="6" ry="3" fill="#fff3c4" transform="rotate(-18 ${s([a[0]+1,a[1]+20])})"/>`);}
// スピーカー・マイク
for(const v of [A-.1,B+.14]){hako(.85,.878,v-.04,v+.04,24,78,'#4a5058','#33383f','#3d434b');for(const h of [37,60]){const g=p(.8495,v,h);o.push(`<ellipse cx="${g[0]}" cy="${g[1]}" rx="6.500" ry="8" fill="#1f2328" stroke="#6a727b"/>`);}}
{const g=p(.875,-.80,24);o.push(`<path d="M${s(g)}v-46m-9 47l9 -8l9 8" stroke="#33383f" stroke-width="2.400" fill="none"/><ellipse cx="${g[0]}" cy="${g[1]-49}" rx="4" ry="5" fill="#c9ced4" stroke="#33383f"/>`);}
// 赤いひも
{const L=[];for(let i=0;i<=6;i++)L.push(p(.785,A-(A-B)*i/6));for(let i=0;i<6;i++){const a=L[i],b=L[i+1];o.push(`<path d="M${s([a[0],a[1]-23])}Q${s([(a[0]+b[0])/2,(a[1]+b[1])/2-12])} ${s([b[0],b[1]-23])}" fill="none" stroke="#c9473f" stroke-width="2.600"/>`);}for(const q of L)o.push(`<ellipse cx="${q[0]}" cy="${q[1]}" rx="6" ry="2.600" fill="#8b939a" stroke="${LN}" stroke-width=".6"/><path d="M${s(q)}v-25" stroke="#6b737a" stroke-width="2.600"/>`);}
}
const ushiro=o.splice(0).join('');
// ==== 2 階の床（kai2 の前）
{const k=H1;ue(0,1.3,0,.45,k,'url(#g2)',0);ue(0,1,0,1,k,'url(#g2)',0);ue(-.0,.4,0,2.8,k,'url(#g2)',0);o.unshift('<defs><linearGradient id="g2" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#f3dfc1"/><stop offset="1" stop-color="#e6cba6"/></linearGradient></defs>');for(let u=.056;u<1;u+=.056)l(p(u,0,k),p(u,.43,k),'#cfae84',.9);for(let v=.14;v<2.8;v+=.14)l(p(0,v,k),p(v<.43?1:.14,v,k),'#cfae84',.9);}
const yuka2=o.splice(0).join('');
// ==== 2 階のふちとガラス、エスカレーター、広場の物（kai2 の後）
const EA0=.349,EB0=.434,RG=28;
P([p(0,2.8,H1+0),p(0,0,H1),p(1,0,H1),p(1,0,H1-9),p(0,0,H1-9),p(0,2.8,H1-9)],'#f3dfc6',.9);yoko(0,0,2.8,H1-9,H1,'#e3c6a1',.7);
const te=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/40)),at=k=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];P([a,b,[b[0],b[1]-RG],[a[0],a[1]-RG]],'rgba(200,226,230,.42)',0);for(let i=0;i<n;i++){const c=at((i+.35)/n),d=at((i+.55)/n);P([[c[0]+8,c[1]-RG+2],[d[0]+8,d[1]-RG+2],[d[0]-4,d[1]-1],[c[0]-4,c[1]-1]],'rgba(255,255,255,.38)',0);}for(let i=0;i<=n;i++){const c=at(i/n);l([c[0],c[1]],[c[0],c[1]-RG],'#66717a',2.6);l([c[0]-.4,c[1]],[c[0]-.4,c[1]-RG],'#c6cfd4',1);}l(a,b,'#6b737a',2);l([a[0],a[1]-RG],[b[0],b[1]-RG],'#6b4a33',4);l([a[0],a[1]-RG-.5],[b[0],b[1]-RG-.5],'#c9946a',2.2);};
te(p(0,2.8,H1),p(0,0,H1));te(p(0,0,H1),p(EA0,0,H1));te(p(EB0,0,H1),p(1,0,H1));
const garasu2=o.join('');   // ふちとガラスだけ（描いた 1 階に重ねる）
// 上り・下りの 2 台
{const v0=-.66,v1=0,N=14,R1=22,at=(u,k,h=0)=>p(u,v0+(v1-v0)*k,H1*k+h),q=(L)=>L.map(s);
kage(EA0-.012,EB0+.03,v0-.06,0);P([p(EA0,v0+.06),p(EA0,0),p(EA0,0,H1-6),at(EA0,.05,-4)],'#ecd3b0',1);
const ita=(u,al)=>{const t=[p(u,v0-.05,3),p(u,v0-.055,R1-7),p(u,v0-.052,R1+4),p(u,v0-.03,R1+4),at(u,.02,R1+4),at(u,1,R1+3),p(u,v1+.05,H1+R1+3),p(u,v1+.075,H1+R1+3),p(u,v1+.075,H1+4)].map(s),d=`M${t[0]}L${t[1]}Q${t[2]} ${t[3]}L${t[4]}L${t[5]}L${t[6]}Q${t[7]} ${t[8]}`;
P([p(u,v0-.05,2),p(u,v0-.05,R1+2),at(u,.02,R1+4),at(u,1,R1+3),p(u,v1+.07,H1+R1+1),p(u,v1+.07,H1+2),at(u,1,6),at(u,0,4)],`rgba(88,132,142,${al})`,0);P([p(u,v0-.05,0),p(u,v0-.05,5),at(u,.01,7),at(u,1,8),p(u,v1+.07,H1+5),p(u,v1+.07,H1),at(u,1,2),at(u,.01,0)],'#dde3e6',.8);
o.push(`<path d="${d}" fill="none" stroke="#39434b" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#8d98a1" stroke-width="1.3" stroke-linejoin="round" transform="translate(-.4 -.9)"/>`);};
const m=(EA0+EB0)/2;ue(EA0,EB0,v0-.05,v0,2,'#a9b3ba',.8);ue(EA0,EB0,0,.07,H1+1,'#a9b3ba',.8);ita(EB0,.6);
for(const [a,b] of [[m+.002,EB0],[EA0,m-.002]]){for(let i=N-1;i>=0;i--){const x=v0+(v1-v0)*i/N,y=v0+(v1-v0)*(i+1)/N,h=H1*(i+1)/N,g=H1*i/N;mae(a,b,x,g,h,'#27323d',.6);ue(a,b,x,y,h,'#4d5d6b',.6);mae(a+.0005,b-.0005,x,h-1.6,h-.4,'#e6c65a',0);}ita(a===EA0?EA0:m,.3);}}
// 切り分けた物を、床の上の同じ場所へ
const H=MALL.yuka,mv=(x,y)=>{const z=H[6]*x+H[7]*y+1;return [(H[0]*x+H[1]*y+H[2])/z,(H[3]*x+H[4]*y+H[5])/z];};
// 広場の並び：床のマス目に合わせて置き直す（u,v）。机は 3 列、植え込みは通路との境
const TSU=[],OKI={ki_esu:[.285,-.16],kanban1:[.575,-.07],kanban2:[.635,-.08],ue10:[.515,-.12],ue11:[.695,-.12],ue2:[.045,-.72],ue1:[.19,-.72],ue3:[.30,-.76],ue4:[.505,-.72],ue5:[.595,-.72],ue6:[.665,-1.62],ue7:[.725,-1.62],ue12:[.83,-1.57],ue8:[.02,-1.02],lamp1:[.265,-.8],lamp3:[.16,-1.42],lamp4:[.36,-1.12],lamp5:[.26,-1.68],lamp6:[.51,-1.42]};
[[-.98,[.13,.225,.32,.415,.51,.6],['kasa1','tsukue2','tsukue11','tsukue5','kasa3','tsukue13']],[-1.27,[.10,.20,.30,.41,.51,.6],['tsukue7','tsukue10','kasa2','tsukue6','tsukue14','tsukue16']],[-1.56,[.10,.20,.31,.41,.505,.595],['tsukue8','tsukue4','tsukue3','tsukue12','tsukue15','tsukue9']]].forEach(([v,us,n])=>us.forEach((u,i)=>TSU.push([u,v,/^kasa/.test(n[i])])));
const sono=/^(yatai|mon)/,nashi=/^(isu|rope|speaker|hachi1|saku|tsukue|kasa|mon|ki_ookii)/,R=MALL.kiri.filter(k=>!nashi.test(k.n)).map(k=>{const cx=k.x+k.w/2,a=k.ashi,O=OKI[k.n],g=/^mon/.test(k.n)?[cx+7,a-13]:k.n==='ki_fuku'?[523,583]:k.n==='ki_ookii'?[1361,253]:sono.test(k.n)?[cx,a]:O?p(...O):mv(cx,a),z=sono.test(k.n)||k.n==='ki_fuku'?1:O?1.04:Math.min(1.25,Math.max(1,(mv(cx+20,a-6)[0]-mv(cx-20,a+6)[0])/40));return {...k,X:g[0],Y:g[1],z};});
// 長いす（ステージ向き）
[.735,.69,.645].forEach((u,i)=>{const k=MALL.kiri.find(z=>z.n==='isu'+(i+1)),a=p(u,-.27),b=p(u,-1.33),W=b[0]-a[0],f=W/k.w,sl=(b[1]-a[1])/W-(k.h-34)/k.w;R.push({Y:p(u,-.8)[1]+1,f:()=>{kage(u-.004,u+.03,-1.35,-.27);o.push(`<g transform="matrix(${f.toFixed(3)} ${(sl*f).toFixed(3)} 0 1.12 ${a[0].toFixed(1)} ${(a[1]-36).toFixed(1)})"><image href="mall_an/kiri/${k.n}.png" width="${k.w}" height="${k.h}"/></g>`);}});});
// 前の版：箱で描いた長いす
if(0)for(const u of [.735,.69,.645])for(const v of [-.42,-.8,-1.18])R.push({Y:p(u,v-.14)[1]+1,f:()=>{const a=v-.15,b=v+.15;kage(u-.004,u+.03,a-.02,b);for(const w of [a+.03,b-.05])hako(u+.004,u+.02,w,w+.015,0,11,'#5d5668','#4c4656','#4c4656',.5);hako(u,u+.022,a,b,11,17,'#b9a0dd','#8f76b8','#9a81c4');hako(u-.006,u,a,b,14,32,'#c9b4e6','#8f76b8','#a78fd0');for(const w of [a+.1,a+.2])l(p(u-.006,w,14),p(u-.006,w,32),'#7d66a3',1);}});
// 4 人掛けの机（下図用。切り分けた机は、重なっていた所が欠けているので使わない）
TSU.forEach(([u,v,ka],i)=>{const k=MALL.kiri.find(z=>z.n===(ka?'kasa1':['tsukue2','tsukue6','tsukue10'][i%3])),q=p(u,v),z=ka?1.12:1.18;R.push({n:k.n,x:k.x,y:k.y,w:k.w,h:k.h,ashi:k.ashi,X:q[0],Y:q[1]+14,z});});
// 前の版：箱で描いた机
if(0)for(const [u,v,ka] of TSU)R.push({Y:p(u,v)[1]+6,f:()=>{const a=.02,b=.075,isu=(x,y,m)=>{hako(x-.009,x+.009,y-.035,y+.035,9,13,'#d9a36a','#b98250','#a8743f',.7);for(const [i,j] of [[-.008,-.03],[.007,-.03],[-.008,.03]])l(p(x+i,y+j),p(x+i,y+j,9),'#7c5632',2);if(m==='u-')hako(x-.011,x-.007,y-.035,y+.035,13,31,'#d9a36a','#c48d58','#b98250',.7);if(m==='u+')hako(x+.007,x+.011,y-.035,y+.035,13,31,'#d9a36a','#c48d58','#b98250',.7);if(m==='v+')hako(x-.009,x+.009,y+.028,y+.04,13,31,'#d9a36a','#c48d58','#b98250',.7);if(m==='v-')hako(x-.009,x+.009,y-.04,y-.028,13,31,'#d9a36a','#c48d58','#b98250',.7);};
kage(u-.04,u+.036,v-.14,v+.12);isu(u,v+.125,'v+');isu(u+.034,v,'u+');const g=p(u,v);o.push(`<ellipse cx="${g[0]}" cy="${g[1]}" rx="13" ry="6" fill="#3d3a38"/><path d="M${s(g)}v-26" stroke="#3d3a38" stroke-width="5"/>`);hako(u-a,u+a,v-b,v+b,26,30,'#efc78f','#c99a62','#b98952');isu(u-.034,v,'u-');isu(u,v-.125,'v-');
if(ka){const c=p(u,v,30),k=[c[0],c[1]-58],n=12,L=[];for(let i=0;i<n;i++)L.push([k[0]+62*Math.cos(i*Math.PI*2/n),k[1]+24+23*Math.sin(i*Math.PI*2/n)]);o.push(`<path d="M${s(c)}V${k[1]}" stroke="#6b4a33" stroke-width="3.500"/>`);const order=[...Array(n).keys()].sort((x,y)=>L[x][1]+L[(x+1)%n][1]-L[y][1]-L[(y+1)%n][1]);for(const i of order)P([k,L[i],L[(i+1)%n]],i%2?'#f6d3ac':'#fbe9d2',.7);}}});
// 入り口の門（下図用）：土台の左のふちに沿って
R.push({Y:p(L0,-1.68)[1],f:()=>{const u=L0+.004;const h=v=>hako(u,u+.034,v,v+.13,0,118,'#fffaf2','#e9dccb','#f3e9dc',1);h(-1.13);hako(u+.007,u+.027,-1.55,-1.13,90,112,'#f0d9b6','#dcbd92','#e8cda4',1);h(-1.68);}});
// 柵：土台の左のふちと、手前の角
const saku=(v0,v1)=>{const u=L0+.008,n=Math.round((v1-v0)/.075);P([p(u,v0,4),p(u,v1,4),p(u,v1,30),p(u,v0,30)],'rgba(210,226,230,.22)',0);for(let i=0;i<=n;i++){const v=v0+(v1-v0)*i/n;l(p(u,v),p(u,v,30),'#5f6870',2.6);l(p(u,v),p(u,v,30),'#c3cbd0',1.1);}for(const h of [6,30]){l(p(u,v0,h),p(u,v1,h),'#5f6870',3.2);l(p(u,v0,h),p(u,v1,h),'#c3cbd0',1.5);}};
R.push({Y:0,f:()=>saku(-1.0,V9)},{Y:975,f:()=>saku(-2.09,-1.68)});
R.sort((a,b)=>a.Y-b.Y);
for(const k of R){if(k.f){k.f();continue;}
o.push(`<image href="mall_an/kiri/${k.n}.png" x="${(k.X-k.w*k.z/2).toFixed(1)}" y="${(k.Y-(k.ashi-k.y)*k.z).toFixed(1)}" width="${(k.w*k.z).toFixed(1)}" height="${(k.h*k.z).toFixed(1)}"/>`);}
return {ushiro,yuka2,garasu:garasu2,mae:o.join('')};
};
