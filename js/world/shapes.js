// Every drawing is one single line. The cable comes in from far right, draws the thing and ends.
// Units: a drawing is about 4 wide and 3.2 high, centred on 0,0. y points up, z towards the viewer.
export const LENGTH = 62, COUNT = 1240; // cable length and number of rings
const FAR = 70, TAU = Math.PI * 2;

/** Polyline with rounded corners. A point is [x, y, radius?]. */
function line(points, radius = .32) {
  const out = [];
  points.forEach((p, i) => {
    const a = points[i - 1], b = points[i + 1]; if (!a || !b) { out.push([p[0], p[1], 0]); return; }
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), r = Math.min(p[2] ?? radius, la / 2, lb / 2);
    const s = [p[0] + (a[0] - p[0]) / la * r, p[1] + (a[1] - p[1]) / la * r], e = [p[0] + (b[0] - p[0]) / lb * r, p[1] + (b[1] - p[1]) / lb * r];
    for (let k = 0; k <= 10; k++) { const t = k / 10, u = 1 - t; out.push([u * u * s[0] + 2 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2 * u * t * p[1] + t * t * e[1], 0]); }
  });
  return out;
}
const arc = (cx, cy, r, from, to, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * TAU / 360; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0]; });

/** The last LENGTH units of a path as evenly spaced points, softened so the cable never kinks. */
function even(path, soften = 2) {
  const out = new Float32Array(COUNT * 3), step = LENGTH / (COUNT - 1); let i = path.length - 1, left = 0, p = path[i], n = COUNT - 1;
  out.set(p, n * 3); n--;
  while (n >= 0 && i > 0) {
    const q = path[i - 1], d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    if (left + d < step) { left += d; p = q; i--; continue; }
    const t = (step - left) / d; p = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; left = 0; out.set(p, n * 3); n--;
  }
  for (; n >= 0; n--) out.set([out[n * 3 + 3] + step, out[n * 3 + 4], out[n * 3 + 5]], n * 3);
  for (let pass = 0; pass < soften * 3; pass++) for (let k = 1, a = out.slice(); k < COUNT - 1; k++) for (let c = 0; c < 3; c++) out[k * 3 + c] = (a[k * 3 - 3 + c] + 2 * a[k * 3 + c] + a[k * 3 + 3 + c]) / 4;
  return out;
}
/** Flat drawing: later parts of the line lie a little higher, so crossings stay clean. */
function flat(path) { const pts = even(path); for (let i = 0; i < COUNT; i++) pts[i * 3 + 2] += .02 + .3 * Math.max(0, i / COUNT - .55); return pts; }

function tangle() {
  const knot = a => [Math.sin(5 * a + .4) * 1.38 + Math.sin(2 * a + 1) * .42 + Math.sin(11 * a) * .12, Math.sin(7 * a + 1.1) * 1.12 + Math.sin(3 * a) * .4, Math.sin(6 * a + .7) * .55 + Math.sin(9 * a + 2.1) * .3 + .65];
  const best = (from, to, score) => { let top = -1e9, at = from; for (let a = from; a < to; a += .01) { const p = knot(a), q = knot(a + .01), v = score(p, (q[0] - p[0]) * 100, (q[1] - p[1]) * 100); if (v > top) { top = v; at = a; } } return at; };
  // Enter low on the right moving left, leave low on the left moving down: no sharp bends at either end.
  const a0 = best(0, TAU, (p, dx) => p[0] - p[1] - dx * .12), a1 = best(a0 + TAU * .8, a0 + TAU, (p, dx, dy) => -p[0] - p[1] - dx * .06 - dy * .12), out = [[FAR, -1.7, 0]];
  const join = (p, dp, q, dq) => { for (let i = 0; i <= 40; i++) { const t = i / 40, t2 = t * t, t3 = t2 * t; out.push([0, 1, 2].map(c => (2 * t3 - 3 * t2 + 1) * p[c] + (t3 - 2 * t2 + t) * dp[c] + (3 * t2 - 2 * t3) * q[c] + (t3 - t2) * dq[c])); } };
  const speed = (a, len) => { const p = knot(a - .005), q = knot(a + .005), d = q.map((v, i) => v - p[i]), l = Math.hypot(...d); return d.map(v => v / l * len); };
  join([4.6, -1.7, 0], [-3, 0, 0], knot(a0), speed(a0, 3)); for (let i = 1; i < 1600; i++) out.push(knot(a0 + (a1 - a0) * i / 1600)); join(knot(a1), speed(a1, 1.6), [-2.35, -1.5, .7], [-.5, -1.4, 0]);
  return even(out, 3);
}
function socketRun(out) { // hangs down from the wall socket and runs off to the right
  const p = [[FAR, -1.75, .1], [2.8, -1.75, .1]], b = [[2.8, -1.75, .1], [.7, -1.75, .15 + out * .9], [0, -.1, 2.3 + out * .8], [0, 0, .85 + out]];
  for (let i = 1; i <= 60; i++) { const t = i / 60, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; p.push([0, 1, 2].map(c => b.reduce((s, q, k) => s + q[c] * w[k], 0))); }
  p.push([0, 0, .6 + out]); // the last bit is straight, so the plug meets the socket squarely
  return even(p, 1);
}
function handset() {
  const p = [[FAR, -1.4, .3], [2.3, -1.4, .3]], turns = 8;
  for (let i = 0; i <= turns * 22; i++) { const t = i / (turns * 22), a = t * turns * TAU + Math.PI / 2; p.push([2.1 - t * 2.9 + Math.cos(a) * .06, -1.4 + Math.cos(a) * .27, .3 + Math.sin(a) * .27]); }
  p.push(...line([[-.95, -1.4], [-1.5, -1.4], [-1.5, -.42], [-.95, -.42], [-.88, .12], [.88, .12], [.95, -.42], [2, -.42], [2, .5, .7], [1.35, 1.2, .8], [-1.35, 1.2, .8], [-2, .5, .7], [-2, -.42], [-1.8, -.42]], .26).map(q => [q[0], q[1], .12]));
  return even(p, 1);
}
const W = [0, -1.25]; // centre of the Wi-Fi arcs
const SHAPES = {
  tangle: tangle(), out: socketRun(1.3), plugged: socketRun(0),
  laptop: flat(line([[FAR, -1.25], [-2.25, -1.25, .2], [-2.25, -.78, .2], [-1.55, -.78, .12], [-1.55, 1.4], [1.55, 1.4], [1.55, -.78, .12], [2.2, -.78]])),
  wlan: flat([[FAR, -1.5, 0], [.1, -1.5, 0], ...arc(...W, .2, 270, 0, 30), ...arc(...W, .2, 360, 405, 12), ...line([[.14, -1.11], [.62, -.63]]), ...arc(...W, .86, 47, 133), ...arc(...W, 1.55, 135, 45), ...arc(...W, 2.3, 47, 133)]),
  drucker: flat(line([[FAR, -.95], [-1.95, -.95], [-1.95, .5], [-1.1, .5, .12], [-1.1, 1.5], [1.1, 1.5], [1.1, .5, .12], [1.95, .5], [1.95, -.3], [-1.3, -.3]])),
  neu: flat(line([[FAR, -1.6], [-1.08, -1.6, .4], [-1.08, 1.6, .4], [1.08, 1.6, .4], [1.08, -.1, .5], [.5, -.72, .5], [-.3, -.72, .5], [-.58, -.05]])),
  daten: flat(line([[FAR, -1.35], [.65, -1.35], [.65, .35], [1.35, .35, .3], [1.35, 1.4, .7], [-1.35, 1.4, .7], [-1.35, .35, .3], [-2, .35], [-2, -1.35], [-.65, -1.35], [-.65, .1]])),
  kauf: flat(line([[FAR, -1.5], [-1.5, -1.5], [-1.3, .5], [-.62, .5, .1], [-.62, 1.5, .6], [.62, 1.5, .6], [.62, .5, .1], [1.3, .5], [1.45, -1.05]])),
  anruf: handset(),
  termin: flat(line([[FAR, -1.45], [-1.65, -1.45], [-1.65, 1.35], [1.65, 1.35], [1.65, .55], [-1.05, .55, .4], [-1.05, -.05, .3], [-.25, -.85, .12], [.95, .02]])),
  besuch: flat([...line([[FAR, -1.6], [.1, -1.6, .12], [-.932, -.201]], .1), ...arc(0, .42, 1.12, 213.7, -33.7, 80), ...line([[.932, -.201], [.4, -1]])])
};
export default SHAPES;

/** Flat colour areas behind the line: corner points, corner radius, tone, optional movement. */
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const disc = (x, y, r) => Array.from({ length: 24 }, (_, i) => [x + Math.cos(i / 24 * TAU) * r, y + Math.sin(i / 24 * TAU) * r]);
export const AREAS = {
  laptop: [{ p: box(-1.55, -.78, 1.55, 1.4), r: .28 }, { p: box(-2.25, -1.25, 2.25, -.78), r: .18 }, { p: box(-.95, .62, .25, .8), r: .08, tone: 'mark', grow: 0 }, { p: box(-.95, .28, .8, .46), r: .08, tone: 'mark', grow: 1 }, { p: box(-.95, -.06, -.1, .12), r: .08, tone: 'mark', grow: 2 }],
  wlan: [],
  drucker: [{ p: box(-1.95, -.95, 1.95, .5), r: .3 }, { p: box(-1.05, -1.75, 1.05, -.3), r: .1, tone: 'paper', slide: 1.2, z: .42 }],
  neu: [{ p: box(-1.08, -1.6, 1.08, 1.6), r: .4 }, { p: disc(-.36, .55, .14), r: .02, tone: 'mark' }, { p: disc(.36, .55, .14), r: .02, tone: 'mark' }],
  daten: [{ p: box(-2, -1.35, -.65, .35), r: .3 }, { p: box(.65, -1.35, 2, .35), r: .3 }, ...[0, 1, 2].map(n => ({ p: box(-.3, -.22, .3, .22), r: .08, tone: 'mark', fly: n, z: .5 }))],
  kauf: [{ p: [[-1.5, -1.5], [1.5, -1.5], [1.3, .5], [-1.3, .5]], r: .28 }],
  anruf: [{ p: [[1.45, -.42], [.95, -.42], [.88, .12], [-.88, .12], [-.95, -.42], [-2, -.42], [-2, .5], [-1.35, 1.2], [1.35, 1.2], [2, .5], [2, -.42]], r: .24 }],
  termin: [{ p: box(-1.65, -1.45, 1.65, 1.35), r: .3 }, { p: box(-.95, 1.05, -.73, 1.7), r: .1, tone: 'mark', z: .3 }, { p: box(.73, 1.05, .95, 1.7), r: .1, tone: 'mark', z: .3 }],
  besuch: [{ p: [[0, -1.6], ...arc(0, .42, 1.12, -33.7, 213.7, 30)], r: .06 }, { p: disc(0, .42, .42), r: .05, tone: 'mark' }]
};
