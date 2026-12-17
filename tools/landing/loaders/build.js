// Writes the loading-screen versions of the welcome page (2026-12-16, the user: «we want splash screen or loading
// screen create three amazing versions»): welcome-ld1.html and welcome-ld2.html at the root, each home.html with one
// loader from this folder (ld1.html, ld2.html) put in, and the hero told to wait for it. The loaders draw the logo
// from home.html's own title mark, so they always match it. The third, two26.studio's, was turned down on
// 2026-12-17 («this one not») and is in git history.
//   node tools/landing/loaders/build.js
// Lab pages: noindex, never linked, not for main until the user picks one. The same two are also written on the
// contour-lines hero, from welcome-lines.html, as welcome-ld1-lines.html and welcome-ld2-lines.html (2026-12-17, the
// user: «Faint contour lines show them in this»).
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..", "..");
const home = fs.readFileSync(path.join(ROOT, "home.html"), "utf8");

function once(s, a, b, what) {
  const n = s.split(a).length - 1;
  if (n !== 1) throw new Error(what + ": found " + n + " times");
  return s.replace(a, b);
}

// the title's mark: its letters (one path of five pieces) and its six diamonds
const mark = home.match(/<svg class="hmark"[^>]*>([\s\S]*?)<\/svg>/)[1];
const letters = mark.match(/<path class="l"[^>]*\sd="([^"]+)"/)[1];
const dots = mark.match(/<g class="qd [gob]" style="--q:\d"><path d="[^"]+"\/><\/g>/g);
if (!dots || dots.length !== 6) throw new Error("six diamonds expected");

// the letters' pieces, told apart by their boxes: قد (with the hole of the ق), ر, ا, تي
const subs = letters.split(/(?=M)/).map((s) => s.trim()).filter(Boolean).map((d) => {
  const n = d.match(/-?\d+(\.\d+)?/g).map(Number), xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1);
  return { d, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
});
if (subs.length !== 5) throw new Error("five pieces expected, found " + subs.length);
const by = (f) => subs.filter(f);
const ty = subs.reduce((a, b) => (b.x0 < a.x0 ? b : a));
const qd = subs.reduce((a, b) => (b.x1 - b.x0 > a.x1 - a.x0 && b !== ty ? b : a), subs.find((s) => s !== ty));
const hole = by((s) => s !== qd && s.x0 > qd.x0 && s.x1 <= qd.x1 && s.y0 >= qd.y0 && s.y1 <= qd.y1)[0];
const alef = by((s) => s !== qd && s !== ty && s !== hole && s.x1 - s.x0 < 200)[0];
const ra = by((s) => ![qd, ty, hole, alef].includes(s))[0];
if (!hole || !alef || !ra) throw new Error("could not tell the letters apart");
const G = { qd: qd.d + " " + hole.d, r: ra.d, a: alef.d, ty: ty.d };

const fill = (t) => t.replace(/\{\{LETTERS\}\}/g, letters).replace(/\{\{QD\}\}/g, G.qd).replace(/\{\{R\}\}/g, G.r).replace(/\{\{A\}\}/g, G.a).replace(/\{\{TY\}\}/g, G.ty).replace(/\{\{DOTS\}\}/g, dots.join(""));

const lines = fs.readFileSync(path.join(ROOT, "welcome-lines.html"), "utf8");
for (const [src, tag] of [[home, ""], [lines, "-lines"]]) for (const v of [1, 2]) {
  let s = src;
  s = once(s, '<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1">', '<meta name="robots" content="noindex, nofollow">', "robots");
  s = once(s, '<script>document.documentElement.classList.add("mmjs")</script>', '<script>document.documentElement.classList.add("mmjs");document.documentElement.classList.add("ld");window.qdHold=[];window.qdWarm=[];window.qdW=function(f){window.qdWarm?window.qdWarm.push(f):f()}</script>', "head flag");
  s = once(s, "<body>\n", "<body>\n" + fill(fs.readFileSync(path.join(__dirname, "ld" + v + ".html"), "utf8")) + "\n", "body");
  // the hero waits: the pictures' spring-up, the boy's video, the flame
  s = once(s, "function play(el) {\n", "function play(el) {\n    if (window.qdHold) { window.qdHold.push(function () { play(el); }); return; }\n", "reveal");
  s = once(s, "function go() { var p = v.play();", "function go() { if (window.qdHold) { if (!go.q) { go.q = 1; window.qdHold.push(function () { go.q = 0; go(); }); } return; } var p = v.play();", "boy");
  // the sky and the boy are WebGL: set up only once the loader has drawn its logo, while only transforms move
  s = once(s, "(function () {\n  var box = document.getElementById(\"heroBoyBox\")", "qdW(function () {\n  var box = document.getElementById(\"heroBoyBox\")", "boy warm");
  s = once(s, ".observe(box);\n})();", ".observe(box);\n});", "boy warm end");
  s = once(s, "(function () {\n  var sky = document.querySelector(\".sky\")", "qdW(function () {\n  var sky = document.querySelector(\".sky\")", "sky warm");
  { const a = s.indexOf("qdW(function () {\n  var sky"), b = s.indexOf("\n})();", a); if (a < 0 || b < 0) throw new Error("sky warm end"); s = s.slice(0, b) + "\n});" + s.slice(b + 6); }
  s = once(s, "(function () {\n  var sec = document.getElementById(\"ribbon\")", "qdW(function () {\n  var sec = document.getElementById(\"ribbon\")", "ribbon warm");
  s = once(s, "  addEventListener(\"resize\", soon);\n  draw();\n})();", "  addEventListener(\"resize\", soon);\n  draw();\n});", "ribbon warm end");
  // the page's font is switched on at the same moment: applying it lays the whole page out again
  {
    const m = s.match(/<link rel="stylesheet" href="([^"]+type\.css[^"]*)" media="print" onload="this\.media='all';qdFt\(\)">/);
    if (!m) throw new Error("font link");
    s = once(s, m[0], `<script>qdW(function(){var l=document.createElement("link");l.rel="stylesheet";l.href="${m[1]}";l.onload=l.onerror=function(){window.qdType=1;window.qdFt&&qdFt()};document.head.appendChild(l)})</script>`, "font warm");
  }
  s = once(s, " muted playsinline autoplay preload", " muted playsinline preload", "autoplay");
  s = once(s, 'window.addEventListener("load", function () {\n  /* the flame plays once', 'window.addEventListener("load", function () { (window.qdHold ? function (f) { window.qdHold.push(f); } : function (f) { f(); })(function () {\n  /* the flame plays once', "flame");
  s = once(s, "  });\n});\n</script>\n</body>", "  });\n}); });\n</script>\n</body>", "flame end");
  s = once(s, "</svg>:</span>", '</svg><span class="ldc">:</span></span>', "colon");
  fs.writeFileSync(path.join(ROOT, "welcome-ld" + v + tag + ".html"), s);
  console.log("wrote welcome-ld" + v + tag + ".html", s.length);
}
