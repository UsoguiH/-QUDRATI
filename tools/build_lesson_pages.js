#!/usr/bin/env node
/* The content pages — one crawlable page per lesson, generated from the app's own data.

       node tools/build_lesson_pages.js           # writes every page below
       node tools/build_lesson_pages.js --check   # writes nothing; exits 1 if a page is out of date
       node tools/build_lesson_pages.js --images  # also redraws the pages' share images (needs Chrome)
       node tools/build_lesson_pages.js --help

   It writes:
     qudrat/<slug>.html       one page per lesson (26): every rule of the lesson under its own
                              heading — the ones taught in js/data/teach.js with their words,
                              figure, example and memory line, the others with their formula and
                              when to use them — the traps the cards name, the tables to memorise,
                              the tricks, three original questions from the bank with their
                              solutions, a visible FAQ on the rules students search for
     qudrat/index.html        the hub: every unit and lesson
     qudrat/laws.html         «قوانين القدرات كمي»: the rules students search for most, the official
                              domains beside our lessons, every rule of every lesson, an FAQ
     qudrat/top-laws.html     «أهم قوانين القدرات كمي»: the rules ranked by how many bank questions
                              use them (tools/question-rules.json tags each question), with
                              qudrat/top-laws.csv, the same counts as a file
     qudrat/comparisons.html  the comparison format, from the official guide, with solved examples
     qudrat-methods.html      «أسئلة قدرات كمي مع طريقة الحل»: each lesson's tricks and two solved
                              questions (tools/build_methods_page.js runs the same build)
     qudrat/img/<name>-16x9.png, -4x3.png, -1x1.png   with --images: each page's share image,
                              drawn from the page's own title and first rule; manifest.json keeps
                              what each was drawn from, so a normal build knows when one is stale

   Then run `node tools/build_sitemap.js`: it lists these pages in /sitemap.xml with their
   dateModified, and in llms.txt, llms-full.txt and the home's list of pages.

   Sources, read-only: js/data/{skills,numbers,ratios,geometry}.js (lessons, rules, questions),
   js/data/teach.js (the cards), js/data/teach-figures.js (the cards' figures),
   js/data/learn.js (the short lessons' titles and their fixed true / false traps),
   js/app.js (CMP_CHOICES, read as text), qudrat-mock-test.html (the questions it shows, read
   so this build never shows them again).

   What the pages say beyond the data is listed in two tables and checked: EX (worked examples
   for searched rules that have none, each recomputed by the build), EXCEPT (the case that
   changes a rule's answer, said beside it) and DATA_FIX (corrections of the data's own lines,
   which stop the build once the source is fixed). No Quiz markup: it matches no current
   Google feature (see where the JSON-LD is built).

   Every bank question shown is shown on one page only. Dates: a page keeps the
   datePublished / dateModified it already carries while its content is unchanged, and
   takes today's date as dateModified the day its content changes; the visible
   «آخر تحديث», the JSON-LD and the sitemap's lastmod are the same date.

   Each rule's anchor is a name, never its number in the curriculum: a slug from RULE_IDS for
   the rules students search for (#handshakes), else «r-» and six hex characters of a hash of
   the rule's name. A build that would drop an anchor the page already has stops, so a link
   from elsewhere never lands on a different rule; pass --allow-id-change once the change is
   meant.

   Run it after any change to the data, then commit the output. Never hand-edit the output. */
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { execFileSync, spawn } = require("child_process");

const ROOT = path.join(__dirname, "..");
const SITE = "https://learnqudrati.com";
const ORDER = ["skills", "numbers", "ratios", "geometry"];
const ARGS = process.argv.slice(2);
const FLAGS = ["--check", "--images", "--allow-id-change"];

/* ------------------------------------------------------------------ data */
function loadData() {
  global.window = global;
  /* fresh objects each time: applyFixes() edits them in memory, and a run may build twice */
  const load = f => { const p = path.join(ROOT, "js", "data", f); delete require.cache[require.resolve(p)]; require(p); };
  for (const k of ORDER) load(k + ".js");
  for (const f of ["teach.js", "teach-figures.js", "learn.js"]) load(f);
  const app = fs.readFileSync(path.join(ROOT, "js", "app.js"), "utf8");
  const m = app.match(/const CMP_CHOICES = (\[[^\]]*\]);/);
  if (!m) throw new Error("CMP_CHOICES not found in js/app.js");
  /* the mock-test page shows some bank questions of its own; never show them twice */
  let mockIds = [];
  try { mockIds = [...fs.readFileSync(path.join(ROOT, "qudrat-mock-test.html"), "utf8").matchAll(/id="q-([a-z0-9-]+)"/g)].map(x => x[1]); } catch {}
  return { BANK: global.QBANK, TEACH: global.QTEACH, FIG: global.QTEACH_FIG || {}, LEARN: global.QLEARN || {}, CMP: JSON.parse(m[1]), mockIds };
}

/* Each lesson's page: a stable URL slug, the topic as students search it (the keyword study
   of 2026-10-31: autocomplete has «الاحصاء قدرات», «قانون الربح قدرات», «قابلية القسمة», not
   the book's chapter titles), the short topic, the official domain it belongs to (the guide,
   p. 6) and `faq`: the rules students search for, each [rule name as in the data, the
   question as it is searched, its anchor]. The first is the lesson's headline: the lead
   sentence and the description open on it. A new lesson in the data with no row here stops
   the build. Never change a slug or an anchor once it is published. */
const META = {
  bigsum:     { slug: "big-numbers", d: "حساب", h: "جمع وطرح وضرب الأعداد الكبيرة في القدرات", t: "جمع الأعداد الكبيرة وضربها",
    faq: [["جمع الأعداد المتتالية من ١ إلى س", "ما قانون جمع الأعداد من ١ إلى ن في القدرات؟", "sum-1-to-n"],
          ["ترتيب العمليات الحسابية", "ما ترتيب العمليات الحسابية في القدرات؟", "order-of-operations"],
          ["جمع الأعداد الفردية ابتداءً من ١", "ما قانون مجموع الأعداد الفردية في القدرات؟", "sum-of-odds"]] },
  keylaws:    { slug: "key-laws", d: "حساب", h: "قوانين هامة في القدرات: المصافحات والمباريات وزاوية الساعة", t: "العد والمصافحات وزاوية الساعة",
    faq: [["عدد المصافحات", "ما قانون عدد المصافحات في القدرات؟", "handshakes"],
          ["الزاوية بين عقربَي الساعة", "كيف أحسب الزاوية بين عقربي الساعة في القدرات؟", "clock-angle"],
          ["عدد المباريات", "ما قانون عدد المباريات في القدرات؟", "matches"],
          ["زمن العمل المشترك", "ما قانون العمل المشترك في القدرات؟", "joint-work"],
          ["عدد الأعداد المحصورة بين س و ص", "ما قانون الأعداد المحصورة بين عددين في القدرات؟", "numbers-between"],
          ["عدد المربعات في شكل", "كيف أعرف كم عدد المربعات في الشكل في القدرات؟", "count-squares"],
          ["عدد المستطيلات في شكل", "كيف أعرف كم عدد المستطيلات في الشكل في القدرات؟", "count-rectangles"]] },
  probstats:  { slug: "probability-statistics", d: "حساب", h: "الإحصاء والاحتمالات في القدرات", t: "الإحصاء والاحتمالات",
    faq: [["الاحتمال", "ما قانون الاحتمالات في القدرات؟", "probability"],
          ["مبدأ العد", "ما مبدأ العد في القدرات؟", "counting-principle"],
          ["التوافيق", "ما قانون التوافيق في القدرات؟", "combinations"]] },
  fastest:    { slug: "fastest-methods", d: "حساب وجبر", h: "أسرع طرق حل أسئلة القدرات الكمي", t: "تجربة الخيارات والتعويض",
    /* «متى تكون المعطيات غير كافية» is the comparisons page's query: the rule's card links there */
    open1: { name: "تجربة الخيارات", law: "طريقة تجربة الخيارات" },
    faq: [["تجربة الخيارات — النوع الأول", "كيف أحل سؤال القدرات بتجربة الخيارات؟", "try-the-choices"],
          ["استبدال المتغيرات بأرقام", "ما طريقة التعويض بالأرقام في القدرات؟", "plug-in-numbers"]] },
  cycles:     { slug: "patterns-cycles", d: "حساب", h: "الدوريات والأنماط والمتتابعات في القدرات", t: "الدوريات والأنماط",
    faq: [["دوري الأيام", "كيف أعرف اليوم بعد عدد من الأيام في القدرات؟", "day-cycle"],
          ["آحاد الأسس", "كيف أجد رقم الآحاد لعدد مرفوع لأس في القدرات؟", "units-digit-powers"],
          ["المتتابعة الحسابية", "ما قانون الحد في المتتابعة الحسابية في القدرات؟", "arithmetic-sequence"]] },
  simplify:   { slug: "divisibility-simplify", d: "حساب", h: "قابلية القسمة والتبسيط في القدرات", t: "قابلية القسمة والتبسيط",
    faq: [["قابلية القسمة على ٣", "ما قاعدة قابلية القسمة على ٣ في القدرات؟", "divisible-by-3"],
          ["قابلية القسمة على ٧", "ما قاعدة قابلية القسمة على ٧ في القدرات؟", "divisible-by-7"],
          ["باقي القسمة", "كيف أجد العدد من ناتج القسمة والباقي في القدرات؟", "remainder"]] },
  equations:  { slug: "equations-squares", d: "جبر", h: "الفرق بين مربعين والمربع الكامل والمعادلات في القدرات", t: "المعادلات والمربع الكامل",
    sum: { cap: "قانون الفرق بين مربعين والمربع الكامل", ids: ["difference-of-squares", "square-of-sum", "r-7f165d", "r-34a917"] },
    faq: [["الفرق بين مربعين", "ما قانون الفرق بين مربعين في القدرات؟", "difference-of-squares"],
          ["مربع مجموع", "ما قانون مربع مجموع حدين في القدرات؟", "square-of-sum"],
          ["الميل بنقطتين", "كيف أحسب ميل المستقيم من نقطتين في القدرات؟", "slope-two-points"],
          ["مربع فرق", "ما قانون مربع فرق حدين في القدرات؟", "r-7f165d"]] },
  lcmgcd:     { slug: "lcm-gcd", d: "حساب", h: "المضاعف المشترك الأصغر والقاسم المشترك الأكبر في القدرات", t: "المضاعف والقاسم",
    faq: [["تعيين م.م.أ", "كيف أجد المضاعف المشترك الأصغر في القدرات؟", "lcm"],
          ["تعيين ق.م.أ", "كيف أجد القاسم المشترك الأكبر في القدرات؟", "gcd"],
          ["عدد مرات الالتقاء", "كم مرة يلتقي حدثان متكرران في مدة معيّنة في القدرات؟", "meeting-times"]] },
  decimals:   { slug: "decimals", d: "حساب", h: "الأعداد العشرية في القدرات", t: "الأعداد العشرية",
    faq: [["ضرب الأعداد العشرية", "كيف أضرب الأعداد العشرية في القدرات؟", "multiply-decimals"],
          ["قسمة الأعداد العشرية", "كيف أقسم الأعداد العشرية في القدرات؟", "divide-decimals"],
          ["المقارنة بين عددين عشريين", "كيف أقارن بين عددين عشريين في القدرات؟", "compare-decimals"]] },
  fractions:  { slug: "fractions", d: "حساب", h: "الكسور في القدرات", t: "الكسور",
    faq: [["المقارنة بين كسرين (المقص)", "كيف أقارن بين كسرين في القدرات؟", "compare-fractions"],
          ["جمع/طرح كسور مختلفة المقامات", "كيف أجمع كسوراً مختلفة المقامات في القدرات؟", "add-fractions"],
          ["قسمة الكسور", "كيف أقسم الكسور في القدرات؟", "divide-fractions"]] },
  roots:      { slug: "square-roots", d: "حساب", h: "الجذور في القدرات وجدول الجذور المشهورة", t: "الجذور",
    /* searched for its values («قيم الجذور المشهورة»): open on the table's last rows */
    open1: { line: r => r.formula.split(/\s*،\s*/).slice(-4).map(x => x.replace(/\s*=\s*/, " = ")).join("، "), ex: false },
    faq: [["الجذور التربيعية المشهورة", "ما الجذور التربيعية المشهورة في القدرات؟", "square-roots-table"],
          ["تبسيط الجذر", "كيف أبسّط الجذر في القدرات؟", "simplify-root"],
          ["قاعدة المقارنة بين الجذور", "كيف أقارن بين الجذور في القدرات؟", "compare-roots"]] },
  powers:     { slug: "exponents", d: "حساب", h: "الأسس في القدرات وجدول الأسس المشهورة", t: "الأسس",
    faq: [["فيتامينات الأسس (حفظ)", "ما الأسس المشهورة التي تُحفظ للقدرات؟", "powers-table"],
          ["ضرب الأساسات المتشابهة", "ما قانون ضرب الأسس في القدرات؟", "multiply-powers"],
          ["الأس السالب", "كيف أتعامل مع الأس السالب في القدرات؟", "negative-exponent"]] },
  speed:      { slug: "speed-distance-time", d: "حساب", h: "قانون السرعة والمسافة والزمن في القدرات", t: "السرعة والمسافة والزمن",
    sum: { cap: "قانون السرعة وقانون المسافة وقانون الزمن", ids: ["distance-speed-time", "r-1bcf7e", "r-459bc0", "opposite-directions", "r-86520f", "average-speed"] },
    faq: [["مثلث «فَزَع»", "ما قانون السرعة والمسافة والزمن في القدرات؟", "distance-speed-time"],
          ["زمن الالحاق (١)", "ما قانون زمن اللحاق في القدرات؟", "catch-up-time"],
          ["اتجاهان متعاكسان", "ما قانون الالتقاء والتباعد في اتجاهين متعاكسين في القدرات؟", "opposite-directions"],
          ["السرعة المتوسطة (٢)", "كيف أحسب السرعة المتوسطة للذهاب والعودة في القدرات؟", "average-speed-round-trip"],
          ["زمن الالحاق (٢)", "كيف أحسب زمن اللحاق من المسافة بين جسمين في القدرات؟", "catch-up-distance"],
          ["السرعة المتوسطة (١)", "ما قانون السرعة المتوسطة في القدرات؟", "average-speed"],
          ["الزمن", "ما قانون الزمن في القدرات؟", "r-459bc0"],
          ["السرعة", "ما قانون السرعة في القدرات؟", "r-1bcf7e"]] },
  percent:    { slug: "percent", d: "حساب", h: "النسبة والنسبة المئوية في القدرات", t: "النسبة المئوية",
    faq: [["الجزء من الكل", "كيف أحسب النسبة المئوية من عدد في القدرات؟", "percent-of"],
          ["الكل من الجزء", "كيف أجد العدد الكلي من نسبته المئوية في القدرات؟", "whole-from-part"],
          ["النسب المئوية المشهورة", "ما النسب المئوية المشهورة في القدرات؟", "percent-table"]] },
  profit:     { slug: "profit-loss", d: "حساب", h: "قانون الربح والخسارة والخصم في القدرات", t: "الربح والخسارة",
    faq: [["النسبة المئوية للزيادة", "ما قانون نسبة الزيادة في القدرات؟", "percent-increase"],
          ["الربح المركب (زيادتان)", "ما قانون الربح المركب في القدرات؟", "compound-increase"],
          ["زيادة ثم نقص (أو العكس)", "ما قانون الزيادة ثم الخصم في القدرات؟", "increase-then-decrease"],
          ["السعر الأصلي عند البيع بمكسب", "كيف أجد سعر الشراء من سعر البيع والربح في القدرات؟", "original-price"],
          ["ملحوظة النسبة", "هل تُحسب نسبة الربح والخسارة من سعر الشراء أم سعر البيع في القدرات؟", "r-0b8a64"]] },
  proportion: { slug: "proportion", d: "حساب", h: "التناسب الطردي والعكسي في القدرات", t: "التناسب الطردي والعكسي",
    faq: [["التناسب الطردي", "ما قانون التناسب الطردي في القدرات؟", "direct-proportion"],
          ["التناسب العكسي", "ما قانون التناسب العكسي في القدرات؟", "inverse-proportion"],
          ["أجزاء النسب — الخطوة الأولى", "كيف أوزّع مقداراً بنسبة معيّنة في القدرات؟", "ratio-parts"]] },
  mean:       { slug: "arithmetic-mean", d: "حساب", h: "قانون الوسط الحسابي في القدرات", t: "الوسط الحسابي",
    faq: [["الوسط الحسابي", "ما قانون الوسط الحسابي في القدرات؟", "mean"],
          ["القيمة المحذوفة أو المضافة", "كيف أجد العدد المضاف أو المحذوف من الوسط الحسابي في القدرات؟", "added-removed-value"],
          ["تغيّر العدد والمجموع معاً (الأخطر)", "ماذا يحدث للوسط الحسابي إذا خرج عدد وتغيّر العدد والمجموع معاً؟", "count-and-sum-change"],
          ["تغيّر المجموع والعدد ثابت (زيادة)", "كيف أحسب الوسط الحسابي الجديد بعد زيادة الدرجات في القدرات؟", "r-8cadc1"]] },
  angles:     { slug: "angles-polygons", d: "هندسة", h: "الزوايا والمضلعات في القدرات", t: "الزوايا والمضلعات",
    faq: [["مجموع زوايا المضلّع الداخلية", "ما قانون مجموع زوايا المضلع في القدرات؟", "polygon-angle-sum"],
          ["زاوية المضلّع المنتظم الخارجية", "كيف أحسب الزاوية الخارجية للمضلع المنتظم في القدرات؟", "regular-polygon-exterior"],
          ["الزاوية الخارجية عن المثلث", "ما قانون الزاوية الخارجة عن المثلث في القدرات؟", "triangle-exterior-angle"]] },
  triangle:   { slug: "triangle", d: "هندسة", h: "قوانين المثلث في القدرات ومثلثات فيثاغورس", t: "المثلث",
    faq: [["فيثاغورث — إيجاد الوتر", "ما قانون فيثاغورس في القدرات؟", "pythagoras"],
          ["مثلثات فيثاغورث المشهورة", "ما مثلثات فيثاغورس المشهورة في القدرات؟", "pythagorean-triples"],
          ["مساحة المثلث", "ما قانون مساحة المثلث في القدرات؟", "triangle-area"],
          ["المثلث ٣٠–٦٠ — المقابل لـ ٣٠", "ما خاصية المثلث الثلاثيني الستيني في القدرات؟", "triangle-30-60"]] },
  rectangle:  { slug: "rectangle", d: "هندسة", h: "قوانين المستطيل في القدرات: المساحة والمحيط والقطر", t: "المستطيل",
    faq: [["مساحة المستطيل", "ما قانون مساحة المستطيل في القدرات؟", "rectangle-area"],
          ["محيط المستطيل", "ما قانون محيط المستطيل في القدرات؟", "rectangle-perimeter"],
          ["طول القطر", "كيف أحسب قطر المستطيل في القدرات؟", "rectangle-diagonal"]] },
  square:     { slug: "square", d: "هندسة", h: "قوانين المربع في القدرات: المساحة والمحيط والقطر", t: "المربع",
    sum: { cap: "قوانين المربع", ids: ["r-aeffaf", "square-area-diagonal", "square-perimeter", "square-diagonal"] },
    faq: [["مساحة المربع بالقطر", "كيف أحسب مساحة المربع من قطره في القدرات؟", "square-area-diagonal"],
          ["قطر المربع", "ما قانون قطر المربع في القدرات؟", "square-diagonal"],
          ["محيط المربع", "ما قانون محيط المربع في القدرات؟", "square-perimeter"],
          ["مساحة المربع", "ما قانون مساحة المربع في القدرات؟", "r-aeffaf"]] },
  quads:      { slug: "quadrilaterals", d: "هندسة", h: "المعين ومتوازي الأضلاع وشبه المنحرف في القدرات", t: "المعين ومتوازي الأضلاع وشبه المنحرف",
    faq: [["مساحة شبه المنحرف", "ما قانون مساحة شبه المنحرف في القدرات؟", "trapezoid-area"],
          ["محيط شبه المنحرف", "كيف أوجد محيط شبه المنحرف في القدرات؟", "trapezoid-perimeter"],
          ["مساحة المعين", "ما قانون مساحة المعين في القدرات؟", "rhombus-area"],
          ["مساحة متوازي الأضلاع", "ما قانون مساحة متوازي الأضلاع في القدرات؟", "parallelogram-area"]] },
  shaded:     { slug: "shaded-areas", d: "هندسة", h: "المساحات المظللة في القدرات", t: "المساحات المظللة",
    /* searched as «المساحات المظللة قدرات», never «المبدأ العام»: the rule's own formula */
    open1: { line: r => plain(r.formula) },
    faq: [["المبدأ العام", "كيف أحسب المساحة المظللة في القدرات؟", "shaded-area"],
          ["مربع المنتصفات", "كم مساحة المربع المرسوم من منتصفات أضلاع مربع في القدرات؟", "midpoint-square"]] },
  circle:     { slug: "circle", d: "هندسة", h: "قوانين الدائرة في القدرات", t: "الدائرة",
    /* «قانون نصف قطر الدائرة» (#8.2) has no rule of its own: its two lines are the area and the
       circumference rules solved for the radius, each linked to the rule it comes from */
    sum: { cap: "قوانين الدائرة ونصف القطر", ids: ["circle-area", "circumference",
      { name: "نصف القطر من المحيط", f: "نصف القطر = المحيط ÷ (٢ × ط) ، والقطر = ٢ × نصف القطر", of: "circumference" },
      { name: "نصف القطر من المساحة", f: "نصف القطر = √(المساحة ÷ ط)", of: "circle-area" },
      "arc-length", "sector-area", "r-87b49a"] },
    faq: [["مساحة الدائرة", "ما قانون مساحة الدائرة في القدرات؟", "circle-area"],
          ["محيط الدائرة", "ما قانون محيط الدائرة في القدرات؟", "circumference"],
          ["طول القوس", "ما قانون طول القوس في القدرات؟", "arc-length"],
          ["مساحة القطاع", "ما قانون مساحة القطاع الدائري في القدرات؟", "sector-area"],
          ["نصف الدائرة", "ما قانون مساحة نصف الدائرة في القدرات؟", "r-87b49a"],
          ["الوردة", "ما قانون مساحة الوردة في القدرات؟", "r-4870e1"],
          ["قيم شهيرة", "ما القيم الشهيرة التي أعرف منها نصف قطر الدائرة في القدرات؟", "r-dbc18e"]] },
  parallel:   { slug: "parallel-lines", d: "هندسة", descNames: true, h: "المستقيمات المتوازية والزوايا في القدرات", t: "التوازي",
    faq: [["الزوايا في وضع التبادل", "ما الزوايا المتبادلة في المستقيمات المتوازية في القدرات؟", "alternate-angles"],
          ["الزوايا في وضع التحالف", "ما الزوايا المتحالفة في المستقيمات المتوازية في القدرات؟", "co-interior-angles"],
          ["القاطع المكسور (التوازي بحرف M)", "كيف أحسب زاوية القاطع المكسور بين مستقيمين متوازيين في القدرات؟", "bent-transversal"]] },
  solids:     { slug: "solids", d: "هندسة", h: "حجم المكعب والمجسمات في القدرات", t: "المجسمات",
    faq: [["حجم المكعب", "ما قانون حجم المكعب في القدرات؟", "cube-volume"],
          ["حجم الأسطوانة", "ما قانون حجم الأسطوانة في القدرات؟", "cylinder-volume"],
          ["مساحة سطح المكعب (الكلية)", "ما قانون مساحة سطح المكعب في القدرات؟", "cube-surface"],
          ["حجم متوازي المستطيلات", "ما قانون حجم متوازي المستطيلات في القدرات؟", "cuboid-volume"]] },
};

/* More anchors by name, for rules that are searched but are no lesson's FAQ. */
const RULE_IDS = {
  "skills.keylaws|عدد الهدايا": "gifts",
  "skills.keylaws|عدد المثلثات المشتركة في رأس واحدة": "count-triangles",
  "skills.keylaws|عدد الأعداد من س إلى ص": "numbers-from-to",
  "skills.keylaws|الزاوية الصغرى": "smaller-clock-angle",
  "numbers.roots|الجذور التكعيبية المشهورة": "cube-roots-table",
  "skills.simplify|حقائق ضرب يجب حفظها": "multiplication-facts",
  "skills.probstats|فضاءات العينة الشهيرة": "sample-spaces",
  "geometry.circle|كسور القطاع الشهيرة": "sector-fractions",
  "geometry.angles|طول القوس": "arc-length",
  "skills.fastest|خواص الأسس الزوجية": "even-powers",
  "skills.fastest|اختيار الأرقام الذكية": "smart-numbers",
  "skills.fastest|حكم «المعلومات غير كافية»": "insufficient-data",
};

/* A rule another page answers for in full: its card links there («الشرح الكامل»). */
const SEE_PAGE = {
  "skills.fastest|حكم «المعلومات غير كافية»": ["/qudrat/comparisons.html#insufficient", "أسئلة المقارنة في القدرات: متى تكون المعطيات غير كافية؟"],
};

/* The rules a student searches for most, shown first on the laws page (the keyword study's
   clusters, tools/seo/ai-queries.json): [lesson key, rule name]. */
const LAWS_TOP = [
  ["keylaws", "عدد المصافحات"], ["keylaws", "عدد المباريات"], ["keylaws", "الزاوية بين عقربَي الساعة"],
  ["keylaws", "عدد الأعداد المحصورة بين س و ص"], ["keylaws", "زمن العمل المشترك"], ["bigsum", "جمع الأعداد المتتالية من ١ إلى س"],
  ["probstats", "الاحتمال"], ["mean", "الوسط الحسابي"], ["percent", "الجزء من الكل"], ["profit", "النسبة المئوية للزيادة"],
  ["profit", "الربح المركب (زيادتان)"], ["speed", "مثلث «فَزَع»"], ["speed", "زمن الالحاق (١)"], ["simplify", "قابلية القسمة على ٣"],
  ["equations", "الفرق بين مربعين"], ["triangle", "فيثاغورث — إيجاد الوتر"], ["angles", "مجموع زوايا المضلّع الداخلية"],
  ["circle", "مساحة الدائرة"], ["circle", "طول القوس"], ["solids", "حجم المكعب"],
];

/* Examples this build adds, for rules students search for whose data has no example of its
   own (no teaching card, no bank question that applies it) or whose card's example says
   something else (the card of «المعلومات غير كافية» shows a case where the data *is* enough).
   Each is worked on small numbers and `verify` recomputes it, so a wrong example stops the
   build. `cond`: a condition the rule's data line leaves out (the sum of squares counts the
   squares of an n × n grid only). `replace`: the example takes the card's place; otherwise the
   card keeps its own and this one is added as «مثال كامل». Keyed «unit.lesson|rule name». */
const gridSquares = (a, b) => { let n = 0; for (let k = 1; k <= Math.min(a, b); k++) n += (a - k + 1) * (b - k + 1); return n; };
const gridRects = (a, b) => { let n = 0; for (let x1 = 0; x1 <= a; x1++) for (let x2 = x1 + 1; x2 <= a; x2++) for (let y1 = 0; y1 <= b; y1++) for (let y2 = y1 + 1; y2 <= b; y2++) n++; return n; };
const EX = {
  "skills.keylaws|عدد المربعات في شكل": {
    cond: "هذا المجموع لشبكة مربعة ن × ن: ١² + ٢² + … + ن²",
    ex: "شبكة ٣ × ٣ ← ١² + ٢² + ٣² = ١ + ٤ + ٩ = ١٤ مربعاً. وفي شبكة غير مربعة ٣ × ٤ عُدَّ كل مقاس وحده: ١٢ مربعاً صغيراً و٦ من مقاس ٢ × ٢ و٢ من مقاس ٣ × ٣ ، فالمجموع ٢٠",
    verify: () => 1 + 4 + 9 === 14 && gridSquares(3, 3) === 14 && 12 + 6 + 2 === 20 && gridSquares(3, 4) === 20 && 3 * 4 === 12 && 2 * 3 === 6 && 1 * 2 === 2 },
  "skills.keylaws|عدد المستطيلات في شكل": {
    ex: "شبكة ٢ × ٣ ← الترقيم الأفقي ١ + ٢ = ٣ ، والرأسي ١ + ٢ + ٣ = ٦ ← ٣ × ٦ = ١٨ مستطيلاً، والمربعات من ضمنها",
    verify: () => (1 + 2) * (1 + 2 + 3) === 18 && gridRects(2, 3) === 18 },
  "geometry.circle|طول القوس": {
    ex: "قوس زاويته ٩٠° في دائرة نصف قطرها ٧ ← (٩٠ ÷ ٣٦٠) × ٢ × ط × ٧ = ربع ١٤ ط = ٣٫٥ ط",
    verify: () => (90 / 360) * 2 * 7 === 3.5 && 14 / 4 === 3.5 },
  "numbers.speed|زمن الالحاق (٢)": {
    ex: "بينهما ٣٠ كم، والأمامي بسرعة ٥٠ واللاحق بسرعة ٧٠ ← ٣٠ ÷ (٧٠ − ٥٠) = ٣٠ ÷ ٢٠ = ١٫٥ ساعة",
    verify: () => 30 / (70 - 50) === 1.5 },
  "numbers.speed|السرعة المتوسطة (١)": {
    ex: "١٢٠ كم في ساعتين ثم ٨٠ كم في ساعتين ← (١٢٠ + ٨٠) ÷ (٢ + ٢) = ٢٠٠ ÷ ٤ = ٥٠ كم في الساعة",
    verify: () => (120 + 80) / (2 + 2) === 50 },
  "geometry.quads|محيط شبه المنحرف": {
    ex: "قاعدتاه ٨ و١٤ وساقاه ٥ و٥ ← المحيط = ٨ + ١٤ + ٥ + ٥ = ٣٢",
    /* a real trapezoid: half the bases' difference is 3, so its height is 4 (3, 4, 5) */
    verify: () => 8 + 14 + 5 + 5 === 32 && ((14 - 8) / 2) ** 2 + 4 ** 2 === 5 ** 2 },
  "skills.fastest|حكم «المعلومات غير كافية»": { replace: true,
    ex: "القيمة الأولى ٢س والثانية س ← إن كانت س = ٣ فهما ٦ و٣ والأولى أكبر، وإن كانت س = −٣ فهما −٦ و−٣ والثانية أكبر ← المعطيات غير كافية",
    verify: () => 2 * 3 > 3 && 2 * -3 < -3 },
  "ratios.proportion|أجزاء النسب — الخطوة الأولى": {
    ex: "وُزّع ٨١٠ بالنسبة ٢ : ٣ : ٤ ← الأجزاء ٢ + ٣ + ٤ = ٩ ، والجزء ٨١٠ ÷ ٩ = ٩٠ ← الأنصبة ١٨٠ و٢٧٠ و٣٦٠",
    verify: () => 2 + 3 + 4 === 9 && 810 / 9 === 90 && 2 * 90 === 180 && 3 * 90 === 270 && 4 * 90 === 360 && 180 + 270 + 360 === 810 },
};
/* The case that changes a rule's answer, said with the rule wherever it is said (its card, its FAQ
   answer and its row on the laws page), when the data says it elsewhere: in a companion rule
   («الزاوية الصغرى»: at ٩:٠٠ the formula gives ٢٧٠°, the angle between the hands is ٩٠°) or only
   in the card's memory line («باقي صفر يعني الآحاد الرابع»: ٣^٨ ends in ١, the fourth of ٣ ، ٩ ، ٧ ، ١,
   not in nothing). `see`: the companion rule's anchor. Each is recomputed by `verify`. */
const EXCEPT = {
  "skills.keylaws|الزاوية بين عقربَي الساعة": { see: "smaller-clock-angle",
    text: "وإن زاد الناتج على ١٨٠° فالزاوية بين العقربين = ٣٦٠° − الناتج: الساعة ٩:٠٠ تعطي ٩ × ٣٠ = ٢٧٠° ، والزاوية ٣٦٠ − ٢٧٠ = ٩٠°",
    verify: () => 9 * 30 - 0 * 5.5 === 270 && 360 - 270 === 90 },
  "skills.cycles|آحاد الأسس": {
    text: "وإن كان الباقي صفراً فالآحاد هو الرابع في الدورة: ٣^٨ ← ٨ ÷ ٤ باقيه صفر ، فآحاده ١ ، رابع الدورة ٣ ، ٩ ، ٧ ، ١",
    verify: () => 3 ** 8 % 10 === 1 && 8 % 4 === 0 && [3, 9, 27, 81].map(x => x % 10).join() === "3,9,7,1" },
};
/* What the pages print differently from the data, each a correction of the data's own line
   (every one is listed for the user to fix at the source, qudrat-lessons-duolingo.md /
   teach.js). The build stops when a `from` is no longer in the data, so a fix made at the
   source is noticed and the row removed. */
const DATA_FIX = [
  /* ١/٦ is ١٦ و٢/٣٪ (١٦٫٦٧), not ≈ ١٦٫٦٪, and the table's decimal column had nothing; a repeating
     decimal is written with its «…», never as an equality with its first three digits */
  { tk: "ratios.percent", rule: "النسب المئوية المشهورة", field: "formula", from: "١/٦≈١٦٫٦٪", to: "١/٦=٠٫١٦٦…=١٦ و٢/٣٪" },
  { tk: "ratios.percent", rule: "النسب المئوية المشهورة", field: "formula", from: "١/٣=٠٫٣٣٣=", to: "١/٣=٠٫٣٣٣…=" },
  { tk: "ratios.percent", rule: "النسب المئوية المشهورة", field: "formula", from: "٢/٣=٠٫٦٦٦=", to: "٢/٣=٠٫٦٦٦…=" },
  /* the lesson's first trick says the same table again, truncated: the table's own values */
  { tk: "ratios.percent", field: "tricks", from: "(١/٨=١٢٫٥٪ ، ١/٦≈١٦٫٦٪ ، ١/٣=٣٣٫٣٪ ، ٢/٣=٦٦٫٦٪)", to: "(١/٨ = ١٢٫٥٪ ، ١/٦ = ١٦ و٢/٣٪ ، ١/٣ = ٣٣ و١/٣٪ ، ٢/٣ = ٦٦ و٢/٣٪)" },
  /* ط is about ٣٫١٤ and about ٢٢/٧, and the two are not equal */
  { tk: "geometry.circle", rule: "قيمة ط", field: "formula", from: "ط = ٣٫١٤ = ٢٢/٧", to: "ط ≈ ٣٫١٤ ≈ ٢٢/٧" },
  /* the table's header already says «الجزء من الدائرة»; no other row carries the words */
  { tk: "geometry.circle", rule: "كسور القطاع الشهيرة", field: "formula", from: "¹⁄₁₂ من الدائرة", to: "¹⁄₁₂" },
  /* ٠٫٠٠٤٠ is ٠٫٠٠٤: say so */
  { tk: "numbers.decimals", rule: "ضرب الأعداد العشرية", field: "example", from: "← ٠٫٠٠٤٠", to: "← ٠٫٠٠٤٠ = ٠٫٠٠٤" },
  /* the card's example is lifted from a question about metres; out of it the unit means nothing */
  { tk: "skills.lcmgcd", rule: "تعيين ق.م.أ", field: "example", from: "= ١٢ متراً", to: "= ١٢" },
  /* the average speed is under the mean of the two speeds on a round trip at two different speeds,
     not «دائماً»: ١٢٠ كم in ساعتين then ٨٠ in ساعتين is ٥٠، the mean of ٦٠ and ٤٠ (EX below) */
  { tk: "numbers.speed", rule: "ملحوظة السرعة المتوسطة", field: "formula", from: "السرعة المتوسطة < الوسط الحسابي للسرعتين دائماً",
    to: "في الذهاب والعودة على المسافة نفسها بسرعتين مختلفتين: السرعة المتوسطة < الوسط الحسابي للسرعتين" },
  { tk: "numbers.speed", rule: "ملحوظة السرعة المتوسطة", field: "plain", from: "السرعة المتوسطة أقل من الوسط الحسابي",
    to: "في الذهاب والعودة على المسافة نفسها: السرعة المتوسطة أقل من الوسط الحسابي للسرعتين" },
  { tk: "numbers.speed", rule: "ملحوظة السرعة المتوسطة", field: "say", from: "السرعة المتوسطة أصغر من الوسط الحسابي دائماً.",
    to: "في الذهاب والعودة على المسافة نفسها بسرعتين مختلفتين، السرعة المتوسطة أصغر من الوسط الحسابي للسرعتين." },
  /* and not «بقليل»: ١٠ ذهاباً و٩٠ عودة is ١٨ against a mean of ٥٠ */
  { tk: "numbers.speed", field: "tricks", from: "وهي دائماً أقل منه بقليل", to: "وهي أقل منه ما دامت السرعتان مختلفتين" },
];
/* Bank questions a lesson page shows first: they apply a rule the page's FAQ is about
   (speed-07 is the round trip at ٦٠ and ٤٠ of «السرعة المتوسطة»). */
const PREFER = { "numbers.speed": ["speed-07"] };

/* Rules whose formula is a list to memorise: drawn as a real table (students search
   «جدول الجذور قدرات», «الاسس المشهورة»). The headers are ours; the cells are the formula's. */
const MEMO = {
  "فضاءات العينة الشهيرة": ["التجربة", "عدد النواتج"],
  "حقائق ضرب يجب حفظها": ["الضرب", "الناتج"],
  "الجذور التربيعية المشهورة": ["الجذر", "القيمة"],
  "الجذور التكعيبية المشهورة": ["الجذر", "القيمة"],
  "فيتامينات الأسس (حفظ)": ["القوة", "القيمة"],
  "النسب المئوية المشهورة": ["الكسر", "العدد العشري", "النسبة المئوية"],
  "مثلثات فيثاغورث المشهورة": ["الضلع", "الضلع", "الوتر"],
  "كسور القطاع الشهيرة": ["زاوية القطاع", "الجزء من الدائرة"],
};

/* The official sources this build cites, and the day each was read. Only what was read in
   them is said: the four quantitative domains (the guide, p. 5) and their concepts (p. 6),
   the comparison format and its four choices (p. 12), the ban on calculators (p. 19), and
   ETEC's own «اختبارات قدراتي» series for grades 3 to 10. */
const GUIDE = "https://media.etec.gov.sa/media/1izihxlo/%D8%A7%D9%84%D8%AF%D9%84%D9%8A%D9%84-%D8%A7%D9%84%D8%A7-%D8%B1%D8%B4%D8%A7%D8%AF%D9%8A-%D9%84%D8%A7%D8%AE%D8%AA%D8%A8%D8%A7%D8%B1-%D8%A7%D9%84%D9%82%D8%AF%D8%B1%D8%A7%D8%AA-%D8%A7%D9%84%D8%B9%D8%A7%D9%85%D8%A9.pdf";
const SRC = {
  checked: "2026-10-31",
  guide: { name: "الدليل الإرشادي لاختبار القدرات العامة — هيئة تقويم التعليم والتدريب", url: GUIDE },
  qudratiTests: { name: "اختبارات قدراتي — هيئة تقويم التعليم والتدريب",
    url: "https://etec.gov.sa/ar/centers/qiyas/p/p-739fe0f2-0bfc-43a1-839f-0873eb6302ac" },
};
const guideAt = p => `${GUIDE}#page=${p}`;
/* the four comparison choices as the guide prints them (p. 12, and again on p. 22); the app and
   its questions show the first two shorter, «القيمة الأولى أكبر» (CMP_CHOICES) */
const GUIDE_CMP = ["القيمة الأولى أكبر من الثانية", "القيمة الثانية أكبر من الأولى", "القيمتان متساويتان", "المعطيات غير كافية"];
const ETEC = { "@type": "GovernmentOrganization", name: "هيئة تقويم التعليم والتدريب", url: "https://etec.gov.sa/" };

/* ------------------------------------------------------------------ text helpers */
const AR = "٠١٢٣٤٥٦٧٨٩";
const toAr = n => String(n).replace(/[0-9]/g, d => AR[d]);
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/* What the data writes that a page should not: «·» between list items (in this font it reads as
   the Arabic zero), the stress marks of learn.js, circled Latin numerals, vulgar-fraction glyphs
   (drawn stacked instead), and «المعلومات غير كافية», which the exam calls «المعطيات غير كافية». */
const CIRCLED = "①②③④⑤⑥⑦⑧⑨";
const VULGAR = { "½": "١/٢", "⅓": "١/٣", "⅔": "٢/٣", "¼": "١/٤", "¾": "٣/٤", "⅕": "١/٥", "⅙": "١/٦", "⅛": "١/٨",
  "⅜": "٣/٨", "⅝": "٥/٨", "⅞": "٧/٨", "⅖": "٢/٥", "⅗": "٣/٥", "⅘": "٤/٥", "⅚": "٥/٦", "⅐": "١/٧", "⅑": "١/٩", "⅒": "١/١٠" };
/* superscript and subscript digits (the data writes powers as «٢¹⁰» and one fraction as «¹⁄₁₂») */
const SUP_CH = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const SUP_RE = /[⁰¹²³⁴-⁹⁺⁻ⁿ]+/g;
const SUB_RE = /[₀-₉]+/g;
const supAr = m => [...m].map(c => c === "⁺" ? "+" : c === "⁻" ? "−" : c === "ⁿ" ? "ن" : AR[SUP_CH.indexOf(c)]).join("");
const subAr = m => [...m].map(c => AR[c.charCodeAt(0) - 0x2080]).join("");
/* Words the pages spell differently from the data, everywhere they appear: the spelling students
   search («فيثاغورس»: 9 suggestions in the keyword study, «فيثاغورث» none) and the right one
   («اللحاق»). The build stops once a word is no longer in the data, so a fix at the source is
   noticed and the row removed. */
const TEXT_FIX = [["فيثاغورث", "فيثاغورس"], ["الالحاق", "اللحاق"],
  /* ٥ is the number absent, not «٥٪» (teach.js, the percent check) */
  ["و ٥٪ هي عدد الغائبين لا نسبتهم", "و ٥٪ خطأ لأن ٥ هو عدد الغائبين لا نسبتهم"],
  /* «٥√١٠/١٠» stacks as ٥√ beside ١٠ over ١٠, which reads ٥√(١٠/١٠) = ٥: the numerator is ٥√١٠ */
  ["٥√١٠/١٠", "(٥√١٠)/١٠"], ["٦(√٢+١)/(٢−١)", "(٦(√٢+١))/(٢−١)"],
  /* a Latin comma between two formulas of the mean (numbers.js, teach.js) */
  ["الوسط × العدد , العدد", "الوسط × العدد ، والعدد"],
  /* a polygon's «sum/angle» pair (geometry.js) is two values, not a division: written with a slash it stacks as a fraction */
  ...[["٥٤٠", "١٠٨"], ["٧٢٠", "١٢٠"], ["١٠٨٠", "١٣٥"], ["١٤٤٠", "١٤٤"]].flatMap(([s, a]) =>
    [[`${s}/${a}`, `${s} وزاويته ${a}`], [`${s} / ${a}`, `${s} وزاويته ${a}`]])];
/* A comparison's verdict named by its letter («← (د)», «الإجابة (ج)») says nothing to a reader who
   came from search, and the site writes the letter «جـ»: the choice itself, as CMP_CHOICES has it. */
const VERDICT = [[/(الإجابة(?:\s*غالباً)?)\s*\(د\)/g, "$1 «المعطيات غير كافية»"], [/(الإجابة(?:\s*غالباً)?)\s*\(جـ?\)/g, "$1 «القيمتان متساويتان»"],
  [/←\s*\(د\)/g, "← المعطيات غير كافية"], [/←\s*\(جـ?\)/g, "← القيمتان متساويتان"]];
const undot = s => VERDICT.reduce((t, [a, b]) => t.replace(a, b), TEXT_FIX.reduce((t, [a, b]) => t.split(a).join(b), String(s == null ? "" : s)))
  .replace(/\s*·\s*/g, " ، ").replace(/\*/g, "")
  .replace(/[①-⑨]/g, c => toAr(CIRCLED.indexOf(c) + 1) + ")")
  .replace(/([⁰¹²³⁴-⁹]+)⁄([₀-₉]+)/g, (m, n, d) => `${supAr(n)}/${subAr(d)}`)
  .replace(/([٠-٩]?)([½⅓⅔¼¾⅕⅙⅛⅜⅝⅞⅖⅗⅘⅚⅐⅑⅒])/g, (m, w, f) => (w ? w + " و" : "") + VULGAR[f])
  /* a letter's index («س٢ − س١», «ق١ ÷ ق٢», «ل١ // ل٢», «مج١»): lowered, as the speed rules write
     «س₁ × ز₁», so the index is never read as a number beside the letter (never «و١») */
  .replace(/(?<![ء-ي])(مج|[أسصكزنقل])([١-٩])(?![٠-٩٫/])/g, (m, l, d) => l + String.fromCharCode(0x2080 + AR.indexOf(d)))
  .replace(/المعلومات غير كافية/g, "المعطيات غير كافية")
  /* three stems write «&gt;» as an entity: text here, escaped once when it is printed */
  .replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&");
/* the bank's stems mark a word with <b> («أيّ الأعداد التالية <b>ليس</b> عدداً أوليّاً؟»): kept bold
   on the page, dropped from plain text */
const plain = s => undot(s).replace(/<\/?b>/g, "").replace(/\s+/g, " ").trim();
const bare = s => plain(s).replace(/[«»]/g, "");
/* A power as the exam prints it: «٢¹⁰» and «٢^(س+٢)» become a raised exponent in Eastern digits.
   Plain text (the JSON-LD) keeps the data's own form. */
const CARET_RE = /\s*\^\s*(?:\(((?:[^()]|\([^()]*\))*)\)|([−\-+]?[٠-٩ء-ي]+))/g;
/* Each raised or lowered part carries its sign as hidden text («^», «_», and brackets round an
   exponent of more than one term), as a stacked fraction carries « على »: copied, read aloud or
   taken by a crawler that drops tags, «٢<sup>٦</sup>» is «٢^٦», never «٢٦». */
const PW = t => `<span class="fr-sr pw">${t}</span>`;
const supTag = (inner, text) => /[+−\-×÷\s]/.test(text.replace(/^[−\-+]/, "")) ? `<sup>${PW("^(")}${inner}${PW(")")}</sup>` : `<sup>${PW("^")}${inner}</sup>`;
/* «^…» first: the hidden signs it writes carry «^» and brackets of their own */
function supify(h) { return h.replace(CARET_RE, (m, g, t) => g != null ? supTag(supify(g), g) : supTag(t, t))
  .replace(SUP_RE, m => supTag(supAr(m), supAr(m))).replace(SUB_RE, m => `<sub>${PW("_")}${subAr(m)}</sub>`); }
/* A fraction as the exam prints it, the top over a bar over the bottom (fracs() in js/app.js,
   which stacks numbers): here also a lone letter (أ/ب), «نق», and a bracketed group
   («(أ ± ب)/م», «(√٢+١)/(٢−١)»), its brackets dropped once it is stacked. Never a word
   («جمع/طرح»). data-t keeps the text as written, which the build's own checks read back. */
const GROUP = String.raw`\((?:[^()]|\([^()]*\))*\)`;
const SUPS = String.raw`[⁰¹²³⁴-⁹]*`;
const FRAC_RE = new RegExp(String.raw`((?<![٠-٩٫/])√?[٠-٩]+(?:٫[٠-٩]+)?(?![٠-٩٫])|(?<![ء-ي/])(?:نق|[ء-ي])(?![ء-ي])|${GROUP})(${SUPS})\/` +
  String.raw`((?:√?[٠-٩]+(?:٫[٠-٩]+)?(?![٠-٩٫])|(?:نق|[ء-ي])(?![ء-ي])|${GROUP})${SUPS})(?![/٠-٩ء-ي(])`, "g");
const unwrap = t => new RegExp(`^${GROUP}$`).test(t) ? t.slice(1, -1) : t;
/* A top or a bottom of more than one term («أ ± ب», «س+١», «٥√١٠») keeps its brackets as hidden
   text, so a reader or crawler that drops the drawing reads «(أ ± ب) على م», never «أ ± ب على م»,
   which is أ ± (ب ÷ م). */
const MANY = /[+−\-±×÷\s]|[٠-٩]√/;
const GB = t => `<span class="fr-sr gb">${t}</span>`;
const grouped = (shown, html) => MANY.test(shown) && !new RegExp(`^${GROUP}$`).test(shown) ? GB("(") + html + GB(")") : html;
function fracs(h) {
  const parts = [];
  const marked = h.replace(FRAC_RE, (m, n, ns, d) => {
    const dd = d.match(new RegExp(`^(${GROUP})(${SUPS})$`));
    const nt = ns ? n : unwrap(n), dt = dd && !dd[2] ? unwrap(d) : d;
    parts.push(`<span class="fr" data-t="${m}"><span class="fr-n">${grouped(nt, supify(nt + ns))}</span><span class="fr-sr"> على </span><span class="fr-d">${grouped(dt, supify(dt))}</span></span>`);
    return `\u0001${parts.length - 1}\u0002`;
  });
  return supify(marked).replace(/\u0001(\d+)\u0002/g, (m, i) => parts[+i]);
}
/* a repeating decimal keeps its «…» on the right of its digits, as it is written, not at the end
   of the right-to-left line */
const T = s => fracs(esc(undot(s))).replace(/&lt;(\/?)b&gt;/g, "<$1b>").replace(/\n/g, "<br>")
  .replace(/([٠-٩]+٫[٠-٩]+…)/g, '<bdi dir="ltr">$1</bdi>');
/* back to text, for the checks: a fraction as written, an exponent as ^{…}, entities decoded */
function canon(s) { return s.replace(SUP_RE, m => `^{${supAr(m)}}`).replace(SUB_RE, m => `_{${subAr(m)}}`)
  .replace(CARET_RE, (m, g, t) => `^{${g != null ? canon(g) : t}}`); }
/* an inline figure: hidden from screen readers (its box carries the same words as a label),
   and a space after each label so the page's text never runs two labels together */
const svgFig = s => String(s).replace(/<svg\b/g, '<svg aria-hidden="true" focusable="false"').replace(/<\/(text|tspan)>(?=<)/g, "</$1> ");
const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const arDate = iso => { const [y, m, d] = iso.split("-").map(Number); return `${toAr(d)} ${MONTHS[m - 1]} ${toAr(y)}`; };
const LETTERS = ["أ", "ب", "جـ", "د"];
/* solved questions shown: on the comparisons page, and at most on a lesson page */
const CMP_SHOWN = 18, PRACTICE_MAX = 8;
/* Arabic counted nouns: ١ and ٢ are the noun itself, ٣–١٠ take the plural, ١١ and up the
   singular accusative */
function count(n, one, two, many, acc) {
  const r = n % 100;
  if (n === 1) return `${one} واحد`;
  if (n === 2) return two;
  if (r >= 3 && r <= 10) return `${toAr(n)} ${many}`;
  if (r >= 11) return `${toAr(n)} ${acc}`;
  return `${toAr(n)} ${one}`;
}
const nRules = n => count(n, "قانون", "قانونان", "قوانين", "قانوناً");
const nLessons = n => count(n, "درس", "درسان", "دروس", "درساً");
const nQs = n => count(n, "سؤال", "سؤالان", "أسئلة", "سؤالاً");
/* «… أخرى / آخر»: agrees with the counted noun */
/* the questions with their adjective, which agrees with the count as the noun does */
const ADJ = { asl: ["أصلي", "أصليان", "أصلية", "أصلياً"], hal: ["محلول", "محلولان", "محلولة", "محلولاً"] };
const nQsA = (n, kind) => { const [one, two, pl, acc] = ADJ[kind], r = n % 100;
  return n === 1 ? `سؤال ${one} واحد` : n === 2 ? `سؤالان ${two}` : `${nQs(n)} ${r >= 3 && r <= 10 ? pl : r >= 11 ? acc : one}`; };
/* «٨ أمثلة محلولة», «١٨ مثالاً محلولاً»; «١٤ سؤالاً محلولاً من أسئلة المقارنة» */
const nExSolved = n => { const r = n % 100; return n === 1 ? "مثال محلول واحد" : n === 2 ? "مثالان محلولان" : r >= 3 && r <= 10 ? `${toAr(n)} أمثلة محلولة` : `${toAr(n)} مثالاً محلولاً`; };
const nCmpSolved = n => { const r = n % 100; return n === 1 ? "سؤال مقارنة محلول" : n === 2 ? "سؤالا مقارنة محلولان" : r >= 3 && r <= 10 ? `${toAr(n)} أسئلة مقارنة محلولة` : `${toAr(n)} سؤالاً محلولاً من أسئلة المقارنة`; };
const nOther = n => n === 1 ? "قانون آخر" : n === 2 ? "قانونان آخران" : (n % 100 >= 3 && n % 100 <= 10) ? `${toAr(n)} قوانين أخرى` : `${toAr(n)} قانوناً آخر`;
/* comparison questions: «سؤال مقارنة» is a construct, so the count never takes an accusative */
const nCmp = n => n === 1 ? "سؤال مقارنة واحد" : n === 2 ? "سؤالا مقارنة" : (n % 100 >= 3 && n % 100 <= 10) ? `${toAr(n)} أسئلة مقارنة` : `${toAr(n)} سؤالاً من أسئلة المقارنة`;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const endStop = s => /[.؟!:]$/.test(s) ? s : s + ".";
/* join titles with «، » — but never put a comma straight after a question mark */
const joinTitles = list => list.reduce((s, t, i) => i === 0 ? t : s + (/[؟?!]$/.test(list[i - 1]) ? " " : "، ") + t, "");
const hash6 = s => crypto.createHash("sha1").update(s).digest("hex").slice(0, 6);

/* split a list formula at its top-level separators, never inside brackets */
function splitTop(s) {
  const out = []; let depth = 0, cur = "";
  const src = String(s).replace(/\s*·\s*/g, "\u0001").replace(/\s*؛\s*/g, "\u0001").replace(/\s+،\s+/g, "\u0001");
  for (const ch of src) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "\u0001" && depth === 0) { out.push(cur.trim()); cur = ""; continue; }
    cur += ch === "\u0001" ? " ، " : ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function memoRows(rule) {
  const heads = MEMO[rule.orig || rule.name];
  if (!heads) return null;
  const k = heads.length;
  const rows = splitTop(rule.formula).map(item => {
    const tri = item.match(/^\((.*)\)$/);
    if (tri) return tri[1].split(/\s*،\s*/);
    const approx = /≈/.test(item);
    const parts = item.split(/\s*[=≈→]\s*/);
    if (parts.length === k) return parts;
    if (parts.length === 2 && k === 3 && approx) return [parts[0], "—", "≈ " + parts[1]];
    return null;
  });
  if (rows.some(r => !r || r.length !== k || r.some(c => !c))) throw new Error(`memo table «${rule.name}» does not parse into ${k} columns: ${rule.formula}`);
  return { heads, rows };
}

/* A trap: what the data itself names as the wrong turn. A teaching check whose explanation
   names one of its wrong choices («… ، لا ٤٠», «ومن ضرب في ١٠ خرج بـ ٤٣»), or says «أخطأ»;
   and the fixed true / false items of learn.js whose statement is false. Nothing else. */
const tok = (s, x) => new RegExp(`(^|[\\s(،←:])${x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=$|[\\s)،.←])`).test(s);
/* is every mention of `c` in `why` a number inside the right working («٣٦ − ١٦ = ٢٠»)? Then
   the explanation does not name it as the wrong turn */
const OPS = /[−\-+×÷=←]/;
function onlyOperand(why, c) {
  const re = new RegExp(`(^|[\\s(،←:])(${c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})(?=$|[\\s)،.←])`, "g");
  let m, any = false;
  while ((m = re.exec(why))) {
    any = true;
    const at = m.index + m[1].length, before = why.slice(0, at).trim().slice(-1), after = why.slice(at + c.length).trim().charAt(0);
    if (!OPS.test(before) && !OPS.test(after)) return false;
  }
  return any;
}
function checkTrap(s) {
  const why = plain(s.why), right = plain(s.choices[s.answer]);
  const named = s.choices.map(plain).filter((c, i) => i !== s.answer).filter(c =>
    c.length > 1 || (tok(why, c) && !onlyOperand(why, c)) ? tok(why, c) : new RegExp(`(لا|ليس|بـ) ?${c}(?=$|[\\s،.])`).test(why));
  /* the one the explanation talks about in words, else the first it names */
  const wrong = named.find(c => !onlyOperand(why, c)) || named[0];
  if (wrong) return `${trapAsk(s)} الجواب ${right} وليس ${wrong}: ${why}`;
  if (/أخطأ|ولا تجمع/.test(why)) return `${trapAsk(s)} الجواب ${right}: ${why}`;
  return null;
}
/* A trap's question as it reads without its tiles: one that asks to pick among them («أيّ الأعداد
   التالية ليس أولياً؟») names them, or «التالية» would point at nothing. Choices that are verdicts
   («س أكبر», «المعطيات غير كافية») are answers, not the things asked about. */
const ASKS_PICK = /(^|[\s،.ف])أيّ?(\s|$)|التالية|الآتية/;
function trapAsk(s) {
  const q = plain(s.q), cs = s.choices.map(plain);
  if (!ASKS_PICK.test(q) || cs.every(c => q.includes(c)) || cs.some(c => /أكبر|أصغر|متساوي|غير كافية/.test(c))) return endStop(q);
  return `${q.replace(/\s*[؟?]\s*$/, "")}: ${cs.map(c => /،/.test(c) ? `(${c})` : c).join(" أو ")}؟`;
}

/* the words of a text, for matching a trap to its rule: no signs, no «ال»/«و»/«ب» in front, no
   plural or feminine ending («مصافحة» and «المصافحات» are one word), no word that every rule says */
const wordSet = t => new Set(plain(t).replace(/[«»().،:؟!—←=×÷+−\-/<>,؛٪°]/g, " ").split(/\s+/)
  .map(w => w.replace(/^(وال|بال|كال|فال|لل|ال|و|ب|ك|ف)(?=[ء-ي]{3})/, "")).map(w => w.replace(/(ات|ة|ين|ون|ان)$/, "").replace(/(?<=[ء-ي]{3})ي$/, "")).filter(w => w.length > 1 && !STOP.has(w) && !/^(إذا|كان|فإن|هو|هي|ثم|لا|كم|ما|عدد|العدد|أكبر|أصغر|أطول|أقصر|أكثر|أقل)$/.test(w)));
const MARGIN = 2;
const ruleWords = r => wordSet([r.name, r.formula, r.card ? [r.card.plain, r.card.example, r.card.say].join(" ") : ""].join(" "));

/* ------------------------------------------------------------------ the model */
function applyFixes(D) {
  for (const f of DATA_FIX) {
    const [uk, lk] = f.tk.split(".");
    const l = D.BANK[uk].lessons.find(x => x.key === lk);
    if (!l) throw new Error(`DATA_FIX: no lesson ${f.tk}`);
    let targets = [l];
    /* a rule's field: the bank's rule and its teaching card, which must say the same */
    if (f.rule) {
      const r = l.rules.find(x => x.name === f.rule);
      if (!r) throw new Error(`DATA_FIX: no rule «${f.rule}» in ${f.tk}`);
      targets = [r, ...D.TEACH[f.tk].chunks.flatMap(c => c.steps).filter(s => s.type === "rule" && s.n === r.n)];
    }
    let hit = 0;
    for (const o of targets) {
      const v = o[f.field];
      if (typeof v === "string" && v.includes(f.from)) { o[f.field] = v.replace(f.from, f.to); hit++; }
      else if (Array.isArray(v)) v.forEach((s, i) => { if (typeof s === "string" && s.includes(f.from)) { v[i] = s.replace(f.from, f.to); hit++; } });
    }
    if (!hit) throw new Error(`DATA_FIX: «${f.from}» is no longer in ${f.tk}${f.rule ? ` «${f.rule}»` : ""}.${f.field}; the data was fixed at the source, remove the row`);
  }
  const raw = JSON.stringify([D.BANK, D.TEACH, D.LEARN]);
  for (const [a] of TEXT_FIX) if (!raw.includes(a)) throw new Error(`TEXT_FIX: «${a}» is no longer in the data; it was fixed at the source, remove the row`);
  for (const k of Object.keys(NAME_FIX)) { const [tk, name] = k.split("|"), [uk, lk] = tk.split(".");
    const l = D.BANK[uk] && D.BANK[uk].lessons.find(x => x.key === lk);
    if (!l || !l.rules.some(r => r.name === name)) throw new Error(`NAME_FIX: no rule «${name}» in ${tk}; it was renamed at the source, remove the row`); }
}
/* Rule names the pages show differently: an English word in a heading, and a name nobody
   searches («فيتامينات الأسس (حفظ)»: 0 suggestions; «جدول الاسس» and «الاسس المشهورة»: 8).
   The anchor stays the hash of the data's name, so links never move. */
const NAME_FIX = {
  "geometry.square|تحذير (dangerous)": "مساحة المربع أكبر من مساحة مستطيل له القطر نفسه",
  "geometry.shaded|المبدأ العام": "قانون المساحة المظللة",
  /* a note's label is no name («ملحوظة النسبة»): what it states */
  "skills.cycles|قاعدة الأنماط": "كيف تعرف عملية النمط العددي",
  "skills.equations|ملاحظة المقارنة (المربع الكامل)": "مقارنة مربع المجموع ومربع الفرق بمجموع المربعين",
  "numbers.fractions|تحذير المقارنة بين س وص": "مقارنة س وص تحتاج معرفة الإشارة",
  "numbers.roots|قاعدة المقارنة بين الجذور": "المقارنة بين الجذور بالتربيع",
  "numbers.speed|تنبيه الاتجاه": "اتجاه الحركة إذا لم يذكره السؤال",
  "numbers.speed|ملحوظة الالحاق": "زمن اللحاق وزمن الحركة من البداية",
  "numbers.speed|ملحوظة السرعة المتوسطة": "السرعة المتوسطة والوسط الحسابي للسرعتين",
  "ratios.percent|ملحوظة تمارين الأشكال": "الأجزاء المتماثلة في الشكل متطابقة",
  "ratios.profit|ملحوظة النسبة": "نسبة الربح والخسارة من سعر الشراء",
  "ratios.proportion|حالة الفرق بدل المجموع": "قيمة الجزء من الفرق بين نصيبين",
  "numbers.powers|فيتامينات الأسس (حفظ)": "جدول الأسس المشهورة",
  /* numbered variants nobody searches for, named by what each one says */
  "numbers.speed|زمن الالحاق (١)": "زمن اللحاق بفارق زمني",
  "numbers.speed|زمن الالحاق (٢)": "زمن اللحاق من المسافة بين الجسمين",
  "numbers.speed|السرعة المتوسطة (١)": "السرعة المتوسطة من المسافات والأزمنة",
  "numbers.speed|السرعة المتوسطة (٢)": "السرعة المتوسطة للذهاب والعودة",
  "numbers.fractions|الأعداد المحصورة بين صفر و١ (أ)": "الأُسّ يصغّر العدد بين صفر و١",
  "numbers.fractions|الأعداد المحصورة بين صفر و١ (ب)": "مربع العدد بين صفر و١ أصغر من ١",
  "numbers.fractions|الأعداد المحصورة بين صفر و١ (ج)": "مقلوب العدد بين صفر و١ أكبر من ١",
  "geometry.angles|ملحوظة هامة": "الزاوية التي لا يُذكر نوعها داخلية",
};
/* notes and warnings are rules of the data, but not something a lesson teaches */
const isNote = name => /^(ملحوظة|تنبيه|تحذير)/.test(name);

function buildModel() {
  const D = loadData();
  applyFixes(D);
  for (const [k, x] of Object.entries(EX)) if (!x.verify()) throw new Error(`EX «${k}»: its example does not compute`);
  for (const [k, x] of Object.entries(EXCEPT)) if (!x.verify()) throw new Error(`EXCEPT «${k}»: its example does not compute`);
  const units = ORDER.map((uk, ui) => {
    const u = D.BANK[uk];
    return { key: uk, n: ui + 1, title: u.title, lessons: u.lessons.map((l, li) => ({ unit: uk, unitTitle: u.title, unitN: ui + 1, n: li + 1, ...l })) };
  });
  const all = units.flatMap(u => u.lessons);
  for (const u of units) for (const l of u.lessons) l.unitLessons = u.lessons;
  for (const l of all) {
    const m = META[l.key];
    if (!m) throw new Error(`lesson ${l.unit}.${l.key} has no row in META (slug, topic, faq) — add one`);
    Object.assign(l, m, { url: `${SITE}/qudrat/${m.slug}.html`, href: `/qudrat/${m.slug}.html` });
    const tk = l.tk = l.unit + "." + l.key;
    const teach = D.TEACH[tk];
    if (!teach) throw new Error("no teaching cards for " + tk);
    const byN = new Map(l.rules.map(r => [r.n, r]));
    /* every rule's anchor: a slug when it is searched, else a hash of its name */
    const slugOf = new Map(m.faq.map(([name, , slug]) => [name, slug]));
    for (const r of l.rules) {
      r.id = slugOf.get(r.name) || RULE_IDS[tk + "|" + r.name] || "r-" + hash6(r.name); r.ex = EX[tk + "|" + r.name] || null;
      r.key = tk + ":" + r.n;
      r.except = EXCEPT[tk + "|" + r.name] || null; r.seePage = SEE_PAGE[tk + "|" + r.name] || null;
      /* `orig` is the data's name, which every table here is keyed by; `name` is what the page shows */
      r.orig = r.name; r.name = NAME_FIX[tk + "|" + r.name] || r.name;
    }
    const seen = new Set();
    l.chunks = teach.chunks.map(c => ({
      title: c.title,
      rules: c.steps.filter(s => s.type === "rule" && !seen.has(s.n) && seen.add(s.n)).map(s => {
        const r = byN.get(s.n);
        if (!r) throw new Error(`${tk}: card for rule ${s.n} has no rule in the bank`);
        if (s.formula !== r.formula) throw new Error(`${tk}: card ${s.n} formula differs from the bank`);
        r.card = s; r.fig = D.FIG[`${tk}:${s.n}`] || null;
        return r;
      }),
      checks: c.steps.filter(s => s.type === "check").map(s => ({ ...s, trap: checkTrap(s) })),
    }));
    /* the short lessons' fixed true / false items that are false: traps, after the chunk that
       teaches the first rule they belong to */
    for (const sl of (D.LEARN[tk] && D.LEARN[tk].lessons) || []) {
      for (const it of sl.items || []) {
        if (!it || typeof it !== "object" || it.t !== "tf" || it.a !== false || !it.big || !it.why) continue;
        const c = l.chunks.find(c => c.rules.some(r => (sl.rules || []).includes(r.n))) || l.chunks[l.chunks.length - 1];
        (c.learnTraps = c.learnTraps || []).push({ big: it.big, text: `«${plain(it.big)}» خطأ: ${plain(it.why)}` });
      }
    }
    /* each trap under the rule it is about: the rule of its chunk that shares the most words with
       it — the rule's name in the trap's question first, then its words in the question, then in the
       whole trap — when one scores more than any other; else the chunk's own «فخاخ هذا الجزء». (The
       explanation names the wrong rule too: «و ٥٦ عدد الهدايا» is a trap of the handshakes.) */
    for (const c of l.chunks) {
      c.free = [];
      const place = (text, ask, words) => {
        /* only the words that one rule of the chunk says and no other count */
        const own = r => { const others = c.rules.filter(x => x !== r).map(ruleWords); return w => !others.some(o => o.has(w)); };
        const hit = (set, ws, mine) => [...set].filter(w => ws.has(w) && mine(w)).length, any = () => true;
        const sc = c.rules.map(r => { const mine = own(r); return { r, n: 4 * hit(wordSet(r.name), ask, any) + 2 * hit(ruleWords(r), ask, any) + hit(ruleWords(r), words, mine) }; }).sort((a, b) => b.n - a.n);
        if (sc[0] && sc[0].n >= MARGIN && (!sc[1] || sc[0].n - sc[1].n >= MARGIN)) (sc[0].r.traps = sc[0].r.traps || []).push(text); else c.free.push(text);
      };
      for (const s of c.checks) if (s.trap) place(s.trap, wordSet(s.q), wordSet([s.q, ...s.choices, s.why].join(" ")));
      for (const t of c.learnTraps || []) place(t.text, wordSet(t.big), wordSet(t.text));
    }
    l.taught = l.chunks.flatMap(c => c.rules);
    l.memo = l.rules.filter(r => MEMO[r.orig] && !seen.has(r.n));
    l.rest = l.rules.filter(r => !seen.has(r.n) && !MEMO[r.orig]);
    l.short = (D.LEARN[tk] && D.LEARN[tk].lessons || []).map(s => plain(s.title));
    l.traps = l.chunks.flatMap(c => [...c.checks.map(s => s.trap).filter(Boolean), ...(c.learnTraps || []).map(t => t.text)]);
    l.top = m.faq.map(([name, q]) => {
      const r = l.rules.find(x => x.orig === name);
      if (!r) throw new Error(`${tk}: META faq names «${name}», which is no rule of the lesson`);
      return { r, q };
    });
    if (!l.taught.length) throw new Error(tk + ": no taught rule");
    const ids = l.rules.map(r => r.id);
    const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
    if (dup.length) throw new Error(`${tk}: two rules share the anchor ${dup.join(", ")}`);
  }
  all.forEach((l, i) => { l.prev = all[i - 1] || null; l.next = all[i + 1] || null; l.idx = i + 1; });
  /* a rule that is another lesson's subject (its short topic, or its headline rule): the probability
     lesson's «الوسط الحسابي» is the mean lesson's, the page meant to answer for it */
  for (const l of all) for (const r of l.rules) {
    const o = all.find(o => o !== l && (bare(r.name) === o.t || r.orig === o.top[0].r.orig));
    if (o) r.see = { l: o, r: o.rules.find(x => x.orig === r.orig) || o.top[0].r };
  }
  for (const k of Object.keys(EXCEPT)) { const [tk, name] = k.split("|"), l = all.find(l => l.tk === tk), r = l && l.rules.find(r => r.orig === name);
    if (!r) throw new Error(`EXCEPT «${k}»: no such rule in the data`);
    const o = r.except.see && l.rules.find(o => o.id === r.except.see);
    if (r.except.see && !o) throw new Error(`EXCEPT «${k}»: no rule #${r.except.see} in its lesson`);
    if (o) r.except = { ...r.except, seeName: o.name }; }
  /* a FAQ rule whose card's memory line, or a companion rule of its lesson («… إذا زادت عن ١٨٠°»),
     states the case that changes its answer, says it in the answer (EXCEPT) */
  for (const l of all) for (const { r } of l.top) {
    const hookCase = r.card && /باقي صفر|إذا|إن |زاد/.test(r.card.hook || "");
    const rw = new Set([...wordSet(r.name)].filter(w => w.length > 2));
    const companion = l.rules.find(o => o !== r && /(إذا|إن)\s+زاد/.test(o.formula) && [...wordSet(o.name)].some(w => rw.has(w)));
    if ((hookCase || companion) && !r.except) throw new Error(`${l.tk} «${r.name}»: ${companion ? `«${companion.name}» changes its answer` : `its card says «${r.card.hook}»`}, which its FAQ answer must say (EXCEPT)`);
  }
  for (const k of Object.keys(EX)) { const [tk, name] = k.split("|"); if (!all.some(l => l.tk === tk && l.rules.some(r => r.orig === name))) throw new Error(`EX «${k}»: no such rule in the data`); }
  for (const l of all) for (const r of l.rules) if (r.ex && r.ex.replace && r.fig) throw new Error(`${l.tk} «${r.name}»: the card's figure draws the example EX replaces`);

  /* questions: each one on one page only, and never one the mock-test page shows — the
     comparisons page first (every free one whose answer is «المعطيات غير كافية», then one a
     lesson, unit by unit in turn, to CMP_SHOWN in all), then three per lesson page, two per
     lesson on the methods page, and the rest of each lesson's own on its page, up to PRACTICE_MAX
     (the first three and the methods page's two stay what they were as the count grew) */
  const used = new Set(D.mockIds);
  const take = q => { used.add(q.id); return q; };
  const freeCmp = (l, ans) => l.questions.filter(q => q.format === "comparison" && !used.has(q.id) && (ans === 3 ? q.answer === 3 : q.answer !== 3))
    .sort((a, b) => Math.abs(a.difficulty - 2) - Math.abs(b.difficulty - 2));
  const insuffQs = [];
  for (const l of all) for (const q of freeCmp(l, 3)) insuffQs.push({ q: take(q), l });
  if (!insuffQs.length) throw new Error("no free comparison question answered «المعطيات غير كافية»");
  const comparisons = [], gave = new Set();
  for (let pass = 0; comparisons.length + insuffQs.length < CMP_SHOWN && pass < 12; pass++) {
    for (const u of units) {
      if (comparisons.length + insuffQs.length >= CMP_SHOWN) break;
      const l = u.lessons.find(l => !gave.has(l) && freeCmp(l, 0).length);
      if (l) { gave.add(l); comparisons.push({ q: take(freeCmp(l, 0)[0]), l }); }
    }
  }
  if (comparisons.length + insuffQs.length < CMP_SHOWN) throw new Error(`only ${comparisons.length + insuffQs.length} free comparison questions for ${CMP_SHOWN}`);
  comparisons.sort((a, b) => a.l.idx - b.l.idx);
  const pick = (l, n, prefer) => {
    const free = l.questions.filter(q => !used.has(q.id));
    const out = [];
    let cmp = 0;
    for (const id of prefer ? PREFER[l.tk] || [] : []) {
      const q = free.find(x => x.id === id);
      if (!q) throw new Error(`PREFER: ${id} is not a free question of ${l.tk}`);
      if (out.length < n && !out.includes(q)) { out.push(q); if (q.format === "comparison") cmp++; }
    }
    for (let round = 0; out.length < n && round < 10; round++) {
      for (const d of [1, 2, 3]) {
        if (out.length >= n) break;
        const q = free.find(x => x.difficulty === d && !out.includes(x) && (x.format !== "comparison" || cmp < 1));
        if (q) { out.push(q); if (q.format === "comparison") cmp++; }
      }
      if (round > 0) for (const q of free) if (out.length < n && !out.includes(q)) out.push(q);
    }
    if (out.length < n) throw new Error(`${l.key}: only ${out.length} free questions`);
    out.forEach(take);
    return out.sort((a, b) => a.difficulty - b.difficulty);
  };
  for (const l of all) l.practice = pick(l, 3, true);
  for (const l of all) l.methodQs = pick(l, 2);
  for (const l of all) {
    const n = Math.min(PRACTICE_MAX - l.practice.length, l.questions.filter(q => !used.has(q.id)).length);
    if (n > 0) l.practice = [...l.practice, ...pick(l, n)].sort((a, b) => a.difficulty - b.difficulty);
  }

  const totals = {
    units: units.length, lessons: all.length,
    rules: all.reduce((n, l) => n + l.rules.length, 0),
    questions: all.reduce((n, l) => n + l.questions.length, 0),
    cmp: all.reduce((n, l) => n + l.questions.filter(q => q.format === "comparison").length, 0),
  };
  return { D, units, all, comparisons, insuffQs, totals };
}

/* Is a formula written in symbols? It has a sign or a lone letter for a variable, and its words
   (two letters or more, «نق» and «ط» aside) are fewer than its signs, numbers and letters. */
function symbolic(f) {
  const toks = plain(f).split(/\s+/).filter(Boolean);
  const isWord = t => /[ء-ي]{2,}/.test(t.replace(/^(نق|ط)$/, "")) && !/^[(]?(نق|ط)[)²]*$/.test(t);
  const words = toks.filter(isWord).length, syms = toks.length - words;
  /* and no three words in a row, which is a sentence («اختيار عشوائي والترتيب غير هام») */
  const sentence = toks.some((t, i) => i >= 2 && isWord(t) && isWord(toks[i - 1]) && isWord(toks[i - 2]));
  return /[=×÷+−<>≤≥√^²³]|(^|\s)[ء-ي](\s|$)/.test(f) && syms > words && !sentence;
}
/* a rule as an answer: its words (and the symbols when they differ), then the card's example */
/* the example that answers for a rule: the one EX adds (it completes or corrects the card's),
   else the card's own */
const exampleOf = r => r.ex ? r.ex.ex : r.card ? r.card.example : null;
/* What a rule's «when» line is. Most say when to use the rule; 23 of the data's are something
   else, and «متى تستخدمه: مثال: ٢٫٤٥ + ١٫٢٠ = ٣٫٦٥» answers «when» with a sum: an example (it opens
   on «مثال:» or is a worked line, a number then «=», «←» or «⇐»), the shape of a sum in a question
   («١ + ٢ + ٣ + … + س»), the first terms of a list («٢ ، ٣ ، ٥ ، ٧ …»), or the order of a table's
   pairs («(المجموع / زاوية المنتظم)»). Each is printed under its own label. */
function whenOf(r) {
  const w = plain(r.when);
  if (/^مثال\s*:?/.test(w)) return { lab: "مثال", text: w.replace(/^مثال\s*:?\s*/, ""), ex: true };
  if (/^[٠-٩√(]/.test(w) && /[=←⇐]/.test(w)) return { lab: "مثال", text: w, ex: true };
  if (/^[٠-٩]/.test(w) && /\.\.\.|…/.test(w)) return /\+/.test(w) ? { lab: "شكله في السؤال", text: w } : { lab: "أوّلها", text: w };
  if (/^\([^٠-٩]*\)$/.test(w)) return { lab: "ترتيب القيم", text: w.slice(1, -1) };
  return { lab: "متى تستخدمه", text: w };
}
/* the line under a rule: «متى تستخدمه:», or what the data's line really is; an example says
   «مثال آخر» when the card already gives one */
const whenHtml = (r, hasEx) => { const k = whenOf(r);
  return `  <p><span class="lab">${k.ex && hasEx ? "مثال آخر" : k.lab}:</span> ${T(k.text)}</p>
`; };
/* A formula's own inline example («أ^م × أ^ن = أ^(م+ن) مثال: ٤³ × ٤⁵ = ٤⁸») is cut off when the
   answer gives an example of its own, so «مثال:» is said once. An angle named by its number in a
   figure («ق(٣) = ق(٥)») is never an answer's symbols: an answer is read without the figure. */
const noInlineEx = f => f.replace(/\s*[،,]?\s*مثال:[\s\S]*$/, "").trim();
const FIG_NUM = /ق\([٠-٩]\)/;
/* Does the formula say more than its words? Not when it is the same line reworded: their letters
   match in order by 0.7 or more («الاحتمال = عدد ما تريده ÷ عدد كل النواتج» against «… عدد نواتج
   الحدث ÷ عدد النواتج كلها»), unless it brings a term the words do not have («م.م.أ»); nor when
   every word of it is in the words already, which drops a qualifier («القاعدة × الارتفاع» after
   «القاعدة × الارتفاع العمودي»). */
const toks = t => plain(t).replace(/[«»().،:؟!—]/g, " ").split(/\s+/).filter(Boolean);
function lcs(a, b) { const d = Array(b.length + 1).fill(0);
  for (const x of a) { let prev = 0; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = x === b[j - 1] ? prev + 1 : Math.max(d[j], d[j - 1]); prev = t; } }
  return d[b.length]; }
const likeness = (a, b) => { const x = [...plain(a)], y = [...plain(b)]; return 2 * lcs(x, y) / (x.length + y.length || 1); };
const bareWord = t => t.replace(/^(وال|ال|و)(?=.{2})/, "");
function saysMore(f, w) {
  const ws = new Set(toks(w).map(bareWord));
  const fresh = toks(f).filter(t => /[ء-ي]/.test(t)).filter(t => !ws.has(bareWord(t)));
  if (!fresh.length) return false;
  /* a new term: an abbreviation («م.م.أ») or a letter for a variable */
  const term = fresh.some(t => /^[ء-ي](\.[ء-ي])+\.?$|^[ء-ي][₀-₉]?$/.test(t));
  return likeness(f, w) < 0.7 || term;
}
function ruleAnswer(r) {
  const cond = (r.ex && r.ex.cond ? " " + endStop(plain(r.ex.cond)) : "") + (r.except ? " " + endStop(plain(r.except.text)) : ""), ex = exampleOf(r);
  const tailEx = ex ? ` مثال: ${endStop(plain(ex))}` : "";
  const fOf = () => { const f = plain(r.formula); return tailEx ? noInlineEx(f) || f : f; };
  if (r.card) {
    const w = plain(r.card.plain), f = fOf();
    if (w === f || FIG_NUM.test(f)) return `${endStop(w)}${cond}${tailEx}`;
    /* the formula another way only when it is one (an equation or an inequality), not a phrase
       of when to use it («اختيار عشوائي والترتيب غير هام») */
    if (symbolic(f)) return `${endStop(`${w} (بالرموز: ${f})`)}${cond}${tailEx}`;
    return `${endStop(w)}${/[=<>≤≥×÷]/.test(f) && saysMore(f, w) ? ` وبصيغة أخرى: ${endStop(f)}` : ""}${cond}${tailEx}`;
  }
  const k = whenOf(r);
  /* an example in place of «when»: said once, as the answer's example */
  if (k.ex) return `${endStop(fOf())}${cond}${tailEx || ` مثال: ${endStop(k.text)}`}`;
  return `${endStop(fOf())}${cond} ${k.lab}: ${endStop(k.text)}${tailEx}`;
}
/* the formula alone, for a description: the part after its last colon when that part is the
   equation («ربّع ربّع و اجمع ثم خذ الجذر: الوتر = √(أ² + ب²)» → «الوتر = √(أ² + ب²)») */
const cleanF = r => { const f = plain(r.formula), i = f.lastIndexOf(":"), after = f.slice(i + 1).trim();
  return i > 0 && /=/.test(after) && !/=/.test(f.slice(0, i)) && /^[ء-ي]/.test(after) ? after : f; };
/* the rule in one line, for a lead or a description */
const ruleLine = r => plain(r.card ? r.card.plain : r.formula);

/* ------------------------------------------------------------------ page parts */
/* The site's Organization and WebSite, copied node for node from about.html (the page about
   us, whose node says who we are and that we are not ETEC's «اختبارات قدراتي»), so every page
   states one entity: engines merge nodes by @id, and a cut-down copy here would say less. A
   change to about.html's nodes makes these pages out of date until this build runs again. */
function siteNodes() {
  const html = fs.readFileSync(path.join(ROOT, "about.html"), "utf8");
  const nodes = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .flatMap(m => { const j = JSON.parse(m[1]); return j["@graph"] || [j]; });
  const get = id => { const n = nodes.find(x => x["@id"] === SITE + id); if (!n) throw new Error(`about.html has no JSON-LD node ${SITE + id}`); const { "@context": _, ...rest } = n; return rest; };
  const org = get("/#org");
  for (const k of ["name", "alternateName", "url", "logo", "description", "disambiguatingDescription"]) if (!org[k]) throw new Error(`about.html's Organization has no ${k}`);
  return { ORG: org, WEBSITE: get("/#website") };
}
const { ORG, WEBSITE } = siteNodes();
const HUB_URL = SITE + "/qudrat/";
/* the hub as every page names it: the same name, url and description on the hub and on each
   lesson page that is part of it, so the node never says two things */
const hubDesc = M => fit([`دروس القسم الكمي في قدراتي: ${nLessons(M.totals.lessons)} في ${toAr(M.totals.units)} وحدات، لكل درس قوانينه بالصيغة والمثال وأسئلة أصلية محلولة. ${M.units.map(u => plain(u.title)).join("، ")}.`,
  `دروس القسم الكمي في قدراتي: ${nLessons(M.totals.lessons)} في ${toAr(M.totals.units)} وحدات، لكل درس قوانينه بالصيغة والمثال وأسئلة أصلية محلولة، مجاناً.`]);
const hubNode = M => ({ "@type": "CollectionPage", "@id": HUB_URL + "#collection", name: "دروس القسم الكمي في اختبار القدرات", url: HUB_URL, description: hubDesc(M) });
/* The font: Baloo Bhaijaan 2 (the release Google Fonts publishes, OFL, no reserved name; the
   licence sits beside it, qudrat/assets/OFL.txt), cut to Arabic, Latin, digits and the maths
   signs, its weight axis kept from 500 to 800 (60 KB). Every content page of the site loads
   this one file, so one download serves them all. Self-hosted and preloaded, it arrives before
   the first paint, so the text never reflows when it swaps in: with Google's CSS loaded without
   blocking, Lighthouse measured CLS 0.23 to 0.58 on these pages; with it blocking, FCP 2.9 s;
   and Google's two files leave √ ← ≈ ∛ to a fallback font, which this cut carries.
   Made from assets/fonts/baloo-bhaijaan-2.ttf with fontTools:
     fontTools.varLib.instancer: wght (500, 800), then pyftsubset --flavor=woff2 --no-hinting
     --desubroutinize --layout-features=* --unicodes=U+0020-007E,U+00A0,U+00AB,U+00B0,
     U+00B2-00B3,U+00B7,U+00B9,U+00BB-00BD,U+00D7,U+00F7,U+0600-06FF,U+200C-200F,U+2010-2027,
     U+2030-205E,U+2070-209F,U+2150-215F,U+2190-21FF,U+2212,U+221A-221B,U+2248,U+2260-2265,U+FD3E-FD3F */
const FONT = "/qudrat/assets/baloo-bhaijaan-2.woff2";
/* the file's own hash as ?v=, so the host may cache it for a year (vercel.json: /qudrat/assets/*
   with ?v= is immutable); css/content.css's @font-face must name the same URL, or the preload
   and the face are two downloads */
const FONT_URL = FONT + "?v=" + crypto.createHash("sha1").update(fs.readFileSync(path.join(ROOT, FONT))).digest("hex").slice(0, 8);
const crumbLd = (pageUrl, trail) => ({ "@type": "BreadcrumbList", "@id": pageUrl + "#breadcrumb",
  itemListElement: trail.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, ...(c.url ? { item: c.url } : {}) })) });
const faqLd = (pageUrl, faq) => ({ "@type": "FAQPage", "@id": pageUrl + "#faq",
  mainEntity: faq.map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
/* No Quiz markup. The solved questions are on the page as text, which is what answer engines
   read; the markup would add no feature anywhere: Google removed practice problems from Search
   (announced November 2025, its documentation removed on 2026-01-06), and its Education Q&A
   takes only eduQuestionType "Flashcard", which multiple-choice questions are not, and not in
   Arabic. The brief allowed Quiz only where it matches Google's documentation, so the audit below
   refuses it. */
const imgUrls = name => ["16x9", "4x3", "1x1"].map(r => `${SITE}/qudrat/img/${name}-${r}.png`);

function crumbHtml(trail) {
  return `<nav class="crumb" aria-label="مسار الصفحة"><ol>
${trail.map((c, i) => i === 0
    ? `  <li><a href="/"><img src="/assets/app-icon/icon-192.webp" width="22" height="22" alt="">قدراتي</a></li>`
    : c.href ? `  <li><a href="${c.href}">${esc(c.name)}</a></li>` : `  <li><span aria-current="page">${esc(c.name)}</span></li>`).join("\n")}
</ol></nav>`;
}

function head({ title, desc, url, type, ld, cssV, img, imgAlt, extra }) {
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": ld }, null, 1);
  if (json.includes("</")) throw new Error("json-ld would close its script tag");
  const og = `${SITE}/qudrat/img/${img}-16x9.png`;
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="theme-color" content="#58CC02">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="قدراتي Qudrati">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="675">
<meta property="og:image:alt" content="${esc(imgAlt)}">
<meta property="og:locale" content="ar_SA">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${og}">
<link rel="preload" href="${FONT_URL}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/content.css?v=${cssV}">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/app-icon/favicon-32.png">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/app-icon/apple-touch-icon.png">
<script type="application/ld+json">
${json}
</script>
${extra || ""}</head>`;
}

/* the site's public pages, in the footer of every generated page */
const SITE_LINKS = [
  ["/", "قدراتي — العب وتدرّب على القسم الكمي"],
  ["/welcome", "تعرّف على قدراتي"],
  ["/qudrat/tasis.html", "تأسيس القدرات كمي من الصفر: خطة مجانية"],
  ["/qudrat/", "دروس القسم الكمي في القدرات"],
  ["/qudrat/laws.html", "قوانين القدرات كمي"],
  ["/qudrat/top-laws.html", "أهم قوانين القدرات كمي: الأكثر تكراراً"],
  ["/qudrat/rules/", "قوانين القدرات بالتفصيل: صفحة لكل قانون"],
  ["/qudrat/tables.html", "جداول التأسيس للقدرات"],
  ["/qudrat/comparisons.html", "أسئلة المقارنة في القدرات"],
  ["/qudrat-methods.html", "أسئلة قدرات كمي مع طريقة الحل"],
  ["/qudrat-mock-test.html", "اختبار قدرات كمي تجريبي مجاني"],
  ["/qudrat-resources.html", "أفضل مواقع التدريب على القدرات: مقارنة"],
  ["/qudrat-kami.html", "دليل القسم الكمي في اختبار القدرات"],
  ["/qudrat-score.html", "حساب درجة القدرات وتوزيع الدرجات"],
  ["/about.html", "عن قدراتي وطريقة كتابة الأسئلة"],
  ["/privacy.html", "الخصوصية"],
];
function foot(self, date) {
  return `
<footer class="foot">
  <h2>صفحات قدراتي</h2>
  <ul class="links">
${SITE_LINKS.filter(([h]) => h !== self).map(([h, t]) => `    <li><a href="${h}">${t}</a></li>`).join("\n")}
  </ul>
  <p class="note">قدراتي (learnqudrati.com) لعبة مستقلة للتدريب على القسم الكمي في اختبار القدرات العامة، غير تابعة لهيئة تقويم التعليم والتدريب وغير معتمدة منها، وليست <a href="${SRC.qudratiTests.url}" rel="noopener">«اختبارات قدراتي»</a> التي تقدّمها الهيئة لطلاب الصفوف من الثالث الابتدائي إلى الأول الثانوي. أسئلتها أصلية بأسلوب الاختبار ولا تمثّل أسئلة الاختبار الفعلية. <a href="/about.html#method">كيف تُكتب الأسئلة وتُراجع</a>.</p>
  <p class="updated">آخر تحديث: <time datetime="${date}">${arDate(date)}</time></p>
</footer>`;
}

/* the call to play opens "/", the game itself (2026-12-15; the front page is at /welcome) */
function cta(h, p) {
  return `
<section class="cta" aria-labelledby="cta-h">
  <img src="/assets/app-icon/icon-192.webp" width="72" height="72" alt="">
  <h2 id="cta-h">${h}</h2>
  <p>${p}</p>
  <a class="btn" href="${SITE}/">ابدأ التدريب مجاناً</a>
</section>`;
}
/* the call to play, early on the page, in the flow (no bar, no overlay) */
const ctaIn = line => `<aside class="cta-in" aria-label="تدرّب في قدراتي">
  <p>${line}</p>
  <a class="btn" href="${SITE}/">ابدأ التدريب مجاناً</a>
</aside>`;
/* back up to the page's index, at the end of each unit on the long pages */
const upLink = t => `    <p class="up"><a href="#toc">↑ ${t}</a></p>`;
const REPORT = `<p class="note report">وجدت خطأ في سؤال أو حل؟ <a href="/about.html#corrections">هكذا تبلّغ عنه وهكذا نصحّحه</a>.</p>`;

/* A question's heading says what it asks, as a search for it would (a number alone, «السؤال ١»,
   labels nothing): its stem when short, else the stem's last question, else the stem cut at a
   word; a comparison names its two values. */
const HEAD_MAX = 90;
function qHeadText(q) {
  const cut = t => { if (t.length <= HEAD_MAX) return t; const w = t.slice(0, HEAD_MAX).replace(/\s+\S*$/, ""); return w + "…"; };
  if (q.format === "comparison") {
    /* the stem's own condition, if it has one, then the two values */
    const vs = `${plain(q.value1)} و${plain(q.value2)}`, st = plain(q.stem), both = `قارن بين ${vs}`;
    const full = /^قارن بين القيمتين:?$/.test(st) ? both : /قارن بين\s*:?$/.test(st) ? st.replace(/\s*قارن بين\s*:?$/, ` قارن بين ${vs}`) : null;
    if (full && full.length <= HEAD_MAX) return full;
    /* a stem that is no «… قارن بين:» lead-in names both values in the heading */
    if (!full && `${st.replace(/:$/, "")}: ${both}`.length <= HEAD_MAX) return `${st.replace(/:$/, "")}: ${both}`;
    if (both.length <= HEAD_MAX) return both;
    /* values too long for a heading: the stem's condition, and «قارن بين القيمتين» — never «قارن
       بين (الشرط)», which reads as if the condition were the values */
    const cond = st.match(/^قارن بين\s*\(([^()]+)\)\s*:?$/);
    const ask = cond ? `${cond[1]}، قارن بين القيمتين` : st.replace(/\s*قارن بين\s*:?$/, " قارن بين القيمتين");
    return ask.length <= HEAD_MAX && /قارن بين القيمتين$/.test(ask) ? ask : cut(st.replace(/:$/, ""));
  }
  const st = plain(q.stem);
  if (st.length <= HEAD_MAX) return st;
  const asks = st.split(/(?<=[.؟!])\s+/).filter(x => /؟\s*$/.test(x));
  const last = asks[asks.length - 1];
  return last && last.length <= HEAD_MAX && last.length >= 20 ? last : cut(st);
}
/* a choice the student can pick, without script: a radio in its label; once one is picked the
   CSS marks the right one (li.c) green and a wrong pick red, and «اعرض الحل» shows the steps */
const pickInput = (name, i) => `<label><input type="radio" name="${name}" value="${i}">`;
function questionHtml(q, label, from, CMP) {
  const answerText = q.format === "comparison" ? CMP[q.answer] : q.choices[q.answer];
  const choices = q.format === "comparison" ? CMP : q.choices;
  if (answerText == null) throw new Error("bad answer index in " + q.id);
  const isSvg = q.figure && /^\s*<svg/.test(q.figure);
  /* a short stem is the heading itself, said once */
  const whole = qHeadText(q) === plain(q.stem);
  return `<article class="qcard" id="q-${q.id}">
  <h3><span class="qn">${label}:</span> ${T(qHeadText(q))}</h3>
${from ? `  <p class="qfrom">من درس <a href="${from.href}">${esc(from.title)}</a></p>
` : ""}${q.figure ? `  <div class="qfig"${isSvg ? ' role="img" aria-label="الشكل المرافق للسؤال"' : ""}>${isSvg ? svgFig(q.figure) : q.figure}</div>\n` : ""}${whole ? "" : `  <p class="stem">${T(q.stem)}</p>`}
${q.format === "comparison" ? `  <div class="cmp"><div><span>القيمة الأولى:</span> <b>${T(q.value1)}</b></div><div><span>القيمة الثانية:</span> <b>${T(q.value2)}</b></div></div>\n` : ""}  <ol class="choices pick">
${choices.map((c, i) => `    <li${i === q.answer ? ' class="c"' : ""}>${pickInput("a-" + q.id, i)} <span class="l">${LETTERS[i]}</span> <span>${T(c)}</span></label></li>`).join("\n")}
  </ol>
  <details>
    <summary>اعرض الحل</summary>
    <div class="ans">
      <p class="ok">الإجابة الصحيحة: (${LETTERS[q.answer]}) ${T(answerText)}</p>
${q.solution.split("\n").filter(Boolean).map(s => `      <p>${T(s)}</p>`).join("\n")}
    </div>
  </details>
</article>`;
}

/* The eight angles of two parallels and a transversal, numbered as the parallel-lines rules number
   them (ق(١) … ق(٨)): at each crossing ١ and ٢ above the line, ٣ and ٤ under it, going round; ١ and
   ٤ on the right of the transversal. Read back from the rules themselves: ١ = ٥ (corresponding),
   ٣ = ٥ (alternate), ٤ + ٥ = ١٨٠ (co-interior), ١ = ٧ and ١ + ٨ = ١٨٠ (outside the parallels).
   Drawn in the cards' house style (tools/teach_figures.py). */
const ANGLE_FIG_ID = "angle-numbers";
function angleFig() {
  const top = 40, bot = 104, a = [206, 8], b = [118, 138];
  const atY = y => a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]);
  const len = Math.hypot(a[0] - atY(top), a[1] - top), u = [(a[0] - atY(top)) / len, (a[1] - top) / len];
  /* each angle between two rays: label on its bisector, further out in the narrow ones */
  const rays = { 1: [[1, 0], u], 2: [u, [-1, 0]], 3: [[-1, 0], [-u[0], -u[1]]], 4: [[-u[0], -u[1]], [1, 0]] };
  const f = n => n.toFixed(1);
  const labels = [];
  for (const [base, y] of [[0, top], [4, bot]]) for (const [k, [p, q]] of Object.entries(rays)) {
    const bx = p[0] + q[0], by = p[1] + q[1], m = Math.hypot(bx, by), wide = p[0] * q[0] + p[1] * q[1] < 0, d = wide ? 15 : 21;
    labels.push(`<text x="${f(atY(y) + bx / m * d)}" y="${f(y + by / m * d + 4.5)}">${toAr(base + +k)}</text>`);
  }
  return `<svg viewBox="0 0 280 146" width="280" stroke="#4B4B4B" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">` +
    `<line x1="40" y1="${top}" x2="262" y2="${top}"/><line x1="40" y1="${bot}" x2="262" y2="${bot}"/><line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>` +
    `<path d="M48 ${top - 5} L54 ${top} L48 ${top + 5}"/><path d="M48 ${bot - 5} L54 ${bot} L48 ${bot + 5}"/>` +
    `<g font-size="13" font-weight="700" stroke="none" fill="#4B4B4B" text-anchor="middle">${labels.join(" ")} </g></svg>`;
}
const ANGLE_FIG = `<figure class="fig nums" id="${ANGLE_FIG_ID}">
  <div role="img" aria-label="مستقيمان متوازيان يقطعهما قاطع. عند المستقيم الأول الزاويتان ١ و٢ فوقه و٣ و٤ تحته، وعند الثاني ٥ و٦ فوقه و٧ و٨ تحته بالترتيب نفسه، و١ و٤ و٥ و٨ على يمين القاطع.">${angleFig()}</div>
  <figcaption>ترقيم الزوايا الثماني الذي تستخدمه قوانين التوازي: ق(١) إلى ق(٤) عند المستقيم الأول، وق(٥) إلى ق(٨) عند الثاني بالترتيب نفسه.</figcaption>
</figure>`;
const formulaHtml = r => `<p class="f"><span class="k">القانون:</span> ${T(r.formula)}</p>`;
function ruleCard(r) {
  const c = r.card, memo = memoRows(r);
  const showPlain = plain(c.plain) !== plain(r.formula);
  return `<section class="rule" id="${r.id}" aria-labelledby="${r.id}-h">
  <h3 id="${r.id}-h">${T(r.name)}</h3>
  ${memo ? memoTable(r, memo) : formulaHtml(r)}
${showPlain ? `  <p><span class="lab">بالكلمات:</span> ${T(c.plain)}</p>\n` : ""}  <p>${T(c.say)}</p>
${r.fig ? `  <div class="fig" role="img" aria-label="${esc(plain("رسم يوضّح: " + c.example))}">${svgFig(r.fig)}</div>\n` : ""}${condHtml(r)}  <p><span class="lab">مثال:</span> ${T(r.ex && r.ex.replace ? r.ex.ex : c.example)}</p>
${r.ex && !r.ex.replace ? `  <p><span class="lab">مثال كامل:</span> ${T(r.ex.ex)}</p>
` : ""}${whenHtml(r, true)}  <p class="hook"><span class="lab">تذكّر:</span> ${T(c.hook)}</p>
${seeHtml(r)}${rulePageLink(r)}${trapsHtml(r.traps)}</section>`;
}
/* a rule with no teaching card: its own heading, its formula and when to use it */
function ruleMini(r) {
  return `<section class="rule sm" id="${r.id}" aria-labelledby="${r.id}-h">
  <h3 id="${r.id}-h">${T(r.name)}</h3>
  ${formulaHtml(r)}
${condHtml(r)}${r.ex ? `  <p><span class="lab">مثال:</span> ${T(r.ex.ex)}</p>
` : ""}${whenHtml(r, !!r.ex)}${seeHtml(r)}${rulePageLink(r)}${trapsHtml(r.traps)}</section>`;
}
/* a condition the data's line leaves out */
/* `base`: the lesson page's path when the line is drawn on another page (a rule page), so the companion rule's link still lands */
const condHtml = (r, base = "") => (r.ex && r.ex.cond ? `  <p class="cond"><span class="lab">الشرط:</span> ${T(r.ex.cond)}</p>
` : "") + (r.except ? `  <p class="cond"><span class="lab">انتبه:</span> ${T(r.except.text)}${r.except.see ? ` (<a href="${base}#${r.except.see}">${esc(r.except.seeName)}</a>)` : ""}</p>
` : "");
/* the formula in a table cell, with its condition */
const formulaCell = r => T(r.formula) + (r.ex && r.ex.cond ? ` <span class="cond">(${T(r.ex.cond)})</span>` : "")
  + (r.except ? ` <span class="cond">(${T(r.except.text.replace(/:[\s\S]*$/, ""))})</span>` : "");

function memoTable(r, memo) {
  return `<div class="tw"><table class="memo">
    <caption>${T(r.name)} في القدرات</caption>
    <thead><tr>${memo.heads.map(h => `<th scope="col">${h}</th>`).join("")}</tr></thead>
    <tbody>
${memo.rows.map(row => `      <tr>${row.map(c => `<td>${T(c)}</td>`).join("")}</tr>`).join("\n")}
    </tbody>
  </table></div>`;
}
function checkHtml(s) {
  return `<div class="check">
  <p class="q"><span class="lab">جرّب بنفسك:</span> ${T(s.q)}</p>
  <ul class="chips pick">${s.choices.map((c, i) => `<li${i === s.answer ? ' class="c"' : ""}>${pickInput("c-" + hash6(s.q + "|" + s.choices.join("|")), i)} <span>${T(c)}</span></label></li>`).join("")}</ul>
  <details><summary>الجواب</summary><div class="ans"><p class="ok">${T(s.choices[s.answer])}</p><p>${T(s.why)}</p></div></details>
</div>`;
}
const trapHtml = t => `<p class="trap"><span class="lab">الفخ:</span> ${T(t)}</p>`;
/* the traps of a rule sit in its card; the ones no single rule owns close the chunk under their
   own heading, so none reads as part of the card above it */
const trapsHtml = ts => ts && ts.length ? `  <div class="traps">\n${ts.map(t => "  " + trapHtml(t)).join("\n")}\n  </div>\n` : "";
function chunkHtml(c) {
  return [
    ...c.rules.map(ruleCard),
    ...c.checks.filter(s => !s.trap).map(checkHtml),
    ...(c.free.length ? [`<div class="traps free">\n  <h4>فخاخ هذا الجزء</h4>\n${c.free.map(trapHtml).join("\n")}\n</div>`] : []),
  ].join("\n");
}
/* a rule that is another lesson's whole subject points to that lesson */
const seeHtml = r => r.see ? `  <p class="see"><span class="lab">الشرح الكامل:</span> <a href="${r.see.l.href}#${r.see.r.id}">${esc(r.see.l.h)}</a></p>\n`
  : r.seePage ? `  <p class="see"><span class="lab">الشرح الكامل:</span> <a href="${r.seePage[0]}">${esc(r.seePage[1])}</a></p>\n` : "";

/* ------------------------------------------------------------------ lesson page */
function lessonFaq(l) {
  const faq = [{ q: `ما أهم قوانين ${l.t} في القدرات؟`,
    a: `أهمها ${joinTitles(l.top.map(x => bare(x.r.name)).slice(0, -1))} و${bare(l.top[l.top.length - 1].r.name)}. وفي هذه الصفحة ${nRules(l.rules.length)} للدرس، كل قانون تحت عنوانه بصيغته ومتى تستخدمه.` }];
  for (const { r, q } of l.top) {
    const a = ruleAnswer(r);
    /* an answer about «المعطيات غير كافية» must show a case that is not enough, never one that is */
    if (/غير كافية/.test(q) && !/المعطيات غير كافية\.$/.test(a)) throw new Error(`${l.tk}: the FAQ «${q}» ends on an example that is not «المعطيات غير كافية»: ${a}`);
    faq.push({ q, a });
  }
  if (l.traps[0]) faq.push({ q: `ما الفخ في أسئلة ${l.t} في القدرات؟`, a: endStop(plain(l.traps[0])) });
  if (l.tricks && l.tricks[0]) faq.push({ q: `كيف أحل أسئلة ${l.t} بسرعة في القدرات؟`, a: endStop(plain(l.tricks[0])) });
  return faq;
}
/* What reads badly in a title or a description, or null. A title is cut at «—» and «|»: no
   word may stand in two of its parts («قوانين الدائرة في القدرات — قوانين وأسئلة محلولة»).
   A description: no pair of words twice («مساحة الدائرة — مساحة الدائرة»), one colon at most,
   no «و» standing alone before a word. */
const STOP = new Set(["في", "و", "من", "مع", "قدراتي", "القدرات", "قدرات", "كمي", "الكمي", "على", "إلى", "أو"]);
const words = s => plain(s).replace(/[«»().،:؟!—|/]/g, " ").split(/\s+/).filter(Boolean)
  .map(w => w.replace(/^(وال|بال|ال|و)(?=.{3})/, "").replace(/^قوانين$/, "قانون"));
function badTitle(t) {
  const parts = t.split(/\s[—|]\s/).map(p => new Set(words(p).filter(w => !STOP.has(w) && w.length > 2)));
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) for (const w of parts[i]) if (parts[j].has(w)) return `«${w}» in two parts of the title`;
  return null;
}
function badDesc(d) {
  if ((d.match(/:/g) || []).length > 1) return "two colons";
  if (/(^|\s)و\s+[ء-ي]/.test(d)) return "«و» standing alone";
  /* a phrase said again within three words, with no sign between («مساحة الدائرة — مساحة
     الدائرة», «ضرب الأعداد العشرية وقسمة الأعداد العشرية»); a formula may repeat a term
     («ط × نصف القطر × نصف القطر») and a law may name its own term («… : عدد المصافحات =») */
  const ws = plain(d).replace(/[«»(),،:؟!—–|/]|\.(?=\s|$)/g, " ").split(/\s+/).filter(Boolean);
  for (let i = 1; i < ws.length; i++) {
    if (ws[i] === ws[i - 1] && !/^[٠-٩]+$/.test(ws[i])) return `«${ws[i]}» twice in a row`;
    for (let j = i + 2; j <= i + 4 && j < ws.length; j++) {
      if (ws[j] !== ws[i] || ws[j - 1] !== ws[i - 1] || STOP.has(ws[i]) || /^[٠-٩=×÷+−←]+$/.test(ws[i]) || /^[=×÷+−←]$/.test(ws[i - 1])) continue;
      if (!ws.slice(i + 1, j - 1).some(w => /^[=×÷+−←]$/.test(w))) return `«${ws[i - 1]} ${ws[i]}» twice`;
    }
  }
  return null;
}
/* the first of these that fits in 158 characters and reads well */
const fit = (list, max = 158) => {
  const why = [];
  for (const x of list.map(plain)) { const bad = x.length > max ? `${x.length} characters` : badDesc(x); if (!bad) return x; why.push(`${bad}: ${x}`); }
  throw new Error("no description fits:\n  " + why.join("\n  "));
};

/* the rule sections of a page, and how many of them show a labelled example */
function exampleCount(html) {
  const secs = html.split('<section class="rule').slice(1).map(x => x.slice(0, x.indexOf("</section>")));
  return { secs: secs.length, ex: secs.filter(x => /<span class="lab">مثال[^<:]*:<\/span>/.test(x)).length };
}
function lessonPageCounted(l, M, dates, cssV) {
  let html = lessonPage(l, M, dates, cssV), c = exampleCount(html);
  if (c.secs !== l.rules.length) throw new Error(`${l.slug}: ${c.secs} rule sections for ${l.rules.length} rules`);
  if (c.ex !== l.nEx) { l.nEx = c.ex; html = lessonPage(l, M, dates, cssV); c = exampleCount(html); }
  if (c.ex !== l.nEx) throw new Error(`${l.slug}: says ${l.nEx} rules with an example, shows ${c.ex}`);
  return html;
}
/* META `sum`: the lesson's searched rules in one table at the top, each row linked to its section.
   An entry is a rule id, or { name, f, of } for a line the page derives from rule `of` */
function sumTable(l) {
  const rows = l.sum.ids.map(x => {
    if (typeof x === "object") {
      const r = l.rules.find(y => y.id === x.of);
      if (!r) throw new Error(`${l.slug}: sum row «${x.name}» comes from ${x.of}, which is not a rule of the lesson`);
      return `      <tr><th scope="row">${T(x.name)}</th><td>${T(x.f)}</td></tr>`;
    }
    const r = l.rules.find(y => y.id === x);
    if (!r) throw new Error(`${l.slug}: sum names ${x}, which is not a rule of the lesson`);
    return `      <tr><th scope="row"><a href="#${r.id}">${T(r.name)}</a></th><td>${T(r.formula)}</td></tr>`;
  });
  return `  <div class="tw"><table class="laws">
    <caption>${esc(l.sum.cap)} باختصار</caption>
    <thead><tr><th scope="col">القانون</th><th scope="col">الصيغة</th></tr></thead>
    <tbody>
${rows.join("\n")}
    </tbody>
  </table></div>
`;
}
function lessonPage(l, M, dates, cssV) {
  const url = l.url, head1 = l.top[0].r;
  /* «قوانين الدائرة …» already says «قوانين»: its suffix says what else the page has */
  const titles = l.h.length <= 38 ? ["قوانين وأسئلة محلولة", "شرح وأسئلة محلولة", "قوانين وأمثلة محلولة", "شرح وأمثلة محلولة"].map(x => `${l.h} — ${x} | قدراتي`) : [`${l.h} | قدراتي`];
  const title = titles.find(t => !badTitle(t));
  if (!title) throw new Error(`${l.slug}: ${badTitle(titles[0])}: ${titles[0]}`);
  /* the rules shown with a «مثال» line, counted on the page itself (lessonPageCounted): a short
     card's «متى تستخدمه» that is really an example shows one too */
  const nCards = l.nEx != null ? l.nEx : l.rules.filter(r => exampleOf(r)).length;
  const tail = `${nRules(l.rules.length)} بصيغها ومتى تُستخدم، ${nCards === l.rules.length ? "كلها" : toAr(nCards) + " منها"} بمثال، و${nQsA(l.practice.length, "hal")}.`;
  const tailShort = `${nRules(l.rules.length)} و${nQsA(l.practice.length, "hal")}.`;
  const sep = /:/.test(l.h) ? " — " : ": ";
  /* `open1` (META) words the opening for a page searched for something else than its first rule's name */
  const O1 = l.open1 || {};
  const name1 = O1.name || bare(head1.name), line1 = O1.line ? O1.line(head1) : ruleLine(head1);
  /* the rule's line already names it («مساحة الدائرة = …»): say it once */
  const body1 = line1.includes(name1) || l.h.includes(name1) || /^حكم\s/.test(name1) ? line1 : `${name1} — ${line1}`;
  /* a table or a list to memorise is no «قانون» («جدول الأسس المشهورة», «الجذور التربيعية المشهورة») */
  const lawOf = O1.law || (/^(قانون|قوانين|قاعدة|حكم|جدول)\s|المشهورة$/.test(name1) ? name1 : `قانون ${name1}`);
  const desc = fit([
    ...(sep === ": " ? [`${l.h}: ${body1}. ${tail}`, `${l.h}: ${body1}. ${tailShort}`, `${l.h}: ${name1} — ${cleanF(head1)}. ${tailShort}`] : []),
    ...(l.descNames ? [] : [`${lawOf} في القدرات: ${cleanF(head1)}. ${tail}`, `${lawOf} في القدرات: ${cleanF(head1)}. ${tailShort}`]),
    `${l.h}${sep}${joinTitles(l.top.slice(0, 3).map(x => bare(x.r.name)))}. ${tail}`,
    `${l.h}${sep}${name1} و${bare((l.top[1] || l.top[0]).r.name)}. ${tail}`,
    `${l.h}. ${tail}`,
  ]);
  const faq = lessonFaq(l);
  const trail = [{ name: "قدراتي", url: SITE + "/", href: "/" }, { name: "دروس القسم الكمي", url: HUB_URL, href: "/qudrat/" }, { name: plain(l.title) }];
  const ld = [
    { "@type": ["Article", "LearningResource"], "@id": url + "#lesson", headline: l.h, name: plain(l.title), description: desc, inLanguage: "ar",
      url, mainEntityOfPage: url, datePublished: dates.published, dateModified: dates.modified, image: imgUrls(l.slug),
      author: { "@id": SITE + "/#org" }, publisher: { "@id": SITE + "/#org" }, isPartOf: hubNode(M),
      learningResourceType: "درس", isAccessibleForFree: true, teaches: l.rules.filter(r => !isNote(r.orig) && !isNote(r.name)).map(r => bare(r.name)),
      about: { "@type": "Thing", name: `${l.t} — القسم الكمي في اختبار القدرات العامة` } },
    ORG, WEBSITE, crumbLd(url, trail), faqLd(url, faq),
  ];
  const toc = [["rules", "القوانين مع أمثلة"], ...(l.memo.length ? [["memo", "جداول للحفظ"]] : []), ...(l.rest.length ? [["more", "بقية القوانين"]] : []),
    ...(l.tricks.length ? [["tricks", "حيل الحل"]] : []), ["practice", "أسئلة محلولة"], ["faq", "أسئلة شائعة"]];
  const sameUnit = l.unitLessons.filter(x => x !== l && x !== l.prev && x !== l.next);
  return `${head({ title, desc, url, type: "article", ld, cssV, img: l.slug, imgAlt: `${l.h} — ${bare(head1.name)}` })}
<body>
<a class="skip" href="#main">انتقل إلى المحتوى</a>
<div class="page">
${crumbHtml(trail)}
<main id="main">
<article>
  <p class="kicker">الوحدة ${toAr(l.unitN)}: ${esc(l.unitTitle)} — الدرس ${toAr(l.n)}</p>
  <h1>${esc(l.h)}</h1>
  <p class="lead"><a href="#${head1.id}">${T(lawOf)}</a> في القدرات: ${T(line1)}.${O1.ex !== false && exampleOf(head1) ? ` مثال: ${T(exampleOf(head1))}` : ""}</p>
  <p>في هذه الصفحة ${nRules(l.rules.length)} من درس «${esc(l.title)}» في قدراتي، كل قانون تحت عنوانه بصيغته ومتى تستخدمه، ${toAr(nCards)} منها بالشرح والمثال، ثم ${nQsA(l.practice.length, "asl")} بأسلوب الاختبار مع الحل خطوة بخطوة.</p>
  <p class="note"><span class="lab">هدف الدرس:</span> ${T(l.goal)}</p>
${tasisLine(l)}${l.sum ? sumTable(l) : ""}  <nav class="toc" aria-label="في هذه الصفحة"><ul>
${toc.map(([id, t]) => `    <li><a href="#${id}">${t}</a></li>`).join("\n")}
  </ul></nav>
${ctaIn(`تدرّب على ${esc(l.t)} بأسئلة بأسلوب الاختبار في لعبة قدراتي — مجاناً وبدون تسجيل.`)}

  <h2 id="rules">قوانين ${esc(l.t)} مع أمثلة</h2>
${l.rules.some(r => FIG_NUM.test(r.formula)) ? `  <p>بعض قوانين هذا الدرس تسمّي الزوايا بأرقامها، وهذا ترقيمها:</p>
${ANGLE_FIG}
` : ""}${l.chunks.map(chunkHtml).join("\n")}
${l.memo.length ? `
  <h2 id="memo">جداول ${esc(l.t)} للحفظ</h2>
${l.memo.map(r => `<section class="rule" id="${r.id}" aria-labelledby="${r.id}-h">
  <h3 id="${r.id}-h">${T(r.name)}</h3>
  ${memoTable(r, memoRows(r))}
${whenHtml(r, false)}</section>`).join("\n")}` : ""}
${l.rest.length ? `
  <h2 id="more">بقية قوانين ${esc(l.t)}</h2>
  <p>${nOther(l.rest.length)} في درس «${esc(l.title)}»، كلٌّ بصيغته ومتى تستخدمه.</p>
${l.rest.map(ruleMini).join("\n")}` : ""}
${l.tricks.length ? `
  <h2 id="tricks">حيل تختصر حل أسئلة ${esc(l.t)}</h2>
  <ul class="tips">
${l.tricks.map(t => `    <li>${T(t)}</li>`).join("\n")}
  </ul>` : ""}

  <h2 id="practice">أسئلة ${esc(l.t)} محلولة</h2>
  <p>${nQsA(l.practice.length, "asl")} من بنك قدراتي، بأسلوب الاختبار. حلّها أولاً، ثم افتح الحل.</p>
  <div class="qs">
${l.practice.map((q, i) => questionHtml(q, `السؤال ${toAr(i + 1)}`, null, M.D.CMP)).join("\n")}
  </div>
  ${REPORT}
  <p>المزيد: <a href="/qudrat-methods.html#${l.key}">سؤالان آخران على ${esc(l.t)} مع طريقة الحل</a>، و<a href="/qudrat-mock-test.html">اختبار قدرات كمي تجريبي مجاني</a> بمؤقّت.</p>

  <h2 id="faq">أسئلة شائعة عن ${esc(l.t)} في القدرات</h2>
  <dl class="faq">
${faq.map(f => `    <dt>${T(f.q)}</dt>\n    <dd>${T(f.a)}</dd>`).join("\n")}
  </dl>

  <h2 id="related">دروس ذات صلة</h2>
  <div class="pn">
    ${l.prev ? `<a href="${l.prev.href}" rel="prev">${esc(l.prev.h)} <span>الدرس السابق</span></a>` : `<a href="/qudrat/">دروس القسم الكمي <span>كل الدروس</span></a>`}
    ${l.next ? `<a class="next" href="${l.next.href}" rel="next">${esc(l.next.h)} <span>الدرس التالي</span></a>` : `<a class="next" href="/qudrat/laws.html">قوانين القدرات كمي <span>للمراجعة</span></a>`}
  </div>
  <ul class="links" style="margin-top:12px">
${sameUnit.map(x => `    <li><a href="${x.href}">${esc(x.h)}</a></li>`).join("\n")}
    <li><a href="/qudrat/laws.html#${l.key}">قوانين ${esc(l.t)} في ورقة القوانين</a></li>
${l.questions.some(q => q.format === "comparison") ? `    <li><a href="/qudrat/comparisons.html">أسئلة المقارنة في القدرات</a></li>\n` : ""}  </ul>
${cta(`تدرّب على ${esc(l.t)} في قدراتي`,
  `«${esc(l.title)}» هو الدرس ${toAr(l.n)} من وحدة «${esc(l.unitTitle)}» في لعبة قدراتي، ومعه ${nQsA(l.questions.length, "asl")} بالحل.${l.short.length ? ` يُقسَم في اللعبة إلى ${nLessons(l.short.length)} قصيرة: ${esc(joinTitles(l.short))}.` : ""} الدروس تُفتح بالترتيب، واختبار تحديد المستوى يتخطّى بك ما تعرفه. مجاناً وبدون تسجيل.`)}
</article>
</main>
${foot(l.href, dates.modified)}
</div>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ hub */
function hubPage(M, dates, cssV) {
  const { units, all, totals } = M;
  const url = HUB_URL;
  const h1 = `دروس القسم الكمي في اختبار القدرات — ${nLessons(totals.lessons)} بالقوانين والأمثلة المحلولة`;
  const title = `دروس القسم الكمي في القدرات: ${nLessons(totals.lessons)} و${nRules(totals.rules)} | قدراتي`;
  const desc = hubDesc(M);
  const trail = [{ name: "قدراتي", url: SITE + "/", href: "/" }, { name: "دروس القسم الكمي" }];
  const ld = [
    { ...hubNode(M), headline: h1, inLanguage: "ar", isPartOf: { "@id": SITE + "/#website" },
      datePublished: dates.published, dateModified: dates.modified, publisher: { "@id": SITE + "/#org" }, image: imgUrls("lessons"),
      mainEntity: { "@type": "ItemList", "@id": url + "#lessons", numberOfItems: all.length,
        itemListElement: all.map((l, i) => ({ "@type": "ListItem", position: i + 1, name: l.h, url: l.url })) } },
    ORG, WEBSITE, crumbLd(url, trail),
  ];
  return `${head({ title, desc, url, type: "website", ld, cssV, img: "lessons", imgAlt: h1 })}
<body>
<a class="skip" href="#main">انتقل إلى المحتوى</a>
<div class="page">
${crumbHtml(trail)}
<main id="main">
  <h1>${esc(h1)}</h1>
  <p class="lead">في قدراتي ${nLessons(totals.lessons)} للقسم الكمي في ${toAr(totals.units)} وحدات، فيها ${nRules(totals.rules)} و${nQsA(totals.questions, "asl")} بالحل. لكل درس صفحة هنا: قوانينه بالصيغة والكلمات والمثال، وجداول ما يُحفظ، وحيل الحل، وأسئلة محلولة.</p>
  <p>تغطي الدروس الحساب والجبر والهندسة والإحصاء كما رتّبها قدراتي، ولا يوجد بعد درس مستقل لتفسير البيانات والرسوم البيانية (<a href="/qudrat-kami.html#content">ما يغطيه قدراتي من مفاهيم الدليل الرسمي</a>). وللتدرّب بمؤقّت: <a href="/qudrat-mock-test.html">اختبار قدرات كمي تجريبي مجاني</a>.</p>
  <nav class="toc" aria-label="الوحدات"><ul>
${units.map(u => `    <li><a href="#${u.key}">${esc(u.title)}</a></li>`).join("\n")}
    <li><a href="/qudrat/tasis.html">تأسيس القدرات من الصفر</a></li>
    <li><a href="/qudrat/laws.html">ورقة القوانين</a></li>
    <li><a href="/qudrat/top-laws.html">أهم القوانين: الأكثر تكراراً</a></li>
    <li><a href="/qudrat/rules/">القوانين بالتفصيل: صفحة لكل قانون</a></li>
    <li><a href="/qudrat/tables.html">جداول التأسيس</a></li>
    <li><a href="/qudrat/comparisons.html">أسئلة المقارنة</a></li>
  </ul></nav>
${ctaIn("تدرّب على هذه الدروس بالترتيب في لعبة قدراتي، واختبار تحديد المستوى يتخطّى بك ما تعرفه — مجاناً وبدون تسجيل.")}
${units.map(u => `
  <section class="unit" id="${u.key}" aria-labelledby="${u.key}-h">
    <h2 id="${u.key}-h">الوحدة ${toAr(u.n)}: ${esc(u.title)}</h2>
    <p>${nLessons(u.lessons.length)}، ${nRules(u.lessons.reduce((n, l) => n + l.rules.length, 0))}، ${nQs(u.lessons.reduce((n, l) => n + l.questions.length, 0))}.</p>
    <ul class="cards two">
${u.lessons.map(l => `      <li><a href="${l.href}"><span class="t">${esc(l.h)}</span> <span class="m">الدرس ${toAr(l.n)} — ${nRules(l.rules.length)}، ${nQs(l.questions.length)}</span> <span class="s">${T(bare(l.top[0].r.name))}: ${T(ruleLine(l.top[0].r))}</span></a></li>`).join("\n")}
    </ul>
  </section>`).join("\n")}
${cta("تدرّب على هذه الدروس وأنت تلعب", `قدراتي لعبة مجانية: دروس قصيرة، وأسئلة بأسلوب الاختبار ومؤقّت بإيقاعه، ومراجعة لأخطائك، و<a href="/qudrat-mock-test.html">اختبار تجريبي</a> من قسمين بمؤقّت ${toAr(25)} دقيقة لكل قسم. بدون تسجيل.`)}
</main>
${foot("/qudrat/", dates.modified)}
</div>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ laws */
function lawsPage(M, dates, cssV) {
  const { units, all, totals } = M;
  const url = SITE + "/qudrat/laws.html";
  const byKey = new Map(all.map(l => [l.key, l]));
  const top = LAWS_TOP.map(([k, name]) => {
    const l = byKey.get(k), r = l && l.rules.find(x => x.orig === name);
    if (!r) throw new Error(`LAWS_TOP: no rule «${name}» in ${k}`);
    return { l, r };
  });
  const h1 = `قوانين القدرات كمي — ${nRules(totals.rules)} في ${nLessons(totals.lessons)}`;
  const title = `قوانين القدرات كمي: ${nRules(totals.rules)} في ${nLessons(totals.lessons)} | قدراتي`;
  const desc = fit([`قوانين القدرات كمي في ورقة: ${nRules(totals.rules)} في ${nLessons(totals.lessons)}، من المصافحات وزاوية الساعة إلى النسبة المئوية والدائرة، كل قانون بصيغته ورابط لدرسه.`]);
  const domains = ["حساب", "جبر", "هندسة"].map(d => ({ d, lessons: all.filter(l => l.d.includes(d)) }));
  const lessonsLink = ls => ls.map(l => `<a href="${l.href}">${esc(l.t)}</a>`).join("، ");
  const faq = [
    { q: "كم عدد قوانين القدرات الكمي في قدراتي؟", a: `${nRules(totals.rules)} في ${nLessons(totals.lessons)}، مرتّبة في ${toAr(totals.units)} وحدات: ${units.map(u => `${plain(u.title)} (${nRules(u.lessons.reduce((n, l) => n + l.rules.length, 0))})`).join("، ")}.` },
    { q: "ما أهم قوانين القدرات الكمي؟", a: `من أهمها: ${joinTitles(top.slice(0, 10).map(x => bare(x.r.name)))}. وصيغة كل واحد في جدول «أهم قوانين القدرات الكمي» أعلى هذه الصفحة.` },
    { q: "هل توجد قوانين القدرات كمي PDF؟", a: `نعم. في أعلى هذه الصفحة زر «حمّل قوانين القدرات كمي PDF»: ملف مجاني فيه ${nRules(totals.rules)} مرتّبة بالوحدة والدرس، وتحت كل درس عنوان صفحته بالشرح والأمثلة. ويمكنك أيضاً طباعة هذه الصفحة من المتصفح.` },
    { q: "هل تغطي هذه القوانين القسم الكمي كله؟", a: "لا. تغطي الحساب والجبر والهندسة والإحصاء كما في دروس قدراتي، ولا يوجد بعد درس لتفسير البيانات (الأعمدة والقطاعات والجداول وأشكال فِن)، ولا لمقياس الرسم والتحويل بين العملات، وهي من مفاهيم الدليل الإرشادي الرسمي." },
  ];
  const trail = [{ name: "قدراتي", url: SITE + "/", href: "/" }, { name: "دروس القسم الكمي", url: HUB_URL, href: "/qudrat/" }, { name: "قوانين القدرات كمي" }];
  const ld = [
    { "@type": "Article", "@id": url + "#article", headline: h1, description: desc, inLanguage: "ar", url, mainEntityOfPage: url,
      datePublished: dates.published, dateModified: dates.modified, image: imgUrls("laws"),
      author: { "@id": SITE + "/#org" }, publisher: { "@id": SITE + "/#org" }, isPartOf: { "@id": SITE + "/#website" },
      about: { "@type": "Thing", name: "قوانين القسم الكمي في اختبار القدرات العامة" },
      mentions: { "@id": url + "#lessons" },
      citation: { "@type": "CreativeWork", name: SRC.guide.name, url: guideAt(5), publisher: ETEC } },
    { "@type": "ItemList", "@id": url + "#lessons", name: "دروس القسم الكمي التي تجمع هذه القوانين", numberOfItems: all.length,
      itemListElement: all.map((l, i) => ({ "@type": "ListItem", position: i + 1, name: l.h, url: l.url })) },
    ORG, WEBSITE, crumbLd(url, trail), faqLd(url, faq),
  ];
  const rel = l => l.href.replace("/qudrat/", "");
  return `${head({ title, desc, url, type: "article", ld, cssV, img: "laws", imgAlt: h1 })}
<body>
<a class="skip" href="#main">انتقل إلى المحتوى</a>
<div class="page">
${crumbHtml(trail)}
<main id="main">
<article>
  <h1>${esc(h1)}</h1>
  <p class="lead">قوانين القسم الكمي في قدراتي في ورقة واحدة، مرتّبة بالوحدة والدرس: اسم القانون وصيغته. اضغط اسم أي قانون لتفتح درسه بالشرح والمثال ومتى تستخدمه، أو اطبع الصفحة واحفظها PDF من المتصفح لتراجعها قبل الاختبار.</p>
  <p class="note">لا تغطي القسم الكمي كله بعد: <a href="#domains">لا درس لتفسير البيانات</a>.</p>
  <p><a class="btn" href="${PDF_HREF}" download>حمّل قوانين القدرات كمي PDF</a></p>
  <p class="note">${nRules(totals.rules)} في ملف PDF واحد، مجاناً، وتحت كل درس عنوان صفحته.</p>
  <nav class="toc" id="toc" aria-label="في هذه الصفحة"><ul>
    <li><a href="#top">أهم القوانين</a></li>
    <li><a href="#domains">المجالات الرسمية</a></li>
${units.map(u => `    <li><a href="#${u.key}">${esc(u.title)}</a></li>`).join("\n")}
    <li><a href="#faq">أسئلة شائعة</a></li>
  </ul></nav>
${ctaIn("احفظ هذه القوانين بالتطبيق: في لعبة قدراتي يأتي كل قانون في درسه، ثم أسئلة بأسلوب الاختبار — مجاناً وبدون تسجيل.")}

  <h2 id="top">أهم قوانين القدرات الكمي</h2>
  <p>${nRules(top.length)} من الوحدات الأربع: من المصافحات وزاوية الساعة إلى النسبة المئوية وفيثاغورس والدائرة، كلٌّ برابط إلى شرحه ومثاله في درسه.</p>
  <div class="tw"><table class="laws">
    <caption>أهم قوانين القسم الكمي في اختبار القدرات</caption>
    <thead><tr><th scope="col">القانون</th><th scope="col">الصيغة</th></tr></thead>
    <tbody>
${top.map(({ l, r }) => `      <tr><th scope="row"><a href="${rel(l)}#${r.id}">${T(r.name)}</a></th><td>${formulaCell(r)}</td></tr>`).join("\n")}
    </tbody>
  </table></div>
  <p>وأيّ القوانين تحتاجها الأسئلة أكثر؟ <a href="/qudrat/top-laws.html">رتّبناها بعدد أسئلة قدراتي التي تستعملها</a>.</p>

  <h2 id="domains">مجالات القسم الكمي الرسمية ودروس قدراتي</h2>
  <p>يقسم <a href="${guideAt(5)}" rel="noopener">الدليل الإرشادي لاختبار القدرات العامة</a> الجزء الكمي إلى أربعة مجالات: الحساب والهندسة والجبر وتفسير البيانات، ويذكر مفاهيم كل مجال <a href="${guideAt(6)}" rel="noopener">في الصفحة السادسة</a>. هذا الجدول يضع دروس قدراتي تحت المجالات بحسب موضوعها، وهو تصنيف منّا لا من الدليل. ونسبة كل مجال في الاختبار في <a href="/qudrat-kami.html#share">دليل القسم الكمي</a>.</p>
  <div class="tw"><table>
    <caption>المجالات الأربعة ودروس قدراتي</caption>
    <thead><tr><th scope="col">المجال</th><th scope="col">دروس قدراتي</th></tr></thead>
    <tbody>
${domains.map(({ d, lessons }) => `      <tr><th scope="row">${d === "حساب" ? "الحساب" : d === "جبر" ? "الجبر" : "الهندسة"}</th><td>${lessonsLink(lessons)}</td></tr>`).join("\n")}
      <tr><th scope="row">تفسير البيانات</th><td>لا يوجد درس بعد. المتوسط والوسيط والمنوال في درس <a href="/qudrat/probability-statistics.html">الإحصاء والاحتمالات</a>، لكن قراءة الأعمدة والقطاعات والجداول وأشكال فِن لا درس لها، ولا مقياس الرسم والتحويل بين العملات من مفاهيم الحساب.</td></tr>
    </tbody>
  </table></div>
${units.map(u => `
  <section class="unit" id="${u.key}" aria-labelledby="${u.key}-h">
    <h2 id="${u.key}-h">الوحدة ${toAr(u.n)}: ${esc(u.title)}</h2>
${u.lessons.map(l => `    <h3 id="${l.key}" class="lh"><a href="${rel(l)}">${esc(l.h)}</a></h3>
${l.rules.some(r => FIG_NUM.test(r.formula)) ? `    ${ANGLE_FIG}
` : ""}    <div class="tw"><table class="laws">
      <caption>${nRules(l.rules.length)} في درس «${esc(l.title)}»</caption>
      <thead><tr><th scope="col">القانون</th><th scope="col">الصيغة</th></tr></thead>
      <tbody>
${l.rules.map(r => `<tr><th scope="row"><a href="${rel(l)}#${r.id}">${T(r.name)}</a></th><td>${formulaCell(r)}</td></tr>`).join("\n")}
      </tbody>
    </table></div>`).join("\n")}
${upLink("فهرس القوانين")}
  </section>`).join("\n")}

  <h2 id="faq">أسئلة شائعة عن قوانين القدرات</h2>
  <dl class="faq">
${faq.map(f => `    <dt>${T(f.q)}</dt>\n    <dd>${T(f.a)}</dd>`).join("\n")}
  </dl>

  <h2 id="sources">المصادر</h2>
  <ul class="src">
    <li><a href="${guideAt(5)}" rel="noopener">${esc(SRC.guide.name)}</a> (ملف PDF): مجالات الجزء الكمي (ص ٥) ومفاهيم كل مجال (ص ٦). اطّلعنا عليه في <time datetime="${SRC.checked}">${arDate(SRC.checked)}</time>.</li>
  </ul>
${cta("احفظ القوانين بالتطبيق لا بالقراءة", "في قدراتي كل قانون يأتي في وقته: بطاقة قصيرة، ثم سؤال سريع، ثم أسئلة بأسلوب الاختبار، ومراجعة لما أخطأت فيه. مجاناً وبدون تسجيل.")}
</article>
</main>
${foot("/qudrat/laws.html", dates.modified)}
</div>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ the rules the questions use most */
/* tools/question-rules.json tags every bank question with the rules its worked solution applies
   (`rules`) and the one it tests (`main`), by «unit.lesson:n». This counts them: a public number of
   our own, never the official exam's, and the page says so in its first lines. A rule the curriculum
   prints in two lessons is one rule here (the same name, or a pair in RULE_TWINS), counted once a
   question whichever copy the question was tagged with; its row links the copy the questions use most. */
const TAGS = path.join(ROOT, "tools", "question-rules.json");
const RULE_TWINS = {
  "geometry.square:13": "ratios.profit:1", "numbers.speed:5": "skills.simplify:19", "skills.fastest:5": "skills.equations:4",
  "geometry.parallel:8": "geometry.angles:15", "geometry.parallel:5": "geometry.angles:22", "numbers.speed:4": "skills.simplify:21",
};
const TOP_N = 10;
const TOP_CSV = "/qudrat/top-laws.csv";
function ruleUse(M) {
  if (M.use) return M.use;
  const file = JSON.parse(fs.readFileSync(TAGS, "utf8")), tags = file.questions;
  const at = new Map();
  for (const l of M.all) for (const r of l.rules) at.set(`${l.tk}:${r.n}`, { l, r, key: `${l.tk}:${r.n}` });
  for (const [a, b] of Object.entries(RULE_TWINS)) if (!at.has(a) || !at.has(b)) throw new Error(`RULE_TWINS: ${a} or ${b} is not a rule`);
  /* one group per rule: twins by name, then the pairs named above */
  const groupOf = new Map(), byName = new Map();
  for (const x of at.values()) { const n = bare(x.r.orig); if (!byName.has(n)) byName.set(n, []); byName.get(n).push(x); }
  for (const list of byName.values()) for (const x of list) groupOf.set(x.key, list[0].key);
  for (const [a, b] of Object.entries(RULE_TWINS)) { const ga = groupOf.get(a), gb = groupOf.get(b); for (const x of at.values()) if (groupOf.get(x.key) === ga) groupOf.set(x.key, gb); }
  const qs = M.all.flatMap(l => l.questions.map(q => ({ q, l })));
  const ids = new Set(qs.map(x => x.q.id));
  const extra = Object.keys(tags).filter(id => !ids.has(id));
  const missing = qs.filter(x => !tags[x.q.id]).map(x => x.q.id);
  if (extra.length || missing.length) throw new Error(`tools/question-rules.json: ${missing.length ? "no tags for " + missing.join(", ") : ""}${extra.length ? " tags for questions not in the bank: " + extra.join(", ") : ""} — tag every question of js/data`);
  const groups = new Map();
  let none = 0;
  for (const { q, l } of qs) {
    const t = tags[q.id];
    for (const k of t.rules) if (!at.has(k)) throw new Error(`tools/question-rules.json: ${q.id} names ${k}, which is not a rule (the curriculum changed? tag it again)`);
    if (t.main != null && !t.rules.includes(t.main)) throw new Error(`tools/question-rules.json: ${q.id}'s main rule ${t.main} is not among its rules`);
    if (!t.rules.length) none++;
    const seen = new Set();
    for (const k of t.rules) {
      const g = groupOf.get(k);
      if (!groups.has(g)) groups.set(g, { members: new Map(), n: 0, main: 0, away: 0, lessons: new Set() });
      const G = groups.get(g);
      G.members.set(k, (G.members.get(k) || 0) + 1);
      if (seen.has(g)) continue;
      seen.add(g); G.n++; G.lessons.add(l.tk);
      if (t.main != null && groupOf.get(t.main) === g) G.main++;
      if (![...at.values()].some(x => groupOf.get(x.key) === g && x.l === l)) G.away++;
    }
  }
  const order = new Map([...at.keys()].map((k, i) => [k, i]));
  const ranked = [...groups.values()].map(G => {
    const home = [...G.members.entries()].sort((a, b) => b[1] - a[1] || order.get(a[0]) - order.get(b[0]))[0][0];
    return { ...at.get(home), n: G.n, main: G.main, away: G.away, lessons: G.lessons.size };
  }).sort((a, b) => b.n - a.n || b.main - a.main || order.get(a.key) - order.get(b.key));
  /* competition ranks: rules with the same count share a place */
  ranked.forEach((x, i) => { x.rank = i && ranked[i - 1].n === x.n ? ranked[i - 1].rank : i + 1; });
  const groupsTotal = new Set(groupOf.values()).size;
  return (M.use = { ranked, none, tagged: qs.length - none, total: qs.length, used: ranked.length, rules: groupsTotal, counted: file.counted });
}
function topLawsCsv(M) {
  const U = ruleUse(M);
  const cell = s => /[",\n]/.test(s) ? `"${String(s).replace(/"/g, '""')}"` : String(s);
  const rows = [["rank", "rule", "formula", "page", "questions_using", "questions_testing", "questions_from_other_lessons"]];
  for (const x of U.ranked) rows.push([x.rank, plain(x.r.name), plain(x.r.formula), `${SITE}${x.l.href}#${x.r.id}`, x.n, x.main, x.away]);
  /* a byte-order mark first, so a spreadsheet opens the Arabic as UTF-8 */
  return String.fromCharCode(0xFEFF) + rows.map(r => r.map(cell).join(",")).join("\n") + "\n";
}
function topLawsPage(M, dates, cssV) {
  const { units, totals } = M;
  const U = ruleUse(M);
  const url = SITE + "/qudrat/top-laws.html";
  const cut = U.ranked[TOP_N - 1].n;
  const top = U.ranked.filter(x => x.n >= cut && x.rank <= TOP_N);
  /* the next count down, named under the table so the tail is linked too */
  const nextN = (U.ranked.find(x => x.n < cut) || {}).n, next = U.ranked.filter(x => x.n === nextN);
  const sq = U.ranked[0];
  const away = U.ranked.filter(x => x.away >= 2).sort((a, b) => b.away - a.away || a.rank - b.rank).slice(0, 8);
  const perUnit = units.map(u => ({ u, x: U.ranked.find(x => x.l.unit === u.key) }));
  const [a, b, c] = U.ranked;
  const rel = l => l.href.replace("/qudrat/", "");
  const link = x => `<a href="${rel(x.l)}#${x.r.id}">${T(x.r.name)}</a>`;
  const h1 = "أهم قوانين القدرات كمي: الأكثر تكراراً في الأسئلة";
  const title = `أهم قوانين القدرات كمي: الأكثر تكراراً في ${nQs(U.total)} | قدراتي`;
  const desc = fit([`أهم قوانين القدرات كمي مرتّبة بعدد الأسئلة التي تحتاجها: عددنا القوانين في حلول ${nQs(U.total)} من أسئلة قدراتي، وأولها ${bare(a.r.name)} ثم ${bare(b.r.name)}.`]);
  const faq = [
    { q: "ما أكثر قوانين القدرات كمي تكراراً؟", a: `في أسئلة قدراتي أولها ${bare(a.r.name)}: يحتاجه ${nQs(a.n)}، ثم ${bare(b.r.name)} في ${nQs(b.n)}، ثم ${bare(c.r.name)} في ${nQs(c.n)}. والجدول أعلى هذه الصفحة يرتّب أكثر ${nRules(top.length)} مع صيغها.` },
    { q: "هل هذا ترتيب القوانين في اختبار القدرات الرسمي؟", a: "لا. هذا عدّ لأسئلة قدراتي الأصلية، لا لأسئلة الاختبار: هيئة تقويم التعليم والتدريب لا تنشر أسئلتها ولا عدد مرات كل قانون فيها، وأي موقع يذكر نسباً للاختبار نفسه لا يملك مصدراً لها. الترتيب يدلّك من أين تبدأ، لا ما سيأتي في اختبارك." },
    { q: "بأي قوانين القدرات أبدأ المذاكرة؟", a: `ابدأ بأعلى الجدول: هذه القوانين تحتاجها أسئلة أكثر، وبعضها يظهر في دروس غير درسه. ثم انتقل إلى ورقة القوانين كاملة (${nRules(totals.rules)})، ولكل قانون درسه بالشرح والمثال.` },
    { q: "كيف عددتم القوانين؟", a: `صُنّف كل سؤال من ${nQs(U.total)} بالقوانين التي يستعملها حلّه خطوة خطوة، ثم عُدّ لكل قانون عدد الأسئلة التي تحتاجه، مرة واحدة في السؤال. لا يُعدّ الحساب العادي (الجمع والضرب وترتيب العمليات) إلا في سؤال يختبره. والقانون الذي يتكرر في درسين يُعدّ قانوناً واحداً.` },
  ];
  const trail = [{ name: "قدراتي", url: SITE + "/", href: "/" }, { name: "دروس القسم الكمي", url: HUB_URL, href: "/qudrat/" }, { name: "قوانين القدرات كمي", url: SITE + "/qudrat/laws.html", href: "/qudrat/laws.html" }, { name: "أهم القوانين" }];
  const ld = [
    { "@type": "Article", "@id": url + "#article", headline: h1, description: desc, inLanguage: "ar", url, mainEntityOfPage: url,
      datePublished: dates.published, dateModified: dates.modified, image: imgUrls("top-laws"),
      author: { "@id": SITE + "/#org" }, publisher: { "@id": SITE + "/#org" }, isPartOf: { "@id": SITE + "/#website" },
      about: { "@type": "Thing", name: "قوانين القسم الكمي في اختبار القدرات العامة" },
      mentions: { "@id": url + "#data" } },
    { "@type": "Dataset", "@id": url + "#data", name: "قوانين القدرات كمي وعدد أسئلة قدراتي التي تستعملها",
      description: `لكل قانون من قوانين القسم الكمي في قدراتي: عدد الأسئلة من ${nQs(U.total)} التي يستعمل حلّها القانون، وعدد الأسئلة التي تختبره أساساً، وعدد الأسئلة من دروس غير درسه. عدٌّ لأسئلة قدراتي الأصلية، لا لأسئلة اختبار القدرات الرسمي.`,
      url, inLanguage: "ar", isAccessibleForFree: true, dateModified: dates.modified,
      license: SITE + "/terms.html#content", /* Google's Dataset report asks for one (2026-12-11): the terms' «المحتوى والملكية» says how the content may be used */
      creator: { "@id": SITE + "/#org" }, publisher: { "@id": SITE + "/#org" },
      variableMeasured: ["عدد الأسئلة التي يستعمل حلّها القانون", "عدد الأسئلة التي تختبر القانون أساساً", "عدد الأسئلة من دروس غير درس القانون"],
      distribution: { "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: SITE + TOP_CSV } },
    ORG, WEBSITE, crumbLd(url, trail), faqLd(url, faq),
  ];
  return `${head({ title, desc, url, type: "article", ld, cssV, img: "top-laws", imgAlt: h1 })}
<body>
<a class="skip" href="#main">انتقل إلى المحتوى</a>
<div class="page">
${crumbHtml(trail)}
<main id="main">
<article>
  <h1>${esc(h1)}</h1>
  <p class="lead">أي القوانين تحتاجها الأسئلة أكثر؟ صُنّف كل سؤال من أسئلة قدراتي الأصلية (${nQs(U.total)}) بالقوانين التي يستعملها حلّه، ثم عُدّت. أولها ${link(a)}: يحتاجه ${nQs(a.n)}، ثم ${link(b)} في ${nQs(b.n)}، ثم ${link(c)} في ${nQs(c.n)}.</p>
  <p class="note">هذا عدّ لأسئلة قدراتي، لا لأسئلة الاختبار الرسمي: هيئة تقويم التعليم والتدريب لا تنشر أسئلتها ولا عدد مرات كل قانون فيها. الترتيب يدلّك من أين تبدأ، لا ما سيأتي في اختبارك.</p>
  <nav class="toc" id="toc" aria-label="في هذه الصفحة"><ul>
    <li><a href="#top">أكثر ${nRules(top.length)} تكراراً</a></li>
    <li><a href="#units">الأكثر في كل وحدة</a></li>
    <li><a href="#across">قوانين تحتاجها خارج درسها</a></li>
    <li><a href="#how">كيف عددناها</a></li>
    <li><a href="#faq">أسئلة شائعة</a></li>
  </ul></nav>

  <h2 id="top">أكثر ${nRules(top.length)} تكراراً في الأسئلة</h2>
  <p>القانون، ثم صيغته، ثم عدد الأسئلة التي تحتاجه من ${nQs(U.total)}. اضغط اسم القانون لتفتح درسه بالشرح والمثال.</p>
${top.some(x => FIG_NUM.test(x.r.formula)) ? `  ${ANGLE_FIG}
` : ""}  <div class="tw"><table class="laws">
    <caption>أهم قوانين القدرات كمي بعدد الأسئلة التي تحتاجها</caption>
    <thead><tr><th scope="col">القانون</th><th scope="col">الصيغة</th><th scope="col">الأسئلة</th></tr></thead>
    <tbody>
${top.map(x => `      <tr><th scope="row"><span class="rk">${toAr(x.rank)}</span> ${link(x)}</th><td>${formulaCell(x.r)}</td><td class="n">${toAr(x.n)}</td></tr>`).join("\n")}
    </tbody>
  </table></div>
${next.length ? `  <p>ثم ${nRules(next.length)} يحتاج كلّاً منها ${nQs(nextN)}: ${next.map(link).join("، ")}.</p>\n` : ""}${sq.main === 0 && sq.away ? `  <p>لاحظ أن ${link(sq)} في أول القائمة مع أن الأسئلة لا تسأل عنه وحده: يأتي خطوةً داخل أسئلة أخرى، منها ${nQs(sq.away)} من دروس غير درسه. القانون الذي تحتاجه في منتصف الحل يستحق الحفظ كما يستحقه القانون الذي يسأل عنه السؤال.</p>\n` : ""}${ctaIn("تدرّب على هذه القوانين بالترتيب: في لعبة قدراتي يأتي كل قانون في درسه، ثم أسئلة بأسلوب الاختبار — مجاناً وبدون تسجيل.")}

  <h2 id="units">أكثر قانون تكراراً في كل وحدة</h2>
  <div class="tw"><table>
    <caption>القانون الذي تحتاجه أسئلة أكثر في كل وحدة من الوحدات الأربع</caption>
    <thead><tr><th scope="col">الوحدة</th><th scope="col">القانون</th><th scope="col">الأسئلة</th></tr></thead>
    <tbody>
${perUnit.map(({ u, x }) => `      <tr><th scope="row">${esc(u.title)}</th><td>${link(x)}</td><td class="n">${toAr(x.n)}</td></tr>`).join("\n")}
    </tbody>
  </table></div>

  <h2 id="across">قوانين تحتاجها خارج درسها</h2>
  <p>هذه القوانين تظهر في أسئلة دروس أخرى غير درسها، فإتقانها يفيدك في أكثر من موضوع.</p>
  <div class="tw"><table>
    <caption>القوانين التي تستعملها أسئلة من دروس أخرى</caption>
    <thead><tr><th scope="col">القانون</th><th scope="col">الصيغة</th><th scope="col">أسئلة من دروس أخرى</th></tr></thead>
    <tbody>
${away.map(x => `      <tr><th scope="row">${link(x)}</th><td>${formulaCell(x.r)}</td><td class="n">${toAr(x.away)}</td></tr>`).join("\n")}
    </tbody>
  </table></div>

  <h2 id="how">كيف عددنا القوانين</h2>
  <ul>
    <li>صُنّف كل سؤال من أسئلة قدراتي (${nQs(U.total)}) بالقوانين التي يستعملها حلّه خطوة خطوة، والقانون الذي يختبره أساساً. وكل الأسئلة بحلولها في <a href="/qudrat/">دروس القسم الكمي</a>.</li>
    <li>يُعدّ القانون مرة واحدة في السؤال، والسؤال قد يحتاج أكثر من قانون، فمجموع الأعداد أكبر من عدد الأسئلة.</li>
    <li>لا يُعدّ الحساب العادي: الجمع والضرب وترتيب العمليات وتبسيط الكسر، إلا في سؤال يختبره.${U.none ? ` و${nQs(U.none)} لا يحتاج قانوناً من القائمة، حسابه مباشر.` : ""}</li>
    <li>القانون الذي يأتي في درسين، مثل ${link(U.ranked.find(x => bare(x.r.name) === "الوسط الحسابي") || a)}، يُعدّ قانوناً واحداً.</li>
    <li>استعملت الأسئلة ${nRules(U.used)} مختلفاً، والباقي قوانين تحتاجها لأسئلة لم نكتبها بعد، فلا تتركها: <a href="/qudrat/laws.html">ورقة القوانين كاملة (${nRules(totals.rules)})</a>.</li>
    <li>الأعداد كلها في ملف واحد تستطيع تنزيله: <a href="${TOP_CSV}" download>جدول القوانين وعدد أسئلتها (CSV)</a>. عُدّت في <time datetime="${U.counted}">${arDate(U.counted)}</time>، وتُعدّ من جديد كلما تغيّرت الأسئلة.</li>
  </ul>

  <h2 id="faq">أسئلة شائعة عن أهم قوانين القدرات</h2>
  <dl class="faq">
${faq.map(f => `    <dt>${T(f.q)}</dt>\n    <dd>${T(f.a)}</dd>`).join("\n")}
  </dl>
${cta("ابدأ بالقوانين التي تتكرر", "في قدراتي كل قانون يأتي في وقته: بطاقة قصيرة، ثم سؤال سريع، ثم أسئلة بأسلوب الاختبار، ومراجعة لما أخطأت فيه. مجاناً وبدون تسجيل.")}
</article>
</main>
${foot("/qudrat/top-laws.html", dates.modified)}
</div>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ rule pages */
/* One page per rule that students search by name («قانون مساحة الدائرة», «قانون المصافحات»,
   «جدول الأسس المشهورة»): the shape that holds first place for these searches (a short page per
   rule: when, steps, a solved example, the usual mistake, how often it comes, related rules, FAQ),
   filled with what only we have: the rule's card and figure from the data, a second worked
   example, a practice question, and how many of our 255 questions use it, linked to where each is
   solved. The words that are not the data's are in tools/rule_pages.js, each page's numbers
   recomputed by its `verify` before anything is written. Pages live at /qudrat/rules/<slug>.html;
   a slug never changes once published. Wave 1 (2026-12-11): the 48 rules Search Console and
   Google Saudi showed students typing. */
const RULE_PAGES = require("./rule_pages.js");
const RULES_DIR = "/qudrat/rules/";
const RULE_PAGE_LIST = Object.entries(RULE_PAGES).map(([slug, p]) => ({ slug, ...p, href: `${RULES_DIR}${slug}.html`, url: `${SITE}${RULES_DIR}${slug}.html` }));
const RULE_PAGE_BY_KEY = RULE_PAGE_LIST.reduce((m, p) => ((m[p.key] = m[p.key] || []).push(p), m), {});
function checkRulePages(M) {
  const keys = new Set(M.all.flatMap(l => l.rules.map(r => r.key)));
  const DIGIT = /[0-9]/, BAD = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}·]/u;
  const texts = p => [p.h1, p.title, p.desc, p.lead, p.formula || "", ...p.steps, p.example2.q, ...p.example2.sol, p.mistake,
    p.tryQ.q, ...p.tryQ.choices, p.tryQ.sol, ...p.faq.flat(), ...p.related];
  for (const p of RULE_PAGE_LIST) {
    if (!/^[a-z0-9-]+$/.test(p.slug)) throw new Error(`rule page «${p.slug}»: a slug is lowercase ASCII`);
    if (!keys.has(p.key)) throw new Error(`rule page «${p.slug}»: no rule ${p.key} in the data`);
    if (!p.verify()) throw new Error(`rule page «${p.slug}»: its numbers do not compute`);
    if (p.tryQ.choices.length !== 4 || !(p.tryQ.a >= 0 && p.tryQ.a < 4) || new Set(p.tryQ.choices).size !== 4) throw new Error(`rule page «${p.slug}»: its question needs four different choices and an answer`);
    if (p.title.length > 62) throw new Error(`rule page «${p.slug}»: title over 62 characters`);
    for (const t of texts(p)) { if (DIGIT.test(t)) throw new Error(`rule page «${p.slug}»: a Latin digit in «${t}»`); if (BAD.test(t)) throw new Error(`rule page «${p.slug}»: an emoji or «·» in «${t}»`); }
  }
}
/* where each bank question is solved on the site, and its heading */
function questionHomes(M) {
  const home = new Map();
  for (const l of M.all) for (const q of l.practice) home.set(q.id, { href: `${l.href}#q-${q.id}`, q });
  for (const l of M.all) for (const q of l.methodQs || []) if (!home.has(q.id)) home.set(q.id, { href: `/qudrat-methods.html#q-${q.id}`, q });
  for (const q of [...M.comparisons, ...M.insuffQs]) if (!home.has(q.id)) home.set(q.id, { href: `/qudrat/comparisons.html#q-${q.id}`, q });
  const all = new Map(M.all.flatMap(l => l.questions.map(q => [q.id, q])));
  for (const id of M.D.mockIds) if (!home.has(id) && all.has(id)) home.set(id, { href: `/qudrat-mock-test.html#q-${id}`, q: all.get(id) });
  return home;
}
const ruleOfKey = (M, key) => { for (const l of M.all) for (const r of l.rules) if (r.key === key) return { l, r }; throw new Error("no rule " + key); };
/* a related rule: its own page when it has one, else its card on its lesson page */
function relatedLink(M, l, name) {
  const r = l.rules.find(x => x.name === name || x.orig === name);
  if (!r) throw new Error(`rule page: «${name}» is not a rule of ${l.tk}`);
  const own = (RULE_PAGE_BY_KEY[r.key] || [])[0];
  return own ? `<a href="${own.href}">${T(own.h1.replace(/ في القدرات$/, ""))}</a>` : `<a href="${l.href}#${r.id}">${T(r.name)}</a>`;
}
function rulePage(p, M, dates, cssV) {
  const { l, r } = ruleOfKey(M, p.key);
  const tags = JSON.parse(fs.readFileSync(TAGS, "utf8")).questions;
  const homes = questionHomes(M);
  const uses = Object.entries(tags).filter(([, t]) => t.rules.includes(p.key)).map(([id]) => id);
  const shown = uses.filter(id => homes.has(id));
  const main = uses.filter(id => tags[id].main === p.key).length;
  const name = p.h1.replace(/ في القدرات$/, "");
  const title = `${p.title} | قدراتي`;
  const card = r.card;
  const ex1 = r.ex && r.ex.replace ? r.ex.ex : card ? card.example : null;
  const trail = [{ name: "قدراتي", url: SITE + "/", href: "/" }, { name: "دروس القسم الكمي", url: HUB_URL, href: "/qudrat/" },
    { name: l.h, url: l.url, href: l.href }, { name }];
  const faq = p.faq.map(([q, a]) => ({ q, a }));
  const ld = [
    { "@type": "Article", "@id": p.url + "#article", headline: p.h1, description: p.desc, inLanguage: "ar", url: p.url, mainEntityOfPage: p.url,
      datePublished: dates.published, dateModified: dates.modified, image: imgUrls(l.slug),
      author: { "@id": SITE + "/#org" }, publisher: { "@id": SITE + "/#org" }, isPartOf: { "@id": SITE + "/#website" },
      about: { "@type": "Thing", name: `${bare(r.name)} في القسم الكمي من اختبار القدرات العامة` },
      educationalLevel: "المرحلة الثانوية" },
    ORG, WEBSITE, crumbLd(p.url, trail), faqLd(p.url, faq),
  ];
  const formula = p.formula ? `<p class="f"><span class="k">القانون:</span> ${T(p.formula)}</p>` + `
  <p><span class="lab">من قانون الدرس «${esc(r.name)}»:</span> ${T(r.formula)}</p>` : (memoRows(r) ? memoTable(r, memoRows(r)) : formulaHtml(r));
  const showPlain = card && !p.formula && plain(card.plain) !== plain(r.formula);
  const letter = i => LETTERS[i];
  const qList = shown.slice(0, 6).map(id => { const h = homes.get(id); return `    <li><a href="${h.href}">${T(qHeadText(h.q))}</a></li>`; });
  return `${head({ title, desc: p.desc, url: p.url, type: "article", ld, cssV, img: l.slug, imgAlt: p.h1 })}
<body>
<a class="skip" href="#main">انتقل إلى المحتوى</a>
<div class="page">
${crumbHtml(trail)}
<main id="main">
<article>
  <h1>${T(p.h1)}</h1>
  <p class="lead">${T(p.lead)}</p>
  <section class="rule" aria-label="${esc(bare(name))}">
  ${formula}
${showPlain ? `  <p><span class="lab">بالكلمات:</span> ${T(card.plain)}</p>\n` : ""}${card && !p.formula ? `  <p>${T(card.say)}</p>\n` : ""}${r.fig && !p.formula ? `  <div class="fig" role="img" aria-label="${esc(plain("رسم يوضّح: " + (card ? card.example : r.name)))}">${svgFig(r.fig)}</div>\n` : ""}${card ? `  <p class="hook"><span class="lab">تذكّر:</span> ${T(card.hook)}</p>\n` : ""}  </section>
  <nav class="toc" id="toc" aria-label="في هذه الصفحة"><ul>
    <li><a href="#when">متى تستخدمه</a></li>
    <li><a href="#steps">خطوات الحل</a></li>
    <li><a href="#examples">أمثلة محلولة</a></li>
    <li><a href="#mistake">الخطأ الشائع</a></li>
    <li><a href="#try">جرّب بنفسك</a></li>
    <li><a href="#faq">أسئلة شائعة</a></li>
  </ul></nav>

  <h2 id="when">متى تستخدم ${T(bare(name))}؟</h2>
${whenHtml(r, !!ex1)}${condHtml(r, l.href)}
  <h2 id="steps">خطوات الحل</h2>
  <ol>
${p.steps.map(s => `    <li>${T(s)}</li>`).join("\n")}
  </ol>

  <h2 id="examples">أمثلة محلولة</h2>
${ex1 ? `  <p><span class="lab">مثال ١:</span> ${T(ex1)}</p>\n` : ""}  <p><span class="lab">مثال ${ex1 ? "٢" : "١"}:</span> ${T(p.example2.q)}</p>
  <ol>
${p.example2.sol.map(s => `    <li>${T(s)}</li>`).join("\n")}
  </ol>

  <h2 id="mistake">الخطأ الشائع في ${T(bare(name))}</h2>
  <p>${T(p.mistake)}</p>
${trapsHtml(r.traps)}
  <h2 id="try">جرّب بنفسك</h2>
  <article class="qcard" id="try-q">
  <h3><span class="qn">سؤال:</span> ${T(p.tryQ.q)}</h3>
  <ol class="choices pick">
${p.tryQ.choices.map((c, i) => `    <li${i === p.tryQ.a ? ' class="c"' : ""}>${pickInput("a-try", i)} <span class="l">${letter(i)}</span> <span>${T(c)}</span></label></li>`).join("\n")}
  </ol>
  <details>
    <summary>اعرض الحل</summary>
    <div class="ans">
      <p class="ok">الإجابة الصحيحة: (${letter(p.tryQ.a)}) ${T(p.tryQ.choices[p.tryQ.a])}</p>
      <p>${T(p.tryQ.sol)}</p>
    </div>
  </details>
  </article>
${ctaIn(`تدرّب على ${T(bare(name))} وأخواته في لعبة قدراتي: الدرس، ثم أسئلة بأسلوب الاختبار، ومراجعة لما أخطأت فيه — مجاناً وبدون تسجيل.`)}
${uses.length ? `
  <h2 id="count">كم يتكرر في الأسئلة؟</h2>
  <p>من أسئلة قدراتي الأصلية (${nQs(Object.keys(tags).length)}) يحتاج حلُّ ${nQs(uses.length)} هذا القانون${main ? `، ${main === uses.length ? "وكلها تختبره أساساً" : `منها ${nQs(main)} تختبره أساساً`}` : "، خطوةً داخل الحل"}. هذا عدّ لأسئلتنا، لا لأسئلة الاختبار الرسمي. <a href="/qudrat/top-laws.html">أهم القوانين بالترتيب</a>.</p>
${qList.length ? `  <ul>\n${qList.join("\n")}\n  </ul>\n` : ""}` : ""}
  <h2 id="related">قوانين قريبة منه</h2>
  <ul>
${p.related.map(n => `    <li>${relatedLink(M, l, n)}</li>`).join("\n")}
    <li><a href="${l.href}">كل قوانين درس ${esc(l.t)} بالأمثلة</a></li>
    <li><a href="${RULES_DIR}">قوانين القدرات بالتفصيل: صفحة لكل قانون</a></li>
  </ul>

  <h2 id="faq">أسئلة شائعة عن ${T(bare(name))}</h2>
  <dl class="faq">
${faq.map(f => `    <dt>${T(f.q)}</dt>\n    <dd>${T(f.a)}</dd>`).join("\n")}
  </dl>
${cta(`ثبّت ${T(bare(name))} بالتمرين`, "في قدراتي يأتي كل قانون في درسه القصير، ثم أسئلة بأسلوب الاختبار ومؤقّت بإيقاعه، ومراجعة لأخطائك. مجاناً وبدون تسجيل.")}
</article>
</main>
${foot(p.href, dates.modified)}
</div>
</body>
</html>
`;
}
/* the index of the rule pages, by unit and lesson */
function rulesIndexPage(M, dates, cssV) {
  const url = SITE + RULES_DIR;
  const h1 = "قوانين القدرات كمي بالتفصيل: صفحة لكل قانون";
  const title = `${h1} | قدراتي`;
  const desc = fit([`أشهر قوانين القدرات كمي، لكل قانون صفحة: الصيغة ومتى تستخدمها وخطوات الحل ومثالان محلولان والخطأ الشائع وسؤال تجرّبه. ${nRules(RULE_PAGE_LIST.length)} حتى الآن.`]);
  const trail = [{ name: "قدراتي", url: SITE + "/", href: "/" }, { name: "دروس القسم الكمي", url: HUB_URL, href: "/qudrat/" }, { name: "القوانين بالتفصيل" }];
  const byUnit = M.units.map(u => ({ u, ls: u.lessons.map(l => ({ l, ps: RULE_PAGE_LIST.filter(p => l.rules.some(r => r.key === p.key)) })).filter(x => x.ps.length) })).filter(x => x.ls.length);
  const ld = [
    { "@type": "CollectionPage", "@id": url + "#collection", name: h1, headline: h1, description: desc, url, inLanguage: "ar",
      datePublished: dates.published, dateModified: dates.modified, isPartOf: { "@id": SITE + "/#website" }, publisher: { "@id": SITE + "/#org" }, image: imgUrls("laws"),
      mainEntity: { "@type": "ItemList", "@id": url + "#rules", numberOfItems: RULE_PAGE_LIST.length,
        itemListElement: byUnit.flatMap(x => x.ls.flatMap(y => y.ps)).map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.h1, url: p.url })) } },
    ORG, WEBSITE, crumbLd(url, trail),
  ];
  const line = p => { const { r } = ruleOfKey(M, p.key); return `      <li><a href="${p.href}"><span class="t">${T(p.h1.replace(/ في القدرات$/, ""))}</span> <span class="s">${T(p.formula || r.formula)}</span></a></li>`; };
  return `${head({ title, desc, url, type: "website", ld, cssV, img: "laws", imgAlt: h1 })}
<body>
<a class="skip" href="#main">انتقل إلى المحتوى</a>
<div class="page">
${crumbHtml(trail)}
<main id="main">
  <h1>${esc(h1)}</h1>
  <p class="lead">لكل قانون هنا صفحته: الصيغة، ومتى تستخدمه في القدرات، وخطوات الحل، ومثالان محلولان، والخطأ الذي يقع فيه الطلاب، وسؤال تجرّبه بحلّه، وكم سؤالاً من أسئلتنا يحتاجه. وكل القوانين (${nRules(M.totals.rules)}) في <a href="/qudrat/laws.html">ورقة القوانين</a>.</p>
  <nav class="toc" aria-label="الوحدات"><ul>
${byUnit.map(x => `    <li><a href="#${x.u.key}">${esc(x.u.title)}</a></li>`).join("\n")}
  </ul></nav>
${byUnit.map(x => `
  <section class="unit" id="${x.u.key}" aria-labelledby="${x.u.key}-h">
    <h2 id="${x.u.key}-h">${esc(x.u.title)}</h2>
${x.ls.map(y => `    <h3><a href="${y.l.href}">${esc(y.l.h)}</a></h3>
    <ul class="cards two">
${y.ps.map(line).join("\n")}
    </ul>`).join("\n")}
  </section>`).join("\n")}
${cta("تدرّب على هذه القوانين وأنت تلعب", "قدراتي لعبة مجانية: دروس قصيرة، وأسئلة بأسلوب الاختبار، ومراجعة لأخطائك. بدون تسجيل.")}
</main>
${foot(RULES_DIR, dates.modified)}
</div>
</body>
</html>
`;
}
/* under a rule on its lesson page: its own page, when it has one */
const rulePageLink = r => (RULE_PAGE_BY_KEY[r.key] || []).map(p => `  <p class="see"><span class="lab">بالتفصيل:</span> <a href="${p.href}">${T(p.h1)}: الخطوات ومثالان وسؤال بحلّه</a></p>\n`).join("");

/* ------------------------------------------------------------------ foundation tables */
/* «جداول التأسيس للقدرات»: the tables students learn before the rules (the search family «جداول
   التأسيس», «جدول الأسس المشهورة», «جدول المربعات», «جدول الكسور والنسب»), every number computed
   here, none typed: the multiplication table, squares and cubes, the powers that come up, the
   roots, the fractions as decimals and percents, the primes under a hundred. */
const TABLES_URL = SITE + "/qudrat/tables.html";
/* a fraction's decimal: exact when it ends, else its first three digits and «…» */
function decAr(n, d) {
  let x = n / d; const s = String(Math.round(x * 1e6) / 1e6);
  const ends = (() => { let k = d; for (const p of [2, 5]) while (k % p === 0) k /= p; return k === 1; })();
  if (ends) return toAr(s).replace(".", "٫");
  /* cut, never rounded: ١/٦ is ٠٫١٦٦…, not ٠٫١٦٧ */
  return toAr((Math.floor(x * 1000 + 1e-9) / 1000).toFixed(3)).replace(".", "٫") + "…";
}
/* a fraction's percent: whole, a decimal that ends, or a whole and a fraction («٣٣ و١/٣٪») */
function pctAr(n, d) {
  const p = n * 100 / d;
  if (Number.isInteger(p)) return toAr(p) + "٪";
  const whole = Math.floor(p), rest = n * 100 - whole * d;
  const g = (a, b) => b ? g(b, a % b) : a, k = g(rest, d);
  const ends = (() => { let q = d / k; for (const f of [2, 5]) while (q % f === 0) q /= f; return q === 1; })();
  if (ends) return toAr(String(p)).replace(".", "٫") + "٪";
  return `${toAr(whole)} و${toAr(rest / k)}/${toAr(d / k)}٪`;
}
function tablesPage(M, dates, cssV) {
  const url = TABLES_URL;
  const h1 = "جداول التأسيس للقدرات: الضرب والمربعات والأسس والجذور والكسور";
  const title = "جداول التأسيس للقدرات: الضرب والأسس والجذور والكسور | قدراتي";
  const desc = fit(["جداول التأسيس للقدرات كمي في صفحة: جدول الضرب، والمربعات إلى ٢٥، والمكعبات، والأسس المشهورة، والجذور، والكسور بالعشري والنسبة المئوية، والأعداد الأولية."]);
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const mult = `  <div class="tw"><table class="grid">
    <caption>جدول الضرب من ١ إلى ١٢</caption>
    <thead><tr><th scope="col">×</th>${range(1, 12).map(c => `<th scope="col">${toAr(c)}</th>`).join("")}</tr></thead>
    <tbody>
${range(1, 12).map(r => `      <tr><th scope="row">${toAr(r)}</th>${range(1, 12).map(c => `<td>${toAr(r * c)}</td>`).join("")}</tr>`).join("\n")}
    </tbody>
  </table></div>`;
  const sq = range(1, 25), half = Math.ceil(sq.length / 2);
  const squares = `  <div class="tw"><table>
    <caption>مربعات الأعداد من ١ إلى ٢٥، ومنها جذورها</caption>
    <thead><tr><th scope="col">العدد</th><th scope="col">مربعه</th><th scope="col">العدد</th><th scope="col">مربعه</th></tr></thead>
    <tbody>
${range(0, half - 1).map(i => { const a = sq[i], b = sq[i + half]; return `      <tr><th scope="row">${toAr(a)}</th><td>${toAr(a * a)}</td>${b ? `<th scope="row">${toAr(b)}</th><td>${toAr(b * b)}</td>` : "<td></td><td></td>"}</tr>`; }).join("\n")}
    </tbody>
  </table></div>`;
  const cubes = `  <div class="tw"><table>
    <caption>مكعبات الأعداد من ١ إلى ١٢، ومنها الجذور التكعيبية</caption>
    <thead><tr><th scope="col">العدد</th>${range(1, 12).map(c => `<th scope="col">${toAr(c)}</th>`).join("")}</tr></thead>
    <tbody><tr><th scope="row">مكعبه</th>${range(1, 12).map(c => `<td>${toAr(c ** 3)}</td>`).join("")}</tr></tbody>
  </table></div>`;
  const POW = [[2, 10], [3, 6], [4, 5], [5, 4], [6, 3], [7, 3], [8, 3], [9, 3], [10, 6]];
  const powers = `  <div class="tw"><table>
    <caption>الأسس المشهورة في القدرات</caption>
    <thead><tr><th scope="col">الأساس</th><th scope="col">قواه</th></tr></thead>
    <tbody>
${POW.map(([b, n]) => `      <tr><th scope="row">${toAr(b)}</th><td>${T(range(1, n).map(e => `${toAr(b)}^${toAr(e)} = ${toAr(b ** e)}`).join(" ، "))}</td></tr>`).join("\n")}
    </tbody>
  </table></div>`;
  const ROOTS = [2, 3, 5, 6, 7, 8, 10, 11, 12];
  const roots = `  <div class="tw"><table>
    <caption>جذور تربيعية تقريبية لأعداد ليست مربعات كاملة</caption>
    <thead><tr><th scope="col">الجذر</th>${ROOTS.map(n => `<th scope="col">√${toAr(n)}</th>`).join("")}</tr></thead>
    <tbody><tr><th scope="row">تقريباً</th>${ROOTS.map(n => `<td>${toAr(Math.sqrt(n).toFixed(2)).replace(".", "٫")}</td>`).join("")}</tr></tbody>
  </table></div>`;
  const FR = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 6], [5, 6], [1, 8], [3, 8], [5, 8], [7, 8], [1, 9], [1, 10], [1, 20], [1, 25], [1, 50]];
  const fractions = `  <div class="tw"><table>
    <caption>الكسور المشهورة بالعدد العشري والنسبة المئوية</caption>
    <thead><tr><th scope="col">الكسر</th><th scope="col">العدد العشري</th><th scope="col">النسبة المئوية</th></tr></thead>
    <tbody>
${FR.map(([n, d]) => `      <tr><th scope="row">${T(`${toAr(n)}/${toAr(d)}`)}</th><td>${T(decAr(n, d))}</td><td>${T(pctAr(n, d))}</td></tr>`).join("\n")}
    </tbody>
  </table></div>`;
  const primes = range(2, 100).filter(n => range(2, Math.floor(Math.sqrt(n))).every(k => n % k));
  const powersRule = (RULE_PAGE_BY_KEY["numbers.powers:1"] || [])[0], rootsRule = (RULE_PAGE_BY_KEY["numbers.roots:1"] || [])[0], pctRule = (RULE_PAGE_BY_KEY["ratios.percent:4"] || [])[0];
  const lessonOf = key => M.all.find(l => l.tk === key);
  const div = lessonOf("skills.divisibility") || M.all.find(l => /القسمة/.test(l.title));
  const faq = [
    { q: "ما جداول التأسيس للقدرات؟", a: "هي جداول تحفظها قبل القوانين لأنها تختصر الحساب في أغلب أسئلة الكمي: جدول الضرب حتى ١٢، ومربعات الأعداد حتى ٢٥، والمكعبات حتى ١٢، والأسس المشهورة، والجذور التقريبية، والكسور المشهورة بالعشري والنسبة المئوية." },
    { q: "هل تكفي جداول التأسيس للحصول على درجة عالية في القدرات؟", a: "لا. هي الأساس الذي يسرّع الحساب، وبعدها تحتاج القوانين وطرق الحل والتدريب على أسئلة بأسلوب الاختبار مع الوقت." },
    { q: "وش أهم جدول أحفظه للقدرات؟", a: "جدول الضرب حتى ١٢ ومربعات الأعداد حتى ٢٥، لأنهما يدخلان في الجذور والمساحات وفيثاغورس والنسب. ثم الكسور المشهورة بنسبها المئوية." },
    { q: "كم يوماً أحتاج لحفظ جداول التأسيس؟", a: "يكفي أغلب الطلاب أسبوع إلى أسبوعين بمراجعة قصيرة كل يوم: جدول في اليوم، ثم اختبار نفسك عليه في اليوم التالي قبل الجدول الجديد." },
  ];
  const trail = [{ name: "قدراتي", url: SITE + "/", href: "/" }, { name: "دروس القسم الكمي", url: HUB_URL, href: "/qudrat/" }, { name: "جداول التأسيس" }];
  const ld = [
    { "@type": "Article", "@id": url + "#article", headline: h1, description: desc, inLanguage: "ar", url, mainEntityOfPage: url,
      datePublished: dates.published, dateModified: dates.modified, image: imgUrls("laws"),
      author: { "@id": SITE + "/#org" }, publisher: { "@id": SITE + "/#org" }, isPartOf: { "@id": SITE + "/#website" },
      about: { "@type": "Thing", name: "جداول التأسيس للقسم الكمي في اختبار القدرات العامة" } },
    ORG, WEBSITE, crumbLd(url, trail), faqLd(url, faq),
  ];
  return `${head({ title, desc, url, type: "article", ld, cssV, img: "laws", imgAlt: h1 })}
<body>
<a class="skip" href="#main">انتقل إلى المحتوى</a>
<div class="page">
${crumbHtml(trail)}
<main id="main">
<article>
  <h1>${esc(h1)}</h1>
  <p class="lead">هذه جداول التأسيس للقدرات كمي في صفحة واحدة: احفظها قبل القوانين، فهي التي تجعل الحساب في رأسك أسرع من الورقة. كل رقم فيها محسوب، وتحت كل جدول متى تحتاجه في الاختبار.</p>
  <nav class="toc" id="toc" aria-label="الجداول"><ul>
    <li><a href="#mult">جدول الضرب</a></li>
    <li><a href="#squares">المربعات والجذور</a></li>
    <li><a href="#cubes">المكعبات</a></li>
    <li><a href="#powers">الأسس المشهورة</a></li>
    <li><a href="#roots">الجذور التقريبية</a></li>
    <li><a href="#fractions">الكسور والنسب المئوية</a></li>
    <li><a href="#primes">الأعداد الأولية</a></li>
    <li><a href="#plan">كيف تحفظها</a></li>
  </ul></nav>

  <h2 id="mult">جدول الضرب من ١ إلى ١٢</h2>
  <p>تحتاجه في كل شيء: القسمة والكسور والمضاعف المشترك والمساحات. احفظه حتى تقول ناتج ٧ × ٨ قبل أن تفكر.</p>
${mult}

  <h2 id="squares">مربعات الأعداد من ١ إلى ٢٥</h2>
  <p>اقرأ الجدول في الاتجاهين: ١٤ × ١٤ = ١٩٦، و√١٩٦ = ١٤. تحتاجه في الجذور وفيثاغورس ومساحة المربع والدائرة.${rootsRule ? ` وتفصيله في <a href="${rootsRule.href}">${T(rootsRule.h1)}</a>.` : ""}</p>
${squares}

  <h2 id="cubes">المكعبات من ١ إلى ١٢</h2>
  <p>تحتاجها في حجم المكعب والجذر التكعيبي: ∛٣٤٣ = ٧ لأن ٧ × ٧ × ٧ = ٣٤٣.</p>
${cubes}

  <h2 id="powers">قوى الأعداد التي تتكرر في القدرات</h2>
  <p>قوى ٢ و٣ و٥ هي التي تتكرر في أسئلة الأسس والمعادلات الأسية: إذا رأيت ٢٥٦ فتذكّر أنها ${T("٢^٨")}، و${T("٤^٤")} أيضاً.${powersRule ? ` وطريقة استعمال الجدول في السؤال في <a href="${powersRule.href}">${T(powersRule.h1)}</a>.` : ""}</p>
${powers}

  <h2 id="roots">الجذور التربيعية التقريبية</h2>
  <p>تكفيك لمقارنة الجذور وتقدير النواتج: √٢ أكبر قليلاً من ١٫٤، و√٣ أكبر قليلاً من ١٫٧.</p>
${roots}

  <h2 id="fractions">الكسور المشهورة بالعدد العشري والنسبة المئوية</h2>
  <p>كل صف ثلاث كتابات لعدد واحد. حين ترى ١٢٫٥٪ في سؤال فهي الثُّمن، وحين ترى ٠٫٢ فهي الخُمس.${pctRule ? ` وتفصيلها في <a href="${pctRule.href}">${T(pctRule.h1)}</a>.` : ""}</p>
${fractions}

  <h2 id="primes">الأعداد الأولية أقل من ١٠٠</h2>
  <p>العدد الأولي لا يقبل القسمة إلا على ١ وعلى نفسه. والواحد ليس أولياً، و٢ هو العدد الأولي الزوجي الوحيد. عددها تحت المئة ${toAr(primes.length)}:</p>
  <p class="f">${primes.map(toAr).join(" ، ")}</p>
${div ? `  <p>ولقابلية القسمة على ٢ و٣ و٤ و٥ و٩ وغيرها قواعدها في <a href="${div.href}">درس ${esc(div.t)}</a>.</p>\n` : ""}${ctaIn("بعد الجداول تأتي القوانين: في لعبة قدراتي يأتي كل قانون في درس قصير ثم أسئلة بأسلوب الاختبار — مجاناً وبدون تسجيل.")}

  <h2 id="plan">كيف تحفظ جداول التأسيس في أسبوعين</h2>
  <ol>
    <li>جدول في اليوم: الضرب أولاً، ثم المربعات، ثم الأسس، ثم الكسور.</li>
    <li>اكتبه من ذاكرتك قبل أن تنظر إليه، ثم صحّح ما أخطأت فيه فقط.</li>
    <li>في اليوم التالي اختبر نفسك على جدول الأمس قبل الجدول الجديد.</li>
    <li>استعمله في الأسئلة: الحفظ يثبت حين تحتاجه في حل، لا حين تقرؤه.</li>
  </ol>
  <p>بعد الجداول انتقل إلى <a href="/qudrat/top-laws.html">أهم القوانين: الأكثر تكراراً</a>، ثم <a href="${RULES_DIR}">القوانين بالتفصيل</a>.</p>

  <h2 id="faq">أسئلة شائعة عن جداول التأسيس</h2>
  <dl class="faq">
${faq.map(f => `    <dt>${T(f.q)}</dt>\n    <dd>${T(f.a)}</dd>`).join("\n")}
  </dl>
${cta("من الجداول إلى الاختبار", "قدراتي لعبة مجانية: دروس قصيرة، وأسئلة بأسلوب الاختبار، ومراجعة لأخطائك. بدون تسجيل.")}
</article>
</main>
${foot("/qudrat/tables.html", dates.modified)}
</div>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ تأسيس القدرات */
/* «تأسيس القدرات» (2026-12-24): the page for the search the owner wants first, «تأسيس القدرات»,
   and its family as Google Saudi showed them that day: «تأسيس قدرات كمي»، «… مجاني»، «… PDF»،
   «أفضل دورة تأسيس قدرات», and its own questions «كيف أبدأ تأسيس قدرات؟» and «هل توجد دورة تأسيس
   قدرات مجانية؟». Every lesson of the bank sits in exactly one stage of TASIS_STAGES, in the order a
   student starts from zero; the 30-day plan is cut from those lessons by their rule counts
   (`tasisPlan`); the self-check's twelve questions are new, since no bank question is shown on two
   pages, and each one's `ok` recomputes its answer and its wrong choices. */
const TASIS_URL = SITE + "/qudrat/tasis.html";
/* each lesson page says which stage of the foundation it is, and links it */
const tasisLine = l => { const i = TASIS_STAGES.findIndex(s => s.keys.includes(l.key)); if (i < 0) throw new Error(`${l.key}: in no stage of TASIS_STAGES`);
  return `  <p class="note">هذا الدرس في <a href="/qudrat/tasis.html#${TASIS_STAGES[i].id}">المرحلة ${toAr(i + 1)} من تأسيس القدرات كمي</a>: ${esc(TASIS_STAGES[i].t)}.</p>
`; };
const TASIS_STAGES = [
  { id: "stage-1", t: "الحساب الذي يقوم عليه كل شيء", keys: ["bigsum", "fractions", "decimals", "powers", "roots", "simplify", "lcmgcd"],
    why: "هنا تُبنى سرعتك: الضرب في رأسك، وترتيب العمليات، والكسور والأعداد العشرية، والأسس والجذور، وقابلية القسمة. كل مرحلة بعدها تحتاجها، والآلة الحاسبة ممنوعة في الاختبار." },
  { id: "stage-2", t: "النسبة والتناسب والنسبة المئوية", keys: ["percent", "profit", "proportion", "speed"],
    why: "أكثر المسائل اللفظية في الكمي من هنا: النسبة المئوية، والربح والخسارة، والتناسب الطردي والعكسي، والسرعة والمسافة والزمن. وكلها تقف على الكسور التي أتقنتها في المرحلة الأولى." },
  { id: "stage-3", t: "الجبر وطرق الحل السريعة", keys: ["equations", "fastest"],
    why: "المعادلة البسيطة والمربع الكامل والفرق بين مربعين، ثم الطرق التي تختصر الوقت: تجربة الخيارات، والتعويض بأرقام سهلة." },
  { id: "stage-4", t: "الهندسة", keys: ["angles", "parallel", "triangle", "rectangle", "square", "quads", "circle", "shaded", "solids"],
    why: "الزوايا أولاً لأن المثلث والأشكال الرباعية والدائرة تقوم عليها، ثم المساحات المظللة، ثم المجسمات في آخرها." },
  { id: "stage-5", t: "العدّ والإحصاء والأنماط", keys: ["keylaws", "probstats", "mean", "cycles"],
    why: "قوانين تحفظها وتطبّقها مباشرة: المصافحات والمباريات وزاوية الساعة، والاحتمال، والوسط الحسابي، والدوريات والأنماط." },
];
const gcdN = (a, b) => b ? gcdN(b, a % b) : a;
/* the self-check: [stem, [the right choice, three wrong], solution, the lesson that teaches it, ok] */
const TASIS_CHECK = [
  ["٢٥ × ٤٤ = ؟", ["١١٠٠", "١٠٥٠", "١٠٠٠", "٩٩٠"], "٢٥ × ٤ = ١٠٠، و٤٤ = ٤ × ١١، فالناتج ١٠٠ × ١١ = ١١٠٠ بلا ضرب طويل.", "bigsum",
    () => 25 * 44 === 1100 && 4 * 11 === 44],
  ["٨ + ٢ × ٥ − ٦ ÷ ٣ = ؟", ["١٦", "١٤", "٢٠", "١٢"], "الضرب والقسمة قبل الجمع والطرح: ٢ × ٥ = ١٠ و٦ ÷ ٣ = ٢، ثم ٨ + ١٠ − ٢ = ١٦.", "bigsum",
    () => 8 + 2 * 5 - 6 / 3 === 16],
  ["٣/٤ + ٥/٨ = ؟", ["١١/٨", "٢/٣", "١", "١٥/٣٢"], "نوحّد المقامين: ٣/٤ = ٦/٨، ثم ٦/٨ + ٥/٨ = ١١/٨. وجمع البسطين والمقامين (٨/١٢ = ٢/٣) خطأ شائع.", "fractions",
    () => 3 * 8 + 5 * 4 === 11 * 4 && 8 / gcdN(8, 12) === 2 && 12 / gcdN(8, 12) === 3],
  ["٠٫٤ × ٠٫٠٥ = ؟", ["٠٫٠٢", "٠٫٢", "٠٫٠٠٢", "٢"], "٤ × ٥ = ٢٠، وفي العددين ثلاث خانات عشرية، فالناتج ٠٫٠٢٠ أي ٠٫٠٢.", "decimals",
    () => 4 * 5 === 20 && Math.abs(0.4 * 0.05 - 0.02) < 1e-12],
  ["٢^٥ × ٢^٣ = ؟", ["٢٥٦", "١٢٨", "٦٤", "٥١٢"], "عند ضرب قوتين لهما الأساس نفسه نجمع الأسين: ٢^٥ × ٢^٣ = ٢^٨ = ٢٥٦.", "powers",
    () => 2 ** 5 * 2 ** 3 === 2 ** 8 && 2 ** 8 === 256],
  ["√١٤٤ + √٨١ = ؟", ["٢١", "١٥", "١٩", "٢٣"], "√١٤٤ = ١٢ و√٨١ = ٩، فالمجموع ٢١. وجمع ما تحت الجذرين خطأ: √٢٢٥ = ١٥.", "roots",
    () => Math.sqrt(144) + Math.sqrt(81) === 21 && Math.sqrt(144 + 81) === 15],
  ["ما المضاعف المشترك الأصغر للعددين ٦ و٨؟", ["٢٤", "٤٨", "١٢", "٢"], "مضاعفات ٨ هي ٨، ١٦، ٢٤، وأولها يقبل القسمة على ٦ هو ٢٤. أما ٢ فهو القاسم المشترك الأكبر.", "lcmgcd",
    () => 6 * 8 / gcdN(6, 8) === 24 && gcdN(6, 8) === 2 && 16 % 6 !== 0],
  ["١٥٪ من ٢٤٠ = ؟", ["٣٦", "٢٤", "٣٠", "٤٨"], "١٠٪ من ٢٤٠ = ٢٤، و٥٪ نصفها ١٢، فالمجموع ٣٦.", "percent",
    () => 15 * 240 / 100 === 36 && 240 / 10 === 24],
  ["عددان النسبة بينهما ٢ : ٣ ومجموعهما ٤٥، فما العدد الأكبر؟", ["٢٧", "١٨", "٣٠", "١٥"], "الأجزاء ٢ + ٣ = ٥، والجزء الواحد ٤٥ ÷ ٥ = ٩، فالأكبر ٣ × ٩ = ٢٧ والأصغر ١٨.", "proportion",
    () => 45 / 5 === 9 && 3 * 9 === 27 && 2 * 9 + 3 * 9 === 45],
  ["إذا كان ٣س − ٧ = ١٤ فما قيمة س؟", ["٧", "٣", "٢١", "٥"], "نضيف ٧ إلى الطرفين: ٣س = ٢١، ثم نقسم على ٣: س = ٧.", "equations",
    () => 3 * 7 - 7 === 14],
  ["مستطيل طوله ١٢ سم وعرضه ٥ سم، فما طول قطره؟", ["١٣ سم", "١٧ سم", "٣٤ سم", "٦٠ سم"], "القطر وتر مثلث قائم ضلعاه ١٢ و٥: ١٢^٢ + ٥^٢ = ١٤٤ + ٢٥ = ١٦٩، و√١٦٩ = ١٣. أما ٣٤ فمحيطه و٦٠ مساحته.", "rectangle",
    () => 12 ** 2 + 5 ** 2 === 169 && Math.sqrt(169) === 13 && 2 * (12 + 5) === 34 && 12 * 5 === 60],
  ["ما الوسط الحسابي للأعداد ٤، ٧، ١٠، ١٥؟", ["٩", "٨٫٥", "١٠", "٣٦"], "المجموع ٤ + ٧ + ١٠ + ١٥ = ٣٦، وعددها ٤، فالوسط ٣٦ ÷ ٤ = ٩. أما ٨٫٥ فهو الوسيط.", "mean",
    () => (4 + 7 + 10 + 15) / 4 === 9 && (7 + 10) / 2 === 8.5],
];
/* the 30 days: two of the tables, a lesson or two a day, a review after every six study days and
   one of everything, then the comparisons and the mock. Adjacent lessons of one stage with the
   fewest rules between them share a day until the study days fit. */
function tasisPlan(M) {
  const byKey = new Map(M.all.map(l => [l.key, l]));
  const placed = TASIS_STAGES.flatMap(s => s.keys);
  const lost = M.all.filter(l => !placed.includes(l.key)).map(l => l.key), twice = placed.filter((k, i) => placed.indexOf(k) !== i), none = placed.filter(k => !byKey.has(k));
  if (lost.length || twice.length || none.length) throw new Error(`TASIS_STAGES: ${lost.length ? "no stage for " + lost.join(", ") + " " : ""}${twice.length ? "twice: " + twice.join(", ") + " " : ""}${none.length ? "no lesson " + none.join(", ") : ""}`);
  const STUDY = 22, REVIEW_EVERY = 6;
  const days = TASIS_STAGES.flatMap(s => s.keys.map(k => ({ stage: s, lessons: [byKey.get(k)] })));
  const weight = d => d.lessons.reduce((n, l) => n + l.rules.length, 0);
  while (days.length > STUDY) {
    let best = -1;
    for (let i = 0; i + 1 < days.length; i++) {
      if (days[i].stage !== days[i + 1].stage || days[i].lessons.length > 1 || days[i + 1].lessons.length > 1) continue;
      if (best < 0 || weight(days[i]) + weight(days[i + 1]) < weight(days[best]) + weight(days[best + 1])) best = i;
    }
    if (best < 0) throw new Error("tasisPlan: no two lessons left to share a day");
    days.splice(best, 2, { stage: days[best].stage, lessons: [...days[best].lessons, ...days[best + 1].lessons] });
  }
  const plan = [{ kind: "tables1" }, { kind: "tables2" }];
  days.forEach((d, i) => { plan.push({ kind: "study", ...d }); if ((i + 1) % REVIEW_EVERY === 0 && i + 1 < days.length) plan.push({ kind: "review" }); });
  plan.push({ kind: "all" }, { kind: "cmp" }, { kind: "mock" });
  if (plan.length !== 30) throw new Error(`tasisPlan: ${plan.length} days, not ٣٠`);
  return plan.map((d, i) => ({ n: i + 1, ...d }));
}
/* «مخطط التأسيس» (2026-12-25, notes/seo.md): tools/tasis/planner.js and planner.css, inlined into the
   page with its data (the self-check's lessons and stages, the 30 days); the page reads the same
   without them */
const TASIS_PLANNER_CSS = fs.readFileSync(path.join(ROOT, "tools", "tasis", "planner.css"), "utf8").replace(/\r\n/g, "\n");
function tasisPlanner(M, plan, checks, dayCell) {
  const src = fs.readFileSync(path.join(ROOT, "tools", "tasis", "planner.js"), "utf8").replace(/\r\n/g, "\n");
  if (!src.includes("/*DATA*/null")) throw new Error("tools/tasis/planner.js: no /*DATA*/null to fill");
  const stageIx = s => TASIS_STAGES.indexOf(s);
  const data = {
    site: SITE, url: TASIS_URL, font: FONT_URL,
    stages: TASIS_STAGES.map(s => ({ t: s.t })),
    checks: checks.map(c => ({ s: TASIS_STAGES.findIndex(s => s.keys.includes(c.l.key)), t: c.l.t, href: c.l.href })),
    reviewHtml: dayCell({ kind: "review" }),
    plan: plan.map(d => d.kind === "study"
      ? { k: "study", s: stageIx(d.stage), L: d.lessons.map(l => ({ t: l.t, href: l.href, r: l.rules.length })) }
      : { k: d.kind, s: -1, html: dayCell(d) }),
  };
  if (data.checks.some(c => c.s < 0)) throw new Error("tasisPlanner: a self-check lesson in no stage");
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  const out = src.replace("/*DATA*/null", json);
  if (/<\/script/i.test(out)) throw new Error("tasisPlanner: the script would close its own tag");
  return out.trim();
}
function tasisPage(M, dates, cssV) {
  const { all, totals } = M;
  const url = TASIS_URL;
  const byKey = new Map(all.map(l => [l.key, l]));
  TASIS_CHECK.forEach(([q, ch, , k, ok], i) => {
    if (!ok()) throw new Error(`TASIS_CHECK ${i + 1} «${q}»: its numbers do not compute`);
    if (new Set(ch).size !== 4) throw new Error(`TASIS_CHECK ${i + 1}: four choices that are not four different ones`);
    if (!byKey.has(k)) throw new Error(`TASIS_CHECK ${i + 1}: no lesson ${k}`);
  });
  const plan = tasisPlan(M);
  const U = ruleUse(M);
  const top = U.ranked.slice(0, 10);
  const ruleHref = x => { const p = (RULE_PAGE_BY_KEY[x.key] || [])[0]; return p ? p.href : `${x.l.href}#${x.r.id}`; };
  const lessonLink = l => `<a href="${l.href}">${esc(l.t)}</a>`;
  /* the self-check's choices in a fixed shuffle, so the right one is not always first */
  const SPOT = [1, 3, 0, 2, 2, 0, 3, 1, 0, 2, 1, 3];
  const checks = TASIS_CHECK.map(([q, ch, sol, k], i) => {
    const at = SPOT[i % SPOT.length], wrong = ch.slice(1), choices = [...wrong.slice(0, at), ch[0], ...wrong.slice(at)];
    return { q, choices, a: at, sol, l: byKey.get(k) };
  });
  const h1 = "تأسيس القدرات كمي من الصفر: دورة تأسيس مجانية خطوة بخطوة";
  const title = "تأسيس القدرات كمي من الصفر: اختبار مستوى وجدول مذاكرة | قدراتي";
  const desc = fit([`تأسيس القدرات كمي من الصفر مجاناً: اختبار قصير يكشف مستواك، وجدول مذاكرة يُصنع لك بتاريخ اختبارك ويُضاف إلى تقويم جوالك، و${nLessons(totals.lessons)} في خمس مراحل، وملزمة PDF.`]);
  const stageLessons = s => s.keys.map(k => byKey.get(k));
  const ruleSum = ls => ls.reduce((n, l) => n + l.rules.length, 0);
  const faq = [
    { q: "ما هو تأسيس القدرات؟", a: "هو أن تتعلّم المهارات التي تقوم عليها أسئلة القسم الكمي قبل أن تتدرّب على أسئلة كثيرة: الحساب في رأسك، والكسور والأعداد العشرية، والأسس والجذور، والنسبة والتناسب، والمعادلات، والهندسة، والعدّ والإحصاء." },
    { q: "كيف أبدأ تأسيس قدرات؟", a: `ابدأ باختبار التأسيس القصير في هذه الصفحة لتعرف أين تقف، ثم احفظ جداول التأسيس، ثم امشِ على المراحل الخمس بالترتيب: ${joinTitles(TASIS_STAGES.map(s => s.t))}. ولكل درس صفحة بقوانينه وأمثلته وأسئلته المحلولة.` },
    { q: "هل توجد دورة تأسيس قدرات مجانية؟", a: `نعم. هذه الصفحة دورة تأسيس مجانية للقسم الكمي: ${nLessons(totals.lessons)}، و${nRules(totals.rules)}، و${nQsA(totals.questions, "asl")} بحلولها، ولعبة قدراتي تقدّمها دروساً قصيرة بلا تسجيل ولا اشتراك. وفي صفحة هيئة تقويم التعليم والتدريب دليل رسمي للاختبار واختبار تجريبي.` },
    { q: "كيف أسوي جدول مذاكرة للقدرات؟", a: "في «اصنع جدول مذاكرتك» في هذه الصفحة: اكتب تاريخ اختبارك أو اختر كم يوماً عندك، فيصنع لك قدراتي جدولاً يوماً بيوم من دروس التأسيس بالتاريخ الميلادي والهجري، وتضيفه إلى تقويم جوالك فيذكّرك كل يوم برابط درسه. وإن حللت اختبار التأسيس قبله بُني الجدول على نتيجتك." },
    { q: "كم يحتاج تأسيس القدرات من وقت؟", a: "بالخطة في هذه الصفحة ٣٠ يوماً، بساعة إلى ساعتين في اليوم. ومن عنده أساس جيد ينهيه أسرع: اختبار تحديد المستوى في قدراتي يتخطّى به الدروس التي يعرفها." },
    { q: "هل التأسيس ضروري قبل حل التجميعات؟", a: "إذا أخطأت في ثلاثة أسئلة أو أكثر من اختبار التأسيس في هذه الصفحة فنعم: الأسئلة الكثيرة تدرّبك على السرعة، والتأسيس يعطيك الطريقة التي تحل بها. ومن أتقن الأساس ينتقل إلى التدريب بأسلوب الاختبار مباشرة." },
    { q: "ما الفرق بين التأسيس والتجميعات؟", a: "التأسيس يعلّمك القوانين والمهارات درساً بعد درس، والتجميعات أسئلة يجمعها الطلاب ممن اختبروا قبلهم. وأسئلة قدراتي مكتوبة على أسلوب الاختبار ومستواه، وكل سؤال معه حلّه خطوة بخطوة." },
    { q: "هل يوجد تأسيس قدرات كمي PDF؟", a: `نعم. في أعلى هذه الصفحة زر «حمّل ملزمة تأسيس القدرات كمي PDF»: ملزمة مجانية للطباعة فيها المراحل الخمس وخطة ٣٠ يوماً وجدول الضرب والمربعات وأهم قوانين كل درس واختبار التأسيس بأجوبته. وفي صفحة قوانين القدرات كمي ملف آخر فيه ${nRules(totals.rules)} مرتّبة بالوحدة والدرس.` },
    { q: "هل يناسب هذا التأسيس اختبار القدرات للجامعيين؟", a: "دروس قدراتي مبنية على القسم الكمي في اختبار القدرات العامة لطلاب الثانوية. واختبار القدرات للجامعيين اختبار آخر من المركز الوطني للقياس، فأساسيات الحساب والنسب والهندسة هنا تنفعك في مراجعتها، لكن اقرأ محتوى اختبارك في دليله على موقع الهيئة قبل أن تعتمد عليها." },
    { q: "هل يغطي هذا التأسيس القسم اللفظي؟", a: "لا. قدراتي للقسم الكمي فقط، ولا دروس فيه بعد للتناظر اللفظي وإكمال الجمل والخطأ السياقي واستيعاب المقروء. ولا يوجد فيه بعد درس مستقل لتفسير البيانات والرسوم البيانية." },
    { q: "هل قدراتي تابع لهيئة تقويم التعليم والتدريب؟", a: "لا. قدراتي لعبة مستقلة للتدريب على القسم الكمي، غير تابعة للهيئة، وليس «اختبارات قدراتي» التي تقدّمها الهيئة لطلاب الصفوف من الثالث إلى العاشر." },
  ];
  const trail = [{ name: "قدراتي", url: SITE + "/", href: "/" }, { name: "دروس القسم الكمي", url: HUB_URL, href: "/qudrat/" }, { name: "تأسيس القدرات" }];
  const ld = [
    { "@type": "Article", "@id": url + "#article", headline: h1, description: desc, inLanguage: "ar", url, mainEntityOfPage: url,
      datePublished: dates.published, dateModified: dates.modified, image: imgUrls("lessons"),
      author: { "@id": SITE + "/#org" }, publisher: { "@id": SITE + "/#org" }, isPartOf: { "@id": SITE + "/#website" },
      about: { "@type": "Thing", name: "تأسيس القسم الكمي في اختبار القدرات العامة" }, mentions: { "@id": url + "#course" } },
    { "@type": "Course", "@id": url + "#course", name: "تأسيس القدرات كمي من الصفر", description: desc, url, inLanguage: "ar",
      provider: { "@id": SITE + "/#org" }, isAccessibleForFree: true, educationalLevel: "المرحلة الثانوية",
      teaches: TASIS_STAGES.map(s => s.t),
      syllabusSections: TASIS_STAGES.map((s, i) => ({ "@type": "Syllabus", name: `المرحلة ${toAr(i + 1)}: ${s.t}`, description: stageLessons(s).map(l => plain(l.t)).join("، ") })),
      hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", inLanguage: "ar" },
      offers: { "@type": "Offer", price: 0, priceCurrency: "SAR", category: "Free" } },
    ORG, WEBSITE, crumbLd(url, trail), faqLd(url, faq),
  ];
  const dayCell = d => {
    if (d.kind === "tables1") return `<a href="/qudrat/tables.html#mult">جدول الضرب</a> و<a href="/qudrat/tables.html#squares">مربعات الأعداد</a>`;
    if (d.kind === "tables2") return `<a href="/qudrat/tables.html#powers">الأسس</a> و<a href="/qudrat/tables.html#roots">الجذور</a> و<a href="/qudrat/tables.html#fractions">الكسور المشهورة</a>، ثم اختبار تحديد المستوى في <a href="${SITE}/">لعبة قدراتي</a>`;
    if (d.kind === "review") return "مراجعة: أعد حل ما أخطأت فيه في دروس الأيام الماضية، واكتب قوانينها من ذاكرتك";
    if (d.kind === "all") return `مراجعة شاملة: <a href="/qudrat/top-laws.html">أهم القوانين</a> و<a href="/qudrat/laws.html">ورقة القوانين</a>`;
    if (d.kind === "cmp") return `<a href="/qudrat/comparisons.html">أسئلة المقارنة</a>: الخيارات الأربعة ومتى تكون المعطيات غير كافية`;
    if (d.kind === "mock") return `<a href="/qudrat-mock-test.html">اختبار تجريبي</a> بمؤقّت، ثم راجع كل سؤال أخطأت فيه`;
    return d.lessons.map(l => `${lessonLink(l)} (${nRules(l.rules.length)})`).join("، ثم ");
  };
  const stageOf = d => d.kind === "study" ? toAr(TASIS_STAGES.indexOf(d.stage) + 1) : d.kind.startsWith("tables") ? "الجداول" : d.kind === "cmp" || d.kind === "mock" ? "الاختبار" : "مراجعة";
  return `${head({ title, desc, url, type: "article", ld, cssV, img: "lessons", imgAlt: h1, extra: `<style>\n${TASIS_PLANNER_CSS}</style>\n` })}
<body>
<a class="skip" href="#main">انتقل إلى المحتوى</a>
<div class="page">
${crumbHtml(trail)}
<main id="main">
<article>
  <h1>${esc(h1)}</h1>
  <p class="lead">تأسيس القدرات هو أن تبني المهارات التي يقوم عليها القسم الكمي قبل أن تحل أسئلة كثيرة. هذه دورة تأسيس مجانية للكمي من الصفر: ${nLessons(totals.lessons)} مرتّبة في خمس مراحل، فيها ${nRules(totals.rules)} و${nQsA(totals.questions, "asl")} بحلولها، وخطة ٣٠ يوماً، وكلها بلا تسجيل ولا اشتراك. وبعد اختبار التأسيس <a href="#planner">اصنع جدول مذاكرتك</a> بتاريخ اختبارك.</p>
  <p><a class="btn" href="${TASIS_PDF_HREF}" download>حمّل ملزمة تأسيس القدرات كمي PDF</a></p>
  <p class="note">هذه الصفحة للقسم الكمي. والقسم الكمي ٤٥٪ من اختبار التخصصات العلمية و٢٥٪ من اختبار التخصصات النظرية، كما في <a href="/qudrat-kami.html">دليل القسم الكمي</a> نقلاً عن صفحة الهيئة. ولا يوجد في قدراتي بعد درس مستقل لتفسير البيانات والرسوم البيانية، ولا دروس للقسم اللفظي.</p>
  <nav class="toc" id="toc" aria-label="في هذه الصفحة"><ul>
    <li><a href="#check">اختبر تأسيسك</a></li>
    <li><a href="#planner">اصنع جدول مذاكرتك</a></li>
    <li><a href="#start">من أين تبدأ؟</a></li>
${TASIS_STAGES.map((s, i) => `    <li><a href="#${s.id}">المرحلة ${toAr(i + 1)}: ${esc(s.t)}</a></li>`).join("\n")}
    <li><a href="#plan">جدول المذاكرة: ٣٠ يوماً</a></li>
    <li><a href="#laws">أهم قوانين التأسيس</a></li>
    <li><a href="#mistakes">أخطاء تضيّع التأسيس</a></li>
    <li><a href="#faq">أسئلة شائعة</a></li>
  </ul></nav>

  <h2 id="check">اختبر تأسيسك: ${toAr(checks.length)} سؤالاً قبل أن تبدأ</h2>
  <p>أسئلة قصيرة من مراحل التأسيس، كل واحد منها يُحل في أقل من دقيقة بلا آلة حاسبة. اختر جوابك ثم افتح الحل. إذا أخطأت في ثلاثة أسئلة أو أكثر فابدأ من المرحلة الأولى، وإذا أخطأت في سؤال أو اثنين فابدأ بدرس كل سؤال أخطأت فيه ثم اتبع الخطة.</p>
  <div class="qs" id="checkQs">
${checks.map((c, i) => `  <article class="qcard" id="check-${i + 1}">
  <h3><span class="qn">${toAr(i + 1)})</span> ${T(c.q)}</h3>
  <ol class="choices pick">
${c.choices.map((x, j) => `    <li${j === c.a ? ' class="c"' : ""}>${pickInput(`tasis-${i + 1}`, j)} <span class="l">${LETTERS[j]}</span> <span>${T(x)}</span></label></li>`).join("\n")}
  </ol>
  <details>
    <summary>اعرض الحل</summary>
    <div class="ans">
      <p class="ok">الإجابة الصحيحة: (${LETTERS[c.a]}) ${T(c.choices[c.a])}</p>
      <p>${T(c.sol)}</p>
      <p>درسه: <a href="${c.l.href}">${esc(c.l.h)}</a></p>
    </div>
  </details>
  </article>`).join("\n")}
  </div>
  <div class="tl" id="score" hidden>
    <button type="button" class="tl-btn" id="scoreBtn">احسب نتيجتي واعرف من أين أبدأ</button>
    <div class="tl-out" id="scoreOut" aria-live="polite"></div>
  </div>

  <h2 id="planner">اصنع جدول مذاكرتك للقدرات</h2>
  <p>اكتب تاريخ اختبارك أو اختر كم يوماً عندك، فيصنع لك قدراتي جدول مذاكرة يوماً بيوم من دروس التأسيس، بالتاريخ الميلادي والهجري. وإذا حللت اختبار التأسيس فوق يُبنى الجدول على نتيجتك: المرحلة التي أجبت أسئلتها كلها صح تصير مراجعة سريعة، والدرس الذي أخطأت في سؤاله يأخذ وقته. يُحفظ الجدول في جهازك، وتضيفه إلى تقويم جوالك فيذكّرك كل يوم برابط درسه، وتطبعه.</p>
  <noscript><p class="note">إن لم يظهر لك الجدول هنا فالجدول الثابت لثلاثين يوماً تحت في <a href="#plan">جدول مذاكرة تأسيس القدرات</a>.</p></noscript>
  <form class="tl" id="pl" hidden>
    <fieldset><legend>كم يوماً عندك قبل الاختبار؟</legend>
      <div class="tl-chips">
        <label><input type="radio" name="plDays" value="14"> أسبوعان</label>
        <label><input type="radio" name="plDays" value="30" checked> شهر</label>
        <label><input type="radio" name="plDays" value="45"> شهر ونصف</label>
        <label><input type="radio" name="plDays" value="60"> شهران</label>
      </div>
    </fieldset>
    <div class="tl-row">
      <div><label class="f" for="plExam">أو اكتب تاريخ اختبارك</label><input type="date" id="plExam"></div>
      <div><label class="f" for="plHour">وقت التذكير</label><select id="plHour"><option value="16">٤ العصر</option><option value="19" selected>٧ المساء</option><option value="21">٩ الليل</option></select></div>
    </div>
    <button type="submit" class="tl-btn">اصنع جدولي</button>
  </form>
  <div class="tl tl-res" id="plOut" aria-live="polite"></div>
${ctaIn("اختبار تحديد المستوى في لعبة قدراتي يفعل هذا لكل وحدة: يسألك عن الدروس، ثم يبدأ بك من أول درس تحتاجه — مجاناً وبدون تسجيل.")}

  <h2 id="start">من أين تبدأ تأسيس القدرات؟</h2>
  <ol>
    <li>احفظ <a href="/qudrat/tables.html">جداول التأسيس</a> أولاً: جدول الضرب حتى ١٢، ومربعات الأعداد حتى ٢٥، والأسس والكسور المشهورة. هي التي تجعل الحساب في رأسك أسرع من الورقة.</li>
    <li>امشِ على المراحل الخمس بالترتيب، فكل مرحلة تقف على التي قبلها.</li>
    <li>في كل درس اقرأ القانون ومثاله، ثم حل أسئلة الدرس قبل أن تنظر في حلولها.</li>
    <li>اكتب كل خطأ في دفتر، وأعد السؤال بعد يومين: الخطأ الذي لا يعود إليك لا تتعلّم منه.</li>
    <li>في آخر التأسيس تدرّب على <a href="/qudrat/comparisons.html">أسئلة المقارنة</a> وعلى <a href="/qudrat-mock-test.html">اختبار تجريبي</a> بمؤقّت.</li>
  </ol>
${TASIS_STAGES.map((s, i) => { const ls = stageLessons(s); return `
  <section class="unit" id="${s.id}" aria-labelledby="${s.id}-h">
    <h2 id="${s.id}-h">المرحلة ${toAr(i + 1)}: ${esc(s.t)}</h2>
    <p>${esc(s.why)} ${nLessons(ls.length)}، فيها ${nRules(ruleSum(ls))}.</p>
    <ul class="cards two">
${ls.map(l => `      <li><a href="${l.href}"><span class="t">${esc(l.h)}</span> <span class="m">${nRules(l.rules.length)}، و${nQs(l.questions.length)} في قدراتي</span> <span class="s">${T(bare(l.top[0].r.name))}: ${T(ruleLine(l.top[0].r))}</span></a></li>`).join("\n")}
    </ul>
  </section>`; }).join("\n")}

  <h2 id="plan">جدول مذاكرة تأسيس القدرات: خطة ٣٠ يوماً</h2>
  <p>هذا جدول مذاكرة للقسم الكمي في شهر: ساعة إلى ساعتين في اليوم، تقرأ قوانين درس اليوم وأمثلتها، ثم تحل أسئلته، ثم تلعب الدرس في قدراتي لتثبّته. بعد كل ستة أيام دراسة يوم مراجعة. وإذا كان عندك أسبوعان فقط فاجمع كل يومين من الخطة في يوم، وإذا كان عندك شهران فخذ كل يوم في يومين: الأول للقوانين وأمثلتها، والثاني لأسئلتها ومراجعة أخطائك.</p>
  <div class="tw"><table>
    <caption>جدول مذاكرة تأسيس القدرات كمي في ٣٠ يوماً</caption>
    <thead><tr><th scope="col">اليوم</th><th scope="col">المرحلة</th><th scope="col">ماذا تذاكر</th></tr></thead>
    <tbody>
${plan.map(d => `      <tr><th scope="row">${toAr(d.n)}</th><td>${stageOf(d)}</td><td>${dayCell(d)}</td></tr>`).join("\n")}
    </tbody>
  </table></div>

  <h2 id="laws">أهم قوانين التأسيس</h2>
  <p>هذه أكثر القوانين التي تحتاجها حلول أسئلة قدراتي الأصلية (${nQs(U.total)})، وهي عدّ لأسئلتنا لا لأسئلة الاختبار الرسمي. الترتيب كاملاً في <a href="/qudrat/top-laws.html">أهم قوانين القدرات كمي</a>، والقوانين كلها في <a href="/qudrat/laws.html">ورقة القوانين</a>.</p>
  <ol>
${top.map(x => `    <li><a href="${ruleHref(x)}">${T(bare(x.r.name))}</a>: ${T(ruleLine(x.r))} (${nQs(x.n)})</li>`).join("\n")}
  </ol>

  <h2 id="mistakes">أخطاء تضيّع التأسيس</h2>
  <ul class="tips">
    <li>حل أسئلة كثيرة قبل التأسيس: تحفظ أجوبة لا طرقاً، ويضيع منك أول سؤال جديد.</li>
    <li>حفظ القانون بلا مثال: القانون يثبت حين تستعمله في سؤال، لا حين تقرؤه.</li>
    <li>الاعتماد على الآلة الحاسبة في التدريب: لا يُسمح بها في الاختبار، فتدرّب بدونها من أول يوم.</li>
    <li>القفز إلى الهندسة قبل الكسور والنسب: أغلب مسائلها تنتهي بكسر أو نسبة.</li>
    <li>ترك الأخطاء بلا مراجعة: السؤال الذي أخطأت فيه هو أنفع سؤال تعيده.</li>
  </ul>

  <h2 id="faq">أسئلة شائعة عن تأسيس القدرات</h2>
  <dl class="faq">
${faq.map(f => `    <dt>${T(f.q)}</dt>\n    <dd>${T(f.a)}</dd>`).join("\n")}
  </dl>
${cta("ابدأ تأسيسك الآن", "قدراتي لعبة مجانية: دروس قصيرة بالترتيب، وأسئلة بأسلوب الاختبار، ومراجعة لأخطائك، واختبار تجريبي. بدون تسجيل.")}
</article>
</main>
${foot("/qudrat/tasis.html", dates.modified)}
</div>
<script>
${tasisPlanner(M, plan, checks, dayCell)}
</script>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ comparisons */
function comparisonsPage(M, dates, cssV) {
  const { all, comparisons, insuffQs, totals, D } = M;
  const url = SITE + "/qudrat/comparisons.html";
  const fast = all.find(l => l.key === "fastest");
  const rule = name => { const r = fast.rules.find(x => x.orig.includes(name)); if (!r) throw new Error("fastest: no rule " + name); return r; };
  const insuff = rule("غير كافية"), subst = rule("استبدال المتغيرات"), smart = rule("اختيار الأرقام الذكية"), even = rule("الأسس الزوجية");
  const withCmp = all.map(l => ({ l, n: l.questions.filter(q => q.format === "comparison").length })).filter(x => x.n);
  const nShown = comparisons.length + insuffQs.length;
  /* the title asks when: the rule answers it, said as a clause («إذا أعطى …» ← «يعطي …») */
  const insuffWhen = plain(insuff.formula).replace(/\s*←.*$/, "").replace(/^إذا أعطى /, "يعطي ");
  if (insuffWhen === plain(insuff.formula) || /^إذا/.test(insuffWhen)) throw new Error(`fastest «${insuff.name}»: its formula no longer reads «إذا أعطى … ←»: ${insuff.formula}`);
  const h1 = `أسئلة المقارنة في اختبار القدرات — الخيارات الأربعة و${nExSolved(nShown)}`;
  const title = `أسئلة المقارنة في القدرات الكمي: متى تكون المعطيات غير كافية؟ | قدراتي`;
  const desc = fit([`كيف تحل أسئلة المقارنة في القسم الكمي من اختبار القدرات: الخيارات الأربعة الثابتة كما في الدليل الرسمي، ومتى تختار «المعطيات غير كافية»، و${nExSolved(nShown)}.`]);
  const trail = [{ name: "قدراتي", url: SITE + "/", href: "/" }, { name: "دروس القسم الكمي", url: HUB_URL, href: "/qudrat/" }, { name: "أسئلة المقارنة" }];
  GUIDE_CMP.forEach((g, i) => { if (!g.startsWith(D.CMP[i])) throw new Error(`CMP_CHOICES[${i}] «${D.CMP[i]}» is not the guide's «${g}»`); });
  const choiceList = GUIDE_CMP.map((c, i) => `${LETTERS[i]}) ${c}`).join("، ");
  const faq = [
    { q: "ما خيارات أسئلة المقارنة في اختبار القدرات؟", a: `أربعة خيارات ثابتة في كل سؤال مقارنة، كما يطبعها الدليل الإرشادي: ${choiceList}.` },
    { q: "متى أختار «المعطيات غير كافية» في القدرات؟", a: `${endStop(plain(insuff.formula))} لذلك عوّض مرتين بأعداد مختلفة، مثل موجب ثم سالب أو كسر، فإن اختلفت النتيجة فاختر «${D.CMP[3]}».` },
    { q: "هل يُسمح بالآلة الحاسبة في اختبار القدرات؟", a: "لا. ينص الدليل الإرشادي لاختبار القدرات العامة على أن استخدام الآلة الحاسبة غير مسموح به في الاختبار." },
    { q: "كم سؤال مقارنة في قدراتي؟", a: `${nCmp(totals.cmp)} أصلية موزّعة على ${nLessons(withCmp.length)}، كلها بالخيارات الأربعة نفسها ومع الحل خطوة بخطوة.` },
  ];
  const ld = [
    { "@type": "Article", "@id": url + "#article", headline: h1, description: desc, inLanguage: "ar", url, mainEntityOfPage: url,
      datePublished: dates.published, dateModified: dates.modified, image: imgUrls("comparisons"),
      author: { "@id": SITE + "/#org" }, publisher: { "@id": SITE + "/#org" }, isPartOf: { "@id": SITE + "/#website" },
      about: { "@type": "Thing", name: "أسئلة المقارنة — القسم الكمي في اختبار القدرات العامة" },
      citation: [
        { "@type": "CreativeWork", name: SRC.guide.name + " — أسئلة المقارنة", url: guideAt(12), publisher: ETEC },
        { "@type": "CreativeWork", name: SRC.guide.name + " — الآلة الحاسبة", url: guideAt(19), publisher: ETEC }] },
    ORG, WEBSITE, crumbLd(url, trail), faqLd(url, faq),
  ];
  return `${head({ title, desc, url, type: "article", ld, cssV, img: "comparisons", imgAlt: h1 })}
<body>
<a class="skip" href="#main">انتقل إلى المحتوى</a>
<div class="page">
${crumbHtml(trail)}
<main id="main">
<article>
  <h1>${esc(h1)}</h1>
  <p class="lead">تكون «<a href="#insufficient">المعطيات غير كافية</a>» في سؤال المقارنة في القدرات حين ${T(insuffWhen)}${exampleOf(insuff) ? `. مثال: ${T(exampleOf(insuff))}` : ""}.</p>
  <p>سؤال المقارنة في القسم الكمي يعطيك قيمتين، الأولى في الجهة اليمنى والثانية في الجهة اليسرى، وتختار علاقتهما من أربعة خيارات ثابتة لا تتغيّر من سؤال إلى آخر. هذا ما يصفه <a href="${guideAt(12)}" rel="noopener">الدليل الإرشادي لاختبار القدرات العامة (ص ١٢)</a>.</p>
  <nav class="toc" aria-label="في هذه الصفحة"><ul>
    <li><a href="#choices">الخيارات الأربعة</a></li>
    <li><a href="#insufficient">المعطيات غير كافية</a></li>
    <li><a href="#examples">أمثلة محلولة</a></li>
    <li><a href="#lessons">أين تتدرّب</a></li>
    <li><a href="#faq">أسئلة شائعة</a></li>
  </ul></nav>
${ctaIn(`تدرّب على ${nCmp(totals.cmp)} بالخيارات الأربعة نفسها في لعبة قدراتي — مجاناً وبدون تسجيل.`)}

  <h2 id="choices">الخيارات الأربعة في أسئلة المقارنة</h2>
  <ol class="choices">
${GUIDE_CMP.map((c, i) => `    <li><span class="l">${LETTERS[i]}</span> <span>${esc(c)}</span></li>`).join("\n")}
  </ol>
  <p style="margin-top:10px">هكذا يكتبها <a href="${guideAt(12)}" rel="noopener">الدليل الإرشادي (ص ١٢)</a>. وفي أسئلة قدراتي وفي الأمثلة أدناه يظهر الخياران الأولان مختصرين: «${esc(D.CMP[0])}» و«${esc(D.CMP[1])}».</p>
  <p style="margin-top:10px">لأن الخيارات ثابتة، احفظها مرة واحدة ولا تقرأها في كل سؤال. ولأن الآلة الحاسبة غير مسموح بها في الاختبار (<a href="${guideAt(19)}" rel="noopener">الدليل الإرشادي، ص ١٩</a>)، فأسرع طريق هو أن تقارن دون أن تحسب كل قيمة إلى آخرها: أرجع القيمتين إلى أصل مشترك وقارن الفرق.</p>

  <h2 id="insufficient">متى تكون «المعطيات غير كافية»؟</h2>
  <section class="rule" id="${insuff.id}" aria-labelledby="ri-h">
    <h3 id="ri-h">${T(insuff.name)}</h3>
    <p class="f"><span class="k">القاعدة:</span> ${T(insuff.formula)}</p>
    <p><span class="lab">متى تستخدمه:</span> ${T(insuff.when)}</p>
  </section>
  <ul class="tips">
    <li><b>${T(subst.name)}:</b> ${T(subst.formula)} — ${T(subst.when)}.</li>
    <li><b>${T(smart.name)}:</b> ${T(smart.formula)} — ${T(smart.when)}.</li>
    <li><b>${T(even.name)}:</b> ${T(even.formula)} — ${T(even.when)}.</li>
${fast.tricks.filter(t => /المقارن/.test(t)).map(t => `    <li>${T(t)}</li>`).join("\n")}
  </ul>
  <p style="margin-top:10px">هذه القواعد من درس <a href="${fast.href}">${esc(fast.h)}</a>. ${insuffQs.length > 1 ? "وهذه أسئلة جوابها" : "وهذا سؤال جوابه"} «${esc(D.CMP[3])}»:</p>
  <div class="qs">
${insuffQs.map((c, i) => questionHtml(c.q, `مثال على «${esc(D.CMP[3])}»${insuffQs.length > 1 ? " " + toAr(i + 1) : ""}`, c.l, D.CMP)).join("\n")}
  </div>

  <h2 id="examples">${nCmpSolved(comparisons.length)}</h2>
  <p>أسئلة أصلية من بنك قدراتي، من وحدات مختلفة. حلّها أولاً ثم افتح الحل.</p>
  <div class="qs">
${comparisons.map((c, i) => questionHtml(c.q, `المقارنة ${toAr(i + 1)}`, c.l, D.CMP)).join("\n")}
  </div>
  ${REPORT}

  <h2 id="lessons">أين تجد أسئلة المقارنة في قدراتي؟</h2>
  <p>سؤالا مقارنة آخران محلولان في <a href="/qudrat-mock-test.html#sample">عيّنة الاختبار التجريبي</a>، وفي اللعبة نفسها كل هذه الأسئلة داخل دروسها:</p>
  <div class="tw"><table>
    <caption>${nCmp(totals.cmp)} في ${nLessons(withCmp.length)}</caption>
    <thead><tr><th scope="col">الدرس</th><th scope="col">أسئلة المقارنة</th></tr></thead>
    <tbody>
${withCmp.map(({ l, n }) => `      <tr><th scope="row"><a href="${l.href}">${esc(l.h)}</a></th><td>${toAr(n)}</td></tr>`).join("\n")}
    </tbody>
  </table></div>

  <h2 id="faq">أسئلة شائعة عن أسئلة المقارنة</h2>
  <dl class="faq">
${faq.map(f => `    <dt>${T(f.q)}</dt>\n    <dd>${T(f.a)}</dd>`).join("\n")}
  </dl>

  <h2 id="sources">المصادر</h2>
  <ul class="src">
    <li><a href="${guideAt(12)}" rel="noopener">${esc(SRC.guide.name)}</a> (ملف PDF): وصف أسئلة المقارنة وخياراتها الأربعة (ص ١٢)، ومنع الآلة الحاسبة في الاختبار (<a href="${guideAt(19)}" rel="noopener">ص ١٩</a>). اطّلعنا عليه في <time datetime="${SRC.checked}">${arDate(SRC.checked)}</time>.</li>
  </ul>
${cta("تدرّب على أسئلة المقارنة في قدراتي", `في قدراتي ${nCmp(totals.cmp)} أصلية بالخيارات الأربعة نفسها، داخل دروسها، ومع الحل خطوة بخطوة. مجاناً وبدون تسجيل.`)}
</article>
</main>
${foot("/qudrat/comparisons.html", dates.modified)}
</div>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ methods */
function methodsPage(M, dates, cssV) {
  const { units, all, totals, D } = M;
  const url = SITE + "/qudrat-methods.html";
  const h1 = `أسئلة قدرات كمي مع طريقة الحل — ${nLessons(totals.lessons)}`;
  const solved = n => (n % 100 >= 3 && n % 100 <= 10) ? "محلولة" : "محلولاً";
  const title = `أسئلة قدرات كمي مع طريقة الحل: ${nQs(all.length * 2)} ${solved(all.length * 2)} | قدراتي`;
  const desc = fit([`أسئلة قدرات كمي محلولة مع طريقة الحل خطوة بخطوة: سؤالان من كل درس من دروس القسم الكمي الـ${toAr(totals.lessons)} في قدراتي، مع حيل الحل وروابط إلى قوانين الدرس.`]);
  const trail = [{ name: "قدراتي", url: SITE + "/", href: "/" }, { name: "دروس القسم الكمي", url: HUB_URL, href: "/qudrat/" }, { name: "أسئلة مع طريقة الحل" }];
  const ld = [
    { "@type": "Article", "@id": url + "#article", headline: h1, description: desc, inLanguage: "ar", url, mainEntityOfPage: url,
      datePublished: dates.published, dateModified: dates.modified, image: imgUrls("methods"),
      author: { "@id": SITE + "/#org" }, publisher: { "@id": SITE + "/#org" }, isPartOf: { "@id": SITE + "/#website" },
      about: { "@type": "Thing", name: "اختبار القدرات العامة — القسم الكمي", alternateName: "GAT quantitative section" },
      mentions: { "@id": url + "#lessons" } },
    ORG, WEBSITE, crumbLd(url, trail),
    { "@type": "ItemList", "@id": url + "#lessons", name: "دروس القسم الكمي في قدراتي", numberOfItems: all.length,
      itemListElement: all.map((l, i) => ({ "@type": "ListItem", position: i + 1, name: l.h, url: l.url })) },
  ];
  return `${head({ title, desc, url, type: "article", ld, cssV, img: "methods", imgAlt: h1 })}
<body>
<a class="skip" href="#main">انتقل إلى المحتوى</a>
<div class="page">
${crumbHtml(trail)}
<main id="main">
<article>
  <h1>${esc(h1)}</h1>
  <p class="lead">لكل درس من دروس القسم الكمي في قدراتي: حيل تختصر الحل، وسؤالان أصليان بأسلوب الاختبار مع الحل خطوة بخطوة، ورابط إلى صفحة الدرس بكل قوانينه وأمثلته. حلّ السؤال أولاً، ثم افتح الحل.</p>
  <nav class="toc" id="toc" aria-label="الوحدات"><ul>
${units.map(u => `    <li><a href="#${u.key}">${esc(u.title)}</a></li>`).join("\n")}
  </ul></nav>
${ctaIn("حلّ أسئلة كل درس بمؤقّت بإيقاع الاختبار في لعبة قدراتي، وراجع أخطاءك — مجاناً وبدون تسجيل.")}
${units.map(u => `
  <section class="unit" id="${u.key}" aria-labelledby="${u.key}-h">
    <h2 id="${u.key}-h">الوحدة ${toAr(u.n)}: ${esc(u.title)}</h2>
${u.lessons.map(l => `    <section class="ms" id="${l.key}" aria-labelledby="${l.key}-h">
      <h3 id="${l.key}-h">طريقة حل أسئلة ${esc(l.t)}</h3>
      <p>أهم القوانين: ${l.top.slice(0, 3).map(({ r }) => `<a href="${l.href}#${r.id}">${T(r.name)}</a>`).join("، ")} — و<a href="${l.href}">كل قوانين ${esc(l.t)} (${nRules(l.rules.length)})</a>.</p>
${l.tricks.length ? `      <ul class="tips">\n${l.tricks.map(t => `        <li>${T(t)}</li>`).join("\n")}\n      </ul>\n` : ""}${l.methodQs.map((q, i) => questionHtml(q, `السؤال ${toAr(i + 1)}`, null, D.CMP)).join("\n")}
    </section>`).join("\n")}
${upLink("فهرس الوحدات")}
  </section>`).join("\n")}
  ${REPORT}
${cta("طبّق كل طريقة على أسئلة حقيقية", `كل درس هنا له في قدراتي أسئلة أصلية بأسلوب الاختبار، ومؤقّت بإيقاعه، ومراجعة لأخطائك، و<a href="/qudrat-mock-test.html">اختبار تجريبي</a> بقسمين. مجاناً وبدون تسجيل.`)}
</article>
</main>
${foot("/qudrat-methods.html", dates.modified)}
</div>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ share images */
/* Each page's picture for search and for sharing (Google's Article docs: images that
   represent the page, not a logo, at 16:9, 4:3 and 1:1). Drawn in headless Chrome from a
   card of the page's own words and first rule, in the app's colours and font. */
const IMG_SIZES = { "16x9": [1200, 675], "4x3": [1200, 900], "1x1": [1200, 1200] };
function imageCards(M) {
  const cards = M.all.map(l => ({ name: l.slug, kicker: `الوحدة ${toAr(l.unitN)}: ${plain(l.unitTitle)}`, title: l.h,
    rule: bare(l.top[0].r.name), formula: plain(l.top[0].r.formula) }));
  cards.push({ name: "lessons", kicker: "دروس القسم الكمي", title: `${nLessons(M.totals.lessons)} للقسم الكمي في اختبار القدرات`, rule: "بالقوانين والأمثلة المحلولة", formula: `${nRules(M.totals.rules)} و${nQsA(M.totals.questions, "asl")}` });
  const hs = M.all.find(l => l.key === "keylaws").top[0].r;
  cards.push({ name: "laws", kicker: "ورقة القوانين", title: `قوانين القدرات كمي — ${nRules(M.totals.rules)}`, rule: bare(hs.name), formula: plain(hs.formula) });
  const U = ruleUse(M);
  cards.push({ name: "top-laws", kicker: "أهم القوانين", title: "أهم قوانين القدرات كمي: الأكثر تكراراً", rule: bare(U.ranked[0].r.name), formula: plain(U.ranked[0].r.formula) });
  cards.push({ name: "comparisons", kicker: "أسئلة المقارنة", title: "أسئلة المقارنة في اختبار القدرات", rule: "الخيارات الأربعة", formula: M.D.CMP.join(" ، ") });
  cards.push({ name: "methods", kicker: "أسئلة محلولة", title: "أسئلة قدرات كمي مع طريقة الحل", rule: `${nLessons(M.totals.lessons)}`, formula: "سؤالان من كل درس مع الحل خطوة بخطوة" });
  /* for qudrat-kami.html, which the guides build by hand: its Article points here (the shares are
     the guide's own table, p. 5) */
  cards.push({ name: "kami", kicker: "دليل القسم الكمي", title: "القسم الكمي في اختبار القدرات العامة", rule: "نسبة الكمي من الاختبار — الدليل الإرشادي", formula: "٤٥٪ في التخصصات العلمية — ٢٥٪ في التخصصات النظرية" });
  /* for qudrat-score.html, by hand too: the score table is ETEC's own (its GAT page and the guide, p. 8) */
  cards.push({ name: "score", kicker: "درجة القدرات", title: "حساب درجة القدرات: كيف تُحسب وماذا تعني", rule: "الدرجة وموقعها بين المختبرين — الهيئة", formula: "٦٥ المتوسط — ٨١ فأكثر أعلى ٥٪" });
  return cards;
}
function cardHtml(c, w, h) {
  const font = "file:///" + path.join(ROOT, "assets", "fonts", "baloo-bhaijaan-2.ttf").replace(/\\/g, "/");
  const icon = "file:///" + path.join(ROOT, "assets", "app-icon", "icon-192.webp").replace(/\\/g, "/");
  const big = h >= 1100 ? 1.12 : h >= 850 ? 1.05 : 1;
  /* the formula drawn as the pages draw it: a fraction stacked, a power raised */
  const f = fracs(esc(c.formula)), drawn = f !== esc(c.formula);
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
@font-face{font-family:B;src:url("${font}");font-weight:400 800}
*{box-sizing:border-box;margin:0}
html,body{width:${w}px;height:${h}px;overflow:hidden}
body{font-family:B,"Segoe UI",Tahoma,sans-serif;background:#fff;color:#4B4B4B;display:flex;flex-direction:column;padding:${Math.round(56 * big)}px ${Math.round(64 * big)}px;gap:${Math.round(26 * big)}px}
.top{display:flex;align-items:center;gap:18px;font-weight:800;font-size:${Math.round(30 * big)}px;color:#2E6B00}
.top img{width:${Math.round(64 * big)}px;height:${Math.round(64 * big)}px;border-radius:16px}
.k{font-size:${Math.round(28 * big)}px;font-weight:800;color:#2E6B00;background:#D6FFB8;border-radius:999px;padding:4px 22px 0;align-self:flex-start}
h1{font-size:${Math.round(58 * big)}px;line-height:1.35;font-weight:800;color:#4B4B4B;text-wrap:balance}
.rule{margin-top:auto;background:#FFF4BF;border:4px solid #FFC800;border-bottom-width:10px;border-radius:28px;padding:${Math.round(22 * big)}px 30px}
.rule b{display:block;font-size:${Math.round(28 * big)}px;color:#7A3B12;font-weight:800}
.rule p{font-size:${Math.round(40 * big)}px;font-weight:800;line-height:1.5;color:#4B4B4B;overflow:hidden;display:-webkit-box;-webkit-line-clamp:${h >= 1100 ? 4 : h >= 850 ? 3 : 2};-webkit-box-orient:vertical}
${drawn ? `.fr{display:inline-flex;flex-direction:column;vertical-align:middle;font-size:.82em;line-height:1.08;text-align:center;margin:0 .12em;unicode-bidi:isolate;white-space:nowrap}
.fr-n{padding:0 .22em .08em;border-bottom:.11em solid currentColor}.fr-d{padding:.1em .22em 0}
.fr-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}sup{font-size:.6em;line-height:0}
` : ""}</style></head><body>
<div class="top"><img src="${icon}" alt="">قدراتي — learnqudrati.com</div>
<span class="k">${esc(c.kicker)}</span>
<h1>${esc(c.title)}</h1>
<div class="rule"><b>${esc(c.rule)}</b><p>${f}</p></div>
</body></html>`;
}
const cardKey = c => hash6(JSON.stringify(c) + "|" + cardHtml(c, 1200, 675).replace(/file:\/\/\/[^"]+/g, ""));
const MANIFEST = path.join(ROOT, "qudrat", "img", "manifest.json");
function readManifest() { try { return JSON.parse(fs.readFileSync(MANIFEST, "utf8")); } catch { return {}; } }
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
function drawImages(M) {
  const dir = path.join(ROOT, "qudrat", "img");
  fs.mkdirSync(dir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "qudrat-img-"));
  /* only the cards whose words changed, or whose files are missing */
  const manifest = readManifest();
  for (const c of imageCards(M)) {
    if (manifest[c.name] === cardKey(c) && Object.keys(IMG_SIZES).every(r => fs.existsSync(path.join(dir, `${c.name}-${r}.png`)))) continue;
    console.log("drawing qudrat/img/" + c.name + "-*.png");
    for (const [ratio, [w, h]] of Object.entries(IMG_SIZES)) {
      const src = path.join(tmp, `${c.name}-${ratio}.html`);
      fs.writeFileSync(src, cardHtml(c, w, h));
      const out = path.join(dir, `${c.name}-${ratio}.png`);
      fs.rmSync(out, { force: true });
      execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", "--allow-file-access-from-files",
        `--user-data-dir=${path.join(tmp, "profile")}`, `--window-size=${w},${h}`, "--force-device-scale-factor=1", `--screenshot=${out}`, "file:///" + src.replace(/\\/g, "/")], { stdio: "ignore" });
      /* with another Chrome running, the launcher can return before the screenshot is written */
      for (const until = Date.now() + 15000; !fs.existsSync(out) && Date.now() < until;) execFileSync(process.execPath, ["-e", "setTimeout(()=>{},250)"]);
      if (!fs.existsSync(out)) throw new Error("Chrome drew nothing for " + out);
    }
    manifest[c.name] = cardKey(c);
  }
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1) + "\n");
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* Chrome may still hold its profile: the folder is in the system's temp */ }
  return manifest;
}

/* ------------------------------------------------------------------ the rules as a PDF */
/* «قوانين القدرات pdf» and its kind are searched a lot (42 of the suggestions of 2026-11 end in
   «pdf»), and students pass a PDF round on WhatsApp and Telegram. qudrat/laws.pdf is every rule,
   by unit and lesson as on the laws page, each lesson with the address of its page, and the
   site's address at the foot of every page. Headless Chrome prints it from pdfHtml on --images
   whenever its words change (its key sits in the image manifest beside the share images) */
const PDF = path.join(ROOT, "qudrat", "laws.pdf"), PDF_HREF = "/qudrat/laws.pdf";
const PDF_FONT = "QUDRATI_PDF_FONT";                 // the font's file URL, put in at print time
const PDF_FOOT = '<div style="width:100%;font:9px Arial,sans-serif;color:#777;text-align:center;direction:rtl">قدراتي — تدرّب على هذه القوانين مجاناً في learnqudrati.com</div>';
function pdfHtml(M) {
  const { units, totals } = M;
  const n = M.all.reduce((k, l) => k + l.rules.length, 0);
  if (n !== totals.rules) throw new Error(`laws.pdf: ${n} rules listed for ${totals.rules}`);
  const css = fs.readFileSync(path.join(ROOT, "css", "content.css"), "utf8").replace(/url\([^)]*baloo-bhaijaan-2\.woff2[^)]*\)/, `url(${PDF_FONT})`);
  const host = l => SITE.replace(/^https:\/\//, "") + l.href;
  return `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>قوانين القدرات كمي — قدراتي</title>
<style>${css}
@page { size: A4; margin: 13mm 12mm 16mm; }
html, body { background: #fff; }
body { font-size: 12.5px; line-height: 1.55; margin: 0; }
.cover { text-align: center; padding: 70mm 6mm 0; break-after: page; }
.cover h1 { font-size: 40px; color: var(--green); margin: 0 0 6px; }
.cover .sub { font-size: 17px; font-weight: 800; color: var(--ink); margin: 0 0 26px; }
.cover p { font-size: 14px; margin: 0 auto 12px; max-width: 150mm; }
.cover .site { font-size: 18px; font-weight: 800; color: var(--blue-dk, #1899D6); margin: 22px 0 0; }
.cover .note { font-size: 12px; color: var(--gray); margin-top: 28px; }
.cover ul { list-style: none; padding: 0; margin: 18px auto 0; font-size: 13px; max-width: 120mm; text-align: start; }
.cover li { border-top: 1px solid var(--line); padding: 5px 2px; display: flex; justify-content: space-between; gap: 10px; }
h2.unit { font-size: 17px; color: #fff; background: var(--green); border-radius: 10px; padding: 6px 12px; margin: 0 0 8px; break-after: avoid; }
h2.unit:not(:first-of-type) { break-before: page; }
h3 { font-size: 14px; margin: 14px 0 0; break-after: avoid; }
.src { font-size: 10.5px; color: var(--gray); margin: 0 0 5px; break-after: avoid; }
.src a { color: #1899D6; text-decoration: none; }
.tw { border-width: 1.5px; border-radius: 10px; margin: 0; break-inside: auto; overflow: visible; }
table { font-size: 12px; }
tr { break-inside: avoid; }
th, td { padding: 4px 8px; border-top-width: 1px; }
th { width: 34%; }
</style></head><body>
<section class="cover">
  <h1>قوانين القدرات كمي</h1>
  <p class="sub">${nRules(totals.rules)} في ${nLessons(totals.lessons)} — القسم الكمي في اختبار القدرات العامة</p>
  <p>من <b>قدراتي</b>، لعبة مجانية للتدريب على القسم الكمي في اختبار القدرات. لكل درس صفحة فيها شرح كل قانون ومثاله وأسئلة محلولة بأسلوب الاختبار، وعنوانها تحت اسم الدرس.</p>
  <ul>
${units.map(u => `    <li><span>${esc(plain(u.title))}</span><span>${nLessons(u.lessons.length)}، ${nRules(u.lessons.reduce((k, l) => k + l.rules.length, 0))}</span></li>`).join("\n")}
  </ul>
  <p class="site">تدرّب عليها مجاناً: <a href="${SITE}/">learnqudrati.com</a></p>
  <p class="note">قدراتي مشروع مستقل، غير تابع لهيئة تقويم التعليم والتدريب. أسئلته أصلية ولا تمثّل أسئلة الاختبار الفعلية.</p>
</section>
${units.map((u, ui) => `<h2 class="unit">الوحدة ${toAr(ui + 1)}: ${esc(plain(u.title))}</h2>
${u.lessons.map(l => `<h3>الدرس ${toAr(l.n)}: ${esc(l.h)}</h3>
<p class="src">الشرح والأمثلة والأسئلة المحلولة: <a href="${l.url}">${host(l)}</a></p>
<div class="tw"><table>
<tbody>
${l.rules.map(r => `<tr><th scope="row">${T(r.name)}</th><td>${formulaCell(r)}</td></tr>`).join("\n")}
</tbody>
</table></div>`).join("\n")}`).join("\n")}
</body></html>`;
}
const pdfKey = M => crypto.createHash("sha1").update(pdfHtml(M) + PDF_FOOT).digest("hex").slice(0, 12);
/* «تأسيس قدرات كمي PDF» is the first search Google lists under «تأسيس القدرات» (2026-12-24):
   qudrat/tasis.pdf is the foundation as a booklet, printed like laws.pdf: the five stages, the 30
   days, the two tables every stage needs, each lesson's first rules with its page's address, and the
   self-check with its answers at the end */
const TASIS_PDF = path.join(ROOT, "qudrat", "tasis.pdf"), TASIS_PDF_HREF = "/qudrat/tasis.pdf";
const TASIS_PDF_FOOT = '<div style="width:100%;font:9px Arial,sans-serif;color:#777;text-align:center;direction:rtl">قدراتي — تأسيس القدرات كمي من الصفر مجاناً في learnqudrati.com</div>';
function tasisPdfHtml(M) {
  const { totals } = M;
  const byKey = new Map(M.all.map(l => [l.key, l]));
  const plan = tasisPlan(M);
  const css = fs.readFileSync(path.join(ROOT, "css", "content.css"), "utf8").replace(/url\([^)]*baloo-bhaijaan-2\.woff2[^)]*\)/, `url(${PDF_FONT})`);
  const host = l => SITE.replace(/^https:\/\//, "") + l.href;
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const day = d => d.kind === "tables1" ? "جدول الضرب ومربعات الأعداد (في هذا الملف)"
    : d.kind === "tables2" ? "الأسس والجذور والكسور المشهورة، ثم اختبار تحديد المستوى في لعبة قدراتي"
    : d.kind === "review" ? "مراجعة: أعد حل ما أخطأت فيه، واكتب القوانين من ذاكرتك"
    : d.kind === "all" ? "مراجعة شاملة لأهم القوانين"
    : d.kind === "cmp" ? "أسئلة المقارنة: الخيارات الأربعة ومتى تكون المعطيات غير كافية"
    : d.kind === "mock" ? "اختبار تجريبي بمؤقّت، ثم راجع أخطاءك"
    : d.lessons.map(l => `${esc(l.t)} (${nRules(l.rules.length)})`).join("، ثم ");
  const stageN = d => d.kind === "study" ? toAr(TASIS_STAGES.indexOf(d.stage) + 1) : "";
  return `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>ملزمة تأسيس القدرات كمي من الصفر مجاناً — قدراتي</title>
<style>${css}
@page { size: A4; margin: 13mm 12mm 16mm; }
html, body { background: #fff; }
body { font-size: 12.5px; line-height: 1.55; margin: 0; }
.cover { text-align: center; padding: 60mm 6mm 0; break-after: page; }
.cover h1 { font-size: 38px; color: var(--green); margin: 0 0 6px; }
.cover .sub { font-size: 17px; font-weight: 800; color: var(--ink); margin: 0 0 26px; }
.cover p { font-size: 14px; margin: 0 auto 12px; max-width: 150mm; }
.cover .site { font-size: 18px; font-weight: 800; color: #1899D6; margin: 22px 0 0; }
.cover .note { font-size: 12px; color: var(--gray); margin-top: 28px; }
.cover ol { padding: 0 18px 0 0; margin: 18px auto 0; font-size: 14px; max-width: 120mm; text-align: start; }
h2.unit { font-size: 17px; color: #fff; background: var(--green); border-radius: 10px; padding: 6px 12px; margin: 0 0 8px; break-after: avoid; break-before: page; }
h3 { font-size: 14px; margin: 12px 0 0; break-after: avoid; }
.src { font-size: 10.5px; color: var(--gray); margin: 0 0 5px; break-after: avoid; }
.src a { color: #1899D6; text-decoration: none; }
.tw { border-width: 1.5px; border-radius: 10px; margin: 0 0 8px; break-inside: auto; overflow: visible; }
table { font-size: 12px; }
tr { break-inside: avoid; }
th, td { padding: 4px 8px; border-top-width: 1px; }
.grid th, .grid td { padding: 3px 4px; text-align: center; }
.q { break-inside: avoid; margin: 0 0 8px; }
</style></head><body>
<section class="cover">
  <h1>تأسيس القدرات كمي من الصفر</h1>
  <p class="sub">خطة ٣٠ يوماً في خمس مراحل — القسم الكمي في اختبار القدرات العامة</p>
  <p>من <b>قدراتي</b>، لعبة مجانية للتدريب على القسم الكمي: ${nLessons(totals.lessons)}، و${nRules(totals.rules)}، و${nQsA(totals.questions, "asl")} بحلولها. لكل درس صفحة فيها شرح قوانينه وأمثلتها وأسئلة محلولة، وعنوانها تحت اسمه في هذا الملف.</p>
  <ol>
${TASIS_STAGES.map(s => `    <li>${esc(s.t)}</li>`).join("\n")}
  </ol>
  <p class="site">الخطة كاملة بروابطها وتدرّب مجاناً: <a href="${TASIS_URL}">learnqudrati.com/qudrat/tasis.html</a></p>
  <p class="note">قدراتي مشروع مستقل، غير تابع لهيئة تقويم التعليم والتدريب. أسئلته أصلية ولا تمثّل أسئلة الاختبار الفعلية.</p>
</section>
<h2 class="unit">خطة تأسيس القدرات كمي في ٣٠ يوماً</h2>
<p>ساعة إلى ساعتين في اليوم: اقرأ قوانين درس اليوم وأمثلتها، ثم حل أسئلته، ثم العب الدرس في قدراتي. وإذا كان عندك أسبوعان فقط فاجمع كل يومين في يوم.</p>
<div class="tw"><table>
<thead><tr><th scope="col">اليوم</th><th scope="col">المرحلة</th><th scope="col">ماذا تذاكر</th></tr></thead>
<tbody>
${plan.map(d => `<tr><th scope="row">${toAr(d.n)}</th><td>${stageN(d)}</td><td>${day(d)}</td></tr>`).join("\n")}
</tbody>
</table></div>
<h2 class="unit">جداول التأسيس</h2>
<h3>جدول الضرب من ١ إلى ١٢</h3>
<div class="tw"><table class="grid">
<thead><tr><th scope="col">×</th>${range(1, 12).map(c => `<th scope="col">${toAr(c)}</th>`).join("")}</tr></thead>
<tbody>
${range(1, 12).map(r => `<tr><th scope="row">${toAr(r)}</th>${range(1, 12).map(c => `<td>${toAr(r * c)}</td>`).join("")}</tr>`).join("\n")}
</tbody>
</table></div>
<h3>مربعات الأعداد من ١ إلى ٢٥</h3>
<div class="tw"><table class="grid">
<tbody>
${[range(1, 13), range(14, 25)].map(row => `<tr><th scope="row">العدد</th>${row.map(n => `<td>${toAr(n)}</td>`).join("")}</tr>\n<tr><th scope="row">مربعه</th>${row.map(n => `<td>${toAr(n * n)}</td>`).join("")}</tr>`).join("\n")}
</tbody>
</table></div>
<p class="src">والأسس والجذور والكسور المشهورة في <a href="${TABLES_URL}">learnqudrati.com/qudrat/tables.html</a></p>
${TASIS_STAGES.map((s, i) => `<h2 class="unit">المرحلة ${toAr(i + 1)}: ${esc(s.t)}</h2>
<p>${esc(s.why)}</p>
${s.keys.map(k => byKey.get(k)).map(l => `<h3>${esc(l.h)}</h3>
<p class="src">${nRules(l.rules.length)}، الشرح والأسئلة المحلولة: <a href="${l.url}">${host(l)}</a></p>
<div class="tw"><table>
<tbody>
${l.top.slice(0, 3).map(x => `<tr><th scope="row">${T(x.r.name)}</th><td>${formulaCell(x.r)}</td></tr>`).join("\n")}
</tbody>
</table></div>`).join("\n")}`).join("\n")}
<h2 class="unit">اختبر تأسيسك</h2>
<p>حل الأسئلة بلا آلة حاسبة، ثم قارن بالأجوبة في آخر الصفحة. إذا أخطأت في ثلاثة أو أكثر فابدأ من المرحلة الأولى.</p>
${TASIS_CHECK.map(([q, ch], i) => `<p class="q"><b>${toAr(i + 1)})</b> ${T(q)}</p>`).join("\n")}
<h3>الأجوبة</h3>
${TASIS_CHECK.map(([, ch, sol], i) => `<p class="q"><b>${toAr(i + 1)})</b> ${T(ch[0])}: ${T(sol)}</p>`).join("\n")}
</body></html>`;
}
const tasisPdfKey = M => crypto.createHash("sha1").update(tasisPdfHtml(M) + TASIS_PDF_FOOT).digest("hex").slice(0, 12);
const PDFS = [{ key: "laws.pdf", file: PDF, html: pdfHtml, foot: PDF_FOOT, sum: pdfKey }, { key: "tasis.pdf", file: TASIS_PDF, html: tasisPdfHtml, foot: TASIS_PDF_FOOT, sum: tasisPdfKey }];
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* Chrome's own printToPDF over the DevTools protocol (Node's WebSocket), for the footer on every page */
async function drawPdf(html, file, foot) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "qudrat-pdf-"));
  const src = path.join(tmp, "laws.html"), prof = path.join(tmp, "profile");
  fs.writeFileSync(src, html.replace(PDF_FONT, "file:///" + path.join(ROOT, FONT).replace(/\\/g, "/")));
  console.log("printing " + path.relative(ROOT, file));
  const ch = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", "--allow-file-access-from-files",
    `--user-data-dir=${prof}`, "--remote-debugging-port=0", "about:blank"], { stdio: "ignore" });
  try {
    const portFile = path.join(prof, "DevToolsActivePort");
    for (const until = Date.now() + 30000; !fs.existsSync(portFile) && Date.now() < until;) await sleep(100);
    const [port, wsPath] = fs.readFileSync(portFile, "utf8").split("\n");
    const ws = new WebSocket(`ws://127.0.0.1:${port}${wsPath}`);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error("no DevTools connection")); });
    let id = 0;
    const wait = new Map(), seen = [];
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.id && wait.has(m.id)) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w.rej(new Error(m.error.message)) : w.res(m.result); }
      else if (m.method) seen.push(m.method);
    };
    const send = (method, params, sessionId) => new Promise((res, rej) => { const i = ++id; wait.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params: params || {}, sessionId })); });
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    await send("Page.enable", {}, sessionId);
    await send("Page.navigate", { url: "file:///" + src.replace(/\\/g, "/") }, sessionId);
    for (const until = Date.now() + 30000; !seen.includes("Page.loadEventFired") && Date.now() < until;) await sleep(100);
    await send("Runtime.evaluate", { expression: "document.fonts.ready.then(() => document.fonts.size)", awaitPromise: true }, sessionId);
    const { data } = await send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true,
      headerTemplate: "<span></span>", footerTemplate: foot, marginTop: .51, marginBottom: .63, marginLeft: .47, marginRight: .47 }, sessionId);
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    ws.close();
  } finally {
    ch.kill();
    await sleep(500);
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* Chrome may still hold its profile: the folder is in the system's temp */ }
  }
}

/* ------------------------------------------------------------------ checks on the output */
function audit(file, html) {
  const noScript = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "");
  const visible = noScript.replace(/<svg[\s\S]*?<\/svg>/g, m => m.replace(/<[^>]+>/g, " ")).replace(/<head>[\s\S]*?<\/head>/, "").replace(/<[^>]+>/g, " ");
  const latin = visible.replace(/&[a-z#0-9]+;/gi, " ").match(/[^\s]*[0-9\u2460-\u2473\u00BC-\u00BE\u2150-\u215E][^\s]*/g);
  if (latin) throw new Error(`${file}: Latin digits in visible text: ${latin.slice(0, 5).join(" | ")}`);
  if (html.includes("·")) throw new Error(`${file}: «·» in the page`);
  if (/&amp;(?:gt|lt|amp|quot);/.test(html)) throw new Error(`${file}: an entity escaped twice`);
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}]/u.test(visible.replace(/[★☆]/g, ""))) throw new Error(`${file}: emoji in visible text`);
  if (/المعلومات غير كافية/.test(visible)) throw new Error(`${file}: «المعلومات غير كافية»; the exam's choice is «المعطيات غير كافية»`);
  if (/؟،/.test(visible)) throw new Error(`${file}: a comma straight after a question mark`);
  if (/قانون واحد أخرى|قانونان أخرى|قانوناً أخرى|سؤالاً مقارنة/.test(visible)) throw new Error(`${file}: a count that does not agree with its noun`);
  /* a label is always followed by a space, so the page's raw text never glues two words */
  const glued = html.match(/<span class="(?:k|lab)">[^<]*<\/span>(?=[^\s<])|<div class="cmp"><div><span>[^<]*<\/span>(?=<)/);
  if (glued) throw new Error(`${file}: a label runs into the text after it: ${glued[0]}`);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
  if (dup.length) throw new Error(`${file}: duplicate ids ${[...new Set(dup)].join(", ")}`);
  for (const m of html.matchAll(/href="#([^"]+)"/g)) if (!ids.includes(m[1])) throw new Error(`${file}: link to missing #${m[1]}`);
  for (const m of html.matchAll(/<h([1-3])[^>]*>([\s\S]*?)<\/h\1>/g)) {
    const words = m[2].replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean);
    for (let i = 1; i < words.length; i++) if (words[i] === words[i - 1] || words[i] === "ال" + words[i - 1]) throw new Error(`${file}: a heading repeats a word: ${words.join(" ")}`);
  }
  const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!ld) throw new Error(`${file}: no JSON-LD`);
  const graph = JSON.parse(ld[1])["@graph"];
  /* every @id a node points to is a node of this page, or carries its own type */
  const defined = new Set(graph.map(n => n["@id"]).filter(Boolean));
  const walk = (v, top) => {
    if (Array.isArray(v)) return v.forEach(x => walk(x, false));
    if (!v || typeof v !== "object") return;
    if (!top && v["@id"] && !v["@type"] && Object.keys(v).length === 1 && !defined.has(v["@id"])) throw new Error(`${file}: JSON-LD points to ${v["@id"]}, which this page does not define`);
    for (const k of Object.keys(v)) if (k !== "@id") walk(v[k], false);
  };
  graph.forEach(n => walk(n, true));
  /* a raised (or lowered) part as ^{…} (_{…}), the innermost first */
  const unsup = x => { let y = x, z; do { z = y; y = y.replace(/<sup>([^<]*)<\/sup>/g, "^{$1}").replace(/<sub>([^<]*)<\/sub>/g, "_{$1}"); } while (y !== z); return y; };
  /* the FAQ markup must say what the page shows, word for word: a stacked fraction read back as
     written, an exponent as ^{…} on both sides */
  const shown = s => canon(s.replace(/<span class="fr" data-t="([^"]*)"><span class="fr-n">[\s\S]*?<\/span><span class="fr-sr"> على <\/span><span class="fr-d">[\s\S]*?<\/span><\/span>/g, "$1")
    .replace(/<span class="fr-sr pw">[^<]*<\/span>/g, "")
    .replace(/(<su[pb]>)[\s\S]*$/, unsup)
    .replace(/<br>/g, " ").replace(/<[^>]+>/g, "").replace(/&quot;/g, "\"").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim());
  /* the text as a reader sees it, fractions as written: what the value checks below read */
  const read = shown(noScript.replace(/<head>[\s\S]*?<\/head>/, "").replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<(?!\/?su[pb]>|span class="fr|\/span>)[^>]+>/g, " "));
  const outside = noScript.replace(/<head>[\s\S]*?<\/head>/, "").replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<span class="fr-sr pw">[^<]*<\/span>/g, "").replace(/<[^>]+>/g, " ");
  /* every raised or lowered part says its sign in text, so a tag-strip never reads «٢٦» for ٢^٦ */
  const bareSup = html.match(/<su([pb])>(?!<span class="fr-sr pw">)[\s\S]{0,40}/);
  if (bareSup) throw new Error(`${file}: a <sup>/<sub> without its hidden sign: ${bareSup[0]}`);
  /* powers and fractions are drawn, never written in a programmer's notation or as Unicode signs */
  const raw = outside.match(/[^\s]*[\^⁄²³¹⁰-₟][^\s]*/g);
  if (raw) throw new Error(`${file}: a power or fraction written as text, not drawn: ${raw.slice(0, 5).join(" | ")}`);
  if (/⁄/.test(html)) throw new Error(`${file}: «⁄» (U+2044) in the page or its markup`);
  /* one value for each well-known fraction: ١/٦ = ١٦ و٢/٣٪, ١/٣ = ٣٣ و١/٣٪, ٢/٣ = ٦٦ و٢/٣٪; a
     repeating decimal ends in «…», and ٣٫١٤ and ٢٢/٧ are two values of ط, never equal */
  const ldText = (html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) || ["", ""])[1];
  for (const [re, what] of [[/١٦٫[٦٧]/, "١/٦ as a rounded percent"], [/٦٦٫[٦٧]/, "٢/٣ as a rounded percent"], [/[=]\s*٣٣٫٣/, "١/٣ «=» a rounded percent"],
    [/٠٫(?:١٦٦|٣٣٣|٦٦٦)(?!…)/, "a repeating decimal without «…»"], [/٠٫١٦٧|٠٫٦٦٧/, "a repeating decimal rounded"],
    [/ط\s*=\s*٣٫١٤\s*=|٣٫١٤\s*=\s*٢٢|٢٢\/٧\s*=\s*٣٫١٤/, "٣٫١٤ «=» ٢٢/٧"]])
    for (const [where, t] of [["page", read], ["JSON-LD", ldText]]) { const m = t.match(re); if (m) throw new Error(`${file}: ${what} in the ${where}: …${t.slice(Math.max(0, m.index - 40), m.index + 30)}…`); }
  /* a trap that asks to pick «التالية» names what it picks from */
  for (const m of html.matchAll(/<p class="trap">([\s\S]*?)<\/p>/g)) {
    const ask = shown(m[1]).replace(/^الفخ: /, "").split("؟")[0];
    if (/التالية|الآتية|أيّ الأعداد/.test(ask) && !/:/.test(ask)) throw new Error(`${file}: a trap asks to pick but lists nothing: ${ask}`);
  }
  /* an angle named by its number in a figure is only said where that figure is, and the figure
     labels every number said */
  const figNums = [...read.matchAll(/ق\(([٠-٩])\)/g)].map(m => m[1]);
  if (figNums.length) {
    const fig = html.match(new RegExp('<figure class="fig nums" id="' + ANGLE_FIG_ID + '">[^]*?</figure>'));
    if (!fig) throw new Error(`${file}: «ق(${figNums[0]})» with no figure that numbers the angles`);
    for (const d of new Set(figNums)) if (!fig[0].includes(`>${d}</text>`)) throw new Error(`${file}: «ق(${d})», which the figure does not label`);
  }
  if (FIG_NUM.test(ldText)) throw new Error(`${file}: an angle named by its figure number in the JSON-LD, which is read without the figure`);
  /* the average speed is under the mean of the speeds on a round trip, never «دائماً» */
  for (const t of [read, ldText]) for (const sen of t.split(/[.؟!\n]/))
    if (/السرعة المتوسطة/.test(sen) && /الوسط الحسابي/.test(sen) && (/دائماً/.test(sen) && !/ذهاب|إياب|العودة/.test(sen) || /أقل منه بقليل/.test(sen)))
      throw new Error(`${file}: the average speed said to be under the mean without its condition: ${sen.trim()}`);
  /* a comparison's verdict is its words, never a bare letter (the answer line «الإجابة الصحيحة: (د) …» aside) */
  const letter = read.replace(/الإجابة الصحيحة: \((?:أ|ب|جـ|د)\)/g, "").match(/(?<![ء-ي])\((?:جـ?|د)\)/);
  if (letter) throw new Error(`${file}: a verdict by its letter: …${read.slice(Math.max(0, letter.index - 50), letter.index + 10)}…`);
  /* a heading never ends on a variant number («زمن اللحاق (١)») */
  for (const m of html.matchAll(/<h([1-3])[^>]*>([\s\S]*?)<\/h\1>/g)) if (/(?<!ق)\((?:[٠-٩]+|[ء-ي])\)\s*$/.test(shown(m[2]))) throw new Error(`${file}: a heading ends on a variant number: ${shown(m[2])}`);
  /* the words of a link never run together in the page's raw text */
  for (const m of html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) {
    const t = m[1].replace(/<span class="fr-sr[^"]*">[^<]*<\/span>/g, "").replace(/<span class="fr" data-t="[^"]*"><span class="fr-n">[\s\S]*?<\/span><span class="fr-d">[\s\S]*?<\/span><\/span>/g, "F");
    if (/<\/span><span|<\/span>[^\s<]|[^\s>]<span/.test(t)) throw new Error(`${file}: a link's words run together: ${m[0].slice(0, 160)}`);
  }
  const dts = [...html.matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map(m => [shown(m[1]), shown(m[2])]);
  for (const node of graph.filter(n => n["@type"] === "FAQPage")) {
    if (node.mainEntity.length !== dts.length) throw new Error(`${file}: FAQ markup has ${node.mainEntity.length} questions, the page shows ${dts.length}`);
    node.mainEntity.forEach((q, i) => {
      if (canon(q.name) !== dts[i][0] || canon(q.acceptedAnswer.text) !== dts[i][1]) throw new Error(`${file}: FAQ ${i + 1} markup differs from the page:\n  ${q.name} | ${q.acceptedAnswer.text}\n  ${dts[i][0]} | ${dts[i][1]}`);
      if (/أين أتدرّب/.test(q.name)) throw new Error(`${file}: an FAQ that only advertises`);
      if ((q.acceptedAnswer.text.match(/مثال:/g) || []).length > 1) throw new Error(`${file}: FAQ «${q.name}» says «مثال:» twice: ${q.acceptedAnswer.text}`);
    });
  }
  /* a stacked top or bottom of more than one term keeps its brackets in the text layer («(أ ± ب)
     على م»), and nothing stands glued before a fraction («٥√» beside ١٠ over ١٠ reads ٥√(١٠/١٠)) */
  const strip = x => x.replace(/<[^>]+>/g, "").trim();
  for (const m of html.matchAll(/<span class="fr" data-t="([^"]*)"><span class="fr-n">([\s\S]*?)<\/span><span class="fr-sr"> على <\/span><span class="fr-d">([\s\S]*?)<\/span><\/span>/g))
    for (const part of [strip(m[2]), strip(m[3])]) {
      /* the part without its exponent's hidden «^(…)» or «^» and what follows it */
      const t = part.replace(/\^[\s\S]*$/, "");
      if (MANY.test(t) && !new RegExp(`^${GROUP}$`).test(t)) throw new Error(`${file}: the fraction «${m[1]}» reads «${strip(m[2])} على ${strip(m[3])}» without its brackets`);
    }
  if (/[√٠-٩]<span class="fr"/.test(html)) throw new Error(`${file}: a root sign or a number glued before a stacked fraction: ${html.match(/.{30}[√٠-٩]<span class="fr"/)[0]}`);
  /* the site's comma is «،» */
  for (const [where, t] of [["page", outside], ["JSON-LD", ldText]]) if (/\s,\s/.test(t)) throw new Error(`${file}: a Latin comma in the ${where}: …${t.match(/.{30}\s,\s.{10}/)[0]}…`);
  /* «متى تستخدمه:» says when, never an example */
  for (const m of read.matchAll(/متى تستخدمه: (\S+ \S+)/g)) if (/^مثال|^[٠-٩√(][^ ]* [=←⇐]/.test(m[1]) || /^[٠-٩]/.test(m[1]) && /[=←⇐]/.test(m[1])) throw new Error(`${file}: «متى تستخدمه:» followed by an example: ${m[0]}`);
  /* a question's heading is the question, never a link; a rule's heading names what it states,
     never a label («ملحوظة النسبة») */
  for (const m of html.matchAll(/<article class="qcard"[^>]*>\s*<h3>([\s\S]*?)<\/h3>/g)) if (/<a\b/.test(m[1])) throw new Error(`${file}: a link inside a question heading: ${m[1].slice(0, 120)}`);
  for (const m of html.matchAll(/<section class="rule[^"]*" id="[^"]+"[^>]*>\s*<h3[^>]*>([\s\S]*?)<\/h3>/g)) if (/^(ملحوظة|ملاحظة|تنبيه|تحذير|قاعدة|حالة)(\s|:|$)/.test(shown(m[1]))) throw new Error(`${file}: a rule heading that is a label, not a name: ${shown(m[1])}`);
  /* no Quiz (see where the markup is built): it matches no feature of Google's documentation */
  if (graph.some(n => [].concat(n["@type"]).includes("Quiz"))) throw new Error(`${file}: Quiz markup, which matches no current Google feature`);
  for (const node of graph.filter(n => [].concat(n["@type"]).includes("Article"))) {
    for (const k of ["headline", "datePublished", "dateModified", "author", "image", "publisher"]) if (!node[k]) throw new Error(`${file}: Article without ${k}`);
    if (node.headline.length > 110) throw new Error(`${file}: headline over 110 characters`);
    if (!html.includes(`<time datetime="${node.dateModified}">`)) throw new Error(`${file}: the visible date is not dateModified`);
    if ([].concat(node.image).some(u => /\/assets\/og\.png$/.test(u))) throw new Error(`${file}: the Article's image is the brand card`);
  }
  const title = html.match(/<title>([^<]*)<\/title>/)[1], desc = html.match(/<meta name="description" content="([^"]*)"/)[1];
  if (!/قدرات/.test(title) || !/قدرات/.test(desc)) throw new Error(`${file}: title and description must name «القدرات»`);
  if (/(^|[\s:—])(كامل|كاملة|كاملاً|جميع|كل)(?=$|[\s:—])/.test(title)) throw new Error(`${file}: the title claims full coverage, which the lessons do not have`);
  if (title.length > 72) throw new Error(`${file}: title of ${title.length} characters`);
  if (desc.length > 160) throw new Error(`${file}: description of ${desc.length} characters`);
  for (const [h] of SITE_LINKS) if (!html.includes(`href="${h}"`) && !new RegExp(`<link rel="canonical" href="${SITE}${h.replace(/[.]/g, "\\.")}">`).test(html)) throw new Error(`${file}: no link to ${h}`);
}
function auditLinks(pages) {
  const byPath = new Map(pages.map(p => ["/" + p.file.replace(/\\/g, "/").replace(/index\.html$/, ""), p.html]));
  for (const p of pages) {
    const base = "/" + path.posix.dirname(p.file.replace(/\\/g, "/")) + "/";
    for (const m of p.html.matchAll(/(?:href|src|content)="((?:https:\/\/learnqudrati\.com)?\/[^"#?]*|[a-z][a-z0-9-]*\.html)(?:\?[^"#]*)?(?:#([^"]+))?"/g)) {
      let [, target, frag] = m;
      if (!/^(https:|\/)/.test(target)) target = base + target;
      target = target.replace(SITE, "");
      const html = byPath.get(target);
      if (html == null) {
        /* vercel.json serves "/" from index.html (the game) and "/welcome" from home.html (the front page) */
        const onDisk = target === "/welcome" ? "home.html" : target.endsWith("/") ? target + "index.html" : target;
        /* the counts' CSV is written by this same build, after the pages are checked */
        if (target !== TOP_CSV && !fs.existsSync(path.join(ROOT, onDisk))) throw new Error(`${p.file}: link to ${target}, which is not on disk`);
        if (frag && /\.html$/.test(target) && !fs.readFileSync(path.join(ROOT, target), "utf8").includes(`id="${frag}"`)) throw new Error(`${p.file}: link to ${target}#${frag}, which has no such id`);
        continue;
      }
      if (frag && !html.includes(`id="${frag}"`)) throw new Error(`${p.file}: link to ${target}#${frag}, which has no such id`);
    }
  }
}

/* ------------------------------------------------------------------ write */
function prevPage(file) {
  try {
    const old = fs.readFileSync(path.join(ROOT, file), "utf8");
    const p = old.match(/"datePublished":\s*"(\d{4}-\d{2}-\d{2})"/), m = old.match(/"dateModified":\s*"(\d{4}-\d{2}-\d{2})"/);
    return { old, published: p && p[1], modified: m && m[1] };
  } catch { return { old: null }; }
}
/* a page without what is not its content: the ?v= of its stylesheet and font, the visible
   «آخر تحديث» and the JSON-LD's dates */
const masked = h => h.replace(/\?v=[0-9a-f]{8}\b/g, "?v=")
  .replace(/<p class="updated">آخر تحديث: <time datetime="[^"]*">[^<]*<\/time><\/p>/g, "")
  .replace(/"(datePublished|dateModified)":\s*"[^"]*"/g, '"$1": ""');
/* the anchors of a page's rules: every <section class="rule…" id> */
const ruleIds = html => new Set([...String(html || "").matchAll(/<section class="rule[^"]*" id="([^"]+)"/g)].map(m => m[1]));

function build() {
  const M = buildModel();
  checkRulePages(M);
  const css = fs.readFileSync(path.join(ROOT, "css", "content.css"), "utf8");
  if (!css.includes(`url(${FONT_URL})`)) throw new Error(`css/content.css's @font-face must load url(${FONT_URL}), the font's current hash`);
  /* hashed as LF, the bytes git stores and Vercel serves, whatever the checkout's line endings */
  const cssV = crypto.createHash("sha1").update(css.replace(/\r\n/g, "\n")).digest("hex").slice(0, 8);
  const TODAY = today();
  const jobs = [
    ...M.all.map(l => ({ file: `qudrat/${l.slug}.html`, render: d => lessonPageCounted(l, M, d, cssV) })),
    { file: "qudrat/index.html", render: d => hubPage(M, d, cssV) },
    { file: "qudrat/laws.html", render: d => lawsPage(M, d, cssV) },
    { file: "qudrat/top-laws.html", render: d => topLawsPage(M, d, cssV) },
    { file: "qudrat/rules/index.html", render: d => rulesIndexPage(M, d, cssV) },
    { file: "qudrat/tables.html", render: d => tablesPage(M, d, cssV) },
    { file: "qudrat/tasis.html", render: d => tasisPage(M, d, cssV) },
    ...RULE_PAGE_LIST.map(p => ({ file: `qudrat/rules/${p.slug}.html`, render: d => rulePage(p, M, d, cssV) })),
    { file: "qudrat/comparisons.html", render: d => comparisonsPage(M, d, cssV) },
    { file: "qudrat-methods.html", render: d => methodsPage(M, d, cssV) },
  ];
  const lost = [];
  const pages = jobs.map(j => {
    const prev = prevPage(j.file);
    let dates = { published: prev.published || TODAY, modified: prev.modified || TODAY };
    let html = j.render(dates);
    /* a new date only for new content: a stylesheet's or the font's ?v= and the dates themselves
       are not the page's content, so a change to them rewrites the page with the dates it has */
    if (prev.old == null || masked(html) !== masked(prev.old)) { dates = { published: prev.published || TODAY, modified: TODAY }; html = j.render(dates); }
    audit(j.file, html);
    const now = ruleIds(html);
    for (const id of ruleIds(prev.old)) if (!now.has(id)) lost.push(`${j.file}#${id}`);
    return { ...j, html, dates, changed: html !== prev.old };
  });
  if (lost.length && !ARGS.includes("--allow-id-change"))
    throw new Error(`these anchors would disappear, and links to them would land elsewhere:\n  ${lost.join("\n  ")}\nIf that is meant, run again with --allow-id-change.`);
  auditLinks(pages);
  return { M, pages };
}

async function main() {
  if (ARGS.includes("--help") || ARGS.includes("-h")) {
    console.log(fs.readFileSync(__filename, "utf8").split("*/")[0].replace(/^#!.*\n\/\* ?/, ""));
    return;
  }
  const unknown = ARGS.filter(a => !FLAGS.includes(a));
  if (unknown.length) { console.error("unknown argument: " + unknown.join(" ") + " (try --help)"); process.exit(2); }
  const check = ARGS.includes("--check");
  if (ARGS.includes("--images") && check) { console.error("--images and --check do not go together"); process.exit(2); }
  /* the share images: drawn on --images (before the pages, which link them), otherwise only checked */
  if (ARGS.includes("--images")) {
    const MI = buildModel();
    drawImages(MI);
    const man = readManifest();
    for (const p of PDFS) if (man[p.key] !== p.sum(MI) || !fs.existsSync(p.file)) {
      await drawPdf(p.html(MI), p.file, p.foot);
      fs.writeFileSync(MANIFEST, JSON.stringify(Object.assign(readManifest(), { [p.key]: p.sum(MI) }), null, 1) + "\n");
    }
  }
  const { M, pages } = build();
  const manifest = readManifest();
  const stalePdfs = PDFS.filter(p => manifest[p.key] !== p.sum(M) || !fs.existsSync(p.file)).map(p => p.key), stalePdf = stalePdfs.length > 0;
  const staleImg = imageCards(M).filter(c => manifest[c.name] !== cardKey(c) || Object.keys(IMG_SIZES).some(r => !fs.existsSync(path.join(ROOT, "qudrat", "img", `${c.name}-${r}.png`)))).map(c => c.name);
  const stale = pages.filter(p => p.changed);
  /* the counts behind «أهم القوانين» as a file anyone may download (the page's Dataset) */
  const csv = topLawsCsv(M), csvFile = path.join(ROOT, ...TOP_CSV.split("/").filter(Boolean));
  const staleCsv = !fs.existsSync(csvFile) || fs.readFileSync(csvFile, "utf8") !== csv;
  if (check) {
    for (const p of stale) console.log("out of date: " + p.file);
    for (const n of staleImg) console.log("image out of date: qudrat/img/" + n + "-*.png (run with --images)");
    for (const k of stalePdfs) console.log("out of date: qudrat/" + k + " (run with --images)");
    if (staleCsv) console.log("out of date: " + TOP_CSV.slice(1));
    console.log(`${pages.length} pages checked, ${stale.length} out of date; ${staleImg.length} images out of date`);
    process.exit(stale.length || staleImg.length || stalePdf || staleCsv ? 1 : 0);
  }
  if (staleImg.length || stalePdf) { console.error(`share images or the PDF out of date or missing: ${[...staleImg, ...stalePdfs].join(", ")}\nrun: node tools/build_lesson_pages.js --images`); process.exit(1); }
  fs.mkdirSync(path.join(ROOT, "qudrat", "rules"), { recursive: true });
  for (const p of stale) fs.writeFileSync(path.join(ROOT, p.file), p.html);
  if (staleCsv) fs.writeFileSync(csvFile, csv);
  const t = M.totals;
  console.log(`${t.units} units, ${t.lessons} lessons, ${t.rules} rules, ${t.questions} questions (${t.cmp} comparisons)`);
  console.log(`questions shown: ${M.comparisons.length + M.insuffQs.length} on comparisons, ${M.all.reduce((n, l) => n + l.practice.length, 0)} on lesson pages, ${M.all.length * 2} on the methods page; ${M.D.mockIds.length} left to the mock-test page`);
  console.log(`traps shown: ${M.all.reduce((n, l) => n + l.traps.length, 0)} on ${M.all.filter(l => l.traps.length).length} of ${t.lessons} lesson pages`);
  for (const p of pages) console.log(`${p.changed ? "wrote    " : "unchanged"} ${p.file}  ${Buffer.byteLength(p.html)} B  modified ${p.dates.modified}`);
  console.log("now run: node tools/build_sitemap.js");
}

/* the tables of what the pages print differently from the data, for tools/seo/audit.js to read */
module.exports = { build, buildModel, badDesc, badTitle, DATA_FIX, TEXT_FIX, NAME_FIX, undot, plain };
if (require.main === module) {
  main().catch(e => { console.error(e.message); process.exit(1); });
}
