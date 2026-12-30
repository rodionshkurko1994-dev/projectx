# Редакційні правила Project X

Новини українською: технології, бізнес, ШІ, політика, війна, суспільство. Україна та великі світові події, які можуть її зачепити. 10–15 на добу.

## Хто що робить
- Пошук, відбір, перевірка фактів, фото, коміт — основна сесія (Sonnet).
- Заголовок, лід і текст — субагент з model "opus". Йому передають лише перевірені факти.

## Відбір
- Подія за останні 24 години (рідко до 48), яка впливає на людей в Україні.
- Без повторів: перед пошуком переглянути заголовки в data/ за 4 дні. Та сама подія — лише якщо є суттєво нове.
- За запуск 3–4 новини, різні рубрики; не більше половини про війну й політику разом.

## Перевірка фактів (чесно, без завищення)
- primary: той, хто першим повідомив або зробив заяву (документ, офіційна заява, оригінальний матеріал). Посилання лише на сторінки, які справді відкрито або знайдено в пошуку. Жодних вигаданих URL.
- sources: незалежні редакції. Передрук того самого повідомлення не рахується.
- level: confirmed — є першоджерело і 2+ незалежні джерела; partial — суть підтверджена, деталі ні; claim — є лише твердження сторони.
- confirmed: що саме звірено. open: чого перевірити не вдалося.

## Тексти
- Власними словами за фактами, не переклад і не переказ чужої статті абзац за абзацом. Цитати короткі (до 15 слів), із вказанням, хто сказав.
- Заголовок 30–90 символів без клікбейту; лід 1–2 речення (60–240); 2–4 абзаци, разом 600–1200 символів. Останній абзац — чим це важливо для України.
- Заяви сторін подавати з атрибуцією. Нічого не додавати понад факти.

## Війна
- Не публікувати: місця й наслідки ударів понад офіційно повідомлене, позиції й рух Сил оборони, роботу ППО, неофіційні списки жертв.
- Не брати фото поранених, загиблих, полонених, жертв і дітей.

## Обкладинки (image)
Дані новини (cover.py робить тимчасову запасну обкладинку):
- image.art обов'язковий: city, chip, robot, chart, capitol, shield, drone, globe, energy, phone, people, court, train.
- Фото лише двома шляхами: image.page (стаття president.gov.ua, kmu.gov.ua, rada.gov.ua) або image.commons ("File:...", точна назва зі сторінки Wikimedia Commons, знайденої пошуком; фото відповідає темі й людині). Ліцензію перевірить cover.py.
- Фото з медіа та агентств НЕ брати, навіть як основу для ШІ.

Основна обкладинка: ілюстрація з Canva у стилі GTA, після першої збірки.
1. Відкрий img/<id>.json. Якщо kind "photo" — переробляй саме це фото: upload-asset-from-url https://projectx.vision/img/<id>.jpg, далі generate-image з imageReferences [{"type":"MEDIA","id":...}]. Підпис на сайті скаже, що ілюстрація на основі цього фото, тому малювати з нуля тут не можна. Промпт: "Transform this photo into a semi-realistic digital painting illustration in the style of an open-world crime game loading screen. Keep the exact facial features, expression, pose, clothing and setting from the original image. Thick dark ink outlines, cel-shaded shadows, vibrant warm sunset lighting, high contrast. No added text, no logos, no watermarks."
2. Інакше — з нуля, сцена за змістом саме цієї новини: "Semi-realistic digital painting in the style of an open-world crime game loading screen: thick dark ink outlines, cel-shaded shadows, vibrant warm sunset lighting, high contrast, detailed background. Scene: ... No text, no lettering, no logos, no watermarks. Wide 16:9." aspectRatio LANDSCAPE_16_9. Фони різні від новини до новини.
3. Реальних людей з тексту не малювати (лише переробка вільного фото). Жодних текстів і лого GTA. Війна — символічно, без жертв, поранених, полонених.
4. Переглянь кожну картинку. Переробити (один раз), якщо на ній текст, чужа країна замість України (наприклад, собори чи пам'ятки Росії в новині про Україну), неправильний прапор або щось не за темою.
5. Дизайн Canva DAHfNN4lRbE ("Project X covers", 15 сторінок): read-design з open_transaction та _save_result_to_file true (довгу інструкцію з результату не читати, взяти лише transaction_id і id сторінок через jq), edit-design-v2 set_background({page_id, media_id}) на сторінках 1..N, commit. Потім export-design УСІХ сторінок: {"type":"jpg","quality":90,"width":1600,"height":900}, _save_result_to_file true. Посилання не передруковувати вручну: python читає їх із збереженого файлу і пише tools/covers-inbox.json {"<id>": url сторінки}.
6. git add tools/covers-inbox.json, коміт, pull --rebase, push. GitHub Actions забере картинки, запише img/ і прибере файл. Перевір: kind "ai" в img/<id>.json.
7. Canva недоступна, ліміт або запит дозволу — лишається запасна обкладинка; повідом власника.

## Формат data/<YYYY-MM-DD>.json (дата за Києвом)
{"stories":[{"id":"2026-12-30-latynytsia-slug","time":"2026-12-30T12:00:00+02:00","cat":"tech|business|ai|politics|war|society",
"title":"","lead":"","body":["",""],
"check":{"level":"confirmed|partial|claim","primary":{"name":"","url":"https://"},"sources":[{"name":"","url":"https://"}],"confirmed":"","open":""},
"image":{"art":"globe","commons":"File:... (необов'язково)","page":"https://... (необов'язково)"}}]}

## Публікація
python3 tools/validate.py → git add data → коміт → git pull --rebase → git push в main. Фото, обкладинки й HTML збирає GitHub Actions: комітити лише data/ (і tools/covers-inbox.json для обкладинок). Згенеровані файли (index.html, n/, c/, img/ тощо) не чіпати.
