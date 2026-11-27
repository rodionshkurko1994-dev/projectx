// Project X — autopost one story from the latest issue to the Telegram channel.
// Run by .github/workflows/telegram.yml every 2 hours. Needs env TELEGRAM_BOT_TOKEN.
// Stateless: the day's stories are shuffled with the issue date as seed, and each
// 2-hour slot after publication takes the next story, so nothing repeats within an issue.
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
const pub = Date.parse(day.published || `${day.date}T21:00:00+02:00`);

// seeded shuffle (mulberry32 on a hash of the date)
let h = 1779033703; for (const c of day.date) h = Math.imul(h ^ c.charCodeAt(0), 3432918353) >>> 0;
const rnd = () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const order = day.stories.map((s, i) => i);
for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }

let st;
if (arg('story')) st = day.stories.find(s => s.id === arg('story'));
else {
  const slot = arg('slot') !== undefined ? +arg('slot') : Math.floor((Date.now() - pub) / (SLOT_HOURS * 3600e3));
  if (slot < 0 || slot >= order.length) { console.log(`slot ${slot}: nothing to post for issue ${day.date}`); process.exit(0); }
  st = day.stories[order[slot]];
  console.log(`issue ${day.date}, slot ${slot} → story ${st.id}`);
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
