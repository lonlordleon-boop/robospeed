// ゴーカートの検定（3D）。習い事のゴーカートの中身（2026-11-07）
// keiko_games.js の openKart が、このファイルが読まれていれば（window.KART3D）こちらを呼ぶ。読まれていなければ今までの 2D の試作のまま。
//
// 形：カート教室の「検定」。コースの一部を使った短い課題を 1 回に 1 つ走る。
//   ・タイムの目安 3 段（金・銀・銅）→ ボーナス 4・3・2。走りきれば 1。失敗・時間切れは 0（参加の +2 は keiko_games.js の決まりどおり必ず入る）
//   ・コースアウト（路肩の外）・パイロンに当たる → 失敗。その場でスタートからやり直し。持ち時間（LIMIT 秒）内なら何度でも
//   ・どの課題が出るかは呼ぶ側の opts.test（キー）。無ければランダム
// 見た目：カートの後ろから追いかける視点（three.js）。カートは箱・円柱・ハンドルで組む（娘の色）。娘は小学生の体の 3D を、ブランコの座り姿勢（Swing_Sit）で乗せる。
//   路面・白線・赤白の縁石・芝生・パイロン・タイヤの壁はキャンバスと部品で作り、画像は使わない。
// 使い方（keiko_games.js と同じ口）：
//   KART3D.open({ view, name, color, genre: '元気少女', test: 'corner', sfx: { end(ok), ng() }, ear: true, onEnd(res) })
//   res = { key: 'kart', test, cleared, timeUp, gave, secs, stat: '体力', gain, bonus, rank, word }
// three.js は、読む側のページが <script type="module"> で読んで window.KART3D_DEPS = { THREE, GLTFLoader } に置く（このファイルは普通の script）。
// ファイルを直接開いた時（file://）は外の module が読めないので、import はここに書かない（pages-opened-as-files の決まり）
window.KART3D = (function () {
  'use strict';
  let THREE = null, GLTFLoader = null;
  function deps() { if (THREE) return true; const d = window.KART3D_DEPS; if (!d) return false; THREE = d.THREE; GLTFLoader = d.GLTFLoader; return true; }
  const VER = '2026-11-22q';
  const JOIN = 2, GAVE = 1;                                             // keiko_games.js の決まりと同じ（参加 +2、とちゅうでやめたら +1）
  const LIMIT = 90;                                                     // 持ち時間（秒。やり直しも含めて）
  const CDN = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3GwpWtG5fM78b93azm2hwNWzjTa/';
  // 小学生の体の 3D（meshy7.html の小学期と同じ版。ファイルを直接開いても読めるよう CDN に上げたもの。絵は glb の中の 1P の絵）
  const KIDS_E = {
    '元気少女': 'cf14dc99-158e-43b6-84d6-3690b53ad911.zip',             // meshy7/genki_e4_m7_v9.glb
    '秀才少女': '1543b260-4e8b-41a9-a5d1-cf26c5f5ccb4.zip',             // meshy7/shusai_e3_m7_v7.glb
    'お嬢様':   '809990d7-3b70-43c9-b1a5-e589a289bd8b.zip',             // meshy7/ojou_e3_m7_v8.glb
    'ギャル少女': '3fb4986a-798c-485b-a20b-0894c0c0e5ec.zip',           // meshy7/gal_e3_m7_v6.glb
    '芸術少女': 'b5ee9f1b-0711-4589-8e5d-218174c8ba8a.zip',             // meshy7/art_e3_m7_v4.glb
    'わんぱく少女': 'b783b840-6c4d-4c20-9a88-7b47c0a38003.zip',         // meshy7/wanpaku_e3_m7_v3.glb
  };

  // ---- 課題 ----
  // road：コースの並び。{ len } は直線（m）、{ r, a } はカーブ（半径 m・角度 度。正は左、負は右）
  // w：コースの幅（m）。times：金・銀・銅のタイム（秒。仮。遊んでから決める）
  const TESTS = [
    { key: 'corner', name: '検定 2：コーナー', goal: '手前で減速して、コーナーを抜けて加速する',
      road: [{ len: 70 }, { r: 12, a: -90 }, { len: 45 }], w: 7, times: [11.0, 12.5, 14.5] },
  ];

  // ---- 走り方の数字（仮）----
  const VMAX = 18, ACC = 9, BRAKE = 14, DRAG = 0.35;                   // いちばん速い速さ（m/秒＝65km/h）・加速・ブレーキ・空気の抵抗
  const RMIN = 3.2, ALAT = 7.5;                                         // いちばん小さく回れる半径（m）・横にかけられる力（m/秒²。速いほど大きく回る）
  const STEER_IN = 5.5, STEER_OUT = 8;                                  // ハンドルを切る速さ・戻す速さ（1秒あたり）
  const OFF_MARGIN = 0.9;                                               // 路肩の外へこれだけ出たら失敗（m）

  // ---- 見た目（このファイルから 1 回だけ入れる）----
  const CSS = `
  /* 2026-11-11「各表示のクオリティを上げて欲しい」：表示を 1 つの見た目にそろえた。
     パネルは暗い半透明＋白い字（空・草・路面のどれの上でも読める）、数字は等幅で大きく、補足は小さく薄く。
     左の列＝題・地図・進み・切り替え、右の列＝タイム・やめる、右下＝速さとターボ、真ん中の上＝区間とコーナーの知らせ */
  .kart3d{position:absolute;inset:0;z-index:8;background:#9ed0f2;font:14px/1.5 "Segoe UI","Yu Gothic UI","Meiryo",system-ui,sans-serif;color:#fff;overflow:hidden;user-select:none;
    --glass:rgba(17,20,28,.66);--line:rgba(255,255,255,.14);--mute:rgba(255,255,255,.7);--good:#5fe08c;--bad:#ff7d7d;--gold:#ffd166;--blue:#8fd3ff;--red:#ff9aa2;--turbo:#ffd23f;--charge:#ffffff}
  .kart3d canvas.gl{position:absolute;inset:0;width:100%;height:100%;display:block}
  .kart3d .ttl,.kart3d .clk,.kart3d .spd,.kart3d .prog,.kart3d .split,.kart3d .rate,.kart3d .lights,.kart3d .mini{background:var(--glass);border:1px solid var(--line);border-radius:12px;box-sizing:border-box}
  .kart3d .hud{position:absolute;left:0;right:0;top:0;display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:10px;pointer-events:none}
  .kart3d .lcol,.kart3d .rcol{display:flex;flex-direction:column;gap:6px;min-width:0}
  .kart3d .lcol{align-items:flex-start;max-width:60%}
  .kart3d .rcol{align-items:flex-end}
  .kart3d .ttl{padding:6px 12px}
  .kart3d .ttl b{display:block;font-size:14px;font-weight:700;line-height:1.35}
  .kart3d .ttl span{display:block;font-size:11px;color:var(--mute);line-height:1.4}
  .kart3d .ttl span:empty{display:none}
  .kart3d .clk{padding:6px 14px 7px;text-align:right;font-variant-numeric:tabular-nums;min-width:136px}
  .kart3d .clk em{display:block;font-style:normal;font-size:10px;letter-spacing:.14em;color:var(--mute);line-height:1.2}
  .kart3d .clk b{display:block;font-size:30px;font-weight:800;line-height:1.12}
  .kart3d .clk span{display:block;font-size:12px;color:var(--mute);line-height:1.45}
  .kart3d .clk span:empty{display:none}
  .kart3d .clk.low .lim{color:var(--bad);font-weight:700}
  .kart3d .give,.kart3d .sgn,.kart3d .gst,.kart3d .bgm{font:inherit;font-size:12px;line-height:1;padding:6px 11px;border:1px solid var(--line);border-radius:999px;background:var(--glass);color:#fff;cursor:pointer;pointer-events:auto;display:inline-flex;align-items:center;gap:6px}
  .kart3d .tgls{display:flex;gap:6px;flex-wrap:wrap}
  .kart3d .tgl::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--good)}
  .kart3d .tgl.off{color:var(--mute)}
  .kart3d .tgl.off::before{background:rgba(255,255,255,.3)}
  .kart3d .tgl:disabled{opacity:.55;cursor:default}
  .kart3d .mini{width:132px;height:132px;display:block}
  .kart3d .prog{width:132px;padding:7px 10px 5px;font-size:11px;font-variant-numeric:tabular-nums;line-height:1.45}
  .kart3d .prog i{display:block;height:4px;border-radius:2px;background:rgba(255,255,255,.22);overflow:hidden;margin-bottom:4px}
  .kart3d .prog u{display:block;height:100%;background:#fff;transform-origin:0 50%;transform:scaleX(0)}
  .kart3d .prog span{display:block;color:var(--mute)}
  .kart3d .prog span b{color:#fff;font-weight:700}
  .kart3d .spd{position:absolute;right:10px;bottom:96px;min-width:112px;padding:6px 14px 9px;text-align:right;font-variant-numeric:tabular-nums;pointer-events:none}
  .kart3d .spd b{font-size:36px;font-weight:800;line-height:1.05}
  .kart3d .spd small{font-size:11px;color:var(--mute);margin-left:4px}
  .kart3d .spd i{display:block;height:4px;border-radius:2px;background:rgba(255,255,255,.22);overflow:hidden;margin-top:4px}
  .kart3d .spd u{display:block;height:100%;background:#fff;transform-origin:0 50%;transform:scaleX(0)}
  .kart3d .spd em{display:block;font-style:normal;font-size:9px;letter-spacing:.08em;color:var(--mute);text-align:left;line-height:1;margin-top:6px}
  .kart3d .spd .tb{margin-top:3px}
  .kart3d .spd .tb u{background:rgba(255,255,255,.45)}
  .kart3d .spd.c1 .tb u{background:var(--charge)}
  .kart3d .spd.c2 .tb u,.kart3d .spd.boost .tb u,.kart3d .spd.boost .sb u{background:var(--turbo)}
  .kart3d .spd.c1 em{color:var(--charge)}
  .kart3d .spd.c2 em,.kart3d .spd.boost em{color:var(--turbo)}
  .kart3d .spd.boost{border-color:var(--turbo);box-shadow:0 0 0 2px rgba(255,210,63,.45)}
  .kart3d .spd.boost b{color:var(--turbo)}
  .kart3d .msg{position:absolute;left:0;right:0;top:36%;text-align:center;font-size:46px;font-weight:900;line-height:1.2;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.35),0 4px 18px rgba(0,0,0,.5);pointer-events:none;letter-spacing:.06em}
  .kart3d .msg small{display:block;font-size:16px;font-weight:700;letter-spacing:.02em;margin-top:6px}
  .kart3d .msg.bad{color:var(--gold)}
  .kart3d .lights{position:absolute;left:50%;top:13%;transform:translateX(-50%);display:flex;gap:12px;padding:10px 16px;background:rgba(17,20,28,.88);pointer-events:none}
  .kart3d .lights i{width:26px;height:26px;border-radius:50%;background:#3a1012;box-shadow:inset 0 2px 4px rgba(0,0,0,.6)}
  .kart3d .lights i.on{background:#ff2b2b;box-shadow:0 0 12px 4px rgba(255,60,60,.8)}
  .kart3d .lights[hidden]{display:none}
  .kart3d .split,.kart3d .rate{position:absolute;left:50%;transform:translateX(-50%);display:flex;align-items:baseline;gap:10px;padding:6px 16px;font-size:14px;font-weight:700;font-variant-numeric:tabular-nums;pointer-events:none;white-space:nowrap;animation:k3pop .18s ease-out}
  .kart3d .split{top:17%}
  .kart3d .rate{top:26%}
  .kart3d .split b,.kart3d .rate b{font-size:22px;font-weight:800;line-height:1.1}
  .kart3d .split[hidden],.kart3d .rate[hidden]{display:none}
  .kart3d .up{color:var(--good)} .kart3d .dn{color:var(--bad)}
  .kart3d .r0{color:var(--gold)} .kart3d .r1{color:var(--blue)} .kart3d .r2{color:var(--red)}
  @keyframes k3pop{from{opacity:0;transform:translateX(-50%) translateY(-8px)}to{opacity:1;transform:translateX(-50%)}}
  /* ゴール後の結果（白いカード。数字の多い表は白地の方が読みやすい）*/
  .kart3d .res{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(580px,94%);max-height:90%;overflow:auto;box-sizing:border-box;background:#fff;color:#1c1f26;border-radius:16px;padding:18px 20px 16px;font-size:13px;box-shadow:0 10px 40px rgba(0,0,0,.35)}
  .kart3d .res[hidden]{display:none}
  .kart3d .res .hd{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}
  .kart3d .res .hd small{font-size:12px;color:#667085;letter-spacing:.1em}
  .kart3d .res .hd b{font-size:36px;font-weight:800;line-height:1.1;font-variant-numeric:tabular-nums}
  .kart3d .res .tag{font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;background:#e6f6ec;color:#16803c}
  .kart3d .res .tiles{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:12px 0 4px}
  .kart3d .res .tile{background:#f3f5f8;border-radius:10px;padding:6px 4px 5px;text-align:center}
  .kart3d .res .tile small{display:block;font-size:10px;color:#667085;line-height:1.3}
  .kart3d .res .tile b{font-size:20px;font-weight:800;font-variant-numeric:tabular-nums;line-height:1.25}
  .kart3d .res h4{margin:12px 0 5px;font-size:11px;font-weight:700;color:#667085;letter-spacing:.08em}
  .kart3d .res .secs{display:grid;grid-template-columns:repeat(auto-fit,minmax(76px,1fr));gap:6px}
  .kart3d .res .sec{background:#f3f5f8;border-radius:8px;padding:4px 6px;text-align:center;font-variant-numeric:tabular-nums;line-height:1.35}
  .kart3d .res .sec small{display:block;font-size:10px;color:#667085}
  .kart3d .res .sec b{display:block;font-size:14px}
  .kart3d .res .sec i{display:block;font-style:normal;font-size:11px;font-weight:700}
  .kart3d .res .crs{display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:5px}
  .kart3d .res .cr{display:flex;align-items:center;gap:5px;border:1px solid #e4e7ec;border-radius:8px;padding:3px 7px;font-variant-numeric:tabular-nums;line-height:1.3}
  .kart3d .res .cr small{font-size:10px;color:#98a2b3;min-width:14px}
  .kart3d .res .cr b{font-size:16px}
  .kart3d .res .cr i{font-style:normal;font-size:10px;color:#667085;margin-left:auto;text-align:right}
  .kart3d .res .cr.hit{background:#fff1f1;border-color:#ffd0d0}
  .kart3d .res .up{color:#16803c} .kart3d .res .dn{color:#d92d20}
  .kart3d .res .r0{color:#c98a00} .kart3d .res .r1{color:#2f6fd0} .kart3d .res .r2{color:#d92d20}
  .kart3d .res .note{font-size:11px;color:#667085;margin-top:6px}
  .kart3d .res button{font:inherit;font-weight:700;font-size:14px;margin-top:14px;padding:10px 22px;border:0;border-radius:10px;background:#2f6fd0;color:#fff;cursor:pointer;width:100%}
  /* 画面のボタン */
  .kart3d .pad{position:absolute;left:10px;right:10px;bottom:10px;display:flex;justify-content:space-between;align-items:flex-end;pointer-events:none}
  .kart3d .pad .g{display:flex;gap:8px;pointer-events:auto}
  .kart3d .pad button{font:inherit;font-weight:800;font-size:16px;width:58px;height:58px;border:2px solid rgba(255,255,255,.75);border-radius:50%;background:rgba(17,20,28,.45);color:#fff;cursor:pointer;touch-action:none}
  .kart3d .pad button.ka{width:70px;height:70px;background:rgba(47,111,208,.7);border-color:rgba(255,255,255,.85)}
  .kart3d .pad button.kb{background:rgba(229,72,77,.65);width:76px;border-radius:29px;font-size:13px}
  .kart3d .pad button.kd{background:rgba(255,178,77,.75);color:#1c1f26;width:72px;border-radius:29px;font-size:13px}
  .kart3d .pad button.on{background:#fff;color:#2f6fd0;box-shadow:0 0 0 3px rgba(47,111,208,.4)}
  .kart3d .pad button.kd.on{background:#ffb24d;color:#1c1f26}
  .kart3d .pad button.ka.on{background:#2f6fd0;color:#fff}
  .kart3d .pad button.kb.on{background:#e5484d;color:#fff}
  .kart3d .pad button.kd.chg{background:#e9edf3;color:#1c1f26;box-shadow:0 0 0 3px rgba(233,237,243,.5)}
  .kart3d .pad button.kd.chg2{background:var(--turbo);color:#1c1f26;box-shadow:0 0 0 3px rgba(255,210,63,.55)}
  .kart3d .key{position:absolute;left:50%;transform:translateX(-50%);bottom:14px;font-size:11px;color:rgba(255,255,255,.95);text-shadow:0 1px 3px rgba(0,0,0,.6);pointer-events:none;text-align:center;white-space:nowrap}
  @media (max-width:640px){
    /* 狭い画面（スマホの縦）：左の列を小さくまとめ、ランプと知らせは列の下へ、ボタンは 5 つが収まる大きさに */
    .kart3d .key{display:none}
    .kart3d .hud{padding:8px;gap:6px}
    .kart3d .ttl{padding:5px 10px;max-width:100%}
    .kart3d .ttl b{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .kart3d .ttl span{display:none}
    .kart3d .clk{min-width:104px;padding:5px 10px 6px} .kart3d .clk b{font-size:24px}
    .kart3d .mini{width:92px;height:92px}
    .kart3d .prog{width:92px;padding:6px 8px 4px;font-size:10px} .kart3d .prog .h{display:none}
    .kart3d .give,.kart3d .sgn,.kart3d .gst,.kart3d .bgm{font-size:11px;padding:5px 9px}
    .kart3d .spd{min-width:92px;padding:5px 10px 8px;bottom:84px} .kart3d .spd b{font-size:28px}
    .kart3d .msg{font-size:34px;top:40%}
    .kart3d .lights{top:40%;gap:9px;padding:8px 12px} .kart3d .lights i{width:22px;height:22px}
    .kart3d .split{top:40%} .kart3d .rate{top:48%}
    .kart3d .pad{left:8px;right:8px;bottom:8px} .kart3d .pad .g{gap:6px}
    .kart3d .pad button{width:50px;height:50px;font-size:14px}
    .kart3d .pad button.ka{width:62px;height:62px;font-size:12px}
    .kart3d .pad button.kb{width:60px;font-size:12px} .kart3d .pad button.kd{width:60px;font-size:12px}
    .kart3d .res{padding:14px 14px 12px} .kart3d .res .hd b{font-size:30px}
    .kart3d .res .tiles{grid-template-columns:repeat(3,1fr)}
  }`;
  let styled = false;
  function ensureStyle() { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }

  // ---- 骨合わせ（park12.html と同じ計算。ブランコの座り姿勢を、小学生の体の骨に合わせる）----
  const BONE_NAMES = ['Hips', 'Spine02', 'Spine01', 'Spine', 'neck', 'Head', 'head_end', 'headfront',
    'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
    'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
  function restOf(nodes) {                                              // 素の姿勢の「親から見た向き」と「体全体から見た向き」
    const rest = {};
    const armQ = n => {
      if (rest[n].arm) return rest[n].arm;
      const b = nodes[n], p = b.parent && nodes[b.parent.name] ? b.parent.name : null;
      rest[n].arm = p ? armQ(p).clone().multiply(rest[n].q) : rest[n].q.clone();
      return rest[n].arm;
    };
    Object.keys(nodes).forEach(n => { rest[n] = { q: nodes[n].quaternion.clone(), p: nodes[n].position.clone(), s: nodes[n].scale.clone() }; });
    Object.keys(nodes).forEach(armQ);
    return rest;
  }
  function captureRest(root) {
    let sk = null;
    root.traverse(o => { if (!sk && o.isSkinnedMesh && !/^Icosphere/.test(o.name)) sk = o.skeleton; });
    if (!sk) return null;
    const nodes = {}; sk.bones.forEach(b => { if (BONE_NAMES.includes(b.name)) nodes[b.name] = b; });
    return restOf(nodes);
  }
  function retargetClip(clip, src, dst) {                                // 出し側の動きを、受け側の骨の向きに直す
    const tracks = [], q = new THREE.Quaternion(), d = new THREE.Quaternion();
    const ratio = dst.Hips.p.length() / Math.max(1e-6, src.Hips.p.length());
    clip.tracks.forEach(tr => {
      const [name, prop] = tr.name.split('.');
      if (!src[name] || !dst[name]) return;
      const S = src[name], D = dst[name], v = tr.values.slice();
      if (prop === 'quaternion') {
        const sInv = S.q.clone().invert(), sArmInv = S.arm.clone().invert(), dArmInv = D.arm.clone().invert();
        for (let i = 0; i < v.length; i += 4) {
          q.fromArray(v, i);
          d.copy(sInv).multiply(q); d.premultiply(S.arm).multiply(sArmInv); d.premultiply(dArmInv).multiply(D.arm);
          q.copy(D.q).multiply(d).normalize(); q.toArray(v, i);
        }
        tracks.push(new THREE.QuaternionKeyframeTrack(tr.name, tr.times.slice(), v));
      } else if (prop === 'position' && name === 'Hips') {
        for (let i = 0; i < v.length; i += 3) { v[i] = D.p.x + (v[i] - S.p.x) * ratio; v[i + 1] = D.p.y + (v[i + 1] - S.p.y) * ratio; v[i + 2] = D.p.z + (v[i + 2] - S.p.z) * ratio; }
        tracks.push(new THREE.VectorKeyframeTrack(tr.name, tr.times.slice(), v));
      }
    });
    return new THREE.AnimationClip(clip.name, clip.duration, tracks);
  }
  let SIT_SRC = null;                                                   // 座り姿勢の元（swing_clips_data.js）。1 回だけ読む
  function sitSrc() {
    if (SIT_SRC) return SIT_SRC;
    SIT_SRC = new Promise((resolve, reject) => {
      if (!window.SWING_CLIPS_GLB) return reject('swing_clips_data.js が無い');
      const b = Uint8Array.from(atob(window.SWING_CLIPS_GLB), ch => ch.charCodeAt(0));
      new GLTFLoader().parse(b.buffer, '', g => {
        const nodes = {}; g.scene.traverse(o => { if (BONE_NAMES.includes(o.name)) nodes[o.name] = o; });
        resolve({ rest: restOf(nodes), clips: g.animations });
      }, reject);
    });
    return SIT_SRC;
  }
  const kidCache = new Map();                                            // 読んだモデル（ジャンル → gltf）。同じページで 2 回目は待たない
  function loadKid(url) {
    if (!kidCache.has(url)) kidCache.set(url, new Promise((res, rej) => new GLTFLoader().load(url, res, undefined, rej)));
    return kidCache.get(url);
  }
  // 2026-11-07「Meshy7でカートや地形を綺麗にして欲しい」：カート・木 2 種・岩は Meshy-7.1 で作った glb（CDN に .zip の名前で置いたもの）。
  // 草・路面・土留めの壁・空の絵は Higgsfield で描いた繰り返し貼れる絵（JPEG）。どれも読めなければ、今までの部品・キャンバスの絵のまま走れる
  const ASSETS = {
    kart: CDN + '49ce5baf-b5b4-4f81-9604-c7343e448796.zip',             // Meshy image-to-3d（絵は Meshy の text-to-image）。1 つのかたまりのまま（タイヤ・ハンドルは回らない）。
                                                                        // Blender で切り分けた物（0a2d31bb-…）は、カウルの一部がタイヤに付き、ハンドルの切り口も変だったので使わない（2026-11-07「切り分ける前のカートに戻して」）
    tree1: CDN + 'eb628bb1-f8b3-457f-a636-5cf58ed797a0.zip',            // 広葉樹（Meshy text-to-3d → refine）
    tree2: CDN + '0041fc22-10a2-43b1-a962-cbdc38cf3bca.zip',            // 針葉樹
    rock: CDN + 'df40e03b-946f-4770-8a24-a88e6368d115.zip',             // 岩（2026-11-22 から使っていない。下の FireFighter の岩に替えた）
    // 2026-11-22「石を使うなら『FireFighter』で作った石を使って欲しい」：D:\AidGames\Firefighter\concept\zelda_props\glb の 2 つを、絵を 1024 の JPEG に縮めた写し（元は 15〜19MB → 0.5MB。元のファイルは触っていない）
    ffRock1: CDN + '608762b6-ca77-4e57-b70f-3708c4e10b93.glb',          // MossyBoulder（苔の大岩）
    ffRock2: CDN + 'bdc455a4-efc2-4b34-b64d-bfd6e158b209.glb',          // SmallRocks（小さい石の寄せ集め）
    grass: CDN + '49b1bfaf-7e89-4a7a-b13d-411dc4b3ae07.jpg',            // 草（1024、繰り返し）
    asphalt: CDN + '57d796d1-51c1-4d1e-bc3e-8e27c300792d.jpg',          // 路面
    wall: CDN + '98929457-3ab5-48d7-9044-76189bccd35e.jpg',             // 土留めの壁
    sky: CDN + 'f58e2dd9-9c10-49b2-ac37-18d726f28e43.jpg',              // 空（21:9）
    // 2026-11-22「③の道ばたの物も作って」：峠の道ばたの物（Meshy text-to-3d meshy-7.1 → refine、PBR。元の形は高さ 1.9・ベンチは幅 1.9、底の真ん中が原点、正面が +Z）
    // 2026-11-22「⑤の景色に進んで」：景色の物（同じく meshy-7.1 → refine、PBR）
    maple: CDN + '035819d5-fbc3-4134-bc2e-efadc6fc2515.glb',            // もみじ（紅葉）
    cedar: CDN + '978fa094-168e-4655-9774-5cff49e18a8b.glb',            // 杉
    // 2026-11-22「遠くの木を軽い形に切り替えて」：上の木 4 種の遠く用（Blender の Decimate で面を 3 割に。形だけで材質・絵なし。UV は同じなので近く用の材質を貼る）
    tree1Far: CDN + '57e45c85-cb17-4820-b24c-d9adcad33aa6.glb',         // 広葉樹 1,195 → 358 面
    tree2Far: CDN + 'c0ece5f2-4a53-47ec-9750-9beba98f9138.glb',         // 針葉樹 2,497 → 749 面
    mapleFar: CDN + '4865f460-4183-445b-a2b9-ab188795a1a8.glb',         // もみじ 1,584 → 475 面
    cedarFar: CDN + '104766b6-a530-438f-8e8c-c247549d1654.glb',         // 杉 1,811 → 543 面
    // 低木（6eb73536-…）も作ったが使わない（2026-11-22「低木が緑の石に見えるんだよね。これは外そうか」）
    susuki: CDN + '91c180d2-4ba7-4106-a149-c84659502b94.glb',           // ススキの草むら
    // 湖の木のボート（45ab3691-…）も作ったが使わない（2026-11-22「湖が見えないのに…無くして」）
    inn: CDN + '76c17edb-7aef-4f85-a0ce-7f9cb9d1a54b.glb',              // 和風の宿（2 階建て。文字・看板なし）
    // カーブミラー（f40d9989-…）と電柱（0abfad29-…）も作ったが使わない（2026-11-22「カーブミラー要らない。電柱、日本の物じゃないから違和感ある」）
    delin: CDN + '16d39c59-4fc3-4069-87bb-64f484259446.glb',            // 視線誘導標（白い柱にだいだいの反射板）
    vend: CDN + '6cc7dbe0-8c0a-4083-aef7-836c1ad66c7e.glb',             // 自販機（文字・ロゴなし）
    bench: CDN + '1843d677-9acc-4895-bbfd-89697f4f4a11.glb',            // ベンチ
  };
  // 2026-11-22「色カートは対戦用として残す」：上のカートを Meshy の塗り直し（retexture・meshy-7・PBR、1 台 10）で 6 色にしたもの。まだどこからも読んでいない（対戦を作る時に使う）。
  // 形は同じだが、塗り直しで大きさがそろえ直されている（長い向き ±1.0・底 y=−0.53。上のカートは ±0.95・底 −0.50）ので、使う時は読み込んだ大きさから縮める。
  // 枠は灰色と頼んだが白っぽくなった物が多い。赤は 3 回目・オレンジは 4 回目の物（それより前は文字の模様や黒いポッドが出た）
  const RIVAL_KARTS = {                                                 // eslint-disable-line no-unused-vars
    red: CDN + 'e9a32c56-37b9-49dd-900a-365ac4bd40b8.glb',
    orange: CDN + 'e7f68cca-d91a-470d-ac4d-115dba91de43.glb',
    yellow: CDN + 'f525de75-2896-4ac9-a6bb-bac3fa5a4b96.glb',            // 線は黒
    green: CDN + 'fd7c11f6-b9f9-4178-bfa1-91a4135e79f6.glb',
    blue: CDN + 'd564907c-bfef-4d6b-abee-ed6f9e222ad1.glb',
    purple: CDN + 'f6863c03-efb2-4e2f-9d62-f9c9a80995a8.glb',
  };
  function cdnTex(url, rx, ry) {                                        // CDN の絵。届くまでは透明でなく、届いた時に差し替わる
    const t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (rx) t.repeat.set(rx, ry || rx); t.anisotropy = 8; return t;
  }
  // Meshy の glb から、最初のメッシュの形と材質を取り出す（InstancedMesh で並べるため）
  function firstMesh(gltf) { let m = null; gltf.scene.traverse(o => { if (!m && o.isMesh) m = o; }); return m; }

  // ---- コース（真ん中の線を 0.5m ごとに並べる）----
  const STEP = 0.5;
  function buildPath(road) {
    const pts = [];                                                     // { x, z, h, curv }  h：向き（0 で -Z へ）。curv：曲がり（1/半径。左が正）
    let x = 0, z = 0, h = 0;
    const fwd = hh => [-Math.sin(hh), -Math.cos(hh)], left = hh => [-Math.cos(hh), Math.sin(hh)];
    pts.push({ x, z, h, curv: 0 });
    for (const seg of road) {
      if (seg.len) {
        const n = Math.round(seg.len / STEP), f = fwd(h);
        for (let i = 1; i <= n; i++) { x += f[0] * STEP; z += f[1] * STEP; pts.push({ x, z, h, curv: 0 }); }
      } else {
        const sgn = seg.a < 0 ? -1 : 1, ang = Math.abs(seg.a) * Math.PI / 180, arc = seg.r * ang, n = Math.round(arc / STEP);
        const l0 = left(h), cx = x + sgn * seg.r * l0[0], cz = z + sgn * seg.r * l0[1];
        for (let i = 1; i <= n; i++) {
          h += sgn * ang / n; const l = left(h);
          x = cx - sgn * seg.r * l[0]; z = cz - sgn * seg.r * l[1];
          pts.push({ x, z, h, curv: sgn / seg.r });
        }
      }
    }
    return pts;
  }

  // 点の並び（[x, z, y] を 0.5m おき）からコースを作る（峠など、地図から起こした道。2026-11-07）
  function buildPathPts(src) {
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    const pts = src.map(q => ({ x: q[0], z: q[1], y: q[2] || 0, h: 0, curv: 0, grade: 0 }));
    const n = pts.length;
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; pts[i].h = Math.atan2(-(b.x - a.x), -(b.z - a.z)); }   // 向き（0 で -Z）
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 2)], b = pts[Math.min(n - 1, i + 2)]; pts[i].curv = wrap(b.h - a.h) / (4 * STEP); pts[i].grade = (b.y - a.y) / (4 * STEP); }
    for (let k = 0; k < 2; k++) { const c = pts.map(p => p.curv); for (let i = 0; i < n; i++) { let s = 0, m = 0; for (let j = Math.max(0, i - 4); j <= Math.min(n - 1, i + 4); j++) { s += c[j]; m++; } pts[i].curv = s / m; } }
    pts.forEach(p => { if (Math.abs(p.curv) < 1 / 60) p.curv = 0; });   // 半径 60m より緩い所は直線あつかい（縁石を置かない）
    return pts;
  }

  // ---- キャンバスで作る絵（画像は使わない）----
  function canvasTex(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (repeat) t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = 4; return t;
  }
  const texAsphalt = () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5c6168'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${0.05 + Math.random() * 0.12})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
  });
  const texGrass = () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#7fbf5a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) { g.fillStyle = `hsla(${95 + Math.random() * 25},55%,${38 + Math.random() * 20}%,.55)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 3); }
  }, [60, 60]);
  const texCurb = () => canvasTex(64, 16, (g, w, h) => { g.fillStyle = '#e5484d'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, 0, w / 2, h); });

  // ---- カート（箱・円柱・ハンドルで組む。長さ 1.5m・幅 1.0m・タイヤ半径 0.13m）----
  function buildKart(color) {
    const g = new THREE.Group();
    const body = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.1 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.8 });
    const metal = new THREE.MeshStandardMaterial({ color: 0xb9bec7, roughness: 0.4, metalness: 0.6 });
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
    add(new THREE.BoxGeometry(0.72, 0.05, 1.3), dark, 0, 0.09, 0);                       // 床のフレーム
    add(new THREE.BoxGeometry(0.46, 0.14, 0.5), body, 0, 0.17, -0.42);                    // 前のカウル
    add(new THREE.BoxGeometry(0.62, 0.1, 0.16), body, 0, 0.14, -0.72);                    // 前のバンパー
    add(new THREE.BoxGeometry(0.16, 0.11, 0.62), body, -0.42, 0.14, 0.05);                // 横のポッド（左）
    add(new THREE.BoxGeometry(0.16, 0.11, 0.62), body, 0.42, 0.14, 0.05);                 // 横のポッド（右）
    add(new THREE.BoxGeometry(0.46, 0.08, 0.26), dark, 0, 0.14, 0.44);                    // エンジンの箱
    add(new THREE.BoxGeometry(0.9, 0.08, 0.08), body, 0, 0.14, 0.66);                     // 後ろのバンパー
    add(new THREE.BoxGeometry(0.44, 0.06, 0.4), dark, 0, 0.15, 0.1);                      // 座面
    add(new THREE.BoxGeometry(0.44, 0.42, 0.07), dark, 0, 0.37, 0.33, -0.12);             // 背もたれ
    add(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 8), metal, 0, 0.29, -0.13, -0.65);    // ハンドルの柱
    const wheel = add(new THREE.TorusGeometry(0.13, 0.022, 10, 24), dark, 0, 0.42, -0.2, 0.95);   // ハンドル（曲がる時に回す。子どもの腕が届くよう、座面に近く低く）
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.03), metal); wheel.add(spoke);
    const tires = [];                                                                        // タイヤ（前 2 つは曲がる時に向きが変わる）
    [[-0.44, -0.46, true], [0.44, -0.46, true], [-0.46, 0.46, false], [0.46, 0.46, false]].forEach(([x, z, front]) => {
      const piv = new THREE.Group(); piv.position.set(x, 0.13, z); g.add(piv);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, front ? 0.11 : 0.15, 18), dark); t.rotation.z = Math.PI / 2; t.castShadow = true; piv.add(t);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, (front ? 0.11 : 0.15) + 0.01, 12), metal); hub.rotation.z = Math.PI / 2; t.add(hub);
      tires.push({ piv, t, front });
    });
    return { group: g, wheel, tires, seat: { x: 0, y: 0.18, z: 0.1 } };
  }

  // ---- 開く ----
  function open(opts) {
    if (!deps()) { console.warn('KART3D：three.js がまだ読めていない（KART3D_DEPS が無い）'); return null; }
    ensureStyle();
    const view = opts.view || document.body;
    // 走る所：検定（TESTS の課題）か、点の並びのコース（opts.course。峠など。地形・湖・ガードレール付き、コースアウトは失敗にしない）
    const C = opts.course || null;
    const T = C ? { key: C.key, name: C.name, goal: C.goal || '', w: C.w || 6.5, times: null } : (TESTS.find(t => t.key === opts.test) || TESTS[Math.floor(Math.random() * TESTS.length)]);
    const path = C ? buildPathPts(C.pts) : buildPath(T.road), half = T.w / 2, N = path.length;
    const startI = Math.round(6 / STEP), finishI = N - 1 - Math.round((C ? 45 : 6) / STEP);   // スタート線・ゴール線（端から 6m。峠はゴールのあと 45m 走り抜ける所を残す。2026-11-08「ゴール位置をもう少し手前に」）
    // コーナーの採点（2026-11-08「採点と看板も進めて」）：半径 14m より小さく曲がっている所が 6m 以上続いたら 1 つのコーナー（8m 以内の切れ目はつなぐ）。
    // 通り抜けた時に、いちばん遅かった速さを「普通に回れる限界（√(横の力 × 半径)）」と比べ、壁に当たらず 85% 以上なら ◎、60% 以上なら ○、それ以外（壁に当たった・遅い）は △
    const CORNERS = [];
    if (C) {
      const TH = 1 / 14; let i = startI;
      while (i < finishI) {
        if (Math.abs(path[i].curv || 0) > TH) {
          let j = i, gap = 0, apex = i;
          while (j < finishI && gap < 8 / STEP) { if (Math.abs(path[j].curv || 0) > TH) { gap = 0; if (Math.abs(path[j].curv) > Math.abs(path[apex].curv)) apex = j; } else gap++; j++; }
          const end = j - gap;
          if ((end - i) * STEP >= 6) CORNERS.push({ n: CORNERS.length + 1, i0: i, i1: end, apex, r: 1 / Math.abs(path[apex].curv), dir: path[apex].curv > 0 ? 1 : -1 });   // dir 1＝左へ曲がる
          i = j;
        } else i++;
      }
    }
    const sfx = opts.sfx || {}, ear = opts.ear !== false;
    const st = { on: true, phase: 'count', t: 0, left: C ? 1e9 : LIMIT, lap: 0, v: 0, steer: 0, x: 0, y: 0, z: 0, yaw: 0, vdir: 0, drift: 0, slip: 0, idx: 0, lat: 0, fails: 0, hits: 0, wallT: 0, raf: 0, last: 0, cnt: 3.4, msgT: 0, wheelSpin: 0, gl: 0, boost: 0, driftT: 0, chg: 0, splitT: 0 };
    const hold = { l: false, r: false, a: false, b: false, d: false }, ptr = new Map();

    // 画面
    const el = document.createElement('div'); el.className = 'kart3d' + (C ? '' : ' nocourse');
    // 2026-11-11「各表示のクオリティを上げて」：左の列（題・地図・進み・切り替え）と右の列（タイム・やめる）に並べ直した
    const fmtT = sec => { const cs = Math.round(sec * 100), m = Math.floor(cs / 6000), r = (cs - m * 6000) / 100; return m ? m + ':' + r.toFixed(2).padStart(5, '0') : r.toFixed(2); };   // 1 分を超えたら 3:43.82 の形
    el.innerHTML = '<canvas class="gl"></canvas>' +
      '<div class="hud"><div class="lcol"><div class="ttl"><b></b><span></span></div>' +
      (C ? '<canvas class="mini" width="264" height="264"></canvas><div class="prog"><i><u></u></i><span class="d"></span><span class="h"></span></div>' : '') +
      '<div class="tgls">' + (C ? '<button class="sgn tgl"></button>' : '') + '<button class="gst tgl"></button>' + (opts.bgm ? '<button class="bgm tgl"></button>' : '') + '</div></div>' +
      '<div class="rcol"><div class="clk"><em>タイム</em><b class="lap">0.00</b><span class="lim"></span><span class="best"></span></div><button class="give">やめる</button></div></div>' +
      '<div class="msg"></div><div class="lights"><i></i><i></i><i></i><i></i><i></i></div>' +
      '<div class="spd"><b>0</b><small>km/h</small><i class="sb"><u></u></i><em>ターボ</em><i class="tb"><u></u></i></div><div class="split" hidden></div><div class="rate" hidden></div><div class="res" hidden></div>' +
      '<div class="pad"><div class="g"><button data-k="l">◀</button><button data-k="r">▶</button></div>' +
      '<div class="g"><button class="kd" data-k="d">ドリフト</button><button class="kb" data-k="b">ブレーキ</button><button class="ka" data-k="a">アクセル</button></div></div>' +
      '<div class="key">↑ / スペース アクセル　↓ ブレーキ　← → ハンドル　Shift ドリフト</div>';
    el.querySelector('.ttl b').textContent = T.name + (opts.name ? '　' + opts.name + 'ちゃん' : '');
    el.querySelector('.ttl span').textContent = T.goal + (T.times ? '　金 ' + T.times[0].toFixed(1) + ' 秒／銀 ' + T.times[1].toFixed(1) + '／銅 ' + T.times[2].toFixed(1) : '');
    view.appendChild(el);
    // 小さな地図（コースの時だけ。道の全体と、今いる所）
    // 小さな地図（コースの時だけ）。2026-11-07「全体ではなく少し先を映るように」：カートを下寄りの真ん中に置き、進む向きを上にして、周り約 110m（先は 75m）を映す
    const mini = C ? (() => {
      const c = el.querySelector('.mini'), g = c.getContext('2d');
      const K_PX = 1.45, CX = 80, CY = 112;                              // 1m あたりの画素・カートの位置（下寄り）
      return { draw() {
        g.setTransform(264 / 160, 0, 0, 264 / 160, 0, 0);                // 2026-11-11：264 画素で描く（座標は今までどおり 160 のまま）。地の色は CSS のパネル
        g.clearRect(0, 0, 160, 160);
        g.save(); g.beginPath(); g.roundRect(0, 0, 160, 160, 14); g.clip();
        g.translate(CX, CY); g.rotate(st.yaw); g.scale(K_PX, K_PX); g.translate(-st.x, -st.z);   // 向き（yaw、0 で -Z）が上になるよう回す
        if (C.lake) { g.fillStyle = 'rgba(96,165,230,.75)'; g.beginPath(); C.lake.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); }
        const i0 = Math.max(0, st.idx - 160), i1 = Math.min(N - 1, st.idx + 400);   // 後ろ 80m・先 200m ぶんの道だけ描く
        g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = half * 2; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath();   // 道（白）
        for (let i = i0; i <= i1; i += 2) { const p = path[i]; if (i === i0) g.moveTo(p.x, p.z); else g.lineTo(p.x, p.z); }
        g.stroke();
        if (finishI >= i0 && finishI <= i1) { const p = path[finishI]; g.fillStyle = '#fff'; g.strokeStyle = '#e5484d'; g.lineWidth = 1.6; g.beginPath(); g.arc(p.x, p.z, 3.2, 0, Math.PI * 2); g.fill(); g.stroke(); }   // ゴール（白に赤い輪）
        if (ghost && ghost.visible) { g.fillStyle = '#4cc3ff'; g.strokeStyle = '#11141c'; g.lineWidth = 0.8; g.beginPath(); g.arc(ghost.position.x, ghost.position.z, 2.6, 0, Math.PI * 2); g.fill(); g.stroke(); }   // ゴースト（水色の点）
        g.restore();
        g.fillStyle = '#ffcf33'; g.beginPath(); g.moveTo(CX, CY - 9); g.lineTo(CX - 6.5, CY + 6); g.lineTo(CX, CY + 2.5); g.lineTo(CX + 6.5, CY + 6); g.closePath(); g.fill();   // カート（上向きの矢じり）
        g.strokeStyle = '#11141c'; g.lineWidth = 1.5; g.lineJoin = 'round'; g.stroke();
      } };
    })() : null;
    const progEl = C ? el.querySelector('.prog') : null, totalM = C ? (N - 1) * STEP : 0;
    const progBar = C ? progEl.querySelector('u') : null, progD = C ? progEl.querySelector('.d') : null, progH = C ? progEl.querySelector('.h') : null;
    const spdBox = el.querySelector('.spd'), spdBar = spdBox.querySelector('.sb u'), trbBar = spdBox.querySelector('.tb u');
    const msg = el.querySelector('.msg'), lapEl = el.querySelector('.lap'), limEl = el.querySelector('.lim'), clkEl = el.querySelector('.clk'), spdEl = el.querySelector('.spd b');
    const pad = el.querySelector('.pad');
    function set(k, v) { hold[k] = v; const b = pad.querySelector('[data-k="' + k + '"]'); if (b) b.classList.toggle('on', v); }
    pad.addEventListener('pointerdown', ev => {                           // 指ごとに覚えるので、曲がりながらアクセルも押せる
      const b = ev.target.closest('button'); if (!b) return;
      ev.preventDefault(); ptr.set(ev.pointerId, b.dataset.k); set(b.dataset.k, true); audioOn();
      try { b.setPointerCapture(ev.pointerId); } catch (e) { /* 使えなくても動く */ }
    });
    const up = ev => { const k = ptr.get(ev.pointerId); if (k) { ptr.delete(ev.pointerId); set(k, false); } };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    const KEYS = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'a', ' ': 'a', w: 'a', ArrowDown: 'b', s: 'b', Shift: 'd' };
    function kd(ev) { const k = KEYS[ev.key]; if (!k || !st.on) return; ev.preventDefault(); audioOn(); set(k, true); }
    function ku(ev) { const k = KEYS[ev.key]; if (k) set(k, false); }
    addEventListener('keydown', kd); addEventListener('keyup', ku);
    el.querySelector('.give').onclick = () => finish({ gave: true });

    // 3D
    const cv = el.querySelector('canvas.gl');
    const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9ed0f2); scene.fog = C ? new THREE.Fog(0xd6e6f2, 180, 1100) : new THREE.Fog(0xcfe6f5, 60, 260);
    const cam = new THREE.PerspectiveCamera(58, 1, C ? 0.3 : 0.1, C ? 3000 : 400);   // 峠は遠くまで描くぶん、手前を 0.3 にして奥行きの精度を保つ
    scene.add(new THREE.HemisphereLight(0xdcefff, 0x6f9a4f, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 2.0); sun.position.set(30, 60, 20); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.near = 1; sun.shadow.camera.far = 200;
    sun.shadow.camera.left = sun.shadow.camera.bottom = -40; sun.shadow.camera.right = sun.shadow.camera.top = 40; sun.shadow.bias = -0.0008;
    scene.add(sun); scene.add(sun.target);
    // 地面：検定は平らな芝生。コースの時は地形（標高の格子）と湖
    let terrainH = null;                                                // コースの時：地面の高さを返す（木を置く・娘の足元）
    if (!C) {
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshStandardMaterial({ map: texGrass(), roughness: 1 }));
      ground.rotation.x = -Math.PI / 2; ground.position.y = -0.01; ground.receiveShadow = true; scene.add(ground);
    } else {
      const Tg = C.terrain, nx = Tg.nx, nz = Tg.nz, cell = Tg.cell, H = Tg.h.map(r => r.slice());
      // 道の下と近くは道の高さに合わせて平らにし、少し離れた所でもとの地形へつなぐ（道が地面に埋まったり浮いたりしないように）
      // 2026-11-07「道路に地形がはみ出してるから直して欲しい」：ヘアピンの並びでは上の道と下の道が近く、一番近い道の高さで平らにすると、
      // 上の道に合わせた格子点と下の道に合わせた格子点の間の面が、下の道の上を横切っていた。道から R0 以内にある格子点は、その範囲に入る
      // 道の中で一番低い高さに合わせ（yMin）、道の面より 0.35m 下げる（道と地面のすき間は、道の縁の土留めの壁（下の skirt）で隠す）
      const R0 = half + 2.5, R1 = R0 + 14, dmin = new Float32Array(nx * nz).fill(1e9), yAt = new Float32Array(nx * nz), yMin = new Float32Array(nx * nz).fill(1e9);
      for (let i = 0; i < N; i += 2) {
        const p = path[i], ci = (p.x - Tg.x0) / cell, cj = (p.z - Tg.z0) / cell, r = Math.ceil(R1 / cell);
        for (let j = Math.max(0, Math.floor(cj) - r); j <= Math.min(nz - 1, Math.ceil(cj) + r); j++) for (let k = Math.max(0, Math.floor(ci) - r); k <= Math.min(nx - 1, Math.ceil(ci) + r); k++) {
          const d = Math.hypot((k - ci) * cell, (j - cj) * cell), q = j * nx + k; if (d < dmin[q]) { dmin[q] = d; yAt[q] = p.y; }
          if (d < R0 + cell && p.y < yMin[q]) yMin[q] = p.y;
        }
      }
      for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++) {
        const q = j * nx + k, d = dmin[q]; if (d >= R1) continue;
        const base = Math.min(yAt[q], yMin[q]) - 0.35, t = d < R0 ? 0 : (d - R0) / (R1 - R0), s = t * t * (3 - 2 * t);
        H[j][k] = Math.min(base * (1 - s) + H[j][k] * s, d < R0 + cell ? base : 1e9);   // 道のすぐそばの格子点は、どの向きの面も道の面を越えないよう、必ず base 以下
      }
      terrainH = (x, z) => { const fi = (x - Tg.x0) / cell, fj = (z - Tg.z0) / cell, i0 = Math.max(0, Math.min(nx - 2, Math.floor(fi))), j0 = Math.max(0, Math.min(nz - 2, Math.floor(fj))), fx = Math.max(0, Math.min(1, fi - i0)), fz = Math.max(0, Math.min(1, fj - j0)); return (H[j0][i0] * (1 - fx) + H[j0][i0 + 1] * fx) * (1 - fz) + (H[j0 + 1][i0] * (1 - fx) + H[j0 + 1][i0 + 1] * fx) * fz; };
      // 2026-11-22「地形でも見えない範囲は、無くしてくれていいよ」：道から見えない地形と、そこに置く物（木・岩・ススキ・宿）を無くす。
      // 道に沿って 10m ごとに、目の高さ（道 +4m）から 720 方向へ格子を 5m ずつたどり、手前の稜線より上に出ている格子点に印を付ける
      // （物の頭が見える分として 4m の余裕）。稜線のすき間から空がのぞかないよう、印の周り 2 マス（10m）も残す
      const vis = new Uint8Array(nx * nz);
      {
        const EYE = 4, TOL = 4, FAR = 1100, NR = 720, t0 = performance.now();
        for (let i = 0; i < N; i += Math.round(10 / STEP)) {
          const p = path[i], ex = p.x, ez = p.z, ey = (p.y || 0) + EYE;
          for (let r = 0; r < NR; r++) {
            const a = r / NR * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a); let maxT = -Infinity;
            for (let s = cell; s < FAR; s += cell) {
              const k = Math.round((ex + dx * s - Tg.x0) / cell), j = Math.round((ez + dz * s - Tg.z0) / cell);
              if (k < 0 || j < 0 || k >= nx || j >= nz) break;
              const hh = H[j][k], tt = (hh - ey) / s;
              if ((hh + TOL - ey) / s >= maxT) vis[j * nx + k] = 1;
              if (tt > maxT) maxT = tt;
            }
          }
        }
        for (let pass = 0; pass < 2; pass++) {                           // 2 マス広げる
          const src = vis.slice();
          for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++) { if (src[j * nx + k]) continue;
            for (let dj = -1; dj <= 1 && !vis[j * nx + k]; dj++) for (let dk = -1; dk <= 1; dk++) { const jj = j + dj, kk = k + dk; if (jj >= 0 && kk >= 0 && jj < nz && kk < nx && src[jj * nx + kk]) { vis[j * nx + k] = 1; break; } } }
        }
        let n = 0; for (let q = 0; q < vis.length; q++) n += vis[q];
        st.visFrac = n / vis.length; st.visMs = Math.round(performance.now() - t0);                    // 確かめ用：見える格子の割合と、調べるのにかかった時間
      }
      const seen = (x, z) => { const k = Math.round((x - Tg.x0) / cell), j = Math.round((z - Tg.z0) / cell); return k >= 0 && j >= 0 && k < nx && j < nz && vis[j * nx + k] === 1; };
      const geo = new THREE.PlaneGeometry((nx - 1) * cell, (nz - 1) * cell, nx - 1, nz - 1);   // 頂点は左上から右へ・下へ（z0 側が先）
      const pa = geo.attributes.position, col = new Float32Array(pa.count * 3), rnd = mulberry(11);
      for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++) {
        const q = j * nx + k, y = H[j][k];
        pa.setXYZ(q, Tg.x0 + k * cell, y, Tg.z0 + j * cell);
        const sx = (H[j][Math.min(nx - 1, k + 1)] - H[j][Math.max(0, k - 1)]) / (2 * cell), sz = (H[Math.min(nz - 1, j + 1)][k] - H[Math.max(0, j - 1)][k]) / (2 * cell), slope = Math.hypot(sx, sz);
        // 草の絵を貼り、頂点の色はその明るさの調整に使う（道のそばは明るく、急な所は暗く少し茶色く）
        const near = dmin[q] < R0 + 1, g0 = 0.92 + rnd() * 0.08, t = Math.min(1, slope * 1.2);
        const r = near ? 1.0 : 0.78 + t * 0.12, gch = near ? 1.0 : g0 - t * 0.42, b = near ? 0.95 : 0.80 - t * 0.35;
        col[q * 3] = r; col[q * 3 + 1] = gch; col[q * 3 + 2] = b;
      }
      {                                                                   // 見えないマス（4 隅どれにも印が無い）は面を作らない（三角形の並びは PlaneGeometry と同じ向き）
        const idx = [];
        for (let j = 0; j < nz - 1; j++) for (let k = 0; k < nx - 1; k++) {
          const a = j * nx + k, b = (j + 1) * nx + k, c = (j + 1) * nx + k + 1, d = j * nx + k + 1;
          if (vis[a] || vis[b] || vis[c] || vis[d]) idx.push(a, b, d, b, c, d);
        }
        geo.setIndex(idx);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
      const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: cdnTex(ASSETS.grass, (nx - 1) * cell / 9, (nz - 1) * cell / 9), vertexColors: true, roughness: 1 })); ground.receiveShadow = true; scene.add(ground);
      // 空（Higgsfield の絵を、カメラについてくる大きな半球の内側に貼る。2 周ぶん貼って横の伸びを抑える）
      {
        const dome = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 20, 0, Math.PI * 2, 0, Math.PI * 0.52), new THREE.MeshBasicMaterial({ map: cdnTex(ASSETS.sky, 2, 1), side: THREE.BackSide, fog: false, depthWrite: false }));
        dome.renderOrder = -1; scene.add(dome); st.dome = dome;
      }
      if (C.lake && C.lake.length > 2) {                                 // 湖（水面の板。形は地図から）
        const sh = new THREE.Shape(); C.lake.forEach((p, i) => i ? sh.lineTo(p[0], -p[1]) : sh.moveTo(p[0], -p[1])); sh.closePath();
        const lake = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: 0x3f86c9, roughness: 0.15, metalness: 0.25 }));
        lake.rotation.x = -Math.PI / 2; lake.position.y = (C.lakeY || 0) + 0.06; scene.add(lake);
      }
      // 木と岩（地形の上。道の近く・湖の中には置かない）。置き場所を先に決め、まず部品の木で置き、Meshy の木・岩が届いたら差し替える
      // 2026-11-22：湖の中かどうかを「湖の水面より低いか」で見ていたため、湖より低いコースの下 8 割（標高 273m より下）に木も岩も 1 本も無かった。
      // 湖の形（C.lake）の中かどうかで見るように直し、広がった分だけ数を増やした（木 900 → 1400、岩 140 → 200。岩はその後 60 に減らした）
      const LK = C.lake && C.lake.length > 2 ? C.lake : null;
      const inLakeT = (x, z) => { if (!LK) return false; let c = false; for (let a = 0, b = LK.length - 1; a < LK.length; b = a++) { const A = LK[a], B = LK[b]; if ((A[1] > z) !== (B[1] > z) && x < (B[0] - A[0]) * (z - A[1]) / (B[1] - A[1]) + A[0]) c = !c; } return c; };
      // 2026-11-22「石が道に出てるのがあった」：道からの近さを格子点の値（dmin）だけで見ていたので、格子の中の置き場所によっては道に近すぎた。
      // 置く前に、道の真ん中の線からの本当の距離（roadDist）でも確かめる（木・岩・低木・ススキ・宿）
      const roadDist = (x, z) => { let b = 1e18; for (let i = 0; i < N; i += 2) { const dx = path[i].x - x, dz = path[i].z - z, d = dx * dx + dz * dz; if (d < b) b = d; } return Math.sqrt(b); };
      const spots = [], rocks = [];
      const TREE_N = Math.round(1400 * st.visFrac);                       // 見える所だけに置くので、見える所の濃さが前と同じになる本数に（2026-11-22）
      for (let tries = 0; tries < 40000 && spots.length < TREE_N; tries++) {
        const k = Math.floor(rnd() * (nx - 1)), j = Math.floor(rnd() * (nz - 1)), q = j * nx + k; if (dmin[q] < R0 + 2) continue;
        const x = Tg.x0 + (k + rnd()) * cell, z = Tg.z0 + (j + rnd()) * cell, y = terrainH(x, z); if (!seen(x, z) || inLakeT(x, z) || (dmin[q] < R0 + 2 + cell * 1.5 && roadDist(x, z) < half + 2.5)) continue;
        // 2026-11-22「⑤の景色に進んで」：木の種類を 2 → 4 に（広葉樹 35%・針葉樹 15%・もみじ 22%・杉 28%）
        spots.push({ x, y, z, s: 0.9 + rnd() * 0.9, rot: rnd() * 6.28, kind: (r => r < 0.35 ? 0 : r < 0.5 ? 1 : r < 0.72 ? 2 : 3)(rnd()) });
      }
      // 2026-11-22「石が多過ぎる。石を使うなら『FireFighter』で作った石を使って欲しい」：岩は 200 → 60 に減らし、形は FireFighter の苔の大岩（4 割、高さ 0.8〜1.8m）と小さい石の寄せ集め（6 割、0.5〜1.0m）に
      for (let tries = 0; tries < 12000 && rocks.length < 60; tries++) {
        const k = Math.floor(rnd() * (nx - 1)), j = Math.floor(rnd() * (nz - 1)), q = j * nx + k; if (dmin[q] < R0 + 1.5 || dmin[q] > 60) continue;   // 岩は道からそう遠くない所に
        const x = Tg.x0 + (k + rnd()) * cell, z = Tg.z0 + (j + rnd()) * cell, y = terrainH(x, z); if (!seen(x, z) || inLakeT(x, z)) continue;
        const kind = rnd() < 0.4 ? 0 : 1, h = kind === 0 ? 0.8 + rnd() * 1.0 : 0.5 + rnd() * 0.5;
        if (roadDist(x, z) < half + 1.5 + h * 0.6 + 1) continue;                                         // 岩の半分の幅（高さの 0.6 倍ほど）を足しても、ガードレールの外 1m 以上
        rocks.push({ x, y, z, h, kind, rot: rnd() * 6.28 });
      }
      const m4 = new THREE.Matrix4(), tr = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3(), yAxis = new THREE.Vector3(0, 1, 0);
      const trunkM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.24, 1.6, 6), new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 1 }), spots.length);
      const leafM = new THREE.InstancedMesh(new THREE.ConeGeometry(1.6, 3.6, 7), new THREE.MeshStandardMaterial({ color: 0x3b7f36, roughness: 1 }), spots.length);
      spots.forEach((p, i) => { sc.set(p.s, p.s, p.s); rq.setFromAxisAngle(yAxis, p.rot); tr.set(p.x, p.y + 0.8 * p.s, p.z); m4.compose(tr, rq, sc); trunkM.setMatrixAt(i, m4); tr.set(p.x, p.y + 3.2 * p.s, p.z); m4.compose(tr, rq, sc); leafM.setMatrixAt(i, m4); });
      trunkM.castShadow = leafM.castShadow = true; scene.add(trunkM); scene.add(leafM);
      // Meshy の木（広葉樹・針葉樹）と岩。元の形は高さ 1.8 ほどなので、木は 3.8〜5.6m、岩は 0.6〜2m に。岩は少し地面に沈める
      // 2026-11-22：もみじ（3.4〜4.6m、広葉樹と同じ）と杉（6.7〜9.4m）を足した
      // 2026-11-22「遠くの木を軽い形に切り替えて」：木の種類ごとに、面を 3 割に減らした遠く用の形（材質は近く用と同じ物を貼る）も読み、
      // カメラから 100m より遠い木は遠く用で描く（0.2 秒ごとに分け直す）。遠く用が読めない種類は、全部近く用のまま
      const FAR_OF = [ASSETS.tree1Far, ASSETS.tree2Far, ASSETS.mapleFar, ASSETS.cedarFar];
      Promise.all([loadKid(ASSETS.tree1), loadKid(ASSETS.tree2), loadKid(ASSETS.maple), loadKid(ASSETS.cedar), loadKid(ASSETS.ffRock1), loadKid(ASSETS.ffRock2)].concat(FAR_OF.map(u => loadKid(u).catch(() => null)))).then(gs => {
        if (!st.on) return;
        const kinds = gs.slice(0, 4).map(g => firstMesh(g)), rockMs = gs.slice(4, 6).map(g => firstMesh(g)), fars = gs.slice(6, 10).map(g => g ? firstMesh(g) : null); if (kinds.some(m => !m) || rockMs.some(m => !m)) return;
        const LOD_D2 = 100 * 100, lods = [];
        kinds.forEach((m, kind) => {
          const mine = spots.filter(p => p.kind === kind); if (!mine.length) return;
          if (kind >= 2) [].concat(m.material).forEach(mt => { if (mt.isMeshStandardMaterial) { mt.metalness = 0; mt.metalnessMap = null; mt.needsUpdate = true; } });   // 新しく作った物は金属の設定を消す（映り込みが無いと黒くなる）
          m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox, h = bb.max.y - bb.min.y;
          const im = new THREE.InstancedMesh(m.geometry, m.material, mine.length), M = new Float32Array(mine.length * 16);
          mine.forEach((p, i) => { const k = (kind === 3 ? 4 + p.s * 3 : 2.1 + p.s * 1.4) / h; sc.set(k, k, k); rq.setFromAxisAngle(yAxis, p.rot); tr.set(p.x, p.y - bb.min.y * k, p.z); m4.compose(tr, rq, sc); im.setMatrixAt(i, m4); m4.toArray(M, i * 16); });
          im.castShadow = true; scene.add(im);
          const fm = fars[kind]; if (!fm) return;
          const imF = new THREE.InstancedMesh(fm.geometry, m.material, mine.length); imF.castShadow = true; imF.count = 0; scene.add(imF);
          im.frustumCulled = imF.frustumCulled = false;                    // 毎回中身が入れ替わるので、まとめての見切りはしない
          lods.push({ im, imF, M, X: Float32Array.from(mine, p => p.x), Z: Float32Array.from(mine, p => p.z) });
        });
        let lodT = -1e9;
        st.lod = c => {                                                   // 描く直前に呼ぶ：近い木は近く用、遠い木は遠く用へ振り分ける
          const now = performance.now(); if (now - lodT < 200) return; lodT = now;
          const cx = c.position.x, cz = c.position.z; let nNear = 0;
          lods.forEach(L => { const A = L.im.instanceMatrix.array, B = L.imF.instanceMatrix.array; let a = 0, b = 0;
            for (let i = 0; i < L.X.length; i++) { const dx = L.X[i] - cx, dz = L.Z[i] - cz, src = L.M.subarray(i * 16, i * 16 + 16); if (dx * dx + dz * dz < LOD_D2) A.set(src, 16 * a++); else B.set(src, 16 * b++); }
            L.im.count = a; L.imF.count = b; L.im.instanceMatrix.needsUpdate = L.imF.instanceMatrix.needsUpdate = true; nNear += a; });
          st.lodNear = nNear;                                             // 確かめ用：近く用で描いている本数
        };
        st.lod(cam);
        rockMs.forEach((m, kind) => {                                    // FireFighter の岩 2 種。高さの 1 割を地面に沈める
          const mine = rocks.filter(p => p.kind === kind); if (!mine.length) return;
          [].concat(m.material).forEach(mt => { if (mt.isMeshStandardMaterial) { mt.metalness = 0; mt.metalnessMap = null; mt.needsUpdate = true; } });
          m.geometry.computeBoundingBox(); const rb = m.geometry.boundingBox, rh = rb.max.y - rb.min.y;
          const rim = new THREE.InstancedMesh(m.geometry, m.material, mine.length);
          mine.forEach((p, i) => { const k = p.h / rh; sc.set(k, k, k); rq.setFromAxisAngle(yAxis, p.rot); tr.set(p.x, p.y - rb.min.y * k - 0.1 * p.h, p.z); m4.compose(tr, rq, sc); rim.setMatrixAt(i, m4); });
          rim.castShadow = true; rim.receiveShadow = true; scene.add(rim);
        });
        scene.remove(trunkM); scene.remove(leafM);
      }).catch(e => console.warn('Meshy の木・岩が読めない（部品の木のまま）', e));
      // 2026-11-22「⑤の景色に進んで」：低木・ススキの草むら（道のそば）、湖のボート、和風の宿（スタートの湖畔と、ゴールの伊香保側）。どれも Meshy-7.1。
      // 木と岩とは別の乱数を使う（前からある物の置き場所は変えない）。届いたら InstancedMesh で並べ、読めなければ何も置かない
      {
        const rnd2 = mulberry(23), lake = LK, lakeY = C.lakeY != null ? C.lakeY : -1e9, inLake = inLakeT;
        const dry = (x, z) => !inLake(x, z);                              // 湖の形の外なら置ける（水面の高さで比べると、湖より 100m 低いゴール側がどこも外れてしまう）
        const dAt = (x, z) => { const k = Math.round((x - Tg.x0) / cell), j = Math.round((z - Tg.z0) / cell); return k < 0 || j < 0 || k >= nx || j >= nz ? 1e9 : dmin[j * nx + k]; };
        const near = (lo, hi, max, s0, s1) => { const out = []; for (let t = 0; t < max * 20 && out.length < max; t++) {   // 道からの近さが lo〜hi の所（道の点から横へ探す。ほかの道に近すぎる所は外す）
          const p = path[Math.floor(rnd2() * N)], sd = rnd2() < 0.5 ? 1 : -1, off = lo + rnd2() * (hi - lo), x = p.x - Math.cos(p.h) * sd * off, z = p.z + Math.sin(p.h) * sd * off;
          if (!seen(x, z) || dAt(x, z) < lo - cell * 0.5 || !dry(x, z) || roadDist(x, z) < lo - 0.5) continue;
          out.push({ x, y: terrainH(x, z) - 0.05, z, h: s0 + rnd2() * (s1 - s0), rot: rnd2() * 6.28 }); } return out; };
        const L = { susuki: near(R0 + 0.3, 14, 260, 1.0, 1.6), inn: [] };                               // 低木（350）は「緑の石に見える」で外した（2026-11-22）
        // 湖のボート（5 そう）も置いたが、「湖が見えないのに、そこにボート置くのもどうかしてるよ。無くして」（2026-11-22）で外した
        // 宿：スタート（湖畔）とゴール（伊香保側）のそれぞれ最初・最後の 300m の道の横 14〜45m で、なるべく平らな所に、道の方を向けて（スタート 2 軒・ゴール 3 軒）
        //   （はじめは端から 100m 四方で探したが、ゴール側は坂が急で 1 軒も置けなかった）
        [[0, 2], [N - 1 - Math.round(300 / STEP), 3]].forEach(([i0, n]) => {
          const mine = [];
          for (let t = 0; t < 20000 && mine.length < n; t++) {
            const p = path[Math.min(N - 1, i0 + Math.floor(rnd2() * 300 / STEP))], sd = rnd2() < 0.5 ? 1 : -1, off = 14 + rnd2() * 31;
            const x = p.x - Math.cos(p.h) * sd * off, z = p.z + Math.sin(p.h) * sd * off; if (!seen(x, z) || dAt(x, z) < R0 + 10 || roadDist(x, z) < half + 10) continue;
            const hs = [[0, 0], [7, 6], [-7, 6], [7, -6], [-7, -6]].map(o => terrainH(x + o[0], z + o[1])); if (Math.max(...hs) - Math.min(...hs) > 5) continue;
            if (![[0, 0], [9, 9], [-9, 9], [9, -9], [-9, -9]].every(o => dry(x + o[0], z + o[1]))) continue;
            if (mine.concat(L.inn).some(b => Math.hypot(b.x - x, b.z - z) < 24)) continue;
            let best = 1e9, bx = 0, bz = 0; for (let i = 0; i < N; i += 4) { const dd = Math.hypot(path[i].x - x, path[i].z - z); if (dd < best) { best = dd; bx = path[i].x; bz = path[i].z; } }
            mine.push({ x, y: Math.min(...hs) - 0.3, z, w: 14, rot: Math.atan2(bx - x, bz - z) });   // 正面（+Z）を一番近い道へ。低い角に合わせ、少し沈める
          }
          L.inn.push(...mine);
        });
        // 宿の中に木・岩が生えないよう、宿から 12m 以内の木・岩を外す（木・岩の Meshy の形はまだ届いていないので、届いた時にはこの並びで置かれる）
        [spots, rocks].forEach(arr => { for (let i = arr.length - 1; i >= 0; i--) if (L.inn.some(b => Math.hypot(b.x - arr[i].x, b.z - arr[i].z) < 12)) arr.splice(i, 1); });
        const KEYS = Object.keys(L);
        Promise.all(KEYS.map(k => loadKid(ASSETS[k]))).then(gs => {
          if (!st.on) return;
          gs.forEach((g, n) => {
            const k = KEYS[n], list = L[k], m = firstMesh(g); if (!m || !list.length) return;
            [].concat(m.material).forEach(mt => { if (mt.isMeshStandardMaterial) { mt.metalness = 0; mt.metalnessMap = null; mt.needsUpdate = true; } });
            m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox;
            const im = new THREE.InstancedMesh(m.geometry, m.material, list.length);
            list.forEach((p, i) => { const f = p.w ? p.w / (bb.max.x - bb.min.x) : p.h / (bb.max.y - bb.min.y);
              sc.set(f, f, f); rq.setFromAxisAngle(yAxis, p.rot); tr.set(p.x, p.y - bb.min.y * f - (p.sink || 0), p.z); m4.compose(tr, rq, sc); im.setMatrixAt(i, m4); });
            im.castShadow = k !== 'susuki'; im.receiveShadow = true; scene.add(im);
          });
          st.scenery = Object.fromEntries(KEYS.map(k => [k, L[k].length]));                                // 確かめ用：置いた数
        }).catch(e => console.warn('景色の物が読めない（置かない）', e));
      }
    }
    // 路面（真ん中の線から左右へ広げた帯）
    {
      const pos = [], uv = [], idx = [], left = p => [-Math.cos(p.h), Math.sin(p.h)];
      path.forEach((p, i) => { const l = left(p); pos.push(p.x + l[0] * half, p.y || 0, p.z + l[1] * half, p.x - l[0] * half, p.y || 0, p.z - l[1] * half); uv.push(0, i * STEP / 4, 1, i * STEP / 4); });
      for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
      const road = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: C ? cdnTex(ASSETS.asphalt, 1, 1) : texAsphalt(), roughness: 0.95 })); road.receiveShadow = true; scene.add(road);
      // 白線（両端）と、カーブの縁石（赤白）
      const strip = (off, w, y, mat, from, to) => {
        const P = [], I = [];
        for (let i = from; i <= to; i++) { const p = path[i], l = left(p), py = (p.y || 0) + y; P.push(p.x + l[0] * (off + w), py, p.z + l[1] * (off + w), p.x + l[0] * (off - w), py, p.z + l[1] * (off - w)); }
        for (let i = 0; i < to - from; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        const U = []; for (let i = from; i <= to; i++) U.push(0, (i - from) * STEP / 1.0, 1, (i - from) * STEP / 1.0); g2.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
        g2.setIndex(I); g2.computeVertexNormals(); const m = new THREE.Mesh(g2, mat); m.receiveShadow = true; scene.add(m); return m;
      };
      const white = new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      strip(half - 0.12, 0.06, 0.006, white, 0, N - 1); strip(-(half - 0.12), 0.06, 0.006, white, 0, N - 1);
      const curb = new THREE.MeshStandardMaterial({ map: texCurb(), roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      let i0 = -1;
      for (let i = 0; i <= N; i++) {
        const c = i < N ? path[i].curv : 0;
        if (c !== 0 && i0 < 0) i0 = Math.max(0, i - 4);
        if (c === 0 && i0 >= 0) { const i1 = Math.min(N - 1, i + 4); strip(half + 0.18, 0.22, 0.012, curb, i0, i1); strip(-(half + 0.18), 0.22, 0.012, curb, i0, i1); i0 = -1; }
      }
      // スタート線・ゴール線（市松）
      const check = canvasTex(64, 16, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; for (let k = 0; k < 8; k++) g.fillRect(k * 8, (k % 2) * 8, 8, 8); });
      [startI, finishI].forEach(i => {
        const p = path[i], m = new THREE.Mesh(new THREE.PlaneGeometry(T.w, 0.8), new THREE.MeshStandardMaterial({ map: check, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));   // 路面と同じ高さでちらつかないよう手前へ（峠は遠くまで描くので、少し上げるだけでは足りない）
        m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, p.h, 0);   // 先に道の向きへ回してから寝かせる（前は寝かせたあとに回していて、峠ではスタート線が道に沿う向きになっていた。2026-11-08）
        m.position.set(p.x, (p.y || 0) + 0.008, p.z); scene.add(m);
      });
      // 2026-11-08「スタートとゴールを良くして欲しい。スタートは、サーキットのランプによるスタートが良い」：
      // スタート線の 10m 先に門を立て、横の梁に赤いランプを 5 つ（スタートの合図：1 つずつ点いて、全部消えたら GO）。
      // ゴール線には門と市松の幕、わきに旗（風になびく）
      const gantry = (i, y0) => {                                        // 道をまたぐ門（柱 2 本と梁）。向きは道に合わせる
        const p = path[i], l = left(p), g = new THREE.Group(), post = new THREE.MeshStandardMaterial({ color: 0xdfe3e8, roughness: 0.5, metalness: 0.4 });
        g.position.set(p.x, (p.y || 0), p.z); g.rotation.y = p.h;
        [-1, 1].forEach(sd => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, y0, 10), post); c.position.set(sd * (half + 0.7), y0 / 2, 0); c.castShadow = true; g.add(c); });
        const beam = new THREE.Mesh(new THREE.BoxGeometry(T.w + 1.6, 0.22, 0.22), post); beam.position.y = y0; beam.castShadow = true; g.add(beam);
        scene.add(g); return g;
      };
      {
        const g = gantry(Math.min(N - 1, startI + Math.round(10 / STEP)), 4.2);
        const box = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, 0.3), new THREE.MeshStandardMaterial({ color: 0x1c1f26, roughness: 0.7 })); box.position.set(0, 3.7, 0.12); g.add(box);
        st.lights3d = [];
        for (let k = 0; k < 5; k++) {
          const lm = new THREE.MeshStandardMaterial({ color: 0x3a1012, emissive: 0x000000, roughness: 0.4 });
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), lm); b.position.set((k - 2) * 0.5, 3.7, 0.3); g.add(b); st.lights3d.push(lm);
        }
      }
      {
        const g = gantry(finishI, 4.6);
        const banner = new THREE.Mesh(new THREE.PlaneGeometry(T.w + 1.2, 1.0), new THREE.MeshStandardMaterial({ map: canvasTex(128, 32, (gg, w, h) => { gg.fillStyle = '#fff'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#222'; for (let a = 0; a < 8; a++) for (let b = 0; b < 2; b++) if ((a + b) % 2 === 0) gg.fillRect(a * 16, b * 16, 16, 16); }), roughness: 0.9, side: THREE.DoubleSide }));
        banner.position.set(0, 4.0, 0); g.add(banner);
        // 旗（市松。頂点を波打たせてなびかせる）
        const fp = path[finishI], fl = left(fp), fx = fp.x + fl[0] * (half + 1.3), fz = fp.z + fl[1] * (half + 1.3), fy = fp.y || 0;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 2.6, 8), new THREE.MeshStandardMaterial({ color: 0xcfd4da, metalness: 0.5, roughness: 0.4 })); pole.position.set(fx, fy + 1.3, fz); scene.add(pole);
        const flagGeo = new THREE.PlaneGeometry(1.1, 0.75, 14, 8), flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ map: canvasTex(64, 48, (gg, w, h) => { gg.fillStyle = '#fff'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#222'; for (let a = 0; a < 8; a++) for (let b = 0; b < 6; b++) if ((a + b) % 2 === 0) gg.fillRect(a * 8, b * 8, 8, 8); }), roughness: 0.9, side: THREE.DoubleSide }));
        flag.position.set(fx, fy + 2.2, fz); flag.rotation.y = fp.h + Math.PI / 2;   // 旗は道と直角に（柱から横へ）
        const pa = flagGeo.attributes.position; const base = pa.array.slice();
        flag.userData.wave = t => { for (let i = 0; i < pa.count; i++) { const x = base[i * 3] + 0.55; pa.setZ(i, Math.sin(x * 5 - t * 7) * 0.07 * x + Math.sin(base[i * 3 + 1] * 6 + t * 5) * 0.02 * x); } pa.needsUpdate = true; flagGeo.computeVertexNormals(); };
        flag.position.x += fl[0] * 0; scene.add(flag); st.flag = flag;
      }
      // 看板（2026-11-08「看板も進めて」）：コーナーの 30m・15m 手前の左の路肩に黄色い予告板（曲がる向きの矢印と残り m）、
      // コーナーの外側の縁に黒地に黄色の矢印板を 3 枚（頂点とその前後 4m）。慣れたら「看板 なし」で消せる（localStorage kart3d.signs）
      {
        const signs = new THREE.Group(); scene.add(signs); st.signs = signs;
        const warnTex = (dir, m) => canvasTex(128, 96, (g, w, h) => {
          g.fillStyle = '#f5c400'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6);
          g.strokeStyle = '#111'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(64, 78); g.lineTo(64, 48); g.quadraticCurveTo(64, 30, 64 + dir * 18, 30); g.stroke();   // 曲がる矢印（画面では左が -X なので、左へ曲がる時は矢印も左へ）
          g.fillStyle = '#111'; g.beginPath(); g.moveTo(64 + dir * 34, 30); g.lineTo(64 + dir * 16, 18); g.lineTo(64 + dir * 16, 42); g.closePath(); g.fill();
          g.font = '700 26px sans-serif'; g.textAlign = 'center'; g.fillText(m + 'm', 64, 94 - 2);
        });
        const chevTex = dir => canvasTex(128, 64, (g, w, h) => {
          g.fillStyle = '#111'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f5c400'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
          for (let k = 0; k < 3; k++) { const x = 28 + k * 36; g.beginPath(); g.moveTo(x - dir * 10, 12); g.lineTo(x + dir * 10, 32); g.lineTo(x - dir * 10, 52); g.stroke(); }
        });
        const tex = { w: {}, c: {} }, poleM = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.5, metalness: 0.4 });
        const board = (t, i, off, w, h, y) => {                           // 道の点 i から横へ off（左が正）に、幅 w・高さ h の板を高さ y に立てる（カートが来る側を向く）
          const p = path[i], l = left(p), g = new THREE.Group(); g.position.set(p.x + l[0] * off, p.y || 0, p.z + l[1] * off); g.rotation.y = p.h;
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, y, 6), poleM); pole.position.y = y / 2; g.add(pole);
          const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, side: THREE.DoubleSide })); b.position.y = y + h / 2 - 0.02; g.add(b);
          signs.add(g);
        };
        const inCorner = i => CORNERS.some(c => i >= c.i0 - 2 && i <= c.i1 + 2);
        CORNERS.forEach(c => {
          const d = c.dir > 0 ? 1 : -1, k = c.dir > 0 ? 'l' : 'r';
          [30, 15].forEach(m => { const i = c.i0 - Math.round(m / STEP); if (i <= startI || inCorner(i)) return; tex.w[k + m] = tex.w[k + m] || warnTex(-d, m); board(tex.w[k + m], i, half + 0.9, 1.0, 0.75, 1.3); });
          tex.c[k] = tex.c[k] || chevTex(-d);
          [-8, 0, 8].forEach(o => { const i = c.apex + o; if (i < c.i0 || i > c.i1) return; board(tex.c[k], i, -d * (half + 0.55), 0.9, 0.45, 0.8); });   // 外側（左へ曲がるなら右の縁）
        });
        let on = true; try { on = localStorage.getItem('kart3d.signs') !== 'off'; } catch (e) { /* 読めなくてもよい */ }
        const sg = el.querySelector('.sgn'); const apply = () => { signs.visible = on; if (sg) { sg.textContent = '看板 ' + (on ? 'あり' : 'なし'); sg.classList.toggle('off', !on); } };
        if (sg) sg.onclick = () => { on = !on; try { localStorage.setItem('kart3d.signs', on ? 'on' : 'off'); } catch (e) { /* 保存できなくてもよい */ } apply(); };
        apply();
      }
      if (C) {                                                            // コースの時：両側にガードレール（白い帯と柱）
        // 道の縁の土留めの壁：道の縁から地面まで下ろす（地形は道より 0.35m 以上下げてあるので、そのすき間と、谷側で道が浮いて見える所を隠す）
        const wallM = new THREE.MeshStandardMaterial({ map: cdnTex(ASSETS.wall, 1, 1), color: 0xbfbab2, roughness: 1, side: THREE.DoubleSide });
        [1, -1].forEach(sd => {
          const P = [], I = [], U = [], off = sd * (half + 0.02);
          for (let i = 0; i < N; i++) { const p = path[i], l = left(p), x = p.x + l[0] * off, z = p.z + l[1] * off, y = p.y || 0;
            const yb = Math.min(y - 0.5, (terrainH ? terrainH(x, z) : y) - 0.3); P.push(x, y - 0.005, z, x, yb, z); U.push(i * STEP / 3, 0, i * STEP / 3, (y - yb) / 3); }
          for (let i = 0; i < N - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
          const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g2.setIndex(I); g2.computeVertexNormals();
          const m = new THREE.Mesh(g2, wallM); m.receiveShadow = true; scene.add(m);
        });
        const railM = new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide });
        [1, -1].forEach(sd => {
          const P = [], I = [], off = sd * (half + 0.45);
          for (let i = 0; i < N; i++) { const p = path[i], l = left(p), x = p.x + l[0] * off, z = p.z + l[1] * off, y = p.y || 0; P.push(x, y + 0.38, z, x, y + 0.56, z); }
          for (let i = 0; i < N - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
          const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g2.setIndex(I); g2.computeVertexNormals();
          scene.add(new THREE.Mesh(g2, railM));
        });
        const postG = new THREE.BoxGeometry(0.08, 0.6, 0.08), postM = new THREE.InstancedMesh(postG, new THREE.MeshStandardMaterial({ color: 0xcfd4da, roughness: 0.6 }), Math.ceil(N / 4) * 2 + 2);
        const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(1, 1, 1); let np = 0;
        for (let i = 0; i < N; i += 4) { const p = path[i], l = left(p); q4.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.h);
          [1, -1].forEach(sd => { v3.set(p.x + l[0] * sd * (half + 0.45), (p.y || 0) + 0.3, p.z + l[1] * sd * (half + 0.45)); m4.compose(v3, q4, s3); postM.setMatrixAt(np++, m4); }); }
        postM.count = np; scene.add(postM);
        // 2026-11-22「③の道ばたの物も作って」：道ばたの物を置く。どれもガードレールの外なので当たり判定は無い。置き場所を先に決め、Meshy の形が届いたら InstancedMesh で並べる（読めなければ何も置かない）
        //   視線誘導標＝コーナー以外で 16m ごと・両側（流れる物を増やして速さを見せる）
        //   休憩所＝スタートの 22m 先とゴールの 12m 先の左側に、コンクリートの台・自販機 2 台・ベンチ
        //   → 電柱（40m ごと・左側）とカーブミラー（コーナーの頂点の外側）も置いたが、「カーブミラー要らない。電柱、日本の物じゃないから違和感ある」（2026-11-22）で外した
        {
          const yAx = new THREE.Vector3(0, 1, 0), gnd = (x, z, y) => terrainH ? terrainH(x, z) : y;
          const nearGate = i => Math.abs(i - startI) < 16 / STEP || Math.abs(i - finishI) < 10 / STEP;   // スタート・ゴールの門のそばには置かない
          const inCrn = i => CORNERS.some(c => i >= c.i0 - 4 && i <= c.i1 + 4);                       // コーナーの中（矢印板がある）
          const at = (i, off) => { const p = path[i], l = left(p), x = p.x + l[0] * off, z = p.z + l[1] * off, ry = p.y || 0; return { x, z, ry, gy: gnd(x, z, ry), h: p.h }; };
          const faceRoad = (h, off) => h + (off > 0 ? Math.PI / 2 : -Math.PI / 2);                     // 道の方を向く（正面 +Z を道の真ん中へ）
          const rdist = (x, z) => { let b = 1e18; for (let i = 0; i < N; i += 2) { const dx = path[i].x - x, dz = path[i].z - z, d = dx * dx + dz * dz; if (d < b) b = d; } return Math.sqrt(b); };   // 道の真ん中の線からの距離（どの区間でも）
          const P = { delin: [], vend: [], bench: [] };
          const REST = [startI + Math.round(22 / STEP), finishI + Math.round(12 / STEP)];                // 休憩所（下）
          for (let i = startI; i < N; i += Math.round(16 / STEP)) { if (inCrn(i) || nearGate(i)) continue;
            [1, -1].forEach(sd => { const q = at(i, sd * (half + 0.8)); if (rdist(q.x, q.z) < half + 0.6) return;   // ヘアピンの並びで、となりの道の上に出てしまう物は置かない（2026-11-22）
              P.delin.push({ x: q.x, z: q.z, y: q.ry - 0.05, rot: faceRoad(q.h, sd) }); }); }
          const padM = new THREE.MeshStandardMaterial({ color: 0xa9a49b, roughness: 1 });
          REST.forEach(i => {
            if (i < 0 || i >= N - Math.round(4 / STEP)) return;
            const off = half + 1.9, q = at(i, off), deep = Math.max(0.6, q.ry - q.gy + 0.4);
            const pad = new THREE.Mesh(new THREE.BoxGeometry(5.2, deep, 2.6), padM); pad.position.set(q.x, q.ry - deep / 2 - 0.02, q.z); pad.rotation.y = q.h + Math.PI / 2; pad.receiveShadow = true; scene.add(pad);   // 台（長い向きを道に沿わせる）
            const fwd = [-Math.sin(q.h), -Math.cos(q.h)], rot = faceRoad(q.h, 1), back = 0.4;                                                 // 台の奥寄りに、道の方を向けて並べる
            const l = left(path[i]), bx = q.x + l[0] * back, bz = q.z + l[1] * back;
            [-1.9, -0.85].forEach(s => P.vend.push({ x: bx + fwd[0] * s, z: bz + fwd[1] * s, y: q.ry - 0.02, rot }));
            P.bench.push({ x: bx + fwd[0] * 1.2, z: bz + fwd[1] * 1.2, y: q.ry - 0.02, rot });
          });
          const SIZE = { delin: { h: 1.1 }, vend: { h: 1.85 }, bench: { w: 1.6 } }, KEYS = Object.keys(P);
          Promise.all(KEYS.map(k => loadKid(ASSETS[k]))).then(gs => {
            if (!st.on) return;
            const m4b = new THREE.Matrix4(), tr = new THREE.Vector3(), rq = new THREE.Quaternion(), s3b = new THREE.Vector3();
            gs.forEach((g, n) => {
              const k = KEYS[n], list = P[k], m = firstMesh(g); if (!m || !list.length) return;
              [].concat(m.material).forEach(mt => { if (mt.isMeshStandardMaterial) { mt.metalness = 0; mt.metalnessMap = null; mt.needsUpdate = true; } });   // 周りの映り込みが無いので、金属の設定は黒くなる。消す
              m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox, sz = SIZE[k];
              const f = sz.h ? sz.h / (bb.max.y - bb.min.y) : sz.w / (bb.max.x - bb.min.x);
              const im = new THREE.InstancedMesh(m.geometry, m.material, list.length);
              list.forEach((p, i) => { s3b.set(f, f, f); rq.setFromAxisAngle(yAx, p.rot); tr.set(p.x, p.y - bb.min.y * f, p.z); m4b.compose(tr, rq, s3b); im.setMatrixAt(i, m4b); });
              im.castShadow = k !== 'delin'; im.receiveShadow = true; scene.add(im);
            });
            st.props = Object.fromEntries(KEYS.map(k => [k, P[k].length]));                                   // 確かめ用：置いた数
          }).catch(e => console.warn('道ばたの物が読めない（置かない）', e));
        }
      }
      // カーブの外側のタイヤの壁と、道のそばの木（通る所には置かない。検定の時だけ）
      const tire = new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.9 }), tireGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.28, 14);
      for (let i = 0; i < (C ? 0 : N); i += 2) {
        const p = path[i]; if (p.curv === 0) continue;
        const l = left(p), side = p.curv > 0 ? -1 : 1, d = half + 1.6;        // 外側
        for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(tireGeo, tire); m.position.set(p.x + l[0] * side * d, 0.14 + k * 0.28, p.z + l[1] * side * d); m.castShadow = true; scene.add(m); }
      }
      const trunk = new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 1 }), leaf = new THREE.MeshStandardMaterial({ color: 0x3f8a3a, roughness: 1 });
      const rnd = mulberry(7);
      for (let k = 0; k < (C ? 0 : 90); k++) {
        const p = path[Math.floor(rnd() * N)], l = left(p), side = rnd() < 0.5 ? -1 : 1, d = half + 7 + rnd() * 26;
        const x = p.x + l[0] * side * d, z = p.z + l[1] * side * d;
        if (nearRoad(x, z, half + 5)) continue;
        const s = 0.8 + rnd() * 0.8, t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s);
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.6, 7), trunk); tr.position.y = 0.8; tr.castShadow = true; t.add(tr);
        const lf = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.4, 8), leaf); lf.position.y = 3.1; lf.castShadow = true; t.add(lf);
        scene.add(t);
      }
    }
    function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function nearRoad(x, z, d) { for (let i = 0; i < N; i += 4) { const p = path[i]; if ((p.x - x) ** 2 + (p.z - z) ** 2 < d * d) return true; } return false; }

    // カートと娘
    const K = buildKart(opts.color || '#e8618c'); scene.add(K.group);
    // 2026-11-08「疾走感と攻略の楽しさが欲しい」：タイヤの跡・煙・ミニターボ・自分のゴースト・区間タイム
    // タイヤの跡：後ろのタイヤの位置を結ぶ帯。決めた数だけ使い回す（古いものから上書き）
    const MARK_N = 1600, markGeo = new THREE.BufferGeometry(), markPos = new Float32Array(MARK_N * 4 * 3);
    { const idx = new Uint32Array(MARK_N * 6); for (let i = 0; i < MARK_N; i++) { const a = i * 4, b = i * 6; idx[b] = a; idx[b + 1] = a + 1; idx[b + 2] = a + 2; idx[b + 3] = a + 1; idx[b + 4] = a + 3; idx[b + 5] = a + 2; }
      markGeo.setIndex(new THREE.BufferAttribute(idx, 1)); markGeo.setAttribute('position', new THREE.BufferAttribute(markPos, 3).setUsage(THREE.DynamicDrawUsage)); markGeo.setDrawRange(0, 0); }
    const marks = new THREE.Mesh(markGeo, new THREE.MeshBasicMaterial({ color: 0x15171b, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    marks.frustumCulled = false; scene.add(marks);
    const mk = { n: 0, prev: null };                                    // prev：前のこまの後輪の位置 [左 x,y,z, 右 x,y,z]
    function skid() {                                                   // 後輪の位置に帯を 1 こま足す（幅 12cm）
      const sy = Math.sin(st.yaw), cy = Math.cos(st.yaw), y = st.y + 0.012;
      const cur = [st.x + sy * 0.5 - cy * 0.44, y, st.z + cy * 0.5 + sy * 0.44, st.x + sy * 0.5 + cy * 0.44, y, st.z + cy * 0.5 - sy * 0.44];
      if (mk.prev) for (let w = 0; w < 2; w++) {
        const p0 = mk.prev.slice(w * 3, w * 3 + 3), p1 = cur.slice(w * 3, w * 3 + 3), dx = p1[0] - p0[0], dz = p1[2] - p0[2], L = Math.hypot(dx, dz); if (L < 0.03) continue;
        const nx = -dz / L * 0.06, nz = dx / L * 0.06, o = (mk.n % MARK_N) * 12;
        markPos.set([p0[0] - nx, p0[1], p0[2] - nz, p0[0] + nx, p0[1], p0[2] + nz, p1[0] - nx, p1[1], p1[2] - nz, p1[0] + nx, p1[1], p1[2] + nz], o);
        mk.n++;
      }
      mk.prev = cur; markGeo.attributes.position.needsUpdate = true; markGeo.setDrawRange(0, Math.min(mk.n, MARK_N) * 6);
    }
    // 煙：点の集まり。大きさは距離で変わり、消えるまでに広がる。色はミニターボのたまり具合（白→青→橙）
    const SMK_N = 240, smkGeo = new THREE.BufferGeometry(), smkP = new Float32Array(SMK_N * 3), smkL = new Float32Array(SMK_N), smkS = new Float32Array(SMK_N), smkV = new Float32Array(SMK_N * 3), smkC = new Float32Array(SMK_N * 3), smkA = new Float32Array(SMK_N);   // smkA：濃さ（白い煙は薄く、灰色の煙は濃く）
    smkGeo.setAttribute('position', new THREE.BufferAttribute(smkP, 3).setUsage(THREE.DynamicDrawUsage)); smkGeo.setAttribute('aLife', new THREE.BufferAttribute(smkL, 1).setUsage(THREE.DynamicDrawUsage));
    smkGeo.setAttribute('aSize', new THREE.BufferAttribute(smkS, 1).setUsage(THREE.DynamicDrawUsage)); smkGeo.setAttribute('aCol', new THREE.BufferAttribute(smkC, 3).setUsage(THREE.DynamicDrawUsage)); smkGeo.setAttribute('aA', new THREE.BufferAttribute(smkA, 1).setUsage(THREE.DynamicDrawUsage));
    const smoke = new THREE.Points(smkGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uPR: { value: renderer.getPixelRatio() } },
      vertexShader: 'attribute float aLife; attribute float aSize; attribute float aA; attribute vec3 aCol; uniform float uPR; varying float vL; varying float vA; varying vec3 vC; void main(){ vL = aLife; vA = aA; vC = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * (2.2 - aLife) * 150.0 * uPR / max(1.0, -mv.z); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vL; varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5 || vL <= 0.0) discard; gl_FragColor = vec4(vC, smoothstep(0.5, 0.1, d) * vL * vA); }' }));
    smoke.frustumCulled = false; scene.add(smoke);
    // 2026-11-12「白→灰色→『ギャァァーッ』という文字」：ドリフトのたまり具合の見せ方。前は青→橙の色だったが、有名なレースゲームの見た目に似るのでやめた。
    // 文字はこのゲーム用に描く（太い書体を 1 文字ずつ大きさ・傾き・高さをばらつかせ、黒いふちの白い字）。特定の漫画の手描き文字をなぞらない。
    // 橙までたまった瞬間と、その後 0.55 秒ごとに、カートの斜め後ろ（左右交互）へ出て、ふるえながら大きくなって消える（0.9 秒）
    // 2026-11-12「灰色の段階を小さく白文字で『ｷｭﾙﾙ…』」：文字は 2 種類。1 段目＝小さい『ｷｭﾙﾙ…』（細いふち）、2 段目＝大きい『ギャァァーッ』（太いふち）
    const textTex = (str, w, h, size, rot, dy, lw, x0) => { const t = canvasTex(w, h, (g, cw0, ch) => {
      let x = x0; g.textBaseline = 'middle'; g.lineJoin = 'round';
      for (let k = 0; k < str.length; k++) {
        g.font = 'italic 900 ' + size[k] + 'px "Yu Gothic UI","Meiryo","Hiragino Kaku Gothic ProN",sans-serif';
        const cw = g.measureText(str[k]).width;
        g.save(); g.translate(x + cw / 2, ch / 2 + dy[k]); g.rotate(rot[k]); g.transform(1, 0, -0.18, 1, 0, 0);
        g.strokeStyle = '#11141c'; g.lineWidth = lw; g.strokeText(str[k], -cw / 2, 0);
        g.fillStyle = '#fff'; g.fillText(str[k], -cw / 2, 0);
        g.restore(); x += cw * 0.86;
      }
    }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
    const GYA_N = 6, gya = [], TXT = {
      big: { tex: textTex('ギャァァーッ', 512, 160, [118, 104, 82, 86, 110, 92], [-0.10, 0.04, -0.06, 0.08, -0.03, 0.07], [6, -4, 14, 2, -6, 8], 16, 18), asp: 160 / 512, w0: 1.5, w1: 1.0, life: 0.9, off: 0.85, h: 1.0, rise: 0.45 },   // 1.5m → 2.5m
      small: { tex: textTex('ｷｭﾙﾙ…', 320, 112, [84, 66, 80, 74, 70], [-0.08, 0.05, -0.04, 0.07, 0], [2, 10, -4, 4, 6], 9, 16), asp: 112 / 320, w0: 0.6, w1: 0.3, life: 0.8, off: 0.7, h: 0.8, rise: 0.3 },                              // 0.6m → 0.9m（小さく）
    };
    for (let k = 0; k < GYA_N; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TXT.big.tex, transparent: true, depthWrite: false, opacity: 0 })); sp.visible = false; sp.userData.life = 0; scene.add(sp); gya.push(sp); }
    let gyaI = 0;
    function gyaSpawn(kind) {
      const sp = gya[gyaI % GYA_N], side = gyaI++ % 2 ? 1 : -1, K = TXT[kind || 'big'];       // カートの斜め上（左右交互）。カートに付いていくので、曲がっても画面から外れない
      sp.material.map = K.tex; sp.material.needsUpdate = true;
      sp.userData.K = K; sp.userData.life = 1; sp.userData.side = side; sp.userData.off = K.off + Math.random() * 0.25; sp.userData.h = K.h + Math.random() * 0.2; sp.userData.tilt = (Math.random() - 0.5) * 0.3 - side * 0.08; sp.visible = true;
    }
    function gyaStep(dt) {
      for (const sp of gya) {
        if (sp.userData.life <= 0) continue;
        const u = sp.userData, K = u.K; u.life -= dt / K.life; const L = Math.max(0, u.life), a = 1 - L, w = K.w0 + a * K.w1, sy = Math.sin(st.yaw), cy = Math.cos(st.yaw);
        if (L <= 0) { sp.visible = false; sp.material.opacity = 0; continue; }
        sp.scale.set(w, w * K.asp, 1);
        sp.position.set(st.x + sy * 0.3 + cy * u.off * u.side + (Math.random() - 0.5) * 0.05, st.y + u.h + a * K.rise + (Math.random() - 0.5) * 0.05, st.z + cy * 0.3 - sy * u.off * u.side + (Math.random() - 0.5) * 0.05);   // ふるえながら上へ
        sp.material.rotation = u.tilt; sp.material.opacity = Math.min(1, L * 2.2);
      }
    }
    let smkI = 0;
    function puff(x, y, z, col, big, alpha) { const i = smkI++ % SMK_N; smkP.set([x, y, z], i * 3); smkL[i] = 1; smkA[i] = alpha || 0.2; smkS[i] = (0.6 + Math.random() * 0.5) * (big || 1); smkV.set([(Math.random() - 0.5) * 0.8, 0.35 + Math.random() * 0.3, (Math.random() - 0.5) * 0.8], i * 3); smkC.set(col, i * 3); }
    function smokeStep(dt) {
      let any = false;
      for (let i = 0; i < SMK_N; i++) { if (smkL[i] <= 0) continue; any = true; smkL[i] -= dt * 1.1; smkP[i * 3] += smkV[i * 3] * dt; smkP[i * 3 + 1] += smkV[i * 3 + 1] * dt; smkP[i * 3 + 2] += smkV[i * 3 + 2] * dt; }
      if (any) { smkGeo.attributes.position.needsUpdate = true; smkGeo.attributes.aLife.needsUpdate = true; smkGeo.attributes.aSize.needsUpdate = true; smkGeo.attributes.aCol.needsUpdate = true; smkGeo.attributes.aA.needsUpdate = true; }
    }
    // 自分のゴースト：前のベスト走行の位置を 0.1 秒ごとに覚えておき、半透明の部品カートで一緒に走らせる（保存は localStorage。コース／課題ごと）
    const BEST_KEY = 'kart3d.best.' + (C ? C.key : 'test.' + T.key);
    // 2026-11-22「ゴーストの保存を詰めた形に変えておいて」：[x,y,z,向き] の文字の列（1 秒 約 300 バイト）をやめ、
    // 前の点との差を整数（x・y・z は 1cm、向きは 0.001）にして可変長のバイトに詰め、base64 の文字 1 本にする（gq）。細かさは今までと同じ。
    // 古い形（g が配列）も読める。読んだら詰めた形で書き直す。DB に上げる時もこの形のまま送れる
    const GQ_S = [100, 100, 100, 1000];
    const ghostPack = g => { const b = [], last = [0, 0, 0, 0];
      for (const p of g) for (let j = 0; j < 4; j++) { const q = Math.round(p[j] * GQ_S[j]); let d = q - last[j]; last[j] = q;
        d = d < 0 ? -d * 2 - 1 : d * 2;                                  // 符号を下の 1 ビットへ（小さい負の数も 1 バイトで済む）
        while (d >= 128) { b.push((d % 128) | 128); d = Math.floor(d / 128); } b.push(d); }
      let s = ''; for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode.apply(null, b.slice(i, i + 4096)); return btoa(s); };
    const ghostUnpack = s => { const bin = atob(s), g = [], last = [0, 0, 0, 0]; let i = 0, p = [];
      while (i < bin.length) { let d = 0, m = 1, c; do { c = bin.charCodeAt(i++); d += (c & 127) * m; m *= 128; } while (c & 128 && i < bin.length);
        d = d % 2 ? -(d + 1) / 2 : d / 2; const j = p.length; last[j] += d; p.push(last[j] / GQ_S[j]); if (p.length === 4) { g.push(p); p = []; } }
      return g; };
    const bestSave = b => localStorage.setItem(BEST_KEY, JSON.stringify({ v: 2, secs: b.secs, sp: b.sp, n: b.g.length, gq: ghostPack(b.g), at: b.at }));
    let best = null; try { best = JSON.parse(localStorage.getItem(BEST_KEY) || 'null'); } catch (e) { best = null; }
    if (best && typeof best.gq === 'string') { try { best.g = ghostUnpack(best.gq); } catch (e) { best = null; } }
    else if (best && Array.isArray(best.g) && best.g.length && best.secs > 0) { try { bestSave(best); } catch (e) { /* 書き直せなくても古い形のまま使える */ } }
    if (best && !(best.secs > 0 && Array.isArray(best.g) && best.g.length)) best = null;
    const REC_DT = 0.1, rec = { g: [], sp: [], sec: 0 };               // 今の走り：位置の列 [x,y,z,yaw] と区間の通過タイム
    const ghost = best ? buildKart('#4cc3ff').group : null;
    // 2026-11-22「ゴーストは黒の透明にして欲しい。色カートは対戦用として残す」：部品ごとの色（水色の車体・灰色の金具）をやめ、全部を 1 つの黒い半透明にする
    const ghostMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false });
    if (ghost) { ghost.scale.setScalar(1.1); ghost.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material = ghostMat; } }); ghost.visible = false; scene.add(ghost); }
    const SEC_N = C ? 6 : 0, secI = [];                                 // 区間（峠だけ。等分で 6 つ）：境目を通るたびにベストとの差を出す
    for (let k = 1; k < SEC_N; k++) secI.push(startI + Math.round((finishI - startI) * k / SEC_N));
    const splitEl = el.querySelector('.split'), bestEl = el.querySelector('.best');
    bestEl.textContent = best ? 'ベスト ' + fmtT(best.secs) : 'ベスト —';
    // ゴーストを消すボタン（2026-11-08「ゴーストを消すボタンも付けて」）：localStorage kart3d.ghost に覚える。記録は消さない（表示だけ）
    let ghostOn = true; try { ghostOn = localStorage.getItem('kart3d.ghost') !== 'off'; } catch (e) { /* 読めなくてもよい */ }
    { const gb = el.querySelector('.gst'); const ap = () => { gb.textContent = 'ゴースト ' + (ghostOn && ghost ? 'あり' : 'なし'); gb.classList.toggle('off', !ghostOn || !ghost); gb.disabled = !ghost; if (!ghost) gb.title = 'ゴールすると記録される'; };
      gb.onclick = () => { ghostOn = !ghostOn; try { localStorage.setItem('kart3d.ghost', ghostOn ? 'on' : 'off'); } catch (e) { /* 保存できなくてもよい */ } ap(); }; ap(); }
    let newBest = false;
    rec.cr = []; st.cn = 0; st.inC = false;
    const rateEl = el.querySelector('.rate'), resEl = el.querySelector('.res');
    const RATE_W = ['◎', '○', '△'], RATE_T = ['きれい！', 'まずまず', ''];
    let kid = null;                                                     // { root, mixer }
    // Meshy のカート（長い向きが X、前がハンドルのある -X 側、底が y=-0.5 の 1.9×0.64×1.28）。長さ 1.5m に縮め、前を -Z へ向けて置く。
    // 座面は後ろ寄り・高めなので、娘はその前の縁（z 0.15）に座らせ、ハンドルは元の形のハンドルの中心に合わせた目印（握りの位置の計算用）に置き替える
    const KART_FIT = { s: 1.6 / 1.9, seat: { x: 0, y: 0.35, z: 0.1 }, wheel: { x: 0, y: 0.77, z: -0.23, tilt: 0.95 }, pedal: { x: 0.16, y: 0.24, z: -0.6 }, kidScale: 1.35 };   // 長さ 1.6m。座面の数字は股関節の位置（本物のように低く座らせ、座面の皿より少し下）
    loadKid(ASSETS.kart).then(gltf => {
      if (!st.on) return;
      const m = gltf.scene; m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
      m.scale.setScalar(KART_FIT.s); m.rotation.y = -Math.PI / 2; m.position.set(0, 0.5 * KART_FIT.s, 0);
      K.group.children.slice().forEach(o => { if (o !== kid?.root) o.visible = false; });   // 部品のカートは隠す（K.tires などの参照は残す）
      // 2026-11-07「タイヤとハンドルを回るようにして」：切り分けた部品（wheel_fl/fr/rl/rr・steer）を探す。タイヤは、曲がる用の軸（前だけ）の中に入れて、元の Z 軸（車軸）まわりに回す。
      // ハンドルは Blender で円盤の軸を Z にそろえてあるので、元の向き × Z まわりの回転
      K.mwheels = []; K.msteer = null;
      m.traverse(o => {
        if (/^wheel_/.test(o.name)) { const piv = new THREE.Object3D(); piv.position.copy(o.position); o.position.set(0, 0, 0); o.parent.add(piv); piv.add(o); K.mwheels.push({ piv, mesh: o, front: /^wheel_f/.test(o.name) }); }
        if (o.name === 'steer') K.msteer = { obj: o, base: o.quaternion.clone() };
      });
      K.group.add(m);
      const w = new THREE.Object3D(); w.position.set(KART_FIT.wheel.x, KART_FIT.wheel.y, KART_FIT.wheel.z); w.rotation.x = KART_FIT.wheel.tilt; K.group.add(w);
      K.wheel = w; K.seat = KART_FIT.seat; K.pedal = KART_FIT.pedal; K.model = m;
      if (kid) placeKid(kid.root);
    }).catch(e => console.warn('Meshy のカートが読めない（部品のカートのまま）', e));
    function placeKid(root) {                                           // 座面に合わせる：股関節の真ん中が座面の 7cm 上・座面の中心の前後に来るように置き、両手をハンドルへ
      root.position.set(0, 0, 0); root.updateMatrixWorld(true);
      let hip = new THREE.Vector3(), n = 0;
      root.traverse(o => { if (o.isBone && (o.name === 'LeftUpLeg' || o.name === 'RightUpLeg')) { hip.add(K.group.worldToLocal(o.getWorldPosition(new THREE.Vector3()))); n++; } });
      if (n) hip.divideScalar(n); else hip.set(0, 0.45, 0);
      root.position.set(K.seat.x - hip.x, K.seat.y + 0.07 - hip.y, K.seat.z - hip.z);
      root.updateMatrixWorld(true);
      fitArms(root, K);
    }
    const kidUrl = opts.kidUrl || CDN + (KIDS_E[opts.genre] || KIDS_E['元気少女']);
    Promise.all([loadKid(kidUrl), sitSrc()]).then(([gltf, src]) => {
      if (!st.on) return;
      const root = gltf.scene;
      root.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; if (/^Icosphere/.test(o.name)) o.visible = false;
        [].concat(o.material).forEach(m => { if (m.isMeshStandardMaterial) { m.metalness = 0; m.roughness = 1; m.metalnessMap = null; m.roughnessMap = null; m.emissiveMap = null; m.emissive.setRGB(0, 0, 0); m.needsUpdate = true; } }); } });
      const rest = captureRest(root), mixer = new THREE.AnimationMixer(root);
      const sitClip = src.clips.find(c => c.name === 'Swing_Sit');
      if (rest && sitClip) { const a = mixer.clipAction(retargetClip(sitClip, src.rest, rest)); a.play(); mixer.update(0); }
      root.rotation.y = Math.PI;                                        // モデルは +Z を向いているので、カートの前（-Z）へ
      root.scale.setScalar(KART_FIT.kidScale);                           // 2026-11-08「もうちょっと人を大きくできない？」：カートに乗せる時だけ娘を少し大きく（写真の人とカートの比に寄せる）
      K.group.add(root);
      placeKid(root);                                                   // 座面に合わせ、両手をハンドルへ（姿勢はこのあと動かさない。Meshy のカートが後から届いたら、そこでもう一度）
      kid = { root, mixer };
    }).catch(e => { console.warn('娘のモデルが読めない', e); });
    function findBone(root, nm) { let b = null; root.traverse(o => { if (!b && o.isBone && o.name === nm) b = o; }); return b; }
    // 両手をハンドルへ。座り姿勢（ブランコ）の腕は鎖を握る形なので、肩とひじの骨を少しずつ回して、手首がハンドルの握りに来る向きを探す
    //（骨の軸はモデルごとに違うので、数字を決め打ちせず、その場で探す。回し過ぎないよう、回した量にも少し値段を付ける）
    // 2026-11-07「カートと人のサイズって本来このくらいなので、大きさを合わせて欲しい」（本物のカートの写真）：
    // 本物は人が低く座り、脚を前へ伸ばしてペダルに乗せ、腕を伸ばしてハンドルを握る。座り姿勢（ブランコ）のひざ 90 度のままでは座面の上に乗った形になる。
    // そこで腕だけでなく脚も、股関節とひざの骨を回して、足首がペダルの位置に来る向きを探す（腕と同じ探し方）
    function fitChain(root, names, target, pen) {                       // names：[付け根の骨, 中の骨, 先の骨]。先の骨が target（世界の座標）に来る向きを探す
      const a = findBone(root, names[0]), b = findBone(root, names[1]), end = findBone(root, names[2]); if (!a || !b || !end) return 9;
      const base = { a: a.quaternion.clone(), b: b.quaternion.clone() };
      const p = [0, 0, 0, 0, 0, 0], e = new THREE.Euler(), q = new THREE.Quaternion(), w = new THREE.Vector3();
      const apply = () => { e.set(p[0], p[1], p[2]); q.setFromEuler(e); a.quaternion.copy(base.a).multiply(q); e.set(p[3], p[4], p[5]); q.setFromEuler(e); b.quaternion.copy(base.b).multiply(q); root.updateMatrixWorld(true); };
      const cost = () => { apply(); return end.getWorldPosition(w).distanceTo(target) + pen[0] * (Math.abs(p[0]) + Math.abs(p[1]) + Math.abs(p[2])) + pen[1] * (Math.abs(p[3]) + Math.abs(p[4]) + Math.abs(p[5])); };
      let best = cost(), step = 0.5;
      for (let it = 0; it < 70 && step > 0.003; it++) {
        let moved = false;
        for (let k = 0; k < 6; k++) for (const d of [step, -step]) { p[k] += d; const c = cost(); if (c < best - 1e-6) { best = c; moved = true; } else p[k] -= d; }
        if (!moved) step *= 0.5;
      }
      apply(); return end.getWorldPosition(w).distanceTo(target);
    }
    function fitArms(root, K) {
      const at = (x, y, z) => { const v = new THREE.Vector3(x, y, z); K.group.localToWorld(v); return v; };
      const grip = s => { const v = new THREE.Vector3(s * 0.13, 0.02, 0); K.wheel.localToWorld(v); return v; };   // ハンドルの左右の握り（世界の座標）
      const ped = K.pedal || { x: 0.16, y: 0.22, z: -0.5 };              // ペダル（足首の位置。カートから見て）
      root.userData.fit = {};
      [['Left', -1], ['Right', 1]].forEach(([side, s]) => {               // 娘はカートの前を向いているので、娘の左手・左足はカートの -X 側
        root.userData.fit[side + 'Leg'] = fitChain(root, [side + 'UpLeg', side + 'Leg', side + 'Foot'], at(-s * ped.x, ped.y, ped.z), [0.004, 0.004]);
        root.userData.fit[side + 'Arm'] = fitChain(root, [side + 'Arm', side + 'ForeArm', side + 'Hand'], grip(s), [0.003, 0.004]);
      });
    }

    // 音（エンジンは速さで高さが変わる。ブラウザの機能だけ）
    let actx = null, eng = null;
    function audioOn() {
      // 2026-11-12「音が消えてるよ」：音の準備はキーか画面のボタンを押した時だけだったので、コントローラーだけで走ると一度も鳴らなかった。
      // 開いた時（「走る」を押した流れの中）と、コントローラーの入力でも呼ぶ。止められていたら（suspended）起こす
      if (!ear) return;
      if (actx) { if (actx.state === 'suspended') { try { actx.resume(); } catch (e) { /* 起こせなくてもよい */ } } return; }
      try {
        actx = new (window.AudioContext || window.webkitAudioContext)();
        const o = actx.createOscillator(), o2 = actx.createOscillator(), f = actx.createBiquadFilter(), g = actx.createGain();
        o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0;
        o.connect(f); o2.connect(f); f.connect(g); g.connect(actx.destination); o.start(); o2.start();
        // 風切り音（2026-11-08「疾走感」）：ノイズを低い音だけ通し、速いほど大きく
        const nb = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
        const ns = actx.createBufferSource(), nf = actx.createBiquadFilter(), ng = actx.createGain(); ns.buffer = nb; ns.loop = true; nf.type = 'lowpass'; nf.frequency.value = 500; ng.gain.value = 0;
        ns.connect(nf); nf.connect(ng); ng.connect(actx.destination); ns.start();
        eng = { o, o2, g, f, ns, ng, nf };
      } catch (e) { actx = null; }
    }
    function engine(v, on) {
      if (!eng) return;
      const hz = 50 + v * 10 + (st.boost > 0 ? 40 : 0); eng.o.frequency.setTargetAtTime(hz, actx.currentTime, 0.05); eng.o2.frequency.setTargetAtTime(hz * 0.5, actx.currentTime, 0.05);   // 2026-11-08：高さの幅を広げ、ターボで上がる
      eng.g.gain.setTargetAtTime(st.on ? (on ? 0.045 : 0.025) + v * 0.0008 : 0, actx.currentTime, 0.08);
      const sp = Math.min(1, v / VMAX); eng.ng.gain.setTargetAtTime(st.on ? sp * sp * 0.06 : 0, actx.currentTime, 0.1); eng.nf.frequency.setTargetAtTime(300 + sp * 900, actx.currentTime, 0.1);
    }
    function boostSfx(lv) {                                            // ミニターボ：上がっていく短い音（橙は高め）
      if (!actx) return;
      try { const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(lv === 2 ? 520 : 400, t); o.frequency.exponentialRampToValueAtTime(lv === 2 ? 1300 : 900, t + 0.35);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(g); g.connect(actx.destination); o.start(); o.stop(t + 0.55); } catch (e) { /* 鳴らせなくてもよい */ }
    }
    function squeal() {
      if (!actx || st.sq) return; st.sq = true;
      try { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(1500, actx.currentTime); o.frequency.exponentialRampToValueAtTime(1250, actx.currentTime + 0.25);
        g.gain.setValueAtTime(0.0001, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.03, actx.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.28);
        o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.3); } catch (e) { /* 鳴らせなくても走れる */ }
      setTimeout(() => { st.sq = false; }, 320);
    }

    // スタートに置く
    function placeStart() {
      rec.g.length = 0; rec.sp.length = 0; rec.sec = 0; if (rec.cr) rec.cr.length = 0; st.cn = 0; st.inC = false; st.boost = 0; st.driftT = 0; st.chg = 0; mk.prev = null;   // やり直したら、ゴーストの記録も最初から
      const p = path[startI - Math.round(2 / STEP)];
      st.x = p.x; st.z = p.z; st.y = p.y || 0; st.yaw = p.h; st.vdir = p.h; st.drift = 0; st.slip = 0; st.v = 0; st.steer = 0; st.idx = startI - Math.round(2 / STEP); st.lat = 0; st.lap = 0;
      K.group.position.set(st.x, st.y, st.z); K.group.rotation.set(0, st.yaw, 0);
      camSnap();
    }
    K.group.rotation.order = 'YXZ';                                      // 向き（Y）→ 坂の前後の傾き（X）→ 曲がる時の横の傾き（Z）
    function camSnap() { const f = fwd(st.yaw); cam.position.set(st.x - f[0] * 3.0, st.y + 2.4, st.z - f[1] * 3.0); cam.lookAt(st.x + f[0] * 3, st.y + 0.9, st.z + f[1] * 3); }
    const fwd = h => [-Math.sin(h), -Math.cos(h)];
    function nearest() {                                                // 今いる所に一番近い真ん中の線の番号（前回の近くだけ探す）
      let best = st.idx, bd = Infinity;
      for (let i = Math.max(0, st.idx - 6); i <= Math.min(N - 1, st.idx + 40); i++) { const p = path[i], d = (p.x - st.x) ** 2 + (p.z - st.z) ** 2; if (d < bd) { bd = d; best = i; } }
      st.idx = best; st.dist = Math.sqrt(bd);                           // 真ん中の線までの距離（点は 0.5m おきなので、誤差は 0.25m まで）
      const p = path[best], l = [-Math.cos(p.h), Math.sin(p.h)];
      st.lat = (st.x - p.x) * l[0] + (st.z - p.z) * l[1];               // 左が正（向きの目安。路肩の判定は dist で行う。横だけで測ると、線の先へまっすぐ出た時に 0 のままになる）
    }
    function fail(why) {
      st.fails++; st.phase = 'fail'; st.msgT = 1.3; msg.className = 'msg bad'; msg.innerHTML = why + '<small>スタートからやり直し</small>';
      if (sfx.ng) sfx.ng(); st.v *= 0.3;
    }
    function resize() {
      const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
      if (cv.width !== Math.round(w * renderer.getPixelRatio()) || cv.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    }
    const ro = new ResizeObserver(resize); ro.observe(el);
    placeStart(); resize(); audioOn();
    // BGM（2026-11-12「峠での BGM をユーロビートに」）：opts.bgm に曲の URL。開いた時（「走る」を押した流れの中）から流し、くり返す。
    // 「BGM あり／なし」で消せる（localStorage kart3d.bgm）。ページの「音」が外れていれば鳴らさない。音量は効果音より控えめ（opts.bgmVol、既定 0.3）
    let bgm = null, bgmOn = true; try { bgmOn = localStorage.getItem('kart3d.bgm') !== 'off'; } catch (e) { /* 読めなくてもよい */ }
    if (opts.bgm) {
      const bb = el.querySelector('.bgm');
      if (ear) { try { bgm = new Audio(opts.bgm); bgm.loop = true; bgm.volume = opts.bgmVol || 0.3; bgm.preload = 'auto'; } catch (e) { bgm = null; } }
      const ap = () => { bb.textContent = 'BGM ' + (bgmOn && bgm ? 'あり' : 'なし'); bb.classList.toggle('off', !bgmOn || !bgm); bb.disabled = !bgm; if (bgm) { if (bgmOn) { const pr = bgm.play(); if (pr && pr.catch) pr.catch(() => { /* 止められても走れる */ }); } else bgm.pause(); } };
      bb.onclick = () => { bgmOn = !bgmOn; try { localStorage.setItem('kart3d.bgm', bgmOn ? 'on' : 'off'); } catch (e) { /* 保存できなくてもよい */ } ap(); };
      ap();
    }
    KART3D.dbg = { st, hold, path, T, scene, cam, K, renderer, terrainH, get kid() { return kid; }, get actx() { return actx; }, get bgm() { return bgm; }, set, THREE, step: now => { step(now); cancelAnimationFrame(st.raf); st.raf = requestAnimationFrame(step); } };   // step：画面が隠れていて RAF が止まる時に、確かめ用に手で進める（step が予約した RAF は 1 つに戻す）   // 確かめ用（おまかせ運転・カメラの向きの確認）
    msg.className = 'msg'; msg.innerHTML = '';
    const lightsEl = el.querySelector('.lights'), lightDots = [...lightsEl.querySelectorAll('i')];
    st.cnt = 0; st.cntHold = 0.5 + Math.random() * 0.7;                   // 5 つ目が点いてから消えるまでの間（毎回少し変える）
    function setLights(n) {                                                // n 個点ける（0 で全部消す）
      lightDots.forEach((d, k) => d.classList.toggle('on', k < n));
      if (st.lights3d) st.lights3d.forEach((m, k) => { m.emissive.setHex(k < n ? 0xff2020 : 0x000000); m.color.setHex(k < n ? 0xff5050 : 0x3a1012); });
    }
    function lightBeep(hz) { if (!actx) return; try { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'square'; o.frequency.value = hz; g.gain.setValueAtTime(0.0001, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.05, actx.currentTime + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + (hz > 700 ? 0.45 : 0.18)); o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.5); } catch (e) { /* 鳴らせなくてもよい */ } }
    setLights(0);
    limEl.textContent = C ? '' : '残り ' + LIMIT + ' 秒';
    st.last = performance.now(); st.raf = requestAnimationFrame(step);

    function step(now) {
      if (!st.on) return;
      const dt = Math.max(0, Math.min(0.05, (now - st.last) / 1000)); st.last = now;   // 時計が戻っても（確かめ用に手で進めた後など）負にしない
      st.left -= dt;
      // 始まる前のカウント
      if (st.phase === 'count') {                                       // ランプ：0.7 秒ごとに 1 つ点き、5 つ目のあと少し間を置いて全部消えたら GO
        st.cnt += dt; const n = Math.min(5, Math.floor(st.cnt / 0.7) + 1);
        if (n !== st.lit) { st.lit = n; setLights(n); lightBeep(440); lightsEl.hidden = false; }
        if (st.cnt >= 5 * 0.7 + st.cntHold) { st.phase = 'run'; st.msgT = 0.6; setLights(0); lightsEl.hidden = true; msg.innerHTML = 'GO!'; lightBeep(880); }
      } else if (st.phase === 'fail') {
        st.msgT -= dt; if (st.msgT <= 0) { placeStart(); st.phase = 'count'; st.cnt = 1.4; st.lit = 0; st.cntHold = 0.3 + Math.random() * 0.5; msg.className = 'msg'; msg.innerHTML = ''; }
      } else if (st.phase === 'run' && st.msgT > 0) { st.msgT -= dt; if (st.msgT <= 0) msg.innerHTML = ''; }
      const driving = st.phase === 'run' || st.phase === 'fail' || st.phase === 'goal';
      // ゲームパッド（PS5 のコントローラーなど。標準の並び：× = 0、□ = 2、十字キーの左右 = 14・15、左スティックの横 = axes[0]）
      //「アクセル×、ブレーキ□、左右は左スティックでも十字キーでも」（ユーザーの指示 2026-11-07）。押したボタンと画面のボタン・キーは、どれを使ってもよい
      let gpA = false, gpB = false, gpD = false, gpX = 0;
      try {
        const gps = navigator.getGamepads ? navigator.getGamepads() : [];
        for (const g of gps) {
          if (!g || !g.connected) continue;
          const bt = i => !!(g.buttons[i] && g.buttons[i].pressed);
          gpA = gpA || bt(0); gpB = gpB || bt(2); gpD = gpD || bt(1) || bt(5) || bt(4);   // ○・R1・L1 はドリフト
          const ax = g.axes[0] || 0, dz = Math.abs(ax) < 0.15 ? 0 : (ax - Math.sign(ax) * 0.15) / 0.85;   // スティックの遊び 15%
          gpX = gpX || -dz || (bt(15) ? -1 : 0) + (bt(14) ? 1 : 0);                                      // 右が負（画面の ▶ と同じ）
          if (bt(0) || bt(1) || bt(2) || bt(4) || bt(5) || bt(14) || bt(15) || Math.abs(ax) > 0.3) audioOn();   // コントローラーの入力でも音を始める
          if (!st.gpSeen) { st.gpSeen = true; el.querySelector('.key').textContent = 'コントローラー：× アクセル　□ ブレーキ　○ / R1 ドリフト　左スティック / 十字キー ハンドル'; }
        }
      } catch (e) { /* 読めなくてもキーと画面のボタンで走れる */ }
      // ハンドル（押している間だけ切れていく。離すと戻る）
      const want = driving && st.phase !== 'fail' ? Math.max(-1, Math.min(1, (hold.r ? -1 : 0) + (hold.l ? 1 : 0) + gpX)) : 0;
      if (want) st.steer += Math.sign(want - st.steer) * Math.min(Math.abs(want - st.steer), STEER_IN * dt);
      else st.steer += Math.sign(-st.steer) * Math.min(Math.abs(st.steer), STEER_OUT * dt);
      // 速さ
      const gas = driving && st.phase === 'run' && (hold.a || gpA), brk = driving && (hold.b || gpB);
      if (gas) st.v += ACC * dt;
      if (brk) st.v -= BRAKE * dt;
      if (C && driving) st.v -= 9.8 * (path[st.idx].grade || 0) * 0.7 * dt;   // 坂：下りで速くなり、上りで落ちる（重力の 7 割）
      st.v -= DRAG * st.v * dt + (gas ? 0 : 1.2 * dt);
      { const cap = VMAX * (st.boost > 0 ? 1.15 : 1); st.v = Math.max(0, st.v > cap ? st.v - (st.v - cap) * Math.min(1, 3 * dt) : st.v); }   // 最高速（ターボ中は 15% 上。切れたらなだらかに戻る）
      // ドリフト（2026-11-07「ドリフトできるように作れる？」）：ドリフトのボタン（Shift・画面のボタン・○/R1）を押しながらハンドルを切ると、
      // 後ろが流れて、カートの向き（yaw）が進む向き（vdir）より先に回る。普段は進む向きが向きにぴたりと付いてくる（グリップ）。
      // ドリフト中は横の力の限りがゆるみ、速いまま小さく回れるが、タイヤがこすれて速さが落ちる。ボタンを離すと滑りが収まる
      const wantDrift = driving && st.phase === 'run' && (hold.d || gpD) && Math.abs(st.steer) > 0.15 && st.v > 4 ? 1 : 0;   // 2026-11-08：峠のヘアピンは 5m/s 台なので、4m/s からドリフトできるように
      st.drift += (wantDrift - st.drift) * Math.min(1, dt * (wantDrift ? 7 : 3));
      // ミニターボ（2026-11-08「疾走感」）：ドリフトを 0.7 秒続けると 1 段目（灰色の煙）、1.4 秒で 2 段目（文字が出る）にたまり（道が狭いので短めに）、離した時に短い加速（0.7 秒／1.1 秒）。ドリフトする理由になる
      if (wantDrift && st.drift > 0.4) { st.driftT += dt; st.chg = st.driftT >= 1.4 ? 2 : st.driftT >= 0.7 ? 1 : 0; }
      else { if (st.chg && st.phase === 'run') { st.boost = st.chg === 2 ? 1.1 : 0.7; boostSfx(st.chg); } st.driftT = 0; st.chg = 0; }
      if (st.boost > 0) { st.boost -= dt; st.v += 7 * dt; }
      // 曲がる：切った分だけ小さく回る。ただし速いと横の力が足りず、回れる半径が大きくなる（グリップの限り。ドリフト中はその限りが 2.4 倍までゆるむ）
      if (st.steer && st.v > 0.05) {
        const rWant = RMIN / Math.abs(st.steer), rGrip = st.v * st.v / (ALAT * (1 + 1.4 * st.drift)), r = Math.max(rWant, rGrip);
        st.yaw += Math.sign(st.steer) * (st.v / r) * dt;
        if (rGrip > rWant * 1.05 && st.v > 6 && st.drift < 0.3) squeal();   // 曲がりきれていない（タイヤが鳴く）
      }
      // 進む向き：グリップなら向きにすぐ付いてくる。ドリフト中は遅れて付いてくる（横滑りは 40 度まで）
      {
        let d = Math.atan2(Math.sin(st.yaw - st.vdir), Math.cos(st.yaw - st.vdir));
        st.vdir += d * Math.min(1, dt * (st.drift > 0.05 ? 2.2 + 6 * (1 - st.drift) : 30));
        d = Math.atan2(Math.sin(st.yaw - st.vdir), Math.cos(st.yaw - st.vdir));
        if (Math.abs(d) > 0.7) { st.vdir = st.yaw - Math.sign(d) * 0.7; d = Math.sign(d) * 0.7; }
        st.slip = d;
        if (st.drift > 0.05) { st.v -= st.v * 0.22 * st.drift * Math.min(1, Math.abs(d) / 0.35) * dt; if (st.v > 5 && Math.abs(d) > 0.08) squeal(); }
      }
      const f = fwd(st.yaw), fv = fwd(st.vdir);
      st.x += fv[0] * st.v * dt; st.z += fv[1] * st.v * dt;
      nearest();
      const off = st.dist - half;                                       // 路肩からどれだけ出たか
      if (C) {                                                          // コースの時：ガードレール。外へは出られず、当たると速さが落ちる（失敗にはしない）
        // 2026-11-08「ガードレールに引っ掛からないようにして欲しい。壁走りはさせたくないので、当たったら減速」：
        // 速さを壁に沿う分と壁へ向かう分に分け、壁へ向かう分は消して沿う分だけ残す（引っ掛からず滑る）。
        // 当たった瞬間は、壁へ向かっていた速さの 4 割ぶんさらに落とす（浅い角度ならわずか、正面からなら大きく）。
        // こすっている間は、壁へ押し付ける強さに応じて落ち続けるので、壁に寄りかかって曲がるより、離れて走る方が速い。
        // 鼻先は壁より内へ回らない（壁に当たった鼻は、それ以上壁の方へは向けない）
        st.wallT = Math.max(0, st.wallT - dt);
        if (off > -0.35) {
          const p = path[st.idx], l = [-Math.cos(p.h), Math.sin(p.h)], sd = st.lat >= 0 ? 1 : -1, keep = half - 0.36;
          const o = [l[0] * sd, l[1] * sd], fp = fwd(p.h);                 // o：壁の外へ向く向き、fp：道なり
          const vn = (fv[0] * o[0] + fv[1] * o[1]) * st.v, vt = (fv[0] * fp[0] + fv[1] * fp[1]) * st.v;   // 壁へ向かう分／沿う分
          const over = Math.max(0, Math.abs(st.lat) - keep);                // 壁からはみ出た分だけ、壁と直角に押し戻す（点の所へ引き戻すと 0.5m おきの点に引っ掛かり、進みが半分になる）
          st.x -= o[0] * over; st.z -= o[1] * over;
          if (vn > 0) {
            const fresh = !st.wallT;
            st.v = Math.max(0, Math.abs(vt) - (fresh ? 0.4 * vn : 1.5 * vn));   // こすり続ける時は、壁へ押し付ける強さ（消した分）の 1.5 倍ぶん落とす（カーブの外壁に寄りかかって回ると、普通に回るより遅くなる）
            const th = vt >= 0 ? p.h : p.h + Math.PI;                       // 壁に沿う向き
            st.vdir = th;
            if ((f[0] * o[0] + f[1] * o[1]) > 0) st.yaw = th;                // 鼻先が壁を向いていたら沿わせる
            if (fresh && vn > 0.8) { st.hits++; squeal(); if (sfx.ng) sfx.ng(); }
            st.wallT = 0.3;
          }
          if (st.wallT) st.v = Math.max(0, st.v - 4 * dt);                 // こすっている間の減速（軽く触れているだけでも 4m/s²）
          st.drift = Math.min(st.drift, 0.3); st.slip = 0; st.driftT = 0; st.chg = 0;   // 壁に当たったらミニターボのたまりは消える（壁で止めて放つ手を防ぐ）
        }
        st.y = path[st.idx].y || 0;
      } else if (off > 0 && st.phase === 'run') { st.v -= Math.min(st.v, 9 * dt); if (off > OFF_MARGIN) fail('コースアウト！'); }
      if (st.phase === 'run') {
        st.lap += dt;
        // 記録（ゴースト用の位置を 0.1 秒ごと。区間の境目を通ったらベストとの差を出す）
        if (st.lap >= rec.g.length * REC_DT) rec.g.push([+st.x.toFixed(2), +st.y.toFixed(2), +st.z.toFixed(2), +st.yaw.toFixed(3)]);
        if (rec.sec < secI.length && st.idx >= secI[rec.sec]) {
          const k = rec.sec++, t = st.lap; rec.sp.push(+t.toFixed(2)); st.splitT = 2.6; splitEl.hidden = false;
          const bt = best && best.sp ? best.sp[k] : null;
          if (bt != null) { const d = t - bt; splitEl.innerHTML = '<span>区間 ' + (k + 1) + '</span><b class="' + (d <= 0 ? 'up' : 'dn') + '">' + (Math.abs(d) < 0.005 ? '±' : d < 0 ? '−' : '+') + Math.abs(d).toFixed(2) + '</b>'; }
          else splitEl.innerHTML = '<span>区間 ' + (k + 1) + '</span><b>' + fmtT(t) + '</b>';
          lightBeep(660);
        }
        if (st.cn < CORNERS.length) {                                   // コーナーの採点
          const c = CORNERS[st.cn];
          if (!st.inC && st.idx >= c.i0) { st.inC = true; st.cMin = st.v; st.cHit = st.hits; st.cDrift = 0; }
          if (st.inC) { st.cMin = Math.min(st.cMin, st.v); if (st.drift > 0.5) st.cDrift = 1; }
          if (st.inC && st.idx >= c.i1) {
            st.inC = false; st.cn++;
            const vRef = Math.sqrt(ALAT * c.r), hit = st.hits > st.cHit, ratio = st.cMin / vRef, rate = hit ? 2 : ratio >= 0.85 ? 0 : ratio >= 0.6 ? 1 : 2;
            rec.cr.push({ n: c.n, rate, kmh: Math.round(st.cMin * 3.6), ref: Math.round(vRef * 3.6), hit, drift: !!st.cDrift });
            rateEl.hidden = false; st.rateT = 1.8;
            rateEl.innerHTML = '<span>コーナー ' + c.n + '</span><b class="r' + rate + '">' + RATE_W[rate] + '</b><span>' + (rate === 2 ? (hit ? '壁に当たった' : '遅い') : RATE_T[rate]) + (st.cDrift && !hit ? '　ドリフト' : '') + '</span>';
          }
        }
        if (st.rateT > 0) { st.rateT -= dt; if (st.rateT <= 0) rateEl.hidden = true; }
        if (st.idx >= finishI) {
          st.phase = 'goal'; st.goalT = C ? 4.5 : 2.6; msg.className = 'msg';
          newBest = !best || st.lap < best.secs;                        // 自己ベストなら保存（次からゴーストになる）
          if (newBest) { try { bestSave({ secs: +st.lap.toFixed(2), sp: rec.sp, g: rec.g, at: Date.now() }); } catch (e) { /* 保存できなくても走れる */ } }
          msg.innerHTML = 'ゴール！<small>' + fmtT(st.lap) + (newBest ? (best ? '　自己ベスト更新！（前 ' + fmtT(best.secs) + '）' : '　記録した') : '　ベスト ' + fmtT(best.secs)) + '</small>';
          if (sfx.end) sfx.end(true);
        }
      } else if (st.phase === 'goal') {
        st.v = Math.max(0, st.v - (C ? 3.5 : 6) * dt); st.goalT -= dt;
        if (st.goalT <= 0) {
          if (!C) return finish({ cleared: true });
          if (!st.resShown) { st.resShown = true; showResult(); }       // 峠：結果表（タイム・区間・コーナーの採点）を出し、閉じるで終わる
        }
      }
      if (st.flag) st.flag.userData.wave(st.t += dt);
      // 見た目を動かす
      // タイヤの跡と煙：滑っている（ドリフト・強いブレーキ・壁にこすっている）間だけ
      { const skidding = driving && st.v > 3 && (st.drift > 0.3 || Math.abs(st.slip) > 0.1 || (brk && st.v > 8) || st.wallT > 0.2);
        const sy = Math.sin(st.yaw), cy = Math.cos(st.yaw);
        if (skidding) {
          skid();
          if (st.drift > 0.3 || st.wallT > 0.2) {                       // 煙：白 → たまると灰色で濃く大きく（0.7 秒〜）→ 最大まで（1.4 秒〜）はさらに濃く、文字が出る
            const col = st.chg === 2 ? [0.5, 0.51, 0.54] : st.chg === 1 ? [0.62, 0.63, 0.66] : [0.95, 0.95, 0.95], rate = st.chg === 2 ? 1 : st.chg === 1 ? 0.75 : 0.4, big = st.chg === 2 ? 1.5 : st.chg === 1 ? 1.25 : 1, al = st.chg === 2 ? 0.55 : st.chg === 1 ? 0.42 : 0.2;
            for (let w = -1; w <= 1; w += 2) if (Math.random() < rate) puff(st.x + sy * 0.7 + cy * 0.44 * w, st.y + 0.08, st.z + cy * 0.7 - sy * 0.44 * w, col, big, al);
          }
        } else mk.prev = null;
        if (st.boost > 0) { const jx = (Math.random() - 0.5) * 0.36, rr = 0.8 + Math.random() * 0.2; puff(st.x + sy * 0.75 + cy * jx, st.y + 0.2 + Math.random() * 0.15, st.z + cy * 0.75 - sy * jx, [rr, 0.16 + Math.random() * 0.1, 0.13], 1.0 + Math.random() * 0.5, 0.3); }  // ターボ中は後ろから赤い煙（2026-11-12「黄色い煙を赤い煙に」）
        if (st.chg === 1 && skidding) { st.kyuT = (st.kyuT || 0) - dt; if (st.kyuT <= 0) { gyaSpawn('small'); st.kyuT = 0.4; } } else st.kyuT = 0;   // 1 段目（灰色の煙）：小さい「ｷｭﾙﾙ…」
        if (st.chg === 2 && skidding) { st.gyaT = (st.gyaT || 0) - dt; if (st.gyaT <= 0) { gyaSpawn('big'); squeal(); st.gyaT = 0.55; } } else st.gyaT = 0;   // 最大までたまったら文字（すぐ 1 つ、あとは 0.55 秒ごと）
        gyaStep(dt);
        smokeStep(dt);
        const kdb = pad.querySelector('.kd'); if (kdb) { kdb.classList.toggle('chg', st.chg === 1); kdb.classList.toggle('chg2', st.chg === 2); }
        spdEl.parentElement.classList.toggle('boost', st.boost > 0);
        if (st.splitT > 0) { st.splitT -= dt; if (st.splitT <= 0) splitEl.hidden = true; }
        // ゴースト：ベスト走行の同じ時刻の位置へ（間は直線で補う）
        if (ghost) {
          const show = ghostOn && (st.phase === 'run' || st.phase === 'goal'); ghost.visible = show;
          if (show) { const g = best.g, u = st.lap / REC_DT, i0 = Math.max(0, Math.min(g.length - 1, Math.floor(u))), i1 = Math.min(g.length - 1, i0 + 1), a = Math.max(0, Math.min(1, u - i0)), p0 = g[i0], p1 = g[i1];
            let dy = p1[3] - p0[3]; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
            ghost.position.set(p0[0] + (p1[0] - p0[0]) * a, p0[1] + (p1[1] - p0[1]) * a, p0[2] + (p1[2] - p0[2]) * a); ghost.rotation.y = p0[3] + dy * a; }
        }
      }
      K.group.position.set(st.x, st.y, st.z); K.group.rotation.set(C ? Math.atan(path[st.idx].grade || 0) : 0, st.yaw, 0);
      K.group.rotation.z = st.steer * Math.min(1, st.v / 12) * 0.035 + st.slip * 0.1;   // 曲がる時に少し傾く（ドリフト中は滑る側へも）
      K.wheel.rotation.y = st.steer * 1.1;
      // 2026-11-07「タイヤ回ったら、左側のカウルがおかしくなった。黒いから回ってもわからないから、タイヤ回さなくていい」：切り分けでカウルの一部がタイヤ側に付いたので、タイヤは回さない・向きも変えない（ハンドルだけ回す）
      if (K.msteer) K.msteer.obj.quaternion.copy(K.msteer.base).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -st.steer * 1.1));
      st.wheelSpin += st.v / 0.13 * dt;
      K.tires.forEach(w => { w.t.rotation.x = st.wheelSpin; if (w.front) w.piv.rotation.y = st.steer * 0.45; });
      // カメラ（少し遅れて付いてくる）
      const fc = fwd(st.vdir + st.slip * 0.35);                           // カメラは進む向きに付いてくる（ドリフト中はカートが横を向いて見える）
      if (st.phase !== 'goal') {                                        // ゴールのあとは下の回り込むカメラに任せる（両方動かすと中間で止まってカートが映らない）
        // 2026-11-08「疾走感」：速いほど画角を少し広げ（58→68 度）、目線を低く・少し近くへ。ターボ中はさらに広げる。ドリフト中は滑る側へ少し傾け、最高速近くとターボ中はかすかに揺らす
        const sp = Math.min(1, st.v / VMAX), fovWant = 58 + 10 * Math.pow(sp, 1.3) + (st.boost > 0 ? 4 : 0);   // 2026-11-08「視点が遠くなった？」：広げすぎるとカートが小さく映るので 68 度まで
        cam.fov += (fovWant - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix();
        // 2026-11-08「気分的にはもう少し近づけたい。ただ坂が邪魔をしてカートが隠れる場合がある」：3.0m（速いと 2.75m）・高さ 1.5m まで寄せ、
        // そのかわりカメラが「道の外」「地形の中」「カートとの間に地形がある」なら、道の内側へ寄せる・上へ持ち上げる（なめらかに戻る）
        const back = 3.0 - 0.25 * sp, hgt = 2.4 - 0.3 * sp;              // 2026-11-08「コース見えにくくなった」：距離はそのまま、高さを 1.5→2.4m にして先の道を見下ろす（娘の頭が道の消失点より下に来る高さ）
        let cx = st.x - fc[0] * back, cz = st.z - fc[1] * back, cy = st.y + hgt; const k = 1 - Math.exp(-dt * 6);
        if (C) {
          const pc = path[Math.max(0, st.idx - Math.round(back / STEP))], l = [-Math.cos(pc.h), Math.sin(pc.h)], lim = half - 0.2;   // 道の幅の中に収める（ガードレールがカートに重ならないように）
          const lat = (cx - pc.x) * l[0] + (cz - pc.z) * l[1];
          if (Math.abs(lat) > lim) { const dl = Math.sign(lat) * lim - lat; cx += l[0] * dl; cz += l[1] * dl; }
          if (terrainH) {                                               // 地形に隠れない高さまで上げる（カメラ〜カートの線上 4 点と、カメラの足元を見る）
            const ky = st.y + 0.6, blocked = y => { if (terrainH(cx, cz) + 0.4 > y) return true; for (let t = 0.2; t < 0.95; t += 0.2) { const px = cx + (st.x - cx) * t, pz = cz + (st.z - cz) * t, py = y + (ky - y) * t; if (terrainH(px, pz) + 0.15 > py) return true; } return false; };
            for (let n = 0; n < 10 && blocked(cy); n++) cy += 0.3;
          }
        }
        cam.position.x += (cx - cam.position.x) * k; cam.position.z += (cz - cam.position.z) * k; cam.position.y += (cy - cam.position.y) * k;
        if (C && terrainH) cam.position.y = Math.max(cam.position.y, terrainH(cam.position.x, cam.position.z) + 0.35);   // 途中でも地面の下には入らない
        st.camUp = cy - (st.y + hgt);                                  // 確かめ用：どれだけ持ち上げたか
        cam.lookAt(st.x + fc[0] * 6.0, st.y + 0.2, st.z + fc[1] * 6.0);    // 見る先を 6m 先・低めに（カートは画面の下寄り、道が広く入る）
        const shk = Math.max(0, sp - 0.82) / 0.18 * 0.012 + (st.boost > 0 ? 0.01 : 0);
        if (shk) { cam.translateX((Math.random() - 0.5) * shk * 2); cam.translateY((Math.random() - 0.5) * shk * 2); }
        cam.rotateZ(-st.slip * 0.12);
      }
      if (mini) {                                                       // 地図と進み（数字が変わった時だけ書き換える）
        mini.draw();
        const m = Math.round(Math.min(totalM, st.idx * STEP));
        if (m !== st.pm) { st.pm = m; progD.innerHTML = '<b>' + m + '</b> / ' + Math.round(totalM) + ' m'; progBar.style.transform = 'scaleX(' + Math.min(1, m / totalM).toFixed(3) + ')'; }
        if (st.hits !== st.ph) { st.ph = st.hits; progH.innerHTML = 'ガードレール <b>' + st.hits + '</b>'; }
      }
      if (st.phase === 'goal') {                                        // ゴール：少し前の横へ回り込んで、走り抜けるカートを見る
        // 2026-11-08「ゴールの門と旗も映るように」：カートの斜め前・少し高い所から、カートごしに後ろの門と旗が入るよう、見る先を高めにする
        const a = st.yaw + 0.6, gx = st.x + f[0] * 6.5 - Math.sin(a) * 4.2, gz = st.z + f[1] * 6.5 - Math.cos(a) * 4.2, kk = 1 - Math.exp(-dt * 3);
        cam.position.x += (gx - cam.position.x) * kk; cam.position.z += (gz - cam.position.z) * kk; cam.position.y += (st.y + 1.7 - cam.position.y) * kk; cam.lookAt(st.x - f[0] * 2, st.y + 1.9, st.z - f[1] * 2);
      }
      if (KART3D.dbg && KART3D.dbg.frontCam) { cam.position.set(st.x + f[0] * 3.4, 1.25, st.z + f[1] * 3.4); cam.lookAt(st.x, 0.75, st.z); }   // 確かめ用：前から見る
      if (KART3D.dbg && KART3D.dbg.camFn) KART3D.dbg.camFn(cam, st, f);                                                                     // 確かめ用：好きな所から見る
      sun.position.set(st.x + 30, st.y + 60, st.z + 20); sun.target.position.set(st.x, st.y, st.z);
      if (st.dome) st.dome.position.set(cam.position.x, cam.position.y - 120, cam.position.z);
      engine(st.v, gas);
      // 文字
      lapEl.textContent = fmtT(st.lap); if (!C) { limEl.textContent = '残り ' + Math.max(0, st.left).toFixed(0) + ' 秒'; clkEl.classList.toggle('low', st.left <= 15); }
      spdEl.textContent = Math.round(st.v * 3.6);
      spdBar.style.transform = 'scaleX(' + Math.min(1, st.v / (VMAX * 1.15)).toFixed(3) + ')';           // 速さの帯（ターボ中の上限まで）
      trbBar.style.transform = 'scaleX(' + (st.boost > 0 ? Math.min(1, st.boost / 1.1) : Math.min(1, st.driftT / 1.4)).toFixed(3) + ')';   // ターボの帯：ドリフトでたまり（0.7 秒で青・1.4 秒で橙）、放つと減っていく
      spdBox.classList.toggle('c1', st.chg === 1); spdBox.classList.toggle('c2', st.chg === 2);
      if (st.lod) st.lod(cam);                                          // 遠くの木を軽い形に（0.2 秒ごと。2026-11-22）
      if (!(KART3D.dbg && KART3D.dbg.noRender)) renderer.render(scene, cam);   // noRender：確かめ用に、描かずに走りだけ進める
      if (st.left <= 0 && st.phase !== 'goal') return finish({ timeUp: true });
      st.raf = requestAnimationFrame(step);
    }
    function showResult() {
      // 2026-11-11「各表示のクオリティを上げて」：上から、タイム → 5 つの数字（ベスト比・◎○△・ガードレール）→ 区間 → コーナー（1 つ 1 こまの小さな札。28 か所でも 1 画面に収まる）
      const cnt = [0, 0, 0]; rec.cr.forEach(c => cnt[c.rate]++);
      const diff = best ? st.lap - best.secs : null, sg = d => (Math.abs(d) < 0.005 ? '±' : d < 0 ? '−' : '+') + Math.abs(d).toFixed(2);
      let h = '<div class="hd"><small>ゴール</small><b>' + fmtT(st.lap) + '</b>' + (newBest ? '<span class="tag">' + (best ? '自己ベスト更新！' : 'はじめての記録') + '</span>' : '') + '</div>';
      h += '<div class="tiles"><div class="tile"><small>ベスト比</small><b class="' + (diff == null ? '' : diff <= 0 ? 'up' : 'dn') + '">' + (diff == null ? '—' : sg(diff)) + '</b></div>' +
           '<div class="tile"><small>◎ きれい</small><b class="r0">' + cnt[0] + '</b></div><div class="tile"><small>○ まずまず</small><b class="r1">' + cnt[1] + '</b></div><div class="tile"><small>△</small><b class="r2">' + cnt[2] + '</b></div>' +
           '<div class="tile"><small>ガードレール</small><b>' + st.hits + '</b></div></div>';
      if (rec.sp.length) {
        h += '<h4>区間（通過タイム）</h4><div class="secs">' + rec.sp.map((t, k) => { const b = best && best.sp ? best.sp[k] : null, d = b != null ? t - b : null;
          return '<div class="sec"><small>区間 ' + (k + 1) + '</small><b>' + fmtT(t) + '</b>' + (d != null ? '<i class="' + (d <= 0 ? 'up' : 'dn') + '">' + sg(d) + '</i>' : '') + '</div>'; }).join('') + '</div>';
      }
      if (rec.cr.length) {
        h += '<h4>コーナー（いちばん遅い所の速さ km/h）</h4><div class="crs">' + rec.cr.map(c =>
          '<div class="cr' + (c.hit ? ' hit' : '') + '" title="目安 ' + c.ref + ' km/h' + (c.hit ? '・壁に当たった' : c.drift ? '・ドリフト' : '') + '"><small>' + c.n + '</small><b class="r' + c.rate + '">' + RATE_W[c.rate] + '</b><i>' + (c.hit ? '壁' : c.kmh) + '</i></div>').join('') + '</div>';
        h += '<div class="note">◎＝壁に当たらず、普通に回れる限界の 85% 以上　○＝60% 以上　△＝壁に当たった・遅い</div>';
      }
      h += '<button class="ok">閉じる</button>';
      resEl.innerHTML = h; resEl.hidden = false; pad.style.display = 'none'; msg.innerHTML = '';
      resEl.querySelector('.ok').onclick = () => finish({ cleared: true });
    }
    function finish(how) {
      if (!st.on) return;
      st.on = false; cancelAnimationFrame(st.raf); ro.disconnect();
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (eng) { try { eng.g.gain.setTargetAtTime(0, actx.currentTime, 0.05); setTimeout(() => { try { eng.o.stop(); eng.o2.stop(); actx.close(); } catch (e) { /* 閉じられなくてもよい */ } }, 300); } catch (e) { /* 同上 */ } }
      if (bgm) { try { bgm.pause(); bgm.removeAttribute('src'); bgm.load(); } catch (e) { /* 止められなくてもよい */ } }
      renderer.dispose(); el.remove();
      const rank = how.cleared ? (!T.times ? 'done' : st.lap <= T.times[0] ? 'gold' : st.lap <= T.times[1] ? 'silver' : st.lap <= T.times[2] ? 'bronze' : 'done') : '';
      const bonus = { gold: 4, silver: 3, bronze: 2, done: 1 }[rank] || 0;
      const gain = how.gave ? GAVE : JOIN + bonus;
      const word = how.cleared ? ({ gold: '金！完ぺきな走り', silver: '銀！いい走り', bronze: '銅。合格', done: '走りきった' }[rank])
                 : how.gave ? 'とちゅうでやめた' : '時間切れ…（失敗 ' + st.fails + ' 回）';
      if (!how.cleared && sfx.end) sfx.end(false);
      if (opts.onEnd) opts.onEnd({ key: 'kart', test: T.key, cleared: !!how.cleared, timeUp: !!how.timeUp, gave: !!how.gave,
        secs: +st.lap.toFixed(2), fails: st.fails, hits: st.hits, rank, stat: '体力', gain, bonus, word,
        best: best ? best.secs : null, newBest: !!(how.cleared && newBest), splits: rec.sp.slice(), corners: rec.cr.slice() });
    }
    return { close: () => finish({ gave: true }), state: st };
  }

  return { VER, TESTS, open, LIMIT, KIDS_E, buildPath };
})();
