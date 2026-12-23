import * as T from 'three';
import { CFG, clamp, lerp, easeIO } from './cfg.js?v=20261224';
export { T };
const v = new T.Vector3();
export class Stage {
  constructor(el) {
    this.el = el; const r = this.r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); el.prepend(r.domElement); r.setClearColor(0, 0); r.localClippingEnabled = true;
    const s = this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(CFG.fov, 1, .1, 90); s.add(new T.HemisphereLight(0xfbfff4, 0xa9bd9a, 2.1)); const d = new T.DirectionalLight(0xfff6e2, 2.2); d.position.set(3, 7, 6); const e = new T.DirectionalLight(0xdff0ff, .7); e.position.set(-6, 2, -3); s.add(d, e);
    // goal：見たい場所と、画面に入れたい幅 w・高さ h
    this.goal = { x: 0, y: 1.2, z: 0, yaw: 0, pitch: .12, w: 6.4, h: 9.8 }; this.cur = { ...this.goal }; this.off = { yaw: 0, pitch: 0, zoom: 1 }; this.pad = { l: 0, r: 0, t: 0, b: 0 };
    this.tw = []; this.paused = false; this.frames = 0; this.labels = []; this.lab = document.createElement('div'); this.lab.className = 'labels'; this.lab.innerHTML = '<svg></svg>'; this.svg = this.lab.firstChild; el.append(this.lab); this.speed = 3.2;
    new ResizeObserver(() => this.resize()).observe(el); this.input();
  }
  resize() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h || (w === this.w && h === this.h)) return; this.w = w; this.h = h; this.r.setPixelRatio(Math.min(CFG.dprMax, window.devicePixelRatio || 1)); this.r.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.onResize && this.onResize(); this.draw(); }
  view(g, now) { Object.assign(this.goal, g); if (now) Object.assign(this.cur, this.goal); }
  freeView() { this.off = { yaw: 0, pitch: 0, zoom: 1 }; }
  // 名札：pos（3Dの点、または関数）から線を引き、画面上で (dx,dy) だけ離して置く
  label(html, cls, pos, dx = 0, dy = 0) { const e = document.createElement('div'); e.className = 'lb ' + cls; e.innerHTML = html; this.lab.append(e); const l = { e, pos, dx, dy, on: true }; if (dx || dy) { const n = k => document.createElementNS('http://www.w3.org/2000/svg', k); l.g = n('g'); l.a = n('line'); l.b = n('line'); l.c = n('circle'); l.a.setAttribute('class', 'la'); l.b.setAttribute('class', 'lbx'); l.c.setAttribute('r', 4); l.g.append(l.a, l.b, l.c); this.svg.append(l.g); } this.labels.push(l); return l; }
  clearLabels() { this.labels = []; this.svg.innerHTML = ''; this.lab.querySelectorAll('.lb').forEach(e => e.remove()); }
  place() {
    const g = this.cur, o = this.off, P = this.pad, fw = this.w - P.l - P.r, fh = this.h - P.t - P.b, t = Math.tan(CFG.fov * Math.PI / 360), k = this.h / fh, D = Math.max(g.h * k / 2 / t, g.w * (this.w / fw) / 2 / (t * this.cam.aspect)) / o.zoom, y = g.yaw + o.yaw, p = clamp(g.pitch + o.pitch, -.25, 1.5), cp = Math.cos(p);
    this.D = D; this.cam.position.set(g.x + D * cp * Math.sin(y), g.y + D * Math.sin(p), g.z + D * cp * Math.cos(y)); this.cam.lookAt(g.x, g.y, g.z); this.cam.setViewOffset(this.w, this.h, (P.r - P.l) / 2, (P.b - P.t) / 2, this.w, this.h); this.cam.updateMatrixWorld();
  }
  get px() { return this.h / 2 / (Math.tan(CFG.fov * Math.PI / 360) * this.D); }
  screen(p) { v.set(...p).project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; }
  // 動きはすべてこの時計で進める（tick で早送りして確かめられる）
  tween(ms, fn, ez = easeIO) { return new Promise(res => this.tw.push({ t: 0, ms, fn, ez, res })); }
  wait(ms) { return this.tween(ms, () => { }); }
  tick(dt) {
    this.frames++; this.resize(); if (this.paused) return;
    for (const w of this.tw.slice()) { if (!this.tw.includes(w)) continue; w.t += dt * 1000; const x = Math.min(1, w.t / w.ms); w.fn(w.ez(x), x); if (x >= 1) { this.tw = this.tw.filter(o => o !== w); w.res(); } }
    const k = 1 - Math.exp(-dt * this.speed); for (const n in this.goal) this.cur[n] = lerp(this.cur[n], this.goal[n], k); this.onTick && this.onTick(dt);
  }
  draw() {
    if (!this.w) return; this.place(); this.r.render(this.scene, this.cam); const K = clamp(Math.min(this.w, this.h * 1.1) / 640, .5, 1.15);
    for (const l of this.labels) { v.set(...(typeof l.pos === 'function' ? l.pos() : l.pos)).project(this.cam); const x = (v.x + 1) / 2 * this.w, y = (1 - v.y) / 2 * this.h, on = l.on && v.z < 1 && x > -30 && x < this.w + 30 && y > -30 && y < this.h + 30; if (on !== l.vis) { l.e.style.visibility = on ? 'visible' : 'hidden'; if (l.g) l.g.style.display = on ? '' : 'none'; l.vis = on; } if (!on) continue; const W = l.e.offsetWidth, H = l.e.offsetHeight, X = clamp(x + l.dx * K, W / 2 + 6, this.w - W / 2 - 6), Y = clamp(y + l.dy * K, H / 2 + 6, this.h - H / 2 - 6); l.e.style.transform = `translate(${(X - W / 2).toFixed(1)}px,${(Y - H / 2).toFixed(1)}px)`; if (l.g) { for (const q of [l.a, l.b]) { q.setAttribute('x1', x); q.setAttribute('y1', y); q.setAttribute('x2', X); q.setAttribute('y2', Y); } l.c.setAttribute('cx', x); l.c.setAttribute('cy', y); } }
  }
  loop() { let last = performance.now(); const f = now => { requestAnimationFrame(f); if (this.manual) return; const dt = Math.min(CFG.maxDt, (now - last) / 1000); last = now; if (document.hidden) return; this.tick(dt); this.draw(); }; requestAnimationFrame(f); }
  orbit(dx, dy) { this.off.yaw = clamp(this.off.yaw - dx * .006, -1.2, 1.2); this.off.pitch = clamp(this.off.pitch + dy * .004, -.9, .9); }
  input() {
    const c = this.r.domElement, P = new Map(); let two = null, mv = 0;
    c.addEventListener('pointerdown', e => { try { c.setPointerCapture(e.pointerId); } catch (x) { /* 続ける */ } P.set(e.pointerId, [e.clientX, e.clientY]); two = null; mv = 0; e.preventDefault(); });
    c.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); mv += Math.abs(dx) + Math.abs(dy);
      if (P.size === 1) { if (!(this.onDrag && this.onDrag(dx, dy))) this.orbit(dx, dy); }
      else { const q = [...P.values()], d = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]), m = [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2]; if (two) { this.off.zoom = clamp(this.off.zoom * d / two.d, .7, 3); this.orbit(m[0] - two.m[0], m[1] - two.m[1]); } two = { d, m }; }
    });
    const up = e => { if (P.size === 1 && mv < 10 && e.type === 'pointerup' && this.onTap) { const b = c.getBoundingClientRect(); this.onTap(e.clientX - b.left, e.clientY - b.top); } P.delete(e.pointerId); two = null; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('wheel', e => { e.preventDefault(); this.off.zoom = clamp(this.off.zoom * Math.exp(-e.deltaY * .001), .7, 3); }, { passive: false });
  }
}
