"""The mock tab's icon (assets/icons/nav-exam-64.png and -192.png) from the user's own art.
   The art came as a 192px picture on a solid white square: on the lit tab the square showed, and the clipboard sat
   right of centre in it (the user, 2026-12-02: «this one is not center»). This cuts the white that touches the
   border (the paper inside the clipboard stays white), un-blends the rim, and centres the art on its weight.

   Run it on the ORIGINAL opaque art only, never on its own output:
     git show a07cfe8:assets/icons/nav-exam-192.png > orig.png
     python tools/exam_icon.py orig.png assets/icons [preview.png]"""
import sys
from collections import deque
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
preview = sys.argv[3] if len(sys.argv) > 3 else None
im = Image.open(src).convert("RGBA")
W, H = im.size
px = im.load()
light = lambda p: min(p[0], p[1], p[2]) >= 215          # near-white: may be background
# the background is the near-white that touches the border; white inside the art (the paper) is not reached
bg = [[False] * W for _ in range(H)]
dq = deque()
for x in range(W):
    for y in (0, H - 1):
        if light(px[x, y]) and not bg[y][x]: bg[y][x] = True; dq.append((x, y))
for y in range(H):
    for x in (0, W - 1):
        if light(px[x, y]) and not bg[y][x]: bg[y][x] = True; dq.append((x, y))
while dq:
    x, y = dq.popleft()
    for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
        if 0 <= nx < W and 0 <= ny < H and not bg[ny][nx] and light(px[nx, ny]):
            bg[ny][nx] = True; dq.append((nx, ny))
# the art's rim: pixels beside the background are the art blended into white; un-blend them
rim = [[False] * W for _ in range(H)]
for y in range(H):
    for x in range(W):
        if bg[y][x]: continue
        if any(0 <= x + dx < W and 0 <= y + dy < H and bg[y + dy][x + dx] for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
            rim[y][x] = True
res = Image.new("RGBA", (W, H), (0, 0, 0, 0))
rp = res.load()
def unblend(p):
    a = 1 - min(p[0], p[1], p[2]) / 255.0
    if a <= 0.004: return (255, 255, 255, 0)
    c = tuple(max(0, min(255, round((v - (1 - a) * 255) / a))) for v in p[:3])
    return c + (round(a * 255),)
for y in range(H):
    for x in range(W):
        p = px[x, y]
        rp[x, y] = unblend(p) if (bg[y][x] or rim[y][x]) else p
# centre on the art's weight (the clipboard is heavier than the pencil that sticks out), without cutting anything
bb = res.split()[3].point(lambda v: 255 if v > 8 else 0).getbbox()
sx = sy = sa = 0.0
for y in range(H):
    for x in range(W):
        a = rp[x, y][3]
        if a: sx += x * a; sy += y * a; sa += a
cx, cy = sx / sa + .5, sy / sa + .5
art = res.crop(bb)
aw, ah = art.size
side = max(W, aw + 8, ah + 8)
ox = round(side / 2 - (cx - bb[0])); oy = round(side / 2 - (cy - bb[1]))
ox = max(2, min(side - aw - 2, ox)); oy = max(2, min(side - ah - 2, oy))
canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
canvas.paste(art, (ox, oy))
print("art", aw, "x", ah, "bbox", bb, "weight centre", round(cx, 1), round(cy, 1), "canvas", side, "art at", ox, oy,
      "-> art box centre off by", round(ox + aw / 2 - side / 2, 1), round(oy + ah / 2 - side / 2, 1))
big = canvas if side == 192 else canvas.convert("RGBa").resize((192, 192), Image.LANCZOS).convert("RGBA")
small = canvas.convert("RGBa").resize((64, 64), Image.LANCZOS).convert("RGBA")
big.save(out + "/nav-exam-192.png", optimize=True); small.save(out + "/nav-exam-64.png", optimize=True)
# a look at both on the bar's two backgrounds
if not preview: sys.exit(0)
prev = Image.new("RGB", (4 * 230, 230), "white")
for i, (bgc, im2) in enumerate((((255, 255, 255), big), ((221, 244, 255), big), ((255, 255, 255), small.resize((192, 192), Image.NEAREST)), ((221, 244, 255), small.resize((192, 192), Image.NEAREST)))):
    t = Image.new("RGB", (230, 230), bgc); t.paste(im2, (19, 19), im2); prev.paste(t, (i * 230, 0))
prev.save(preview)
