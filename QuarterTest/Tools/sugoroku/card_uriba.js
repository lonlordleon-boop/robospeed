// カードの売り場（2026-12-25「OK、この売り場と値段で中学期の盤につないで」。元の下書きは uriba_an.html）。中学期の盤が読む。小学期の盤にも、あとで同じ物をつなぐ
//   値段は card_kimari.js の nedan（万円）。盤の前は定価でまとめて買い、盤の途中は CARD.WARI 倍で 1 枚だけ
//   同じ時期に、同じ系統は 1 枚まで（2026-12-13 の決まり。前の時期から持ち越したカードも、その系統の 1 枚に数える）
CARD.WARI = 1.5;
CARD.KEITOU = ['進む', 'みんなを動かす', '天気', 'じゃま'];
CARD.KEYS = Object.keys(CARD).filter(k => CARD[k] && CARD[k].keitou);
CARD.ne = (k, tochu) => CARD[k].nedan * (tochu ? CARD.WARI : 1);
// 人が買う画面。o：{ ji: 時期の名前, ko: { name, color, ban }, money, sumi: もう買った系統, tochu: 盤の途中か }。返す物：買ったカードの並び（買わなければ空）
CARD.uriba = o => new Promise(ok => {
  let el = document.getElementById('uriba'); if (!el) { el = document.createElement('div'); el.id = 'uriba'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'カード売り場'); document.body.appendChild(el); }
  const kago = new Set(), yen = n => n.toLocaleString('ja-JP') + '万円', t = !!o.tochu, ne = k => CARD.ne(k, t), sumi = k => (o.sumi || []).includes(CARD[k].keitou), goukei = () => [...kago].reduce((a, k) => a + ne(k), 0);
  // 選び直すと、同じ系統（途中は全部）と入れ替わる。その分を引いて、お金が足りるかを見る
  const kawari = k => t ? [...kago] : [...kago].filter(x => CARD[x].keitou === CARD[k].keitou), tariru = k => goukei() - kawari(k).reduce((a, x) => a + ne(x), 0) + ne(k) <= o.money;
  el.innerHTML = `<div class="mise"><div class="ue"><h2>${t ? 'カードを買う' : o.ji + 'のカード売り場'}</h2><span class="ko"><i></i><span></span></span><span class="kane">所持金 <b>${yen(o.money)}</b></span></div><div class="tana"></div><div class="shita"><span class="gokei" aria-live="polite"></span><span class="b"><button class="sub" data-y></button><button data-k2></button></span></div></div>`;
  el.querySelector('.ko i').style.background = o.ko.color; el.querySelector('.ko span').textContent = `${o.ko.ban}P ${o.ko.name}ちゃん`; el.classList.toggle('tochu', t);
  const tana = el.querySelector('.tana'), kau = el.querySelector('[data-k2]'), yame = el.querySelector('[data-y]');
  tana.innerHTML = CARD.KEITOU.map(kt => { const L = CARD.KEYS.filter(k => CARD[k].keitou === kt), s = (o.sumi || []).includes(kt);
    return `<section class="ke" style="grid-column:span ${L.length}"><h3>${kt}<span>${s ? `${o.ji}では、もう 1 枚買いました` : 'この中から 1 枚まで'}</span></h3>` + L.map(k => `<button class="mono" data-k="${k}">${CARD.e(k)}<span><b class="n">${CARD[k].na}</b><p>${CARD[k].koka}</p><span class="nedan">${yen(ne(k))}</span>${t ? `<span class="moto">定価 ${CARD[k].nedan}</span>` : ''}<span class="shi"></span></span></button>`).join('') + '</section>'; }).join('');
  const draw = () => { const g = goukei();
    tana.querySelectorAll('.mono').forEach(b => { const k = b.dataset.k, on = kago.has(k), tar = on || tariru(k); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.disabled = sumi(k) || !tar; b.querySelector('.shi').textContent = on ? '✓ 選んでいます' : !sumi(k) && !tar ? 'お金が足りません' : ''; });
    el.querySelector('.gokei').innerHTML = kago.size ? `${kago.size} 枚　<b>${yen(g)}</b>　買った後の所持金 ${yen(o.money - g)}` : 'ほしいカードを押してください';
    kau.textContent = kago.size ? '買う' : '買わずに進む'; kau.hidden = t && !kago.size; yame.textContent = t ? 'もどる' : '選び直す'; yame.hidden = !t && !kago.size; };
  const owari = L => { el.classList.remove('on'); el.innerHTML = ''; ok(L); };
  tana.onclick = e => { const b = e.target.closest('.mono'); if (!b || b.disabled) return; const k = b.dataset.k; if (kago.has(k)) kago.delete(k); else { kawari(k).forEach(x => kago.delete(x)); kago.add(k); } draw(); };
  yame.onclick = () => { if (t) owari([]); else { kago.clear(); draw(); } }; kau.onclick = () => owari([...kago]);
  draw(); el.classList.add('on'); el.scrollTop = 0;
});
// CPU の買い方（Claude の仮）：系統ごとに、買うかどうかをくじで決める。買う割合は下の数。盤の途中は、大きく遅れている子だけが「乗り物」を考える（盤の側で呼ぶ）
CARD.CPU_KAU = { 進む: 0.5, みんなを動かす: 0.3, 天気: 0.6, じゃま: 0.6 };
CARD.cpuKau = (money, sumi) => { const L = []; for (const kt of CARD.KEITOU) { if (sumi.includes(kt) || Math.random() >= CARD.CPU_KAU[kt]) continue; const K = CARD.KEYS.filter(k => CARD[k].keitou === kt && CARD.ne(k) <= money); if (!K.length) continue; const k = K[Math.floor(Math.random() * K.length)]; L.push(k); money -= CARD.ne(k); } return L; };
(() => {
  const st = document.createElement('style'); st.textContent = `
  #uriba{position:fixed;inset:0;z-index:41;display:none;background:#eef1f5;overflow:auto;padding:12px 8px;color:#222a36;font-size:15px;line-height:1.5} #uriba.on{display:flex} #uriba.tochu{background:rgba(28,31,38,.5)}
  #uriba .mise{width:min(1240px,100%);margin:auto;background:#fff;border:1px solid var(--line);border-radius:14px}
  #uriba .ue{display:flex;align-items:center;gap:6px 18px;padding:12px 18px;border-bottom:1px solid var(--line);flex-wrap:wrap} #uriba h2{font-size:20px;margin:0} #uriba .ko{font-weight:700;display:flex;align-items:center;gap:7px} #uriba .ko i{width:13px;height:13px;border-radius:50%} #uriba .kane{margin-left:auto;color:#5d6675} #uriba .kane b{font-size:22px;color:#222a36;font-variant-numeric:tabular-nums}
  #uriba .tana{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;padding:12px 18px} #uriba .ke{border:1px solid var(--line);border-radius:12px;padding:8px 10px 10px;background:#fafbfc;display:grid;grid-template-columns:subgrid;gap:6px 10px} #uriba h3{font-size:14px;margin:0;grid-column:1/-1;display:flex;justify-content:space-between;gap:8px} #uriba h3 span{font-weight:400;color:#5d6675;font-size:13px}
  #uriba .mono{font:inherit;color:inherit;text-align:left;display:grid;grid-template-columns:84px 1fr;gap:0 11px;align-items:center;background:#fff;border:2px solid var(--line);border-radius:12px;padding:9px;cursor:pointer;min-height:150px} #uriba .mono b.n{font-size:16px;display:block;line-height:1.3} #uriba .mono p{margin:3px 0 5px;font-size:13px;line-height:1.45;color:#3d4656} #uriba .nedan{font-size:20px;font-weight:700;font-variant-numeric:tabular-nums} #uriba .moto{font-size:12.5px;color:#5d6675;margin-left:6px}
  #uriba .mono.on{border-color:#2a63d4;background:#eef4ff} #uriba .shi{display:block;font-size:12.5px;font-weight:700;color:#2a63d4;min-height:19px} #uriba .mono:disabled{opacity:.5;cursor:default} #uriba .mono:disabled .shi{color:#5d6675}
  #uriba .shita{display:flex;align-items:center;gap:8px 16px;padding:12px 18px;border-top:1px solid var(--line);flex-wrap:wrap;position:sticky;bottom:-12px;background:#fff;border-radius:0 0 14px 14px} #uriba .gokei b{font-size:22px;font-variant-numeric:tabular-nums} #uriba .shita .b{margin-left:auto;display:flex;gap:10px} #uriba .shita button{font:inherit;font-weight:700;font-size:17px;border:0;border-radius:11px;padding:11px 24px;background:#2a63d4;color:#fff;cursor:pointer} #uriba .shita button.sub{background:#e6e9ef;color:#222a36} #uriba [hidden]{display:none}
  @media (max-width:1000px){ #uriba .tana{grid-template-columns:repeat(2,1fr)} #uriba .ke{grid-column:span 2!important} #uriba .ke .mono:only-of-type{grid-column:1/-1} }
  @media (max-width:600px){ #uriba .tana{grid-template-columns:1fr;padding:10px;gap:10px} #uriba .ke{grid-column:auto!important;grid-template-columns:1fr;padding:7px 8px 8px} #uriba .mono{grid-template-columns:58px 1fr;min-height:0;padding:7px} #uriba .ue{padding:10px 12px} #uriba .kane{margin-left:0} #uriba .shita{padding:9px 12px} #uriba .shita button{padding:10px 16px;font-size:16px} }`; document.head.appendChild(st);
})();
