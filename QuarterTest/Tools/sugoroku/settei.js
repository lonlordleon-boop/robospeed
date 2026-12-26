// 音などの設定（2026-12-26「OK、ホームの設定（音など）を作って」→ 項目を見てもらい「OK、全部進めて」）
//   音の大きさ・公園の曲・ナレーションの声・CPU の番の速さ。ブラウザに覚え（localStorage の sugoroku_oto）、ホーム・4 つの盤・対決・はじまり・公園のどこで変えても、全部に効く。
//   読む所：音を鳴らすページ全部。音を鳴らす物より前、設定のチェック（optFast・optBgm・voiceOn）と盤の設定の窓（wSet）より後に置く。
//   音の大きさは、ページごとの音の作り方を変えずに、スピーカー（destination）の手前に 1 つだけつまみを入れて変える。
const OTOSET = (() => {
  const KEY = 'sugoroku_oto', MOTO = { oto: 3, kyoku: true, koe: true, fast: true }, BAI = [0, .25, .55, 1];   // 音の大きさ：なし・小・中・大（大＝今までと同じ）
  const yomu = () => { let d = {}; try { d = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { /* 読めない時は、はじめの値 */ }
    const o = {}; if (Number.isInteger(d.oto) && BAI[d.oto] !== undefined) o.oto = d.oto; ['kyoku', 'koe', 'fast'].forEach(k => { if (typeof d[k] === 'boolean') o[k] = d[k]; }); return o; };   // 変えた物だけを覚える
  let oboe = yomu(); const v = { ...MOTO, ...oboe }, kiki = [];

  // ---- 音の大きさ ----
  const tsumami = new Map(), nagare = new Set();                       // AudioContext ごとのつまみ／鳴っている声
  if (window.AudioNode) {
    const moto = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (to, ...a) {
      const c = this.context; if (to !== c.destination) return moto.call(this, to, ...a);
      if (!tsumami.has(c)) { const g = c.createGain(); g.gain.value = BAI[v.oto]; moto.call(g, c.destination); tsumami.set(c, g); }
      moto.call(this, tsumami.get(c), ...a); return to;
    };
    const naru = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { this.volume = BAI[v.oto]; nagare.add(this); this.addEventListener('pause', () => nagare.delete(this), { once: true }); return naru.call(this); };
  }
  function kikasu() {                                                  // 変わった物を、この画面に効かせる
    tsumami.forEach((g, c) => { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(BAI[v.oto], c.currentTime, .02); }); nagare.forEach(a => { a.volume = BAI[v.oto]; });
    kiki.forEach(f => f(v));
  }
  function uketoru(d) { oboe = d; Object.assign(v, MOTO, oboe); kikasu(); }
  function set(k, x) {
    uketoru({ ...yomu(), [k]: x }); try { localStorage.setItem(KEY, JSON.stringify(oboe)); } catch (e) { /* 覚えられない時は、この画面だけに効く */ }
    document.querySelectorAll('iframe').forEach(f => f.contentWindow && f.contentWindow.postMessage({ type: 'oto-settei', d: oboe }, '*'));   // 盤の中に開いてある公園・対決にも、すぐ知らせる
  }
  addEventListener('message', e => { if (e.source === parent && parent !== window && e.data && e.data.type === 'oto-settei' && e.data.d) uketoru({ ...e.data.d }); });
  addEventListener('storage', e => { if (e.key === KEY) uketoru(yomu()); });
  addEventListener('pageshow', e => { if (e.persisted) uketoru(yomu()); });   // 「戻る」で帰ってきた時
  let AC = null;
  function tameshi() {                                                 // 大きさを変えた時の、試しの音
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); [[784, 0], [1047, .12]].forEach(([f, s]) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + .03 + s; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .3); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + .32); }); } catch (e) { /* 鳴らせなくてもよい */ }
  }

  // ---- 選ぶ所 ----
  const KOU = [['oto', '音の大きさ', [[0, 'なし'], [1, '小'], [2, '中'], [3, '大']]], ['kyoku', '公園の曲', [[true, 'あり'], [false, 'なし']]], ['koe', 'ナレーションの声', [[true, 'あり'], [false, 'なし']]], ['fast', 'CPU の番の速さ', [[true, '速い'], [false, '普通']]]];
  document.head.insertAdjacentHTML('beforeend', `<style>
.otoP{display:grid;gap:12px;color:#5b4032;font:700 15px/1.4 "Segoe UI","Yu Gothic UI","Meiryo",system-ui,sans-serif}
.otoP .gyou{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 14px} .otoP .era{display:flex;gap:6px}
.otoP .era button{font:inherit;min-width:52px;min-height:44px;padding:0 12px;border:2px solid #ead9c6;border-radius:99px;background:#fff;color:#5b4032;cursor:pointer} .otoP .era button:hover{border-color:#f79a35}
.otoP .era button.on{border-color:#cf5a10;background:#cf5a10;color:#fff} .otoP button:focus-visible,#otoWin button:focus-visible{outline:3px solid #2f6fd0;outline-offset:2px}
#otoWin{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(70,45,30,.45)} #otoWin .hako{width:min(480px,100%);max-height:100%;overflow:auto;background:#fffaf4;border-radius:22px;box-shadow:0 0 0 3px #fff,0 14px 40px rgba(60,30,10,.4);padding:10px 20px 20px}
#otoWin .atama{display:flex;align-items:center;justify-content:space-between;font:700 18px "Segoe UI","Yu Gothic UI","Meiryo",sans-serif;color:#5b4032;margin-bottom:6px} #otoWin .atama button{width:44px;height:44px;border:0;background:none;font-size:24px;color:#5b4032;cursor:pointer;margin-right:-12px}
</style>`);
  function dasu(yaku) {                                                // 4 つの項目の並びを作って返す（ホーム・盤・はじまりで同じ物）
    const w = document.createElement('div'); w.className = 'otoP';
    KOU.forEach(([k, na, L]) => { const g = document.createElement('div'), e = document.createElement('div'); g.className = 'gyou'; g.append(na, e); e.className = 'era'; e.setAttribute('role', 'group'); e.setAttribute('aria-label', na);
      L.forEach(([x, ji]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = ji; b.dataset.k = k; b.onclick = () => { set(k, x); if (k === 'oto') tameshi(); }; b._x = x; e.append(b); }); w.append(g); });
    const iro = () => w.querySelectorAll('button').forEach(b => { const on = v[b.dataset.k] === b._x; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); kiki.push(iro); iro(); return w;
  }
  let win = null;
  function mado() {                                                    // 窓の無いページ（はじまり）用の、設定の窓
    if (!win) { win = document.createElement('div'); win.id = 'otoWin'; win.setAttribute('role', 'dialog'); win.setAttribute('aria-modal', 'true'); win.setAttribute('aria-label', '設定'); win.innerHTML = '<div class="hako"><div class="atama">設定<button type="button" aria-label="閉じる">×</button></div></div>'; win.firstChild.append(dasu());
      const toji = () => { win.remove(); if (win.moto) win.moto.focus(); }; win.querySelector('.atama button').onclick = toji; win.onclick = e => { if (e.target === win) toji(); }; win.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') toji(); }; }
    win.moto = document.activeElement; document.body.append(win); win.querySelector('button').focus();
  }

  // ---- もとからある物とつなぐ ----
  const $ = i => document.getElementById(i);
  [['optFast', 'fast'], ['optBgm', 'kyoku'], ['voiceOn', 'koe']].forEach(([i, k]) => { const c = $(i); if (!c) return; c.checked = v[k]; c.addEventListener('change', () => set(k, c.checked)); kiki.push(() => { c.checked = v[k]; }); });
  if ($('wSet')) { const l = $('optFast') && $('optFast').closest('label'); if (l) l.style.display = 'none'; $('wSet').querySelector('.wb').prepend(dasu()); }   // 盤の設定の窓（CPU の速さのチェックは、この並びの中に入れた）
  function botan(b, R) {                                               // 対決の「音 あり／なし」のボタン。音の大きさが「なし」の時は、押すと「大」にして鳴らす
    const ji = () => { b.textContent = R.oto ? '音 あり' : '音 なし'; b.setAttribute('aria-pressed', R.oto); }; let mae = v.oto; if (!v.oto) R.oto = false; ji();
    b.onclick = () => { R.oto = !R.oto; if (R.oto && !v.oto) { mae = 3; set('oto', 3); } ji(); }; kiki.push(() => { if (!v.oto) R.oto = false; else if (!mae) R.oto = true; mae = v.oto; ji(); });
  }
  return { v, set, dasu, mado, botan, kiku: f => kiki.push(f), hayasa: moto => 'fast' in oboe ? v.fast : !!moto };   // hayasa：途中の保存の速さより、設定で選んだ速さを先にする
})();
