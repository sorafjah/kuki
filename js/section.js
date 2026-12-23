// 切り口の絵。anatomy.js と同じ数値から描くので、3Dの管と必ず同じ場所になる
import { PLANT, PI } from './anatomy.js?v=20261224';
import { COL, lerp } from './cfg.js?v=20261224';
const H = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const mix = (a, b, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join()})`; };
const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); }, ell = (g, x, y, a, b) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); };
// 細胞のすきまのない六角形（頂点を少しずらして自然に見せる）
function cells(g, a, x0, y0, x1, y1, inside, c0, c1, line, jit = .3) {
  const dx = Math.sqrt(3) * a, dy = 1.5 * a; g.lineWidth = a * .13; g.strokeStyle = line; g.lineJoin = 'round';
  for (let j = Math.floor(y0 / dy); j <= y1 / dy + 1; j++) for (let i = Math.floor(x0 / dx) - 1; i <= x1 / dx + 1; i++) { const cx = (i + (j & 1) * .5) * dx, cy = j * dy; if (!inside(cx, cy)) continue; g.beginPath(); for (let k = 0; k < 6; k++) { const t = PI / 6 + k * PI / 3, x = cx + a * Math.cos(t), y = cy + a * Math.sin(t), qx = Math.round(x / a * 8), qy = Math.round(y / a * 8); g.lineTo(x + (H(qx, qy) - .5) * a * jit * 2, y + (H(qy, qx + 7) - .5) * a * jit * 2); } g.closePath(); g.fillStyle = mix(c0, c1, H(i, j)); g.fill(); g.stroke(); }
}
const vessel = (g, x, y, r, m) => { if (m) { g.fillStyle = '#ff00ff'; circ(g, x, y, r); g.fill(); return; } g.fillStyle = '#3f86c9'; circ(g, x, y, r); g.fill(); g.fillStyle = '#e4f3ff'; circ(g, x, y, r * .74); g.fill(); g.strokeStyle = '#8dbfe8'; g.lineWidth = r * .09; circ(g, x, y, r * .6); g.stroke(); };
const sieve = (g, x, y, r) => { g.fillStyle = '#fff0cf'; g.strokeStyle = '#b96a08'; g.lineWidth = r * .3; circ(g, x, y, r); g.fill(); g.stroke(); g.fillStyle = '#b96a08'; for (let k = 0; k < 4; k++) { circ(g, x + Math.cos(k * PI / 2 + .6) * r * .42, y + Math.sin(k * PI / 2 + .6) * r * .42, r * .13); g.fill(); } };
function clipCells(g, path, a, box, c0, c1, line) { g.save(); path(); g.clip(); cells(g, a, ...box, () => true, c0, c1, line); g.restore(); }
// 双子葉類の束（+x が茎の外側）
function bundleD(g, m) {
  const xy = () => { g.beginPath(); g.moveTo(.435, 0); g.bezierCurveTo(.47, -.07, .56, -.13, .69, -.128); g.quadraticCurveTo(.715, 0, .69, .128); g.bezierCurveTo(.56, .13, .47, .07, .435, 0); g.closePath(); }, ph = () => { g.beginPath(); g.moveTo(.735, -.13); g.bezierCurveTo(.83, -.12, .85, -.05, .85, 0); g.bezierCurveTo(.85, .05, .83, .12, .735, .13); g.quadraticCurveTo(.758, 0, .735, -.13); g.closePath(); };
  const V = [[.645, -.075, .036], [.648, 0, .038], [.645, .075, .036], [.575, -.04, .03], [.577, .04, .03], [.518, 0, .025], [.477, .0, .013]];
  if (m) { g.fillStyle = '#ff0000'; xy(); g.fill(); V.forEach(v => vessel(g, ...v, 1)); g.fillStyle = '#00ff00'; ph(); g.fill(); return; }
  g.fillStyle = '#7fae5b'; ell(g, .66, 0, .245, .158); g.fill(); g.fillStyle = COL.xl; xy(); g.fill(); clipCells(g, xy, .016, [.42, -.14, .73, .14], '#b9dbf6', '#9ccaf0', '#5c9bd3'); V.forEach(v => vessel(g, ...v));
  g.strokeStyle = '#d8e6a4'; g.lineWidth = .016; g.beginPath(); g.moveTo(.712, -.13); g.quadraticCurveTo(.737, 0, .712, .13); g.stroke();
  g.fillStyle = COL.p; ph(); g.fill(); clipCells(g, ph, .012, [.72, -.14, .87, .14], '#ffc466', '#f7a93b', '#b96a08'); [[.79, -.066], [.8, -.01], [.785, .045], [.77, -.022], [.768, .086], [.818, .032], [.768, -.1]].forEach(([x, y]) => sieve(g, x, y, .0155)); g.strokeStyle = COL.pd; g.lineWidth = .007; ph(); g.stroke(); g.strokeStyle = COL.xd; xy(); g.stroke();
}
// 単子葉類の束（束の半径 q、+x が茎の外側）
function bundleM(g, r, q, m) {
  g.save(); g.translate(r, 0); g.scale(q, q); const xy = () => { g.beginPath(); g.moveTo(-.95, 0); g.bezierCurveTo(-.9, -.3, -.55, -.85, -.02, -.84); g.quadraticCurveTo(.2, -.6, .1, 0); g.quadraticCurveTo(.2, .6, -.02, .84); g.bezierCurveTo(-.55, .85, -.9, .3, -.95, 0); g.closePath(); }, V = [[-.12, -.46, .31], [-.12, .46, .31], [-.52, 0, .2], [-.79, 0, .1]];
  if (m) { g.fillStyle = '#ff0000'; xy(); g.fill(); V.forEach(v => vessel(g, ...v, 1)); g.fillStyle = '#00ff00'; ell(g, .5, 0, .36, .56); g.fill(); g.restore(); return; }
  g.fillStyle = '#6d9f4b'; circ(g, 0, 0, 1.12); g.fill(); g.fillStyle = COL.xl; xy(); g.fill(); V.forEach(v => vessel(g, ...v)); g.strokeStyle = COL.xd; g.lineWidth = .07; xy(); g.stroke(); g.fillStyle = '#f9b349'; ell(g, .5, 0, .36, .56); g.fill(); g.strokeStyle = COL.pd; g.stroke(); for (const [x, y] of [[.42, -.28], [.64, -.15], [.4, .02], [.63, .17], [.42, .31]]) sieve(g, x, y, .115); g.restore();
}
const outline = (g, a = '#4d8a37', b = '#79b052') => { g.fillStyle = a; circ(g, 0, 0, 1); g.fill(); g.fillStyle = b; circ(g, 0, 0, .965); g.fill(); };
// 茎：m=1 は「どこが道管（赤）・道管の穴（青）・師管（緑）か」の地図
export function paintStem(kind, size, m = 0) {
  const c = cv(size), g = c.getContext('2d'); g.translate(size / 2, size / 2); g.scale(size / 2, size / 2); const P = PLANT[kind]; if (m) { g.fillStyle = '#000'; g.fillRect(-1, -1, 2, 2); } else {
    outline(g); if (kind === 'd') { cells(g, .032, -1, -1, 1, 1, (x, y) => { const r = Math.hypot(x, y); return r < .945 && r > .5; }, '#b5d987', '#a3cd74', '#86b45c'); cells(g, .058, -1, -1, 1, 1, (x, y) => Math.hypot(x, y) < .55, '#eef6d6', '#e2efc3', '#bfd59a'); } else cells(g, .042, -1, -1, 1, 1, (x, y) => Math.hypot(x, y) < .94, '#e6f1c4', '#d6e8ac', '#acc985');
    g.lineWidth = .012; g.strokeStyle = '#3f7a2c'; for (let i = 0; i < 90; i++) { const a = i / 90 * 2 * PI; g.beginPath(); g.moveTo(Math.cos(a) * .965, Math.sin(a) * .965); g.lineTo(Math.cos(a), Math.sin(a)); g.lineWidth = .006; g.stroke(); } g.lineWidth = .01; circ(g, 0, 0, .962); g.stroke();
  }
  for (const b of P.bundles) { g.save(); g.rotate(b.th); kind === 'd' ? bundleD(g, m) : bundleM(g, b.r, b.q, m); g.restore(); } return c;
}
// 根：道管は中心の近く
export function paintRoot(kind, size, dye) {
  const c = cv(size), g = c.getContext('2d'); g.translate(size / 2, size / 2); g.scale(size / 2 * .94, size / 2 * .94); g.strokeStyle = '#c9b988'; for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI + H(i, 1) * .1; g.lineWidth = .016; g.beginPath(); g.moveTo(Math.cos(a) * .85, Math.sin(a) * .85); g.lineTo(Math.cos(a) * (.96 + H(i, 3) * .08), Math.sin(a) * (.96 + H(i, 3) * .08)); g.stroke(); }
  g.fillStyle = '#cdb983'; circ(g, 0, 0, .87); g.fill(); cells(g, .05, -1, -1, 1, 1, (x, y) => { const r = Math.hypot(x, y); return r < .82 && r > .42; }, '#f8f0d6', '#efe4bf', '#d3c290'); g.fillStyle = '#f3ecd0'; g.strokeStyle = '#b9a566'; g.lineWidth = .03; circ(g, 0, 0, .47); g.fill(); g.stroke();
  const xf = dye ? COL.x : COL.xl; if (kind === 'd') { g.fillStyle = xf; g.strokeStyle = COL.xd; g.lineWidth = .02; g.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * 2 * PI, r = .235 + .145 * Math.cos(4 * a); g.lineTo(r * Math.cos(a), r * Math.sin(a)); } g.closePath(); g.fill(); g.stroke(); vessel(g, 0, 0, .085); for (let i = 0; i < 4; i++) { const a = i * PI / 2; vessel(g, .19 * Math.cos(a), .19 * Math.sin(a), .062); vessel(g, .31 * Math.cos(a), .31 * Math.sin(a), .038); } for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; g.save(); g.rotate(a); g.fillStyle = COL.p; ell(g, .31, 0, .075, .11); g.fill(); [[.3, -.05], [.32, .04]].forEach(q => sieve(g, ...q, .026)); g.restore(); } }
  else for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; vessel(g, .25 * Math.cos(a), .25 * Math.sin(a), .07); const b = a + PI / 9; g.fillStyle = COL.p; circ(g, .37 * Math.cos(b), .37 * Math.sin(b), .05); g.fill(); sieve(g, .37 * Math.cos(b), .37 * Math.sin(b), .026); }
  return c;
}
// 葉：表側（上）に道管、裏側（下）に師管
export function paintLeaf(size, ratio = 1) {
  const c = cv(size, size * ratio), g = c.getContext('2d'), h = ratio; g.scale(size, size); g.fillStyle = '#eff6dc'; g.fillRect(0, 0, 1, h); const T = h * .1, B = h * .9;
  g.fillStyle = '#dcebb8'; g.fillRect(0, T, 1, B - T); for (let i = -1; i < 24; i++) { const x = (i + .5) / 23; if (Math.abs(x - .5) < .2) continue; g.fillStyle = mix('#5d9e3b', '#7cb852', H(i, 2)); g.strokeStyle = '#3f7a2c'; g.lineWidth = .005; g.beginPath(); g.roundRect(x - .019, T + .035 * h, .038, h * .3, .018); g.fill(); g.stroke(); }
  for (let i = 0; i < 46; i++) { const x = H(i, 5), y = lerp(T + h * .42, B - h * .09, H(i, 6)); if (Math.abs(x - .5) < .23) continue; g.fillStyle = mix('#8ec566', '#a9d683', H(i, 7)); g.strokeStyle = '#4d8a37'; g.lineWidth = .005; circ(g, x, y, .028 + .012 * H(i, 8)); g.fill(); g.stroke(); }
  g.fillStyle = '#c6df9b'; g.strokeStyle = '#5a9440'; g.lineWidth = .007; for (const y of [T - .035 * h, B]) for (let i = 0; i < 18; i++) { if (y === B && (i === 3 || i === 14)) { g.fillStyle = '#5d9e3b'; ell(g, i / 18 + .014, y + .018 * h, .011, .026 * h); g.fill(); g.stroke(); ell(g, i / 18 + .042, y + .018 * h, .011, .026 * h); g.fill(); g.stroke(); g.fillStyle = '#c6df9b'; continue; } g.beginPath(); g.rect(i / 18, y, 1 / 18, .038 * h); g.fill(); g.stroke(); }
  const cy = h * .5; g.fillStyle = '#7fae5b'; ell(g, .5, cy, .19, h * .335); g.fill(); g.fillStyle = COL.xl; g.strokeStyle = COL.xd; g.lineWidth = .009; g.beginPath(); g.ellipse(.5, cy - .01 * h, .155, h * .275, 0, PI, 2 * PI); g.closePath(); g.fill(); g.stroke(); for (const [x, y, r] of [[.41, .1, .036], [.5, .085, .042], [.59, .1, .036], [.45, .19, .03], [.545, .19, .03]]) vessel(g, x, cy - y * h / .62 * .62, r);
  g.fillStyle = '#f9b349'; g.strokeStyle = COL.pd; g.beginPath(); g.ellipse(.5, cy + .03 * h, .145, h * .24, 0, 0, PI); g.closePath(); g.fill(); g.stroke(); for (const [x, y] of [[.41, .085], [.47, .075], [.53, .08], [.59, .085], [.45, .15], [.51, .16], [.56, .145]]) sieve(g, x, cy + y * h, .02); return c;
}
// 葉脈の絵：色と、すじの地図。横＝つけ根→先、縦＝左右
export function paintBlade(kind, w = 1024, h = 512) {
  const a = cv(w, h), b = cv(w, h), g = a.getContext('2d'), m = b.getContext('2d'); g.fillStyle = kind === 'd' ? '#5fa83f' : '#6aae45'; g.fillRect(0, 0, w, h); m.fillStyle = '#000'; m.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${H(i, 1) > .5 ? '255,255,190' : '20,80,30'},.05)`; circ(g, H(i, 2) * w, H(i, 3) * h, 6 + 16 * H(i, 4)); g.fill(); }
  const line = (pts, lw, k = 1) => { for (const [q, st] of [[g, `rgba(214,238,160,${.55 + .4 * k})`], [m, `rgba(255,0,0,${k})`]]) { q.strokeStyle = st; q.lineWidth = lw; q.lineCap = 'round'; q.beginPath(); pts.forEach((p, i) => i ? q.lineTo(p[0] * w, p[1] * h) : q.moveTo(p[0] * w, p[1] * h)); q.stroke(); } };
  if (kind === 'd') { const S = [], n = 9; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const x0 = .06 + i * .1 + (s > 0 ? .03 : 0), L = []; for (let t = 0; t <= 1.001; t += .1) L.push([x0 + .13 * t + .07 * t * t, .5 + s * .47 * Math.pow(t, .85)]); S.push(L); line(L, 6.5); }
    for (let k = 0; k < S.length; k++) { if (k % n === n - 1) continue; const A = S[k], B = S[k + 1]; for (let i = 1; i < 10; i++) { const u = A[i], v = B[i], mx = (u[0] + v[0]) / 2 + (H(k, i) - .5) * .03, my = (u[1] + v[1]) / 2 + (H(i, k) - .5) * .05; line([u, [mx, my], v], 2.6, .75); if (i < 9) { const u2 = A[i + 1], v2 = B[i + 1]; line([[mx, my], [(u2[0] + v2[0]) / 2 + (H(k, i + 1) - .5) * .03, (u2[1] + v2[1]) / 2 + (H(i + 1, k) - .5) * .05]], 2.2, .65); } } } line([[0, .5], [1, .5]], 15); }
  else { for (let i = 1; i < 16; i++) if (i !== 8) line([[0, i / 16], [1, i / 16]], i % 2 ? 3 : 5.5, i % 2 ? .8 : 1); line([[0, .5], [1, .5]], 14); } return [a, b];
}
// 小さな模式図（SVG）：問題の選択肢やアイコン用。o.x / o.p は道管・師管の色
export function secSVG(kind, o = {}) {
  const P = PLANT[kind === 'c' ? 'd' : kind], x = o.x || COL.xl, p = o.p || COL.pl, big = kind === 'd' ? 1 : 1.25; let s = `<circle cx="50" cy="50" r="47" fill="#d9ebb4" stroke="#4d8a37" stroke-width="4"/>`; if (o.pith) s += `<circle cx="50" cy="50" r="20" fill="${o.pith}"/>`;
  const L = kind === 'c' ? P.bundles.slice(0, 5).map((b, i) => ({ th: i * 2 * PI / 5, x: .13, p: .3 })) : P.bundles; for (const b of L) { const c = Math.cos(b.th), n = Math.sin(b.th), rx = kind === 'm' ? 3.1 * big : 5.6, a = b.th * 180 / PI, X = kind === 'm' ? b.r - .035 : b.x, Q = kind === 'm' ? b.r + .055 : b.p + .02; s += `<ellipse transform="translate(${(50 + 46 * X * c).toFixed(1)} ${(50 + 46 * X * n).toFixed(1)}) rotate(${a.toFixed(0)})" rx="${(rx * .95).toFixed(1)}" ry="${rx.toFixed(1)}" fill="${x}" stroke="${COL.xd}" stroke-width="1.300"/><ellipse transform="translate(${(50 + 46 * Q * c).toFixed(1)} ${(50 + 46 * Q * n).toFixed(1)}) rotate(${a.toFixed(0)})" rx="${(rx * .55).toFixed(1)}" ry="${rx.toFixed(1)}" fill="${p}" stroke="${COL.pd}" stroke-width="1.300"/>`; }
  return `<svg class="pic sec" viewBox="0 0 100 100" aria-hidden="true">${s}</svg>`;
}
