import { CFG, VERSION, clamp, lerp, ss } from './cfg.js?v=20261224';
import { Stage, T } from './stage.js?v=20261224';
import { Plant, Piece, Flow, Path, Runner } from './plant.js?v=20261224';
import * as A from './anatomy.js?v=20261224';
import { R, plain, missing } from './text.js?v=20261224';
import { UI, PIC, el, on, slider, seg } from './ui.js?v=20261224';
import { SCENES } from './watch.js?v=20261224';
import { makeTry, TRY } from './try.js?v=20261224';
import { makeQuiz, Q } from './quiz.js?v=20261224';
import { sfx, play, wake, setOn } from './sfx.js?v=20261224';

// ── 画面が動いて戻せなくなるのを防ぐ ──
document.addEventListener('gesturestart', e => e.preventDefault()); let lastTap = 0; document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastTap < 300 && !e.target.closest('button,.slider')) e.preventDefault(); lastTap = n; }, { passive: false });
document.addEventListener('touchmove', e => { const s = e.target.closest('#panel,.in'); if (!s || s.scrollHeight <= s.clientHeight + 1) e.preventDefault(); }, { passive: false }); document.addEventListener('dblclick', e => e.preventDefault());

const $ = s => document.querySelector(s), panel = $('#panel'), pl = $('#play');
const stage = new Stage($('#stage')), S = { screen: 'home', ruby: true, run: 0, auto: true };
const W = { d: new Plant('d'), m: new Plant('m'), pd: new Piece('d'), pm: new Piece('m') }; W.fd = new Flow(W.d); W.fm = new Flow(W.m); const all = [W.d, W.m, W.pd, W.pm];
for (const o of all) { stage.scene.add(o.root); o.root.visible = false; }
const now = s => { const n = $('#now span'), h = R(s); if (n.innerHTML !== h) n.innerHTML = h; };
let toastT = 0; const toast = s => { const t = $('#toast'); t.innerHTML = R(s); t.classList.add('on'); toastT = 2.6; };
const hint = i => { const h = $('#hint'); h.hidden = !i; if (i) h.innerHTML = UI[i]; };
$('#ver').textContent = VERSION; $('#back').innerHTML = UI.back;
const paintTop = () => { $('#ruby').setAttribute('aria-pressed', S.ruby); $('#ruby em').textContent = S.ruby ? 'あり' : 'なし'; document.body.classList.toggle('norb', !S.ruby); $('#mute').innerHTML = sfx.on ? UI.sound : UI.mute; $('#mute').classList.toggle('off', !sfx.on); $('#mute').setAttribute('aria-label', sfx.on ? '音を消す' : '音を出す'); };
on($('#ruby'), () => { S.ruby = !S.ruby; paintTop(); play('tap'); }); on($('#mute'), () => { setOn(!sfx.on); paintTop(); play('tap'); }); on($('#back'), () => { play('tap'); back(); }); on($('#help'), () => { play('tap'); intro(); }); paintTop();
document.addEventListener('pointerdown', wake, { capture: true });
const box = (html, cls = '') => el(`<div class="box ${cls}">${html}</div>`), btn = (h, f, c = '') => { const b = el(`<button class="btn ${c}">${h.startsWith('<') ? h : `<span>${R(h)}</span>`}</button>`); on(b, () => { play('tap'); f(); }); return b; };

stage.onTick = dt => { if (toastT > 0 && (toastT -= dt) <= 0) $('#toast').classList.remove('on'); S.tick && S.tick(dt); for (const o of all) if (o.root.visible) o.update(dt); W.fd.zoom = W.fm.zoom = Math.min(stage.cur.h, stage.cur.w * 1.4) / stage.off.zoom; if (W.d.root.visible) W.fd.update(dt, stage.cam); if (W.m.root.visible) W.fm.update(dt, stage.cam); };

// ── 3Dの場面を動かす共通の道具 ──
const lab = {
  set(k) { if (S.runner) { S.runner.mesh.removeFromParent(); S.runner = null; } for (const o of all) o.root.visible = false; for (const p of [W.d, W.m]) { p.reset(); p.root.position.x = 0; } for (const f of [W.fd, W.fm]) { f.on.w = f.on.n = 0; f.w.a = f.n.a = 0; } stage.clearLabels(); $('#inset').hidden = true; if (k) { W[k].root.visible = true; S.k = k; } stage.speed = 3.2; },
  get p() { return W[S.k]; }, get f() { return S.k === 'd' ? W.fd : W.fm; },
  whole(jump, w = 6.6) { stage.view({ x: 0, y: S.k === 'm' ? 1.65 : 1.2, z: 0, yaw: 0, pitch: .2, w: S.k === 'm' ? Math.max(w, 7) : w, h: S.k === 'm' ? 10.9 : 10 }, jump); },
  sec(y, jump, tight) { const r = A.stemR(lab.p.p, y); stage.view({ x: 0, y: y - r * .42, z: 0, yaw: 0, pitch: 1.02, w: r * (tight ? 3 : 4), h: r * 3 }, jump); },
  tag(html, cls, lay, b, side = 1) { const P = lab.p, B = P.p.bundles; if (b == null) { let m = 9; B.forEach((q, i) => { const d = Math.abs(q.th - 1.6) + 4 * Math.abs(q.r - .5); if (d < m) { m = d; b = i; } }); } const q = B[b], pos = () => { const y = P.cutY ?? 2.4, r = A.layR(P.p, q, lay, y); return [r * Math.cos(q.th) + P.root.position.x, y, r * Math.sin(q.th)]; }; return stage.label(R(html), cls, pos, side * 210, lay === 'p' ? 96 : side > 0 ? -60 : 40); },
  tagV(html, cls, y, side) { const P = lab.p, B = P.p.bundles[P.p.bundles.findIndex(b => Math.abs(b.th) < .01 && b.r > .6)], lay = cls; return stage.label(R(html), cls, () => { const Y = y + 1, r = A.layR(P.p, B, lay, Y) * (side > 0 ? -1 : 1); return [r, Y, P.cut.val]; }, side > 0 ? -150 : 150, side > 0 ? -20 : 30); },
  tagL(html, cls, t, side) { const P = lab.p, f = P.p.leaves[0], [b] = A.leafBundles(P.p, f)[0], L = A.leafTube(P.p, f, b, 0, cls), i = L.seam + Math.round(t * 26); return stage.label(R(html), cls, () => [L[i][0], L[i][1], P.cut.val], side < 0 ? -40 : 60, side * 110); },
  spot(html, to, side) { const P = lab.p, f = P.p.fruit; const pos = to === 'top' ? [0, P.p.H + .5, 0] : to === 'fruit' ? [-(A.stemR(P.p, f.y) + f.L) - .02, f.y - (S.k === 'd' ? .2 : -.4), 0] : [.5, -1.9, .3]; return stage.label(R(html), 'sp', pos, to === 'top' ? 150 : to === 'fruit' ? -110 : 170, to === 'fruit' ? -70 : to === 'top' ? 10 : 20); },
  compare(tab, jump) {
    lab.set(null); const X = tab === 'stem' ? 1.3 : tab === 'leaf' ? 1.05 : 2.05, y = tab === 'stem' ? 1.15 : tab === 'leaf' ? 1.35 : -1.6, name = (x, ly, k, z = 0) => stage.label(k === 'd' ? `ホウセンカ<small>${R('[双子葉類]')}</small>` : `トウモロコシ<small>${R('[単子葉類]')}</small>`, 'name', [x, ly, z], 0, 0);
    if (tab === 'stem') { for (const [o, x] of [[W.pd, -X], [W.pm, X]]) { o.root.visible = true; o.root.position.x = x; o.set('h', 1.5); } stage.view({ x: 0, y: .6, z: 0, yaw: 0, pitch: .95, w: 5.1, h: 4.6 }, jump); name(-X, -.35, 'd', 1.35); name(X, -.35, 'm', 1.35); }
    else { for (const [o, x] of [[W.d, -X], [W.m, X]]) { o.root.visible = true; o.root.position.x = x; o.setFlat(tab === 'leaf'); } stage.view(tab === 'leaf' ? { x: 0, y: 1.1, z: 0, yaw: 0, pitch: .12, w: 4.2, h: 4.9 } : { x: 0, y: -1.55, z: 0, yaw: 0, pitch: .12, w: 7.9, h: 5.4 }, jump); name(-X, tab === 'leaf' ? -.9 : -3.9, 'd'); name(X, tab === 'leaf' ? -.9 : -3.9, 'm'); }
  },
  api(run) { // 場面が変わったら、前の場面の動きは止まる
    const ok = f => (...a) => S.run === run ? f(...a) : new Promise(() => { }), P = () => lab.p; return {
      was: S.was, set: ok(k => lab.set(k)), whole: ok(j => lab.whole(j || !S.was)), cam: ok((v, j) => stage.view({ x: 0, z: 0, yaw: 0, ...v }, j)), sec: ok((y, j, t) => lab.sec(y, j, t)), slice: ok(y => { play('cut'); P().slice(y); }), cutAt: ok(y => { lab.set('d'); P().setCut('h', y); }), cutV0: ok(d => P().setCut('v', d)), cutV: ok((a, b, ms) => { play('cut'); return stage.tween(ms, k => P().setCut('v', lerp(a, b, k))); }), x: ok(v => P().setX(v)), water: ok(v => { if (v) play('water'); stage.tween(900, k => P().wcol(k * v)); }), dye0: ok(v => { P().dye(v); P().wcol(v); }), dye: ok((a, b, ms) => stage.tween(ms, k => P().dye(lerp(a, b, k)), x => x)), flow: ok(o => { Object.assign(lab.f.on, { w: 0, n: 0 }, o); }), hi: ok(v => { P().u.hi.value = v; }), tag: ok(lab.tag), tagV: ok(lab.tagV), tagL: ok(lab.tagL), spot: ok(lab.spot), compare: ok(t => lab.compare(t, true)), wait: ok(ms => stage.wait(ms)),
      part: ok((h, n) => { const [p, x, y] = { leaf: [[1.9, 2.45, .2], 80, -95], stem: [[.2, 1.0, .4], 190, 20], root: [[.55, -1.6, .3], 190, 20] }[n]; return stage.label(R(h), 'k', p, x, y); }),
    };
  },
};
// ── 画面の切りかえ ──
function clear(screen) { S.run++; S.was = S.screen === screen; S.screen = screen; stage.tw = []; stage.paused = false; stage.onDrag = stage.onTap = null; S.tick = S.keys = null; hint(null); toastT = 0; $('#toast').classList.remove('on'); panel.innerHTML = ''; panel.scrollTop = 0; panel.className = ''; pl.className = 's-' + screen; $('#back').style.visibility = screen === 'home' ? 'hidden' : 'visible'; stage.freeView(); }
const cards = (L, f, cls = '') => { const c = el(`<div class="cards ${cls}">${L.map(([k, i, n, s]) => `<button class="card m-${k}" data-k="${k}">${i}<strong>${R(n)}</strong>${s ? `<small>${R(s)}</small>` : ''}</button>`).join('')}</div>`); on(c, e => { const b = e.target.closest('button'); if (b) { play('tap'); f(b.dataset.k); } }); return c; };
function living() { lab.set('d'); const p = lab.p; p.setX(1, true); p.dye(1); p.wcol(.75); Object.assign(lab.f.on, { w: 1, n: 1 }); lab.f.w.a = lab.f.n.a = 1; lab.whole(true); let t = 0; S.tick = dt => { t += dt; stage.goal.yaw = Math.sin(t * .25) * .35; }; }
function home() { clear('home'); living(); now('[入]り[口]を [選]ぼう'); panel.append(el(`<div class="ttl"><h1>${R('[茎]の[中]の[通り道]')}</h1><p>${R('[切]って、[中]を[見]てみよう')}</p></div>`), cards([['watch', `<span class="ic">${UI.play}</span>`, '[見]るだけ', '[管]と[水]の[動]きを[見]る'], ['try', `<span class="ic">${UI.hand}</span>`, 'さわって[試]す', '[切]る・すわせる・[追]う'], ['quiz', '<span class="ic"><b>？</b></span>', '[問題]', '[予想]して、[確]かめる']], k => ({ watch: () => watch(0), try: menu, quiz })[k]())); }
function menu() { clear('menu'); living(); now('[試]すことを [選]ぼう'); panel.append(cards(TRY.map(([k, n]) => [k, PIC[k], n, '']), start, 't')); }
const tries = makeTry({ S, W, lab, stage, panel, clear, now, toast, hint, box, btn, menu, home, $ }), start = k => tries[k]();
function back() { TRY.some(t => t[0] === S.screen) ? menu() : home(); }

// ── 見るだけ ──
async function watch(i) {
  const c = SCENES[i]; clear('watch'); if (i === 0) S.was = false; const run = S.run, last = i === SCENES.length - 1; S.scene = i; S.waiting = 0; now(c.now);
  const ctl = el(`<div class="wbtn"><button data-k="p" ${i ? '' : 'disabled'}>${UI.prev}<span>まえ</span></button><button data-k="s" class="pp"></button><button data-k="n">${last ? UI.ok : UI.next}<span>${last ? 'おわる' : 'つぎ'}</span></button></div>`), pp = ctl.querySelector('.pp'), pt = () => pp.innerHTML = S.auto ? UI.pause + '<span>とめる</span>' : UI.play + '<span>うごかす</span>'; pt();
  panel.append(el(`<div class="steps" aria-label="${i + 1} / ${SCENES.length}">${SCENES.map((_, k) => `<i class="${k < i ? 'on' : k === i ? 'cur' : ''}"></i>`).join('')}</div>`), box(`<p class="big">${R(c.cap)}</p>`, 'note'), ctl);
  on(ctl, e => { const b = e.target.closest('button'); if (!b) return; play('tap'); const k = b.dataset.k; if (k === 'p') watch(i - 1); else if (k === 'n') last ? home() : watch(i + 1); else if (last && S.waiting) watch(0); else { S.auto = !S.auto; if (S.waiting && S.auto && !last) return watch(i + 1); stage.paused = !S.auto; pt(); } }); S.keys = { ArrowRight: () => !last && watch(i + 1), ArrowLeft: () => i && watch(i - 1) };
  if (!S.auto) { S.auto = true; pt(); } const t0 = stage.wait(CFG.readBase + plain(c.cap).length * CFG.read); await c.run(lab.api(run)); if (S.run !== run) return; await t0; if (S.run !== run) return; await stage.wait(700); if (S.run !== run) return; if (last) { S.waiting = 1; pp.innerHTML = UI.play + `<span>${R('もう[一度]')}</span>`; now('おわり。つぎは さわって[試]そう'); play('end'); return; } if (S.auto) watch(i + 1); else S.waiting = 1;
}
// ── 問題 ──
function quiz() { S.quiz = { list: makeQuiz(), i: 0, res: [] }; ask(); }
const dots = () => el(`<div class="dots"><span>${R(`[問題] ${S.quiz.i + 1} / ${S.quiz.list.length}`)}</span>${S.quiz.list.map((_, i) => `<i class="${i < S.quiz.res.length ? S.quiz.res[i] ? 'ok' : 'ng' : i === S.quiz.i ? 'now' : ''}"></i>`).join('')}</div>`);
function ask() {
  const z = S.quiz, q = z.list[z.i]; clear('quiz'); S.was = false; const run = S.run, a = lab.api(run), order = q.type === 'order', im = 'アイウ'.includes(q.opts[0].name); now(order ? '[順番]に おそう' : '[予想]して [選]ぼう'); q.set(a); let sel = order ? [] : null;
  const op = el(`<div class="opts n${q.opts.length}${im ? ' im' : ''}">${q.opts.map(o => `<button class="opt" data-k="${o.key}" aria-pressed="false">${q.noIcon ? '' : PIC[o.icon]}<span>${R(o.name)}</span></button>`).join('')}</div>`), go = el(`<button class="btn" disabled><span>${R('[動]かして[確]かめる')}</span></button>`); panel.append(dots(), el(`<p class="qq">${R(q.q)}</p>`), op, go);
  on(op, e => { const b = e.target.closest('button'); if (!b || b.disabled) return; play('tap'); const k = b.dataset.k; if (order) { const j = sel.indexOf(k); if (j >= 0) sel = sel.slice(0, j); else sel.push(k); op.querySelectorAll('.opt').forEach(x => { const n = sel.indexOf(x.dataset.k), c = x.querySelector('em'); x.setAttribute('aria-pressed', n >= 0); c && c.remove(); if (n >= 0) x.append(el(`<em>${n + 1}</em>`)); }); go.disabled = sel.length < q.opts.length; } else { sel = k; op.querySelectorAll('.opt').forEach(x => { x.setAttribute('aria-pressed', x === b); const c = x.querySelector('em'); c && c.remove(); }); b.append(el('<em>✓</em>')); go.disabled = false; } });
  on(go, async () => {
    if (S.busy === run) return; S.busy = run; play('tap'); const good = (order ? sel.join() : sel) === q.ans; op.querySelectorAll('.opt').forEach(b => b.disabled = true); go.remove(); now('[動]きを[見]て [確]かめよう'); let skip; const sk = new Promise(r => skip = r), w = btn('[答]えを[見]る', () => skip(), 'line'); panel.append(w); S.skip = skip;
    await Promise.race([q.run(a), sk]); if (S.run !== run) return; w.remove(); z.res.push(good); play(good ? 'good' : 'hmm'); now(good ? 'せいかい！' : '[答]えを [確]かめよう'); panel.querySelector('.dots').replaceWith(dots()); panel.classList.add('done-q');
    op.querySelectorAll('.opt').forEach(b => { if (order) { b.classList.add('ans'); const n = q.ans.split(',').indexOf(b.dataset.k) + 1; b.style.order = n; const c = b.querySelector('em'); if (c) c.textContent = n; } else b.classList.add(b.dataset.k === q.ans ? 'ans' : 'dim'); });
    const last = z.i === z.list.length - 1; panel.append(box(`<h3>${good ? '○ せいかい！' : R('[答]えは ○のカード')}</h3><p>${R(q.why)}</p>`, 'note res ' + (good ? 'ok' : 'ng')), btn(last ? '[結果]を[見]る' : 'つぎの[問題]', () => { z.i++; last ? result() : ask(); })); panel.scrollTop = panel.scrollHeight;
  });
}
function result() { const z = S.quiz, n = z.res.filter(Boolean).length; clear('result'); living(); play('end'); now('[問題]は おわり'); const r = el('<div class="row"></div>'); r.append(btn('もう[一度]', quiz), btn('[入]り[口]へ', home, 'line')); panel.append(el(`<div class="box score"><b>${n}</b> / ${z.list.length}<small>${R('[問]せいかい')}</small></div>`), box(`<p>${R('[道管]は、[根]からすい[上]げた[水]や[肥料分]の[通り道]。')}</p><p>${R('[師管]は、[葉]でつくられた[養分]の[通り道]。')}</p>`, 'note'), r); }

// ── 最初の説明 ──
const SHOT = {};
function shots() { // 説明の絵は、本物の画面をその場で撮る
  const snap = (k, f, w = 640, h = 430) => { f(); for (let i = 0; i < 40; i++) stage.onTick(.05); const s0 = [stage.w, stage.h]; stage.w = w; stage.h = h; stage.r.setPixelRatio(1); stage.r.setSize(w, h, false); stage.cam.aspect = w / h; stage.cam.updateProjectionMatrix(); stage.place(); stage.r.render(stage.scene, stage.cam); const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); q.fillStyle = '#edf4e2'; q.fillRect(0, 0, w, h); q.drawImage(stage.r.domElement, 0, 0); SHOT[k] = c.toDataURL('image/jpeg', .88); [stage.w, stage.h] = s0; };
  snap('body', () => { lab.set('d'); lab.p.setX(1, true); lab.p.dye(1); lab.p.wcol(.75); lab.f.on.w = lab.f.on.n = 1; stage.view({ x: 0, y: 1.9, z: 0, yaw: 0, pitch: .2, w: 6.4, h: 4.6 }, true); }); snap('cut', () => { lab.set('d'); lab.p.setCut('h', 2.4); lab.p.dye(1); stage.view({ x: 0, y: 2.36, z: 0, yaw: 0, pitch: .95, w: 1.5, h: 1.06 }, true); }); lab.set(null); stage.w = 0; stage.resize();
}
function intro() {
  const was = stage.paused, bx = $('#intro'); stage.paused = true; bx.hidden = false; let i = 0;
  const PG = [
    ['[植物]の[中]には、[通り道]がある', `<div class="two"><figure><img alt="根から葉まで管が続く植物" src="${SHOT.body}"><figcaption>${R('[根]から[葉]まで[続]く[管]')}</figcaption></figure><figure><img alt="輪切りにした茎" src="${SHOT.cut}"><figcaption>${R('[茎]を[切]ったところ')}</figcaption></figure></div><p>${R('[茎]を[切]って、[中]の[管]を[見]てみよう。')}</p>`],
    ['[管]は 2[種類]', `<div class="duo"><div class="a">${PIC.water}<strong>${R('[道管]')}</strong>${R('[水]や[肥料分]の[通り道]')}</div><div class="b">${PIC.sugar}<strong>${R('[師管]')}</strong>${R('[葉]でつくられた[養分]の[通り道]')}</div></div><p>${R('どこにあって、どうつながっているかがわかる。')}</p>`],
    ['さわり[方]', `<div class="tri"><div>${UI.ud}${R('[上下]になぞる')}<small>${R('[切]る[場所]を[動]かす')}</small></div><div>${UI.lr}${R('[左右]になぞる')}<small>${R('[横]から[見]る')}</small></div><div>${UI.slide}${R('つまみを[動]かす')}<small>${R('なぞるのと[同]じ')}</small></div></div><p>${R('いつも[上]の「いま」に、することが[出]る。')}</p>`],
  ];
  const close = () => { bx.hidden = true; bx.innerHTML = ''; stage.paused = was; document.removeEventListener('keydown', key, true); wake(); play('step'); }, key = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight' && i < PG.length - 1) { i++; paint(); } else if (e.key === 'ArrowLeft' && i) { i--; paint(); } else return; e.preventDefault(); e.stopPropagation(); };
  const paint = () => { const L = i === PG.length - 1; bx.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="in"><h2>${R(PG[i][0])}</h2>${PG[i][1]}</div><div class="pg">${PG.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div><div class="foot"><button class="btn line" data-k="${i ? 'b' : 's'}">${i ? 'まえへ' : `<span>${R('[説明]をとばす')}</span>`}</button><button class="btn go" data-k="${L ? 's' : 'n'}">${L ? 'はじめる' : 'つぎへ'}</button></div></div>`; bx.querySelectorAll('button').forEach(b => on(b, () => { wake(); const k = b.dataset.k; if (k === 's') return close(); play('tap'); i += k === 'n' ? 1 : -1; paint(); })); bx.querySelector('.go').focus({ preventScroll: true }); };
  document.removeEventListener('keydown', intro.key, true); intro.key = key; document.addEventListener('keydown', key, true); paint();
}
document.addEventListener('keydown', e => { if (!$('#intro').hidden) return; const f = S.keys && S.keys[e.key]; if (f) { f(); e.preventDefault(); } else if (e.key === 'Escape' && S.screen !== 'home') back(); });

// ── 動作確認用。切る場所は W.d.cut（mode, val）、粒は道のりの長さで動く（座標は anatomy.js の route / sugar が決める）──
window.__game = { state: S, stage, W, lab, A, T, cam: stage.cam, missing, tries, get frames() { return stage.frames; }, api: { tick(n = 1, dt = 1 / 30) { for (let i = 0; i < n; i++) stage.tick(dt); stage.draw(); }, async run(sec) { for (let i = 0; i < sec * 10; i++) { stage.tick(.1); await new Promise(r => { const m = new MessageChannel(); m.port1.onmessage = r; m.port2.postMessage(0); }); } stage.draw(); }, manual(v = true) { stage.manual = v; }, home, menu, start, watch, quiz, ask, intro, result, closeIntro() { $('#intro').hidden = true; stage.paused = false; }, setQuiz(id) { S.quiz = { list: [{ id, ...Q[id], opts: Q[id].opts() }], i: 0, res: [] }; ask(); }, quizIds: Object.keys(Q), scenes: SCENES.length } };
if (/[?&]manual/.test(location.search)) stage.manual = true;
stage.resize(); shots(); home(); stage.tick(1 / 30); stage.draw(); stage.loop(); $('#boot').remove(); intro();
