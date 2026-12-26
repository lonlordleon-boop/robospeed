// 幕：画面の切り替わりで、作りかけの画面が見えないようにする（2026-12-26「画面が切り替わる際に、何かがチラリと見えることがある」）
//   前は、盤を開くと「4 人の子どもの設定 → マスの一覧の表 → 柵や娘の無い街（駒の形）」が順に、0.1〜0.6 秒ずつ見えていた。
//   → ページの頭（<head>）で読み、通し（?flow=1）・続き（?tsuzuki=1）・人数から（?ninzu=1）で来た時は、最初の 1 コマから幕を掛ける。街・部屋・娘が出そろってから開ける。
//   幕（z-index 30）は、盤の画面（#game は 5）より上、式・売り場・選ぶ窓（40〜）より下。だから、式や売り場は幕の上に出て、その間に街を読める。
//   色は、ホームとはじまりの地の色（#f3e6dc）。字は、0.6 秒より長く待つ時だけ出す。?auto（確かめ用）の時は掛けない
const MAKU = (() => {
  const Q = new URLSearchParams(location.search), AUTO = Q.has('auto'), matsu = ms => new Promise(r => setTimeout(r, ms));
  const st = document.createElement('style');
  st.textContent = `html.maku{background:#f3e6dc}
  #maku{position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:#f3e6dc;color:#7d5d49;font:700 17px/1.6 "Segoe UI","Yu Gothic UI","Meiryo",system-ui,sans-serif;opacity:1;transition:opacity .35s}
  #maku.hiraku{opacity:0;pointer-events:none} #maku.sugu{transition:none} #maku[hidden]{display:none}
  #maku span{animation:makuJi .3s .6s both} @keyframes makuJi{from{opacity:0}}`;
  document.head.appendChild(st);
  const e = document.createElement('div'); e.id = 'maku'; e.hidden = true; document.documentElement.appendChild(e);
  let ban = 0;
  const shimeru = (ji = '読み込んでいます…') => { if (AUTO) return; ban++; if (!e.hidden && !e.classList.contains('hiraku')) return; e.innerHTML = '<span></span>'; e.firstChild.textContent = ji; e.classList.remove('hiraku'); e.classList.add('sugu'); e.hidden = false; document.documentElement.classList.add('maku'); };
  const akeru = async () => { if (e.hidden) return; const b = ++ban; for (let i = 0; i < 2; i++) await new Promise(r => { const t = setTimeout(r, 100); requestAnimationFrame(() => { clearTimeout(t); r(); }); });   // 下の画面が 1 度描かれてから
    if (b !== ban) return; e.classList.remove('sugu'); e.classList.add('hiraku'); await matsu(380); if (b === ban) { e.hidden = true; e.style.zIndex = ''; document.documentElement.classList.remove('maku'); } };
  // 公園・対決・学校・うさぎから街へもどる時：もどった瞬間に、前の子の所の街が一瞬映ってから次の子へ動いていた。幕の下で動かしてから開ける
  const modoru = () => { e.style.zIndex = ''; shimeru(''); setTimeout(akeru, 200); };
  // 公園・対決・学校・うさぎへ入る時：中のページの、地の色だけの画面や、大きさの合わない 1 コマを見せない。中のページが始まったら haitta(待つミリ秒) を呼ぶ。呼ばれなくても 8 秒で開ける
  let iriban = 0; const hairu = () => { shimeru(); e.style.zIndex = 60; const i = ++iriban; setTimeout(() => { if (i === iriban) haitta(0); }, 8000); };
  const haitta = (ma = 120) => { const i = ++iriban; setTimeout(() => { if (i === iriban) akeru(); }, ma); };
  // 別のページへ：幕を閉じてから移る（移った先は、同じ色の幕から始まる）
  const iku = url => { if (AUTO) { location.href = url; return; } if (e.hidden) { shimeru(); e.style.zIndex = 99; e.classList.remove('sugu'); e.classList.add('hiraku'); void e.offsetWidth; e.classList.remove('hiraku'); } else e.style.zIndex = 99; setTimeout(() => { location.href = url; }, 300); };
  // three.js が読んでいる物（モデル・絵）の数。0 が続けば、出そろった
  let nokori = 0; if (document.querySelector('script[type=importmap]')) import('three').then(({ DefaultLoadingManager: M }) => { const s = M.itemStart, o = M.itemEnd; M.itemStart = u => { nokori++; s(u); }; M.itemEnd = u => { nokori--; o(u); }; }).catch(() => {});
  // 街・部屋（MAP3D）と、その中の物が出そろうまで待つ。machi：3D の用意を待つ長さ／naka：その後、中の物を待つ長さ（どちらもミリ秒。すぎたら、そのまま進む）
  const junbi = async (machi = 25000, naka = 12000) => { if (AUTO) return; let o = performance.now() + machi; while (!(window.MAP3D && MAP3D.ready) && performance.now() < o) await matsu(50);
    if (!window.MAP3D || !MAP3D.ready) return; o = performance.now() + naka; for (let n = 0; n < 5 && performance.now() < o; await matsu(50)) n = nokori > 0 ? 0 : n + 1; };
  addEventListener('pageshow', ev => { if (ev.persisted) { ban++; e.hidden = true; e.style.zIndex = ''; document.documentElement.classList.remove('maku'); } });   // 「戻る」で帰ってきた時に、閉じたままにしない
  if (Q.has('flow') || Q.has('tsuzuki') || Q.has('ninzu') || /\/home\.html$/.test(location.pathname)) shimeru();   // ホームは、見た目（menu_ban.js）が付く前の大きな絵が見えるので、いつも
  return { shimeru, akeru, modoru, hairu, haitta, iku, junbi, get nokori() { return nokori; } };
})();
