# The search work (from 2026-12-24)

Where CLAUDE.md and this file differ about what the site does today, CLAUDE.md is right. tools/seo-plan.html is the plan of 2026-12-10/11; this file is what was done after it and why.

## 2026-12-24: the owner's target, top three for «تأسيس القدرات» and «qudrat»

The owner, with a picture of Google's results for «تأسيس القدرات» (qudurat.com/library, a YouTube playlist, jehad.academy): «my task is to make us in the top 3 when i type qudrat or تاسيس القدرات or anything related to القدرات … do what ever you want and any methods». Nothing that risks a penalty: no bought links, no reviews, no copied pages.

What Google Saudi showed that evening (read in Chrome, hl=ar, gl=sa, before a CAPTCHA stopped the reading; the CAPTCHA was not worked around): for «تأسيس القدرات» 1 jehad.academy (a course page of about 170 words), 2 qudurat.com/library, 3 kafaat-store.com, 4 a YouTube playlist, 5 padkfd.org.sa, then course pages; we were not in the first 46. Its «People also ask»: «كيف أبدأ تأسيس قدرات؟», «هل توجد دورة تأسيس قدرات مجانية؟». Its related searches: «تأسيس قدرات كمي PDF», «تأسيس القدرات كمي», «تأسيس قدرات مجاني», «أفضل دورة تأسيس قدرات», «تأسيس قدرات كمي مجاني». For «qudrat»: qudurat.com, qdrat.sa, qudrat.site, an App Store app, ETEC, qdrat.edu.sa, qudratguide.com (English), qudratksa.com. For «قدرات»: ETEC first and third. site:learnqudrati.com showed about 81 pages indexed.

What was built for it:

- qudrat/tasis.html, «تأسيس القدرات كمي من الصفر: دورة تأسيس مجانية خطوة بخطوة» (generated, `tasisPage`): a direct answer first, a twelve-question self-check whose answers open under each question (the rule pages' CSS-only picks), the five stages with every lesson as a card, a 30-day plan (two days of tables, 22 study days with the four lightest same-stage pairs sharing a day, a review after every six, one review of everything, the comparisons, the mock), the ten rules our questions use most, five mistakes, nine FAQs answering Google's own questions. Its JSON-LD is Article, Course (schema data only: Google no longer shows course rich results), Breadcrumb and FAQPage.
- qudrat/tasis.pdf, the same as a booklet for «تأسيس قدرات كمي PDF», linked from the page's first screen and its FAQ.
- Every lesson page now says which stage of the foundation it is in and links there, and every generated page's footer links the foundation first, so the site's own links point at one page for «تأسيس».
- en/index.html, the only English page, for the Latin «qudrat», «qudrat test», «qudrat practice test»: what Qudrat is (ETEC's facts only), what the game gives, the foundation, the Arabic study pages, six FAQs. lang="en" with hreflang en / ar / x-default, the Arabic side being /welcome, which now carries the same three links. Its numbers are typed by hand: when the bank changes, change them.
- tools/seo/ai-queries.json: «تأسيس القدرات», «تأسيس قدرات كمي PDF» and «qudrat» are tracked, and «تأسيس كمي قدرات» now expects /qudrat/tasis.html.

What only the owner can do, and why it matters more than anything on the page: the pages above can win relevance, but the sites in the top three also have years of links and brand searches. Request indexing in Search Console for /qudrat/tasis.html and /en/ the day they deploy. A YouTube playlist named «تأسيس القدرات كمي» (YouTube holds a place in the first five for both «تأسيس» searches), with the six videos of tools/geo/shorts/ and each description linking the lesson's page. Posting the foundation page and its PDF where students share files (Telegram groups, X), and asking the outreach list of tools/seo-plan.html to link it.

## 2026-12-25: deployed, then the searches around «تأسيس»

860e392 went live (Vercel READY on main); /qudrat/tasis.html, /qudrat/tasis.pdf and /en/ answered 200 with no noindex, /welcome carried its hreflang, the sitemap 100 URLs, and IndexNow took the changed URLs (200).

Google Saudi's autocomplete that night (suggestqueries, hl=ar, gl=sa; what people type, never a volume): «تاسيس القدرات من الصفر», «تأسيس قدرات كمي pdf», «تأسيس قدرات كمي مجاني», «تأسيس قدرات الجامعيين», «ملزمة تأسيس قدرات كمي», «أفضل دورة تأسيس قدرات», «جدول مذاكره القدرات في شهر» / «لمدة شهرين», «خطة مذاكرة قدرات»; and many teachers' names (اينشتاين، المنصف، عماد الجزيري، ايهاب، فهد التميمي), which are their own brands and are not targeted. For «qudrat»: «qudrat test», «qudrat test dates», «qudrat test sample», «qudrat test in english».

What changed for them: the PDF is «ملزمة تأسيس القدرات كمي» on its button, in its FAQ and in its own title; the plan is «جدول مذاكرة تأسيس القدرات: خطة ٣٠ يوماً» and says how to take it over two months; a tenth FAQ answers the university test honestly (ours is the secondary-school GAT's quantitative section; read the university test's own guide); /welcome's «كل التفاصيل» links the foundation in its text; qudrat-resources.html answers «ما أفضل دورة تأسيس قدرات مجانية؟» (its dateModified stays 12-15, the day its prices were read); tools/seo/perf.json watches the foundation page in Lighthouse.

A seventh short video, tools/geo/shorts/tasis.mp4 (22 s, the five stages and the plan, recorded by tools/geo/record.js from tools/geo/short.html?id=tasis), with its YouTube title «تأسيس القدرات كمي من الصفر مجاناً — خطة ٣٠ يوماً» and a description linking the page in tools/seo-posts.html, beside the step of making the public playlist «تأسيس القدرات كمي من الصفر» with all seven. Uploading them is the owner's.
