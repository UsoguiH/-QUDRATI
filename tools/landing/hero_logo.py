# The welcome page's title logo (home.html's `.hmark`): the owner's «قدراتي» with its six diamonds (hero-logo.png, the
# picture they sent on 2026-12-16: «use this one but make its dots jumping … like ours exactly but dont change its
# dots to ours»), traced into one SVG. The letters are potrace curves (the `potrace` package, potracer); the six
# diamonds are fitted exactly, one size for all, each pair touching at its tips. Everything is scaled so the alef is
# 674 units tall, as the loading mark's letters are, so the loading screen's qsHop (its translateY(-400px) and the
# rest) hops the diamonds as far, for the word, as it hops the squares. Prints the markup that goes in home.html's h1,
# and writes tools/splash/qudrati-mark-diamond.svg, the drawing tools/splash_word.py ships to the loading screen (and so
# to the game's welcome title) as the look markdiamond (2026-12-16: «make this one our logo for everything»).
#   python tools/landing/hero_logo.py
import os, re, numpy as np, potrace
from PIL import Image
from scipy import ndimage as ndi
HERE = os.path.dirname(os.path.abspath(__file__))
a = np.array(Image.open(os.path.join(HERE, 'hero-logo.png')).convert('RGB')).astype(float)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
sat = a.max(2) - a.min(2); lum = .299 * r + .587 * g + .114 * b
H, W = lum.shape
masks = {'g': (g > r + 40) & (g > b + 40) & (sat > 60), 'o': (r > 200) & (g > 130) & (b < 140) & (sat > 60), 'b': (b > r + 60) & (b > 140) & (sat > 60)}
dots = []
for k, m in masks.items():
    m = ndi.binary_opening(m, iterations=1)
    lab, n = ndi.label(m)
    for i in range(1, n + 1):
        ys, xs = np.nonzero(lab == i)
        if len(xs) < 500: continue
        x0, x1 = xs.min(), xs.max()
        parts = [np.ones_like(xs, bool)]
        if x1 - x0 > 1.5 * (ys.max() - ys.min()):      # both diamonds of a pair in one blob: split at the waist
            cols = np.array([(xs == x).sum() for x in range(x0, x1 + 1)])
            q = (x1 - x0) // 4; mid = x0 + q + int(np.argmin(cols[q: 3 * q]))
            parts = [xs <= mid, xs > mid]
        for p in parts:
            px, py = xs[p], ys[p]
            dots.append({'k': k, 'cx': (px.min() + px.max() + 1) / 2, 'cy': (py.min() + py.max() + 1) / 2,
                         'hw': (px.max() + 1 - px.min()) / 2, 'hh': (py.max() + 1 - py.min()) / 2})
assert len(dots) == 6, len(dots)
ink = np.clip((254 - lum) / (254 - 58), 0, 1) * (sat < 70)
for d in dots:
    ink[int(d['cy'] - d['hh'] - 4):int(d['cy'] + d['hh'] + 4), int(d['cx'] - d['hw'] - 4):int(d['cx'] + d['hw'] + 4)] = 0
SS = 2
up = np.array(Image.fromarray((ink * 255).astype(np.uint8)).resize((W * SS, H * SS), Image.BICUBIC)) / 255.0
path = potrace.Bitmap(up <= .5).trace(turdsize=40 * SS * SS, turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY, alphamax=1.0, opticurve=True, opttolerance=0.4)
X0, Y0, S = 231, 182, 674.0 / 297.0     # the ink's corner in the picture; the alef runs from y 248 to 545 there
def P(x, y): return '%d %d' % (round((x / SS - X0) * S), round((y / SS - Y0) * S))
segs = []
for c in path:
    s = ['M' + P(c.start_point.x, c.start_point.y)]
    for e in c.segments:
        s.append('L%s L%s' % (P(e.c.x, e.c.y), P(e.end_point.x, e.end_point.y)) if e.is_corner else
                 'C%s %s %s' % (P(e.c1.x, e.c1.y), P(e.c2.x, e.c2.y), P(e.end_point.x, e.end_point.y)))
    segs.append(''.join(s) + 'Z')
hw = sum(d['hw'] for d in dots) / 6; hh = sum(d['hh'] for d in dots) / 6
out = []
for k in 'gob':
    p = sorted([d for d in dots if d['k'] == k], key=lambda d: -d['cx'])    # right to left, as the word reads
    mx = (p[0]['cx'] + p[1]['cx']) / 2; my = (p[0]['cy'] + p[1]['cy']) / 2
    for cx in (mx + hw, mx - hw):
        X, Y, w, h = (cx - X0) * S, (my - Y0) * S, hw * S, hh * S
        out.append((k, 'M%d %dL%d %dL%d %dL%d %dZ' % (round(X), round(Y - h), round(X + w), round(Y), round(X), round(Y + h), round(X - w), round(Y))))
vb = '0 0 %d %d' % (round((1482 - X0) * S), round((694 - Y0) * S))
SPLASH = os.path.join(HERE, '..', 'splash', 'qudrati-mark-diamond.svg')
INK = {'g': '#7AC029', 'o': '#FEBB22', 'b': '#13A1E1'}
with open(SPLASH, 'w', encoding='utf-8', newline='\n') as f:
    f.write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="%s">\n' % vb)
    f.write("<!-- «قدراتي» — the owner's logo (2026-12-16), traced from tools/landing/hero-logo.png by tools/landing/hero_logo.py: the letters, then the six diamonds right to left (ق ت ي) -->\n")
    f.write('<path data-part="body" fill="#3A3A38" fill-rule="evenodd" d="%s"/>\n' % ' '.join(segs))
    for k, d in out:
        f.write('<path data-part="dot" fill="%s" d="%s"/>\n' % (INK[k], d))
    f.write('</svg>\n')
print('<svg class="hmark" viewBox="%s" aria-hidden="true"><path class="l" fill-rule="evenodd" d="%s"/>%s</svg>' % (
    vb, ' '.join(segs), ''.join('<g class="qd %s" style="--q:%d"><path d="%s"/></g>' % (k, i, d) for i, (k, d) in enumerate(out))))
