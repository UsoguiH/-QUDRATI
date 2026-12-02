# The rule labs, from tools/rule-card.html to tools/law-app.html

Moved out of CLAUDE.md on 2026-12-02, word for word, to keep that file under its 150,000-character limit.
CLAUDE.md keeps what ships now and the user's standing rulings; this file keeps the labs the rule screens were built in, in the order they were made: every version, what the user said of it, and the rounds of notes on tools/law-app.html.
Where the two differ about what the app does today, CLAUDE.md is right.
When the subject changes, add to this file with a date, and keep every line under 2,000 characters so it can be read.
The rules as they are in the app, and the rounds after they went in, are in laws-in-app.md.

## tools/rule-card.html

the rule-card lab (2026-10-28): round 1 (seven paints of the same card) was turned down — «I won't memorize it … something stuck in my head»; round 2 is seven ways for a rule to stick on the «الاحتمال» see card at 390px (من مثالك، الكسر، النبضة، غطّها وقلها، جرّبها فوراً، قاعدة تجمعها، الفخ), each saying why it sticks;
round 3 animates each with a sound on every beat and adds الوسط، المصافحات and آخر رقم (a rule switch at the top; `RULES` holds each rule's tokens, chant, picture key, card, trap and questions); nothing from it is in the app until the user picks

## tools/rule-flow.html

the rule, complete (2026-10-28; round 4 on 2026-10-29).

Round 1 (a picture that solves itself), round 2 (cartoon toys — «childish … I just have laws to memorize») and round 3 (a study tool whose practice opened on exam questions straight after the rule;
the user: «its false to add right away, it must be this screen» — the app's «كمّل الحل خطوة خطوة» — «and make the flow and laws has فهيم in it, i want simplicity … so the user doesnt see a lot of components») are backed up outside the repo.
Round 4 is one rule as a short lesson in the app's layout, one thing a screen, one button, the regular bar:

**فهيم explains** (`teach`) — beside his bubble (`teach` state;
the user asked for him in this flow on 2026-10-29, overriding «not on lesson screens» here only) he says the rule in one line, the yellow formula card, a short proof in plain diagrams (`DIA`) whose numbers fly into the formula, then he says when it shows up in the exam; on a review the card is blurred until tapped;

**«كمّل القانون»** — the rule's terms blanked, filled from tiles with two other rules' terms;

**«كمّل الحل خطوة خطوة»** — an example (`num`: `ex`, `rows` of tokens with `B(…)` blanks, `more` wrong tiles, `swap` pairs that go either way), drawn as the app's fill exactly (`.rf-box`, `.rf-ex`, dashed rules between rows, grey dashed blanks, white tiles, «تحقق»);
a miss on either keeps the right chips, sends the wrong ones back and shows فهيم with a hint;

**only then three exam-style questions** (`question`, `G`), four plain choices, a miss shows the answer, the working and فهيم saying the trap, and comes back with new numbers;

**the end** (`done`) — فهيم big under his bubble with when it comes back (`LADDER` 1, 3, 7, 14, 30 days in `localStorage['qudrati.ruleflow.v4']`). Its sounds are the app's: Brilliant's course sounds from `assets/sounds/bri/`, our correct answer and the lesson-complete chime.

**The rule itself, three ways** (`?card=1|2|3`, `CARDS`, `parseF`;
`?card=0` or none is the yellow card with blue chips, which the user called «10% only» on 2026-10-29 and asked for «3 different versions and one … صبوره with handwriting effects»): every version stacks a «÷» rule over its bar as the exam prints a fraction, and takes the proof's numbers its own way — **1 الصبورة**, a whiteboard in its aluminium frame with a marker tray: a blue marker writes the rule in Aref Ruqaa right to left at a hand's pace (`bwSched`: each word revealed by a clip with the pen riding its edge, the signs, the bar and the circle drawn as real strokes), a felt-marker scratch synthesised under each stroke (`scratch`), the numbers in red above or under their words, the answer circled, the pen back on the tray;
a review writes only «الاسم =» and waits for a tap;

**2 سطر الحل**, no box: the rule in colour (the answer's word green, the others blue and purple, a highlighter sweep under each), then the example substituted under it a line at a time, each number in its word's colour, down to the answer in a green pill (`.sl-g`, `.r2`, `.r3`);

**3 بطاقة الحفظ**, a navy flashcard with gold trims: dealt on the rule's name, it turns over to the rule, a light crosses it and its terms light one by one, the numbers hang on it as gold pills, the pointer tilts it; a review waits on the name and the student turns it.
`?embed&rule=K&mode=review` opens one rule behind a «شغّل» cover (`embStart`, which a parent's `postMessage({go})` also starts). Full motion and sound always (`?calm` honours the OS); ÷ is drawn (`.dv`).
Eight rules: الاحتمال، الوسط الحسابي، المصافحات، رقم الآحاد في الضرب، مجموع ١ إلى ن، الترتيب من الطرفين، زاوية الساعة، مبدأ العدّ. Not in the app

## tools/rule-cards.html

the rule's board in tools/rule-flow.html.

**Now 13 beside 12** (2026-10-29; the user picked 9 «for now» and asked for it «with absolute Brilliant UI from them exactly», then said yes to the same card in the app's own paint):

**13 الكلمة تصير رقم — قدراتي** (`CARDS[13]`, `.kb13`) is 12 exactly, its card, boxes and motion, painted in the app's tokens — the white card on its `--line` rim and 5px lip, Baloo at 800, each term the lessons' blue chip (`--blue-light` on `--blue-border` with its 3px lip), the unknown the white chip, the answer `--green-bg` on `--green-pale`, a review's blanks the fill's dashed `--gray-icon` blank;

**12 الكلمة تصير رقم — Brilliant** (`CARDS[12]`, `kbIn`, `.kb12`) is 9's motion in Brilliant's lesson UI, every value off Brilliant's own stylesheet (`--panda-colors-*`, `--panda-radii-*`): a white card on a 2px gray-200 (#E5E5E5) rim at radius 2xl (20px), «القانون» in blue-700 (#294BC6), IBM Plex Sans Arabic in gray-950 ink (their CoFo Brilliant has no Arabic), each term a blue-100 (#ECF0FF) box with blue-700 ink — their variable box — and the unknown a gray-100 box;
the box is the word's mask, a blue-500 (#456DFF) line runs along its foot, each number pushes the word up and out while the box takes the number's width (never narrower than the caption under it), and the answer's box turns green-200 / green-700 on a green-500 ring with a pop;
a review shows Brilliant's dashed gray-300 blanks on gray-50 until tapped. `?five` brings back the five ideas below, `?prev` 4–6 and `?old` 1–3. The five:  (2026-10-29; the user turned 4–6 down too: «i dont like them create 5 more versions with new ideas»), each a different idea, one phone each with a pick:

**7 لوحة المطار** (`CARDS[7]`, `flip`, `clack`): a split-flap board, every term a flap tile clattering through letters until it lands, the numbers amber flaps under their terms, a lamp and «جديد» → «محلول» when the answer lands green;

**8 مربعات ملوّنة** (`CARDS[8]`, `bnRoll`): each term a tile in its own colour holding its name and its number, the number flying in as a dot of that colour and rolling like a counter, the answer's ink tile turning green; a review shows loading skeletons;

**9 الكلمة تصير رقم** (`CARDS[9]`, `ktIn`): kinetic type in Cairo, the words rising out of a mask, a line running under each part, each number pushing its word up and out and the word coming back small under it;

**10 زجاج** (`CARDS[10]`): a frosted glass card over a slowly moving sky of blurred colours, each number a glass drop that splashes into a bubble, the answer running a rainbow ring round the card; a review blurs the terms;

**11 نيون** (`CARDS[11]`, `hum`): neon tubes on a night board, each term its own colour striking with a flicker and a buzz, each number a comet in its term's colour, unlit tubes on a review. `?prev` brings back 4–6 and `?old` 1–3. The earlier set:

**4 سبورة دولينجو** (`?card=4`;
the user turned the three down — «not like our designs and its not good either» — and asked «just for now» for the whiteboard mixed with Duolingo's style): a flat Macaw-blue frame on its lip, Duolingo's hard-edged shine on the white face, a gold «القانون» tag and a red magnet, three flat markers on the tray (`mkSvg`, `PEN_D`);
blue writes the rule, red the numbers, the red goes back and the green circles the answer, two gold sparkles and a squash (`CARDS[4]`, `dbArrive`, `dbSpark`); the handwriting is a switch (`&hand=marhey|ruqaa|baloo`, Marhey by default). `?old` brings back the three earlier versions side by side.
Beside it since the same day, two built on what two research agents found (the user: «try Brilliant UI using playwright or Duolingo files, scrape them all until you found something nice»; their notes, screenshots and rendered frames are in the session scratchpad, not the repo):

**5 توهّج Brilliant** (`CARDS[5]`, `bgRead`): Brilliant's lesson shell — a white card, 1.5px #E5E5E5, radius 24, black IBM Plex Sans Arabic, each term in a pale-blue box (#ECF0FF / #294BC6) — and its guided highlight: a mint light (#5CF0B6 with its halo) reads the rule term by term, then carries each number from the drawing onto its term, which glows, and drops it down a mint line with an arrow into a white tile on a grey lip;
the answer's tile is green and the card glows green once (`borderGlow`); a review shows the terms as grey dashed blanks until tapped;

**6 بطاقة دولينجو** (`CARDS[6]`, `gsArrive`, `gsInk`): the sentence card of Duolingo's grammar drill (`grammar_scroll_011.riv`) in Duolingo Math's colours — words in Eel, the terms Macaw on their 2px underline (none above a bar), the signs and the bar Macaw — at the top of a deck of two Polar cards, under a «قانون جديد» tag (the new-word indicator's Beetle disc;
«مراجعة» on Fox on a review, the terms Iguana blanks with a 3px BlueJay rim until tapped); the numbers fly in as Iguana pills with a green copy fading off them (660ms, the support sheet's re-emphasis), and the answer turns the card Sea Sponge / Turtle / Tree Frog with the white band crossing it

## tools/newrule.html

«قانون جديد» beside Duolingo's «كلمة جديدة» (2026-10-31): Duolingo's own file in the first phone (newword-duo.html `?rtl&wait`, started from where our card starts, at the same time), then rule-flow.html's card 13 in three looks at a time — `?set=e` (the default: all sixteen on one page, six phones a row, the latest first), `?set=h` (14 before, 15 after, 16 bigger, 13 the card, and the turn frame by frame under them, `tools/newrule/hex-before.png` / `hex-after.png`), `?set=m` (14 and 13 beside 8 and 5), `?set=all` ( all twelve, five phones a row, ranked by how they read at the header's size, what they say about a new rule, finish and fit — `RANK`, each with its reason: 10, 8, 12, 11, 7, 1, 6, 4, 3, 9, 2, 5), `?set=n` (10–12), `?set=b` (the best three of the first nine, 8, 7 and 1), `?set=3` (7–9), `?set=2` (4–6), `?set=1` (1–3), all started together, a rule switch,
«بطيء ×٤» (rule-flow's `?slow=4`, Duolingo's `&speed=.25`) and a pick per look;
nothing from it is in the app

## tools/law-app.html

**the rule's final version inside the app** (2026-11-03; the user: «create the last version for laws and enter it in the levels … dont enter it really but show me … like real app and has the same animations»). A phone running the real app (`tools/lawapp/run.html`: the app with js/law/ on a seeded student;
until 2026-11-08 it wrote the hooks into a copy of app.js, now they are in app.js) beside an Arabic panel that jumps to each place.
`js/law/law-core.js` / `css/law-core.css` (in tools/lawapp/ until 2026-11-08) are rule-flow.html's pieces cut out by a script (the eight rules, `DIA`, `G`, card 13 with the student's five changes on every rule, look 16's «قانون جديد» flight; CSS under `.law`); `law.js` (`LAWX`) lays them in:

**the path** — «قوانين تراجعها اليوم» above the day's review with the due rules' gold hexagons, the top one knocking (`pathCard`; with none due «قوانينك ثابتة» opens the set), and a node's card says «فيه قانون جديد: …» (`popLine`);

**the lesson** — the `see` carrying one of the eight rules (`WHERE`) becomes the rule's screen in the lesson's own frame (`swap`, `render`: «قانون جديد» off فهيم's word, «وش الناقص؟», the proof, the rule back in words, «كمّل» only once the word is picked), then «كمّل القانون» and «حطّ أرقام المثال في القانون» drawn as card 13 itself (`fillScreen`, `formula`;
the user, 2026-11-03): the rule over its bar when it divides, the name and «=» fixed and never a tile (no rule's name is ever a wrong tile), the rest blanks filled from tiles;
on the numbers screen the example sits in its own card and every blank carries its term under it, the answer's too, one blank per number (`NUMS`), no in-between step;
every blank is as wide as the widest right word and the line is sized once, so nothing moves on a placement, and never small or broken (the user, 2026-11-04: «very small when i filling them», then «multiple lines is very bad UX … but small law is also bad UX»): a rule that fits one line at 22px or more is drawn so (`bigLine`), a longer one (17 of the 70 fill screens) stays one line at 28px and the card becomes a camera on it (`camera`, `.lf-view`, `.lf-track`): it glides to the blank being filled in reading order and only as far as it must, fades the side where more of the rule waits, a map of the whole rule under it frames what is in sight (`.lf-map`;
a tap goes to that blank, the line can be dragged), and when the last blank is filled it pulls back to the whole rule in one line, centred in the card, its words lighting up in order a note higher each; a miss sends it to the first wrong blank; `tools/law-fill.html` shows it on every rule that needs it;
a miss keeps the right ones, sends the wrong back and helps (the blank that is wrong, then the tiles that fit nowhere fade, then how many are left), no heart; every other rule card in a lesson wears card 13's paint; a rule already met plays as a review;

**the win** — «قانون جديد في مجموعتك» on «تقدّمك اليوم», its hexagon landing, its first of five steps and «٤/٨» (`winCard`, `winPlay`);

**the review** — every term blank and each asked in turn, one pick per blank (`reviewAsk`); remembered at once skips the proof and shows the next step pulsing, a miss replays it; one exam question with new numbers on the app's choices and verdict sheet;
the end lights each rule's step a note higher, gold at five (`LADDER` 1, 3, 7, 14, 30; a miss comes back tomorrow);

**«قوانيني»** — the eight as gold or locked hexagons with their steps and the lesson each came from («الدرس ٢ — مصافحات وهدايا», `nodeOf`), each opening its card, cue, trap and «تعلّمته في الدرس …», which opens that lesson in the book;

**«القوانين»** (2026-11-03, the user: «fix this screen please it was old … make it very nice UI and amazing screen») — the unit banner's book and a lesson's «دفتر القوانين» open the lab's own book instead of the app's (`unitBook`, set on `A.openUnitBook` / `A.openBook` in `ready`): the unit in its colour with how many of its rules are met on the regular bar, each lesson as the path draws it (its hexagon and sign, gold once finished, grey before it opens) with its count and the gold rules it holds;
a lesson's page lists its rules as cards (the name, the rule in a blue strip, when it is used;
a tick when taught, «!» when missed), paged sideways by measuring under a pager that reads right to left (the user, 2026-11-03: «this is reversed … not clear»: «السابق» white on the right pointing right, «التالي» blue on the left pointing left, «صفحة ٢ من ٥» and its dots between;
the lesson page's only way out is its arrow back to the lessons, the unit page closes on «تمام»), and its rules of the set as chips opening their page;

**the path card** is a fanned deck of the due rules with a count badge, the front one tossed like the path's coin every 3.6s (`lwToss`, `lwFanL` / `lwFanR`, `lwShade`). Its state is `localStorage["qudrati.lawapp.v1"]`;
run.html seeds a student twelve days in (node 1 done, «المصافحات» next, three rules due) on every load (`?keep=1` keeps it).

**Every rule card of nodes 1–3 is a rule** (2026-11-03;
the user: «for the first 3 lessons … all lessons inside them … make them fully law screens for any laws that doesnt have a law screen»): 35 rules, each with the whole flow — «قانون جديد», «وش الناقص؟», a proof drawn for it that hands its numbers to the card, «كمّل القانون», «حطّ أرقام المثال» with its own worked example and hints, an exam question with new numbers for the review, its sign, and its place in «قوانيني». law-core.js keeps the first eight;
the other 27 are written in `tools/lawapp/law-more-bigsum.js` (8), `law-more-keylaws.js` (11) and `law-more-probstats.js` (8) and handed in through `law-more.js` (`LAWMORE.add`: rules, dia, g, sign, where, nums, css; `LAWMORE.h` the proofs' shared pieces).
A rule may run on past its fraction (`tail`: «العدد = (آخر − أول) ÷ ٢ + ١» stacks only the first part), name words that also fit a blank and are never offered (`notDecoy`), and give its worked line (`nums.line`); signs are never offered as wrong words.
A lesson with two or three rules plays each rule's three screens in its place, its node card names them all («فيه قانونين جديدين: …»), and «تقدّمك اليوم» lands all their hexagons on one card.

**«قوانيني»** is cut in tabs, one per path lesson (its hexagon, «الدرس ١», how many met), each rule a chip with its short lesson under its name, in path order (`ordered`). A line too long for its card goes under the 12 / 15px floor (down to 10) rather than run out of it.
The panel lists every short lesson of the three nodes with «الدرس كامل» and a button per rule (`LAWX.catalog`, `cmd('les:skills.keylaws:3')`, `cmd('rule:gifts')`, `cmd('win2')`). Nothing from it is in the app

## tools/law-deck.html

the path's card for the rules due today, four ways (2026-11-03;
the user, on the fanned deck: «create better animation than this one i want very amazing animation and UI»): the current deck and three new ones, each a phone of `tools/lawapp/run.html?deck=N` (`?due=1…3` sets how many are due, `?slow=4`), a pick per version.
The new card (`tools/lawapp/law-deck.js`, `LAWDECK.card`, CSS at the end of law.css) names the rule in front under its title, changing as its sign comes forward (`.lw-names`), with the count and the time under it and a gold «راجع» button;
its stage cycles through up to three due rules on keyframes written for their number (`kf`, `anim`, transforms and opacity only):

**1 الكومة** (a diagonal deck; the front one crouches, springs over the top turning and drops in at the back in 3D depth while the others step forward with a hop), **2 الحلقة** (one hexagon in the path's segmented ring, a segment per rule;
its sign does the star flip and lands as the next rule's, its segment lighting, the ring breathing), **3 الكومة الذهبية** (a pile of thick coins; the top one is tossed, turns over twice, swaps its sign edge-on and lands as the pile gives);
a glint crosses the face after each landing. the user picked 3 الكومة الذهبية on 2026-11-04, so law-app.html shows it (`DEF` 3)

## tools/law-screens.html

every rule screen of tools/law-app.html in one page (2026-11-04;
the user: «show me each law screen you have built»): the 35 rules of the first three path lessons, each with its seven screens in the order a student meets them («وش الناقص؟», the proof, «كمّل القانون», «حطّ أرقام المثال», its card in «قوانيني», the review, the exam question), grouped by path lesson and short lesson;
a switch shows one screen for all 35, a tap opens it big (arrows walk on), «شغّله» opens the rule live in a phone (`lawapp/run.html#rule:K`). The pictures are `tools/lawapp/screens/<rule>-<1…7>.jpg`, captured by headless Chrome; capture them again after changing a rule

## tools/law-fill.html

the long rule on the fill screens (2026-11-04;
the user: «its very bad UX to have it in multiple lines … but small law is also bad UX», then of the camera: «thats very bad UX … create multiple UX UI versions we want the best case»): five phones of tools/lawapp/run.html on the same rule: first the screen as it was before the camera (`?lf=5`: every blank as wide as the widest right word and the whole line shrunk to fit, no pick), then `?lf=1…4` (`LFV` in law.js;
with no `?lf` law.js still plays the camera), chips for the 16 rules too long for one line at 22px and «الوسيط» on the numbers screen, a pick per version (`localStorage['qudrati.lawfill.pick']`).
In every version a word is never shrunk: every blank is as wide as the widest word on offer, measured in the line (the user, 2026-11-04: «make them regular like ours»), the wrong words are never longer than the shortest right one (`LFN` in the decoy pick), and the line is fitted from 30px down to 10 with that width in every blank (`free`, `fitLine`), so any word fits any blank and nothing moves;
at 390 wide:

**1 الاسم فوق** — the name and «=» are the card's title over a dashed rule and the formula is its own line (`lfCard`, `.lf-head`);

**2 كلام أقصر** — the long rules in fewer words (`LF_SHORT`, `lfRule`: «زوج ١ + زوج ٢», «خيارات ١ × خيارات ٢»…), the name kept in the line, 15–28px at 390 and 12–22 at 320;

**3 فراغ فراغ** — the whole rule as it fits (14–20px) and under it a lens with the blank being filled at 30px between its neighbours and a dot per blank (`lensOf`), the word staying in it a moment before the next blank slides in; **4** — 1 and 2 together, 18–30px at 390 (most at 30) and 14–30 at 320.
Nothing from it is in the app until one is picked

## tools/law-fill-v2.html

version 2 of tools/law-fill.html («كلام أقصر», `?lf=2`) on four phones at their real size (320 × 568, 360 × 640, 390 × 780, 430 × 932) to test by hand (2026-11-04; the user: «lets see this one … in edge casses … i test them my self»): chips for the 16 rules and both fill screens switch every phone.
`tools/lawapp/lfv2/` holds a captured run of all 32 screens empty, filled with the longest wrong words, after the miss and solved, at 320, 360 and 390 (`m-<W>.json`); law.js hands the capture its answer through `LFDBG` (only with `?lf`)

## tools/law-round2.html

round 2 of the rules in the app (2026-11-08): the user's five notes, each with their screenshot, what changed and the new screens (`tools/lawapp/round2/`), and a link to try it in mobile.html

## tools/law-round3.html

round 3 of the rules in the app (2026-11-08): the ordering screen for «ترتيب العمليات» and the pairs screen for «الأعداد المكمّلة», each the user's screenshot before and the app's screens after (`tools/lawapp/round3/`)

## tools/law-next.html / tools/law-done.html

the seven items the user set on 2026-11-08 (instant «كمّل الخطوة», the one-line card, the gallery's pictures, the push, three hand-played screens, the rules in the backup, the first lesson on iPhones), asked and then done, in Arabic, pictures in `tools/lawapp/round4/`

## tools/law-qa.html

the QA and user-acceptance pass of 2026-11-03 over tools/law-app.html (nine testers: the rule screen, both fills, the review, the path / win / «قوانيني», whole lessons, a scan of every screen at 390, 360 and 320 wide, the rest of the app, a student walking it): what was fixed and checked again, and what waits on the user.
Since then law.js fits its own screens (`fitIn` zooms a `.lw-in` above the button, never under .66), saves each reviewed rule as its question is answered (`settle`), takes every due rule, counts a fill-screen miss in the lesson's first try and moves its bar, reschedules a rule replayed in a lesson, and counts days in the student's own time;
the extract script's own edits (in the session scratchpad) keep rule names and «الكل» out of «وش الناقص؟» and ask a term not shown inside another

## tools/law-changes.html

the user's notes of 2026-11-03 on tools/law-app.html (the fraction in «كمّل القانون», the name fixed, the numbers screen, one pick per blank), each beside screenshots of its fix (`tools/lawapp/changes/`); law-app.html's panel opens each screen (`fill-words`, `fill-mean`, `fill-nums` in `cmd`)

## tools/student-view.html

the rule card (cards 12 / 13) judged as a Qudrat student would judge it.

**Its five changes are built for the first three rules** (`KB_NEW`: prob, mean, hand; the user, 2026-10-30: «ok do it your way and lets do it for the first 3 lessons»; cards 12 and 13 share the code): a short rule (five pieces or fewer) plays at .62 of the pace;
a new rule leaves its first right-hand term blank and pulsing under «وش الناقص؟» with three words under the rule (`kbAsk`, `.kb-pick`, `.kb-ch`; decoys are other rules' terms about as long), a wrong one shakes and is spent, the right one drops in and only then does the proof play;
a review blanks every term, asks for one at random the same way (فهيم: «تذكر …؟ وش الناقص فيه؟»), counts a wrong pick against the rule (`L.miss`), then shows the rest;
the end of the proof (`kbBack`, 2.7s after the answer) sends the numbers down under their words as small captions (`.kb-c.num`) and brings the rule back in words, so the rule is the last thing seen; الاحتمال is now «المطلوب ÷ الكل» (the other two were already short).
Then (2026-10-31, «do it … and add … the animation of new law like Duolingo … the same exact animation, with different UI card»): a new rule opens under **«قانون جديد»**, Duolingo's new-word header and flying card (`nw_header_and_card_v10.riv`, set up as `ChallengeIndicatorView` does, measured off the file at a twentieth of its speed;
`tools/newword-duo.html` plays Duolingo's own file, `?speed=.05&fly=x,y&at=ms`, `?hon=ms` for the header coming on) at Duolingo's own sizes (the card 31 × 39, the header's 15 × 19) in a look of our own (`?nw=1…6`: 1–3 a pale face with the rule's sign — a fraction in blue, «=» in green, «÷» in orange — its edge, sign and the card behind in the full colour;
then, when the user asked for «something related to qudrati», 4 فهيم's purple «قدرات» book with its spine and white title plate, 5 the path's gold finished node with its two bands of light and its star, 6 the ق of the «قدراتي» wordmark in ink on white with its two square dots in the ق coin's green;
and on «create more», 7 the exam's answer sheet (paper, timing marks down its edge, three rows of أ ب ج د bubbles, one shaded in each), 8 the rule's lesson as its path node (the unit's colour with the node's lighter top and the lesson's own LESSON_ICON sign in white, set per rule by `nwLook` / `NW_LES`), 9 فهيم's head on a card in his book's purple (`tools/newrule/fahim-head.png`, cut from qaddour-teach.png);
and («create 3 more … very nice») 10 a collectible card in the chest's navy and gold (`CHEST_PAINT`), the lesson's sign in gold and a holographic light crossing it as it turns (`nwSheen`, slowed with `--nwsl`), 11 the rule's own card shrunk, the shape of its formula in the card's chips (`nwMini`, `NW_FORM`: a fraction, a product over a number, a product, a sum), 12 an exam admission ticket — the stub in the lesson's colour with its title lines, a perforation with a notch cut at each side (`--nwmask`), the lesson's sign and a barcode;
then 8 and 5 merged («make 8 and 5 the golden one and the lesson itself shape, do a merge between them»): the finished node's gold with its two bands of light carrying the lesson's own sign in the node's brown — 13 on the card with its lip, 14 as the path's own rounded hexagon on its lip (an SVG face and mask, 39 × 36 in flight, 21 × 19 in the header, no side walls);
then 15, the hexagon made solid («a better animation like Duolingo's … show me before and after»): its faces 2.6px apart with three copies of its outline in the lip's gold between them (`.nw-ly`, masked like the face, so the edge follows the hexagon exactly and it keeps a body side-on), in 24 bands instead of 16 for a smoother twist — walls on the outline were tried and left steps and dashes;
16, the solid hexagon bigger (56 × 52 in flight, landing as 27 × 25 in a larger header); the user, 2026-10-31: «make the animation of the card like Duolingo exactly, and change its UI to something else»): the two cards shuffle in (660ms, `nwShuffle`) and the label's words slide in 283ms in, 70ms apart;
once فهيم has said the rule's name the card flies off it (`nwFly`, `NW_FLY`: rises, squashes, spins edge-on, sweeps into the icon, 975ms, the path stored as parts of the distance — Duolingo's file scales it with the distance too, checked on a short flight — and mirrored for right to left);
it turns over as Duolingo's does, read off the width of its head, middle and foot every 12ms (`NW_SPIN`: the turn and a 33° twist, foot first, so it passes as a wedge, an hourglass and the other wedge), cut in 16 bands that are each a thin box (face, back, two side walls) so its edge shows side-on;
measured against Duolingo's frames it is within 1–2px at every step and the icon takes the hit (`nwHit`); the rule card comes as it lands.

**The turn is drawn ahead, so it never lags** (2026-10-31; the user: «i want 100% smooth and no lagging in whatever machine even bad machine»): the card used to be 16–24 slices, each turning in 3D with its own mask, which Chrome cannot run on the GPU (`compositeFailed`), so every frame was drawn on the main thread.
Now `nwFace` draws a look's face once (its colours, sign, shape, edge colour `edge` and thickness `T`), and `nwSprite` draws the whole turn from it into a 6 × 6 sheet of 36 frames (`NW_GRID`), from flat at 240ms to flat at 700ms.
Each row of pixels is turned by its own angle (`nwSpin`, the twist running foot first) with the edge's colour under it, a few frames at a time while فهيم talks. The flight is then two GPU transforms: the path on `.nw-fly`, and the sheet stepping behind a window (`.nw-win`, `.nw-sheet`, `steps(1, end)`).
The text lines' underline sweeps no longer animate `transform-origin` (`nwSweep`). Measured with the CPU 6× slower (`nwperf.js` in the session scratchpad): dropped frames in the flight went from 108 to 1–2 (look 15) and from 103 to 0–1 (look 16), and paint from 311ms to 26ms.
At 12× slower, the 1–5 frames still dropped follow the bubble's words being drawn by headless Chrome's software GPU, and they stay the same with the sheet cut to a quarter. A right pick plays the app's `adWave` (`kbWave`); a rule's level shows as five dots on the end screen and the list (`lvShow`, `rlDots`;
a step of `LADDER` each, gold at five); a review picked right first time skips the proof (`remembered`).
The rest of the original entry:  (2026-10-30, the user: «in html type what you want and your rating and how much they will remember the laws»): 6/10 now, 8.5 with five changes (end on the rule, one tap during it, shorter wording, review asks before it shows, faster on short rules), and a chart of how much of a rule is remembered after a day, a week and a month — the card alone, the lesson as it is, the lesson with the changes — labelled as an estimate, anchored on Roediger & Karpicke 2006;
not in the app
