#!/usr/bin/env python3
"""Статичний сайт Project X з data/*.json. Запуск з кореня репозиторію."""
import datetime as dt, glob, hashlib, html, json, os, shutil
from urllib.parse import quote

SITE = "https://projectx.vision"
CATS = {"tech": "Технології", "business": "Бізнес", "ai": "Штучний інтелект",
        "politics": "Політика", "war": "Війна", "society": "Суспільство"}
LEVELS = {"confirmed": ("Підтверджено", "Є першоджерело і щонайменше два незалежні підтвердження.", 3),
          "partial": ("Частково підтверджено", "Основне підтверджується, але частину деталей перевірити не вдалося.", 2),
          "claim": ("Заява однієї сторони", "Незалежних підтверджень поки немає. Сприймайте як заяву, а не як факт.", 1)}
MONTHS = "січня лютого березня квітня травня червня липня серпня вересня жовтня листопада грудня".split()
e = lambda s: html.escape(str(s), quote=True)
CSS_V = hashlib.sha1(open("static/style.css", "rb").read()).hexdigest()[:8]


def when(iso):
    d = dt.datetime.fromisoformat(iso)
    return f"{d.day} {MONTHS[d.month - 1]}, {d:%H:%M}"


def write(path, text):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


stories = sorted((s for p in glob.glob("data/*.json") for s in json.load(open(p, encoding="utf-8"))["stories"]),
                 key=lambda s: dt.datetime.fromisoformat(s["time"]), reverse=True)


def ld_json(obj):
    return f'\n<script type="application/ld+json">{json.dumps(obj, ensure_ascii=False).replace("<", chr(92) + "u003c")}</script>'


ORG = {"@type": "Organization", "name": "Project X", "url": f"{SITE}/",
       "logo": {"@type": "ImageObject", "url": f"{SITE}/logo.png"}}
# картинка для поширення головної та службових сторінок (1200x630)
OG_V = hashlib.sha1(open("og.jpg", "rb").read()).hexdigest()[:8]


def page(path, title, desc, body, image=None, active="", head=""):
    url = f"{SITE}/{path}"
    height = 675 if image else 630
    image = image or f"{SITE}/og.jpg?v={OG_V}"
    kind = "article" if path.startswith("n/") else "website"
    robots = "" if "noindex" in head else '<meta name="robots" content="index,follow,max-image-preview:large">'
    nav = "".join(f'<a href="/c/{k}/"{" class=on" if k == active else ""}>{v}</a>' for k, v in CATS.items())
    return f"""<!doctype html>
<html lang="uk"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title><meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:site_name" content="Project X"><meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{url}">
<meta property="og:type" content="{kind}"><meta property="og:locale" content="uk_UA">
<meta property="og:image" content="{image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="{height}">
<meta name="twitter:card" content="summary_large_image">
{robots}
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="alternate" type="application/rss+xml" title="Project X" href="/rss.xml">
<link rel="stylesheet" href="/assets/fonts/fonts.css"><link rel="stylesheet" href="/static/style.css?v={CSS_V}">{head}
</head><body{' class="story-page"' if path.startswith("n/") else ""}>
<header><div class="wrap top"><div class="brand"><a class="logo" href="/">PROJECT X</a><span class="tag">новини з перевіркою фактів</span></div>
<nav aria-label="Рубрики">{nav}</nav></div></header>
<main class="wrap">
{body}
</main>
<footer><div class="wrap"><p>Project X. Тексти готує штучний інтелект за відкритими джерелами, під кожною новиною є посилання на них.</p>
<p><a href="/about/">Як ми перевіряємо</a> · <a href="/rss.xml">RSS</a></p></div></footer>
</body></html>
"""


def card(s, big=False):
    name, _, lv = LEVELS[s["check"]["level"]]
    return f"""<a class="card{' big' if big else ''}" href="/n/{s['id']}/">
<img src="/img/{s['id']}.jpg" alt="" width="1200" height="675" loading="{'eager' if big else 'lazy'}">
<div class="txt"><span class="meta"><em class="c-{s['cat']}">{CATS[s['cat']]}</em> {when(s['time'])}</span>
<h2>{e(s['title'])}</h2>{f"<p>{e(s['lead'])}</p>" if big else ''}
<span class="badge l{lv}">{name}</span></div></a>"""


def share(url, title):
    u, t = quote(url, safe=""), quote(title, safe="")
    links = [("Telegram", f"https://t.me/share/url?url={u}&text={t}"),
             ("Viber", f"viber://forward?text={t}%20{u}"),
             ("Facebook", f"https://www.facebook.com/sharer/sharer.php?u={u}"),
             ("X", f"https://twitter.com/intent/tweet?url={u}&text={t}")]
    a = "".join(f'<a href="{e(h)}" target="_blank" rel="noopener nofollow">{n}</a>' for n, h in links)
    return (f'<div class="share" data-url="{e(url)}" data-title="{e(title)}"><span>Поділитись</span>{a}'
            '<button type="button" data-copy>Копіювати посилання</button><button type="button" data-native hidden>Ще…</button></div>')


def side(s):
    return (f'<a class="side" href="/n/{s["id"]}/"><img src="/img/{s["id"]}.jpg" alt="" width="1200" height="675" loading="lazy">'
            f'<span><b>{e(s["title"])}</b><time datetime="{s["time"]}">{when(s["time"])}</time></span></a>')


def listing(items, empty="Тут поки порожньо."):
    if not items:
        return f'<p class="empty">{empty}</p>'
    return card(items[0], True) + '<div class="grid">' + "".join(card(s) for s in items[1:]) + "</div>"


for d in ("n", "c"):
    shutil.rmtree(d, ignore_errors=True)

write("index.html", page("", "Project X — новини з перевіркою фактів",
      "Короткі новини про технології, бізнес, ШІ, політику, війну й суспільство з перевіркою фактів і першоджерелом.",
      "<h1 class=sr>Новини України та світу з перевіркою фактів</h1>" + listing(stories[:31]),
      head=ld_json({"@context": "https://schema.org", "@graph": [ORG, {"@type": "WebSite", "name": "Project X",
                    "url": f"{SITE}/", "inLanguage": "uk"}]})))
for k, v in CATS.items():
    write(f"c/{k}/index.html", page(f"c/{k}/", f"{v} — Project X", f"Новини рубрики «{v}» з перевіркою фактів.",
          f"<h1 class=rubric>{v}</h1>" + listing([s for s in stories if s["cat"] == k][:31]), active=k))

for s in stories:
    c, i = s["check"], s["id"]
    name, note, lv = LEVELS[c["level"]]
    try:
        cr = json.load(open(f"img/{i}.json", encoding="utf-8"))
    except FileNotFoundError:
        cr = {"kind": "art"}
    if cr["kind"] == "ai":
        caption = "Ілюстрація, створена ШІ."
        if b := cr.get("base"):
            lic = f'<a href="{e(b["license_url"])}" rel="nofollow">{e(b["license"])}</a>' if b.get("license_url") else e(b["license"])
            caption += (f' На основі фото: <a href="{e(b["page"])}" rel="nofollow">{e(b["author"])}</a>, {lic}, зображення змінено'
                        + (", поширюється під тією ж ліцензією." if "SA" in b["license"] else "."))
    elif cr["kind"] == "photo":
        lic = f'<a href="{e(cr["license_url"])}" rel="nofollow">{e(cr["license"])}</a>' if cr.get("license_url") else e(cr["license"])
        caption = f'Фото: <a href="{e(cr["page"])}" rel="nofollow">{e(cr["author"])}</a>, {lic}. Змінено художнім фільтром{", поширюється під тією ж ліцензією" if "SA" in cr["license"] else ""}.'
    else:
        caption = "Ілюстрація Project X."
    link = lambda l: f'<a href="{e(l["url"])}" target="_blank" rel="noopener nofollow">{e(l["name"])}</a>'
    others = "".join(f"<li>{link(l)}</li>" for l in c.get("sources", []))
    rest = [x for x in stories if x["id"] != i]
    same = [x for x in rest if x["cat"] == s["cat"]][:3]
    related = same + [x for x in rest if x not in same][:6 - len(same)]
    buttons = share(f"{SITE}/n/{i}/", s["title"])
    body = f"""<div class="story"><article>
<span class="meta"><em class="c-{s['cat']}">{CATS[s['cat']]}</em> {when(s['time'])}</span>
<h1>{e(s['title'])}</h1><p class="lead">{e(s['lead'])}</p>
{buttons}
<figure><img src="/img/{i}.jpg" alt="{e(s['title'])}" width="1200" height="675"><figcaption>{caption}</figcaption></figure>
{''.join(f'<p>{e(p)}</p>' for p in s['body'])}
{buttons}
<section class="check l{lv}"><h3>Факт-чек</h3>
<div class="meter"><i></i><i></i><i></i></div><p class="level"><strong>{name}.</strong> {note}</p>
<dl><dt>Першоджерело</dt><dd>{link(c['primary'])}</dd>
<dt>Що підтверджено</dt><dd>{e(c['confirmed'])}</dd>
<dt>Що лишається відкритим</dt><dd>{e(c['open'])}</dd>
{f'<dt>Де ще звіряли</dt><dd><ul>{others}</ul></dd>' if others else ''}</dl>
<p class="small">Перевірено {when(s['time'])} (за Києвом), автоматично, за допомогою ШІ. <a href="/about/">Як ми перевіряємо</a></p></section>
</article>
<aside><h3>Читайте також</h3>{''.join(side(x) for x in related)}</aside></div>
<script src="/static/share.js" defer></script>"""
    ld = {"@context": "https://schema.org", "@type": "NewsArticle", "headline": s["title"], "description": s["lead"],
          "datePublished": s["time"], "image": [f"{SITE}/img/{i}.jpg"], "inLanguage": "uk",
          "dateModified": s["time"], "mainEntityOfPage": f"{SITE}/n/{i}/", "articleSection": CATS[s["cat"]],
          "author": ORG, "publisher": ORG,
          "citation": [c["primary"]["url"]] + [l["url"] for l in c.get("sources", [])]}
    crumbs = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": n, "name": nm, "item": u} for n, (nm, u) in enumerate(
            [("Project X", f"{SITE}/"), (CATS[s["cat"]], f"{SITE}/c/{s['cat']}/"), (s["title"], f"{SITE}/n/{i}/")], 1)]}
    head = (f'\n<meta property="article:published_time" content="{s["time"]}"><meta property="article:section" content="{CATS[s["cat"]]}">'
            + ld_json(ld) + ld_json(crumbs))
    write(f"n/{i}/index.html", page(f"n/{i}/", f"{s['title']} — Project X", s["lead"], body, f"{SITE}/img/{i}.jpg", s["cat"], head))

about = """<article><h1>Як ми перевіряємо новини</h1>
<p>Project X коротко переказує важливі для України події власними словами. Тексти й перевірку робить штучний інтелект, окремого редактора-людини немає, тому помилки можливі. Першоджерело під кожною новиною дозволяє перевірити все самостійно.</p>
<h3>Три рівні перевірки</h3>
<p><strong>Підтверджено.</strong> Знайдено першоджерело і щонайменше два незалежні підтвердження.</p>
<p><strong>Частково підтверджено.</strong> Суть підтверджується, але не всі деталі.</p>
<p><strong>Заява однієї сторони.</strong> Є лише твердження учасника подій. Зведення сторін війни ми подаємо тільки так, якщо незалежних підтверджень немає.</p>
<p>Передрук того самого повідомлення не вважається незалежним підтвердженням.</p>
<h3>Обкладинки</h3>
<p>Це ілюстрації, створені штучним інтелектом, а не фото з місця подій. Якщо за основу взято фото з вільною ліцензією, під зображенням вказано автора.</p></article>"""
write("about/index.html", page("about/", "Як ми перевіряємо — Project X", "Методика перевірки фактів Project X.", about))
write("404.html", page("404.html", "Сторінку не знайдено — Project X", "Такої сторінки немає.",
      '<p class="empty">Такої сторінки немає. <a href="/">На головну</a></p>', head='<meta name="robots" content="noindex">'))

latest = lambda items: items[0]["time"] if items else None
urls = ([(f"{SITE}/", latest(stories)), (f"{SITE}/about/", None)]
        + [(f"{SITE}/c/{k}/", latest([s for s in stories if s["cat"] == k])) for k in CATS]
        + [(f"{SITE}/n/{s['id']}/", s["time"]) for s in stories])
write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
      + "".join(f"<url><loc>{u}</loc>{f'<lastmod>{t}</lastmod>' if t else ''}</url>\n" for u, t in urls) + "</urlset>\n")
limit = dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=2)
news = "".join(f"<url><loc>{SITE}/n/{s['id']}/</loc><news:news><news:publication><news:name>Project X</news:name><news:language>uk</news:language></news:publication>"
               f"<news:publication_date>{s['time']}</news:publication_date><news:title>{e(s['title'])}</news:title></news:news></url>\n"
               for s in stories if dt.datetime.fromisoformat(s["time"]) > limit)
write("news-sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n' + news + "</urlset>\n")
items = "".join(f"<item><title>{e(s['title'])}</title><link>{SITE}/n/{s['id']}/</link><guid>{SITE}/n/{s['id']}/</guid>"
                f"<pubDate>{dt.datetime.fromisoformat(s['time']).strftime('%a, %d %b %Y %H:%M:%S %z')}</pubDate>"
                f"<description>{e(s['lead'])}</description></item>\n" for s in stories[:30])
write("rss.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Project X</title>'
      f"<link>{SITE}/</link><description>Новини з перевіркою фактів</description><language>uk</language>\n{items}</channel></rss>\n")
write("robots.txt", f"User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\nSitemap: {SITE}/news-sitemap.xml\n")
print(f"зібрано: {len(stories)} новин")
