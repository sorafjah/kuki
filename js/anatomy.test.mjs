// 検算：node js/anatomy.test.mjs
import * as A from './anatomy.js?v=20261224';
let bad = 0; const ok = (n, v, x = '') => { console.log(v ? '○' : '×', n, x); if (!v) bad++; };
const rad = v => Math.hypot(v[0], v[2]), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
for (const k of ['d', 'm']) {
  const p = A.PLANT[k], n = k === 'd' ? '双子葉類' : '単子葉類'; ok(`${n}：維管束の数`, true, p.bundles.length);
  let c = true; for (const b of p.bundles) for (let y = .4; y < p.H; y += .1) if (!(A.layR(p, b, 'x', y) + b.tx * .2 < A.layR(p, b, 'p', y))) c = false; ok(`${n}：茎では どの高さでも 道管が内側・師管が外側`, c);
  const rs = p.bundles.map(b => b.r), sp = Math.max(...rs) - Math.min(...rs); ok(`${n}：${k === 'd' ? '輪の形（中心からの距離がすべて同じ・等間隔）' : '散らばる（中心からの距離がばらばら）'}`, k === 'd' ? sp < 1e-9 : sp > .5 && rs.filter(r => r < .5).length > 4, sp.toFixed(2));
  if (k === 'm') { let m = 9; p.bundles.forEach((a, i) => p.bundles.forEach((b, j) => { if (j > i) m = Math.min(m, Math.hypot(a.r * Math.cos(a.th) - b.r * Math.cos(b.th), a.r * Math.sin(a.th) - b.r * Math.sin(b.th))); })); ok('単子葉類：束どうしが重ならない', m > .2, m.toFixed(3)); }
  let up = true, inn = true, gap = 0, seam = 0; for (const f of [...p.leaves]) for (const [b, s] of A.leafBundles(p, f)) { const X = A.leafTube(p, f, b, s, 'x'), P = A.leafTube(p, f, b, s, 'p'); for (let i = 0; i < 6; i++) if (!(rad(X[i]) < rad(P[i]))) inn = false; for (let i = X.seam + 2; i < X.length; i++) if (k === 'd' ? !(X[i][1] > P[i][1]) : i > X.seam + 10 && !(X[i][1] > P[i][1])) up = false; for (const l of ['x', 'p']) seam = Math.max(seam, dist(A.leafTube(p, f, b, s, l)[0], A.stemTube(p, b, l, f.y - A.BR, f.y)[0])); }
  ok(`${n}：枝分かれするところでも 道管が内側`, inn); ok(`${n}：葉では 道管が表側（上）・師管が裏側（下）`, up); ok(`${n}：茎の管と葉の管がつながる`, seam < .03, seam.toFixed(4));
  let cnt = 0, ymin = 9; for (let r = 0; r < p.links.length; r++) for (const e of ['top', ...p.leaves.map((_, i) => i)]) { if (e !== 'top' && !A.leafBundles(p, p.leaves[e]).some(q => q[0] === p.links[r].b)) continue; for (const l of ['x', 'p']) { const R = A.route(p, r, e, l).pts; cnt++; for (let i = 1; i < R.length; i++) gap = Math.max(gap, dist(R[i], R[i - 1])); ymin = Math.min(ymin, R[0][1]); ok.q = Math.max(ok.q || 0, ...R.filter(v => v[1] < -.4).map(rad)); } }
  ok(`${n}：根の先から葉・芽まで 途切れない（${cnt}本）`, gap < .3, gap.toFixed(3)); ok(`${n}：根が容器におさまる`, ok.q < 1.55 && ymin > -3.1, ok.q.toFixed(2) + ' ' + ymin.toFixed(2)); ok.q = 0;
  const g = p.leaves.findIndex(f => f.th === Math.PI), dn = A.sugar(p, g, 'root').pts, u = A.sugar(p, g, 'top').pts, fr = A.sugar(p, g, 'fruit').pts; ok(`${n}：養分は 葉から下（根）へも 上（芽・実）へも`, dn.at(-1)[1] < -.8 && u.at(-1)[1] > p.H && fr.at(-1)[1] > p.leaves[g].y - A.BR, [dn, u, fr].map(q => q.at(-1)[1].toFixed(2)).join()); let g2 = 0; for (const L of [dn, u, fr]) for (let i = 1; i < L.length; i++) g2 = Math.max(g2, dist(L[i], L[i - 1])); ok(`${n}：養分の道が途切れない`, g2 < .3, g2.toFixed(3));
  const inside = Math.max(...p.bundles.map(b => b.p + b.tp)); ok(`${n}：すべての管が茎の中`, inside < .97, inside.toFixed(2));
}
console.log(bad ? `× ${bad}件` : 'すべて○'); process.exit(bad ? 1 : 0);
