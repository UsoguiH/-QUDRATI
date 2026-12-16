# The loading screen: its record

Moved out of CLAUDE.md on 2026-12-02, word for word, to keep that file under its 150,000-character limit.
CLAUDE.md keeps what ships now and the user's standing rulings; this file keeps how the loading screen got there: every look tried, what the user said of each, every cause of the title moving after the hand-off and how it was fixed and tested.
Where the two differ about what the app does today, CLAUDE.md is right.
When the subject changes, add to this file with a date, and keep every line under 2,000 characters so it can be read.

## index.html's loading screen (`#splash`)

index.html's loading screen (`#splash`, 2026-10-29;
the user turned down three labs as «10% … we want 90%», then «when the plan is ready do it»): «قدراتي» drawn as paths of our own font at 800 (`tools/splash_word.py` writes them between `splash-word:start` / `:end`), its six dots as coins in the welcome coins' colours — ق green, ت gold, ي blue — on white, painted from the page alone (inline CSS, no font, no script file);
after 0.45s of loading the dots hop in a wave (1.2s);
`splashOut` in app.js waits for the font (Google's CSS now loads without blocking, capped at 1.8s) and for the hop in the air to land, then on the welcome screen each pair merges and flies as its coin with one toss into the hero while the name shrinks into the title and grows its dots back green (`qsToWelcome`, `.wl-in` / `.wl-landed`), and anywhere else the dots take one high hop, the name catches them and steps back and the screen rises in (`qsToScreen`);
reduced motion fades it; without JS it never shows, and if the app fails to load the page's inline guard removes it. `?dev=1&splash=ms` holds it.
The user kept the animation and the idea and turned down its look («the UI is a little bit bad, and the colour and font type»), so a look is now a font plus a colour file: `tools/splash/<look>.css` (base — the first build, Baloo green, still the one shipped; fahim — Marhey purple on its lip;
notebook — Changa in blue pen on squared paper with a highlighter stroke; night — Readex Pro white on Duolingo's night with stars; duo — Lemonada white on Duolingo's green, the green opening from the middle;
brilliant — Rubik black on white, flat), `tools/splash_word.py` shapes the name with HarfBuzz into `tools/splash/<look>.html` (fonts from github.com/google/fonts, `--fonts DIR`; `pip install fonttools uharfbuzz`) and `--ship <look>` writes one into index.html;
the welcome title is the same drawn name (`WORDMARK`, `.wl-mark`), so it lands on itself in any font; the lab loads a look with `?dev=1&splashv=<look>`.
The user turned those five down too («I don't like their fonts and colours») and sent their own «قدراتي» — a squared, Kufic-like wordmark with square dots — asking for it and for two versions whose dots are not coloured: it is traced into `tools/splash/qudrati-mark.svg` (straight edges and 45° corners, the six dots one size, each pair level) and drawn as three looks: mark (black on white, the dots in the coins' colours), markmono (all black;
a coin keeps its dot's black until it turns edge-on, `--qs-dot-filter`) and markdark (white on black; the coins turn to colour over the black, then it lifts and the name turns to ink).
The user then said the image was «inspired from Brilliant … make it better» and did not want the black coins in flight (now a plain dot lights up in its coin's colour while it is still dot-sized), so the mark was redrawn at high resolution, a little heavier: `qudrati-mark-refined.svg` (outer corners rounded, inner ones sharp) and `qudrati-mark-round.svg` (every corner soft, round dots), each coloured and plain (markref, markrefplain, markround, markroundplain).
Then («it is not clear at all … 3 more versions with different fonts»): three new fonts whose dots are small coins from the first frame — a lip, a face and a ring (`dots: "coin"` in splash_word.py;
`.qs-lip`, `.qs-ring`, hidden again once the dots regrow plain): alexandria (Alexandria), kufi (Noto Kufi Arabic), almarai (Almarai). `?dev=1&qslow=N` plays the hop and the hand-off N times slower (`QS_K`, `qsA`, `qsT`, `--qs-k`).
`tools/splash.html` is one big phone with a chip per version (each drawing its own name), «شغّل», a speed switch (normal / four times slower), a mode switch (first visit on a slow load, a returning student on 127.0.0.1 so its save stays apart, a fast phone) and the hand-off in four still frames under it (`tools/splash/story/<look>-1…4.jpg`: loading, the pairs joining, the coins mid-flight, landed).
Every look loads with `?dev=1&splashv=<look>`; the lab's chips are grouped as the user's mark as drawn (markmono, mark), the refined and rounded ones, then the three fonts.

Round 4 (2026-10-29, «3 versions better than all the previous … any colour, any font, any idea, even the dots' colour») is the lab's top row:

**gold** «حبر وذهب» (Cairo 1000 in ink on white, the six dots square gold coins on their lips that glint as they hop, each coin taking off gold and turning its own colour through `--qs-dot-filter-<g|o|b>`, the title keeping gold dots), **green** «الأخضر» (Zain Black, white on Duolingo's green with a darker lip;
`--qs-exit: cta` shrinks the green onto «ابدأ الآن» while the coins fly, `.wl-morph` / `.wl-cta-on`, and the button grows its lip and label; the name lands green;
Zain's dots nearly touch the letter, so `lift` and `gap` in splash_word.py set them clear) and **sheet** «ورقة الإجابة» (the exam's answer sheet: Beiruti 900 in ink on paper with timing marks down the edge, the dots red answer bubbles a pencil shades in one after another (`.qs-ring` growing), then hop;
`spread` sets each pair apart so the bubbles can be big, and the title keeps shaded bubbles). Their fonts come from github.com/google/fonts (Cairo, Zain-Black, Beiruti) through `--fonts`. The lab now loads from whatever address it is opened on, so it works from a phone on the same Wi-Fi.
The user turned round 4 down too («all of them is bad, we want something new»), so round 5 changes the idea, not the look.
It uses the user's own mark throughout and is in prototypes only, in `tools/splash2.html`: three phones, each landing on a capture of the welcome screen (`tools/splash2/stage.js`, `welcome-base.png`, `welcome-hero.png`).
The three are **tiles** «صح!» (the mark's four pieces قد / ر / ا / تي on answer tiles that shuffle while loading, sort themselves and play the right-answer wave), **plan** «المخطط» (a blueprint: guides, the outline traced, a laser lapping it, the fill, then the welcome wiping up) and **bars** «الأعمدة» (nine bars on the mark's strokes bounce like an equalizer, then become the letters;
gold dots; the purple falls away in columns). They take about 3.3–3.6s on a fast load. Not in the app until one is picked.

Round 6 (2026-10-29, «change the colours of the dots in the previous animation that I liked … 5 versions») keeps markmono's name and motion and only colours the six dots, the lab's top row (`row: "rowDots"`, `dots` paints each chip):

**dotsunset** «غروب» (six warm tones, yellow to violet), **dotduo** «ألوان دولينجو» (Duolingo's six colours), **dotjewel** «جواهر» (emerald, ruby, sapphire pairs on darker lips, glinting at the top of each hop), **dotshift** «تتلوّن» (a rainbow that moves one place along at the top of every hop, `qsTint`) and **dotmint** «نعناع ومرجان» (teal, coral, violet, flat).
Each dot is coloured by `.qs-word > g:nth-of-type(N)`, so the welcome title keeps the same dots, and each coin takes off in its pair's tone through `--qs-dot-filter-<g|o|b>` (black turned into that colour by a filter chain) before it lights into its own colour.
The dot looks set `--qs-dot-lit: step`: a coloured dot's filter blended into none sweeps the hue wheel (a 60ms flash of other colours, seen frame by frame), so the coin keeps its dot's colour for the first tenth of the toss and is then its own at once; markmono still fades from black.

**Shipped: markmono** — the user sent their picture again (2026-10-29: «i think this is clearer version»; it traces to the same letters, `qudrati-mark-clear.svg`), all black with black dots that light up in their coins' colours as they leave.
The same day they saw «قدراتي» «go slightly up to fix itself» after the hand-off. The cause: when the app and a cached font come fast, the hand-off began while the welcome screen was still in its own 0.32s `fadeUp`, so the name flew to where the title was mid-slide, 16px under where it stays;
`.wl-screen.wl-in` now cuts that entrance as the hand-off starts. A second cause: the font wait loaded only Baloo's Latin piece, so the Arabic one could arrive after the landing and reflow the centred column by 11px; `qsFontReady` (cap 4.5s) now loads the Arabic faces at 600 / 700 / 800 and then `document.fonts.ready`.
The user still saw it «flicking» the same day, and two more causes were found. First, the flying name was a copy scaled down by a transform, which Chrome paints thinner and softer than the title, so the swap read as a jump.
The name now flies by its own box (`left` / `top` / `width`, with a transform only for the squash at the start), so its last frame is painted exactly as the title. Full-resolution screenshots just before and after the swap differ by at most 2 of 255 at 1× and 3×.
Second, on a slow first visit the font can come after the cap, and the line and chips under the title re-wrap: with the fallback the line takes two lines. The column is centred, so this moved the title 11px.
From the hand-off on, the column is held from the top where it stands (`qsPin`: `justify-content: flex-start` plus the `padding-top` that keeps the title still; released when the width changes), so only what is under the title reflows.
This was tested by re-wrapping the line mid-flight and after the landing: the title stayed at the same place on every frame.
Whatever still moves the column (a turn of the phone) glides instead of jumping (`qsHold`: a ResizeObserver, positions in page coordinates, the landing's own correction in the same task as the swap).
On a fast phone the hand-off used to start about 0.27s after the page opened, before anyone had seen the dots, so coins seemed to burst out of the name (the user: «they didn't detect the dots because it's too fast»).
The welcome hand-off now always waits for the dots' first wave hop to land, about 1.4s from opening (`qsBeat(sp, first)`). A returning student's hand-off and reduced motion keep their old timing. If the screen is left or the phone turned mid-flight, the copies end at once (`land(true)`).
`qsGone` always shows the hero and title, even after an error. The page's guard removes the loading screen only for a script that fails or throws, not for a blocked stylesheet or picture (Google's fonts blocked used to kill it at 79ms).
Checked on painted frames (Chrome's screencast), never more than 2px a frame: a fast load, the font cached, the font 1s / 2.5s late, the font's CSS or files blocked, a picture blocked, a tap on «ابدأ الآن» mid-flight, a turn mid-flight, an error mid-flight, a returning student, reduced motion (the OS and the app's setting), slow motion, app.js blocked (the pre-render shows), at 320, 390, 430 and 1280 wide While it is up the page cannot scroll (`.qs, .qs body { overflow: hidden }` in its inline CSS;
2026-11-08, the user saw the app «go left little bit» as it ended): the page under it was 2px taller than the screen, so Chrome drew a 10px scrollbar from about 50ms and took it away when the loading screen left, shifting everything.

Round 7 (2026-11-08, «make قدراتي two version in loading one whole green and one the النقاط the same as circles»), the lab's top row (`rowTwo`):

**markgreen** «أخضر كله» (letters and dots in Duolingo's green #58CC02; each coin leaves green through `--qs-dot-filter`, a filter chain solved to that green, then lights into its own colour, `--qs-dot-lit: step`;
the title lands green) and **markcoins** «نقاط الدوائر» (letters in ink, the dots in the welcome coins' colours from the first frame — ق green, ت gold, ي blue — painted by `.qs-word > g:nth-of-type(N)` so the welcome title keeps them); a lab chip may carry `ink` for its letters.

**The user picked markcoins the same day («OK LETS PICK THIS ONE») and it is shipped**: index.html's `splash-css` block is markcoins.css (the drawing is markmono's, unchanged); markmono stays in the lab

## The owner's logo (2026-12-16)

The owner sent their own «قدراتي» with six diamond dots, first for the welcome page's hero title («use this one but make its dots jumping … like ours exactly but dont change its dots to ours»), then for everything («make this one our logo for everything and i want to see it here, in this animation of loading»).
It is traced from their picture (`tools/landing/hero-logo.png`, 1600 × 800) by `tools/landing/hero_logo.py`: the letters by potrace (the `potrace` package, potracer, at twice the picture's size, `opttolerance` .4), the six diamonds fitted exactly, one size for all, each pair touching at its tips, all of it scaled so the alef is 674 units tall as the squared mark's letters were.
The trace differs from the picture by 16 pixels of 1.28 million at the picture's own size. The script writes `tools/splash/qudrati-mark-diamond.svg`, which `tools/splash_word.py` reads like the squared mark (`from_svg` now takes any dot shape in absolute points, by its box) as the look **markdiamond**, shipped: its colours are the picture's own (letters #3A3A38, diamonds #7AC029, #FEBB22, #13A1E1).
Nothing in app.js changed: the hop (`qsHop`, in svg units), the pairs crouching, the coins leaving and the name flying into the title read the dots' boxes, so they play on the diamonds as they did on the squares; the welcome title is the same drawing (`WORDMARK`) at the same 150px width, 65px tall where the squared one was 58. Filmed at a third of the speed on a new visitor's phone (390 × 844) and a computer (1280 × 800), held on the loading screen 2.5s: no error, no sideways scroll, six diamonds in the title. markcoins and the other looks stay in the lab.
