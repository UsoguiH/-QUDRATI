// Writes tools/loader-mm/welcome.html: home.html with its loader block replaced by src/ld3.html, as a noindex preview
// that also takes ?speed=0.25 (the lab plays it at a quarter and a tenth). `node tools/loader-mm/build.js --home`
// puts the block into home.html itself (only when the owner says «deploy»).
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const home = fs.readFileSync(path.join(root, 'home.html'), 'utf8');
const block = fs.readFileSync(path.join(__dirname, 'src', 'ld3.html'), 'utf8').replace(/\r\n/g, '\n').replace(/\n$/, '');
const a = home.indexOf('<!-- loader:start'), b = home.indexOf('<!-- loader:end -->');
if (a < 0 || b < a) throw new Error('loader block not found in home.html');
const page = home.slice(0, a) + block + home.slice(b + '<!-- loader:end -->'.length);
if (process.argv.includes('--home')) {
  fs.writeFileSync(path.join(root, 'home.html'), page);
  console.log('home.html: loader block replaced');
} else {
  let out = page.replace(/<meta name="robots" content="[^"]*">/, '<meta name="robots" content="noindex, nofollow">');
  if (out === page) throw new Error('robots meta not found');
  out = out.replace('<meta charset="UTF-8">', '<meta charset="UTF-8">\n<script>(function(){var q=new URLSearchParams(location.search);window.qdLdSpeed=+q.get("speed")||1;window.qdLdDbg=q.has("dbg")})()</script>');
  fs.writeFileSync(path.join(__dirname, 'welcome.html'), out);
  console.log('tools/loader-mm/welcome.html written', out.length, 'bytes');
}
