#!/usr/bin/env python3
"""Обкладинки Project X у єдиному «постерному» стилі.

Фото беремо ЛИШЕ з джерел, ліцензія яких дозволяє переробку:
  image.commons = "File:....jpg"  — Wikimedia Commons (ліцензія перевіряється через API)
  image.page    = URL статті president.gov.ua / kmu.gov.ua / rada.gov.ua (CC BY 4.0), береться og:image
Усе інше (або будь-яка помилка) — власна ілюстрація image.art.

Результат: img/<id>.jpg (1200x675) та img/<id>.json з підписом.
  python3 tools/cover.py            усі новини без обкладинки
  python3 tools/cover.py --offline  без мережі: ілюстрації, фото позначаються як відкладені
"""
import glob, hashlib, html, io, json, os, random, re, sys, urllib.parse, urllib.request
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageOps

W, H = 1200, 675
UA = {"User-Agent": "ProjectXBot/1.0 (https://projectx.vision; news cover builder)"}
OFFICIAL = {"president.gov.ua", "kmu.gov.ua", "rada.gov.ua"}
FREE = re.compile(r"^(cc0|public domain|pd\b|cc[ -]by(-sa)?[ -]\d)", re.I)


def get(url, limit=30_000_000):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
        return r.read(limit)


def host_ok(url):
    u = urllib.parse.urlparse(url)
    h = (u.hostname or "").removeprefix("www.")
    return u.scheme == "https" and h in OFFICIAL


def plain(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s or ""))).strip()


def from_commons(title):
    q = urllib.parse.urlencode({
        "action": "query", "format": "json", "titles": title, "prop": "imageinfo",
        "iiprop": "url|extmetadata|mime", "iiurlwidth": 1600})
    pages = json.loads(get("https://commons.wikimedia.org/w/api.php?" + q))["query"]["pages"]
    info = next(iter(pages.values()))["imageinfo"][0]
    meta = info.get("extmetadata", {})
    lic = plain(meta.get("LicenseShortName", {}).get("value"))
    if not FREE.match(lic) or re.search(r"\b(nc|nd)\b", lic, re.I):
        raise ValueError(f"ліцензія не дозволяє переробку: {lic!r}")
    if info.get("mime") not in ("image/jpeg", "image/png"):
        raise ValueError("не JPEG/PNG")
    credit = {"kind": "photo", "author": plain(meta.get("Artist", {}).get("value"))[:80] or "Wikimedia Commons",
              "license": lic, "license_url": meta.get("LicenseUrl", {}).get("value", ""),
              "page": info["descriptionurl"]}
    return get(info.get("thumburl") or info["url"]), credit


def from_official(page):
    if not host_ok(page):
        raise ValueError("сайт не зі списку офіційних")
    doc = get(page, 3_000_000).decode("utf-8", "replace")
    m = (re.search(r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)', doc)
         or re.search(r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image', doc))
    if not m:
        raise ValueError("немає og:image")
    src = urllib.parse.urljoin(page, html.unescape(m.group(1)))
    if not host_ok(src):
        raise ValueError("фото лежить на сторонньому сайті")
    host = urllib.parse.urlparse(page).hostname.removeprefix("www.")
    return get(src), {"kind": "photo", "author": host, "license": "CC BY 4.0",
                      "license_url": "https://creativecommons.org/licenses/by/4.0/", "page": page}


def poster_filter(data):
    """Фото -> мальований постер: згладжування, великі плями кольору, контур."""
    im = Image.open(io.BytesIO(data)).convert("RGB")
    s = max(W / im.width, H / im.height)
    if s > 1.8:
        raise ValueError("фото замале")
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x, y = (im.width - W) // 2, (im.height - H) // 3
    a = cv2.cvtColor(np.array(im.crop((x, y, x + W, y + H))), cv2.COLOR_RGB2BGR)
    smooth = a
    for _ in range(3):
        smooth = cv2.bilateralFilter(smooth, 9, 60, 9)
    hsv = cv2.cvtColor(smooth, cv2.COLOR_BGR2HSV).astype(np.float32)
    v = cv2.createCLAHE(2.0, (8, 8)).apply(hsv[:, :, 2].astype(np.uint8)).astype(np.float32)
    step = 255 / 7
    hsv[:, :, 2] = np.clip((np.round(v / step) * step) * 0.65 + v * 0.35, 0, 255)
    hsv[:, :, 1] = np.clip(hsv[:, :, 1] * 1.35 + 8, 0, 255)
    col = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR).astype(np.float32)
    # теплі світла, холодні тіні
    lum = (col.mean(axis=2, keepdims=True) / 255.0)
    col += lum * np.array([-14, 4, 20], np.float32) + (1 - lum) * np.array([26, -4, 10], np.float32)
    gray = cv2.medianBlur(cv2.cvtColor(smooth, cv2.COLOR_BGR2GRAY), 5)
    edges = cv2.Canny(gray, 60, 140)
    edges = cv2.GaussianBlur(cv2.dilate(edges, np.ones((2, 2), np.uint8)), (3, 3), 0) / 255.0
    col = np.clip(col, 0, 255) * (1 - 0.82 * edges[:, :, None])
    return Image.fromarray(cv2.cvtColor(col.astype(np.uint8), cv2.COLOR_BGR2RGB))


# ---------- власні ілюстрації ----------
SKY = {"tech": ((35, 20, 85), (30, 190, 200)), "ai": ((45, 12, 80), (225, 70, 170)),
       "business": ((20, 60, 90), (245, 180, 70)), "politics": ((50, 25, 80), (250, 130, 90)),
       "war": ((30, 25, 45), (215, 85, 55)), "society": ((60, 35, 110), (255, 150, 120))}
INK, CREAM, SUN = (20, 14, 30), (255, 238, 205), (255, 205, 90)


def motif(d, name, rnd):
    """Центральний предмет; координати для полотна 2400x1350."""
    def poly(p, fill=CREAM):
        d.polygon(p, fill=fill); d.line(p + [p[0]], fill=INK, width=14, joint="curve")

    def box(b, fill=CREAM, r=20):
        d.rounded_rectangle(b, r, fill=fill, outline=INK, width=14)

    def oval(b, fill=CREAM):
        d.ellipse(b, fill=fill, outline=INK, width=14)

    def line(p, fill=INK, w=14):
        d.line(p, fill=fill, width=w, joint="curve")

    if name == "chip":
        for i in range(6):
            t = 940 + i * 100
            for b in ((t, 330, t + 36, 440), (t, 960, t + 36, 1070), (790, 500 + i * 75, 900, 536 + i * 75), (1500, 500 + i * 75, 1610, 536 + i * 75)):
                box(b, SUN, 8)
        box((880, 420, 1520, 980), INK, 50); box((1000, 530, 1400, 870), (60, 200, 200), 30)
        for k in range(3):
            line([(1060, 620 + k * 80), (1340, 620 + k * 80)], CREAM, 22)
    elif name == "robot":
        line([(1200, 380), (1200, 290)]); oval((1165, 240, 1235, 310), SUN)
        box((920, 370, 1480, 850), CREAM, 130); box((990, 470, 1410, 660), INK, 90)
        oval((1050, 515, 1150, 615), (60, 220, 210)); oval((1250, 515, 1350, 615), (60, 220, 210))
        for k in range(5):
            box((1070 + k * 55, 720, 1110 + k * 55, 790), INK, 8)
        box((850, 520, 920, 700), SUN); box((1480, 520, 1550, 700), SUN)
        poly([(960, 870), (1440, 870), (1600, 1350), (800, 1350)], (90, 80, 140))
    elif name == "chart":
        for k, hh in enumerate((230, 380, 330, 520, 690)):
            box((760 + k * 190, 1100 - hh, 900 + k * 190, 1100), SUN if k == 4 else CREAM, 14)
        line([(760, 760), (980, 600), (1150, 660), (1350, 450), (1640, 270)], (255, 90, 110), 34)
        poly([(1680, 230), (1540, 250), (1650, 370)], (255, 90, 110))
    elif name == "capitol":
        oval((1000, 330, 1400, 730)); box((960, 530, 1440, 650))
        line([(1200, 330), (1200, 180)]); poly([(1208, 185), (1360, 225), (1208, 270)], (255, 90, 110))
        box((760, 640, 1640, 720))
        for k in range(7):
            box((800 + k * 125, 720, 870 + k * 125, 1010), CREAM, 8)
        box((730, 1010, 1670, 1090)); box((670, 1090, 1730, 1170))
    elif name == "shield":
        poly([(1200, 270), (1560, 390), (1520, 780), (1200, 1090), (880, 780), (840, 390)])
        poly([(1200, 360), (1470, 455), (1440, 750), (1200, 980), (960, 750), (930, 455)], (70, 90, 160))
        line([(1060, 660), (1170, 770), (1370, 540)], SUN, 56)
    elif name == "drone":
        for x, y in ((760, 420), (1640, 420)):
            line([(1200, 650), (x, y + 70)], INK, 60); box((x - 40, y + 20, x + 40, y + 120), INK)
            oval((x - 220, y - 25, x + 220, y + 35), CREAM)
        box((980, 560, 1420, 780), CREAM, 90); oval((1130, 720, 1270, 860), INK); oval((1170, 760, 1230, 820), (60, 220, 210))
    elif name == "globe":
        oval((840, 300, 1560, 1020), (60, 170, 190))
        for off in (130, 260):
            d.ellipse((840 + off, 300, 1560 - off, 1020), outline=CREAM, width=12)
        for y in (460, 660, 860):
            dx = int((360**2 - (y - 660)**2) ** .5)
            line([(1200 - dx, y), (1200 + dx, y)], CREAM, 12)
        d.arc((700, 480, 1700, 840), 15, 345, fill=SUN, width=30)
    elif name == "energy":
        poly([(1300, 230), (900, 760), (1150, 760), (1060, 1130), (1500, 560), (1240, 560), (1420, 230)], SUN)
    elif name == "phone":
        box((940, 260, 1460, 1180), INK, 90); box((975, 330, 1425, 1080), (60, 200, 200), 30)
        for k, c in enumerate((CREAM, SUN, CREAM, (255, 130, 140))):
            box((1010, 380 + k * 170, 1390, 510 + k * 170), c, 30)
    elif name == "people":
        for x, s, c in ((880, .85, (70, 90, 160)), (1520, .85, (200, 80, 120)), (1200, 1.1, CREAM)):
            oval((x - 120 * s, 700 - 330 * s, x + 120 * s, 700 - 90 * s), c)
            box((x - 220 * s, 700 - 60 * s, x + 220 * s, 1300), c, int(160 * s))
    elif name == "court":
        line([(1200, 330), (1200, 1050)], CREAM, 46); line([(820, 450), (1580, 450)], CREAM, 40); oval((1155, 285, 1245, 375), SUN)
        for x in (820, 1580):
            line([(x, 450), (x - 160, 740)], CREAM, 12); line([(x, 450), (x + 160, 740)], CREAM, 12)
            d.chord((x - 190, 610, x + 190, 870), 0, 180, fill=SUN, outline=INK, width=14)
        box((990, 1040, 1410, 1130))
    elif name == "train":
        line([(640, 1120), (1760, 1120)], CREAM, 24)
        box((780, 560, 1620, 990), (70, 90, 160), 80); box((1340, 430, 1560, 580), CREAM)
        for k in range(3):
            box((860 + k * 170, 640, 990 + k * 170, 780), (60, 200, 200), 20)
        box((780, 850, 1620, 920), SUN, 8)
        for x in (900, 1080, 1320, 1500):
            oval((x - 70, 970, x + 70, 1110), INK); oval((x - 24, 1016, x + 24, 1064), CREAM)
    # "city" — лише пейзаж


def art(story):
    seed = int(hashlib.sha1(story["id"].encode()).hexdigest()[:8], 16)
    rnd = random.Random(seed)
    top, low = SKY.get(story.get("cat"), SKY["society"])
    w, h = W * 2, H * 2
    t = np.linspace(0, 1, h)[:, None, None]
    grad = np.array(top) * (1 - t) + np.array(low) * t
    im = Image.fromarray(np.repeat(grad, w, axis=1).astype(np.uint8))
    d = ImageDraw.Draw(im)
    for k in range(14):  # промені
        a = k * np.pi / 13
        p = [(w / 2, 900), (w / 2 + 2600 * np.cos(a - .05), 900 - 2600 * np.sin(a - .05)),
             (w / 2 + 2600 * np.cos(a + .05), 900 - 2600 * np.sin(a + .05))]
        over = Image.new("L", im.size, 0)
        ImageDraw.Draw(over).polygon(p, fill=26)
        im.paste(SUN, (0, 0), over)
    d = ImageDraw.Draw(im)
    sx = rnd.randint(850, 1550)
    d.ellipse((sx - 430, 330, sx + 430, 1190), fill=SUN)
    for k in range(6):
        y = 700 + k * 80
        d.rectangle((sx - 440, y, sx + 440, y + 10 + k * 6), fill=tuple(grad[min(y, h - 1), 0].astype(int)))
    x = -40
    while x < w:  # місто
        bw, bh = rnd.randint(90, 220), rnd.randint(120, 430)
        d.rectangle((x, h - bh, x + bw, h), fill=INK)
        for wy in range(h - bh + 30, h - 30, 60):
            for wx in range(x + 22, x + bw - 30, 55):
                if rnd.random() < .28:
                    d.rectangle((wx, wy, wx + 20, wy + 26), fill=SUN)
        x += bw + rnd.randint(4, 30)
    for px, ph in ((170, 760), (380, 560), (2220, 700)):  # пальми
        lean = 60 if px < w / 2 else -60
        d.line([(px, h), (px + lean / 2, h - ph / 2), (px + lean, h - ph)], fill=INK, width=38, joint="curve")
        cx, cy = px + lean, h - ph
        for dx, dy in ((-260, 40), (-210, -90), (-60, -170), (110, -150), (240, -50), (240, 90)):
            d.polygon([(cx, cy), (cx + dx * .55, cy + dy - 40), (cx + dx, cy + dy + 60), (cx + dx * .5, cy + dy + 15)], fill=INK)
    motif(d, story.get("image", {}).get("art", "city"), rnd)
    return im.resize((W, H), Image.LANCZOS)


def build_one(story, offline):
    spec = story.get("image") or {}
    wants_photo = spec.get("commons") or spec.get("page")
    im = credit = None
    if wants_photo and offline:  # тимчасова ілюстрація, фото візьмуть GitHub Actions
        im, credit = art(story), {"kind": "art", "pending": True}
    elif wants_photo:
        try:
            data, credit = from_commons(spec["commons"]) if spec.get("commons") else from_official(spec["page"])
            im = poster_filter(data)
        except Exception as e:  # будь-яка проблема з фото — малюємо самі
            print(f"{story['id']}: фото не взято ({e}), ілюстрація", file=sys.stderr)
            im = None
    if im is None:
        im, credit = art(story), {"kind": "art"}
    os.makedirs("img", exist_ok=True)
    im.save(f"img/{story['id']}.jpg", quality=84, optimize=True, progressive=True)
    with open(f"img/{story['id']}.json", "w", encoding="utf-8") as f:
        json.dump(credit, f, ensure_ascii=False)
    return True


def ingest():
    """Обкладинки, згенеровані ШІ в Canva: tools/covers-inbox.json {id новини: URL експорту}."""
    inbox = "tools/covers-inbox.json"
    if not os.path.exists(inbox):
        return
    with open(inbox, encoding="utf-8") as f:
        todo = json.load(f)
    for i, url in list(todo.items()):
        try:
            if not re.fullmatch(r"\d{4}-\d\d-\d\d-[a-z0-9-]+", i):
                raise ValueError("поганий id")
            u = urllib.parse.urlparse(url)
            if u.scheme != "https" or u.hostname != "export-download.canva.com":
                raise ValueError("дозволено лише експорт Canva")
            with urllib.request.urlopen(url, timeout=60) as r:
                data = r.read(15_000_000)
            im = ImageOps.fit(Image.open(io.BytesIO(data)).convert("RGB"), (1200, 675), Image.LANCZOS)
            try:
                with open(f"img/{i}.json", encoding="utf-8") as f:
                    old = json.load(f)
            except FileNotFoundError:
                old = {}
            base = old if old.get("kind") == "photo" else old.get("base")
            im.save(f"img/{i}.jpg", quality=84, optimize=True, progressive=True)
            with open(f"img/{i}.json", "w", encoding="utf-8") as f:
                json.dump({"kind": "ai", **({"base": base} if base else {})}, f, ensure_ascii=False)
            del todo[i]
        except Exception as e:  # лишаємо в черзі, щоб було видно, що не вийшло
            print(f"::warning::{i}: обкладинку з Canva не взято ({type(e).__name__}: {e})", file=sys.stderr)
    if todo:
        with open(inbox, "w", encoding="utf-8") as f:
            json.dump(todo, f, indent=1)
    else:
        os.remove(inbox)


def pending(i):
    try:
        with open(f"img/{i}.json", encoding="utf-8") as f:
            return json.load(f).get("pending", False)
    except FileNotFoundError:
        return False


if __name__ == "__main__":
    offline, n = "--offline" in sys.argv, 0
    for path in sorted(glob.glob("data/*.json")):
        for s in json.load(open(path, encoding="utf-8"))["stories"]:
            if not os.path.exists(f"img/{s['id']}.jpg") or (not offline and pending(s["id"])):
                n += build_one(s, offline)
    print(f"обкладинок створено: {n}")
    if not offline:
        ingest()
