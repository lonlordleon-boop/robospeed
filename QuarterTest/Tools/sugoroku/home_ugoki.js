// 立ち絵を動かす（2026-12-26「ホームの娘をアニメーションで動かすこと出来ない？　瞬きとか、手を振ったりとか。」「OK、ほかの娘にも広げて本番のホームに入れて」）
//   1 枚の立ち絵を、腕を下ろした姿・挙げた姿・ひじから先・閉じた目に分けた絵（menu_e/ugoki_<子>.js。作り方：dougu/home_ugoki_bubun.js）を、細かい網に貼って曲げる。動画は使わない
//   動き：息づかい・頭のかたむき・髪の揺れ（ずっと）／瞬き（2〜5.5 秒ごと。たまに 2 回）／手を振る（開いてすぐ・その後 14〜22 秒ごと・娘を押した時）
//   「動きを減らす」にしている人には、瞬きだけにする
const UGOKI = (() => {
  const VS = `#version 300 es
in vec2 p; out vec2 t; uniform float iki,katamuki,kaze,mage,kubi; uniform int shurui; uniform vec2 hiji; uniform vec3 mageru; uniform vec4 kamiX,kamiY; uniform vec2 tomeru,shita; uniform vec4 oru;
float s01(float a,float b,float x){ x=clamp((x-a)/(b-a),0.,1.); return x*x*(3.-2.*x); }
vec2 mawasu(vec2 q,vec2 n,float r){ vec2 d=q-n; return n+vec2(d.x*cos(r)-d.y*sin(r),d.x*sin(r)+d.y*cos(r)); }
void main(){ vec2 q=p; float yure=1.,a=s01(kubi+19.,kubi-46.,p.y);
  if(shurui==2){ a=0.; float b=oru.z==0.?s01(mageru.x,mageru.y,p.x+sign(mageru.y-mageru.x)*max(0.,mageru.z-p.y)):s01(0.,26.,dot(p-oru.xy,oru.zw)); q=mawasu(q,hiji,mage*b); yure=oru.z==0.?0.:1.-b; }                              // ひじから先
  else if(shurui==3){ a=0.; float b=s01(shita.x,shita.y,p.y); q=mawasu(q,hiji,mage*b); yure=1.-b; }                             // 下ろした腕の、ひじから先（挙げ始め・下ろし終わり）
  { float z=yure*max(s01(kamiX.x,kamiX.y,p.x)*s01(tomeru.x,tomeru.y,p.y),s01(kamiX.z,kamiX.w,p.x))*s01(kamiY.z,kamiY.y,p.y),s=clamp((p.y-kamiY.x)/(kamiY.y-kamiY.x),0.,1.); a=max(a,z); q.x+=kaze*kamiY.w*s*s*z; q.y-=abs(kaze)*2.*s*z; }   // 髪：下の先ほど揺れ、頭といっしょに動く
  q=mawasu(q,vec2(428.,kubi),katamuki*a);                                                               // 首を中心に、頭をかたむける
  float up=s01(960.,540.,p.y); q.y-=iki*5.*up; q.x+=(q.x-428.)*iki*.006*up;                             // 息づかい：足は動かず、肩から上が上下する
  t=p/vec2(867.,1300.); gl_Position=vec4(q.x/433.5-1.,1.-q.y/650.,0.,1.); }`;
  const FS = `#version 300 es
precision mediump float; in vec2 t; out vec4 c; uniform sampler2D e; uniform float koi; void main(){ c=texture(e,t)*koi; }`;
  const yurumi = matchMedia('(prefers-reduced-motion:reduce)');
  const yomi = {};                                                         // 使う娘の絵だけを読む（1 人 200KB くらい）
  const yomu = n => yomi[n] = yomi[n] || new Promise((ok, ng) => { const s = document.createElement('script'); s.src = `menu_e/ugoki_${n}.js`; s.onload = () => ok(window.UGOKI_E[n]); s.onerror = () => { delete yomi[n]; ng(new Error(n)); }; document.head.append(s); });
  async function tsukuru(cv, n) {
    const { e: E, o: O } = await yomu(n);
    const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true }); if (!gl) return null;
    const pr = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(([k, s]) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(pr, x); }); gl.linkProgram(pr); gl.useProgram(pr);
    const X = 58, Y = 87, v = [], ix = []; for (let y = 0; y <= Y; y++) for (let x = 0; x <= X; x++) { v.push(x / X * 867, y / Y * 1300); if (x < X && y < Y) { const i = y * (X + 1) + x; ix.push(i, i + 1, i + X + 1, i + 1, i + X + 2, i + X + 1); } }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    const U = Object.fromEntries(['iki', 'katamuki', 'kaze', 'mage', 'shurui', 'koi', 'kubi', 'hiji', 'mageru', 'kamiX', 'kamiY', 'tomeru', 'shita', 'oru'].map(n => [n, gl.getUniformLocation(pr, n)])), T = {};
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    await Promise.all(Object.entries(E).map(async ([n, u]) => { const i = new Image(); i.src = u; await i.decode(); const t = T[n] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(a => gl.texParameteri(gl.TEXTURE_2D, ...a)); }));
    gl.uniform1f(U.kubi, O.kubi); if (O.shita) gl.uniform2fv(U.shita, O.shita.slice(0, 2)); gl.uniform2fv(U.hiji, O.hiji); if (O.oru) gl.uniform4fv(U.oru, O.oru);   /* 小学生：ひじの折れ目から先を丸ごと回す */ gl.uniform3fv(U.mageru, O.mageru); gl.uniform4fv(U.kamiX, O.kami.slice(0, 4)); gl.uniform4fv(U.kamiY, O.kami.slice(4));
    const yurayura = t => Math.sin(t * 1.15) * .6 + Math.sin(t * .47 + 1) * .4, s01 = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    const FURU = 2.9, KIRI = .13; let me = 1.6, te = .9, futatabi = false;             // 次に瞬きする時・手を振り始める時（秒）
    const maba = d => d < 0 || d > .17 ? 0 : d < .02 ? d / .02 : d < .15 ? 1 : 1 - (d - .15) / .02   /* 半分ずつ重なると目が二重に見えるので、切り替えは一瞬 */;
    function kaku(t) {                                                   // t 秒の姿を描く
      const h = Math.min(1300, Math.round(cv.clientHeight * Math.min(devicePixelRatio || 1, 2) * (cv.dataset.bai || 1))) || 1300; if (cv.height !== h) { cv.height = h; cv.width = Math.round(h * 867 / 1300); } gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const shizuka = yurumi.matches; if (t > me + .21) { me = t + (!futatabi && Math.random() < .22 ? .09 : 2 + Math.random() * 3.5); futatabi = me - t < 1; } if (t > te + FURU) te = t + 14 + Math.random() * 8;
      const d = shizuka ? -1 : t - te, ageru = d < 0 ? 0 : Math.min(s01(d / .2), s01((FURU - d) / .2)), f = ageru;   // 0＝下ろしている、1＝挙げている
      const furi = d < 0 ? 0 : O.hajime * (1 - s01(d / .38)) + O.hajime * (1 - s01((FURU - d) / .38)) + Math.sin((d - .38) * 11.5) * .2 * s01((d - .3) / .25) * s01((FURU - .35 - d) / .25);
      gl.uniform1f(U.iki, shizuka ? 0 : Math.sin(t * 2.1) * .5 + .5 + f * .25); gl.uniform1f(U.katamuki, shizuka ? 0 : yurayura(t * .9) * .013 + f * .03 * O.muki); gl.uniform1f(U.kaze, shizuka ? 0 : yurayura(t * 1.25 - .7) * .55 + f * Math.sin(d * 5.75 - 1) * .4); gl.uniform1f(U.mage, furi * O.muki);
      const hari = (n, k = 1, s = 0) => { if (k <= 0) return; gl.uniform1i(U.shurui, s); gl.uniform1f(U.koi, k); gl.uniform2fv(U.tomeru, n === 'age' && O.tomeru || [9999, 9998]); gl.bindTexture(gl.TEXTURE_2D, T[n]); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0); };
      // 挙げ下ろし：透かして入れ替えると腕が薄く 2 本に見えるので、透かさない（2026-12-26「挙げ始めに腕が薄く重なるのも直して」）。下ろした腕をひじから振り上げ（KIRI 秒）、その勢いのまま挙げた腕に替える。肩ひもを持つ小学生は、手を肩ひもの方から開く（O.hajime がマイナス）
      const hashi = Math.min(d, FURU - d), furiage = O.shita && hashi < KIRI ? hashi / KIRI : 1;
      if (hashi < 0) hari('moto'); else if (furiage < 1) { hari('karada'); gl.uniform1f(U.mage, -O.shita[2] * furiage * furiage * O.muki); hari('shita', 1, 3); if (T.kaban) hari('kaban'); if (T.kamisaki) hari('kamisaki'); }   /* 振り上げている間：体 → 腕 → 鞄 → 腕に掛かる髪 */ else { hari('age'); hari('ude', 1, 2); } hari('toji', maba(t - me));
    }
    const t0 = performance.now(), ima = () => (performance.now() - t0) / 1000; let ugoku = true;
    const mawasu = () => { if (!ugoku || !cv.isConnected) return; kaku(ima()); requestAnimationFrame(mawasu); }; mawasu();
    return { te: () => { const t = ima(); if (t < te || t > te + FURU) te = t; }, tomeru: () => { ugoku = false; }, suteru: () => { ugoku = false; const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }, kaku, okuru: (a, b) => { te = a; me = b; } };   // kaku・okuru は確かめ用
  }
  // 手を振った時の左右もふくめた、まん中の x（ホームの置き場所に使う）。左の腕を振る子は左へ、ギャルは両手を広げているが、振る手が切れない方を先にする（前は 470 で、縦のスマホで指先が切れていた）
  const naka = n => n.startsWith('chuus_genki') ? 430 : n.startsWith('chuus_gal') ? 474 : /^(shusai|wanpaku)/.test(n) ? 362 : n.startsWith('shou') ? 495 : n.startsWith('chuu') ? 480 : n === 'gal' ? 515 : n.startsWith('gal') ? 500 : 520;
  const bai = n => n.startsWith('chuus_genki') ? .93 : n.startsWith('chuus_gal') ? .96 : 1;   // 縦のスマホでの大きさ：私服の元気（横ポニーテール）とギャル（ツインテール）は、髪と振る手がどちらも画面に入るように（2026-12-29）
  return { tsukuru, naka, bai };
})();
