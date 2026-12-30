for (const box of document.querySelectorAll('.share')) {
  const { url, title } = box.dataset;
  const copy = box.querySelector('[data-copy]');
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(url); copy.textContent = 'Скопійовано ✓'; }
    catch { prompt('Скопіюйте посилання:', url); return; }
    setTimeout(() => { copy.textContent = 'Копіювати посилання'; }, 2000);
  });
  if (navigator.share) {
    const more = box.querySelector('[data-native]');
    more.hidden = false;
    more.addEventListener('click', () => navigator.share({ title, url }).catch(() => {}));
  }
}
