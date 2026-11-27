# Project X — projectx.vision

Щоденний факт-чекінг 25 найпопулярніших новин України з рейтингом довіри.

## Як оновлюється сайт
1. Додати `data/<YYYY-MM-DD>.json` і запис у `data/index.json`.
2. `node tools/og.mjs` — картинки для соцмереж і Google Discover (`og/*.jpg`, потрібен Chrome).
3. `node tools/build.mjs` — статичні сторінки (`/`, `/news/<дата>/<№>/`, `/day/<дата>/`, `/archive/`, `/method/`), `sitemap.xml`, `news-sitemap.xml`, `rss.xml`, `robots.txt`.
4. Закомітити все й запушити в `main`. GitHub Pages публікує корінь гілки.

Шаблон сторінки й увесь клієнтський код — `src/app.html`. Згенеровані HTML-файли вручну не редагуйте.
