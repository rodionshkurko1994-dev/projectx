// Project X — static site generator for GitHub Pages.
// Usage: node tools/build.mjs   (run from the repository root after data/ changes)
// Renders every page with the page's own JS view functions (src/app.html),
// so the HTML that search engines get is the same the visitors see.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const SITE = 'https://projectx.vision';
const NAME = 'Project X';
const TAGLINE = 'Факт-чекінг дня';
const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const wr = (p, s) => { const f = path.join(ROOT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
const exists = p => fs.existsSync(path.join(ROOT, p));

const tpl = rd('src/app.html').replace('/*@OBJECTS*/', rd('src/objects.js'));
const index = JSON.parse(rd('data/index.json'));
const days = index.days.map(d => JSON.parse(rd(`data/${d.date}.json`)));
const latest = days[0];

// ---- run the page script in a sandbox to get its view functions ----
const script = tpl.slice(tpl.lastIndexOf('<script>') + 8, tpl.lastIndexOf('</script>'));
const ctx = { window: { __PX_BUILD: true, addEventListener() {} }, document: { getElementById: () => ({}), querySelectorAll: () => [] }, location: { hash: '', pathname: '/' }, console };
vm.createContext(ctx);
vm.runInContext(script, ctx);
const PX = ctx.window.__PX;
PX.setIndex(index);

// ---- helpers ----
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => { s = String(s).replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/[\s,.;:—-]+\S*$/, '') + '…'; };
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const storyUrl = (d, id) => `${SITE}/news/${d}/${id}/`;
const dayUrl = d => `${SITE}/day/${d}/`;
const ogFor = (d, id) => exists(`og/${d}-${id}.jpg`) ? `${SITE}/og/${d}-${id}.jpg` : `${SITE}/og/default.jpg`;
const isoPub = day => day.published || `${day.date}T21:00:00+02:00`;
const isoStory = (day, st) => st.time || isoPub(day);
const isoMod = day => day.updated || isoPub(day);

const ORG = {
  '@type': 'NewsMediaOrganization', '@id': `${SITE}/#org`, name: NAME, alternateName: 'Project X — факт-чекінг дня', url: `${SITE}/`,
  logo: { '@type': 'ImageObject', url: `${SITE}/logo.png`, width: 512, height: 512 },
  description: 'Перевірка найважливіших новин України кілька разів на день з рейтингом довіри.',
  publishingPrinciples: `${SITE}/method/`, verificationFactCheckingPolicy: `${SITE}/method/`,
  actionableFeedbackPolicy: `${SITE}/method/`, inLanguage: 'uk', areaServed: 'UA',
  founder: { '@type': 'Organization', '@id': 'https://rodionactive.com/#org', name: 'Rodionactive', url: 'https://rodionactive.com/' }
};
const WEBSITE = { '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: NAME, inLanguage: 'uk', publisher: { '@id': `${SITE}/#org` } };

function head({ title, desc, url, image, imageAlt, type = 'website', extra = '', jsonld = [], robots = 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1' }) {
  const img = image || `${SITE}/og/default.jpg`;
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    `<meta name="robots" content="${robots}">`,
    `<link rel="canonical" href="${url}">`,
    `<meta name="theme-color" content="#fafaf8">`,
    `<meta property="og:site_name" content="${NAME}">`,
    `<meta property="og:locale" content="uk_UA">`,
    `<meta property="og:type" content="${type}">`,
    `<meta property="og:title" content="${esc(title.replace(/ \| Project X$/, ''))}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${img}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${esc(imageAlt || title)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(title.replace(/ \| Project X$/, ''))}">`,
    `<meta name="twitter:description" content="${esc(desc)}">`,
    `<meta name="twitter:image" content="${img}">`,
    extra,
    ld({ '@context': 'https://schema.org', '@graph': [ORG, WEBSITE, ...jsonld] })
  ].filter(Boolean).join('\n');
}
const page = (headHtml, appHtml) => tpl.replace('<!--HEAD-->', headHtml).replace('<!--APP-->', appHtml);
const crumbs = items => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });

const urls = []; // for sitemap
const addUrl = (loc, lastmod, extra = {}) => urls.push({ loc, lastmod, ...extra });

// ---- day pages (home = latest) ----
for (const day of days) {
  const d = day.date, isLatest = d === latest.date, ss = day.stories;
  const avg = Math.round(ss.reduce((a, s) => a + s.score, 0) / ss.length);
  const top3 = ss.slice(0, 3).map(s => s.title).join('; ');
  const list = { '@type': 'ItemList', itemListOrder: 'https://schema.org/ItemListOrderDescending', numberOfItems: ss.length,
    itemListElement: ss.map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: storyUrl(d, s.id), name: s.title })) };
  const coll = (url, name) => ({ '@type': 'CollectionPage', '@id': url, url, name, inLanguage: 'uk', isPartOf: { '@id': `${SITE}/#website` },
    datePublished: isoPub(day), dateModified: isoMod(day), about: 'Перевірка новин України', mainEntity: list });
  const app = PX.dayView(day, isLatest);
  const dayTitle = `Факт-чекінг новин за ${PX.fmt(d)}: ${ss.length} перевірених новин | Project X`;
  const dayDesc = clip(`${PX.wday(d)}, ${PX.fmt(d)}. ${ss.length} новин дня з рейтингом довіри, середній ${avg}/100. ${top3}`, 160);
  wr(`day/${d}/index.html`, page(head({ title: dayTitle, desc: dayDesc, url: dayUrl(d), image: ogFor(d, ss[0].id), imageAlt: ss[0].title,
    jsonld: [coll(dayUrl(d), dayTitle), crumbs([['Головна', `${SITE}/`], ['Архів', `${SITE}/archive/`], [`Новини за ${PX.fmt(d)}`, dayUrl(d)]])] }), app));
  addUrl(dayUrl(d), isoMod(day), { image: ogFor(d, ss[0].id) });
  if (isLatest) {
    const t = `Project X — факт-чекінг новин України щодня`;
    const desc = clip(`Кожні 3 години перевіряємо найважливіші новини України — сьогодні вже ${ss.length}: першоджерела, незалежні підтвердження, цитати й дати. Випуск за ${PX.fmt(d)}: ${top3}`, 160);
    wr('index.html', page(head({ title: t, desc, url: `${SITE}/`, image: ogFor(d, ss[0].id), imageAlt: ss[0].title,
      jsonld: [coll(`${SITE}/`, t)] }), app));
    addUrl(`${SITE}/`, isoMod(day), { image: ogFor(d, ss[0].id), changefreq: 'daily', priority: '1.0' });
  }

  // ---- story pages ----
  for (const st of ss) {
    const url = storyUrl(d, st.id), img = ogFor(d, st.id), pub = isoStory(day, st);
    const band = PX.bandOf(st.score);
    const title = st.title.length <= 48 ? `${st.title} — перевірка фактів | Project X` : `${st.title} | Project X`;
    const desc = clip(`${band}: ${st.score}/100. ${st.lead}`, 160);
    const article = {
      '@type': 'NewsArticle', '@id': `${url}#article`, url, mainEntityOfPage: url, headline: clip(st.title, 110), description: st.lead,
      articleBody: [st.summary, ...(st.findings || []), st.verdict].filter(Boolean).join(' '),
      image: [img], datePublished: pub, dateModified: pub, inLanguage: 'uk', articleSection: st.cat, isAccessibleForFree: true,
      author: { '@id': `${SITE}/#org` }, publisher: { '@id': `${SITE}/#org` }, isPartOf: { '@id': `${SITE}/#website` },
      keywords: [st.cat, 'факт-чекінг', 'перевірка фактів', 'рейтинг довіри'].join(', '),
      citation: (st.sources || []).filter(s => /^https:\/\//.test(s.url)).map(s => ({ '@type': 'CreativeWork', name: s.name, url: s.url }))
    };
    const firstSrc = (st.sources || []).find(s => /^https:\/\//.test(s.url));
    const review = {
      '@type': 'ClaimReview', '@id': `${url}#review`, url, datePublished: pub, author: { '@id': `${SITE}/#org` },
      claimReviewed: clip(st.lead, 300),
      itemReviewed: { '@type': 'Claim', author: { '@type': st.origin?.type === 'Політик' || st.origin?.type === 'Посадовець' ? 'Person' : 'Organization', name: st.origin?.name || 'Невідомо' },
        ...(firstSrc ? { appearance: { '@type': 'CreativeWork', url: firstSrc.url, name: firstSrc.name } } : {}) },
      reviewRating: { '@type': 'Rating', ratingValue: st.score, bestRating: 100, worstRating: 0, alternateName: band }
    };
    const extra = [
      `<meta property="article:published_time" content="${pub}">`,
      `<meta property="article:modified_time" content="${pub}">`,
      `<meta property="article:section" content="${esc(st.cat)}">`,
      `<meta property="article:tag" content="факт-чекінг">`
    ].join('\n');
    wr(`news/${d}/${st.id}/index.html`, page(head({ title, desc, url, image: img, imageAlt: st.title, type: 'article', extra,
      jsonld: [article, review, crumbs([['Головна', `${SITE}/`], [`Новини за ${PX.fmt(d)}`, dayUrl(d)], [clip(st.title, 80), url]])] }),
      PX.storyView(day, st)));
    addUrl(url, pub, { image: img, imageTitle: st.title, news: { title: st.title, date: pub } });
  }
}

// ---- archive & method ----
const lastPub = isoMod(latest);
wr('archive/index.html', page(head({ title: 'Архів випусків факт-чекінгу | Project X',
  desc: clip(`Усі щоденні випуски Project X: ${index.days.length} днів перевірених новин України з рейтингом довіри.`, 160), url: `${SITE}/archive/`,
  jsonld: [{ '@type': 'CollectionPage', '@id': `${SITE}/archive/`, url: `${SITE}/archive/`, name: 'Архів новин', inLanguage: 'uk', isPartOf: { '@id': `${SITE}/#website` },
    mainEntity: { '@type': 'ItemList', itemListElement: index.days.map((d, i) => ({ '@type': 'ListItem', position: i + 1, url: dayUrl(d.date), name: `Новини за ${PX.fmt(d.date)}` })) } },
    crumbs([['Головна', `${SITE}/`], ['Архів', `${SITE}/archive/`]])] }), PX.archiveView()));
addUrl(`${SITE}/archive/`, lastPub, { changefreq: 'daily' });
wr('method/index.html', page(head({ title: 'Як ми перевіряємо новини: методика і рейтинг довіри | Project X',
  desc: 'Методика Project X: розбір на твердження, пошук першоджерела, латеральне читання, звірка з документами й формула рейтингу довіри від 0 до 100.',
  url: `${SITE}/method/`,
  jsonld: [{ '@type': 'AboutPage', '@id': `${SITE}/method/`, url: `${SITE}/method/`, name: 'Як ми перевіряємо новини', inLanguage: 'uk', isPartOf: { '@id': `${SITE}/#website` }, about: { '@id': `${SITE}/#org` } },
    crumbs([['Головна', `${SITE}/`], ['Як ми перевіряємо', `${SITE}/method/`]])] }), PX.methodView()));
addUrl(`${SITE}/method/`, '2026-11-27', { changefreq: 'monthly' });

// ---- 404 (GitHub Pages fallback; the client router still handles new paths) ----
wr('404.html', page(head({ title: 'Сторінку не знайдено | Project X', desc: 'Такої сторінки немає. Перейдіть до свіжого випуску факт-чекінгу.', url: `${SITE}/404.html`, robots: 'noindex,follow' }),
  '<div class="empty">Сторінку не знайдено. <a href="/">До свіжого випуску →</a></div>'));

// ---- sitemaps, RSS, robots ----
const x = s => esc(s);
wr('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map(u => `<url><loc>${x(u.loc)}</loc><lastmod>${u.lastmod}</lastmod>${u.changefreq ? `<changefreq>${u.changefreq}</changefreq>` : ''}${u.priority ? `<priority>${u.priority}</priority>` : ''}${u.image ? `<image:image><image:loc>${x(u.image)}</image:loc></image:image>` : ''}</url>`).join('\n')}
</urlset>
`);
// Google News sitemap: only articles from the last 2 days
const cutoff = Date.parse(lastPub) - 48 * 3600e3;
const fresh = urls.filter(u => u.news && Date.parse(u.news.date) >= cutoff);
wr('news-sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${fresh.map(u => `<url><loc>${x(u.loc)}</loc><news:news><news:publication><news:name>${NAME}</news:name><news:language>uk</news:language></news:publication><news:publication_date>${u.news.date}</news:publication_date><news:title>${x(u.news.title)}</news:title></news:news></url>`).join('\n')}
</urlset>
`);
const rfc = iso => new Date(iso).toUTCString();
const items = days.slice(0, 4).flatMap(day => day.stories.map(st => ({ day, st })));
wr('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
<title>${NAME} — ${TAGLINE}</title>
<link>${SITE}/</link>
<atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml"/>
<description>Свіжі новини України кожні 3 години з рейтингом довіри.</description>
<language>uk</language>
<lastBuildDate>${rfc(lastPub)}</lastBuildDate>
${items.map(({ day, st }) => `<item><title>${x(st.title)}</title><link>${storyUrl(day.date, st.id)}</link><guid isPermaLink="true">${storyUrl(day.date, st.id)}</guid><pubDate>${rfc(isoStory(day, st))}</pubDate><category>${x(st.cat)}</category><description>${x(`${PX.bandOf(st.score)} (${st.score}/100). ${st.lead}`)}</description><media:content url="${x(ogFor(day.date, st.id))}" medium="image" width="1200" height="630"/></item>`).join('\n')}
</channel>
</rss>
`);
wr('robots.txt', `User-agent: *
Allow: /
Disallow: /src/
Disallow: /tools/

Sitemap: ${SITE}/sitemap.xml
Sitemap: ${SITE}/news-sitemap.xml
`);

console.log(`built: ${urls.length} URLs in sitemap, ${fresh.length} in news sitemap, ${items.length} RSS items`);
