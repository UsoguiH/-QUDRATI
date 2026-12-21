// The welcome page's 3D phones, step 2 of 2: node phone3d-enc.js <outdir of phone3d.js> -> assets/landing/phone-<n>.webp
// (cropped, alpha under 8 cut to 0 so no faint box shows over the ribbon, 760 wide, Chrome's own WebP encoder)
const path = require("path"), fs = require("fs");
const { chromium } = require(process.env.PW || "playwright-core");   // playwright-core lives outside the repo (no npm here): PW=<its folder>
(async () => {
  const br = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" });
  const pg = await br.newPage();
  for (const n of ["lessons", "league", "tricks", "mock"]) {
    const src = "data:image/png;base64," + fs.readFileSync(path.join(process.argv[2], n + ".png")).toString("base64");
    const out = await pg.evaluate(async (src) => {
      const im = new Image(); im.src = src; await im.decode();
      const cx = 159, cy = 378, cw = 1188, ch = 1488, W = 760, H = Math.round(ch * W / cw);
      const a = document.createElement("canvas"); a.width = cw; a.height = ch;
      const x = a.getContext("2d"); x.drawImage(im, -cx, -cy);
      const d = x.getImageData(0, 0, cw, ch), p = d.data;
      for (let i = 3; i < p.length; i += 4) if (p[i] < 8) { p[i] = 0; p[i - 1] = p[i - 2] = p[i - 3] = 0; }
      x.putImageData(d, 0, 0);
      const b = document.createElement("canvas"); b.width = W; b.height = H;
      const y = b.getContext("2d"); y.imageSmoothingQuality = "high"; y.drawImage(a, 0, 0, W, H);
      const e = y.getImageData(0, 0, W, H).data; let faint = 0;
      for (let i = 3; i < e.length; i += 4) if (e[i] > 0 && e[i] < 8) faint++;
      return { url: b.toDataURL("image/webp", 0.86), W, H, faint, corner: Array.from(y.getImageData(4, 4, 1, 1).data).join(",") };
    }, src);
    fs.writeFileSync(path.join(__dirname, "..", "..", "assets", "landing", "phone-" + n + ".webp"), Buffer.from(out.url.split(",")[1], "base64"));
    console.log(n, out.W + "x" + out.H, "faint px", out.faint, "corner", out.corner);
  }
  await br.close();
})();
