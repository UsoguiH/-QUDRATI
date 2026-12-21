# «No more chaos.» tile — mindmarket.com, measured

Measured on 2026-12-15 in headless Chrome (Playwright 1.66) at 390×844, 1440×900 and 1920×1080 (the user's screenshot is the 1920 layout: card 692.5px wide, title 53px). Every value below was read from the live page: the inline stylesheet through the CSSOM, `getComputedStyle` / `getBoundingClientRect`, per-frame sampling with `requestAnimationFrame`, and the site's own scroll script (Locomotive Scroll 5.0.0 on Lenis). Raw logs are in `raw/`.

## 1. What it is built with

- Astro site; all CSS inline in one `<style>` (Tailwind 4.1.13 plus hand-written component classes).
- **No GSAP, Framer or JS animation on this component.** Every motion is a CSS transition. JS does two things only, both from Locomotive Scroll v5 (`/_astro/Scroll.Bil0v7NL.js`):
  1. adds `.is-inview` to `.c-tile-animated` once (`data-scroll data-scroll-offset="20%"`);
  2. writes a parallax `transform: translate3d(0, Npx, 0)` on the wrapper `.c-homepage-timeline-cards` (`data-scroll data-scroll-speed="0.1"`).
- The page scroll itself is Lenis (Locomotive's default options: `lerp: 0.1`, `smoothWheel: true`, `syncTouch: false`).
- GSAP (DrawSVG) on the page only draws the green path illustration of the timeline section, not the card.

## 2. DOM

```html
<div class="c-homepage-timeline-cards" data-scroll data-scroll-speed="0.1">      <!-- parallax wrapper, position:absolute on the site -->
  <div class="c-tile-animated" data-scroll data-scroll-offset="20%">              <!-- gets .is-inview -->
    <div class="c-tile-animated_bg -colored" style="--color-bg: var(--color-red)"></div>  <!-- coral layer, inset 1px -->
    <div class="c-tile-animated_bg -white"></div>                                  <!-- white card face -->
    <div class="c-tile-animated_inner">
      <h3 class="c-tile-animated_title">No more chaos.</h3>
      <p class="c-tile-animated_description">Managing multiple vendors, …</p>
      <div class="c-tile-animated_cta">
        <a class="c-button button-red button-primary" href="/services">
          <span class="c-button_icon -hover"><span class="c-icon"><svg viewBox="0 0 20 20"><path fill="none" d="m8 14 4-4-4-4"/></svg></span></span>
          <span class="c-button_label">Services</span>
          <span class="c-button_icon -default"><span class="c-icon"><svg …same…/></span></span>
        </a>
      </div>
    </div>
  </div>
</div>
```

The card has no box of its own: its white face and the coral layer under it are two absolutely positioned layers that scale in. The button has two circles: `-default` (in the flex row, right of the label) and `-hover` (absolute, at the left padding, scaled to 0).

## 3. Tokens

| token | value |
|---|---|
| page background behind the card | `#f5f1e4` (`--color-beige-400`) |
| card face | `#fff`, radius `10px` (`--radius-sm`), no shadow, no border |
| coral layer / button | `#ff705d` (`--color-red-500`) |
| text (title, paragraph) | `#2c2e2a` (`--color-charcoal`) |
| button label and chevron | `#000` |
| button circle | `#fff` |
| font | Inter **500** for everything (title, paragraph, button) — `-webkit-font-smoothing: antialiased` |
| `--ease-bounce` | `cubic-bezier(.17, .67, .3, 1.33)` (overshoots: peaks at 1.088 of the distance at about 72% of the duration) |
| `--ease-inOut` | `cubic-bezier(.455, .03, .515, .955)` (easeInOutQuad) |
| `--transition-duration` / `-slow` | `.4s` / `.6s` |

### The root unit (everything is in rem)

`html { font-size: clamp(16px, 15.6528px + .1087vw, 17px) }` (written as `var(--text-base)` = `clamp(1rem, .9783rem + .1087vw, 1.0625rem)`), overridden to **15px at 1000–1199px**, **19px at 2000–2399px**, **21.5px from 2400px**. So 16.08px at 390, 17px at 1440 and 1920. The replica carries this as `--u` on the component so it does not depend on the host page's `html` size.

| fluid size | formula (rem = root unit) | 390 | 1440 | 1920 |
|---|---|---|---|---|
| `--text-heading-md` | `clamp(2.125rem, 1.7772rem + 1.7391vw, 3.125rem)` | 35.35 | — | 53.13 |
| `--text-heading-sm` | `clamp(1.625rem, 1.3641rem + 1.3043vw, 2.375rem)` | — | 40.38 | — |
| `--text-lg` | `clamp(1.1563rem, 1.1454rem + .0543vw, 1.1875rem)` | 18.63 | 20.19 | 20.19 |
| `--text-base` (button) | `clamp(1rem, .9783rem + .1087vw, 1.0625rem)` | 16.15 | 18.06 | 18.06 |

## 4. Measurements (px, computed)

| | 390×844 | 1440×900 | 1920×1080 |
|---|---|---|---|
| card (w × h) | 350 × 366.34 | 512.5 × 424.97 | 692.5 × 387.16 |
| card x | 20 | 818.75 | 1088.75 |
| inner padding | 25.12 / 20.10 (1.5625rem 1.25rem) | 53.125 (3.125rem) | 53.125 |
| gap title → text → button | 25.12 (1.5625rem) | 26.56 | 26.56 |
| title size / line-height / tracking | 35.35 / 1.15 / −.06em | 40.38 / 1.2 / −.06em | 53.13 / 1.15 / −.06em |
| paragraph size / line-height / tracking | 18.63 / 1.25 / −.04em, `text-wrap: balance` | 20.19 / 1.25 / −.04em | same |
| button (w × h) | 157.69 × 62.28 | 170.73 × 65.75 | 170.73 × 65.75 |
| button padding / gap / min-height | .625rem / .5rem / 3.75rem, + 1px transparent border | 10.625 / 8.5 / 63.75 | same |
| label | padding 0 .625rem, line-height 1.5 | | |
| circle | 2.5rem (42.5 at 17px) | | |
| chevron | 1.25rem wide (21.25), stroke 1.5px, `currentColor`, path `m8 14 4-4-4-4` in a 20×20 box | | |

Rules worth knowing:
- Title: `heading-md` / lh 1.15 below 1000px and from 1600px; `heading-sm` / lh 1.2 at 1000–1599px.
- Padding: `3.125rem` from 1400px; below 1400px the site's compiled CSS ends with `1.5625rem 1.25rem` (it writes three paddings in the same media block and the last wins), so 1000–1399 also gets the small padding.
- `.c-tile-animated_inner` is `display:flex; flex-direction:column; position:relative; z-index:1`; the description and CTA are block, button is `inline-flex; align-items:center`.
- Card column (the wrapper's width on the site): from 1000px `6/16 × (100vw − 40px) − (10/16) × 20px`, max 800px, right edge at `1/16 × (100vw − 40) − (15/16) × 20 + 40` from the right; 1000–1399px `7/16 …` and 20px from the right; below 1000px 20px from both sides.

## 5. Animations

### A. Entrance (time-based, fires once)

**Trigger.** Locomotive adds `.is-inview` to `.c-tile-animated` in the first frame where its scroll progress is strictly between 0 and 1, the progress running from *card top at 80% of the viewport height* (offset `20%`) to *card bottom at the viewport top*. It is never removed (no `data-scroll-repeat`), so scrolling back up does not replay it. If the card is inside the first screen at load, it is added at once.
Measured: 1440×900 → class on when the card's un-parallaxed top reaches 720px (0.8 × 900); because the parallax wrapper is pushed down about 65px at that moment, the card is *seen* at ~779px (0.866 of the height). 390×844 → at 675px (no parallax there). 1920×1080 → 864px layout, seen at ~940px.

**It is not scroll-scrubbed**: once the class lands, the transitions run on the clock whatever the scroll does.

Timeline from the class (t = 0), all values measured frame by frame (`raw/entrance-samples-1440.json`):

| layer | property | delay | duration | easing | measured shape |
|---|---|---|---|---|---|
| coral `.-colored` (inset 1px) | `transform: scale(0 → 1)` from the centre | 0 | 600ms | bounce | 0.52 @100ms, 0.91 @218, 1.00 @270, **peak 1.088 @~430**, back to 1 @600 |
| white `.-white` | `scale(0 → 1)` | 200ms | 600ms | bounce | 0.19 @247, 0.73 @356, 1.00 @~470, **peak 1.088 @~630**, 1 @800 |
| title | `opacity 0 → 1` (no movement) | 300ms | 400ms | ease-in-out | 0.25 @459, 0.52 @515, 0.89 @627, 1 @700 |
| paragraph | `opacity 0 → 1`, `translateY(−10px → 0)` | 350ms | 400ms | ease-in-out | ends 750ms |
| CTA (button) | `opacity 0 → 1`, `translateY(−10px → 0)` | 450ms | 400ms | ease-in-out | ends 850ms |

What the eye sees: a coral rounded rectangle pops out of the card's centre and overshoots; the white face pops out of it 200ms later; while the coral is still larger (until ~530ms) a coral rim surrounds the white, then the white overtakes it and covers it for good (the coral sits 1px inside the white at rest, so it never shows afterwards). The text fades in as a block per element (not by line or word), the paragraph and button dropping 10px. Whole entrance: 850ms.

### B. Parallax of the wrapper (scroll-scrubbed)

`translateY = (1 − 2p) × 0.1 × viewportHeight`, with `p` linear from 0 (wrapper top at the viewport bottom) to 1 (wrapper bottom at the viewport top). So +90px → −90px at 1440×900 over 1325px of scroll (the card travels 1.136× the scroll speed), +108 → −108 at 1920×1080. Only on non-touch devices (`!('ontouchstart' in window || navigator.maxTouchPoints > 0)`) and only from 1000px wide (`transform: none !important` below). Locomotive updates it only while the wrapper is within one viewport of the screen. On the site it is fed by Lenis' smoothed scroll (lerp 0.1), so on a mouse wheel the whole page, card included, glides.

### C. Button hover (and leave)

Only under `@media (hover: hover)`; nothing on touch screens. No `:active` / press state and no focus style beyond the browser's default ring. Every part: **400ms, `cubic-bezier(.17, .67, .3, 1.33)`, no delay**, and the same transition plays back on leave.

| part | rest → hover | measured on the way in (1440) |
|---|---|---|
| `::before` (the coral fill, inset 0, radius 10) | `scale(1) → scale(1.05)` | peak 1.0544 @~288ms, 1.05 @400 |
| label | `translate3d(0) → translate3d(circle + gap, 0, 0)` = 3rem = **51px** | 23.5 @63ms, 46.6 @150, **peak 55.5 @~288**, 51 @400 |
| right circle `-default` | `scale(1) → scale(0)` | 0.54 @63, 0.09 @150, overshoots to **−0.088** (a tiny mirrored dot) @~288, 0 @400 |
| left circle `-hover` | `translateY(−50%) scale(0) → translateY(−50%) scale(1)` | 0.46 @63, 0.91 @150, **peak 1.088** @~288, 1 @400 |

The label is `z-index:3` over the circles (`-hover` 2, `-default` 1), so around 100ms "Services" slides over the shrinking right circle. On leave everything reverses with the same curve (label overshoots to about −1.9px, the fill dips to 0.998).

### D. Nothing else moves

No sticky/stacking with the neighbouring cards: the four cards are absolutely positioned at fixed percentages down the tall timeline section, each with its own 0.1 parallax. No text-splitting, no clip-path, no shadow, no cursor effect.

## 6. The replica

`replica.html` (+ `fonts/inter-latin-500-normal.woff2`). Same class names as the site so the mapping is one to one; the component's styles hang off `.mm` (the stage) and use `--u` for the site's rem. About 60 lines of vanilla JS reproduce Locomotive's two behaviours (trigger with offset, parallax with speed, the in-fold case, the ±1 viewport update zone, the touch check). Extras outside the component: a «Replay entrance» button and `?dir=rtl`, which mirrors the button (hover circle comes in on the right, label slides left by the same 3rem, chevron flipped) and drops the negative tracking.

### Verification

Captured by the same script on both pages (`pw/cmp.js`), with the transitions frozen through `document.getAnimations()` and seeked to the same milliseconds, and the site's surroundings hidden so only the card is compared; diffed per pixel (`pw/diff.js`).
- 1440×900, 390×844, 1920×1080 × (rest, settled hover, entrance at 0/100/…/900ms, hover at 0/50/…/400ms) = 60 pairs: **57 byte-identical PNGs; the other 3 (390px) differ in ≤10 pixels by 1/255**.
- Trigger point and parallax compared over 256–307 scroll positions per width (`pw/stepcmp.js`, `raw/stepcmp-*.json`): same scroll step for `.is-inview`, **0.000px** difference in the parallax translate at every step.
- Sheets: `compare/sheet-{1440,390,1920}-{static,entrance,hover}.png` (original | replica | difference). Frames: `shots/orig-*` and `shots/rep-*`. RTL: `shots/rtl-1440-{rest,hover}.png`, `shots/rtl-btn-{rest,hover}.png`.

## 7. Fonts, and the Arabic rebuild

- The site self-hosts Inter (fontsource builds, SIL OFL): `/fonts/inter-latin-400-normal.woff2`, `-500-`, `-700-`. The component uses only 500. The replica ships the same 500 file (OFL allows it), which is why the text rasterises identically; Google Fonts' Inter is a newer variable build and would differ slightly.
- Inter has no Arabic. For an Arabic face with the same neutral grotesque tone: **IBM Plex Sans Arabic 500** is the closest; **Noto Sans Arabic** (variable, use 500) is the safe fallback; **Readex Pro 500** or **Alexandria 500** if you want it rounder/more geometric. Keep Inter (or the Latin half of the Arabic family) for Latin and digits.
- In Arabic: set `letter-spacing: 0` (the −.06em / −.04em tracking breaks or thins the joins); give it more leading (title about 1.3–1.4 instead of 1.15/1.2, paragraph about 1.6 instead of 1.25), since Arabic dots and descenders need it; the same sizes usually read a step larger in Arabic, so try the title one size down. `text-wrap: balance` works with Arabic.
- Mirror the button with `dir="rtl"`: the `[dir="rtl"]` block in the replica (hover circle `right: var(--button-padding)`, label `translate3d(calc(-1 * shift), 0, 0)`, chevron `scaleX(-1)`).

## 8. Not reproduced or not measured

- **Lenis smooth scrolling** is not in the replica (native scroll). The scroll → translate relation is identical, but on a desktop mouse wheel the original page glides (lerp 0.1) where the replica follows the OS scroll.
- Locomotive measures the trigger position at load and on resize, including any transform the wrapper has at that moment; after a resize mid-page the original's trigger can shift by up to ±0.1 × viewport height. The replica always measures the untransformed position (what the original does on a normal load).
- Only Chrome on Windows at DPR 1 was measured; Safari / Firefox / high-DPI rendering were not compared.
- The site has no `prefers-reduced-motion` handling for this card (the replica copies that); for the rebuild consider showing the card without the scale-in under reduced motion.
- Not part of the component and not copied: the illustrations and the green path drawn by GSAP around the card, the other three cards (same component with `--color-bg` yellow / etc.), the cookie banner (hidden during captures).
