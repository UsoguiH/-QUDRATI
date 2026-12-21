# metamask.io header — measured spec (2026-12-15)

Measured with Playwright + Chrome on https://metamask.io/ (redirects to metamask.com) and /buy/shapeshift-fox (same header, same behaviour).
Values come from computed styles sampled every animation frame (rAF), CDP screencast frames, and the site's own CSS files (`css/` here) and JS (`js/layout-c4187278254dd52c.js`).
Viewports: 1440×900 (15px scrollbar gutter, the site sets `scrollbar-gutter: stable`) and 390×844 (Android Chrome UA; an iPhone UA gets the "safe" easing, see below).

## 1. What it is

- Not a bar. At rest the header has **no background, no border, no blur**: it is three floating items over the page (wordmark left, black pill «Get MetaMask», black round menu button). The light grey in the screenshot is the page's hero (#f5f5f5), not the header.
- The site renders `<html class="header-minimized">` from the server and never removes it, so this compact state is permanent. The full nav (Trade / Money / Rewards / Build, language, pill) exists in the DOM but is at opacity 0 until the menu opens.
- Two layers inside one fixed header:
  - **secondary layer** (`main_sec-layer`, z 21): logo, pill, round button — what you see at rest.
  - **holder** (`main_holder`, z 10): the full nav bar + mega-menu panel (desktop) or the full-screen sheet (<1025px). Hidden at rest.
- Breakpoints: <768 phone, 768–1024 tablet (same sheet as phone), ≥1025 desktop (panel). The site's rem: html font-size 10px <768, 1.1990407674vw 768–1024, 0.6944444444vw 1025–1439, 10px ≥1440. Every size below is quoted at 10px/rem; it scales with that rule in between.

## 2. Tokens

| token | value |
|---|---|
| black | #0a0a0a |
| white | #fff |
| gray-off (panel/sheet bg) | #f5f5f5 |
| gray-light (open button bg, borders) | #e9edf6 |
| tab hover/active | #ffc0a5 |
| page tint behind open panel | #eac2ff (all three tabs) |
| link hover | #ff5c16 |
| mobile chip bg | #e9e4e0 |
| font UI | Inter (500 for pill/links, 600 tabs/headings) |
| font display | "GrotzecCondensedLatin" (proprietary), fallback Oswald |
| spring ease (non-Safari) | `linear(0,0.007,0.03 2.1%,0.122 4.6%,0.243 6.9%,0.645 13.7%,0.85 18.1%,0.926,0.987,1.032 24.7%,1.064 27.1%,1.077 28.7%,1.085,1.088 32.3%,1.086 34.3%,1.074 37.8%,1.033 45.8%,1.015 50%,1.002 54.7%,0.994 59.6%,0.992 66.4%,0.999 85%,1.001)`, label roll uses it at 0.95s |
| spring ease (Safari/iOS, `data-use-safe-easing=true`) | `cubic-bezier(.4,1.35,.5,.97)`, label roll at 0.5s |
| sine-out | cubic-bezier(.39,.575,.565,1) |
| in-out | cubic-bezier(.58,.01,.03,.99) |
| pop | cubic-bezier(.4,1.35,.5,.97) |
| expo-out | cubic-bezier(.19,1,.22,1) |
| motion | every duration is `calc(var(--motion) * Xs)`; `--motion: 0` under `prefers-reduced-motion: reduce` |

## 3. Rest geometry (measured rects, x,y,w,h)

| element | 1440×900 | 390×844 |
|---|---|---|
| header (fixed, top 0, z 100; z 120 <1025) | 0,−1,1425,98 (translateY −1px = −0.1rem, constant) | 0,−1,390,67 |
| side padding | 24px (2.4rem), container max-width 1440px | 16px (1.6rem) |
| nav padding-top | 24px (16px at 768–1024, 0 <768) | 0 |
| secondary layer | top −20px, height 74px → items centred on y≈40 | height 67px → centred on y≈32.5 |
| wordmark | 24,30.5,145,20.1 (box 145×19) | 16,24.5,117,16 |
| pill «Get MetaMask» | 1194.9,19,145.1,42 | 185.9,11.5,145.1,42 |
| pill inner | height 4.2rem, padding 16px 24px 15px, radius 100px, Inter 14px/500, label line-height 1, white on #0a0a0a | same |
| gap pill → round button | 18px (margin-left 1.8rem on the button wrapper) | 8px (padding-right .8rem on the pill wrapper) |
| round button | 1358,18.5,43,43, #0a0a0a, radius 50% | 339,15,35,35 |
| hamburger icon box | 23×23 | 17×17 |
| hamburger lines | 2 lines 23×2px, gap 4px, radius 15px, white (y 36 and 42) | 2 lines 16.5×1.55px, gap 3px |

## 4. Scroll behaviour

- `position: fixed`, always visible. Sampled every frame over a slow wheel scroll 0→3.5k px and back (home) and to the bottom of /buy/…: **no hide-on-scroll, no shrink, no background, no colour change, no transform change** (stays at translateY(−1px)).
- The site has a per-section colour hook (sections can set `--header-text-color` / `--header-contrast-color`; the header copies them when it overlaps that section, recolouring pill and button) but no section on these pages uses it. The replica includes it on the demo's dark section only.
- While the menu is open the page cannot scroll (Lenis prevents it on desktop; `html.no-scroll` on mobile).

## 5. Page-load build-up

- `.header-main` starts at translateY(−100%) and animates to 0: **1.235s, cubic-bezier(.58,.02,.03,.98), delay .634s** (measured: starts ≈0.7s after first paint, settles 1.19s later).
- Secondary logo opacity 0→1 (.75s spring) on hydration — while the bar is still above the screen, so not visible in practice.

## 6. Hover / press

| target | what happens | timing |
|---|---|---|
| pill (and «English» in the panel) | label rolls: visible label → translateY(−210%) (−29.4px); a copy rises from translateY(100%) (+45px) to 0 and fades in. Copy colour #f5f5f5 vs #fff. A `::before` black disc scales 0→1.03 behind (invisible: black on black). Leave: same roll back; `::before` snaps to 0 | transform .95s linear-spring (overshoots to −31.9px at ≈300ms, settles ≈900ms); copy opacity .475s, delay .1125s; ::before .55s pop + opacity .275s |
| round button (desktop only) | the two lines spread: gap 4px → 6px | .25s sine-out; no colour change |
| X (menu open, after 1s) | line 2 −45°→45°, line 1 45°→135° (100ms later) — the X spins 90°; leave: snaps back instantly | .5s in-out each |
| tabs | bg transparent → #ffc0a5 | .229s ease-out |
| cards | art lifts translateY(6px)→0 | .75s expo-out |
| panel links | colour → #ff5c16 | instant |
| press | no visual change; keyboard focus shows a 1px outline 2px outside the pill | — |

## 7. Menu, desktop (≥1025) — the bar morphs into a panel

Panel: rounded rectangle 1377×858 at (24,23), radius 16, #f5f5f5, over a full-viewport tint #eac2ff. Top row: wordmark (44,50.5), tabs Trade/Money/Rewards/Build (from x 237, h 43, padding 10/20/12, radius 4, Inter 16px/600, gap 4px), «English ⊕» (Inter 16px/500), pill, X button (1338,38.5, #e9edf6). Content (`dropdown`) from y 97: 3-column card grid (gap 19×18, cards white, 1px #e9edf6 border, radius 11, shadow 0 0 14px rgba(21,21,21,.1), title 64px condensed lh .8 ls −.03em, text Inter 14px/500; first card spans 2 columns), then a 12-column footer (gap 24; «Explore More» spans 4 with 2 text columns, «About MetaMask» and «Follow» 4 each; headings 27px/700 condensed lh .78; links Inter 16px lh 29px).

Opening sequence (t = ms after the click; all from the CSS, confirmed by sampling):

| t | element | change | duration / easing |
|---|---|---|---|
| 0 | hamburger lines | snap onto each other (become position:absolute), gap 4→0 | gap .25s sine |
| 0 | round button | moves (−20px, +20px) into the panel's corner | 1s spring |
| 0 | round button | bg #0a0a0a→#e9edf6, icon white→black | .15s sine |
| 0 | lines | rotate 0→+45° / −45° into an X (slow start: ≈3° at 200ms, 29° at 400ms, 45° at 1000ms) | 1s in-out |
| 0 | wordmark (secondary) | moves (+20,+20) onto the panel's wordmark and fades (opacity 0 by ≈240ms) | 1s spring |
| 0 | pill (secondary) | slides up −(100%+24px) = −66px, off screen | .5s spring |
| 0 | panel's buttons (English + pill) | slide in from the right: translateX 0→−61px | 1s spring |
| 0 | panel surface | opacity 0→1 | .25s sine |
| 0 | page tint | colour transparent→#eac2ff .15s spring; opacity 0→1 | opacity .15s sine, delay .2s |
| 125 | full bar (holder: wordmark, tabs, buttons, content) | opacity 0→1 | .15s in-out, delay .125s |
| 0 | content container | opacity 0→1 | .15s sine |
| 150 | content grid | translateY(−15px)→0, opacity 0→1 | .5s spring / .5s sine, delay .15s |
| 1000 | button gets `fully-open` | enables the X hover spin | — |

The first tab with a dropdown (Trade) opens with the menu. Sample check (real | replica): t=250 wordmark 20.5,20.5 | 20.5,20.5; button −20.5,20.5 | −20.5,20.5; pill −67.4 | −67.4; tint .44 | .44; buttons −62.5 | −62.5. t=400 X 29.1° | 29.1°. Same values to 0.1px from 250ms on (earlier rows differ only where a frame was skipped).

Tabs: click switches (hover only highlights). Old content disappears instantly, new content fades in .15s (no slide). The tint colour stays #eac2ff. «Rewards» is a plain link. Clicking the active tab again closes the menu.

Closing (click X, Escape, or a click on the tint outside the panel):

| t | element | change | duration / easing |
|---|---|---|---|
| 0 | lines | X snaps back to two stacked lines (0s), then gap 0→4px | .25s sine |
| 0 | round button | back to (0,0), bg → #0a0a0a | 1s spring / .15s |
| 0 | wordmark (secondary) | back (+20,+20)→0 and fades in | 1s spring |
| 0 | full bar | opacity →0 | .35s in-out, no delay |
| 0 | panel surface | opacity →0 | .25s sine |
| 0 | content grid | fades | .15s sine |
| 0 | tint | colour →transparent .15s, opacity →0 after .2s | |
| 221 | pill (secondary) | slides back down 66px→0 (overshoots +5px at ≈500ms) | .75s spring, delay .221s |
| 1000 | cleanup | panel buttons spring back to 0 (invisible) | |

## 8. Menu, phone / tablet (<1025) — a full-screen sheet

- Tap: instantly (no transition) the button turns #e9edf6 with a black X (lines rotate ±45°, 0s), the pill disappears (display:none), a globe button (44×42, icon 12px) appears at x 291 left of the X. The wordmark stays.
- The sheet (fixed, full height, #f5f5f5) fades in: opacity 0→1, .15s in-out after .125s. Close: X → hamburger instantly, pill back, sheet fades out .35s in-out.
- Sheet layout (390): content starts at y 74 (margin-top 7.5rem), side padding 16. Items Trade / Money / Rewards / Build: condensed 32px, line-height .9, padding 12px 0 (52.8px rows), chevron at the right edge (x≈366) except Rewards. Bottom block pinned to the bottom: 1px #e9edf6 rule, padding-top 25, «About MetaMask» (Inter 16px/600) + 5 links (Inter 16px/500, 25px rows), «Follow» + four 20px icons 16px apart, then a full-width pill 358×42 at y 785.
- Tapping an item with a chevron shows its sub-menu at once (display swap, no animation) and a back-arrow button (35×35, #e9edf6) appears left of the X; the sub-menu has a 2-column card grid (cards 176×100, first full width, radius 8, title 32px/700 condensed), «Explore More» chips scrolling sideways (#e9e4e0, radius 8, padding 10), and the full-width pill.

## 9. Not measured / not replicated

- Fonts: GrotzecCondensed is the site's own font; the replica uses Oswald (Google Fonts). The wordmark is text (Inter 800 stretched to the logo's 145×20 box), not their logo.
- Card art: their screenshots / 3D images are replaced by a plain dark block; the gradient corner shapes are my own simplified path in their gradient colours. Social icons are generic glyphs.
- Tablet 768–1024: the site lays the sheet out in two halves (list 50% | sub-menu 50% with a divider); the replica keeps the phone layout scaled by the same rem rule. Not measured.
- The language button opens a language dropdown on the site; not opened, not replicated.
- Focus trap: the site cycles Tab inside the open menu; the replica only handles Escape and returns focus to the button.
- Real site stalls ≈150ms on the first open while it lays out the image-heavy menu (seen in headless Chrome); the replica does not stall, so its first frames run slightly ahead of the real ones.
- Mobile was measured with computed-style sampling only (the screencast gave 3 frames in mobile emulation). The iPhone UA path (safe easing) was read from the JS, not filmed.
- Toast bar / banner variants (`--header-toast-bar-enabled`, `--header-banner-height`) are off on these pages.
- Reduced motion: the site sets `--motion:0` under `prefers-reduced-motion`. The replica animates by default (this PC has Windows animations off) and takes `?calm` to apply reduced motion; restore the media query on a real site.

## 10. For the RTL Arabic rebuild

Mirror the horizontal moves: wordmark moves (−2rem,+2rem) instead of (+2rem,+2rem); the round button (+2rem,+2rem) instead of (−2rem,+2rem); the panel buttons translateX(+6.1rem); `margin-left: auto` on the button group → `margin-inline-start: auto`; the button wrapper's 1.8rem gap → `margin-inline-start`; chevrons and the back arrow flip; the card gradient shape and art go to the bottom-left. Vertical moves, timings and easings stay as they are.
