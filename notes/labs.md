# The lab pages in tools/ (not about rules)

Moved out of CLAUDE.md on 2026-12-02, word for word, to keep that file under its 150,000-character limit.
CLAUDE.md keeps what ships now and the user's standing rulings; this file keeps the full entry of each lab page: what was built, each round, what the user said and picked.
Where the two differ about what the app does today, CLAUDE.md is right.
When the subject changes, add to this file with a date, and keep every line under 2,000 characters so it can be read.

## tools/studio.html

«استوديو المعاينة» (2026-11-16, the user: «create a new version of the whole preview … very nice UI … more organizing»): the same frames as mobile.html with a side panel — the four units as their banners, each node as its hexagon unfolding its short lessons and its practice, every preview.html screen in groups, a search, the source (demo data, a new student, your save), the last screens opened — over a stage with seven devices, turning, two phones side by side (C), real size or fit, «السابق» / «التالي» through the lessons or screens (arrow keys), live reload of the CSS, app.js, js/law and learn.js;
its choices are kept in `localStorage['qudrati.studio.*']`.
Then («make the UI better for the buttons … add a button for showing the right panel or not»): Duolingo's buttons on their lip, a floating dock over a dotted stage, each phone's name a button that changes its device, and a button in the panel's corner (and B) that slides the panel away;
then («ال شاشات … make them colored … use Duolingo icons from the files»): the screens tab is a row of the eight groups' icons that jumps to each, then each group as a card in its own Duolingo colour, folding, every screen a tile with its own Duolingo icon — 49 of the decompiled app's vector drawables turned to SVG and cut to their edges in `tools/studio/duo/`

## tools/card.html

the card lab (2026-10-23, NOT in the app). The user turned down the card built from Duolingo's files and asked for «something very very new … a card as if a UI designer from Duolingo created it»;
it is now drawn in Duolingo's grammar: a slab of flat colour on its darker lip with the white shine stroke, tone-on-tone maths glyphs as its pattern, the student's avatar and three stats (streak, XP, lessons) as tilted die-cut stickers slapped on with a squash, فهيم peeking over the top edge pointing at it, a tap flips it to «مجموعتي» (one sticker per unit, coloured once begun, and a bar);
the pointer tilts it with the layers at different depths. Four colours and any name to try; Duolingo's reveal / unlock / lock-in sounds in `tools/card/`

## tools/brilliant-sounds/

Brilliant's 46 sound effects (brilliant.org/sounds/<action>.mp3, named as its staff sound panel lists them) on one page to listen to;
they are now the app's own sound effects (the user, 2026-10-27, after hearing them all: «I love it all … for everything we will use Brilliant voice effects» — see «Sound» under Adding features), while our correct-answer sound and Duolingo's files stay;
`compare.html` lists every moment that plays or could play a sound (`moments.json`, 78: what it plays now, run through the app's own sound code cut out of app.js, beside the Brilliant sound proposed for it) with a keep / Brilliant pick per row for the user — no app sound changes until they pick;
`screens.html` shows one moment at a time on the app screen where it plays (`screens/*.jpg`, captured from preview.html; `screens-map.json` maps each moment to its screen), the same screen twice side by side — today's sound on the left phone, Brilliant's on the right — sharing the picks with compare.html;
`phone.html` is the whole app playable with the sounds routed (`?snd=now` today's, `?snd=bri` Brilliant's) — inside `live.html` two of them side by side, and opened on its own (a phone) it carries `dock.js`: a tab on the left edge opens a sheet that switches every routed sound live, lists the sounds just heard with a keep / Brilliant pick each, and jumps to any screen, and a note at the top names each sound as it plays;
`tour.html` is the phone version, one screen at a time (live.html's list): the playable app under a bar with ‹ › to step through the screens, the today / Brilliant switch, and a chip per sound of that screen that lights when heard and opens its keep / Brilliant pick;
`type.html` tries seven of Brilliant's shortest clicks as فهيم's typing (the user, 2026-10-28: «I don't like it … suggest 7 sounds … I will choose»): the first-run bubble in a phone (`type-phone.html` hands each word up to the page), every option brought to the same loudness, three volumes and three screens — the user picked ٢, the sharp tap, without the bell;
`enter.html` tries five of Brilliant's bigger sounds on the tap that enters the very first lesson (the splash's «يلا نبدأ», `A.placeScratch`, which was silent while every other lesson start plays `start-lesson`;
the user, 2026-10-28: «we need very amazing sounds … 5 حماسي sounds», and picked ٤, `welcome-to-leagues` — `first-lesson-enter`, warmed as the splash renders, a sound no other moment uses): `enter-phone.html` hands the tap up, and the phone taps it by itself when an option is picked;
`flip.html` tries sounds on the path flip after a short lesson (the user, 2026-10-27: «the sounds of flipping here … very bad»): the real path in a phone (`flip-phone.html` hands the ring's and the coin's beats up to the page), six pairings and a picker per beat — the ring filling, take-off, edge-on, landing, turning gold;

**`sounds.html` is the one the user reviews with** (2026-10-27, «like this … make the text above in Arabic and show me when this sound will be heard»): one sound at a time in Arabic — its name, «متى تسمعه», «جرّبه» (`moments-ar.json`, one entry per moment) — over two live phones at the screen where it plays (`SCREEN` maps screens-map.json to a preview hash), today's and Brilliant's side by side (tabs on a phone), each lighting up when it plays this sound, with «خلّ صوتنا» / «اختر Brilliant» under them

## tools/geo.html

the GEO check of 2026-11-17 (the user: «check about our GEO … search for the best practice of GEO in 2026»), a report in English: Search Console's numbers (430 impressions inside Google's AI answers in 28 days, 2,870 search impressions, 20 clicks, 27 of 37 pages indexed, no site linking to us), the fall to about ten impressions a day from 12 November, two days after Google's November 2026 core update began (no manual action, pages still indexed), who the AI answers cite for 15 searches read that day (YouTube, TikTok, X and Instagram for rule searches, the established prep brands for app searches, six other «قدراتي» sites for the brand), what the 2026 evidence says with each source marked official, study or measured, what was done (indexing requested for eight lesson pages and the home, ETEC's page re-read, 12 rows in ai-queries.json), the plan in order (deploy,
short videos naming the site, the name decision, Bing and IndexNow, real mentions, a re-check after the update), and six video scripts taken from the lesson pages.
The same day's page changes, from Search Console's queries: nine rows added to `META`'s `faq` in tools/build_lesson_pages.js, each keeping its rule's published `r-…` anchor as the row's slug («قانون الزمن», «قانون السرعة», «قانون مساحة المربع», «مساحة نصف الدائرة», «مساحة الوردة», the radius from the famous values, «مربع فرق حدين», the new mean, the profit and loss percentage);
the square lesson's `h` is «قوانين المربع في القدرات: المساحة والمحيط والقطر»; about.html links Google's preferred sources (`https://www.google.com/preferences/source?q=qudrati.xyz`); seven Search Console queries joined ai-queries.json;
audit.js's `lessonPage` takes a page named exactly for a lesson before an H1 that only contains its title.
The six scripts are also six silent videos ready to upload, 1080 × 1920 and 20 to 25 seconds each (`tools/geo/shorts/<id>.mp4` with a cover `<id>.jpg`: square, circle, speed, squares, powers, proportion), shown in geo.html with a title and a description to copy: `tools/geo/short.html?id=…` draws one video in the app's paint (the question, the rule on the yellow card with its terms as blue chips, one example, the green answer, then «قدراتي» and qudrati.xyz), every frame from `render(t)` so nothing runs on a clock, everything between y 150 and 1560 so the apps' own buttons cover nothing, and `node tools/geo/record.js` steps headless Chrome through it over DevTools (Node's own WebSocket, no dependency) into ffmpeg (`--frame=9 speed` writes one png).
Uploading them is the user's step. The report also holds the name short list: the user chose a full rename on 2026-11-17, about forty names were tested on Google Saudi and the .com / .app / .sa registries, and five were free («قدراوي», «وهي طايرة», «زبدتها», «درب المئة», «درب التسعين»);
no name is picked yet, so nothing in the app or the pages has changed name

## tools/names-best.html

the best names found for the rename (2026-11-17, the user: «another round and when you finish open html … of the best names you found»), in English: the ten best of that day's two rounds in order (قدراوي، قدراثون، فهمتها، مقدور، انحلّت، وهي طايرة، اختصرها، بامتياز، حيلتي، أنت لها), each tapped onto a start-screen phone and a Google result, with what Google Saudi shows for the word, the Saudi App Store (Apple's public search) and the .com / .app / .sa registries;
then the names that came close, the ones found taken, and what changed since `tools/names.html` (the 27 names of 4–8 November, in Arabic). Four names still need their Google check (Google's robot check came after about ninety searches). A pick is kept in `localStorage['qudrati.names.best.pick']`. No name is chosen

## tools/home-top.html

the home-top lab (2026-10-28, «the current version doesn't have great UI UX … change the exam remaining days to a new idea»): three phones of the real path (preview.html#path) with something small drawn in place of the exam card and the review card. Rounds 1–3 (a day's plan, a timeline, a week strip;
a ticket, flashcards; a growing chest, a race, an evolving flame, a question of the day, فهيم in a purple card) were turned down the same day — complex, then not creative, then «too large … something related to فهيم just him … simple … people will interact with a lot and be happy to play with».
Round 4 is فهيم alone, one row: ١ «فهيم يطلّ» (he peeks over a one-line card;
each tap a new line about the student's day, five quick taps spin him dizzy), ٢ «دلّع فهيم» (no card: each tap a pose and a move, seven to collect, a fast run spins him, a long press charges a jump that only flies once the day's goal is done), ٣ «فهيم يتحدّاك» (a mental-maths question in his bubble, two answers, endless, a run counter).

Round 5 (a tear-off calendar with a rule behind it, «صحّح لفهيم», a daily comparison) was turned down the same day as «like the previous version» (a backup is outside the repo).

Round 6 (the default view;
a switch shows round 4) is four one-piece toys about 100px tall: ١ «بطاقة شحن قدراتي» (a Saudi recharge card: scratch the silver strip with a finger to reveal the day's gems, the exam countdown printed on it, one card a day), ٢ «سيلفي مع فهيم» (a camera: a Polaroid of فهيم beside the student's avatar develops with «يوم ١٢ من سلسلتي — باقي ٤٣ يوم», and «شارك» makes an image to share), ٣ «الساعة الرملية» (an hourglass that is the countdown: flip it and the sand pours, then فهيم says a line), ٤ «لا تضغط» (the meme one: a red button, a meme caption of فهيم per press, the button dodges and cracks, and the seventh press gives a «سؤال فخ»).

Round 7 (فهيم asleep until you study, bubble wrap, a paper toss into a bin, فهيم the number magician, a before / after meme slider) and round 8 (a daily spin wheel, «فهيم دي جي» drum pads, classic-format memes that teach a trick, a sticker maker) came next;
the user: «UI is very amazing but the idea is very trash … the memes is very bad … I want something trend now in Saudi or in the world».

Round 9 (the default view;
the switch keeps 8, 7, 6 and 4) is built on trends checked as current in October 2026: ١ «العلماء يكشفون» («Scientists reveal the hi»: a breaking-news thumbnail of فهيم, each tap a new reveal), ٢ «أنا آسف» (the «I'm so sorry» slideshow: each slide confesses an edit, the last one is real), ٣ «فهيم يصفّق» (the clapping black cat: he slow-claps the student's excuses), ٤ «ارسم دائرة» (draw a circle in one stroke, scored, with its π), ٥ «تعليق الدراسة» (rub the sky until it rains and school goes remote, then «القدرات ما تتعلّق»).
He is not allowed on the path today, so whichever is picked needs the user's yes to that. `tools/home-top/` keeps Duolingo's upgradable chest and streak flame files from round 3. Nothing from it is in the app until the user picks

## tools/verbal-lab.html

the verbal section's first three lessons on law-sum3.html's ladder (2026-11-17; the user: «use the same method … in the قسم اللفظي the first 3 lesson and make people memorize»): a copy of law-sum3.html's engine with `tools/verbal/verbal.js` / `verbal.css` loaded after it.
A home picks the section with the user's two icons (`tools/verbal/icon-kammi.svg`, `icon-lafzi.svg`, redrawn from their picture) and shows the verbal path (`VHOME`).
Three lessons, each a 5-second hook, «الزبدة» (the skill as three moves on a card and one worked example, «مهارة جديدة» flying in), twelve steps that each take one thing away, a gold question, a three-question skill check in the exam's format, the win, the review ladder:

**v1 التناظر «الجملة الرابطة»** (six relations, `REL`; relations whose sentences can pass for each other never meet, `CLASH`;
pairs printed without the shadda), **v2 إكمال الجمل «إشارة الجملة»** (signal → direction → guess your word), **v3 الخطأ السياقي «اقلبها وتصح»** (the mood, the word against it, flipped to its opposite).
A new item type, `words` (`VW`), taps a word in the sentence. law-flow/appwin.js takes an optional `o.set` (order, names, signs, the card's words) and nw16.js `addLook` and `R.w1` / `R.w2`, both defaulting to what law-sum3 had.
`tools/verbal-plan.html` says what the quant lab argues and how each idea became the verbal lessons. The sentences are Claude's own and need an Arabic teacher's read before students see them. Not in the app

## tools/pills.html

the node lab (2026-10-23): part 0 puts three picks (answer bubble — recommended, stopwatch, fraction) on a phone with unit 1's real lessons, each with its meaning, what it does for the business, cost and risk;
every shape has press & open (the lesson card), a pop with sparkles per finished short lesson, and a star flip;
part 1 plays every animation of Duolingo's path node from its own file (`tools/pills/node.riv` = node_and_ring_119.riv, with its press / release / complete sounds and the legendary sparkles), part 2 ten node shapes of our own (polygon, fraction, tile, solid, answer bubble, die, stopwatch, abacus, tangram, capsule), part 3 eight more (balance, puzzle, honeycomb, ruler, calculator key, gem, graph, star polygon), each with press / a lesson / the whole node / flip — for the user to choose from
