// 植物の形と、道管・師管の通り道（計算だけ。表示はしない。node js/anatomy.test.mjs で検算できる）
// 座標：y が上。茎の中心が x=z=0。th は茎のまわりの向き（0=右、π=左、π/2=手前）
import { clamp, lerp, ss } from './cfg.js?v=20261224';
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const bz = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
const bz2 = (P, t) => [bz(P[0][0], P[1][0], P[2][0], P[3][0], t), bz(P[0][1], P[1][1], P[2][1], P[3][1], t)];
export const PI = Math.PI, JOIN = .35; // JOIN：この高さから下は、管が根の並び方に変わっていく

// 維管束の位置（茎の半径を1とした割合）。x＝道管の中心、p＝師管の中心。どの束も x < p（道管が内側）
function bundlesD() { return Array.from({ length: 8 }, (_, i) => ({ th: i * PI / 4, r: .68, x: .585, p: .785, tx: .085, tp: .055 })); }
function bundlesM() {
  const R = rng(20), L = [];
  for (const th of [0, PI]) for (const r of [.84, .5]) L.push([r * Math.cos(th), r * Math.sin(th)]);
  for (let n = 0; n < 6000; n++) { const r = Math.sqrt(R()) * .85, a = R() * 2 * PI, x = r * Math.cos(a), y = r * Math.sin(a), gap = r > .62 ? .215 : .27; if (r > .1 && L.every(q => Math.hypot(q[0] - x, q[1] - y) > gap)) L.push([x, y]); }
  return L.map(([a, b]) => { const r = Math.hypot(a, b), q = r > .62 ? .085 : .1; return { th: Math.atan2(b, a), r, q, x: r - .25 * q, p: r + .5 * q, tx: .5 * q, tp: .26 * q }; });
}
const D = {
  kind: 'd', R: .5, H: 5.15, taper: .38, bundles: bundlesD(), rp: .1, tb: .2,
  leaves: [{ y: 1.8, th: 0, L: 2.55, W: .62 }, { y: 2.65, th: PI, L: 2.5, W: .62 }, { y: 3.35, th: -PI / 4, L: 2.3, W: .58 }, { y: 4.0, th: -3 * PI / 4, L: 2.1, W: .54 }],
  fruit: { y: 3.75, th: PI, L: .62 },
};
const M = {
  kind: 'm', R: .54, H: 5.5, taper: .42, bundles: bundlesM(), rp: .11, tb: 0,
  leaves: [{ y: 1.15, th: 0, L: 2.5, W: .3 }, { y: 1.9, th: PI, L: 2.7, W: .32 }, { y: 2.85, th: 0, L: 2.7, W: .32 }, { y: 3.65, th: PI, L: 2.5, W: .3 }, { y: 4.4, th: 0, L: 2.0, W: .26 }],
  fruit: { y: 2.6, th: PI, L: .4 },
};
export const PLANT = { d: D, m: M };

export const stemR = (p, y) => p.R * (1 - p.taper * clamp(y / p.H));
export const rootR = y => .4 * Math.pow(clamp(1 + y / 3), .8) + .03; // 双子葉類の主根
export const bodyR = (p, y) => p.kind === 'd' ? lerp(stemR(p, y), rootR(y), ss((.25 - y) / .7)) : y < 0 ? p.R * Math.sqrt(clamp(1 - (y / .34) ** 2)) : stemR(p, y);
// 茎・主根の中で、束 b の管が中心からどれだけ離れているか（lay＝'x' 道管 / 'p' 師管）
export const layR = (p, b, lay, y) => { const s = stemR(p, y) * b[lay]; return p.kind === 'd' ? lerp(s, rootR(y) * (lay === 'x' ? .17 : .52), ss((JOIN - y) / .85)) : s; };
const at = (r, y, th) => [r * Math.cos(th), y, r * Math.sin(th)];

// ── 根 ──
{ const R = rng(5); D.roots = Array.from({ length: 16 }, (_, i) => { const b = (i * 3 + 1) % 8, y = -.62 - i * .125; return { b, y0: y, len: lerp(1.3, .62, i / 15) * (.88 + R() * .24), drop: .55 + R() * .45, tw: (R() - .5) * .6, rad: lerp(.085, .05, i / 15) }; }); D.roots.push({ b: 2, main: 1 }); }
{ const R = rng(9); M.roots = Array.from({ length: 18 }, (_, j) => ({ ph: j / 18 * 2 * PI + (R() - .5) * .2, out: .5 + R() * .9, dep: 2.05 + R() * .85, rad: .062 + R() * .016 })); M.links = M.bundles.map((b, i) => { let k = 0, m = 9; M.roots.forEach((r, j) => { const d = Math.abs(Math.atan2(Math.sin(r.ph - b.th), Math.cos(r.ph - b.th))); if (d < m) { m = d; k = j; } }); return { b: i, j: k }; }); }
D.links = D.roots.map((r, j) => ({ b: r.b, j }));
// 根の外形の中心線（つけ根→先）
export function rootAxis(p, j, n = 22) {
  const q = p.roots[j], o = []; for (let i = 0; i <= n; i++) { const t = i / n; if (p.kind === 'd') { const th = p.bundles[q.b].th; if (q.main) { o.push([0, lerp(-.3, -2.96, t), 0]); continue; } const c = bz2([[rootR(q.y0) * .17, q.y0], [q.len * .45, q.y0 - .02], [q.len * .8, q.y0 - q.drop * .35], [q.len + .12, Math.max(-3, q.y0 - q.drop)]], t); o.push(at(c[0], c[1], th + q.tw * t)); } else { const c = bz2([[.26, -.16], [.6, -.34], [q.out + .1, -q.dep * .45], [q.out, -q.dep]], t); o.push(at(c[0], c[1], q.ph + .25 * Math.sin(t * 5 + j) * t)); } } return o;
}
// 根の先 → 茎の下（y＝JOIN）までの管
export function rootTube(p, k, lay) {
  const { b, j } = p.links[k], B = p.bundles[b], q = p.roots[j], o = []; const up = lay === 'p' ? .036 : 0;
  if (q.main) { for (let y = -2.9; y < JOIN - .01; y += .12) o.push(at(layR(p, B, lay, y), y, B.th)); o.push(at(layR(p, B, lay, JOIN), JOIN, B.th)); return o; }
  const A = rootAxis(p, j).reverse(); A.forEach((v, i) => { const t = i / (A.length - 1), e = Math.min(1, t * 6) * up; let r = 0; if (p.kind === 'd' && lay === 'p') r = (rootR(q.y0) * .35) * ss((t - .8) / .2); o.push([v[0] + r * Math.cos(B.th), v[1] + e * (p.kind === 'd' ? 1 - ss((t - .8) / .2) : 1), v[2] + r * Math.sin(B.th)]); });
  if (p.kind === 'd') { for (let y = q.y0 + .1; y < JOIN - .04; y += .1) o.push(at(layR(p, B, lay, y), y, B.th)); o.push(at(layR(p, B, lay, JOIN), JOIN, B.th)); }
  else { const S = o[o.length - 1], E = at(layR(p, B, lay, JOIN), JOIN, B.th), c1 = [S[0] * .6, S[1] + .12, S[2] * .6], c2 = [E[0], -.02, E[2]]; for (let i = 1; i <= 8; i++) o.push([0, 1, 2].map(k => bz(S[k], c1[k], c2[k], E[k], i / 8))); }
  return o;
}
export const stemTube = (p, b, lay, y0, y1, st = .16) => { const o = [], B = p.bundles[b], n = Math.max(1, Math.ceil((y1 - y0) / st)); for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n); o.push(at(layR(p, B, lay, y), y, B.th)); } return o; };
export function topTube(p, b, lay) { const o = [], B = p.bundles[b], r = layR(p, B, lay, p.H); for (let i = 1; i <= 5; i++) { const t = i / 5; o.push(at(r * lerp(1, .3, t), p.H + .42 * t, B.th)); } return o; }

// ── 葉 ──（s＝茎の中心からの距離、y＝高さ の平面で考える）
export const ribCtl = (p, f) => { const R = stemR(p, f.y) * .97, L = f.L; return f.L < 1 ? [[R, f.y], [R + L * .4, f.y + L * .5], [R + L * .9, f.y + L * .6], [R + L, f.y + L * .1]] : p.kind === 'd' ? [[R, f.y], [R + L * .3, f.y + L * .3], [R + L * .7, f.y + L * .4], [R + L, f.y + L * .12]] : [[R, f.y], [R + L * .1, f.y + L * .5], [R + L * .62, f.y + L * .74], [R + L, f.y + L * .06]]; };
export const ribR = (p, f, t) => (f.L < 1 ? .045 : lerp(p.rp, .016, Math.pow(t, .75)));
export const bladeW = (p, f, t) => { const u = clamp((t - p.tb) / (1 - p.tb)); return p.kind === 'd' ? f.W * Math.pow(Math.sin(PI * Math.pow(u, .72)), .85) : f.W * Math.pow(clamp(u * 5 + .25), .5) * Math.pow(1 - Math.pow(u, 2.4), .8); };
// その葉へ入っていく束
export const leafBundles = (p, f) => { const d = p.bundles.map((b, i) => [i, Math.atan2(Math.sin(b.th - f.th), Math.cos(b.th - f.th)), b.r]); if (p.kind === 'd') return [[d.find(q => Math.abs(q[1]) < .01)[0], 0]]; const c = d.filter(q => q[2] > .6 && Math.abs(q[1]) < .8).sort((a, b) => Math.abs(a[1]) - Math.abs(b[1])).slice(0, 3); return c.map(q => [q[0], Math.abs(q[1]) < .02 ? 0 : -Math.sign(q[1])]); };
export const ROLL = .5, sideOf = f => { const c = Math.cos(ROLL), z = -Math.cos(f.th); return [Math.sin(f.th) * c, -z * Math.sin(ROLL), z * c]; }; // 葉の面を少し手前へかたむけて、表側を見やすくする
export const BR = .62; // 葉のつけ根より、これだけ下で枝分かれを始める
// 枝分かれ → 葉の先まで。lay に 'c' を渡すと中心線。seam＝茎から出る点の番号
export function leafTube(p, f, b, side, lay, n = 26) {
  const B = p.bundles[b], y0 = f.y - BR, rc = stemR(p, y0) * (B.x + B.p) / 2, C = ribCtl(p, f), dl = Math.hypot(C[1][0] - C[0][0], C[1][1] - C[0][1]), dir = [(C[1][0] - C[0][0]) / dl, (C[1][1] - C[0][1]) / dl], A = [[rc, y0], [rc, f.y - .22], [C[0][0] - dir[0] * .2, f.y - dir[1] * .2], C[0]], q = [];
  const ox0 = stemR(p, y0) * (B.p - B.x) / 2; for (let i = 0; i < 12; i++) q.push([...bz2(A, i / 12), -1 + i / 12]); for (let i = 0; i <= n; i++) q.push([...bz2(C, i / n), i / n]);
  const s = sideOf(f), dth = Math.atan2(Math.sin(f.th - B.th), Math.cos(f.th - B.th)); const o = q.map((c, i) => {
    const a = q[Math.max(0, i - 1)], e = q[Math.min(q.length - 1, i + 1)]; let tx = e[0] - a[0], ty = e[1] - a[1]; const l = Math.hypot(tx, ty); tx /= l; ty /= l; if (!i) { tx = 0; ty = 1; } const nx = -ty, ny = tx; // 進む向きの左側＝茎では内側、葉では表側
    const k = ss(c[2] + 1), off = lay === 'c' ? 0 : (lay === 'x' ? 1 : -1) * lerp(ox0, ribR(p, f, Math.max(0, c[2])) * .42, k), r = c[0] + nx * off, y = c[1] + ny * off, th = B.th + dth * k, w = side ? side * bladeW(p, f, Math.max(0, c[2])) * .5 * ss(c[2] * 3) : 0, v = at(r, y, th); return [v[0] + s[0] * w, v[1] + s[1] * w, v[2] + s[2] * w];
  }); o.seam = 12; return o;
}
// ── 道のり：根の先 → 茎 → 葉の先／芽／実 ──
export function route(p, k, end, lay) {
  const b = p.links[k].b, tag = [], pts = []; const add = (L, t) => { for (const v of L) { const q = pts[pts.length - 1]; if (q && Math.hypot(q[0] - v[0], q[1] - v[1], q[2] - v[2]) < 1e-4) continue; pts.push(v); tag.push(t); } };
  add(rootTube(p, k, lay), 'root'); if (end === 'top') { add(stemTube(p, b, lay, JOIN, p.H), 'stem'); add(topTube(p, b, lay), 'top'); } else { const f = end === 'fruit' ? p.fruit : p.leaves[end], y = f.y - BR, side = (leafBundles(p, f).find(q => q[0] === b) || [0, 0])[1]; add(stemTube(p, b, lay, JOIN, y), 'stem'); const T = leafTube(p, f, b, side, lay); add(T.slice(0, T.seam), 'stem'); add(T.slice(T.seam), end === 'fruit' ? 'fruit' : 'leaf'); }
  return { pts, tag, b, end };
}
// 葉でつくられた養分：葉 → 茎の枝分かれ → 下（根）か 上（芽・実）
export function sugar(p, leaf, to, k) {
  const f = p.leaves[leaf], [b, side] = leafBundles(p, f)[0], L = leafTube(p, f, b, side, 'p').slice().reverse(), pts = L.slice(3), n = L.length - 12, tag = pts.map((_, i) => i + 3 < n ? 'leaf' : 'stem'), y = f.y - BR, add = (A, t) => { for (const v of A) { const q = pts[pts.length - 1]; if (Math.hypot(q[0] - v[0], q[1] - v[1], q[2] - v[2]) < 1e-4) continue; pts.push(v); tag.push(t); } };
  if (to === 'root') { add(stemTube(p, b, 'p', JOIN, y).reverse(), 'stem'); const kk = k ?? p.links.findIndex(l => l.b === b); add(rootTube(p, kk, 'p').reverse(), 'root'); }
  else if (to === 'top') { add(stemTube(p, b, 'p', y, p.H), 'stem'); add(topTube(p, b, 'p'), 'top'); }
  else { const g = p.fruit; add(stemTube(p, b, 'p', y, g.y - BR), 'stem'); const T = leafTube(p, g, b, 0, 'p'); add(T.slice(0, T.seam), 'stem'); add(T.slice(T.seam), 'fruit'); }
  return { pts, tag, b, end: to, leaf };
}
