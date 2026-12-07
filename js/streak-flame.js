/* The streak screen's flame (2026-12-07): the user's own canvas animation, made in a
   Claude Code session on their phone and handed in as newStreakFlameAnimation.zip at the
   repo root (its index.html; preview.mp4 shows how it plays). Not a Duolingo file.
   Everything down to «embedding» is the file's code, copied unchanged: the flame, the
   gem, the particles, the relight in both its styles, the idle embers, in flame units and
   frames at 60 fps. Left out: the first-light «ignite» sequence and the demo page's loop,
   buttons and keys, which the app never plays. The style is the file's own constant,
   relightStyle: "burst" (charge, then a flash, a ring, rays and confetti dots) or "star"
   (the four-point sparkle of the recording). */
// All geometry is in "u": one pixel of the reference recording. Origin = flame centre.
// All timings are in frames at 60 fps, measured from the recording.
(() => {
"use strict";

// ---------- helpers ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const mixC = (c1, c2, t) => [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

// piecewise-linear track: keys = [[frame, v0, v1, ...], ...]
function track(keys) {
  const n = keys.length;
  return f => {
    if (f <= keys[0][0]) return keys[0].slice(1);
    if (f >= keys[n - 1][0]) return keys[n - 1].slice(1);
    let i = 0;
    while (keys[i + 1][0] < f) i++;
    const a = keys[i], b = keys[i + 1], t = (f - a[0]) / (b[0] - a[0]);
    const out = [];
    for (let j = 1; j < a.length; j++) out.push(lerp(a[j], b[j], t));
    return out;
  };
}
// Catmull-Rom path through [frame, x, y] keys
function spline(keys) {
  const n = keys.length;
  return f => {
    if (n === 1 || f <= keys[0][0]) return [keys[0][1], keys[0][2]];
    if (f >= keys[n - 1][0]) return [keys[n - 1][1], keys[n - 1][2]];
    let i = 0;
    while (keys[i + 1][0] < f) i++;
    const p0 = keys[Math.max(0, i - 1)], p1 = keys[i], p2 = keys[i + 1], p3 = keys[Math.min(n - 1, i + 2)];
    const t = (f - p1[0]) / (p2[0] - p1[0]);
    const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
    return [cr(p0[1], p1[1], p2[1], p3[1]), cr(p0[2], p1[2], p2[2], p3[2])];
  };
}
function roundedPoly(ctx, pts) { // pts: [x, y, r]
  const n = pts.length;
  const a = pts[n - 1], b = pts[0];
  ctx.beginPath();
  ctx.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    ctx.arcTo(p[0], p[1], q[0], q[1], p[2]);
  }
  ctx.closePath();
}

// ---------- palette (sampled from the recording) ----------
const ORANGE = [255, 107, 11];
const FLAME_TOP = "#ff6b0c";
const FLAME_BOTTOM = "#ffae6f";
const CORE = "#ffe4d3";
const CREAM = [245, 200, 152];
const ASH = [96, 88, 92];

// ---------- shapes ----------
// Flame silhouette: rounded polygon fitted to the recording (vertex x, y, corner radius)
const FLAME = [
  [-1.05, 23.0, 6.5],   // bottom point
  [-18.95, 12.0, 1.75], // lower-left corner
  [-11.75, -16.0, 2.75],// left tip
  [-3.25, -9.94, 0.6],  // notch
  [7.45, -28.0, 3.56],  // right tip
  [19.95, 13.19, 4.88], // lower-right corner
];
// Inner gem
const GEM = [[0.55, -2.7, 1.5], [7.35, 8.0, 2.0], [0.25, 14.5, 2.0], [-6.65, 8.0, 2.0]];

function drawFlame(ctx, sx, sy, dy, alpha = 1) {
  if (sx <= 0.01 || alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(0, dy);
  ctx.scale(sx, sy);
  const g = ctx.createLinearGradient(0, 1, 0, 23);
  g.addColorStop(0, FLAME_TOP);
  g.addColorStop(1, FLAME_BOTTOM);
  ctx.fillStyle = g;
  roundedPoly(ctx, FLAME);
  ctx.fill();
  ctx.restore();
}

function drawGem(ctx, s, alpha, ax = 0.9, ay = 4.5, sy = s) {
  if (s <= 0.01 || alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(ax, ay);
  ctx.scale(s, sy);
  ctx.translate(-ax, -ay);
  ctx.shadowColor = "rgba(255,178,120,0.95)";
  ctx.shadowBlur = 2.2 * view.k * s;
  ctx.fillStyle = CORE;
  roundedPoly(ctx, GEM);
  ctx.fill();
  ctx.restore();
}

// Four-point sparkle: cubic arcs fitted to the recording (ratios of R)
function drawStar(ctx, x, y, R, alpha = 1) {
  if (R <= 0.05) return;
  const u = 0.1007 * R, v = 0.151 * R, m = 0.3317 * R, s = 0.0915 * R;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.moveTo(R, 0);
  for (let q = 0; q < 4; q++) {
    const rot = (px, py) => {
      const a = -q * Math.PI / 2, c = Math.cos(a), sn = Math.sin(a);
      return [px * c - py * sn, px * sn + py * c];
    };
    // canvas y is down: mirror the fitted (y-up) curve
    const P = (px, py) => rot(px, -py);
    ctx.bezierCurveTo(...P(R - u, v), ...P(m + s, m - s), ...P(m, m));
    ctx.bezierCurveTo(...P(m - s, m + s), ...P(v, R - u), ...P(0, R));
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

const COAL = [[8.6, 0], [7.6, 1.3], [8.3, 2.5], [7.4, 3.8], [8.1, 5.0]].map(([r, a]) => [r, a]);
function drawCoal(ctx, x, y, d, rot, col, alpha, stretch, ang) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(stretch, 1 / Math.sqrt(stretch));
  ctx.rotate(rot - ang);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = rgba(col, 1);
  const k = d / 16;
  roundedPoly(ctx, COAL.map(([r, a]) => [Math.cos(a) * r * k, Math.sin(a) * r * k, 2.6 * k]));
  ctx.fill();
  ctx.restore();
}

// ---------- particles ----------
// o: { path: [[f,x,y]...], d: number | [[f,d]], col: [r,g,b] | [[f,r,g,b]], a: [[f,a]], shape, stretch, die }
function Part(o) {
  const pos = spline(o.path);
  const t0 = o.path[0][0], t1 = o.path[o.path.length - 1][0];
  const dT = typeof o.d === "number" ? () => [o.d] : track(o.d);
  const cT = Array.isArray(o.col[0]) ? track(o.col) : () => o.col;
  const aT = o.a ? track(o.a) : track([[t0, 0], [t0 + 1, 1], [t1 - 2, 1], [t1, 0]]);
  const stretchK = o.stretch ?? 0.1;
  const die = o.die ?? 2;
  return {
    t0, t1,
    draw(ctx, f) {
      if (f < t0 || f > t1) return;
      const [x, y] = pos(f);
      const [x2, y2] = pos(Math.min(t1, f + 0.5)), [x1, y1] = pos(Math.max(t0, f - 0.5));
      const vx = (x2 - x1) / Math.max(0.001, Math.min(t1, f + 0.5) - Math.max(t0, f - 0.5));
      const vy = (y2 - y1) / Math.max(0.001, Math.min(t1, f + 0.5) - Math.max(t0, f - 0.5));
      const sp = Math.hypot(vx, vy);
      const st = 1 + Math.min(sp * stretchK, 1.0);
      const ang = Math.atan2(vy, vx);
      let col = cT(f), a = aT(f)[0];
      const d = dT(f)[0];
      // embers die by cooling to grey ash
      const k = clamp((f - (t1 - die)) / die);
      if (k > 0) col = mixC(col, ASH, k);
      if (a <= 0.003 || d <= 0.05) return;
      if (o.shape === "coal") return drawCoal(ctx, x, y, d, (o.spin ?? 0) * f, col, a, st, ang);
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = a;
      ctx.fillStyle = rgba(col, 1);
      if (o.shape === "diamond") {
        ctx.rotate(o.rot ?? 0);
        const h = d / 2;
        roundedPoly(ctx, [[0, -h, h * 0.35], [h, 0, h * 0.35], [0, h, h * 0.35], [-h, 0, h * 0.35]]);
      } else {
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, 0, (d / 2) * st, (d / 2) / Math.sqrt(st), 0, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.restore();
    },
  };
}

// ---------- idle ember cycle (60 frames, phase 0 = left-tip ember buds) ----------
const IDLE = [
  // E1: orange bud off the left tip, drifts up and right
  Part({ path: [[0, -15.25, -12], [2, -15.25, -14], [4, -15.25, -17], [6, -14.25, -20], [7, -14.25, -22], [8, -13.25, -24], [9, -12.25, -26], [10, -11.25, -29], [11, -10.25, -31], [12, -9.9, -32.3], [13, -9.25, -34], [14, -9, -35]],
    d: [[0, 3.5], [2, 6], [4, 7.6]], col: ORANGE, a: [[0, 1], [12, 1], [13, 0.55], [14, 0.18], [14.5, 0]], stretch: 0 }),
  // E2: cream spark crosses the body, exits the right flank, curls to the top
  Part({ path: [[10, 0.5, -8], [12, 5, -11], [14, 16.75, -12], [15, 18.75, -15], [16, 18.75, -18], [17, 18.75, -20], [18, 16.75, -23], [19, 15.75, -25], [20, 13.75, -26], [21, 10.75, -28], [22, 4.75, -33], [23, 1.75, -36], [24, 1, -37]],
    d: 4.5, col: CREAM, a: [[10, 0.28], [12, 0.45], [13.5, 1], [22, 1], [23, 0.55], [24, 0]], stretch: 0 }),
  // E3: orange ember leaves the right flank, arcs over the top
  Part({ path: [[33, 10, -6], [35, 16.75, -8], [36, 18.75, -11], [37, 23.75, -13], [38.5, 25.75, -15], [40, 24.75, -19], [41, 23.75, -21], [42, 21.75, -23], [43, 18.75, -25], [44.5, 14.25, -27], [46, 9.75, -29], [47, 3.75, -32], [48, -0.25, -34], [49, -4.25, -36], [50, -6, -37]],
    d: 7.6, col: ORANGE, a: [[33, 1], [48, 1], [49, 0.55], [50, 0]], stretch: 0 }),
  // E4: cream spark exits the left side, loops up and over to the right
  Part({ path: [[37, -6, -8], [39, -10, -11], [41, -14.25, -15], [42, -17.25, -17], [43, -20.25, -20], [44, -21.25, -25], [45, -21.25, -26.5], [46, -21.25, -28], [47, -19.25, -30], [48, -17.25, -31], [49, -12.25, -34], [50, -7.25, -36], [51, -4.25, -36], [52, -5.25, -36.5], [53, -6, -37]],
    d: 4.5, col: CREAM, a: [[37, 0.28], [39, 0.45], [40.5, 1], [51, 1], [52, 0.5], [53, 0]], stretch: 0 }),
];
function drawIdle(ctx, f, phase0, minSpawn) {
  const p = f - phase0;
  const k0 = Math.floor(p / 60) - 1;
  for (let k = Math.max(0, k0); k <= k0 + 2; k++) {
    for (const e of IDLE) {
      const start = phase0 + 60 * k + e.t0;
      if (start < minSpawn) continue;
      const local = f - phase0 - 60 * k;
      if (local >= e.t0 && local <= e.t1) e.draw(ctx, local);
    }
  }
}

// ---------- RELIGHT (frame 0 = flame snuffed) ----------
const RL = {
  coal: Part({
    shape: "coal", spin: 0.07, stretch: 0.09,
    path: [[3, 3.05, 2.5], [4, 3.35, 3.4], [5, 3.45, 4.4], [6, 3.55, 4.8], [7, 3.55, 6.0], [8, 3.45, 8.1], [9, 3.95, 9.7], [10, 3.95, 10.1], [11, 3.85, 12.1], [12, 3.55, 13.7], [13, 2.45, 15.2], [14, 2.15, 16.0], [15, 1.15, 17.4], [16, -0.25, 18.8], [17, -2.65, 20.2], [18, -4.45, 21.1], [19, -5.45, 21.3], [20, -7.65, 21.4], [21, -10.65, 20.7], [22, -12.95, 19.7], [23, -15.35, 18.7], [24, -18.85, 15.6], [25, -19.95, 14.8], [26, -22.15, 10.7], [27, -22.65, 7.7], [28, -23.35, 4.7], [29, -23.55, 2.9], [30.5, -22.6, -0.6], [32, -19.35, -6.6], [33, -17.65, -8.5], [34, -15.05, -10.1], [35, -12.95, -11.3], [36, -11.85, -11.6], [37, -9.65, -11.7], [39, -4, -8.5], [41, -0.35, -6.1], [42, 0.05, -5.3], [43, 1.25, -4.8], [44, 1.35, -4.2], [45, 1.5, -3.5], [47, 1.8, -1.5], [49, 2.1, 0.5], [50, 2.15, 1]],
    d: [[3, 14], [31, 14], [33, 12], [35, 11], [37, 10], [41, 8.8], [45, 8.7], [47, 7.6], [50, 7.5]],
    col: ORANGE,
    a: [[3, 0.15], [6, 0.3], [9, 0.5], [11, 0.59], [13, 0.7], [15, 0.76], [17, 0.82], [19, 0.96], [21, 1], [49.5, 1], [50, 0]],
    die: 0.001,
  }),
  parts: [
    // faint grey wisp
    Part({ path: [[14, 0.25, 1.5], [17, 2.75, -1.2], [21, 2.85, -2.7], [24, 2.45, -4], [26, 1.65, -5.4], [29, 0.25, -7.5], [30, -0.2, -8]], d: 2, col: [62, 54, 62] }),
    // ember trailing the coal
    Part({ path: [[25, -3.75, 20.5], [26, -6.75, 21.3], [27, -8.55, 21.1], [28, -11.45, 20.3], [30, -14.95, 19.2], [32, -19.55, 13.8], [33, -21.45, 10.8], [34, -22.55, 8], [35, -23.05, 4.7], [36, -23.05, 3.2], [37, -22.85, 0], [38, -20.55, -4.2], [39, -19.05, -6.1], [40, -17.35, -8.1], [41, -15.25, -9.4], [42, -13.05, -10.3], [43, -10.85, -10.8], [44, -8.55, -10.9], [45, -4, -7]],
      d: 5.4, col: [[25, 70, 36, 44], [28, 110, 52, 40], [40, 120, 55, 45]], die: 1 }),
    // ash drawn in from the corners
    Part({ path: [[24, 31.75, 28.2], [25, 31.25, 28.1], [26, 29.15, 26], [27, 27.25, 25], [28, 25.25, 23], [29, 24.05, 22.3], [30, 21.25, 20], [32, 15.45, 15.3], [33, 13.25, 13.5], [34, 11.45, 12.1], [35, 9.35, 10.6], [36, 9.15, 10.4], [37, 8.35, 9.6], [38, 7.75, 9], [39, 7, 8.4]], d: 2.9, col: [72, 58, 56], die: 1 }),
    Part({ path: [[32, -28.95, 29.2], [33, -28.05, 28], [34, -26.65, 26.5], [35, -25.05, 24.7], [36, -24.05, 23.7], [37, -22.25, 21.8], [38, -18.95, 18.3], [39, -16.85, 15.8], [40, -14.65, 13.1], [41, -12.95, 11.1], [42, -11.25, 9.4], [43, -9.95, 8.1], [44, -8.95, 7.1], [45, -8.35, 6.5], [46, -8.35, 6.2], [47, -8.3, 6]], d: 3.9, col: [86, 74, 78], die: 1 }),
    Part({ path: [[38, 30.55, 0.1], [39, 28.05, -0.1], [40, 24.45, 0], [41, 20.55, 0], [42, 18.15, 0], [43, 15.05, 0], [44, 12.55, 0.2], [45, 6, -3]], d: 4.4, col: [74, 60, 58], stretch: 0.3, die: 1 }),
  ],
  // particles timed to the flame pop (relight clock, see POP_SHIFT)
  post: [
    // ash flung out as the flame catches
    Part({ path: [[72, -5, 3], [74, -8, 4], [78, -17, 8], [82, -20.25, 10], [83, -21.25, 10], [85, -21.5, 10]], d: 3.4, col: [[74, 120, 110, 112], [80, 205, 156, 136]], stretch: 0.12 }),
    Part({ path: [[72, -6, -2], [76, -9, -3], [83, -17.25, -6], [91, -17.25, -6], [92, -17.3, -6]], d: 2, col: [105, 72, 66], stretch: 0.12 }),
    Part({ path: [[76, 1, 14], [82, 2.75, 23], [84, 3, 24]], d: 4.4, col: [215, 155, 112], stretch: 0.12 }),
    Part({ path: [[72, -6, 6], [76, -10, 10], [83, -22, 22], [88, -28, 28], [90, -29, 29]], d: 2, col: [72, 52, 50], stretch: 0.12 }),
    Part({ path: [[72, -7, -5], [77, -12, -8], [84, -24, -16], [86, -27, -19], [88, -27.5, -19.5]], d: 2, col: [54, 52, 58], stretch: 0.12 }),
    Part({ path: [[72, 6, 0], [78, 10, 0], [86, 18.75, 1], [88, 19, 1]], d: 3.4, col: [153, 35, 0], stretch: 0.12 }),
  ],
  // style-specific pieces
  burstAsh: Part({ shape: "diamond", path: [[45, -0.5, -7], [48, -1.5, -9], [50, -2.15, -10.1], [51, -2.85, -10.9], [53, -5.75, -14.8], [56, -8, -13.5], [61, -9.5, -12], [62, -10, -12.5], [64, -15, -17.5], [66, -19, -21.5], [69, -22, -24.5]],
      d: 7.4, col: [92, 47, 32], a: [[45, 0.5], [50, 0.7], [52, 1], [63, 1], [69, 0]], die: 0.001 }),
  starHot: Part({ path: [[49.5, 2.1, 0.6], [50, 2.15, 1], [51, 2.65, 2.7], [52, 1.8, 2.6]], d: [[49.5, 5.5], [51, 7], [52, 9]], col: [[49.5, 255, 115, 30], [50.5, 255, 125, 45], [51, 255, 205, 165], [52, 255, 255, 255]], a: [[49.5, 1], [52, 1]], die: 0.001 }),
  starAsh: Part({ shape: "diamond", path: [[45, -0.5, -7], [48, -1.5, -9], [50, -2.15, -10.1], [51, -2.85, -10.9], [53, -5.75, -14.8], [56, -8, -13.5], [62, -10, -11.5], [70, -10.95, -10.8], [71, -11.15, -12.4], [72, -10.65, -13.4], [73, -10.15, -14.7], [74, -9.95, -16.3], [75, -9.45, -16.7], [78, -8, -22], [80, -7.25, -26], [81, -8.25, -28], [82, -9.25, -30], [83, -9.25, -29], [84, -10.25, -28], [85, -10.5, -27.5]],
      d: 7.4, col: [92, 47, 32], a: [[45, 0.5], [50, 0.7], [52, 1], [83, 1], [85, 0]], die: 0.001 }),
  star: track([[51.5, 0, 1.3, 3], [52, 10.5, 1.25, 2.5], [53, 18, 1.4, 3.9], [54, 23.5, 1.2, 2.1], [55, 26, 1.25, 1.9], [56, 27, 1.15, 1.4], [57, 27, 1.35, 1.5], [58, 27, 1.45, 1.2], [59, 26.5, 1.45, 0.6], [60, 26, 1.5, 0.1], [61, 25.5, 1.45, -0.5], [62, 24.5, 1.5, -1.6], [63, 23.5, 1.45, -2.1], [64, 21.5, 1.35, -2.7], [65, 20, 1.3, -3.1], [66, 17.5, 1.2, -3.5], [67, 15.5, 1.2, -4.1], [68, 14, 1.2, -4.5], [69, 11, 1.3, -4.7], [70, 7, 1.45, -4.7], [71, 4.5, 1.15, -3.7], [72, 3, 1.2, -3.5], [73, 2.6, 1.2, -3.6], [74, 0, 1.2, -3.8]]),
  gem: track([[71.5, 0, 0, 0], [72, 0.12, 0.6, 0.9], [73, 0.45, 1, 1.15], [74, 0.85, 1, 1.05], [75, 1, 1, 1]]),
  flame: track([[73.2, 0.12, 0.15, 2], [73.6, 0.3, 0.36, 1.5], [74, 0.57, 0.7, 0.5], [75, 0.74, 0.72, 2], [76, 0.97, 0.98, 1.5], [77, 1.2, 1.16, 0.5], [78, 1.23, 1.2, 0.5], [79, 1.23, 1.2, 0.5], [80, 1.23, 1.2, -0.5], [81, 1.2, 1.2, -1.5], [82, 1.2, 1.23, -3], [83, 1.14, 1.23, -4], [84, 1.11, 1.23, -5], [85, 1.09, 1.23, -6], [86, 1.06, 1.25, -6.5], [88, 1, 1.25, -6.5], [91, 1, 1.25, -5.5], [94, 1, 1.18, -4], [97, 1, 1.07, -1.5], [100, 1, 1.02, -1.5], [103, 1, 0.955, -1], [107, 1, 1, 0]]),
  phase0: 64, minSpawn: 83,
};

// ---------- relight pop (Duolingo-style charge → burst → bouncy flame) ----------
const BURST = 62;              // frame the core releases
const POP_SHIFT = 11;          // flame/gem tracks were authored 11 frames later
const YELLOW = [255, 200, 0];
const AMBER = [255, 150, 0];
const HOT = [255, 243, 217];
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

function capsule(ctx, x1, y1, x2, y2, w, col, a) {
  if (a <= 0.003 || w <= 0.05) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = rgba(col, 1);
  ctx.lineWidth = w;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

// the coal becomes a hot core that gathers energy, squashes down, then lets go
const CORE_POS = spline([[50, 2.15, 1], [53, 1.2, 3.2], [56, 0.6, 4.2], [62, 0.5, 4.5], [64, 0.5, 2.5]]);
const CORE_SQ = track([[50, 1, 1, 0], [55, 1.08, 1.08, 0], [57, 1, 1, 0], [61, 1.42, 0.62, 1.6], [62, 0.7, 1.5, -1.5], [63.5, 0.4, 1.9, -3]]);
const CORE_R = track([[50, 3.6], [53, 4.6], [55, 5.0], [61, 5.2], [62, 5.0], [63.5, 3]]);
const CORE_COL = track([[50, 255, 125, 45], [52, 255, 205, 150], [54, ...HOT], [64, ...HOT]]);
function drawCore(ctx, f) {
  if (f < 50 || f > 63.5) return;
  const [x, y] = CORE_POS(f);
  const [sx, sy, dy] = CORE_SQ(f);
  const r = CORE_R(f)[0];
  const pulse = 1 + 0.12 * Math.sin((f - 50) * 0.9) * clamp((f - 52) / 3) * (1 - clamp((f - 59) / 2));
  ctx.save();
  ctx.translate(x, y + dy);
  // warm halo that swells as it charges
  const hr = r * (2.2 + 0.9 * clamp((f - 52) / 9)) * pulse;
  const g = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, hr);
  g.addColorStop(0, "rgba(255,200,0,0.55)");
  g.addColorStop(0.5, "rgba(255,150,0,0.22)");
  g.addColorStop(1, "rgba(255,120,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, hr, 0, Math.PI * 2); ctx.fill();
  ctx.scale(sx * pulse, sy * pulse);
  ctx.fillStyle = rgba(CORE_COL(f), 1);
  ctx.shadowColor = "rgba(255,190,60,0.9)";
  ctx.shadowBlur = 3 * view.k;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// sparks sucked into the core while it charges
const SUCK = [0, 1, 2, 3, 4, 5, 6].map(i => ({
  ang: -Math.PI / 2 + i * (Math.PI * 2 / 7) + 0.35,
  t0: 50.5 + (i * 3) % 7 * 0.9,
  col: i % 2 ? AMBER : YELLOW,
}));
function drawSuck(ctx, f) {
  const [cx, cy] = CORE_POS(Math.min(f, 61));
  for (const s of SUCK) {
    const t = (f - s.t0) / 6.5;
    if (t < 0 || t > 1) continue;
    const head = lerp(24, 6, easeInOut(t)), tail = head + lerp(2, 6, Math.sin(t * Math.PI));
    const c = Math.cos(s.ang), sn = Math.sin(s.ang);
    capsule(ctx, cx + c * head, cy + sn * head, cx + c * tail, cy + sn * tail, 1.7, s.col, Math.min(1, t * 4, (1 - t) * 4));
  }
}

// burst: flash, shockwave ring, chunky rays, confetti sparks
const RAYS = [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({
  ang: -Math.PI / 2 + Math.PI / 8 + i * Math.PI / 4,
  long: i % 2 === 0,
}));
const SPARKS = [
  [-80, 2.3, 3.2, YELLOW], [-40, 1.9, 2.4, HOT], [-5, 2.1, 3.0, AMBER], [30, 1.7, 2.2, YELLOW],
  [70, 1.6, 2.6, HOT], [110, 1.8, 2.8, AMBER], [150, 2.0, 2.4, YELLOW], [190, 2.2, 3.2, HOT],
  [225, 1.7, 2.2, AMBER], [255, 2.4, 2.8, YELLOW], [-120, 2.0, 2.6, ORANGE], [-150, 1.6, 2.0, AMBER],
].map(([deg, v, d, col], i) => ({ ang: deg * Math.PI / 180, v, d, col, life: 20 + (i * 7) % 9 }));
function drawBurst(ctx, f, front) {
  const t = f - BURST;
  if (t < 0 || t > 32) return;
  const [cx, cy] = [0.5, 3.5];
  if (!front) {
    // soft flash
    if (t < 7) {
      const R = 10 + 12 * easeOut(t / 7), a = 0.6 * (1 - clamp(t / 7));
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      g.addColorStop(0, `rgba(255,246,220,${a})`);
      g.addColorStop(0.45, `rgba(255,200,0,${a * 0.55})`);
      g.addColorStop(1, "rgba(255,150,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    }
    // shockwave ring
    if (t < 12) {
      const k = t / 12, R = 9 + 27 * easeOut(k), w = 3.2 * Math.pow(1 - k, 1.4);
      ctx.save();
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = rgba(mixC(YELLOW, AMBER, k), 1);
      ctx.lineWidth = w;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    // rays: head shoots out, tail chases it
    for (const r of RAYS) {
      const L = r.long ? 19 : 12, r0 = 15;
      const head = r0 + L * easeOut(t / 8), tail = r0 + L * easeOut((t - 2.5) / 8);
      if (tail >= head - 0.2) continue;
      const c = Math.cos(r.ang), sn = Math.sin(r.ang);
      capsule(ctx, cx + c * tail, cy + sn * tail, cx + c * head, cy + sn * head, r.long ? 3.2 : 2.4, r.long ? YELLOW : AMBER, 1);
    }
  }
  if (front) return;
  // confetti sparks (behind the flame, so they burst out from its edge) fly out, slow down, drift and twinkle out
  for (const s of SPARKS) {
    if (t > s.life) continue;
    const drag = 0.88, dist = s.v * (1 - Math.pow(drag, t)) / (1 - drag);
    const x = cx + Math.cos(s.ang) * (14 + dist);
    const y = cy + Math.sin(s.ang) * (14 + dist) + 0.012 * t * t;
    const fade = clamp((s.life - t) / 7);
    const d = s.d * (0.6 + 0.4 * fade) * Math.min(1, t / 1.5 + 0.3);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = rgba(s.col, 1);
    ctx.beginPath(); ctx.arc(x, y, d / 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// bouncy wobble after the pop, pivoting on the flame's base
function popWobble(f) {
  const t = f - (BURST + 1);
  if (t <= 0) return 0;
  return 0.11 * Math.sin(t * Math.PI * 2 / 14) * Math.exp(-t / 13);
}

function renderRelightBurst(ctx, f) {
  const g = f + POP_SHIFT;     // clock for the flame / gem / idle tracks
  RL.coal.draw(ctx, f);
  for (const p of RL.parts) p.draw(ctx, f);
  RL.burstAsh.draw(ctx, f);
  for (const p of RL.post) p.draw(ctx, g);
  drawSuck(ctx, f);
  drawBurst(ctx, f, false);
  const rot = popWobble(f);
  if (g >= 73.2 || g >= 71.5) {
    ctx.save();
    ctx.translate(0, 23); ctx.rotate(rot); ctx.translate(0, -23);
    if (g >= 73.2) { const [sx, sy, dy] = RL.flame(g); drawFlame(ctx, sx, sy, dy); }
    if (g >= 71.5) { const [s, a, sy] = RL.gem(g); drawGem(ctx, s, a, 0.6, 2, sy); }
    ctx.restore();
  }
  drawCore(ctx, f);
  drawBurst(ctx, f, true);
  if (g >= 74) drawIdle(ctx, g, RL.phase0, RL.minSpawn);
}


// original relight from the recording: white-hot point flashes into a four-point sparkle
function renderRelightStar(ctx, f) {
  RL.coal.draw(ctx, f);
  for (const p of RL.parts) p.draw(ctx, f);
  RL.starHot.draw(ctx, f);
  RL.starAsh.draw(ctx, f);
  for (const p of RL.post) p.draw(ctx, f);
  if (f >= 73.2) { const [sx, sy, dy] = RL.flame(f); drawFlame(ctx, sx, sy, dy); }
  if (f >= 71.5) { const [s, a, sy] = RL.gem(f); drawGem(ctx, s, a, 0.6, 2, sy); }
  if (f >= 51.5 && f <= 74) { const [R, x, y] = RL.star(f); drawStar(ctx, x, y, R); }
  if (f >= 74) drawIdle(ctx, f, RL.phase0, RL.minSpawn);
}

let relightStyle = "burst";
function renderRelight(ctx, f, style) {
  if ((style || relightStyle) === "star") renderRelightStar(ctx, f); else renderRelightBurst(ctx, f);
}

// ---------- embedding (the app's own; everything above is the file's) ----------
/* view.k: device pixels per flame unit, which drawGem and drawCore read for their glow */
const view = { k: 1 };
/* the frame the flame pops on: Burst's core lets go on BURST, Star's flame comes in under its sparkle on 73 */
const POP = relightStyle === "star" ? 73 : BURST;
/* the settled flame as a still (reduced motion): the idle cycle at phase 28 of its 60 frames, no ember in the air */
const STILL = relightStyle === "star" ? 152 : 152 - POP_SHIFT;

/* Plays the relight once on the canvas, then stays in the idle ember loop until stop().
   The canvas is the file's own view: 92 units square, the flame's centre 4 units under
   its middle, cleared to transparent rather than black. o.still draws the settled flame
   and nothing moves; o.onFrame(f) hears every frame drawn. Frames follow the clock, at
   most 6 a paint, as in the file. The loop ends by itself if the canvas leaves the page. */
function play(canvas, o) {
  o = o || {};
  const ctx = canvas && canvas.getContext && canvas.getContext("2d");
  if (!ctx) return null;
  let raf = 0, frame = 0, last = 0, cw = -1, ch = -1, on = true;
  const draw = f => {
    if (canvas.clientWidth !== cw || canvas.clientHeight !== ch) {
      cw = canvas.clientWidth; ch = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      canvas.width = Math.max(1, Math.round(cw * dpr));
      canvas.height = Math.max(1, Math.round(ch * dpr));
    }
    const k = Math.min(canvas.width, canvas.height) / 92;
    view.k = k;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(k, 0, 0, k, canvas.width / 2, canvas.height / 2 + 4 * k);
    ctx.globalAlpha = 1;
    renderRelight(ctx, f);
  };
  const stop = () => { on = false; cancelAnimationFrame(raf); };
  if (o.still) { draw(STILL); return { stop }; }
  const tick = now => {
    if (!on) return;
    if (!canvas.isConnected) { stop(); return; }
    frame += Math.max(0, Math.min(0.1, (now - last) / 1000)) * 60;
    last = now;
    draw(frame);
    if (o.onFrame) o.onFrame(frame);
    raf = requestAnimationFrame(tick);
  };
  last = performance.now();
  draw(0);
  raf = requestAnimationFrame(tick);
  return { stop };
}

window.STREAKFLAME = { play, POP };
})();
