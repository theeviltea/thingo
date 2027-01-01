import { close } from './things';
import type { Chat, Deal, News } from './types';

/** Переписки, сделки и новости Марка. Время считается от момента входа, чтобы «вчера» всегда было вчера. */
const H = 60;
const D = 24 * H;

export const markDeals: Deal[] = [
  { id: 'd-timur', who: 'timur', from: 'timur', mine: 'watch', theirs: 'fracap', state: 'wait' },
  { id: 'd-olya', who: 'olya', from: 'olya', mine: 'car', theirs: 'desert-olya', state: 'yes' },
  { id: 'd-danik', who: 'danik', from: 'me', mine: 'watch', theirs: 'desert', state: 'wait' },
  { id: 'd-aru', who: 'aru', from: 'me', mine: 'boombox', theirs: 'tripod', state: 'done' },
];

/** [сколько минут назад, кто, текст, остальное] */
type Line = [number, string, string, { deal?: string; thing?: string; shots?: Chat['msgs'][number]['shots']; re?: number; sys?: boolean }?];

const lines: Record<string, { unread?: number; muted?: boolean; request?: boolean; list: Line[] }> = {
  timur: {
    unread: 3,
    list: [
      [D + 3 * H, 'timur', 'Привет! Часы всё ещё ищут хозяина?', { thing: 'watch' }],
      [D + 3 * H - 6, 'me', 'Привет. Ищут, но придирчиво'],
      [44, 'timur', 'Тогда вот'],
      [43, 'timur', '', { deal: 'd-timur' }],
      [41, 'timur', 'Подошве ещё лет десять, честно'],
    ],
  },
  gleb: {
    unread: 1,
    list: [
      [3 * D + 2 * H, 'gleb', 'Продашь?', { thing: 'leica' }],
      [3 * D + H, 'me', 'Не продаю'],
      [3 * D + H - 2, 'gleb', 'А если подумать?'],
      [3 * D + H - 9, 'me', 'Подумал. Не продаю'],
      [95, 'gleb', 'А ремешок от неё?'],
    ],
  },
  danik: {
    list: [
      [6 * H, 'me', 'У тебя дезерты без дела стоят, у меня часы скучают'],
      [6 * H - 1, 'me', '', { deal: 'd-danik' }],
      [5 * H + 20, 'danik', 'О, часы. Дай подумать до вечера'],
      [5 * H + 18, 'me', 'Думай, они непромокаемые'],
    ],
  },
  olya: {
    list: [
      [2 * D + 4 * H, 'olya', 'Машинка мне снится. Отдашь за дезерты?'],
      [2 * D + 4 * H - 1, 'olya', '', { deal: 'd-olya' }],
      [2 * D + 3 * H, 'me', 'Брат точно не против?'],
      [2 * D + 3 * H - 4, 'olya', 'Брат носит мои кроссовки, мы квиты'],
      [D + 2 * H, 'me', 'Тогда по рукам'],
      [D + 2 * H - 3, 'olya', 'В субботу в три у фонтана?'],
      [D + 2 * H - 5, 'me', 'Буду с машинкой', { re: 5 }],
    ],
  },
  rustam: {
    list: [
      [3 * D + 5 * H, 'me', 'Меха светят. Спасёшь?', { thing: 'tripod' }],
      [3 * D + 5 * H - 20, 'rustam', '', { shots: [close(require('@/assets/things/loake-crack.webp'), 420, 440)] }],
      [3 * D + 5 * H - 19, 'rustam', 'С таким справился, справлюсь и с мехами. Неси без чехла, он сам рассыплется'],
      [2 * D + 2 * H, 'me', 'Занесу на неделе'],
      [2 * D + 2 * H - 5, 'rustam', 'Чай есть'],
    ],
  },
  masha: {
    muted: true,
    list: [
      [D + 6 * H, 'masha', 'Прочитала коту про стиральную машину. Кот ушёл, но я осталась', { thing: 'watch' }],
      [D + 5 * H, 'me', 'Часы передают коту привет'],
      [D + 5 * H - 8, 'masha', 'Жду третий перевал'],
    ],
  },
  aru: {
    list: [
      [109 * D + 3 * H, 'me', '', { deal: 'd-aru' }],
      [109 * D, 'aru', 'Обменялись. Вещи уехали вместе с историями', { sys: true }],
      [60 * D, 'aru', 'Как дедова камера?'],
      [60 * D - 30, 'me', 'Первый кадр вышел со второй попытки'],
      [60 * D - 34, 'aru', 'Дед тоже так начинал'],
      [12 * D, 'me', 'А бумбокс?'],
      [12 * D - 50, 'aru', 'Со мной познакомились все соседи'],
    ],
  },
  thingo: {
    list: [[40 * D, 'thingo', 'Привет! Это команда THINGO. Если что-то сломалось или придумалось, пиши прямо сюда']],
  },
  mila: {
    unread: 1,
    request: true,
    list: [[3 * H, 'mila', 'Привет! Делаю выставку про старые камеры. Одолжишь свою на неделю? Верну с подписью и историей на стене', { thing: 'tripod' }]],
  },
  artur: {
    unread: 1,
    request: true,
    list: [[2 * D, 'artur', 'Здравствуйте, ещё актуально? Заберу сегодня'], [2 * D - 1, 'artur', 'Ау']],
  },
};

export const markChats = (now: number): Record<string, Chat> =>
  Object.fromEntries(
    Object.entries(lines).map(([who, { list, unread = 0, muted, request }]) => [
      who,
      {
        unread, muted, request,
        msgs: list.map(([min, by, text, more = {}], k) => ({ id: `${who}-${k}`, by, text, at: now - min * 60000, deal: more.deal, thing: more.thing, shots: more.shots, sys: more.sys, re: more.re === undefined ? undefined : `${who}-${more.re}` })),
      },
    ]),
  );

export const markNews = (now: number): News[] => {
  const at = (min: number) => now - min * 60000;
  return [
    { id: 'n1', kind: 'offer', by: 'timur', thing: 'watch', text: 'Ботинки Fracap', at: at(43), fresh: true },
    { id: 'n2', kind: 'comment', by: 'masha', thing: 'watch', text: 'Лаванда это сильно', at: at(64), fresh: true },
    { id: 'n3', kind: 'like', by: 'danik', more: 11, thing: 'leica', at: at(3 * H), fresh: true },
    { id: 'n4', kind: 'follow', by: 'mila', at: at(3 * H + 20), fresh: true },
    { id: 'n5', kind: 'comment', by: 'aru', thing: 'tripod', text: 'Дед бы сказал, что ты держишь её как младенца', at: at(D + 2 * H), fresh: false },
    { id: 'n6', kind: 'follow', by: 'gleb', at: at(3 * D), fresh: false },
    { id: 'n7', kind: 'like', by: 'sam', more: 4, thing: 'car', at: at(4 * D), fresh: false },
    { id: 'n8', kind: 'comment', by: 'rustam', thing: 'tripod', text: 'Меха светят? Неси, посмотрю', at: at(4 * D + H), fresh: false },
    { id: 'n9', kind: 'like', by: 'olya', more: 8, thing: 'car', at: at(6 * D), fresh: false },
  ];
};

/** Что человек ответит, если написать ему посреди разговора. */
export const nextWords: Partial<Record<string, string>> = {
  timur: 'Думай спокойно. Ботинки ждали шесть зим, подождут и тебя',
  gleb: 'Ладно. Но я ещё спрошу',
  danik: 'Склоняюсь к да. Вечером скажу точно',
  olya: 'Брату ни слова',
  rustam: 'Договорились',
  masha: 'Передала. Он зевнул, это одобрение',
  aru: 'Приходи слушать, сделаю потише',
  mila: 'Отлично! Напишу ближе к делу',
  artur: 'Понятно, спасибо',
};

export const markFans = ['danik', 'rustam', 'olya', 'aru', 'masha', 'gleb', 'sam', 'mila', 'timur'];
export const markFollows = ['danik', 'rustam', 'olya', 'aru', 'masha'];
export const markSaved = ['loake', 'jimgreen', 'fracap'];
export const markLiked = ['loake', 'jimgreen', 'boombox', 'desert-olya'];

/** Что можно сказать, когда уже по рукам. */
export const meet = ['Где тебе удобно?', 'Завтра вечером?', 'Давай в субботу днём'];

