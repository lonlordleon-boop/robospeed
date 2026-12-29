// 菌の印と、菌がついた時の演出（2026-12-28「ゲーム中の病原菌をアイコンマークにして欲しい。あと、病原菌が移ったかどうかわかりにくい。」）。小学期・中学期の盤で同じ物を使う
//   絵は「ワクチン」のカードの菌と同じ紫の毛玉（見本 dougu/kin_an.html の B）。菌の決まり（雨で 1 つ・3 つで病気）は、盤の側にある。ここは見せ方だけ
//   使い方：菌が動いた時に KIN.okoru(子, 前の数, 'kin'|'byo'|'waku') → 見せる時に KIN.miseru(番号, 長さ).then(次へ)。見せ終わるまで、名札の印は前の数のまま
window.KIN = (() => {
  const ke = (() => { let d = ''; const n = 15; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2, b = a + Math.PI / n * 1.25, c = a + Math.PI * 2 / n, P = (r, t) => (50 + r * Math.cos(t)).toFixed(1) + ' ' + (51 + r * Math.sin(t)).toFixed(1); d += (i ? '' : 'M' + P(36, a)) + `Q${P(43, (a + b) / 2)} ${P(47, b)}Q${P(39, c)} ${P(36, c)}`; } return d + 'Z'; })();
  const svg = (ji, fuchi, me, shiro) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100"><path d="${ke}" fill="${ji}" stroke="${fuchi}" stroke-width="5" stroke-linejoin="round"/><ellipse cx="37" cy="47" rx="9.5" ry="11" fill="${shiro}"/><ellipse cx="63" cy="47" rx="9.5" ry="11" fill="${shiro}"/><circle cx="39.5" cy="49" r="5" fill="${me}"/><circle cx="60.5" cy="49" r="5" fill="${me}"/><path d="M26 33L44 40M74 33L56 40" stroke="${me}" stroke-width="5" stroke-linecap="round"/><path d="M36 65Q50 78 64 65Q50 70 36 65Z" fill="${me}" stroke="${me}" stroke-width="3" stroke-linejoin="round"/></svg>`);
  const E = svg('#a77fcb', '#533072', '#3f2358', '#fff'), Y = svg('#f7c531', '#7a5200', '#5a3c00', '#fff'), R = svg('#e8433f', '#7d1420', '#5a0d16', '#fff'), G = svg('#dcd8de', '#bdb7c1', '#bdb7c1', '#f3f1f4'), yomu = s => { const i = new Image(); i.src = s; return i; }, IE = yomu(E), IG = yomu(G), IR = yomu(R), IY = yomu(Y);   // R：3 つそろって病気の間（2026-12-28「３つ揃うと菌が赤くなると良いかな」）／ G：まだ付いていない分の、うすい影
  const WAKU = 3, MURA = '#7d5a9c', AKA = '#a3364a';
  document.head.insertAdjacentHTML('beforeend', `<style>
.kinMk{display:inline-flex;align-items:center;gap:1px;margin-left:6px;vertical-align:middle;line-height:1;box-sizing:border-box} .kinMk img{width:20px;height:20px;display:block}
#turnName .kinMk{display:none} .kinMoji.byo .kinE{content:url("${R}")} #last{transition:opacity .15s} body.kinEn #last{opacity:0}   /* 演出の間は、名札の菌が見えるように、上の知らせの帯を消す */
#hdShirushi .kinMk{margin:0} #hdShirushi .kinMk img{width:max(20px,calc(24 * var(--u)));height:max(20px,calc(24 * var(--u)))}
/* 2026-12-29「「病気、あと〇回」も要らない。赤３つから赤2つ灰色１つになれば良いだけ。病原菌の囲いも要らない」：白い囲いと字をやめた。病気の間は、残りの回数を赤い菌の数で見せる */
#kinFuda .retsu{display:flex;justify-content:center;gap:4px;margin:2px 0 0} #kinFuda .retsu img{width:42px;height:42px}
.kinMoji .kinE{width:1.35em;height:1.35em;vertical-align:-.32em;margin-right:3px}
#kinEnshutsu{position:fixed;inset:0;z-index:43;pointer-events:none;overflow:hidden} #kinEnshutsu>*{position:absolute;left:0;top:0;opacity:0;will-change:transform}
#kinFuda{background:#fff;border:3px solid ${MURA};border-radius:16px;padding:7px 20px 9px;text-align:center;box-shadow:0 6px 18px rgba(40,20,50,.35);white-space:nowrap;color:#3a2f28} #kinFuda b{display:block;font-size:27px;line-height:1.25;color:#5f3d80} #kinFuda span{font-size:16px;font-weight:700}
#kinFuda.ki{border-color:#e0a000} #kinFuda.ki b{color:#7a5200} #kinFuda.byo{border-color:${AKA}} #kinFuda.byo b{color:${AKA}} /* 2026-12-29「画面中央に大きく「〇〇ちゃんは、病気になった」と出し」。前は、子どもの横に、赤い菌 3 つと「病気になった！」 */ #kinFuda.byo{border-width:5px;border-radius:24px;padding:.3em .8em .4em;font-size:clamp(34px,4.6vw,64px)} #kinFuda.byo b{font-size:1em} #kinFuda.byo i{display:inline-block;font-style:normal} @media (max-aspect-ratio:1/1){#kinFuda.byo i{display:block}} #kinFuda.waku{border-color:#2b7f5f} #kinFuda.waku b{color:#1f6b4e}</style>`);
  let mise = null, ima = null;                                        // いま見せている（見せるのを待っている）出来事：{ k, n0, kind }
  // 名札などの印：[字, 色, { kin: 数 } か { byo: true }]。演出の間は、付く前の数を出す
  function shirushi(k) { const n = ima && ima.k === k ? ima.n0 : k.kin || 0, b = ima && ima.k === k ? 0 : k.byouki || 0; return b ? [[`病気 あと ${b} 回`, AKA, { byo: true, kin: b }]] : n || ima && ima.k === k ? [[`菌 ${n}`, MURA, { kin: n }]] : []; }
  const e = `<img class="kinE" src="${E}" alt="">`;
  let kazu = WAKU;                                                      // いくつで病気か（盤が KIN.kazu で決める。幼児期だけ 2。2026-12-29「幼児期は菌2つで病気にして」）。病気の間は、残りの回数なので、いつも 3 つ並び
  const mark = (x, cls = '') => Array.from({ length: x.byo ? WAKU : kazu }, (_, i) => i).map(i => `<img${cls} src="${i >= x.kin ? G : x.byo ? R : x.kin > 1 ? Y : E}" alt="">`).join('');
  const html = ([ji, iro, x]) => x && 'kin' in x ? `<span class="kinMk${x.byo ? ' byo' : ''}" role="img" aria-label="${ji}">${mark(x)}</span>` : `<span class="kou" style="background:${iro}">${ji}</span>`;
  // 3D の名札の上の印（canvas に描く）：横幅と、1 つ分の絵
  //   病気の間は、赤い菌 3 つと「あと n 回」
  const TAKASA = L => L.some(a => a[2]) ? 60 : 52, byoJi = ji => ji.replace('病気 ', ''), haba = ([ji, , x]) => x ? WAKU * 48 + 30 + (x.byo ? 146 : 0) : ji.length * 30 + 34;
  function kaku(g, rrect, font, [ji, iro, x], X, H) { const w = haba([ji, iro, x]), kin = !!x; g.fillStyle = kin ? '#fff' : iro; rrect(g, X + 2, 2, w - 4, H - 4, H / 2 - 3); g.fill();
    if (kin) { g.strokeStyle = iro; g.lineWidth = 4; g.stroke(); for (let i = 0; i < WAKU; i++) g.drawImage(i >= x.kin ? IG : x.byo ? IR : x.kin > 1 ? IY : IE, X + 15 + i * 48, H / 2 - 24, 48, 48); if (!x.byo) return; }
    g.fillStyle = kin ? iro : '#fff'; g.font = `700 30px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(kin ? byoJi(ji) : ji, kin ? X + 15 + WAKU * 48 + 68 : X + w / 2, H / 2 + 2); }

  // ---- 演出 ----
  const cl = x => Math.max(0, Math.min(1, x)), na = x => (x = cl(x), x * x * (3 - 2 * x));
  // 画面の上の、その子（ko）と名札の上（na）の場所。街を出していない時は、画面の真ん中
  function basho(i) { const M = window.MAP3D, K = M && M.KIDS && M.KIDS[i], w = document.getElementById('map3d'), r = w && w.getBoundingClientRect(), W = innerWidth, H = innerHeight; if (!K || !K.tag || !r || !r.width) return { ko: [W / 2, H / 2], na: [W / 2, H / 2 - 110], ok: false };
    const V = K.root.position.constructor, me = v => { v.project(M.cam); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }, a = me(K.root.localToWorld(new V(0, .5, 0))), b = me((K.mk || K.tag).getWorldPosition(new V())); return { ko: a, na: b, ok: true }; }
  // ---- ポリゴンの菌（2026-12-28「病原菌、ポリゴンにして、菌が増える度に大きくなり、３つ目で赤く変わる」「肩に載ってる感じ」「１紫、２黄、３赤」→「OK、この形で小学期と中学期の盤に入れて」）----
  //   形は Blender で作った 3 段階（dougu/kin_blend_shitsukan.py → kin3d_data.js）。1 匹が左肩に載って、体の動きに付いて行く。付くたびに次の形へ変わり、病気の間は赤。治るとしぼんで消える。使う側：毎こま p3.tick(K, 子, カメラ, dt)
  //   前の形（コードで組んだ丸い菌）は dougu/_bak_1228_kin3d_2/kin.js
  const OOKI3 = [0, .072, .084, .096];                    // 背丈に対する、体の半径（見本の絵は .052・.066・.080。盤では紫が小さくて見落とすので、大きめに）
  // 菌の質感（2026-12-29「OK、紫と黄も同じ質感で作って、盤の菌を入れ替えて」）。絵は使わず、点の影（a）・部品の番号（m）と、場所から計算したまだら・すじ・いぼ・でこぼこ・つやで見せる。前（単色）の kin.js と形は dougu/_bak_1229_kin
  //   色：k 体（暗い・明るい・まだら）／s すじ／i いぼ／t とげ先／o 角とまゆ（暗い・明るい・先）／f ふちの光／me 目の光の照り返し（赤だけ）／kao 顔のまわりの模様を弱める割合（口とまゆが、まだらにまぎれないように）
  const SHITSU = [
    { k: ['.105,.030,.220', '.330,.130,.600', '.500,.190,.660'], s: '.055,.012,.130', i: '.560,.330,.800', t: '.600,.330,.840', o: ['.022,.007,.050', '.070,.024,.140', '.300,.140,.460'], f: '.75,.42,1.', me: 0, kao: .85 },
    { k: ['.600,.270,.010', '.900,.540,.018', '.960,.700,.060'], s: '.300,.095,.006', i: '1.,.780,.160', t: '1.,.780,.200', o: ['.150,.052,.006', '.360,.165,.014', '.620,.340,.050'], f: '1.,.78,.22', me: 0, kao: .7 },
    { k: ['.26,.006,.014', '.68,.022,.014', '.82,.07,.02'], s: '.20,.004,.02', i: '.88,.10,.03', t: '1.,.36,.07', o: ['.035,.005,.007', '.115,.014,.013', '.34,.085,.045'], f: '1.,.16,.04', me: 1, kao: 0 }];
  const SHITSU_FN = `varying float vKage, vBu; varying vec3 vP, vNo; uniform mat3 normalMatrix;
    float h3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float nz(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float fb(vec3 p) { return nz(p) * .55 + nz(p * 2.03 + 7.1) * .3 + nz(p * 4.1 + 3.7) * .15; }
    float suji(vec3 p) { vec3 q = p * 2.6 + vec3(fb(p * 2.2), fb(p * 2.2 + 9.), fb(p * 2.2 + 5.)) * 1.5; return pow(1. - abs(nz(q) * 2. - 1.), 9.); }   // 血管のすじ
    float ibo(vec3 p) { vec3 q = p * 7.5, i = floor(q), f = fract(q); float d = 9.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 o = vec3(x, y, z), c = o + .25 + .5 * vec3(h3(i + o), h3(i + o + 31.), h3(i + o + 57.)); d = min(d, length(f - c)); } return smoothstep(.52, .1, d); }   // 小さないぼ
    float taka(vec3 p, float b) { float r = 0.; if (b < .5) r = ibo(p) * .010 * smoothstep(.35, .6, nz(p * 1.7 + 4.)) + fb(p * 5.) * .022 + suji(p) * .014; else if (b < 1.5) r = .012 * sin(p.y * 34. + nz(p * 6.) * 3.) + fb(p * 9.) * .012; else if (b < 2.5) r = nz(vec3(p.x * 26., p.y * 5., p.z * 26.)) * .006; return r; }`;
  function shitsu(m, n) {
    const C = SHITSU[n], v = x => `vec3(${x})`; m.customProgramCacheKey = () => 'kin-shitsu-' + n;
    m.onBeforeCompile = sh => {
      sh.vertexShader = 'attribute float kage, bu; varying float vKage, vBu; varying vec3 vP, vNo;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vKage = kage; vBu = bu; vP = position; vNo = normal;');
      sh.fragmentShader = SHITSU_FN + '\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float bB = floor(vBu + .5), rr = length(vP), kg = mix(.34, 1., smoothstep(.08, .95, vKage)); vec3 kc = diffuseColor.rgb;
      if (bB < .5) { float f = fb(vP * 2.1), s = suji(vP), toge = smoothstep(1.04, 1.42, rr), kao = ${C.kao.toFixed(2)} * smoothstep(.55, .85, vP.z); f = mix(f, .66, kao); s *= 1. - kao; kc = mix(${v(C.k[0])}, ${v(C.k[1])}, smoothstep(.25, .72, f)); kc = mix(kc, ${v(C.k[2])}, (.40 - .25 * kao) * smoothstep(.5, .8, fb(vP * 4.3 + 11.)));
        kc = mix(kc, ${v(C.s)}, .72 * s * (1. - toge)); kc = mix(kc, ${v(C.i)}, .30 * ibo(vP) * (1. - toge)); kc = mix(kc, ${v(C.t)}, toge * toge * .8); }   // とげは、先ほど明るい色
      else if (bB < 1.5) { kc = mix(${v(C.o[0])}, ${v(C.o[1])}, fb(vP * 5.)); kc = mix(kc, ${v(C.o[2])}, .7 * smoothstep(1.35, 1.95, rr)); }
      else if (bB < 2.5) kc *= mix(vec3(.62, .42, .24), vec3(1.03), smoothstep(.25, .8, vKage)) * (.86 + .2 * nz(vec3(vP.x * 30., vP.y * 5., vP.z * 30.)));
      else if (bB > 5.5 && bB < 6.5) kc = mix(kc, vec3(.62, .05, .08), .5 * fb(vP * 9.));
      diffuseColor.rgb = kc * mix((.5 + .5 * ${v(C.f)}) * kg, vec3(1.), kg);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = bB < .5 ? mix(.30, .55, fb(vP * 3.7 + 2.)) : bB < 1.5 ? .34 : bB < 2.5 ? .26 : bB < 4.5 ? .4 : bB < 6.5 ? .16 : .28;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (vBu < 2.7) { const float E = .012; float t0 = taka(vP, bB); vec3 gr = vec3(taka(vP + vec3(E,0,0), bB), taka(vP + vec3(0,E,0), bB), taka(vP + vec3(0,0,E), bB)) - t0; gr /= E; vec3 nn = normalize(vNo); gr -= nn * dot(gr, nn); normal = normalize(normal - normalMatrix * gr * (bB < .5 ? 1.5 : 1.) / length(normalMatrix * nn)); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float fr = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.), me = exp(-14. * min(dot(vP - vec3(.38, .24, .93), vP - vec3(.38, .24, .93)), dot(vP - vec3(-.38, .24, .93), vP - vec3(-.38, .24, .93))));
          totalEmissiveRadiance += diffuseColor.rgb * .20; if (bB < 1.5) totalEmissiveRadiance += ${v(C.f)} * fr * (bB < .5 ? .30 : .07) * kg + vec3(1., .16, .02) * me * ${C.me ? ".55" : "0."}; }`);   // ふちの光と、目の光の照り返し
    };
    return m;
  }
  function poly(THREE) {
    const DATA = window.KIN3D_DATA; if (!DATA) return null; const V = () => new THREE.Vector3();
    const bin = (s, T) => { const b = Uint8Array.from(atob(s), c => c.charCodeAt(0)); return new T(b.buffer); };
    const GEO = DATA.map(d => { const g = new THREE.BufferGeometry(), p = bin(d.p, Int16Array), n = bin(d.n, Int8Array), c = bin(d.c, Uint8Array), i = bin(d.i, Uint16Array); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(p, x => x / 8000), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(n, x => x / 120), 3)); g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(c, x => (x / 255) ** 2), 3)); g.setAttribute('kage', new THREE.BufferAttribute(Float32Array.from(bin(d.a, Uint8Array), x => x / 255), 1)); g.setAttribute('bu', new THREE.BufferAttribute(Float32Array.from(bin(d.m, Uint8Array)), 1)); g.setIndex(new THREE.BufferAttribute(i, 1)); g.addGroup(0, d.g, 0); if (i.length > d.g) g.addGroup(d.g, i.length - d.g, 1); return g; });
    const HIKARI = new THREE.MeshBasicMaterial({ vertexColors: true }), MATS = GEO.map((g, n) => [shitsu(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), n), HIKARI]);   // 段ごとの質感と、光る目
    const tsukuru = () => { const m = new THREE.Mesh(GEO[0], MATS[0]); m.castShadow = false; return m; };
    const migi = V(), mae = V(), kata = V(), cam3 = V(), soto = V(), a = V(), b = V();
    return { tick(K, k, cam, dt) {
      const now = performance.now(), E3 = mise && mise.k === k ? mise : null, t = E3 ? E3.t : 0, waku = E3 && E3.kind === 'waku', n = E3 ? (waku || t < 480 ? E3.n0 : E3.kind === 'byo' ? WAKU : Math.min(WAKU, E3.n0 + 1)) : ima && ima.k === k ? ima.n0 : k.byouki ? WAKU : k.kin || 0;
      let Q = K.kin3; if (!Q) { if (!n && !E3) return; Q = K.kin3 = { g: tsukuru(), s: 0, v: 0, n: 0 }; K.root.add(Q.g); }
      if (Q.moto !== K.model) { Q.moto = K.model; Q.ude = K.model && (K.model.getObjectByName('LeftArm') || null); }   // 変身で体が替わったら、骨を取り直す
      if (n && n !== Q.n) { Q.n = n; Q.g.geometry = GEO[n - 1]; Q.g.material = MATS[n - 1]; }
      const H = (K.tag.position.y || 1.5) * .88, mi = K.tag.visible !== false; dt = Math.min(.04, dt);
      const mato = n ? OOKI3[n] * H : 0; Q.v += ((mato - Q.s) * 170 - Q.v * 11) * dt; Q.s = Math.max(0, Q.s + Q.v * dt); if (!n && Q.s < .01) Q.s = Q.v = 0;   // ばね：ぷくっとふくらむ
      Q.g.visible = mi && Q.s > 0; const tobu = E3 && t < (waku ? 1150 : 500); if (Q.f) Q.f.visible = !!tobu && mi; if (!Q.g.visible && !tobu) return;
      // 肩の場所（入れ物の中の座標）。前後は、体の向きでなくカメラの側へ出す（後ろを向いて歩く時も、菌の顔が見えるように）
      cam3.copy(cam.position); K.root.worldToLocal(cam3); migi.set(1, 0, 0).applyQuaternion(cam.quaternion).setY(0).normalize();
      if (Q.ude) { Q.ude.getWorldPosition(kata); K.root.worldToLocal(kata); } else kata.set(migi.x * .1 * H, .52 * H, migi.z * .1 * H);
      mae.copy(cam3).sub(kata).setY(0).normalize(); soto.set(kata.x, 0, kata.z); const yoko = soto.dot(migi) < 0 ? -1 : 1; soto.copy(migi).multiplyScalar(yoko);
      const oku = (g, r, out) => out.copy(kata).addScaledVector(soto, .075 * H + r * .5).addScaledVector(mae, .09 * H + r * .3).setY(kata.y - .02 * H + r * .93), muku = (g, p) => { const dx = cam3.x - p.x, dy = cam3.y - p.y, dz = cam3.z - p.z; g.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)) * .6, Math.atan2(dx, dz), 0, 'YXZ'); };
      const iki = 1 + Math.sin(now / (n === WAKU ? 170 : 420)) * (n === WAKU ? .04 : .025); Q.g.scale.set(Q.s / Math.sqrt(iki), Q.s * iki, Q.s / Math.sqrt(iki)); if (Q.s) Q.g.scale.max(a.setScalar(.001));
      oku(Q.g, Q.s, Q.g.position); muku(Q.g, Q.g.position); if (n === WAKU) Q.g.rotation.z = Math.sin(now / 60) * .05;
      // 飛んで来る、小さい菌（雨雲から。ワクチンなら、はじき飛ばされる）
      if (tobu) { if (!Q.f) { Q.f = tsukuru(); K.root.add(Q.f); Q.f.visible = mi; } const r = OOKI3[1] * H, p = Q.f.position; let s = r; a.copy(migi).multiplyScalar(.85).setY(.12); oku(Q.f, r, b);
        if (t < 500) { const e = na(t / 500); p.lerpVectors(a, b, e); p.y += Math.sin(Math.PI * e) * .5; s = r * (.35 + .65 * na(t / 260)); muku(Q.f, p); Q.f.rotation.z = -.5 * Math.sin(e * Math.PI * 2); }
        else { const w = cl((t - 500) / 650); p.copy(b).addScaledVector(migi, 1.3 * w); p.y += Math.sin(Math.PI * w) * .6 - w * .3; s = r * (1 - na((w - .5) / .5)); muku(Q.f, p); Q.f.rotation.z = -(t - 500) / 90; }
        Q.f.scale.setScalar(Math.max(.001, s)); }
    } };
  }
  function miseru(i, nagasa, kawaru) {                    // nagasa：全部の長さ（ミリ秒）。0〜500 雨雲から子どもへ／〜850 くっつく／〜1200 印へ入る／あとは札。1700 より短い時は、早回し。kawaru：印の数が変わる時に呼ぶ（盤の描き直し）
    const D = ima; if (!D) return Promise.resolve();
    let box = document.getElementById('kinEnshutsu'); if (!box) { box = document.createElement('div'); box.id = 'kinEnshutsu'; box.setAttribute('aria-live', 'polite'); box.innerHTML = `<img src="${E}" alt=""><div id="kinFuda"></div>`; document.body.append(box); }
    const T = box.firstChild, F = box.lastChild, { kind, n0 } = D, waku = kind === 'waku', byo = kind === 'byo', t0 = performance.now(), hayasa = Math.max(1, 1700 / nagasa), M3 = window.MAP3D, rittai = !!(M3 && M3.KIN3 && M3.KIDS[i] && document.getElementById('map3d')?.clientWidth); let kaeta = false; if (rittai) mise = { k: D.k, n0, kind, t: 0 };   // rittai：ポリゴンの菌が動くので、平たい菌は出さない
    // 札は題だけ（2026-12-29「説明の重複は好ましくない」。前は、下に「あと n つで病気」などの説明の行）
    T.src = E; F.className = byo ? 'byo' : waku ? 'waku' : n0 ? 'ki' : ''; F.innerHTML = waku ? '<b>ワクチンで防いだ！</b>' : byo ? `<b><i>${D.k.name}ちゃんは、</i><i>病気になった</i></b>` : '<b>菌がついた！</b>';
    const oku = (el, x, y, s, r, o) => { el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${r}deg) scale(${s})`; el.style.opacity = o; };
    const kaeru = () => { if (!kaeta) { kaeta = true; if (ima === D) ima = null; if (byo) { T.src = R; F.querySelectorAll('.retsu img').forEach(m => { m.src = R; if (m.animate) m.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' }); }); } if (kawaru) kawaru(); } };   // byo：3 つそろって、赤くなる
    document.body.classList.add('kinEn'); return new Promise(ok => { let sumi = false; const tick = () => { if (sumi) return; const sg = performance.now() - t0, t = sg * hayasa;
      if (sg >= nagasa) { sumi = true; mise = null; clearInterval(tm); document.body.classList.remove('kinEn'); T.style.opacity = F.style.opacity = 0; kaeru(); return ok(); }
      if (rittai) { mise.t = t; if (t >= 560) kaeru(); }
      const B = basho(i), [kx, ky] = B.ko, d = 68, sx = B.na[0] + (n0 - 1) * d * .4; T.style.width = T.style.height = d + 'px'; let x, y, s = 1, r = 0, o = 1;
      if (t < 500) { const e = na(t / 500); x = kx + 100 * (1 - e); y = ky + 45 * (1 - e) - Math.sin(Math.PI * e) * 95; s = .25 + .75 * na(t / 260); r = -24 * Math.sin(e * Math.PI * 2); }
      else if (waku) { const e = cl((t - 500) / 600); x = kx - 210 * e; y = ky - Math.sin(Math.PI * Math.min(1, e * 1.2)) * 70 + e * 30; r = -500 * e; o = 1 - na((e - .55) / .45); if (e >= 1) kaeru(); }   // 札と重ならないよう、札と反対へはじき飛ばす
      else if (t < 850) { const e = (t - 500) / 350; x = kx + Math.sin(e * Math.PI * 5) * 5 * (1 - e); y = ky; s = 1 + Math.sin(e * Math.PI) * .22; }
      else { const e = na((t - 850) / 350); x = kx + (sx - kx) * e; y = ky + (B.na[1] - ky) * e; s = 1 - .62 * e; if (t >= 1200) { kaeru(); o = 1 - na((t - 1200) / 260); s = .38 + .5 * na((t - 1200) / 260); } }   // 印へ入ったら、ふわっと広がって消える
      if (rittai) o = 0; oku(T, x, y, s, r, o);
      const f = cl((t - 480) / 160), W = innerWidth, H = innerHeight, fw = F.offsetWidth / 2 + 8, fh = F.offsetHeight / 2 + 8, yoko = W > 700, fx = yoko ? kx + 130 + fw + (kx + 130 + fw * 2 > W ? -260 - fw * 2 : 0) : W / 2, fy = yoko ? ky - 55 : ky + 175;   // 札：広い画面は子どもの横、せまい画面は子どもの下
      if (byo) oku(F, W / 2, H * .46, .7 + .3 * na(f), 0, f); else oku(F, Math.max(fw, Math.min(W - fw, fx)), Math.max(fh, Math.min(H - fh, fy)), .7 + .3 * na(f), 0, f);   // 病気の時だけ、画面の真ん中に大きく
      if (!document.hidden) requestAnimationFrame(tick); };
      const tm = setInterval(() => { if (document.hidden || performance.now() - t0 >= nagasa) tick(); }, 100); tick(); });   // 隠れたタブでも、時間が来たら終わる
  }
  return { E, e, shirushi, html, haba, TAKASA, kaku, poly, okoru(k, n0, kind) { ima = { k, n0, kind }; }, miseru, get on() { return !!ima; }, set kazu(n) { kazu = n; } };
})();
