import * as S from './store.js';

// ---------- безпечні шаблони: усе, що не позначене як html, екранується ----------
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const part = (v) => Array.isArray(v) ? v.map(part).join('') : v instanceof Safe ? v.s : v === false || v == null ? '' : esc(v);
const html = (s, ...v) => new Safe(s.reduce((out, str, i) => out + str + (i < v.length ? part(v[i]) : ''), ''));

const $app = document.getElementById('app');
const money = (n) => (n ? `${n.toLocaleString('uk-UA')} грн` : 'Договірна');
const when = (iso) => new Date(iso).toLocaleString('uk-UA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const plural = (n, a, b, c) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c}`;
const STATUS = { open: 'Відкритий', working: 'У роботі', done: 'Завершений', closed: 'Закритий' };
const initials = (n) => n.split(/[\s-]+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

const avatar = (u, size = '') => html`<span class="avatar ${size}" aria-hidden="true">${initials(u.name)}</span>`;
const chips = (list) => html`<div class="chips">${list.map((s) => html`<span class="chip">${s}</span>`)}</div>`;
const rating = (id) => { const s = S.stats(id); return s.count ? `★ ${s.rating.toFixed(1)} · ${plural(s.count, 'відгук', 'відгуки', 'відгуків')}` : 'Ще немає відгуків'; };
const head = (eye, title) => html`<div class="head"><p class="eyebrow">${eye}</p><h1>${title}</h1></div>`;
const empty = (text, link, label) => html`<div class="card empty"><p>${text}</p>${link && html`<a class="btn" href="${link}">${label}</a>`}</div>`;
const field = (label, control) => html`<label class="field">${label}${control}</label>`;
const options = (list, selected) => list.map(([v, t]) => html`<option value="${v}" ${v === selected && new Safe('selected')}>${t}</option>`);
const checked = (on) => on && new Safe('checked');
const columns = (aside, main, right = false) => html`<div class="cols ${right && 'right'}"><aside>${aside}</aside><div class="main">${main}</div></div>`;
const skillPicker = (selected) => html`<div class="skills">${Object.entries(S.CATEGORIES).map(([cat, list]) => html`
  <details ${list.some((s) => selected.includes(s)) && new Safe('open')}><summary>${cat}</summary><div class="checks">
  ${list.map((s) => html`<label><input type="checkbox" name="skills" value="${s}" ${checked(selected.includes(s))}>${s}</label>`)}
  </div></details>`)}</div>`;

// ---------- картки ----------
function projectCard(p) {
  const n = S.bidsOf(p.id).length;
  return html`<article class="card row">
    <div class="grow">
      <div class="title-line"><a class="title" href="#/p/${p.id}">${p.title}</a>
        ${p.urgent && html`<span class="tag hot">Терміново</span>`}
        ${p.status !== 'open' && html`<span class="tag">${STATUS[p.status]}</span>`}
        ${p.invitedId && html`<span class="tag">Особиста пропозиція</span>`}
        ${p.sample && html`<span class="tag">Приклад</span>`}</div>
      <p class="muted clamp">${p.desc}</p>${chips(p.skills.length ? p.skills : [p.category])}
    </div>
    <div class="side-info"><strong class="price">${money(p.budget)}</strong>
      <span>${p.type === 'contest' ? plural(n, 'робота', 'роботи', 'робіт') : plural(n, 'ставка', 'ставки', 'ставок')}</span>
      <span class="muted small">${when(p.createdAt)}</span></div>
  </article>`;
}

// ---------- сторінки ----------
function feed(type, q) {
  const f = { type, q: q.get('q') || '', cats: q.getAll('c'), budget: q.get('budget'), nobids: q.get('nobids'), urgent: q.get('urgent'), sort: q.get('sort') || 'new' };
  const list = S.projects(f);
  const path = type === 'contest' ? 'contests' : 'projects';
  const aside = html`<form class="card filters" data-filter="${path}">
    <input type="search" name="q" value="${f.q}" placeholder="Пошук" aria-label="Пошук за назвою або навичкою">
    <details class="fold" ${innerWidth > 860 && new Safe('open')}><summary>Фільтри${f.cats.length > 0 && ` · ${f.cats.length}`}</summary>
      <p class="label">Категорії</p>
      ${Object.keys(S.CATEGORIES).map((c) => html`<label><input type="checkbox" name="c" value="${c}" ${checked(f.cats.includes(c))}>${c}</label>`)}
      <p class="label">Додатково</p>
      <label><input type="checkbox" name="budget" value="1" ${checked(f.budget)}>Лише з бюджетом</label>
      <label><input type="checkbox" name="nobids" value="1" ${checked(f.nobids)}>Без ставок</label>
      <label><input type="checkbox" name="urgent" value="1" ${checked(f.urgent)}>Термінові</label>
      ${field('Сортувати', html`<select name="sort">${options([['new', 'Спершу нові'], ['budget', 'За бюджетом']], f.sort)}</select>`)}
    </details>
    <button class="btn">Застосувати</button><a href="#/${path}">Скинути</a>
  </form>`;
  const main = list.length ? list.map(projectCard) : empty('За цими умовами нічого немає.', '#/new', 'Створити проєкт');
  return html`${head('Біржа фрілансу', type === 'contest' ? 'Конкурси' : 'Проєкти для фрілансерів')}${columns(aside, main)}`;
}

function projectPage(id) {
  const p = S.project(id);
  if (!p) return empty('Проєкт не знайдено.', '#/projects', 'До проєктів');
  const u = S.me(), owner = S.user(p.ownerId), isOwner = u?.id === p.ownerId, bids = S.bidsOf(p.id);
  const contest = p.type === 'contest';
  const myBid = u && bids.find((b) => b.userId === u.id);
  const party = u && [p.ownerId, p.performerId].includes(u.id) && p.performerId;
  const other = party && S.user(isOwner ? p.performerId : p.ownerId);

  const bidCard = (b) => {
    const a = S.user(b.userId), picked = p.performerId === b.userId;
    return html`<article class="card ${picked && 'picked'}">
      <div class="between"><div class="person">${avatar(a)}<div><a href="#/u/${a.id}"><strong>${a.name}</strong></a><div class="muted small">${rating(a.id)}</div></div></div>
      <div class="side-info">${!contest && html`<strong class="price">${money(b.price)}</strong><span class="muted small">${plural(b.days, 'день', 'дні', 'днів')}</span>`}</div></div>
      <p class="pre">${b.text}</p>${b.url && html`<p><a href="${b.url}" target="_blank" rel="noopener noreferrer nofollow">Переглянути роботу</a></p>`}
      <div class="actions">
        ${picked && html`<span class="tag hot">${contest ? 'Переможець' : 'Обраний виконавець'}</span>`}
        ${isOwner && p.status === 'open' && html`<button class="btn orange" data-act="choose" data-id="${p.id}" data-bid="${b.id}">${contest ? 'Обрати переможцем' : 'Обрати виконавцем'}</button>`}
        ${isOwner && html`<a class="btn ghost" href="#/messages/${a.id}">Написати</a>`}
        ${b.userId === u?.id && p.status === 'open' && html`<button class="btn ghost" data-act="withdraw" data-id="${b.id}">Відкликати</button>`}
      </div></article>`;
  };

  const bidForm = () => {
    if (isOwner || !S.isOpen(p)) return '';
    if (!u) return empty('Щоб зробити ставку, увійдіть як виконавець.', '#/login', 'Увійти');
    if (u.role !== 'freelancer') return '';
    return html`<form class="card" data-form="bid" data-id="${p.id}">
      <h3>${myBid ? 'Змінити' : contest ? 'Надіслати роботу' : 'Ваша ставка'}</h3>
      ${!contest && html`<div class="pair">${field('Ціна, грн', html`<input type="number" name="price" min="1" required value="${myBid?.price || ''}">`)}${field('Термін, днів', html`<input type="number" name="days" min="1" required value="${myBid?.days || ''}">`)}</div>`}
      ${contest && field('Посилання на роботу', html`<input type="url" name="url" value="${myBid?.url || ''}" placeholder="https://">`)}
      ${field('Коментар', html`<textarea name="text" rows="4" required>${myBid?.text || ''}</textarea>`)}
      <button class="btn">${myBid ? 'Зберегти' : contest ? 'Надіслати' : 'Зробити ставку'}</button></form>`;
  };

  const reviewForm = () => party && p.status === 'done' && !S.reviewBy(p.id, u.id) && html`<form class="card" data-form="review" data-id="${p.id}">
    <h3>Відгук про співпрацю</h3>
    ${field('Оцінка', html`<select name="stars">${options([['5', '★★★★★'], ['4', '★★★★'], ['3', '★★★'], ['2', '★★'], ['1', '★']], '5')}</select>`)}
    ${field('Коментар', html`<textarea name="text" rows="3" required></textarea>`)}<button class="btn">Залишити відгук</button></form>`;

  const main = html`
    ${party && html`<div class="card picked"><strong>Контакти відкрито: ${other.name}</strong>${contacts(other)}
      <p class="muted small">Умови та оплату узгоджуєте напряму. Project X не приймає платежів.</p>
      <div class="actions"><a class="btn" href="#/messages/${other.id}">Написати</a>
      ${isOwner && p.status === 'working' && html`<button class="btn orange" data-act="finish" data-id="${p.id}">Завершити проєкт</button>`}</div></div>`}
    ${reviewForm()}
    <div class="card"><p class="pre">${p.desc}</p>${chips([p.category, ...p.skills])}
      ${p.files.length > 0 && html`<p class="muted small">Файли (у демо зберігаються лише назви): ${p.files.join(', ')}</p>`}</div>
    <h2>${contest ? 'Роботи' : 'Ставки'} · ${bids.length}</h2>
    ${bids.map(bidCard)}${bidForm()}`;

  const aside = html`<div class="card"><p class="label">${contest ? 'Винагорода' : 'Бюджет'}</p><p class="big">${money(p.budget)}</p>
      <p><span class="tag">${STATUS[p.status]}</span> ${p.sample && html`<span class="tag">Приклад</span>`}</p>
      ${p.status === 'open' && html`<p class="muted">${S.isOpen(p) ? `Прийом до ${when(p.deadline)}` : 'Термін прийому минув'}</p>`}
      <p class="muted small">Оплата напряму між сторонами.</p>
      ${isOwner && p.status === 'open' && html`<button class="btn ghost" data-act="cancel" data-id="${p.id}">Закрити проєкт</button>`}</div>
    <div class="card"><div class="person">${avatar(owner)}<div><a href="#/u/${owner.id}"><strong>${owner.name}</strong></a><div class="muted small">Замовник · ${rating(owner.id)}</div></div></div></div>
    ${u && !isOwner && html`<button class="linkish" data-act="report" data-link="#/p/${p.id}">Поскаржитися</button>`}`;

  return html`${head(contest ? 'Конкурс' : 'Проєкт', p.title)}${columns(aside, main, true)}`;
}

function contacts(u) {
  const c = u.contacts;
  const rows = [['Telegram', c.telegram], ['Телефон', c.phone], ['Пошта', c.email]].filter(([, v]) => v);
  return rows.length ? html`<ul class="contacts">${rows.map(([k, v]) => html`<li><span class="muted">${k}:</span> ${v}</li>`)}</ul>` : html`<p class="muted">Контакти ще не заповнені.</p>`;
}

function profile(id) {
  const p = S.user(id), u = S.me();
  if (!p) return empty('Користувача не знайдено.', '#/freelancers', 'До фрілансерів');
  const self = u?.id === p.id, reviews = S.reviewsFor(p.id);
  const aside = html`<div class="card">${avatar(p, 'big-avatar')}
      <h3>${p.name}</h3><p class="muted">${[p.city, p.headline].filter(Boolean).join(' · ')}</p>
      <p>${rating(p.id)}<br><span class="muted small">Завершених угод: ${S.stats(p.id).done}</span></p>
      ${self ? html`<a class="btn" href="#/settings">Редагувати профіль</a>` : html`
        ${p.role === 'freelancer' && html`<a class="btn orange" href="#/new?to=${p.id}">Запропонувати проєкт</a>`}
        <a class="btn ghost" href="#/messages/${p.id}">Написати</a>`}
      ${S.canSeeContacts(p.id) ? contacts(p) : html`<p class="muted small">Контакти відкриються після вибору виконавця.</p>`}</div>
    ${p.skills.length > 0 && html`<div class="card"><p class="label">Навички</p>${chips(p.skills)}</div>`}
    ${u && !self && html`<button class="linkish" data-act="report" data-link="#/u/${p.id}">Поскаржитися</button>`}`;
  const main = html`
    ${p.about && html`<div class="card"><p class="pre">${p.about}</p></div>`}
    <h2>Портфоліо</h2>
    ${p.portfolio.length ? html`<div class="grid">${p.portfolio.map((w) => html`<div class="card"><strong>${w.title}</strong><p class="muted">${w.desc}</p>
        ${w.url && html`<a href="${w.url}" target="_blank" rel="noopener noreferrer nofollow">Відкрити</a>`}
        ${self && html`<button class="linkish" data-act="removeWork" data-id="${w.id}">Видалити</button>`}</div>`)}</div>` : html`<p class="muted">Робіт ще немає.</p>`}
    ${self && html`<form class="card" data-form="work"><h3>Додати роботу</h3>
      ${field('Назва', html`<input name="title" required>`)}${field('Посилання', html`<input type="url" name="url" placeholder="https://">`)}
      ${field('Короткий опис', html`<textarea name="desc" rows="2"></textarea>`)}<button class="btn">Додати</button></form>`}
    <h2>Відгуки</h2>
    ${reviews.length ? reviews.map((r) => html`<article class="card"><strong>${'★'.repeat(r.stars)} · <a href="#/u/${r.from}">${S.user(r.from).name}</a></strong><p class="pre">${r.text}</p></article>`) : html`<p class="muted">Ще немає відгуків.</p>`}`;
  return html`${head(p.role === 'freelancer' ? 'Фрілансер' : 'Замовник', 'Профіль')}${columns(aside, main)}`;
}

function catalog(q) {
  const f = { q: q.get('q') || '', category: q.get('category') || '' };
  const list = S.freelancers(f);
  const aside = html`<form class="card filters" data-filter="freelancers">
    <input type="search" name="q" value="${f.q}" placeholder="Імʼя або навичка" aria-label="Пошук фрілансерів">
    ${field('Категорія', html`<select name="category">${options([['', 'Усі'], ...Object.keys(S.CATEGORIES).map((c) => [c, c])], f.category)}</select>`)}
    <button class="btn">Знайти</button></form>`;
  const main = list.length ? list.map((p) => html`<article class="card row"><div class="person grow">${avatar(p)}<div>
      <a class="title" href="#/u/${p.id}">${p.name}</a> ${p.sample && html`<span class="tag">Приклад</span>`}
      <p class="muted">${p.headline}</p>${chips(p.skills.slice(0, 5))}</div></div>
    <div class="side-info"><span>${rating(p.id)}</span><a class="btn ghost" href="#/u/${p.id}">Профіль</a></div></article>`) : empty('Нікого не знайдено.');
  return html`${head('Каталог', 'Фрілансери')}${columns(aside, main)}`;
}

function newProject(q) {
  if (!S.me()) return empty('Щоб створити проєкт, увійдіть.', '#/login', 'Увійти');
  const to = q.get('to') && S.user(q.get('to'));
  return html`<div class="narrow">${head('Замовнику', to ? `Пропозиція для: ${to.name}` : 'Опишіть завдання')}
    <form class="card" data-form="project">
      ${to ? html`<input type="hidden" name="invitedId" value="${to.id}"><input type="hidden" name="type" value="project">`
        : field('Тип', html`<select name="type">${options([['project', 'Проєкт'], ['contest', 'Конкурс']], 'project')}</select>`)}
      ${field('Назва', html`<input name="title" required maxlength="120" placeholder="Наприклад: лендінг для кавʼярні">`)}
      ${field('Категорія', html`<select name="category" required>${options([['', 'Оберіть'], ...Object.keys(S.CATEGORIES).map((c) => [c, c])], '')}</select>`)}
      <p class="label">Навички (до 5)</p>${skillPicker([])}
      ${field('Опис завдання', html`<textarea name="desc" rows="7" required placeholder="Що треба зробити, приклади, вимоги"></textarea>`)}
      <div class="pair">${field('Бюджет, грн', html`<input type="number" name="budget" min="0" placeholder="Порожньо — договірна">`)}
      ${field('Прийом ставок', html`<select name="days">${options([['3', '3 дні'], ['7', '7 днів'], ['14', '14 днів'], ['30', '30 днів']], '7')}</select>`)}</div>
      ${field('Файли', html`<input type="file" name="files" multiple>`)}
      <label class="inline"><input type="checkbox" name="urgent" value="1">Терміново</label>
      <button class="btn orange">Опублікувати</button></form></div>`;
}

function auth() {
  return html`<div class="narrow">${head('Акаунт', 'Вхід і реєстрація')}
    <div class="card"><h3>Спробувати демо</h3><p class="muted">Перемикайтеся між ролями, щоб пройти шлях замовника та виконавця.</p>
      <div class="actions"><button class="btn" data-act="login" data-id="u-client">Увійти як замовник</button>
      <button class="btn" data-act="login" data-id="u-free">Увійти як виконавець</button>
      <button class="btn ghost" data-act="login" data-id="u-admin">Увійти як адмін</button></div></div>
    <form class="card" data-form="register"><h3>Новий демо-акаунт</h3>
      ${field('Імʼя', html`<input name="name" required autocomplete="name">`)}
      ${field('Пошта', html`<input type="email" name="email" required autocomplete="email">`)}
      ${field('Я', html`<select name="role">${options([['freelancer', 'Виконавець'], ['client', 'Замовник']], 'freelancer')}</select>`)}
      <p class="muted small">Пароль зʼявиться разом із базою даних. Зараз дані не залишають ваш браузер.</p>
      <button class="btn orange">Зареєструватися</button></form></div>`;
}

function settings() {
  const u = S.me();
  if (!u) return auth();
  const c = u.contacts;
  return html`<div class="narrow">${head('Акаунт', 'Редагувати профіль')}<form class="card" data-form="profile">
    <div class="pair">${field('Імʼя', html`<input name="name" value="${u.name}" required>`)}${field('Місто', html`<input name="city" value="${u.city}">`)}</div>
    ${field('Роль', html`<select name="role">${options([['freelancer', 'Виконавець'], ['client', 'Замовник']], u.role)}</select>`)}
    ${field('Спеціалізація', html`<input name="headline" value="${u.headline}">`)}
    ${field('Про себе', html`<textarea name="about" rows="5">${u.about}</textarea>`)}
    <p class="label">Навички</p>${skillPicker(u.skills)}
    <p class="label">Контакти (відкриваються лише обраній стороні)</p>
    ${field('Telegram', html`<input name="telegram" value="${c.telegram}">`)}${field('Телефон', html`<input type="tel" name="phone" value="${c.phone}">`)}${field('Пошта', html`<input type="email" name="email" value="${c.email}">`)}
    <button class="btn">Зберегти</button></form></div>`;
}

function messages(other) {
  const u = S.me();
  if (!u) return auth();
  const to = other && other !== u.id && S.user(other);
  const thread = to ? S.thread(to.id) : [];
  const list = S.dialogs();
  const aside = list.length ? html`<div class="card dialogs">${list.map((d) => { const a = S.user(d.other); return html`<a class="dialog ${d.other === other && 'on'}" href="#/messages/${a.id}">${avatar(a)}<span><strong>${a.name}</strong> ${d.unread > 0 && html`<span class="tag hot">${d.unread}</span>`}<br><span class="muted small clamp">${d.last.text}</span></span></a>`; })}</div>` : html`<div class="card muted">Діалогів ще немає.</div>`;
  const main = to ? html`<div class="card chat"><a href="#/u/${to.id}"><strong>${to.name}</strong></a>
      ${S.canSeeContacts(to.id) && contacts(to)}
      <div class="log">${thread.map((m) => html`<div class="msg ${m.from === u.id && 'mine'}"><div class="pre">${m.text}</div><small>${when(m.createdAt)}</small></div>`)}</div>
      <form class="send" data-form="message" data-id="${to.id}"><input name="text" required placeholder="Напишіть повідомлення" aria-label="Повідомлення" autocomplete="off"><button class="btn">Надіслати</button></form></div>`
    : empty('Оберіть діалог або напишіть комусь із його профілю.', '#/freelancers', 'До фрілансерів');
  return html`${head('Спілкування', 'Повідомлення')}${columns(aside, main)}`;
}

function notifications() {
  if (!S.me()) return auth();
  const list = S.notices();
  return html`<div class="narrow">${head('Акаунт', 'Сповіщення')}${list.length ? list.map((n) => html`<a class="card notice ${!n.read && 'picked'}" href="${n.link}">${n.text}<br><span class="muted small">${when(n.createdAt)}</span></a>`) : empty('Поки тихо.')}</div>`;
}

function myWork() {
  if (!S.me()) return auth();
  const { owned, bidded } = S.mine();
  const block = (title, list) => html`<h2>${title}</h2>${list.length ? list.map(projectCard) : html`<p class="muted">Порожньо.</p>`}`;
  return html`${head('Кабінет', 'Мої проєкти')}<div class="main">${block('Я замовник', owned)}${block('Я виконавець', bidded)}</div>`;
}

function adminPage() {
  if (!S.me()?.admin) return empty('Лише для адміністратора.', '#/login', 'Увійти');
  const d = S.adminData();
  return html`${head('Модерація', 'Адмінка')}<div class="main">
    <div class="grid">${[['Користувачі', d.users.length], ['Проєкти', d.projects.length], ['Ставки', d.bids], ['Скарги', d.reports.length]].map(([k, v]) => html`<div class="card"><p class="label">${k}</p><p class="big">${v}</p></div>`)}</div>
    <h2>Скарги</h2>${d.reports.length ? d.reports.map((r) => html`<div class="card between"><span>${r.reason} · <a href="${r.link}">переглянути</a> · від ${S.user(r.by).name}</span><button class="btn ghost" data-act="closeReport" data-id="${r.id}">Розглянуто</button></div>`) : html`<p class="muted">Скарг немає.</p>`}
    <h2>Користувачі</h2><div class="card scroll"><table><thead><tr><th>Імʼя</th><th>Роль</th><th>Пошта</th><th></th></tr></thead><tbody>${d.users.map((u) => html`<tr><td><a href="#/u/${u.id}">${u.name}</a></td><td>${u.admin ? 'Адмін' : u.role === 'client' ? 'Замовник' : 'Виконавець'}</td><td>${u.contacts.email}</td><td>${!u.admin && html`<button class="linkish" data-act="block" data-id="${u.id}">${u.blocked ? 'Розблокувати' : 'Заблокувати'}</button>`}</td></tr>`)}</tbody></table></div>
    <h2>Проєкти</h2><div class="card scroll"><table><thead><tr><th>Назва</th><th>Стан</th><th></th></tr></thead><tbody>${d.projects.map((p) => html`<tr><td><a href="#/p/${p.id}">${p.title}</a></td><td>${p.hidden ? 'Прихований' : STATUS[p.status]}</td><td><button class="linkish" data-act="hide" data-id="${p.id}">${p.hidden ? 'Показати' : 'Приховати'}</button></td></tr>`)}</tbody></table></div></div>`;
}

const rules = () => html`<div class="narrow">${head('Довідка', 'Як це працює')}<div class="card">
  <h3>Замовнику</h3><p>Опишіть завдання, отримайте ставки, оберіть виконавця. Після вибору відкриються контакти обох сторін.</p>
  <h3>Виконавцю</h3><p>Заповніть профіль і портфоліо, робіть ставки, спілкуйтеся в чаті. Відгуки після завершення угод формують ваш рейтинг.</p>
  <h3>Оплата</h3><p>Project X лише знайомить замовників з виконавцями. Платформа не приймає платежів, не зберігає гроші й не гарантує виконання угод. Умови оплати сторони узгоджують самі.</p>
  <h3>Безпека</h3><p>Домовляйтеся про етапи та оплату письмово. Не передавайте паролі й дані карток. Про підозрілі оголошення повідомляйте кнопкою «Поскаржитися».</p></div></div>`;

// ---------- шапка та маршрути ----------
function header(page) {
  const u = S.me(), n = u ? S.unread() : null;
  const link = (path, label, badge) => html`<a href="#/${path}" ${page === path && new Safe('aria-current="page"')}>${label}${badge > 0 && html` <span class="tag hot">${badge}</span>`}</a>`;
  return html`<div class="wrap bar">
    <a class="logo" href="#/projects">Project X<i></i></a>
    <button class="menu" data-act="menu" aria-label="Меню"><span></span><span></span><span></span></button>
    <nav>${link('projects', 'Проєкти')}${link('contests', 'Конкурси')}${link('freelancers', 'Фрілансери')}
      ${u && html`${link('my', 'Мої')}${link('messages', 'Повідомлення', n.messages)}${link('notifications', 'Сповіщення', n.notices)}${u.admin && link('admin', 'Адмінка')}`}
      <span class="who">${u ? html`<a href="#/u/${u.id}">${u.name}</a><button class="linkish" data-act="logout">Вийти</button>` : html`<a class="btn ghost" href="#/login">Увійти</a>`}
      <a class="btn" href="#/new">Створити проєкт</a></span></nav></div>`;
}

const parse = () => {
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const [page = '', id] = path.split('/');
  return { page: page || 'projects', id, q: new URLSearchParams(query) };
};

function render(keepScroll) {
  const { page, id, q } = parse();
  const views = {
    projects: () => feed('project', q), contests: () => feed('contest', q), p: () => projectPage(id), u: () => profile(id),
    freelancers: () => catalog(q), new: () => newProject(q), login: auth, settings, messages: () => messages(id),
    notifications, my: myWork, admin: adminPage, rules,
  };
  const body = (views[page] || (() => empty('Такої сторінки немає.', '#/projects', 'На головну')))();
  document.getElementById('header').innerHTML = header(page).s;
  document.body.classList.remove('nav-open');
  $app.innerHTML = body.s;
  if (!keepScroll) scrollTo(0, 0);
  const log = $app.querySelector('.log');
  if (log) log.scrollTop = log.scrollHeight;
}

let timer;
function toast(text) {
  const el = document.getElementById('toast');
  el.textContent = text; el.classList.add('show');
  clearTimeout(timer); timer = setTimeout(() => el.classList.remove('show'), 3500);
}
const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };

const ACTIONS = {
  login: (d) => { S.login(d.id); go('#/projects'); },
  logout: () => { S.logout(); go('#/projects'); },
  choose: (d) => confirm('Обрати цього виконавця? Контакти відкриються обом сторонам.') && S.choose(d.id, d.bid),
  withdraw: (d) => S.withdrawBid(d.id),
  finish: (d) => confirm('Позначити проєкт завершеним?') && S.finish(d.id),
  cancel: (d) => confirm('Закрити проєкт без вибору виконавця?') && S.cancel(d.id),
  removeWork: (d) => S.removeWork(d.id),
  report: (d) => { const reason = prompt('Що не так?'); if (reason) { S.report(d.link, reason); toast('Скаргу надіслано.'); } },
  block: (d) => S.toggleBlock(d.id),
  hide: (d) => S.toggleHide(d.id),
  closeReport: (d) => S.closeReport(d.id),
  reset: () => { if (confirm('Стерти всі демо-дані в цьому браузері?')) { S.resetDemo(); go('#/projects'); } },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  if (el.dataset.act === 'menu') { document.body.classList.toggle('nav-open'); return; }
  try {
    ACTIONS[el.dataset.act](el.dataset);
    if (!['login', 'logout', 'reset', 'report'].includes(el.dataset.act)) render(true);
  } catch (err) { toast(err.message); }
});

document.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target, data = new FormData(form), f = Object.fromEntries(data);
  if (form.dataset.filter) {
    const q = new URLSearchParams([...data].filter(([k, v]) => v && !(k === 'sort' && v === 'new')));
    go(`#/${form.dataset.filter}${q.size ? `?${q}` : ''}`);
    return;
  }
  try {
    const id = form.dataset.id;
    switch (form.dataset.form) {
      case 'register': S.register(f); go('#/settings'); return;
      case 'profile': S.updateProfile({ ...f, skills: data.getAll('skills') }); toast('Збережено.'); go(`#/u/${S.me().id}`); return;
      case 'project': {
        const files = data.getAll('files').map((x) => x.name).filter(Boolean);
        go(`#/p/${S.createProject({ ...f, files, skills: data.getAll('skills') })}`);
        return;
      }
      case 'bid': S.placeBid(id, f); toast('Збережено.'); break;
      case 'work': S.addWork(f); break;
      case 'review': S.addReview(id, f); break;
      case 'message': S.send(id, f.text); break;
    }
    render(true);
    if (form.dataset.form === 'message') $app.querySelector('.send input')?.focus();
  } catch (err) { toast(err.message); }
});

addEventListener('hashchange', () => render());
render();
