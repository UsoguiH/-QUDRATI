#!/usr/bin/env node
/* Writes tools/seo-posts.html: for each rule page (/qudrat/rules/<slug>.html), a short post the
   owner can copy to X, Telegram or a TikTok caption: the rule's name, its formula, one worked
   example and the page's link. On Google Saudi, about a third of the top ten for «قانون … قدرات»
   searches are posts on X, TikTok, YouTube and public Telegram channels (the study of
   2026-12-11), so a post that names the rule and links its page can rank on its own and send
   readers to the page. The owner posts them on accounts they own, a few a week; never as
   replies in other people's threads. Zero dependencies. usage: node tools/seo/posts.js */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const G = require(path.join(ROOT, "tools", "build_lesson_pages.js"));
const PAGES = require(path.join(ROOT, "tools", "rule_pages.js"));
const M = G.buildModel();
const rules = new Map(M.all.flatMap(l => l.rules.map(r => [r.key, { l, r }])));
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const plain = s => G.plain(String(s)).replace(/\^/g, "");
const posts = Object.entries(PAGES).map(([slug, p]) => {
  const { l, r } = rules.get(p.key);
  const name = p.h1.replace(/ في القدرات$/, "");
  const formula = plain(p.formula || r.formula);
  const sol = p.example2.sol;
  const text = [
    `${name} في القدرات كمي:`,
    formula,
    "",
    `مثال: ${plain(p.example2.q)}`,
    `الحل: ${plain(sol[sol.length - 1])}`,
    "",
    "الشرح كامل مع الخطوات والخطأ الشائع وسؤال تجرّبه:",
    `https://learnqudrati.com/qudrat/rules/${slug}.html`,
    "",
    "#قدرات #قدرات_كمي #اختبار_القدرات",
  ].join("\n");
  return { slug, unit: l.unitTitle, name, text };
});
/* the foundation page and its PDF first (2026-12-24, the owner's first search target, notes/seo.md) */
{
  const n = x => String(x).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  posts.unshift({ slug: "tasis", unit: "الخطة", name: "تأسيس القدرات كمي من الصفر", text: [
    "تأسيس القدرات كمي من الصفر — مجاناً:",
    `اختبار قصير يكشف مستواك، ثم ${n(M.totals.lessons)} درساً في خمس مراحل، وخطة ٣٠ يوماً، وجداول التأسيس.`,
    "",
    "الخطة كاملة بروابطها:",
    "https://learnqudrati.com/qudrat/tasis.html",
    "",
    "ملف PDF للطباعة:",
    "https://learnqudrati.com/qudrat/tasis.pdf",
    "",
    "#قدرات #تأسيس_قدرات #قدرات_كمي #اختبار_القدرات",
  ].join("\n") });
}
/* the six short videos of tools/geo.html and the foundation page's (2026-12-25) (tools/geo/shorts/<id>.mp4, recorded with learnqudrati.com
   on 2026-12-02), each with a title and a description linking the page that answers it best.
   The mp4s are not in git: `--shorts <dir>` names the folder they are in (default tools/geo/shorts) */
const ai = process.argv.indexOf("--shorts");
const SHORTS = ai > 0 ? process.argv[ai + 1] : path.join(ROOT, "tools", "geo", "shorts");
const TAGS = "#قدرات #قدرات_كمي #القدرات_العامة #قياس";
const SITE = "https://learnqudrati.com";
const VIDEOS = [
  ["tasis", "تأسيس القدرات كمي من الصفر مجاناً — خطة ٣٠ يوماً", "خمس مراحل بالترتيب: الحساب، ثم النسبة والتناسب، ثم الجبر، ثم الهندسة، ثم العدّ والإحصاء. الخطة كاملة مع اختبار يكشف مستواك وملزمة PDF مجاناً في قدراتي:", "/qudrat/tasis.html"],
  ["square", "مساحة المربع بالقطر في أقل من نصف دقيقة — قدرات كمي", "أعطاك قطر المربع وطلب المساحة؟ المساحة = القطر × القطر ÷ ٢. القانون وأسئلته المحلولة مجاناً في قدراتي:", "/qudrat/rules/square-area-diagonal.html"],
  ["circle", "محيط الدائرة ومساحتها بدون لخبطة — قدرات كمي", "المحيط = ٢ × ط × نصف القطر، والمساحة = ط × نصف القطر × نصف القطر. كل قوانين الدائرة بأمثلتها مجاناً في قدراتي:", "/qudrat/circle.html"],
  ["speed", "مثلث فَزَع: السرعة والمسافة والزمن — قدرات كمي", "غطِّ المطلوب بإصبعك فيظهر لك القانون. السرعة والمسافة والزمن بأسئلتها المحلولة مجاناً في قدراتي:", "/qudrat/rules/distance-speed-time.html"],
  ["squares", "مربع ١٠٥ ناقص مربع ٩٥ بدون ورقة — قدرات كمي", "فرق المربعين = الفرق × المجموع. القانون وأسئلته المحلولة مجاناً في قدراتي:", "/qudrat/rules/difference-of-squares.html"],
  ["powers", "الأسس المشهورة اللي لازم تحفظها — قدرات كمي", "٦٤ = ٢ أس ٦ = ٤ أس ٣ = ٨ أس ٢، و ٨١ = ٣ أس ٤ = ٩ أس ٢. جدول الأسس كاملاً مجاناً في قدراتي:", "/qudrat/rules/powers-table.html"],
  ["proportion", "التناسب الطردي في أقل من نصف دقيقة — قدرات كمي", "اضرب قطرياً واقسم على العدد الثالث. التناسب الطردي والعكسي بأسئلته المحلولة مجاناً في قدراتي:", "/qudrat/rules/direct-proportion.html"],
].map(([id, title, say, page]) => {
  const file = path.join(SHORTS, id + ".mp4");
  if (!PAGES[page.replace(/^\/qudrat\/rules\/|\.html$/g, "")] && !fs.existsSync(path.join(ROOT, page.slice(1)))) throw new Error("no page " + page);
  return { id, title, desc: `${say} ${SITE}${page}\n${TAGS}`, file, src: "file:///" + file.replace(/\\/g, "/").split("/").map(encodeURIComponent).join("/").replace(/^([A-Za-z])%3A/, "$1:") };
});
const ar = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const copyBtn = (label, sel) => `<button onclick="navigator.clipboard.writeText(this.closest('.p').querySelector('${sel}').textContent);this.textContent='نُسخ'">${label}</button>`;
const WHERE = [
  ["يوتيوب شورتس — ابدأ به", "ارفع المقاطع السبعة من studio.youtube.com ← «إنشاء» ← «تحميل فيديوهات». العنوان في خانة العنوان والوصف في خانة الوصف، والمقطع العمودي يصير «شورتس» وحده. يوتيوب مصدر في ست من سبع إجابات ذكاء اصطناعي لبحث القوانين، وقوقل يعرض مقاطعه في النتائج."],
  ["قائمة تشغيل «تأسيس القدرات»", "بعد الرفع: studio.youtube.com ← «المحتوى» ← «قوائم التشغيل» ← «قائمة تشغيل جديدة» باسم «تأسيس القدرات كمي من الصفر»، عامة، ووصفها رابط learnqudrati.com/qudrat/tasis.html. حط فيها المقاطع السبعة، أولها مقطع التأسيس. قائمة تشغيل يوتيوب في المركز الرابع لبحث «تأسيس القدرات» اليوم."],
  ["تيك توك", "نفس المقطع، والوصف في خانة الوصف، واختر صوتاً من التطبيق لأن المقاطع صامتة. الرابط هناك لا يُضغط، لكن «قدراتي» وعنوان الموقع يُقرآن ويُبحث عنهما."],
  ["إنستقرام ريلز", "نفس المقطع والوصف، وضع learnqudrati.com في البايو لأن الروابط في الوصف لا تُضغط."],
  ["إكس", "المقطع مع وصفه، ثم منشورات القوانين تحت، اثنان أو ثلاثة في الأسبوع."],
  ["قناة تيليجرام عامة", "أنشئ قناة عامة باسم «قدراتي» وانشر فيها منشورات القوانين. قوقل يقرأ القنوات العامة من صفحتها t.me/s/اسم-القناة."],
  ["سكريبد", `ارفع ملف «قوانين القدرات كمي» (نزّله من ${SITE}/qudrat/laws.pdf) من scribd.com ← «Upload»، بعنوان «قوانين القدرات كمي PDF — قدراتي» ورابط الموقع في الوصف.`],
  ["ملف التأسيس", `ارفع ${SITE}/qudrat/tasis.pdf إلى سكريبد وأرسله في قروبات التيليجرام بعنوان «تأسيس القدرات كمي PDF — خطة ٣٠ يوماً — قدراتي»، ورابط ${SITE}/qudrat/tasis.html في الوصف. هو أول ما يبحثه الطالب تحت «تأسيس القدرات».`],
];
const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>منشورات القوانين — قدراتي</title>
<style>body{font:15px/1.7 system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#3c3c3c}
h1{font-size:22px}.p{border:2px solid #e5e5e5;border-radius:14px;padding:12px 14px;margin:14px 0}
.p h2{font-size:16px;margin:0 0 6px}.p pre{white-space:pre-wrap;font:inherit;margin:0 0 8px;background:#f7f7f7;padding:10px;border-radius:10px}
button{font:inherit;border:0;border-radius:10px;background:#1cb0f6;color:#fff;padding:6px 14px;cursor:pointer;margin-left:6px}.n{color:#777;font-size:13px}
ol{list-style:arabic-indic}ol li{margin:6px 0}.v{display:flex;gap:14px;align-items:flex-start}.v video{width:150px;border-radius:12px;background:#000;flex:none}.v>div{flex:1;min-width:0}
.path{direction:ltr;text-align:left;font:12px/1.5 ui-monospace,monospace;color:#777;word-break:break-all;margin:6px 0 0}</style></head>
<body><h1>وين تنشر</h1>
<p class="n">حساب واحد باسم «قدراتي» في كل منصة، ورابط learnqudrati.com في البايو. مقطع كل يوم أو يومين أفضل من الستة دفعة واحدة. لا تشترِ متابعين ولا تحط الرابط ردوداً في تغريدات الآخرين.</p>
<ol>${WHERE.map(([k, v]) => `<li><b>${esc(k)}</b>: ${esc(v)}</li>`).join("")}</ol>
<h1>المقاطع (${ar(VIDEOS.length)})</h1>
<p class="n">لكل مقطع عنوان ووصف فيه رابط صفحته. العنوان ليوتيوب، والوصف ليوتيوب وتيك توك وإنستقرام وإكس.</p>
${VIDEOS.map(v => `<div class="p v"><video controls preload="metadata" playsinline poster="${v.src.replace(/\.mp4$/, ".jpg")}" src="${v.src}"></video><div><h2 class="t">${esc(v.title)}</h2><pre class="d">${esc(v.desc)}</pre>${copyBtn("انسخ العنوان", ".t")}${copyBtn("انسخ الوصف", ".d")}<p class="path">${esc(v.file)}</p></div></div>`).join("\n")}
<h1>منشورات القوانين (${ar(posts.length)})</h1>
<p class="n">لكل صفحة قانون منشور جاهز: انسخه إلى حسابك في إكس أو قناتك في تيليجرام أو وصف مقطع تيك توك. انشر بضعة في الأسبوع على حساباتك أنت، لا ردوداً في تغريدات الآخرين. المنشورات التي تذكر اسم القانون تظهر في بحث قوقل نفسه.</p>
${posts.map(p => `<div class="p"><h2>${esc(p.name)} <span class="n">${esc(p.unit)}</span></h2><pre>${esc(p.text)}</pre><button onclick="navigator.clipboard.writeText(this.previousElementSibling.textContent);this.textContent='نُسخ'">انسخ</button></div>`).join("\n")}
</body></html>
`;
fs.writeFileSync(path.join(ROOT, "tools", "seo-posts.html"), html);
console.log(`wrote tools/seo-posts.html: ${posts.length} posts`);
