// 性格の変身（2026-12-26「前半で変身しないのはゲームの魅力に欠ける。」→ 案の 1〜3 に「OK」）。盤（幼児期・小学期・中学期。乳児期は赤ちゃんなので変身しない）が menu_ban.js の後に読む
//   決まり（前の公園 ../preview/park12.html の topStat と同じ）：一番高い能力が、今の性格の能力を抜いたら、次の自分の番の頭で変身する。並んだ時は、今のまま。
//     何点か抜かないと変わらない、などの条件は付けない（高校生からも同じ。「そこは自然なゲームの流れで構わない」）
//   変わる物：k.genre。3D の娘（MAP3D.kawaru）・公園・学校・対決の娘（盤の henshinKoen・henshinTsugi）・立ち絵・顔の丸・イベントの絵・親の呼ばれ方は、どれも k.genre から決まる。始めに込めた願い（k.negai）は変えない
//   見せ方：人の子は、寄る → 回って光る → 新しい娘が手を振り、札が出る（3 秒ほど）。CPU の子は、寄らずに短く（1.4 秒ほど）。長さと札の文は Claude の仮
const HENSHIN = (() => {
  const CALLS = {                                     // 親の呼ばれ方（board_nyuuji.html の CALLS と同じ）
    '元気少女': { papa: '父ちゃん', mama: '母ちゃん' }, 'お嬢様': { papa: 'お父様', mama: 'お母様' }, '秀才少女': { papa: 'お父さん', mama: 'お母さん' },
    'ギャル少女': { papa: 'パパ', mama: 'ママ' }, '芸術少女': { papa: 'ダディ', mama: 'マミー' }, 'わんぱく少女': { papa: 'オヤジ', mama: 'オフクロ' } };
  const IRO = { '元気少女': '#e07a12', 'お嬢様': '#b08400', '秀才少女': '#2f7fc8', 'ギャル少女': '#d63d8c', '芸術少女': '#7c4fe0', 'わんぱく少女': '#54801a' };
  const T = { hito: { fx: 550, kae: 900, fuda: 1650 }, cpu: { fx: 0, kae: 380, fuda: 1000 } };   // fx：光り始めるまで／kae：光り始めてから入れ替わるまで／fuda：札を見せる間（ミリ秒）
  const matsu = t => new Promise(r => setTimeout(r, t)), ugokanai = matchMedia('(prefers-reduced-motion:reduce)').matches;
  document.head.insertAdjacentHTML('beforeend', `<style>
#henFuda{position:absolute;left:50%;bottom:calc(108 * var(--u));transform:translate(-50%,14px);z-index:18;display:flex;align-items:center;gap:calc(16 * var(--u));box-sizing:border-box;width:max-content;max-width:calc(100% - 20px);padding:calc(14 * var(--u)) calc(26 * var(--u));border-radius:calc(24 * var(--u));background:rgba(255,250,245,.97);border:3px solid var(--hi);box-shadow:0 0 0 2px #fff,0 8px 24px rgba(80,45,25,.35);color:var(--fu);opacity:0;pointer-events:none;transition:opacity .2s,transform .25s}
#henFuda.on{opacity:1;transform:translate(-50%,0)}
#henFuda .kao{display:flex;align-items:center;gap:calc(8 * var(--u));flex:none} #henFuda .kaoG{--d:max(46px,calc(64 * var(--u)));position:static;width:var(--d);height:var(--d);flex:none} #henFuda .kaoG.mae{--d:max(32px,calc(44 * var(--u)));opacity:.65}
#henFuda .ya{font-size:max(16px,calc(22 * var(--u)));color:var(--hi);font-weight:800}
#henFuda b{display:block;font-size:max(17px,calc(25 * var(--u)));line-height:1.35} #henFuda b em{font-style:normal;color:var(--hi)} #henFuda small{display:block;font-size:max(12.5px,calc(15 * var(--u)));line-height:1.5}
@media (max-width:600px){#henFuda{width:calc(100% - 20px);justify-content:center}}
</style>`);
  // 次の自分の番に変わる性格（変わらない時は null）。並んだ能力がいくつもある時は、くじ（同じ点の間は、同じ答えを返す）
  function saki(k) {
    const st = GENRES.find(g => g.name === k.genre).stat, m = Math.max(...STATS.map(s => k.stats[s])); if (k.stats[st] >= m) { k.henSaki = null; return null; }
    const L = STATS.filter(s => k.stats[s] === m); if (!L.includes(k.henSaki)) k.henSaki = L[Math.floor(Math.random() * L.length)];
    return GENRES.find(g => g.stat === k.henSaki).name;
  }
  const yonda = new Set();
  function yomu() {                                   // 変わりそうな子の絵と 3D を、先に読んでおく（盤の draw から）
    S.kids.forEach((k, i) => { const g = saki(k); if (!g || yonda.has(i + g)) return; yonda.add(i + g);
      ['ko_', 'kao_'].forEach(t => { new Image().src = `menu_e/${t}${gFuku({ ...k, genre: g })}.webp`; }); if (window.MAP3D && MAP3D.kawaruYomu) MAP3D.kawaruYomu(i, g); });
  }
  async function go(i) {                              // 変身を見せて、k.genre を変える
    const k = S.kids[i], g = saki(k); if (!g) return;
    const st = k.henSaki, mae = k.genre, t = k.cpu ? T.cpu : T.hito, d3 = window.MAP3D && MAP3D.kawaru && mapView !== 'list', maeKao = kaoG(k);
    if (d3) { await Promise.race([MAP3D.kawaruYomu(i, g), matsu(4000)]); if (!k.cpu) MAP3D.zoom(i, t.fx + t.kae + t.fuda - 900, true); await matsu(t.fx); }
    const kae = () => { k.genre = g; k.henSaki = null; draw(); };
    if (typeof tone === 'function') [523, 659, 784, 1047].forEach((f, n) => setTimeout(() => tone(f, n > 2 ? 0.5 : 0.2, 'triangle', 0.12), t.kae * (n + 1) / 4));
    if (d3) await MAP3D.kawaru(i, g, t.kae, kae); else { await matsu(t.kae / 2); kae(); }
    let e = document.getElementById('henFuda'); if (!e) { e = document.createElement('div'); e.id = 'henFuda'; e.setAttribute('role', 'status'); document.getElementById('game').append(e); }
    const y = x => (CALLS[x] || {})[k.oya] || '';
    e.style.setProperty('--hi', IRO[g]);
    e.innerHTML = `<span class="kao">${maeKao.replace('kaoG', 'kaoG mae')}<span class="ya">➜</span>${kaoG(k)}</span><span><b>${k.name}ちゃんは、<em>${g}</em>になりました！</b><small>「${st}」がいちばん高くなりました${y(g) && !k.cpu ? `。これからは「${y(g)}」と呼ばれます` : ''}</small></span>`;
    e.classList.add('on'); log(`${k.name}ちゃんは、${g}になりました（${mae}から。${st}がいちばん高くなった）`);
    await matsu(t.fuda); e.classList.remove('on');
  }
  // 街の中の光（machi3d.js から呼ぶ）。o：{ scene, obj: 回す物を返す, at: 足元の場所, h: 背の高さ, iro, ms: 入れ替わるまで, kae: 入れ替え }
  function hikari(THREE, o) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, '#fff'); gr.addColorStop(.35, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
    const map = new THREE.CanvasTexture(cv), G = new THREE.Group(), iro = new THREE.Color(o.iro), h = o.h; G.position.copy(o.at); o.scene.add(G);
    const maru = (color, order, tasu) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: tasu ? THREE.AdditiveBlending : THREE.NormalBlending })); s.renderOrder = order; G.add(s); return s; };
    const usu = maru(iro.clone().lerp(new THREE.Color(0xffffff), .35), 30), shiro = maru(0xffffff, 31), ko = Array.from({ length: 18 }, (_, n) => { const s = maru(n % 3 ? iro.clone().lerp(new THREE.Color(0xffffff), .55) : 0xfff3b0, 32); s.userData = { a: n * 2.4, z: (n % 6) * .05 }; return s; });
    usu.position.y = shiro.position.y = h * .5;
    const y0 = o.obj().rotation.y, t0 = performance.now(), ATO = 550, c1 = x => Math.max(0, Math.min(1, x)); let kaeta = false;
    return new Promise(res => {
      const kae = () => { if (kaeta) return; kaeta = true; o.obj().rotation.y = y0; o.kae(); };
      const koma = () => {
        const t = performance.now() - t0, a = c1(t / o.ms), b = c1((t - o.ms) / ATO), m = o.obj(); if (t >= o.ms) kae();
        const p = c1((a - .6) / .4) * (1 - b), M = kaeta ? o.obj() : m; if (!ugokanai) M.rotation.y = kaeta ? y0 + (1 - (1 - b) * (1 - b)) * Math.PI * 2 : y0 + a * a * Math.PI * 4;
        shiro.material.opacity = p; shiro.scale.setScalar(h * (.6 + 1.7 * p)); usu.material.opacity = .75 * Math.max(p, a * .4 * (1 - b)); usu.scale.setScalar(h * (1 + 1.8 * p));
        ko.forEach((s, n) => { const u = c1((a + b * .8 - s.userData.z) / 1.3), r = h * (.32 + .3 * u); s.position.set(Math.cos(s.userData.a + u * 5) * r, h * (.05 + 1.15 * u), Math.sin(s.userData.a + u * 5) * r); s.material.opacity = Math.sin(Math.PI * u); s.scale.setScalar(h * (n % 3 ? .06 : .085)); });
        if (b < 1) return requestAnimationFrame(koma);
        o.obj().rotation.y = y0; o.scene.remove(G); G.children.forEach(s => s.material.dispose()); map.dispose();
      };
      koma(); setTimeout(() => { kae(); res(); }, o.ms + 60);   // 描くのが止まっている時（別のタブを見ている間など）も、必ず入れ替わって先へ進む
    });
  }
  return { saki, yomu, go, hikari, IRO };
})();
