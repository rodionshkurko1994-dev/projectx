// Project X — autopost one story from the latest issue to the Telegram channel.
// Run by .github/workflows/telegram.yml every 2 hours. Needs env TELEGRAM_BOT_TOKEN.
// Stateless: slot = Kyiv hour/2; each slot pseudo-randomly takes a story that is not yet posted today.
// Options: --dry (print, don't send), --slot=N (force a slot), --story=NN (force a story).
import fs from 'node:fs';

const SITE = 'https://projectx.vision';
const CHANNEL = process.env.TELEGRAM_CHAT_ID || '@projectx_vision';
const CHANNEL_URL = 'https://t.me/projectx_vision';
const SLOT_HOURS = 2;
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const DRY = process.argv.includes('--dry');

const index = JSON.parse(fs.readFileSync('data/index.json', 'utf8'));
const day = JSON.parse(fs.readFileSync(`data/${index.days[0].date}.json`, 'utf8'));
const KYIV_OFFSET_H = 2; // slots are counted in Kyiv local time (even hours: 08:05, 10:05, ...)
const storyTime = st => Date.parse(st.time || day.published || `${day.date}T07:00:00+02:00`);

// deterministic pseudo-random weight for (date, slot, story)
const weight = (slot, id) => { let h = 2166136261; for (const c of `${day.date}|${slot}|${id}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h = Math.imul(h ^ h >>> 15, 2246822507) >>> 0; return h; };

// Stateless no-repeat pick: replay the slots of the day; each slot picks a not-yet-posted
// story that already existed at that time (pseudo-randomly). When every story was posted, start over.
function pickFor(targetSlot) {
  const used = new Set();
  let chosen = null;
  for (let slot = 0; slot <= targetSlot; slot++) {
    const slotEnd = Date.parse(`${day.date}T00:00:00+02:00`) + ((slot + 1) * 2) * 3600e3;
    let pool = day.stories.filter(s => storyTime(s) <= slotEnd && !used.has(s.id));
    if (!pool.length) { used.clear(); pool = day.stories.filter(s => storyTime(s) <= slotEnd); }
    if (!pool.length) pool = day.stories;
    pool.sort((a, b) => weight(slot, a.id) - weight(slot, b.id));
    chosen = pool[0]; used.add(chosen.id);
  }
  return chosen;
}

let st;
if (arg('story')) st = day.stories.find(s => s.id === arg('story'));
else {
  const nowKyiv = new Date(Date.now() + KYIV_OFFSET_H * 3600e3);
  const slot = arg('slot') !== undefined ? +arg('slot') : Math.floor(nowKyiv.getUTCHours() / 2);
  st = pickFor(slot);
  console.log(`issue ${day.date}, slot ${slot} → story ${st && st.id}`);
}
if (!st) { console.error('story not found'); process.exit(1); }

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const band = st.score >= 80 ? 'Можна довіряти' : st.score >= 60 ? 'Переважно достовірно' : st.score >= 40 ? 'Потребує підтвердження' : 'Сумнівно';
const dot = st.score >= 80 ? '🟢' : st.score >= 60 ? '🟡' : st.score >= 40 ? '🟠' : '🔴';
const caption = [
  esc(st.lead),
  '',
  `${dot} <b>Рейтинг довіри: ${st.score}/100</b> — ${esc(band)}`,
  `🔎 <a href="${SITE}/news/${day.date}/${st.id}/">Повний розбір на сайті</a>`,
  '',
  `<a href="${CHANNEL_URL}">Project X</a>`
].join('\n');
const photo = fs.existsSync(`og/${day.date}-${st.id}.jpg`) ? `${SITE}/og/${day.date}-${st.id}.jpg` : `${SITE}/og/default.jpg`;

if (DRY) { console.log(photo + '\n\n' + caption); process.exit(0); }
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) { console.error('TELEGRAM_BOT_TOKEN is not set'); process.exit(1); }
const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ chat_id: CHANNEL, photo, caption, parse_mode: 'HTML' })
});
const out = await res.json();
if (!out.ok) { console.error('Telegram error:', out.description); process.exit(1); }
console.log(`posted story ${st.id}: message ${out.result.message_id}`);
