#!/usr/bin/env node
/* Packages the welcome page's type into one stylesheet: Thmanyah Sans at 400, 500, 700 and 900, each woff2 carried
   inside assets/landing/type.css as it came from thmanyah (its bytes untouched, its name and notices kept), so the site
   publishes no font file of its own. Thmanyah's licence lets a website embed the font only "as part of a compiled,
   packaged, or obfuscated product"; the owner chose to ship it this way on 2026-12-15 and took the remaining risk on
   themselves («just deploy it now and i will take the risk»).

   The font files stay on this machine in assets/landing/fonts/ (git-ignored). Run after replacing them:
     node tools/landing/type_css.js            writes type.css and home.html's ?v=
     node tools/landing/type_css.js --check    fails when either is stale */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..", ".."), DIR = path.join(ROOT, "assets", "landing");
const OUT = path.join(DIR, "type.css"), PAGE = path.join(ROOT, "home.html");
const FACES = [["Regular", 400], ["Medium", 500], ["Bold", 700], ["Black", 900]];
const check = process.argv.includes("--check");

let css = "/* Thmanyah Sans, © thmanyah Publishing and Distribution (https://thmanyah.com, ask@thmanyah.com), embedded in\n" +
  "   learnqudrati.com's welcome page. The font is not licensed for reuse from this file; download it from thmanyah. */\n";
for (const [name, w] of FACES) {
  const f = path.join(DIR, "fonts", "thmanyahsans-" + name + ".woff2");
  if (!fs.existsSync(f)) { console.error("missing " + path.relative(ROOT, f) + " (the fonts are kept off git)"); process.exit(check ? 0 : 1); }
  css += "@font-face{font-family:'Thmanyah Sans';font-style:normal;font-weight:" + w +
    ";font-display:swap;src:url(data:font/woff2;base64," + fs.readFileSync(f).toString("base64") + ") format('woff2')}\n";
}
const v = crypto.createHash("sha256").update(css).digest("hex").slice(0, 8);
const page = fs.readFileSync(PAGE, "utf8"), next = page.replace(/type\.css\?v=[0-9a-f]+/g, "type.css?v=" + v);
if (!/type\.css\?v=/.test(page)) { console.error("home.html does not load type.css"); process.exit(1); }
const stale = (fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "") !== css || next !== page;
if (check) { console.log(stale ? "type.css or its ?v= is stale: run node tools/landing/type_css.js" : "type.css is current"); process.exit(stale ? 1 : 0); }
fs.writeFileSync(OUT, css);
fs.writeFileSync(PAGE, next);
console.log("type.css " + (css.length / 1024).toFixed(0) + " KB, v=" + v);
