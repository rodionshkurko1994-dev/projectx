/* Cover objects: a library of pre-drawn monochrome glyphs (100×100) placed at the hub of the web.
   The object is picked by the story's topic: explicit `st.obj` > keyword rules > category fallback.
   Style: heavy black outline, square joins, one grey fill, a few solid-black accents. */
const OBJ_G='#cfcfca',OBJ_W='#fafaf8',OBJ_K='#0b0b0b';
const OBJ={
parliament:`<path d="M10 40L50 12L90 40Z" fill="${OBJ_G}"/><path d="M24 50V78M42 50V78M58 50V78M76 50V78"/><path d="M12 86H88M18 78H82"/><circle cx="50" cy="30" r="4" fill="${OBJ_K}" stroke="none"/>`,
scales:`<path d="M50 20V80M30 84H70M18 30H82"/><path d="M18 30L6 58H30Z" fill="${OBJ_G}"/><path d="M82 30L70 58H94Z" fill="${OBJ_G}"/><circle cx="50" cy="16" r="5" fill="${OBJ_K}" stroke="none"/>`,
coin:`<circle cx="50" cy="50" r="38" fill="${OBJ_G}"/><circle cx="50" cy="50" r="27"/><path d="M40 38C40 28 60 28 60 38C60 48 40 52 40 62C40 72 60 72 60 62" stroke-width="5"/><path d="M33 47H67M33 55H67" stroke-width="4"/>`,
chart:`<path d="M14 14V86H88"/><rect x="24" y="58" width="14" height="28" fill="${OBJ_G}"/><rect x="44" y="46" width="14" height="40" fill="${OBJ_G}"/><rect x="64" y="34" width="14" height="52" fill="${OBJ_G}"/><path d="M22 46L44 30L56 38L84 14M68 14H84V30" stroke-width="5"/>`,
bank:`<path d="M10 36L50 12L90 36Z" fill="${OBJ_G}"/><path d="M22 44V74M40 44V74M60 44V74M78 44V74" stroke-width="7"/><path d="M12 84H88M16 76H84"/><circle cx="50" cy="28" r="5" fill="${OBJ_W}"/>`,
bolt:`<path d="M58 8L22 56H46L38 92L78 40H54Z" fill="${OBJ_G}"/>`,
pylon:`<path d="M50 8L28 92M50 8L72 92M20 30H80M36 62H64M32 76H68M28 92H72"/><path d="M36 62L62 30M64 62L38 30" stroke-width="3"/><path d="M20 30L8 42M80 30L92 42" stroke-width="3"/>`,
solar:`<path d="M16 46H84L92 76H8Z" fill="${OBJ_G}"/><path d="M33 46L29 76M50 46V76M67 46L71 76M12 61H88" stroke-width="3"/><path d="M50 76V90M34 90H66"/><circle cx="50" cy="24" r="8" fill="${OBJ_K}" stroke="none"/><path d="M50 8V12M34 24H38M62 24H66M38 12L41 15M62 12L59 15" stroke-width="3"/>`,
flame:`<path d="M50 6Q64 28 74 46Q84 70 64 84Q50 94 36 84Q16 70 28 48Q32 60 40 60Q34 32 50 6Z" fill="${OBJ_G}"/><path d="M50 52Q62 64 58 76Q50 84 42 76Q38 64 50 52Z" fill="${OBJ_K}" stroke="none"/>`,
chip:`<path d="M38 12V28M50 12V28M62 12V28M38 72V88M50 72V88M62 72V88M12 38H28M12 50H28M12 62H28M72 38H88M72 50H88M72 62H88"/><rect x="26" y="26" width="48" height="48" fill="${OBJ_G}"/><rect x="39" y="39" width="22" height="22" fill="${OBJ_K}" stroke="none"/>`,
phone:`<rect x="28" y="8" width="44" height="84" rx="7" fill="${OBJ_G}" stroke-linejoin="round"/><rect x="35" y="20" width="30" height="52" fill="${OBJ_W}" stroke-width="3"/><circle cx="50" cy="82" r="3.5" fill="${OBJ_K}" stroke="none"/><path d="M44 14H56" stroke-width="3"/>`,
rocket:`<path d="M50 6Q72 24 66 56L58 70H42L34 56Q28 24 50 6Z" fill="${OBJ_G}"/><circle cx="50" cy="34" r="7" fill="${OBJ_W}"/><path d="M34 50L20 68H34M66 50L80 68H66" fill="${OBJ_K}"/><path d="M44 76L50 92L56 76" fill="${OBJ_K}"/>`,
lock:`<path d="M34 44V32Q34 12 50 12Q66 12 66 32V44"/><rect x="22" y="44" width="56" height="44" fill="${OBJ_G}"/><circle cx="50" cy="62" r="6" fill="${OBJ_K}" stroke="none"/><path d="M50 66V78" stroke-width="6"/>`,
globe:`<circle cx="50" cy="50" r="38" fill="${OBJ_G}"/><ellipse cx="50" cy="50" rx="17" ry="38"/><path d="M12 50H88M19 30H81M19 70H81" stroke-width="3.5"/>`,
doc:`<path d="M22 8H60L78 26V92H22Z" fill="${OBJ_W}"/><path d="M60 8V26H78"/><path d="M32 42H66M32 54H66M32 66H48" stroke-width="4"/><path d="M58 84L82 58L90 66L66 90L54 92Z" fill="${OBJ_K}"/>`,
exchange:`<path d="M12 34H80M62 16L82 34L62 52"/><path d="M88 68H20M38 50L18 68L38 86"/><circle cx="50" cy="34" r="0"/>`,
people:`<circle cx="22" cy="42" r="8" fill="${OBJ_G}"/><path d="M8 80V70Q8 58 22 58Q30 58 34 62"/><circle cx="78" cy="42" r="8" fill="${OBJ_G}"/><path d="M92 80V70Q92 58 78 58Q70 58 66 62"/><circle cx="50" cy="32" r="12" fill="${OBJ_K}" stroke="none"/><path d="M28 88V74Q28 54 50 54Q72 54 72 74V88Z" fill="${OBJ_G}"/>`,
house:`<path d="M10 50L50 16L90 50"/><path d="M22 44V86H78V44" fill="${OBJ_G}"/><rect x="42" y="58" width="16" height="28" fill="${OBJ_K}" stroke="none"/><path d="M68 28V16H78V36" stroke-width="4"/>`,
ball:`<circle cx="50" cy="50" r="38" fill="${OBJ_W}"/><path d="M50 38L61 46L57 59H43L39 46Z" fill="${OBJ_K}"/><path d="M50 38V14M61 46L83 38M57 59L70 78M43 59L30 78M39 46L17 38" stroke-width="4"/>`,
trophy:`<path d="M28 12H72V40Q72 62 50 62Q28 62 28 40Z" fill="${OBJ_G}"/><path d="M28 22H14Q12 44 30 48M72 22H86Q88 44 70 48"/><path d="M50 62V76"/><rect x="32" y="76" width="36" height="14" fill="${OBJ_K}" stroke="none"/>`,
mask:`<path d="M16 18H84V46Q84 76 50 90Q16 76 16 46Z" fill="${OBJ_G}"/><path d="M28 40Q36 30 44 40M56 40Q64 30 72 40" stroke-width="5"/><path d="M30 60Q50 80 70 60" stroke-width="5"/>`,
shield:`<path d="M50 8L86 22V50Q86 76 50 92Q14 76 14 50V22Z" fill="${OBJ_G}"/><path d="M32 50L45 63L69 37" stroke-width="7"/>`,
cross:`<path d="M36 10H64V36H90V64H64V90H36V64H10V36H36Z" fill="${OBJ_G}"/>`,
book:`<path d="M50 22Q32 12 10 18V76Q32 70 50 80Q68 70 90 76V18Q68 12 50 22Z" fill="${OBJ_G}"/><path d="M50 22V80"/><path d="M20 34Q34 32 42 36M20 46Q34 44 42 48M58 36Q66 32 80 34M58 48Q66 44 80 46" stroke-width="3.5"/>`,
train:`<path d="M22 12H78V70Q78 80 68 80H32Q22 80 22 70Z" fill="${OBJ_G}"/><rect x="31" y="22" width="38" height="24" fill="${OBJ_W}" stroke-width="4"/><circle cx="35" cy="62" r="4" fill="${OBJ_K}" stroke="none"/><circle cx="65" cy="62" r="4" fill="${OBJ_K}" stroke="none"/><path d="M34 80L24 92M66 80L76 92M14 92H86"/>`,
car:`<path d="M8 64V50L22 46L34 28H66L78 46L92 50V64Z" fill="${OBJ_G}"/><path d="M38 34L30 46H48V34ZM54 34V46H72L62 34Z" fill="${OBJ_W}" stroke-width="3.5"/><circle cx="29" cy="66" r="10" fill="${OBJ_K}"/><circle cx="71" cy="66" r="10" fill="${OBJ_K}"/>`,
plane:`<path d="M50 6L58 36L92 58V68L58 60L56 78L68 86V92L50 88L32 92V86L44 78L42 60L8 68V58L42 36Z" fill="${OBJ_G}"/>`,
ship:`<path d="M10 58H90L78 80H22Z" fill="${OBJ_G}"/><path d="M30 58V40H70V58M44 40V24H56V40"/><path d="M6 90Q18 84 30 90T54 90T78 90T94 88" stroke-width="4"/>`,
cloud:`<circle cx="64" cy="34" r="14" fill="${OBJ_G}"/><path d="M64 8V12M64 56V60M38 34H42M86 34H90M46 16L49 19M82 16L79 19M82 52L79 49" stroke-width="3.5"/><path d="M26 86H72Q90 86 90 70Q90 54 72 54Q68 40 52 42Q40 42 36 54Q16 56 16 72Q16 86 26 86Z" fill="${OBJ_W}"/>`,
wheat:`<path d="M50 94V30"/><path d="M50 42Q32 38 28 20Q46 22 50 42ZM50 62Q32 58 28 40Q46 42 50 62ZM50 82Q32 78 28 60Q46 62 50 82ZM50 42Q68 38 72 20Q54 22 50 42ZM50 62Q68 58 72 40Q54 42 50 62ZM50 82Q68 78 72 60Q54 62 50 82ZM50 30Q42 18 50 6Q58 18 50 30Z" fill="${OBJ_K}" stroke-width="3"/>`,
megaphone:`<path d="M12 40H30L68 18V74L30 56H12Z" fill="${OBJ_G}"/><path d="M28 56L34 82H46L42 62"/><path d="M76 36Q82 46 76 56M82 28Q94 46 82 64" stroke-width="4"/>`,
magnifier:`<circle cx="42" cy="42" r="26" fill="${OBJ_W}"/><path d="M62 62L88 88" stroke-width="11"/><path d="M28 36Q32 28 42 26" stroke-width="4"/>`,
news:`<path d="M12 16H68V84H20Q12 84 12 76Z" fill="${OBJ_G}"/><path d="M68 34H88V76Q88 84 80 84H68"/><path d="M22 28H58" stroke-width="8"/><path d="M22 44H58M22 56H58M22 68H44" stroke-width="3.5"/>`,
prison:`<rect x="14" y="14" width="72" height="72" fill="${OBJ_G}"/><path d="M32 14V86M50 14V86M68 14V86" stroke-width="6"/>`
};
/* order matters: first matching rule wins; text = lowercased title + lead + category */
const OBJ_RULES0=[
['exchange',/обмін|полонен|репатріац|повернення тіл|повернули додому/],
['prison',/в'язн|вʼязн|колонія|слідчий ізолятор|арешт|затрим/],
['scales',/суд\b|суду|судо|вирок|прокур|набу|сап\b|хабар|корупц|адвокат|слідств|підозр|позов/],
['lock',/кібер|хакер|шахрай|витік|злам|фішинг|приватност|персональн/],
['rocket',/космос|космічн|ракета-носій|spacex|nasa|starship|супутник/],
['chip',/штучн\w* інтелект|\bші\b|нейромереж|чіп|процесор|openai|chatgpt|nvidia|google|microsoft|apple|meta\b|алгоритм|роботи/],
['phone',/смартфон|застосунок|додаток|\bдія\b|telegram|телеграм|месенджер|соцмереж|whatsapp|tiktok|інтернет/],
['pylon',/лінії електропередач|\bлеп\b|підстанц|укренерго|енергосистем|мереж/],
['solar',/сонячн|генератор|павербанк|відновлюван|вітрова/],
['bolt',/світло|електроенерг|електрик|відключен|енергетик|енергетичн|аес\b|атомн|тариф на електро/],
['flame',/газ\b|газу|нафт|пальне|бензин|дизел|опалення|нафтогаз/],
['wheat',/зерн|аграр|врожай|пшениц|експорт продовольств|ферме|фермер|сільськогосп/],
['ship',/порт|чорне море|чорномор|судноплав|контейнер|корабл/],
['plane',/літак|авіа|аеропорт|авіакомпан|політ\b|рейс/],
['train',/залізни|укрзалізниц|потяг|поїзд|електричк|метро|автобус|перевезен/],
['car',/авто|електромобіл|дорог|водії|\bтесла|tesla|паркуван|штраф за швидкість/],
['cross',/лікар|медичн|медицин|здоровʼ|здоров'я|вакцин|лікарн|пацієнт|хвороб|грип|епідем/],
['book',/школ|універс|освіт|студент|вчител|вчитель|нмт|абітурієнт|наука|науков|дослідженн/],
['house',/житл|квартир|оренд|будинк|іпотек|нерухом|комунальн|жкг/],
['cloud',/погод|клімат|екологі|шторм|снігопад|мороз|спека|повінь|зміна клімату/],
['ball',/футбол|баскетбол|wta|atp|світолін|теніс|матч|чемпіонат|збірна|динамо|шахтар|ліга чемпіонів|баскетбол|теніс|uefa|ла ліга/],
['trophy',/олімпі|кубок|медал|переможець|чемпіон|турнір|спорт/],
['mask',/театр|фільм|кіно|концерт|музик|співак|артист|виставк|культур|премі[яї]|серіал|книг|письменник/],
['shield',/всу\b|армі|оборон|нато\b|мобілізац|військов|зброя|озброєн|безпек|захист|генштаб|фронт/],
['doc',/переговор|угод|меморандум|підпис|саміт|дипломат|зустріч лідерів|мирн|санкці|резолюці|договір/],
['megaphone',/заяв|пресконференц|звернен|виступ|інтерв'ю|інтервʼю|прокоментув/],
['coin',/гривн|курс валют|курс долара|податк|бюджет|ціни|подорожч|інфляц|зарплат|пенсі|виплат|субсиді|кредит|мвф|борг|економік/],
['chart',/ринок|біржа|ввп|зростання|банк|нбу|акції|інвест|прибуток|бізнес|компанія/],
['parliament',/верховн|рада\b|ради\b|раді\b|закон|депутат|вибор|уряд|кабмін|президент|зеленськ|мінiстр|міністр|парламент|політик|партія/],
['globe',/світ|oон|оон\b|євросоюз|єс\b|сша|китай|європ|міжнародн|g7|g20|трамп|байден|путін|кремл|росі/],
['people',/суспільств|громад|люди|українці|населення|волонтер|переселен|біженц/],
['magnifier',/перевірк|розслідуван|фейк|дезінформ/]
];
const OBJ_RULES=OBJ_RULES0.map(([k,re])=>[k,new RegExp('(?<![а-яіїєґa-z0-9])(?:'+re.source.replace(/\\b/g,'(?![а-яіїєґa-z0-9])')+')','i')]);
const OBJ_CAT={'Політика':'parliament','Економіка':'coin','Енергетика':'bolt','Технології':'chip','Світ':'globe','Суспільство':'people','Спорт':'ball','Культура':'mask','Оборона':'shield'};
function pickObject(st){
  if(st.obj&&OBJ[st.obj])return st.obj;
  const t=(String(st.title||'')+' '+String(st.lead||'')).toLowerCase();
  for(const [k,re] of OBJ_RULES){if(re.test(t))return k;}
  return OBJ_CAT[st.cat]||'news';
}
function objectSVG(key){
  return `<g fill="none" stroke="${OBJ_K}" stroke-width="5" stroke-linejoin="miter" stroke-linecap="square">${OBJ[key]||OBJ.news}</g>`;
}
