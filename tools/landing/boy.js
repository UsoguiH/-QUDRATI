// The welcome page's hero video (assets/landing/hero-boy.mp4): renders the owner's boy's Rive file (RIV=<path to
// mascot-rig.riv, from his rig's build>) frame by frame through boy.html, with no Rive splash. Made on 2026-12-15 with
//   node boy.js FRAMES 14 30 1080 Splash
// then: ffmpeg -framerate 30 -i FRAMES/f%04d.png -filter_complex "color=white:s=1080x1080:r=30[bg];[bg][0]overlay=shortest=1,
//   crop=816:976:150:14,format=yuv420p" -c:v libx264 -preset veryslow -crf 23 -tune animation -movflags +faststart -an hero-boy.mp4
// (its idle loop repeats every 115 frames at 30fps, which home.html's script relies on)
// usage: node boy.js <outdir> <seconds> <fps> <size> [artboard]
const path = require("path"), fs = require("fs"), http = require("http");
const { chromium } = require(process.env.PW || "playwright-core");   // playwright-core lives outside the repo (no npm here): PW=<its folder>
const [OUT, SECS = "8", FPS = "30", SIZE = "1000", ART = "Splash"] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const DIR = __dirname;
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split("?")[0]), f = u === "/mascot-rig.riv" ? process.env.RIV || "" : path.join(DIR, u);
  if (!f || (u !== "/mascot-rig.riv" && !f.startsWith(DIR)) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { "Content-Type": f.endsWith(".html") ? "text/html" : "application/octet-stream" }); fs.createReadStream(f).pipe(s);
}).listen(0, async () => {
  const port = srv.address().port;
  const br = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" });
  const pg = await br.newPage();
  pg.on("console", m => console.log("page:", m.text()));
  await pg.goto(`http://127.0.0.1:${port}/boy.html`);
  const info = await pg.evaluate(([a, s]) => window.setup(a, s, s), [ART, +SIZE]);
  console.log(JSON.stringify(info));
  const fps = +FPS, n = Math.round(+SECS * fps), sub = 2;   // two sub-steps per frame
  for (let i = 0; i < n; i++) {
    const url = await pg.evaluate(([dt, k]) => window.step(dt, k), [i === 0 ? 0 : 1 / fps / sub, i === 0 ? 1 : sub]);
    fs.writeFileSync(path.join(OUT, `f${String(i).padStart(4, "0")}.png`), Buffer.from(url.split(",")[1], "base64"));
    const ch = await pg.evaluate(() => window.changes());
    if (ch.length) console.log(`frame ${i} (${(i / fps).toFixed(2)}s): ${ch.join(", ")}`);
  }
  await br.close(); srv.close();
  console.log(`wrote ${n} frames`);
});
