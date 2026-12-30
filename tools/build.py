#!/usr/bin/env python3
"""Статичний сайт Project X з data/*.json. Запуск з кореня репозиторію."""
import datetime as dt, glob, html, json, os, shutil

SITE = "https://projectx.vision"
CATS = {"tech": "Технології", "business": "Бізнес", "ai": "Штучний інтелект",
        "politics": "Політика", "war": "Війна", "society": "Суспільство"}
LEVELS = {"confirmed": ("Підтверджено", "Є першоджерело і щонайменше два незалежні підтвердження.", 3),
          "partial": ("Частково підтверджено", "Основне підтверджується, але частину деталей перевірити не вдалося.", 2),
          "claim": ("Заява однієї сторони", "Незалежних підтверджень поки немає. Сприймайте як заяву, а не як факт.", 1)}
MONTHS = "січня лютого березня квітня травня червня липня серпня вересня жовтня листопада грудня".split()
e = lambda s: html.escape(str(s), quote=True)


def when(iso):
    d = dt.datetime.fromisoformat(iso)
    return f"{d.day} {MONTHS[d.month - 1]}, {d:%H:%M}"


def write(path, text):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


stories = sorted((s for p in glob.glob("data/*.json") for s in json.load(open(p, encoding="utf-8"))["stories"]),
                 key=lambda s: dt.datetime.fromisoformat(s["time"]), reverse=True)


def page(path, title, desc, body, image=None, active="", head=""):
    url = f"{SITE}/{path}"
    image = image or f"{SITE}/logo.png"
    nav = "".join(f'<a href="/c/{k}/"{" class=on" if k == active else ""}>{v}</a>' for k, v in CATS.items())
    return f"""<!doctype html>
<html lang="uk"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title><meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:site_name" content="Project X"><meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{url}">
<meta property="og:image" content="{image}"><meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="alternate" type="application/rss+xml" title="Project X" href="/rss.xml">
<link rel="stylesheet" href="/assets/fonts/fonts.css"><link rel="stylesheet" href="/static/style.css">{head}
</head><body>
<header><div class="wrap top"><a class="logo" href="/">PROJECT<b>X</b></a><span class="tag">новини з перевіркою фактів</span></div>
<nav class="wrap">{nav}</nav></header>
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


def listing(items, empty="Тут поки порожньо."):
    if not items:
        return f'<p class="empty">{empty}</p>'
    return card(items[0], True) + '<div class="grid">' + "".join(card(s) for s in items[1:]) + "</div>"


for d in ("n", "c"):
    shutil.rmtree(d, ignore_errors=True)

write("index.html", page("", "Project X — новини з перевіркою фактів",
      "Короткі новини про технології, бізнес, ШІ, політику, війну й суспільство з перевіркою фактів і першоджерелом.",
      listing(stories[:31]), f"{SITE}/img/{stories[0]['id']}.jpg" if stories else None))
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
    if cr["kind"] == "photo":
        lic = f'<a href="{e(cr["license_url"])}" rel="nofollow">{e(cr["license"])}</a>' if cr.get("license_url") else e(cr["license"])
        caption = f'Фото: <a href="{e(cr["page"])}" rel="nofollow">{e(cr["author"])}</a>, {lic}. Змінено художнім фільтром{", поширюється під тією ж ліцензією" if "SA" in cr["license"] else ""}.'
    else:
        caption = "Ілюстрація Project X."
    link = lambda l: f'<a href="{e(l["url"])}" target="_blank" rel="noopener nofollow">{e(l["name"])}</a>'
    others = "".join(f"<li>{link(l)}</li>" for l in c.get("sources", []))
    related = [x for x in stories if x["cat"] == s["cat"] and x["id"] != i][:3]
    body = f"""<article>
<span class="meta"><em class="c-{s['cat']}">{CATS[s['cat']]}</em> {when(s['time'])}</span>
<h1>{e(s['title'])}</h1><p class="lead">{e(s['lead'])}</p>
<figure><img src="/img/{i}.jpg" alt="{e(s['title'])}" width="1200" height="675"><figcaption>{caption}</figcaption></figure>
{''.join(f'<p>{e(p)}</p>' for p in s['body'])}
<section class="check l{lv}"><h3>Факт-чек</h3>
<div class="meter"><i></i><i></i><i></i></div><p class="level"><strong>{name}.</strong> {note}</p>
<dl><dt>Першоджерело</dt><dd>{link(c['primary'])}</dd>
<dt>Що підтверджено</dt><dd>{e(c['confirmed'])}</dd>
<dt>Що лишається відкритим</dt><dd>{e(c['open'])}</dd>
{f'<dt>Де ще звіряли</dt><dd><ul>{others}</ul></dd>' if others else ''}</dl>
<p class="small">Перевірено {when(s['time'])} (за Києвом), автоматично, за допомогою ШІ. <a href="/about/">Як ми перевіряємо</a></p></section>
</article>
{'<h3 class=more>Ще в рубриці</h3><div class=grid>' + ''.join(card(x) for x in related) + '</div>' if related else ''}"""
    ld = {"@context": "https://schema.org", "@type": "NewsArticle", "headline": s["title"], "description": s["lead"],
          "datePublished": s["time"], "image": [f"{SITE}/img/{i}.jpg"], "inLanguage": "uk",
          "publisher": {"@type": "Organization", "name": "Project X", "url": SITE},
          "citation": [c["primary"]["url"]] + [l["url"] for l in c.get("sources", [])]}
    head = f'\n<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False).replace("<", chr(92) + "u003c")}</script>'
    write(f"n/{i}/index.html", page(f"n/{i}/", f"{s['title']} — Project X", s["lead"], body, f"{SITE}/img/{i}.jpg", s["cat"], head))

about = """<article><h1>Як ми перевіряємо новини</h1>
<p>Project X коротко переказує важливі для України події власними словами. Тексти й перевірку робить штучний інтелект, окремого редактора-людини немає, тому помилки можливі. Першоджерело під кожною новиною дозволяє перевірити все самостійно.</p>
<h3>Три рівні перевірки</h3>
<p><strong>Підтверджено.</strong> Знайдено першоджерело і щонайменше два незалежні підтвердження.</p>
<p><strong>Частково підтверджено.</strong> Суть підтверджується, але не всі деталі.</p>
<p><strong>Заява однієї сторони.</strong> Є лише твердження учасника подій. Зведення сторін війни ми подаємо тільки так, якщо незалежних підтверджень немає.</p>
<p>Передрук того самого повідомлення не вважається незалежним підтвердженням.</p>
<h3>Обкладинки</h3>
<p>Це фото з вільною ліцензією (із зазначенням автора), змінені художнім фільтром, або власні ілюстрації.</p></article>"""
write("about/index.html", page("about/", "Як ми перевіряємо — Project X", "Методика перевірки фактів Project X.", about))
write("404.html", page("404.html", "Сторінку не знайдено — Project X", "Такої сторінки немає.",
      '<p class="empty">Такої сторінки немає. <a href="/">На головну</a></p>', head='<meta name="robots" content="noindex">'))

urls = [f"{SITE}/", f"{SITE}/about/"] + [f"{SITE}/c/{k}/" for k in CATS] + [f"{SITE}/n/{s['id']}/" for s in stories]
write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
      + "".join(f"<url><loc>{u}</loc></url>\n" for u in urls) + "</urlset>\n")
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
