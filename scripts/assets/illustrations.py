"""Draws the app's own cover, banner and thumbnail pictures. Needs Pillow: python scripts/assets/illustrations.py"""
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[2] / "assets" / "images" / "scenes"
W, H, S = 1280, 720, 2


def rgb(value):
    return tuple(int(value[i : i + 2], 16) for i in (1, 3, 5))


def mix(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def sky(top, bottom, w=W, h=H):
    strip = Image.new("RGB", (1, h * S))
    for y in range(h * S):
        strip.putpixel((0, y), mix(rgb(top), rgb(bottom), y / (h * S)))
    return strip.resize((w * S, h * S))


def ridge(draw, seed, base, height, color, w=W, h=H, rough=1.0):
    rand = random.Random(seed)
    waves = [(rand.uniform(0.6, 1.4) * k, rand.uniform(0, 6.28), 1 / k) for k in (1, 2, 3.7, 7 * rough)]
    total = sum(item[2] for item in waves)
    points = [(0, h * S)]
    for x in range(0, w * S + 8, 8):
        t = x / (w * S) * 6.28
        y = sum(math.sin(t * f + p) * a for f, p, a in waves) / total
        points.append((x, (base - y * height) * S))
    points.append((w * S, h * S))
    draw.polygon(points, fill=color)


def disc(draw, x, y, r, color):
    draw.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=color)


def poly(draw, points, color):
    draw.polygon([(x * S, y * S) for x, y in points], fill=color)


def box(draw, x0, y0, x1, y1, color, r=0):
    draw.rounded_rectangle([x0 * S, y0 * S, x1 * S, y1 * S], radius=r * S, fill=color)


def pine(draw, x, y, size, color):
    for i in range(3):
        top = y - size + i * size * 0.26
        half = size * (0.18 + i * 0.08)
        poly(draw, [(x, top), (x - half, top + size * 0.42), (x + half, top + size * 0.42)], color)


def palm(draw, x, y, size, color):
    draw.line([(x * S, y * S), ((x + size * 0.12) * S, (y - size) * S)], fill=color, width=int(size * 0.06 * S))
    cx, cy = x + size * 0.12, y - size
    for angle in (-170, -140, -100, -60, -25, 5):
        a = math.radians(angle)
        tip = (cx + math.cos(a) * size * 0.5, cy + math.sin(a) * size * 0.3 + size * 0.14)
        mid = (cx + math.cos(a) * size * 0.3, cy + math.sin(a) * size * 0.4 - size * 0.02)
        poly(draw, [(cx, cy), mid, tip, (cx + math.cos(a) * size * 0.2, cy + size * 0.05)], color)


def save(image, name, w=W, h=H, quality=74):
    OUT.mkdir(parents=True, exist_ok=True)
    image = image.resize((w, h), Image.LANCZOS)
    image.save(OUT / f"{name}.webp", quality=quality, method=6)


def hills():
    im = sky("#B9CFCB", "#F1E9DA")
    d = ImageDraw.Draw(im)
    disc(d, 930, 210, 58, "#F7EFDC")
    for i, (base, height, color) in enumerate([(330, 80, "#A9C2BA"), (410, 80, "#86A99E"), (490, 70, "#5F8C7E"), (580, 60, "#3F6F61")]):
        ridge(d, 11 + i, base, height, color)
    rand = random.Random(3)
    for _ in range(46):
        x = rand.uniform(0, W)
        pine(d, x, rand.uniform(640, 730), rand.uniform(50, 110), "#2C5549")
    save(im, "hills")


def sea():
    im = sky("#AFC9D3", "#F3E7D6")
    d = ImageDraw.Draw(im)
    disc(d, 880, 270, 54, "#F9EFD9")
    ridge(d, 5, 345, 40, "#93B3BB")
    poly(d, [(760, 380), (800, 250), (850, 215), (905, 290), (930, 380)], "#7FA2A9")
    poly(d, [(960, 380), (990, 300), (1030, 275), (1070, 330), (1090, 380)], "#6E949C")
    box(d, 0, 378, W, H, "#7FA9B5")
    for i in range(26):
        y = 392 + i * 9
        x = (i * 317) % W
        box(d, x, y, x + 90 + i * 5, y + 2.4, "#A6C6CD", 1)
    poly(d, [(0, 600), (320, 560), (700, 610), (1280, 560), (1280, 720), (0, 720)], "#E3D3B8")
    poly(d, [(0, 640), (420, 610), (820, 650), (1280, 610), (1280, 720), (0, 720)], "#D3C0A2")
    poly(d, [(560, 452), (660, 452), (640, 474), (580, 474)], "#4C6B72")
    poly(d, [(610, 448), (610, 372), (658, 446)], "#F4EEE2")
    palm(d, 1080, 660, 240, "#3D6159")
    palm(d, 1165, 670, 180, "#4A7168")
    save(im, "sea")


def town():
    im = sky("#D6C3BE", "#F4E4CF")
    d = ImageDraw.Draw(im)
    ridge(d, 9, 330, 50, "#C2AEAA")
    rand = random.Random(8)
    x = -20
    while x < W:
        w = rand.uniform(110, 180)
        top = rand.uniform(330, 400)
        wall = rand.choice(["#D9B98A", "#E0C79C", "#C9A67C", "#D2B391"])
        box(d, x, top, x + w, 580, wall)
        poly(d, [(x - 14, top + 6), (x + 14, top - 40), (x + w - 14, top - 40), (x + w + 14, top + 6)], "#8C5F54")
        for k in range(2):
            wx = x + w * (0.2 + 0.42 * k)
            box(d, wx, top + 34, wx + w * 0.2, top + 84, "#6B7E72", 3)
        box(d, x + w * 0.38, 500, x + w * 0.62, 580, "#6A4A42", 3)
        x += w + 6
    box(d, 0, 578, W, H, "#8FA8A4")
    for i in range(18):
        px = (i * 211) % W
        box(d, px, 596 + i * 6, px + 120, 599 + i * 6, "#B3C5C0", 1)
    for i in range(12):
        lx, ly = 40 + i * 108, 300 + 26 * math.sin(i * 1.1)
        d.line([(lx * S, (ly - 40) * S), (lx * S, ly * S)], fill="#7A5B54", width=3)
        d.ellipse([(lx - 13) * S, (ly - 4) * S, (lx + 13) * S, (ly + 20) * S], fill=["#C98A6B", "#D9B06C", "#A97585"][i % 3])
    save(im, "town")


def terraces():
    im = sky("#BFD1C6", "#F2EAD3")
    d = ImageDraw.Draw(im)
    ridge(d, 21, 280, 70, "#A7BFB2")
    ridge(d, 22, 350, 60, "#87A892")
    shades = ["#7C9F74", "#94B07E", "#A9BE86", "#8BA873", "#6E9168", "#87A46F", "#5D8159", "#4C704E"]
    for i, color in enumerate(shades):
        ridge(d, 40, 400 + i * 42, 46 - i * 2, color, rough=0.2)
        ridge(d, 40, 408 + i * 42, 46 - i * 2, mix(rgb(color), (255, 255, 240), 0.18), rough=0.2)
    box(d, 880, 408, 940, 446, "#B08D66")
    poly(d, [(866, 412), (910, 376), (954, 412)], "#6F5547")
    save(im, "terraces")


def lake():
    im = sky("#C9CEDB", "#F1E1DC")
    d = ImageDraw.Draw(im)
    disc(d, 400, 230, 46, "#F8ECDD")
    ridge(d, 31, 330, 90, "#A8B0C4")
    ridge(d, 32, 390, 60, "#7F8DA6")
    box(d, 0, 430, W, H, "#A9B5C8")
    for i in range(24):
        x = (i * 271) % W
        box(d, x, 446 + i * 10, x + 110, 449 + i * 10, "#C7CEDB", 1)
    ridge(d, 33, 660, 30, "#4F6A66")
    rand = random.Random(5)
    for _ in range(14):
        pine(d, rand.uniform(820, 1270), rand.uniform(650, 720), rand.uniform(90, 200), "#38544F")
    save(im, "lake")


def road():
    im = sky("#C6D3D6", "#F4E6D3")
    d = ImageDraw.Draw(im)
    disc(d, 760, 280, 50, "#FAF0DB")
    ridge(d, 51, 340, 70, "#A3B7B5")
    ridge(d, 52, 410, 40, "#7F9C94")
    box(d, 0, 430, W, H, "#8FA585")
    ridge(d, 53, 470, 26, "#7C9573")
    poly(d, [(470, 720), (735, 452), (755, 452), (960, 720)], "#6B7473")
    for i in range(7):
        t = i / 7
        y0, y1 = 456 + (t**1.7) * 264, 456 + ((t + 0.07) ** 1.7) * 264
        cx0, cx1 = 745 - (y0 - 452) * 0.112, 745 - (y1 - 452) * 0.112
        w0, w1 = 1 + t * 5, 1.4 + t * 6
        poly(d, [(cx0 - w0, y0), (cx0 + w0, y0), (cx1 + w1, y1), (cx1 - w1, y1)], "#EDE6D6")
    for x, y, size in [(180, 640, 170), (300, 590, 120), (1090, 640, 190), (1000, 560, 90), (60, 560, 110), (1220, 580, 120)]:
        pine(d, x, y, size, "#47695B")
    save(im, "road")


def night():
    im = sky("#26343F", "#6F7F86")
    d = ImageDraw.Draw(im)
    rand = random.Random(2)
    for _ in range(120):
        disc(d, rand.uniform(0, W), rand.uniform(0, 330), rand.uniform(0.7, 2), "#D8DDDA")
    disc(d, 960, 150, 44, "#EFE6CF")
    disc(d, 942, 140, 40, "#34444F")
    ridge(d, 61, 380, 90, "#4B5E66")
    ridge(d, 62, 470, 60, "#364A50")
    ridge(d, 63, 580, 40, "#24383B")
    glow = Image.new("RGB", im.size, (0, 0, 0))
    ImageDraw.Draw(glow).ellipse([600 * S, 470 * S, 860 * S, 690 * S], fill=(120, 92, 46))
    im = Image.blend(im, Image.composite(glow, im, glow.convert("L").filter(ImageFilter.GaussianBlur(90))), 0.6)
    d = ImageDraw.Draw(im)
    poly(d, [(640, 640), (730, 510), (820, 640)], "#C9A568")
    poly(d, [(705, 640), (730, 560), (755, 640)], "#5E4C38")
    for x, size in [(90, 260), (210, 190), (1010, 210), (1130, 290), (1240, 200)]:
        pine(d, x, 700, size, "#182A2C")
    save(im, "night")


def thumb(name, top, bottom, draw_subject):
    im = sky(top, bottom, 240, 240)
    draw_subject(ImageDraw.Draw(im))
    save(im, name, 240, 240, 78)


def visit(d):
    ridge(d, 4, 150, 26, "#9DB8AE", 240, 240)
    box(d, 62, 120, 76, 206, "#8A5F54")
    box(d, 164, 120, 178, 206, "#8A5F54")
    poly(d, [(36, 124), (58, 96), (182, 96), (204, 124), (188, 120), (52, 120)], "#6E4840")
    poly(d, [(70, 94), (86, 70), (154, 70), (170, 94)], "#7D544A")
    box(d, 84, 132, 156, 146, "#C9A67C", 2)
    box(d, 0, 204, 240, 240, "#7F9C8D")


def meal(d):
    d.ellipse([76, 330, 404, 420], fill="#B9A48C")
    d.pieslice([90, 150, 390, 410], 0, 180, fill="#6E8F88")
    d.ellipse([90, 240, 390, 320], fill="#F0E4CC")
    d.ellipse([110, 252, 370, 310], fill="#D9B06C")
    d.ellipse([160, 262, 220, 292], fill="#8FA873")
    d.ellipse([240, 268, 310, 300], fill="#B9785F")
    d.line([(250, 270), (420, 90)], fill="#6E4840", width=9)
    d.line([(275, 275), (446, 110)], fill="#6E4840", width=9)
    for x in (170, 230):
        d.arc([x, 110, x + 40, 170], 90, 270, fill="#F7F0E2", width=7)
        d.arc([x, 170, x + 40, 230], 270, 90, fill="#F7F0E2", width=7)


def rest(d):
    box(d, 0, 178, 240, 240, "#A98F75")
    box(d, 64, 96, 156, 182, "#F2EADA", 14)
    d.arc([286, 216, 366, 316], 270, 90, fill="#F2EADA", width=16)
    box(d, 74, 104, 146, 116, "#7A5847", 5)
    for x in (180, 230, 280):
        d.arc([x - 16, 90, x + 16, 130], 90, 270, fill="#FBF6EA", width=6)
        d.arc([x - 16, 130, x + 16, 170], 270, 90, fill="#FBF6EA", width=6)


def lodging(d):
    disc(d, 176, 58, 22, "#EFE6CF")
    disc(d, 167, 53, 20, "#4A5C67")
    box(d, 30, 100, 44, 200, "#7D5F50", 4)
    box(d, 30, 150, 212, 186, "#D9CFC0", 8)
    box(d, 96, 138, 212, 180, "#7F97A3", 10)
    box(d, 50, 132, 92, 156, "#F2EADA", 8)
    box(d, 200, 160, 212, 200, "#7D5F50", 3)
    box(d, 0, 198, 240, 240, "#37474F")


def drive(d):
    ridge(d, 6, 120, 24, "#93AEA8", 240, 240)
    box(d, 0, 138, 240, 240, "#8FA585")
    poly(d, [(50, 240), (114, 136), (126, 136), (190, 240)], "#69736F")
    for y, w, h in [(146, 1.5, 10), (166, 2.5, 16), (194, 4, 26)]:
        box(d, 120 - w, y, 120 + w, y + h, "#EDE6D6", 1)


if __name__ == "__main__":
    for scene in (hills, sea, town, terraces, lake, road, night):
        scene()
    thumb("kind-visit", "#C9D9D3", "#F1E7D4", visit)
    thumb("kind-meal", "#E9DCC8", "#DCC9AE", meal)
    thumb("kind-rest", "#CBD8D0", "#E9DFCB", rest)
    thumb("kind-lodging", "#3D4F5A", "#6B7C86", lodging)
    thumb("kind-drive", "#C6D6D8", "#F2E6D2", drive)
    for file in sorted(OUT.glob("*.webp")):
        print(file.name, file.stat().st_size)
