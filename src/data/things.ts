import type { ImageSource } from 'expo-image';

import type { Tone } from '@/theme';

export type Focus = { cx: number; cy: number; span: number };

export type Shot = {
  src: number | ImageSource;
  w: number;
  h: number;
  bg: string;
  /** Края снимка растворены, фон продолжает экран. */
  free?: boolean;
  video?: boolean;
  /** Кадр, который виден, пока видео грузится или не играет. */
  poster?: number | ImageSource;
  /** Тон стекла, если снимок выбивается из тона вещи. */
  tone?: Tone;
  full?: Focus;
  half?: Focus;
  tile?: Focus;
};

export const cats = {
  tech: 'Техника',
  shoes: 'Обувь',
  wear: 'Одежда',
  watch: 'Часы',
  ride: 'Транспорт',
  home: 'Дом',
  music: 'Музыка',
  books: 'Книги',
  sport: 'Спорт',
  other: 'Другое',
} as const;

export type Cat = keyof typeof cats;

/** Темы: вещи собирает не полка в магазине, а то, что с ними было. */
export const themes = {
  kin: 'Достались от своих',
  mend: 'Чинили, а не выбросили',
  winters: 'Пережили много зим',
  open: 'Ищут нового хозяина',
} as const;

export type Theme = keyof typeof themes;

/** «Ищут нового хозяина» собирается сама: это вещи, которые хозяин готов менять. */
export const inTheme = (t: Thing, id: Theme) => (id === 'open' ? !!t.open : !!t.themes?.includes(id));

/** Одна история вещи: что случилось, когда и чем это видно. Снимков сколько угодно. */
export type Story = {
  id: string;
  /** Кто рассказывает. Вещь может сменить хозяина, а рассказ останется за автором. */
  by: string;
  year: number;
  /** Когда записали: для порядка внутри года. */
  at?: number;
  /** Точная дата, если она есть: «12 мар 2024» или «Сегодня». */
  when?: string;
  /** Пусто, если хозяин пока только показал вещь. */
  title: string;
  text?: string;
  shots: Shot[];
  /** Вещь перешла из рук в руки: что за неё отдали и кому. */
  swap?: { gave: Shot; name: string; to: string };
};

export type Comment = { id: string; by: string; text: string; ago: string };

export type Thing = {
  id: string;
  owner: string;
  name: string;
  cat: Cat;
  /** Слова, по которым вещь ищут, но которых нет в названии. */
  tags?: string;
  tone: Tone;
  /** Высота плитки в ленте относительно ширины. */
  ratio: number;
  /** Хозяин не против обмена. По умолчанию нет. */
  open?: boolean;
  /** Видит только хозяин. */
  secret?: boolean;
  /** Какая история даёт обложку, если хозяин выбрал не самую свежую. */
  front?: string;
  themes?: Theme[];
  /** Когда вещь последний раз обновляли: «4 ч назад». */
  ago?: string;
  /** Сколько сердец без моего. */
  likes?: number;
  comments?: Comment[];
  /** Демо: на какие вопросы хозяин уже придумал ответ. */
  talk?: { q: string; title: string; text: string }[];
  /** Сначала свежие. Последняя в списке та, с которой всё началось. */
  stories: Story[];
};

/** История, которая даёт вещи обложку: выбранная хозяином или самая свежая со снимком. */
export const lead = (t: Thing): Story => t.stories.find((s) => s.id === t.front && s.shots.length) ?? t.stories.find((s) => s.shots.length) ?? t.stories[0];
export const cover = (t: Thing): Shot => lead(t).shots[0];
/** Сколько историй рассказано: снимок без слов ещё не история. */
export const told = (t: Thing) => t.stories.filter((s) => s.title).length;
export const since = (t: Thing) => t.stories[t.stories.length - 1].year;
export const whenOf = (s: Story) => s.when ?? String(s.year);

/** Деталь крупно: обычный снимок, который просто закрывает кадр. */
export const close = (src: number, w: number, h: number): Shot => ({ src, w, h, bg: '#22231f' });

/** Лица для аватарок. Это случайные люди из демо-набора 919, не сами герои. */
const portrait = (src: number): Shot => close(src, 276, 276);

/** `face` аватар, `fav` любимая вещь: её размытый снимок лежит под шапкой профиля. Имена в нужных формах: «У Тимура», «С Тимуром». */
export type Person = {
  name: string; of: string; by: string; nick: string; city?: string; face?: Shot; fav?: string; bio?: string; she?: boolean; fans: number; follows: number;
  /** Демо: чем ответит, если ему написать. */
  hello: string;
};

/** Кого: «Даника», «Олю». */
export const whom = (p: Person) => (p.she ? p.name.replace(/я$/, 'ю').replace(/а$/, 'у') : p.of);

export const people: Record<string, Person> = {
  danik: { name: 'Даник', of: 'Даника', by: 'Даником', nick: 'danik', city: 'Алматы', face: portrait(require('@/assets/people/danik.webp')), fav: 'apo', bio: 'Фототехника, путешествия, хорошие вещи с историей. Снимаю на плёнку, иногда на цифру', fans: 148, follows: 62, hello: 'Привет! Спрашивай, про любую вещь расскажу' },
  timur: { name: 'Тимур', of: 'Тимура', by: 'Тимуром', nick: 'timur.walks', city: 'Алматы', face: portrait(require('@/assets/people/timur.webp')), fav: 'fracap', bio: 'Хожу пешком, поэтому ботинки', fans: 57, follows: 40, hello: 'Привет! Если про обмен, я в городе до субботы' },
  rustam: { name: 'Рустам', of: 'Рустама', by: 'Рустамом', nick: 'rustam.chinit', city: 'Алматы', face: portrait(require('@/assets/people/rustam.webp')), fav: 'loake', bio: 'Чиню, а не выбрасываю', fans: 93, follows: 21, hello: 'Здравствуй. Присылай фото, посмотрю, что можно починить' },
  olya: { name: 'Оля', of: 'Оли', by: 'Олей', nick: 'olya', city: 'Алматы', face: portrait(require('@/assets/people/olya.webp')), fav: 'desert-olya', bio: 'Краду вещи у брата', she: true, fans: 212, follows: 180, hello: 'Приветик! Только брату не говори, что мы общались' },
  mark: { name: 'Марк', of: 'Марка', by: 'Марком', nick: 'mark', city: 'Алматы', face: portrait(require('@/assets/people/me.webp')), fav: 'tripod', bio: 'Фото, часы и всё, что тикает, щёлкает или когда-то молчало', fans: 64, follows: 12, hello: 'Привет! Спрашивай, расскажу всё, что помню' },
  aru: { name: 'Аружан', of: 'Аружан', by: 'Аружан', nick: 'aruzhan', city: 'Алматы', face: portrait(require('@/assets/people/aru.webp')), fav: 'boombox', bio: 'Дедова техника и громкая музыка', she: true, fans: 88, follows: 35, hello: 'Привет! Если про бумбокс, он теперь живёт у меня' },
  gleb: { name: 'Глеб', of: 'Глеба', by: 'Глебом', nick: 'gleb', city: 'Астана', face: portrait(require('@/assets/people/gleb.webp')), bio: 'Смотрю, но не трогаю', fans: 19, follows: 74, hello: 'Привет. У меня пока нет вещей, зато есть вопросы' },
  masha: { name: 'Маша', of: 'Маши', by: 'Машей', nick: 'masha.reads', city: 'Алматы', face: portrait(require('@/assets/people/masha.webp')), bio: 'Читаю истории вслух коту', she: true, fans: 41, follows: 90, hello: 'Привет! Расскажешь ещё одну историю?' },
  sam: { name: 'Сэм', of: 'Сэма', by: 'Сэмом', nick: 'sam', city: 'Алматы', face: portrait(require('@/assets/people/sam.webp')), bio: 'Всё лучшее нахожу на барахолке', fans: 33, follows: 51, hello: 'Салют! Чем помочь?' },
  mila: { name: 'Мила', of: 'Милы', by: 'Милой', nick: 'mila.expo', city: 'Алматы', face: portrait(require('@/assets/people/mila.webp')), bio: 'Делаю маленькие выставки про обычные вещи', she: true, fans: 120, follows: 64, hello: 'Привет! Собираю вещи для выставки, расскажи про свою' },
  artur: { name: 'Артур', of: 'Артура', by: 'Артуром', nick: 'artur_zabiru', face: portrait(require('@/assets/people/artur.webp')), fans: 2, follows: 310, hello: 'Здравствуйте, ещё актуально?' },
  // Команда сервиса: лица нет, вместо него глаза.
  thingo: { name: 'THINGO', of: 'THINGO', by: 'THINGO', nick: 'thingo', fans: 0, follows: 0, hello: 'Прочитали. Спасибо, что пишешь' },
};

/** Новичок: имя и лицо как будто пришли из Telegram вместе со входом. */
export const newcomer = { name: 'Илья', nick: 'ilya', face: portrait(require('@/assets/people/ilya.webp')) };

export const m10a: Shot = {
  src: require('@/assets/things/m10a.webp'), w: 1280, h: 853, bg: '#060606', free: true,
  full: { cx: 892, cy: 391, span: 480 }, half: { cx: 850, cy: 420, span: 620 }, tile: { cx: 850, cy: 420, span: 620 },
};
export const m10b: Shot = {
  src: require('@/assets/things/m10b.webp'), w: 1280, h: 853, bg: '#060606', free: true,
  full: { cx: 673, cy: 420, span: 555 }, half: { cx: 673, cy: 470, span: 680 },
};

/** Вещь-пример: её берёт тот, кто пробует без своего фото. */
export const sample: Thing = {
  id: 'm10', owner: 'me', name: 'Leica M10', cat: 'tech', tags: 'лейка камера фотоаппарат фото summilux', tone: 'dark', ratio: 1.3,
  stories: [
    { id: 'm10-1', by: 'me', year: 2026, title: 'Беру её даже за хлебом', text: 'Телефон снимает не хуже. Но с телефоном я не останавливаюсь посмотреть.', shots: [m10a, m10b, close(require('@/assets/things/m10-dot.webp'), 620, 460), close(require('@/assets/things/m10-lens.webp'), 560, 620)] },
  ],
};

/**
 * Демо. Фото из пака Даника. Истории, комментарии, числа, Тимур, Рустам и Оля придуманы,
 * чтобы было что листать: настоящие тексты напишут хозяева.
 */
export const catalog: Thing[] = [
  {
    id: 'apo', owner: 'danik', name: 'Объектив APO-Summicron', cat: 'tech', tags: 'лейка leica суммикрон фото стекло линза', tone: 'dark', ratio: 1.34,
    ago: 'вчера', likes: 126,
    comments: [{ id: 'apo-c0', by: 'timur', text: 'Кольцо и правда щёлкает?', ago: 'вчера' }, { id: 'apo-c1', by: 'danik', text: 'Как сейф', ago: 'вчера' }, { id: 'apo-c2', by: 'olya', text: 'Гости правы, ты странный', ago: '5 ч назад' }],
    talk: [
      { q: 'Что снял на него первым?', title: 'Кота на подоконнике', text: 'Собирался снять город. Кот был ближе и не возражал.' },
      { q: 'Стоит своих денег?', title: 'Нет. И да', text: 'По таблицам есть стекло в разы дешевле и почти такое же. Но я ни разу не захотел его поменять.' },
    ],
    stories: [
      {
        id: 'apo-3', by: 'danik', year: 2026, when: '31 дек 2026', title: 'Смотрю на него чаще, чем через него',
        text: 'Иногда просто достаю с полки и кручу кольцо диафрагмы. Щёлкает, как замок старого сейфа. Гости думают, что я странный.',
        shots: [
          { src: require('@/assets/things/apo.mp4'), poster: require('@/assets/things/apo-poster.webp'), video: true, w: 540, h: 724, bg: '#050505' },
          { src: require('@/assets/things/apo.webp'), w: 1280, h: 853, bg: '#050505', free: true, full: { cx: 656, cy: 480, span: 620 }, half: { cx: 656, cy: 485, span: 620 }, tile: { cx: 655, cy: 480, span: 640 } },
        ],
      },
      {
        id: 'apo-2', by: 'danik', year: 2024, when: '18 мая 2024', title: 'Первая съёмка, за которую заплатили',
        text: 'Свадьба друзей друзей, зал почти без света. На f/2 вытащил всё. С тех пор верю ему больше, чем вспышке.',
        shots: [close(require('@/assets/things/apo-glass.webp'), 560, 560), close(require('@/assets/things/apo-ring.webp'), 760, 560)],
      },
      {
        id: 'apo-1', by: 'danik', year: 2022, when: '2 ноя 2022', title: 'Копил на него два года',
        text: 'Продал две камеры и велосипед. Про камеры ни разу не пожалел.',
        shots: [{ src: require('@/assets/things/apo.webp'), w: 1280, h: 853, bg: '#050505' }],
      },
    ],
  },
  {
    id: 'jacket', owner: 'danik', name: 'Куртка Cockpit USA', cat: 'wear', tags: 'кокпит dispatch кожа косуха', tone: 'mid', ratio: 1.83, themes: ['winters'],
    ago: '5 дн назад', likes: 84,
    comments: [{ id: 'jacket-c0', by: 'rustam', text: 'Молнию не менял ещё?', ago: '4 дн назад' }, { id: 'jacket-c1', by: 'danik', text: 'Родная. Сам удивляюсь', ago: '4 дн назад' }],
    talk: [
      { q: 'Тяжёлая?', title: 'Первую неделю как чужая', text: 'Потом перестаёшь замечать. Зато во внутренний карман влезает книга.' },
      { q: 'Дал бы поносить?', title: 'Один раз дал', text: 'Вернули через месяц и с чужими складками. Больше не даю.' },
    ],
    stories: [
      {
        id: 'jacket-2', by: 'danik', year: 2026, when: '27 дек 2026', title: 'Надел в лифте и не снимал до апреля',
        text: 'Думал, на пару осенних недель. Потом пришёл минус, под неё влезли два свитера, и вопрос закрылся.',
        shots: [{ src: require('@/assets/things/jacket.webp'), w: 960, h: 1148, bg: '#6b5c50', full: { cx: 540, cy: 560, span: 500 }, half: { cx: 540, cy: 410, span: 513 }, tile: { cx: 520, cy: 573, span: 620 } }],
      },
      {
        id: 'jacket-1', by: 'danik', year: 2021, when: '14 окт 2021', title: 'Каждая складка уже моя',
        text: 'Новая она стояла колом. Кожа запоминает руки месяца за три, дальше куртка надевает тебя сама.',
        shots: [close(require('@/assets/things/jacket-sleeve.webp'), 430, 560), close(require('@/assets/things/jacket-zip.webp'), 480, 360), close(require('@/assets/things/jacket-pocket.webp'), 420, 520)],
      },
    ],
  },
  {
    id: 'desert', owner: 'danik', name: 'Дезерты Jim Green', cat: 'shoes', tags: 'джим грин ботинки обувь', tone: 'mid', ratio: 1.77, open: true,
    ago: '7 дн назад', likes: 57,
    comments: [{ id: 'desert-c0', by: 'olya', text: 'У меня такие же! Твои темнее', ago: '6 дн назад' }, { id: 'desert-c1', by: 'danik', text: 'Это пыль', ago: '6 дн назад' }, { id: 'desert-c2', by: 'timur', text: 'Не продавай, пожалеешь', ago: '2 дн назад' }],
    talk: [
      { q: 'Какой размер брал?', title: 'На полразмера меньше', text: 'Первую неделю жалел. Потом кожа села по ноге, и вопрос закрылся.' },
      { q: 'Почему решил менять?', title: 'Купил вторые', text: 'Эти целее всех, кто в них ходил. Хочу, чтобы носили, а не стояли.' },
    ],
    stories: [
      {
        id: 'desert-3', by: 'danik', year: 2026, when: '25 дек 2026', title: 'Тысяча километров, и шов всё ещё белый',
        text: 'Считал по телефону. Ни разу не чистил щёткой, только тряпкой и обещаниями.',
        shots: [
          { src: require('@/assets/things/desert2.webp'), w: 960, h: 1280, bg: '#a8957e', full: { cx: 435, cy: 640, span: 592 }, half: { cx: 435, cy: 700, span: 592 }, tile: { cx: 435, cy: 710, span: 564 } },
        ],
      },
      {
        id: 'desert-2', by: 'danik', year: 2025, when: '3 сен 2025', title: 'Попали под ливень в первый же день',
        text: 'Был уверен, что коже конец. Высохли и стали только лучше.',
        shots: [close(require('@/assets/things/desert-toe.webp'), 640, 480)],
      },
      {
        id: 'desert-1', by: 'danik', year: 2024, when: '12 мар 2024', title: 'Полтора месяца ехали из Африки',
        text: 'Jim Green шьют в Южной Африке. Трекинг я открывал чаще, чем почту.',
        shots: [close(require('@/assets/things/desert-tag.webp'), 620, 620)],
      },
    ],
  },
  {
    id: 'loake', owner: 'rustam', name: 'Ботинки Loake Bedale', cat: 'shoes', tags: 'лоак лоук броги кожа', tone: 'light', ratio: 1.19, themes: ['kin', 'mend', 'winters'],
    ago: '2 дн назад', likes: 203,
    comments: [{ id: 'loake-c0', by: 'danik', text: 'Дай отцу поносить', ago: '2 дн назад' }, { id: 'loake-c1', by: 'rustam', text: 'Уже попросил', ago: '2 дн назад' }, { id: 'loake-c2', by: 'olya', text: 'Вот за такими историями я сюда и хожу', ago: 'вчера' }, { id: 'loake-c3', by: 'timur', text: 'Подошву меняли целиком?', ago: '3 ч назад' }],
    talk: [
      { q: 'Что сказал отец, когда увидел?', title: 'Ничего. Надел и прошёлся до двери', text: 'Потом снял и поставил точно на то же место.' },
      { q: 'Кто их починил?', title: 'Дядя Коля у рынка', text: 'Взял как за шнурки. Сказал, что такие вещи чинит для себя.' },
    ],
    stories: [
      {
        id: 'loake-3', by: 'rustam', year: 2026, when: '30 дек 2026', title: 'Мастер сказал: проще купить новые',
        text: 'На подошве трещина. Отнёс другому мастеру, он молча взял их в руки и улыбнулся.',
        shots: [
          { src: require('@/assets/things/loake1.webp'), w: 1280, h: 853, bg: '#fcefe0', free: true, full: { cx: 662, cy: 450, span: 1236 }, half: { cx: 662, cy: 450, span: 1236 }, tile: { cx: 560, cy: 520, span: 700 } },
          { src: require('@/assets/things/loake3.webp'), w: 853, h: 1280, bg: '#fcefe0', free: true, full: { cx: 426, cy: 670, span: 792 }, half: { cx: 426, cy: 640, span: 853 } },
        ],
      },
      {
        id: 'loake-2', by: 'rustam', year: 2023, when: '9 апр 2023', title: 'Та самая трещина',
        text: 'Бежал за автобусом. Автобус догнал.',
        shots: [close(require('@/assets/things/loake-crack.webp'), 420, 440), close(require('@/assets/things/loake-toe.webp'), 620, 520)],
      },
      {
        id: 'loake-1', by: 'rustam', year: 2017, when: '1 сен 2017', title: 'Отец носил их по праздникам',
        text: 'Отдал со словами: вырастешь, поймёшь. Размер совпал через два года. Понял ещё через три.',
        shots: [{ src: require('@/assets/things/loake2.webp'), w: 1280, h: 853, bg: '#c98a45' }],
      },
    ],
  },
  {
    id: 'jimgreen', owner: 'danik', name: 'Ботинки Jim Green', cat: 'shoes', tags: 'джим грин треккинг замша', tone: 'mid', ratio: 1.65, themes: ['mend'],
    ago: '4 ч назад', likes: 148,
    comments: [{ id: 'jimgreen-c0', by: 'olya', text: 'Шнурки решают', ago: '3 ч назад' }, { id: 'jimgreen-c1', by: 'rustam', text: 'Рюкзак тоже покажи', ago: '2 ч назад' }, { id: 'jimgreen-c2', by: 'danik', text: 'Он следующий', ago: '1 ч назад' }],
    talk: [
      { q: 'Где нашёл рюкзак в цвет?', title: 'На третьей странице барахолки', text: 'Продавец прислал фото без вспышки. Цвет я узнал по шнуркам.' },
      { q: 'А если порвутся и эти?', title: 'Есть запасная пара', text: 'Лежит в рюкзаке. Он же в цвет.' },
    ],
    stories: [
      {
        id: 'jimgreen-2', by: 'danik', year: 2027, when: 'Сегодня', title: 'Рюкзак я купил под шнурки',
        text: 'Не наоборот. Сначала были зелёные шнурки, потом полгода поисков рюкзака точно в цвет.',
        shots: [
          { src: require('@/assets/things/jimgreen.webp'), w: 1024, h: 1280, bg: '#c4a27c', full: { cx: 380, cy: 640, span: 591 }, half: { cx: 360, cy: 441, span: 591 }, tile: { cx: 310, cy: 470, span: 517 } },
          close(require('@/assets/things/jimgreen-bag.webp'), 560, 720),
        ],
      },
      {
        id: 'jimgreen-1', by: 'danik', year: 2025, when: '21 июн 2025', title: 'Родные шнурки порвались на перевале',
        text: 'Внизу в магазине остались только зелёные. Теперь других не хочу.',
        shots: [close(require('@/assets/things/jimgreen-laces.webp'), 520, 660)],
      },
    ],
  },
  {
    id: 'fracap', owner: 'timur', name: 'Ботинки Fracap', cat: 'shoes', tags: 'фракап треккинг', tone: 'mid', ratio: 1.74, open: true, themes: ['winters'],
    ago: '6 дн назад', likes: 39,
    comments: [{ id: 'fracap-c0', by: 'rustam', text: 'Подошву могу переставить, пиши', ago: '5 дн назад' }, { id: 'fracap-c1', by: 'timur', text: 'Написал в чат', ago: '5 дн назад' }],
    talk: [
      { q: 'Не жалко отдавать?', title: 'Жалко. Поэтому не продаю', text: 'Меняю только на вещь, про которую тоже есть что рассказать.' },
      { q: 'Сколько им ещё жить?', title: 'Дольше, чем моей терпимости к шнуркам', text: 'Подошву можно поставить новую. Остальное только лучше.' },
    ],
    stories: [
      {
        id: 'fracap-2', by: 'timur', year: 2026, when: '26 дек 2026', title: 'Шесть зим. Пора отдать в хорошие руки',
        text: 'Они ещё переживут нас обоих. Просто хочу, чтобы у них началась новая история.',
        shots: [
          { src: require('@/assets/things/fracap.webp'), w: 960, h: 1280, bg: '#c4a27c', full: { cx: 418, cy: 661, span: 535 }, half: { cx: 418, cy: 714, span: 535 }, tile: { cx: 430, cy: 650, span: 547 } },
          close(require('@/assets/things/fracap-sleeve.webp'), 560, 560),
        ],
      },
      {
        id: 'fracap-1', by: 'timur', year: 2020, when: '7 дек 2020', title: 'Два дня ненавидел, на третий подружились',
        text: 'Стёр ноги, обещал продать. На третий день забыл, что они на мне.',
        shots: [close(require('@/assets/things/fracap-laces.webp'), 520, 640)],
      },
    ],
  },
  {
    id: 'desert-olya', owner: 'olya', name: 'Дезерты Jim Green', cat: 'shoes', tags: 'джим грин ботинки обувь', tone: 'mid', ratio: 1.3, themes: ['kin'],
    ago: '3 дн назад', likes: 72,
    comments: [{ id: 'desert-olya-c0', by: 'danik', text: 'Брат в курсе, что ты это выложила?', ago: '3 дн назад' }, { id: 'desert-olya-c1', by: 'olya', text: 'Теперь да', ago: '3 дн назад' }],
    talk: [
      { q: 'Брат простил?', title: 'Нет, но носит мои кроссовки', text: 'Считаю, что мы квиты. Он так не считает.' },
      { q: 'Удобные?', title: 'Удобнее, чем признаться брату', text: 'Первые два дня тёрли. На третий забыла, что обута.' },
    ],
    stories: [
      {
        id: 'desert-olya-1', by: 'olya', year: 2026, when: '29 дек 2026', title: 'Сначала стащила у брата',
        text: 'Через неделю он попросил обратно. Пришлось купить свои.',
        shots: [{ src: require('@/assets/things/desert1.webp'), w: 1280, h: 960, bg: '#a8957e', full: { cx: 765, cy: 480, span: 443 }, half: { cx: 700, cy: 540, span: 720 }, tile: { cx: 560, cy: 470, span: 900 } }],
      },
    ],
  },
];

/** Кто первым прокомментирует твою вещь в демо. */
export const demoComment = (t: { id: string }) => ({ by: 'olya', text: t.id === 'm10' ? 'Какой объектив используешь?' : 'Как она к тебе попала?' });

/** Кто предложит обмен в демо, когда новичок откроет свою вещь. */
export const demoOffers = ['fracap', 'desert'];
