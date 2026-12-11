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
const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>منشورات القوانين — قدراتي</title>
<style>body{font:15px/1.7 system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#3c3c3c}
h1{font-size:22px}.p{border:2px solid #e5e5e5;border-radius:14px;padding:12px 14px;margin:14px 0}
.p h2{font-size:16px;margin:0 0 6px}.p pre{white-space:pre-wrap;font:inherit;margin:0 0 8px;background:#f7f7f7;padding:10px;border-radius:10px}
button{font:inherit;border:0;border-radius:10px;background:#1cb0f6;color:#fff;padding:6px 14px;cursor:pointer}.n{color:#777;font-size:13px}</style></head>
<body><h1>منشورات القوانين (${posts.length})</h1>
<p class="n">لكل صفحة قانون منشور جاهز: انسخه إلى حسابك في إكس أو قناتك في تيليجرام أو وصف مقطع تيك توك. انشر بضعة في الأسبوع على حساباتك أنت، لا ردوداً في تغريدات الآخرين. المنشورات التي تذكر اسم القانون تظهر في بحث قوقل نفسه.</p>
${posts.map(p => `<div class="p"><h2>${esc(p.name)} <span class="n">${esc(p.unit)}</span></h2><pre>${esc(p.text)}</pre><button onclick="navigator.clipboard.writeText(this.previousElementSibling.textContent);this.textContent='نُسخ'">انسخ</button></div>`).join("\n")}
</body></html>
`;
fs.writeFileSync(path.join(ROOT, "tools", "seo-posts.html"), html);
console.log(`wrote tools/seo-posts.html: ${posts.length} posts`);
