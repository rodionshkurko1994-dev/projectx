// Шар даних Project X.
// Зараз це демо: усе зберігається в localStorage браузера.
// Коли підключимо Supabase, зміниться лише цей файл — сторінки викликають тільки функції звідси.
// Перевірки прав тут дублюватимуться правилами RLS у базі.

export const DEMO = true;
const KEY = 'projectx-demo-v1';

export const CATEGORIES = {
  'Програмування': ['Створення сайтів', 'Інтернет-магазини', 'Верстка', 'Python', 'JavaScript', 'PHP', 'Боти та парсинг', 'Тестування'],
  'Дизайн та арт': ['Дизайн сайтів', 'UI/UX', 'Логотипи', 'Фірмовий стиль', 'Банери', 'Ілюстрації', 'Поліграфія', '3D-графіка'],
  'Переклади': ['Англійська мова', 'Переклад текстів', 'Німецька мова', 'Польська мова', 'Локалізація'],
  'Робота з текстами': ['Копірайтинг', 'Рерайтинг', 'Редагування', 'SEO-тексти', 'Набір текстів'],
  'Просування': ['SEO', 'SMM', 'Контекстна реклама', 'Таргетована реклама', 'Email-маркетинг'],
  'Фото, аудіо та відео': ['Обробка фото', 'Монтаж відео', 'Анімація', 'Озвучування', 'Фотозйомка'],
  'Мобільні додатки': ['Android', 'iOS', 'Flutter та React Native'],
  'Архітектура та інжиніринг': ['Архітектура', 'Дизайн інтерʼєрів', 'Креслення'],
  'Адміністрування': ['Налаштування серверів', 'Бази даних', 'Кібербезпека'],
  'Аутсорсинг та консалтинг': ['Бухгалтерія', 'Юридичні послуги', 'Бізнес-консультації', 'Рекрутинг'],
  'Послуги': ['Віртуальний асистент', 'Пошук інформації', 'Наповнення сайтів', 'Репетиторство'],
};

const now = () => new Date().toISOString();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const ago = (h) => new Date(Date.now() - h * 36e5).toISOString();
const inDays = (d) => new Date(Date.now() + d * 864e5).toISOString();

function seed() {
  const person = (id, name, role, extra = {}) => ({
    id, name, role, city: 'Київ', headline: '', about: '', skills: [], portfolio: [],
    contacts: { telegram: '', phone: '', email: '' }, blocked: false, sample: true, createdAt: ago(500), ...extra,
  });
  const project = (id, ownerId, title, category, skills, budget, desc, h, extra = {}) => ({
    id, ownerId, type: 'project', title, category, skills, budget, desc, files: [], urgent: false,
    status: 'open', performerId: null, invitedId: null, hidden: false, sample: true,
    createdAt: ago(h), deadline: inDays(7), ...extra,
  });
  return {
    session: null,
    users: [
      person('u-client', 'Демо-замовник', 'client', { contacts: { telegram: '@demo_client', phone: '', email: 'client@example.com' } }),
      person('u-free', 'Демо-виконавиця', 'freelancer', {
        headline: 'Вебдизайн та лендінги', about: 'Приклад профілю виконавця.', skills: ['UI/UX', 'Дизайн сайтів', 'Створення сайтів'],
        contacts: { telegram: '@demo_freelancer', phone: '', email: 'freelancer@example.com' },
      }),
      person('u-admin', 'Демо-адмін', 'client', { admin: true }),
    ],
    projects: [
      project('p1', 'u-client', 'Лендінг для кавʼярні', 'Програмування', ['Створення сайтів', 'Верстка'], 8000, 'Потрібна одна адаптивна сторінка: меню, фото, карта та форма бронювання столика.', 1, { urgent: true }),
      project('p2', 'u-client', 'Переклад каталогу англійською', 'Переклади', ['Англійська мова', 'Переклад текстів'], 2500, 'Близько 30 сторінок описів товарів. Важлива природна англійська.', 5),
      project('p3', 'u-client', 'Логотип для пекарні', 'Дизайн та арт', ['Логотипи', 'Фірмовий стиль'], 4000, 'Конкурс на логотип. Надішліть ідею або ескіз і посилання на роботу.', 20, { type: 'contest' }),
    ],
    bids: [], messages: [], reviews: [], notices: [], reports: [],
  };
}

let db;
try { db = JSON.parse(localStorage.getItem(KEY)); } catch { /* приватний режим */ }
if (!db) db = seed();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* лишаємо в памʼяті */ } };
const fail = (m) => { throw new Error(m); };
const byId = (list, id) => list.find((x) => x.id === id);
const need = () => me() || fail('Спершу увійдіть або зареєструйтесь.');
const clean = (s, max = 4000) => String(s ?? '').trim().slice(0, max);
const notify = (userId, text, link) => db.notices.unshift({ id: uid(), userId, text, link, read: false, createdAt: now() });

// ---------- акаунти ----------
export const me = () => { const u = byId(db.users, db.session); return u && !u.blocked ? u : null; };
export const user = (id) => byId(db.users, id);
export function login(id) {
  const u = byId(db.users, id) || fail('Немає такого акаунта.');
  if (u.blocked) fail('Цей акаунт заблоковано.');
  db.session = id; save();
}
export function logout() { db.session = null; save(); }
export function register({ name, role, email }) {
  name = clean(name, 60); email = clean(email, 120).toLowerCase();
  if (name.length < 2) fail('Вкажіть імʼя.');
  if (!/^\S+@\S+\.\S+$/.test(email)) fail('Перевірте адресу пошти.');
  if (db.users.some((u) => u.contacts.email === email)) fail('Така пошта вже зареєстрована.');
  const u = {
    id: uid(), name, role: role === 'client' ? 'client' : 'freelancer', city: '', headline: '', about: '', skills: [], portfolio: [],
    contacts: { telegram: '', phone: '', email }, blocked: false, createdAt: now(),
  };
  db.users.push(u); db.session = u.id; save();
}
export function updateProfile(f) {
  const u = need();
  u.name = clean(f.name, 60) || u.name;
  u.role = f.role === 'client' ? 'client' : 'freelancer';
  u.city = clean(f.city, 60); u.headline = clean(f.headline, 120); u.about = clean(f.about, 2000);
  u.skills = f.skills.slice(0, 20);
  u.contacts = { telegram: clean(f.telegram, 60), phone: clean(f.phone, 30), email: clean(f.email, 120) };
  save();
}
export function addWork({ title, url, desc }) {
  const u = need();
  if (!clean(title)) fail('Назвіть роботу.');
  if (url && !/^https?:\/\//i.test(url)) fail('Посилання має починатися з https://');
  u.portfolio.push({ id: uid(), title: clean(title, 100), url: clean(url, 300), desc: clean(desc, 500) }); save();
}
export function removeWork(id) { const u = need(); u.portfolio = u.portfolio.filter((w) => w.id !== id); save(); }

export function stats(userId) {
  const r = db.reviews.filter((x) => x.to === userId);
  return {
    count: r.length,
    rating: r.length ? r.reduce((s, x) => s + x.stars, 0) / r.length : 0,
    done: db.projects.filter((p) => p.status === 'done' && (p.performerId === userId || p.ownerId === userId)).length,
  };
}
export function freelancers({ q = '', category = '' } = {}) {
  q = q.toLowerCase();
  return db.users
    .filter((u) => u.role === 'freelancer' && !u.blocked)
    .filter((u) => !q || [u.name, u.headline, ...u.skills].join(' ').toLowerCase().includes(q))
    .filter((u) => !category || u.skills.some((s) => CATEGORIES[category]?.includes(s)))
    .sort((a, b) => stats(b.id).rating - stats(a.id).rating || stats(b.id).count - stats(a.id).count);
}
// Контакти видно лише власнику та другій стороні обраної угоди.
export function canSeeContacts(otherId) {
  const u = me();
  if (!u) return false;
  return u.id === otherId || db.projects.some((p) =>
    (p.ownerId === u.id && p.performerId === otherId) || (p.ownerId === otherId && p.performerId === u.id));
}

// ---------- проєкти та конкурси ----------
const visible = (p) => {
  const u = me();
  if (p.hidden && !u?.admin) return false;
  return !p.invitedId || [p.ownerId, p.invitedId].includes(u?.id) || !!u?.admin;
};
export const bidsOf = (projectId) => db.bids.filter((b) => b.projectId === projectId);
export const project = (id) => { const p = byId(db.projects, id); return p && visible(p) ? p : null; };
export function projects({ type = 'project', q = '', cats = [], budget, nobids, urgent, sort = 'new' } = {}) {
  q = q.toLowerCase();
  return db.projects
    .filter((p) => visible(p) && p.type === type && p.status === 'open')
    .filter((p) => !q || [p.title, p.desc, ...p.skills].join(' ').toLowerCase().includes(q))
    .filter((p) => !cats.length || cats.includes(p.category))
    .filter((p) => (!budget || p.budget) && (!nobids || !bidsOf(p.id).length) && (!urgent || p.urgent))
    .sort((a, b) => (sort === 'budget' ? b.budget - a.budget : b.createdAt.localeCompare(a.createdAt)));
}
export function mine() {
  const u = need();
  return {
    owned: db.projects.filter((p) => p.ownerId === u.id),
    bidded: db.projects.filter((p) => db.bids.some((b) => b.projectId === p.id && b.userId === u.id) || p.performerId === u.id || p.invitedId === u.id),
  };
}
export function createProject(f) {
  const u = need();
  const title = clean(f.title, 120), desc = clean(f.desc);
  if (title.length < 5) fail('Назва закоротка.');
  if (desc.length < 20) fail('Опишіть завдання детальніше (від 20 символів).');
  if (!CATEGORIES[f.category]) fail('Оберіть категорію.');
  const type = f.type === 'contest' ? 'contest' : 'project';
  const budget = Math.max(0, Math.round(Number(f.budget) || 0));
  if (type === 'contest' && !budget) fail('Для конкурсу вкажіть суму винагороди.');
  const p = {
    id: uid(), ownerId: u.id, type, title, desc, category: f.category, skills: f.skills.slice(0, 5), budget,
    files: f.files || [], urgent: !!f.urgent, status: 'open', performerId: null, invitedId: f.invitedId || null,
    hidden: false, createdAt: now(), deadline: inDays(Number(f.days) || 7),
  };
  db.projects.push(p);
  if (p.invitedId) notify(p.invitedId, `${u.name} пропонує вам проєкт «${title}»`, `#/p/${p.id}`);
  else {
    db.users.filter((x) => x.id !== u.id && x.role === 'freelancer' && x.skills.some((s) => p.skills.includes(s)))
      .forEach((x) => notify(x.id, `Новий проєкт за вашими навичками: «${title}»`, `#/p/${p.id}`));
  }
  save();
  return p.id;
}
export const isOpen = (p) => p.status === 'open' && new Date(p.deadline) > new Date();
export function placeBid(projectId, f) {
  const u = need(), p = project(projectId) || fail('Проєкт не знайдено.');
  if (u.role !== 'freelancer') fail('Ставки роблять виконавці. Роль можна змінити в профілі.');
  if (p.ownerId === u.id) fail('Не можна робити ставку на власний проєкт.');
  if (!isOpen(p)) fail('Прийом ставок завершено.');
  const text = clean(f.text, 2000), price = Math.round(Number(f.price) || 0), days = Math.round(Number(f.days) || 0);
  if (p.type === 'project' && (price <= 0 || days <= 0)) fail('Вкажіть ціну й термін.');
  if (text.length < 10) fail('Додайте коментар (від 10 символів).');
  if (f.url && !/^https?:\/\//i.test(f.url)) fail('Посилання має починатися з https://');
  const old = db.bids.find((b) => b.projectId === p.id && b.userId === u.id);
  const data = { price, days, text, url: clean(f.url, 300) };
  if (old) Object.assign(old, data);
  else {
    db.bids.push({ id: uid(), projectId: p.id, userId: u.id, createdAt: now(), ...data });
    notify(p.ownerId, `Нова ${p.type === 'contest' ? 'робота на конкурс' : 'ставка'} у «${p.title}»`, `#/p/${p.id}`);
  }
  save();
}
export function withdrawBid(id) {
  const u = need(), b = byId(db.bids, id);
  if (b?.userId !== u.id || project(b.projectId)?.status !== 'open') fail('Цю ставку вже не можна відкликати.');
  db.bids = db.bids.filter((x) => x !== b); save();
}
function own(projectId) {
  const u = need(), p = byId(db.projects, projectId);
  if (!p || p.ownerId !== u.id) fail('Це може зробити лише замовник.');
  return p;
}
export function choose(projectId, bidId) {
  const p = own(projectId), b = byId(db.bids, bidId);
  if (p.status !== 'open' || b?.projectId !== p.id) fail('Виконавця вже обрано.');
  p.status = 'working'; p.performerId = b.userId;
  notify(b.userId, `Вас обрано у «${p.title}». Контакти замовника відкрито.`, `#/p/${p.id}`);
  save();
}
export function finish(projectId) {
  const p = own(projectId);
  if (p.status !== 'working') fail('Проєкт не в роботі.');
  p.status = 'done';
  notify(p.performerId, `«${p.title}» завершено. Залиште відгук.`, `#/p/${p.id}`);
  save();
}
export function cancel(projectId) {
  const p = own(projectId);
  if (p.status !== 'open') fail('Закрити можна лише відкритий проєкт.');
  p.status = 'closed'; save();
}
export const reviewsFor = (userId) => db.reviews.filter((r) => r.to === userId).reverse();
export const reviewBy = (projectId, from) => db.reviews.find((r) => r.projectId === projectId && r.from === from);
export function addReview(projectId, { stars, text }) {
  const u = need(), p = byId(db.projects, projectId);
  if (p?.status !== 'done' || ![p.ownerId, p.performerId].includes(u.id)) fail('Відгук можна залишити після завершення угоди.');
  if (reviewBy(p.id, u.id)) fail('Ви вже залишили відгук.');
  if (clean(text).length < 5) fail('Напишіть кілька слів.');
  const to = u.id === p.ownerId ? p.performerId : p.ownerId;
  db.reviews.push({ id: uid(), projectId: p.id, from: u.id, to, stars: Math.min(5, Math.max(1, Number(stars) || 5)), text: clean(text, 1000), createdAt: now() });
  notify(to, `${u.name} залишає вам відгук`, `#/u/${to}`);
  save();
}

// ---------- повідомлення та сповіщення ----------
export function dialogs() {
  const u = need(), map = new Map();
  for (const m of db.messages) {
    if (m.from !== u.id && m.to !== u.id) continue;
    const other = m.from === u.id ? m.to : m.from;
    const d = map.get(other) || { other, unread: 0 };
    d.last = m;
    if (m.to === u.id && !m.read) d.unread++;
    map.set(other, d);
  }
  return [...map.values()].sort((a, b) => b.last.createdAt.localeCompare(a.last.createdAt));
}
export function thread(other) {
  const u = need();
  const list = db.messages.filter((m) => (m.from === u.id && m.to === other) || (m.from === other && m.to === u.id));
  list.forEach((m) => { if (m.to === u.id) m.read = true; });
  save();
  return list;
}
export function send(to, text) {
  const u = need();
  if (to === u.id || !byId(db.users, to)) fail('Немає отримувача.');
  if (!clean(text)) return;
  db.messages.push({ id: uid(), from: u.id, to, text: clean(text, 2000), read: false, createdAt: now() });
  save();
}
export const unread = () => ({
  messages: db.messages.filter((m) => m.to === db.session && !m.read).length,
  notices: db.notices.filter((n) => n.userId === db.session && !n.read).length,
});
export function notices() {
  const u = need();
  const list = db.notices.filter((n) => n.userId === u.id);
  const copy = list.map((n) => ({ ...n }));
  list.forEach((n) => { n.read = true; });
  save();
  return copy;
}

// ---------- скарги та модерація ----------
export function report(link, reason) {
  const u = need();
  if (!clean(reason)) return;
  db.reports.unshift({ id: uid(), by: u.id, link, reason: clean(reason, 500), createdAt: now() });
  save();
}
const admin = () => (me()?.admin ? true : fail('Лише для адміністратора.'));
export function adminData() { admin(); return { users: db.users, projects: db.projects, reports: db.reports, bids: db.bids.length }; }
export function toggleBlock(id) { admin(); const u = byId(db.users, id); if (u && !u.admin) u.blocked = !u.blocked; save(); }
export function toggleHide(id) { admin(); const p = byId(db.projects, id); if (p) p.hidden = !p.hidden; save(); }
export function closeReport(id) { admin(); db.reports = db.reports.filter((r) => r.id !== id); save(); }
export function resetDemo() { db = seed(); save(); }
