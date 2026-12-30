// Project X — social/Discover preview images (1200×630 PNG) from the story covers.
// Usage: node tools/og.mjs   (run from the repository root, before tools/build.mjs). Keeps images for the last 90 issues.
// Needs Google Chrome/Chromium. Only creates images that don't exist yet (use --all to redo).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const ALL = process.argv.includes('--all');
const tpl = fs.readFileSync(path.join(ROOT, 'src/app.html'), 'utf8').replace('/*@OBJECTS*/', fs.readFileSync(path.join(ROOT, 'src/objects.js'), 'utf8'));
const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/index.json'), 'utf8'));

const chrome = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']
  .find(b => { try { execFileSync('which', [b], { stdio: 'ignore' }); return true; } catch { return false; } });
if (!chrome) { console.error('Chrome not found — skipping OG images'); process.exit(0); }

const script = tpl.slice(tpl.lastIndexOf('<script>') + 8, tpl.lastIndexOf('</script>'));
const ctx = { window: { __PX_BUILD: true, addEventListener() {} }, document: { getElementById: () => ({}), querySelectorAll: () => [] }, location: { hash: '', pathname: '/' } };
vm.createContext(ctx); vm.runInContext(script, ctx);
const PX = ctx.window.__PX;

const css = tpl.slice(tpl.indexOf('<style>') + 7, tpl.indexOf('</style>'));
const fontsCss = fs.readFileSync(path.join(ROOT, 'assets/fonts/fonts.css'), 'utf8')
  .replaceAll('url(/assets/fonts/', `url(file://${path.join(ROOT, 'assets/fonts')}/`);
const OG_CSS = `html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#fafaf8}
.cover{width:1200px!important;height:630px!important;aspect-ratio:auto!important;border-radius:0!important}
.cover .ctitle{font-size:64px!important;line-height:1.1!important;display:block!important;-webkit-line-clamp:unset!important;overflow:visible!important;overflow-wrap:break-word;text-wrap:wrap!important}
.cover .ct{padding:0 64px 56px!important}
.cover .cat{font-size:22px!important;padding:8px 18px!important;left:56px!important;top:52px!important}
.cover .site{font-size:20px!important;padding:9px 16px 9px 13px!important;right:56px!important;top:52px!important;gap:9px!important}
.cover .site i{width:15px!important;height:15px!important}
.cover .site i::before,.cover .site i::after{height:18px!important;width:3px!important}`;

// Auto-fit: the whole headline must always be visible (images go to the Telegram channel).
// Start big and shrink until the text fits below the chips and the X hub of the web, within the width.
const FIT = `(async()=>{await document.fonts.ready;const t=document.querySelector('.ctitle');if(!t)return;
const hub=document.querySelector('.cover svg circle[stroke-width="2.5"]');
const top=Math.max(132,hub?hub.getBoundingClientRect().bottom+18:0);
const maxH=630-56-top,maxW=t.clientWidth;let f=64;
for(;f>=26;f-=2){t.style.setProperty('font-size',f+'px','important');if(t.scrollHeight<=maxH&&t.scrollWidth<=maxW)break;}
document.documentElement.dataset.fit=f;})();`;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pxog-'));
const shot = (html, out) => {
  const f = path.join(tmp, 'p.html');
  fs.writeFileSync(f, `<!DOCTYPE html><html lang="uk"><head><meta charset="utf-8"><style>${fontsCss}\n${css}\n${OG_CSS}</style></head><body>${html}<script>${FIT}</script></body></html>`);
  execFileSync(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--virtual-time-budget=3000', `--window-size=1200,630`, `--screenshot=${out}`, '--screenshot-quality=74', `file://${f}`], { stdio: 'ignore', timeout: 60000 });
};

fs.mkdirSync(path.join(ROOT, 'og'), { recursive: true });
let n = 0;
const def = path.join(ROOT, 'og/default.jpg');
if (ALL || !fs.existsSync(def)) {
  shot(`<div style="width:1200px;height:630px;display:flex;flex-direction:column;justify-content:center;padding:0 96px;box-sizing:border-box;background:#fafaf8;font-family:Onest">
  <div style="display:flex;align-items:center;gap:28px"><svg viewBox="0 0 64 64" width="120" height="120"><g fill="#0b0b0b"><g id="a"><path d="M3 10 10 3 21.5 14.5 26 10 29 29 10 26 14.5 21.5Z"/></g><use href="#a" transform="rotate(90 32 32)"/><use href="#a" transform="rotate(180 32 32)"/><use href="#a" transform="rotate(270 32 32)"/></g></svg>
  <div style="font:800 92px/1 Unbounded;letter-spacing:-.02em;color:#0b0b0b">Project X</div></div>
  <div style="font:600 46px/1.25 Onest;color:#2b2b2b;margin-top:44px">Факт-чекінг дня: 25 головних новин України<br>з рейтингом довіри</div>
  <div style="font:500 30px/1 Onest;color:#5a5a5a;margin-top:36px">projectx.vision · щодня о 21:00</div></div>`, def);
  n++;
}
for (const d of index.days) {
  const day = JSON.parse(fs.readFileSync(path.join(ROOT, `data/${d.date}.json`), 'utf8'));
  for (const st of day.stories) {
    const out = path.join(ROOT, `og/${d.date}-${st.id}.jpg`);
    if (!ALL && fs.existsSync(out)) continue;
    shot(PX.cover(st, 'div'), out); n++;
  }
}
fs.rmSync(tmp, { recursive: true, force: true });
// keep the repository small: story images older than KEEP_DAYS are removed (pages then use og/default.jpg)
const KEEP_DAYS = 90, keep = new Set(index.days.slice(0, KEEP_DAYS).map(d => d.date));
let removed = 0;
for (const f of fs.readdirSync(path.join(ROOT, 'og'))) {
  const m = f.match(/^(\d{4}-\d{2}-\d{2})-\d{2}\.jpg$/);
  if (m && !keep.has(m[1])) { fs.rmSync(path.join(ROOT, 'og', f)); removed++; }
}
if (removed) console.log(`og: ${removed} old image(s) removed`);
console.log(`og: ${n} image(s) created`);
