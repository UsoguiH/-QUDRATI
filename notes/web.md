# The web: the app on a desktop window

## 2026-12-25: the full-screen steps get a column and a foot bar

The owner, with three screenshots at 1920 × 911 (the welcome screen, فهيم's hello, «جرّب»): «the web version layout and UI is not good its like not resposivness … not just these images there is more fix everything in web please and make it better».

What was wrong, measured on every preview.html hash at 1920 × 911, 1366 × 657, 1024 × 768 and 820 × 1180: the tab pages (path, league, stats, settings, mock home, review) already had the rail, the aside and a reading column. The full-screen steps had none. The first run and signing in (obFrame) ran edge to edge: «المتابعة» 1,880px wide, فهيم's bubble and the answers across the whole window, the back arrow in the far corner. A lesson's «تحقق» bar and its verdict sheet were 740px panels floating on white with a shadow. The welcome screen put «ابدأ الآن» at the window's foot, 200px under its chips. The rule chip («القانون») and the level test's unit line sat on the window's right edge, outside the column. «فهيم يتحدّاك» was wider than the path under it.

What the app does now (css/style.css, the block «THE WEB» near the end, all inside `@media (min-width: 768px)`):
- the first run and signing in: `.ob-top` and `.ob-stage` are one 600px column (`--obw`), the step stands in the middle of the room (auto margins), and `.ob-cta` is a bar across the window with a 2px line over it, its button the column's width. An empty foot (the name step) has no line. The short phone's fade over the foot is off there (it painted over the line). The sign-in steps centre instead of sitting at the top.
- «جرّب»: its sheet and «اختر إجابة» keep the same column, so «المتابعة» lands exactly on the button it replaces (tested: 660, 834, 600 wide at 1920; a taller button tried first was 4px off and was dropped).
- a lesson: `.screen-full .action-bar` and `.screen-full .feedback` are bars across the window, their buttons the column's width (`--col-max`), so «متابعة» stands where «تحقق» stood (tested at 1920 and 1024: the same box to the pixel).
- the welcome screen: the hero, the name, the line, the chips, «ابدأ الآن» and the links as one group in the middle, a size up. The loading screen's hand-off still lands the name on the title (filmed at 1920).
- the sidebar's «قدراتي» is the owner's drawn logo (`WORDMARK` in `.sb-mark`); preview.html has no loading screen to copy it from, so there it falls back to the text.
- the rule chip and the level test's unit line go back to the column's edge; «فهيم يتحدّاك» is the path's width.

Phones are untouched: every rule is inside the 768px query, and the first run, a lesson and the welcome screen measured the same at 387 × 687 before and after.

Not changed: a long red sheet on a short window (1024 × 768) still covers some of the answers, as it does on a phone (CLAUDE.md accepts that); the «المزيد» sheet only exists under 768px.
