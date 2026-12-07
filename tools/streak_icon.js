/* node tools/streak_icon.js: writes assets/icons/streak.svg, the streak flame every screen draws as an icon (the top bar,
   the stats card, «فهيم يتحدّاك»…), from js/streak-flame.js's own FLAME and GEM, its colours and its gem's glow, the canvas
   arcTo corners turned into SVG arcs, so the icon is the settled flame of the streak screen exactly. Run it again
   whenever the flame's shape or colours change; never hand-edit the SVG. */
const fs = require("fs");
const path_ = require("path"), ROOT = path_.join(__dirname, "..");
const src = fs.readFileSync(process.argv[2] || path_.join(ROOT, "js/streak-flame.js"), "utf8");
const grab = name => { const a = src.indexOf("const " + name + " = "), b = src.indexOf("];", a); return eval(src.slice(src.indexOf("[", a), b + 1).split("\n").map(l => l.split("//")[0]).join("\n")); };
const FLAME = grab("FLAME"), GEM = grab("GEM");
const col = n => src.match(new RegExp("const " + n + ' = "(#[0-9a-f]+)"'))[1];
const f = x => +x.toFixed(3);
function path(pts) {
  const n = pts.length, a = pts[n - 1], b = pts[0];
  let d = `M${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2)}`, samples = [];
  for (let i = 0; i < n; i++) {
    const A = pts[(i - 1 + n) % n], P = pts[i], B = pts[(i + 1) % n], r = P[2];
    const u1 = [A[0] - P[0], A[1] - P[1]], u2 = [B[0] - P[0], B[1] - P[1]];
    const l1 = Math.hypot(...u1), l2 = Math.hypot(...u2);
    u1[0] /= l1; u1[1] /= l1; u2[0] /= l2; u2[1] /= l2;
    const th = Math.acos(u1[0] * u2[0] + u1[1] * u2[1]), t = r / Math.tan(th / 2);
    const T1 = [P[0] + u1[0] * t, P[1] + u1[1] * t], T2 = [P[0] + u2[0] * t, P[1] + u2[1] * t];
    const cross = (P[0] - A[0]) * (B[1] - P[1]) - (P[1] - A[1]) * (B[0] - P[0]);
    d += ` L${f(T1[0])} ${f(T1[1])} A${r} ${r} 0 0 ${cross > 0 ? 1 : 0} ${f(T2[0])} ${f(T2[1])}`;
    /* the arc's points, for the tight box */
    const bis = [u1[0] + u2[0], u1[1] + u2[1]], bl = Math.hypot(...bis), h = r / Math.sin(th / 2);
    const C = [P[0] + bis[0] / bl * h, P[1] + bis[1] / bl * h];
    let a1 = Math.atan2(T1[1] - C[1], T1[0] - C[0]), a2 = Math.atan2(T2[1] - C[1], T2[0] - C[0]);
    let da = a2 - a1; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    for (let k = 0; k <= 40; k++) samples.push([C[0] + r * Math.cos(a1 + da * k / 40), C[1] + r * Math.sin(a1 + da * k / 40)]);
  }
  return { d: d + " Z", samples };
}
const F = path(FLAME), G = path(GEM);
const xs = F.samples.map(p => p[0]), ys = F.samples.map(p => p[1]);
const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
const vb = [f(x0), f(y0), f(x1 - x0), f(y1 - y0)];
const svg = `<svg width="${f(x1 - x0)}" height="${f(y1 - y0)}" viewBox="${vb.join(" ")}" fill="none" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="sfBody" x1="0" y1="1" x2="0" y2="23" gradientUnits="userSpaceOnUse"><stop stop-color="${col("FLAME_TOP")}"/><stop offset="1" stop-color="${col("FLAME_BOTTOM")}"/></linearGradient>
<filter id="sfGlow" x="-60%" y="-60%" width="220%" height="220%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="1.1" result="b"/><feFlood flood-color="rgb(255,178,120)" flood-opacity=".95"/><feComposite operator="in" in2="b"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<path d="${F.d}" fill="url(#sfBody)"/>
<path d="${G.d}" fill="${col("CORE")}" filter="url(#sfGlow)"/>
</svg>
`;
fs.writeFileSync(process.argv[3] || path_.join(ROOT, "assets/icons/streak.svg"), svg);
console.log("viewBox", vb.join(" "), "aspect", (x1 - x0) / (y1 - y0));
