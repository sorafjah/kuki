// 調整値はここにまとめる
export const VERSION = 'v2026-12-24';
export const CFG = {
  fov: 26, dprMax: 2, maxDt: 1 / 30,
  flowW: .95, flowN: .8,      // 水・養分の粒が進む速さ（1秒あたり）
  dropW: .062, grainN: .066,  // 粒の大きさ
  dyeSec: 9,                  // 色水が根から葉の先まで上る時間（秒）
  quizN: 5,
  read: 120, readBase: 3200,  // 「見るだけ」：1文字あたりの待ち時間 ms
};
export const COL = { x: '#1769d2', xl: '#a9d2f3', xd: '#0d4a9c', p: '#e8820c', pl: '#fbd08d', pd: '#a65300' };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const easeIO = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
