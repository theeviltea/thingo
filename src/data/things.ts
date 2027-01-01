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
  /** Тон стекла, если снимок выбивается из тона вещи. */
  tone?: Tone;
  full?: Focus;
  half?: Focus;
  tile?: Focus;
  strip?: Focus;
};

export const cats = {
  tech: 'Техника',
  shoes: 'Обувь',
  wear: 'Одежда',
  home: 'Для дома',
  music: 'Музыка',
  books: 'Книги',
  sport: 'Спорт',
  other: 'Другое',
} as const;

export type Cat = keyof typeof cats;

export type Thing = {
  id: string;
  owner: string;
  name: string;
  words: string;
  cat: Cat;
  /** Слова, по которым вещь ищут, но которых нет в названии. */
  tags?: string;
  tone: Tone;
  /** Высота плитки в ленте относительно ширины. */
  ratio: number;
  shots: Shot[];
};

/** Имена в нужных формах: «У Тимура», «С Тимуром». */
export type Person = { name: string; of: string; by: string; face: string; bio?: string };

export const people: Record<string, Person> = {
  danik: { name: 'Даник', of: 'Даника', by: 'Даником', face: 'apo', bio: 'Фототехника, ботинки, кожа' },
  timur: { name: 'Тимур', of: 'Тимура', by: 'Тимуром', face: 'fracap' },
  rustam: { name: 'Рустам', of: 'Рустама', by: 'Рустамом', face: 'loake' },
};

/** Вещь-пример: её «снимает» тот, кто пробует без своего фото. */
export const sample: Thing = {
  id: 'm10',
  owner: 'me',
  name: 'Leica M10',
  words: 'С объективом 50 мм',
  cat: 'tech',
  tags: 'лейка камера фотоаппарат фото summilux',
  tone: 'dark',
  ratio: 1.3,
  shots: [
    {
      src: require('@/assets/things/m10a.webp'), w: 1280, h: 853, bg: '#060606', free: true,
      full: { cx: 892, cy: 391, span: 480 }, half: { cx: 850, cy: 420, span: 620 }, tile: { cx: 850, cy: 420, span: 620 }, strip: { cx: 820, cy: 400, span: 650 },
    },
    {
      src: require('@/assets/things/m10b.webp'), w: 1280, h: 853, bg: '#060606', free: true,
      full: { cx: 673, cy: 420, span: 555 }, half: { cx: 673, cy: 470, span: 680 },
    },
  ],
};

/** Демо-вещи. Всё из пака Даника, владельцы у части вещей условные. */
export const catalog: Thing[] = [
  {
    id: 'apo', owner: 'danik', name: 'APO-Summicron', words: 'Объектив Leica 50 мм, f/2', cat: 'tech', tags: 'лейка суммикрон фото стекло линза', tone: 'dark', ratio: 1.34,
    shots: [{
      src: require('@/assets/things/apo.webp'), w: 1280, h: 853, bg: '#050505', free: true,
      full: { cx: 656, cy: 480, span: 620 }, half: { cx: 656, cy: 485, span: 620 }, tile: { cx: 655, cy: 480, span: 640 }, strip: { cx: 655, cy: 440, span: 640 },
    }],
  },
  {
    id: 'jacket', owner: 'danik', name: 'Cockpit USA Dispatch', words: 'Кожаная куртка', cat: 'wear', tags: 'кокпит кожа косуха', tone: 'mid', ratio: 1.83,
    shots: [{
      src: require('@/assets/things/jacket.webp'), w: 960, h: 1148, bg: '#6b5c50',
      full: { cx: 540, cy: 560, span: 500 }, half: { cx: 540, cy: 410, span: 513 }, tile: { cx: 520, cy: 573, span: 620 }, strip: { cx: 540, cy: 430, span: 500 },
    }],
  },
  {
    id: 'desert', owner: 'danik', name: 'Дезерты Jim Green', words: 'Рыжая кожа, белый шов', cat: 'shoes', tags: 'джим грин ботинки обувь', tone: 'mid', ratio: 1.77,
    shots: [
      {
        src: require('@/assets/things/desert2.webp'), w: 960, h: 1280, bg: '#a8957e',
        full: { cx: 435, cy: 640, span: 592 }, half: { cx: 435, cy: 700, span: 592 }, tile: { cx: 435, cy: 710, span: 564 }, strip: { cx: 435, cy: 720, span: 592 },
      },
      {
        src: require('@/assets/things/desert1.webp'), w: 1280, h: 960, bg: '#a8957e',
        full: { cx: 765, cy: 480, span: 443 }, half: { cx: 765, cy: 600, span: 600 },
      },
    ],
  },
  {
    id: 'loake', owner: 'rustam', name: 'Loake Bedale', words: 'Размер 10, Англия. На подошве трещина', cat: 'shoes', tags: 'лоак лоук броги ботинки кожа', tone: 'light', ratio: 1.19,
    shots: [
      {
        src: require('@/assets/things/loake1.webp'), w: 1280, h: 853, bg: '#fcefe0', free: true,
        full: { cx: 662, cy: 450, span: 1236 }, half: { cx: 662, cy: 450, span: 1236 }, tile: { cx: 560, cy: 470, span: 680 }, strip: { cx: 600, cy: 480, span: 680 },
      },
      { src: require('@/assets/things/loake2.webp'), w: 1280, h: 853, bg: '#c98a45', tone: 'mid', full: { cx: 640, cy: 426, span: 394 }, half: { cx: 640, cy: 385, span: 560 } },
      { src: require('@/assets/things/loake3.webp'), w: 853, h: 1280, bg: '#fcefe0', free: true, full: { cx: 426, cy: 670, span: 792 }, half: { cx: 426, cy: 640, span: 853 } },
    ],
  },
  {
    id: 'jimgreen', owner: 'danik', name: 'Ботинки Jim Green', words: 'Замша, зелёные шнурки', cat: 'shoes', tags: 'джим грин треккинг', tone: 'mid', ratio: 1.65,
    shots: [{
      src: require('@/assets/things/jimgreen.webp'), w: 1024, h: 1280, bg: '#c4a27c',
      full: { cx: 380, cy: 640, span: 591 }, half: { cx: 360, cy: 441, span: 591 }, tile: { cx: 310, cy: 470, span: 517 }, strip: { cx: 335, cy: 420, span: 542 },
    }],
  },
  {
    id: 'fracap', owner: 'timur', name: 'Ботинки Fracap', words: 'Тёмно-коричневая кожа', cat: 'shoes', tags: 'фракап треккинг', tone: 'mid', ratio: 1.74,
    shots: [{
      src: require('@/assets/things/fracap.webp'), w: 960, h: 1280, bg: '#c4a27c',
      full: { cx: 418, cy: 661, span: 535 }, half: { cx: 418, cy: 714, span: 535 }, tile: { cx: 430, cy: 650, span: 547 }, strip: { cx: 440, cy: 760, span: 520 },
    }],
  },
];

/** Что прилетит в демо после того, как выложишь вещь. */
export const demoOffers = ['fracap', 'apo', 'loake'];

/** Пары для первого входа. */
export const pairs: [string, string][] = [['apo', 'jacket'], ['jimgreen', 'loake'], ['fracap', 'desert']];

/** Аватар это любимая вещь человека. */
export const faceOf = (who: string): Shot | undefined => catalog.find((t) => t.id === people[who]?.face)?.shots[0];
