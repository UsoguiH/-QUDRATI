// The welcome page's 3D phones (assets/landing/phone-*.webp), step 1 of 2: renders tools/landing/phone3d.html in Chrome
// and writes one transparent PNG per screenshot. Made on 2026-12-15 with:
//   node phone3d.js OUT 1400 2000 0.608 -0.42 -0.3 -0.44 1 lessons=lessons.webp league=league.webp
//   node phone3d.js OUT 1400 2000 0.608 -0.42 0.3 0.44 1 tricks=tricks.webp mock=mock.webp
// then node phone3d-enc.js OUT. The model and three.js come from the نسبي site's folder ($NASABI)
// usage: node phone3d.js <outdir> <w> <h> <fill> <rx> <ry> <rz> <flip> name=screen.webp ...
const path = require("path"), fs = require("fs"), http = require("http");
const { chromium } = require(process.env.PW || "playwright-core");   // playwright-core lives outside the repo (no npm here): PW=<its folder>
const NAS = process.env.NASABI || "F:/Claude ( New Start )/تجارب - Compenets/نسبي/nasabi-site/src";
const LAND = path.join(__dirname, "..", "..", "assets", "landing");
const [OUT, W, H, FILL, RX, RY, RZ, FLIP, ...jobs] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const MIME = { ".js": "text/javascript", ".html": "text/html", ".glb": "model/gltf-binary", ".webp": "image/webp", ".png": "image/png" };
const map = u => {
  if (u.startsWith("/three/")) return path.join(NAS, "node_modules", "three", u.slice(7));
  if (u.startsWith("/m/")) return path.join(NAS, "models", u.slice(3));
  if (u.startsWith("/s/")) return path.join(LAND, u.slice(3));
  return path.join(__dirname, u);
};
const srv = http.createServer((q, s) => {
  const f = map(decodeURIComponent(q.url.split("?")[0]));
  if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(s);
}).listen(0, async () => {
  const br = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const pg = await br.newPage();
  pg.on("console", m => { if (m.type() === "error") console.log("page:", m.text()); });
  pg.on("pageerror", e => console.log("pageerror:", e.message));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/phone3d.html`);
  await pg.waitForFunction(() => window.ready);
  console.log(JSON.stringify(await pg.evaluate(([w, h]) => window.setup(w, h), [+W, +H])));
  for (const j of jobs) {
    const [name, img] = j.split("=");
    const url = await pg.evaluate(([i, r, f, fl]) => window.shoot(i, r, f, fl), ["/s/" + img, { x: +RX, y: +RY, z: +RZ }, +FILL, FLIP === "1"]);
    fs.writeFileSync(path.join(OUT, name + ".png"), Buffer.from(url.split(",")[1], "base64"));
    console.log("wrote " + name);
  }
  await br.close(); srv.close();
});
