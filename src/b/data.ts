import { ageOf, catsIn, plain } from '@/data/search';
import { cats, lead, people, type Cat, type Shot, type Thing } from '@/data/things';
import type { Deal } from '@/data/types';
import type { IconName } from '@/icons/icons';

/** Люди, вещи, фото, истории и переписки те же, что в Anton 1.0 Beta. Здесь только то, чего в ней нет. */

export type Col = { id: string; owner: string; name: string; text?: string; things: string[]; /** Видит только хозяин. */ secret?: boolean };
/** «Ищу»: то, чего у человека нет, но хочется. Это не сохранённое и не свои вещи. */
export type Wish = { id: string; owner: string; name: string; text?: string; cat: Cat; secret?: boolean };

/** Хозяин 'mark' становится 'me', когда входишь в его аккаунт. */
export const cols: Col[] = [
  { id: 'k-jim', owner: 'danik', name: 'Всё на Jim Green', text: 'Одна мастерская, две пары и ни одной одинаковой царапины', things: ['jimgreen', 'desert'] },
  { id: 'k-daily', owner: 'danik', name: 'На каждый день', things: ['jacket', 'jimgreen', 'desert'] },
  { id: 'k-click', owner: 'mark', name: 'Щёлкает и тикает', text: 'Всё, что издаёт правильный звук', things: ['tripod', 'watch', 'leica'] },
  { id: 'k-found', owner: 'mark', name: 'Не купил, а нашёл', things: ['car', 'tripod'] },
];

export const wishes: Wish[] = [
  { id: 'w-danik', owner: 'danik', name: 'Кожаный ремешок для камеры', text: 'Потёртый лучше нового', cat: 'tech' },
  { id: 'w-timur', owner: 'timur', name: 'Походная кружка', text: 'Чтобы вмятина уже была', cat: 'home' },
  { id: 'w-olya', owner: 'olya', name: 'Рюкзак как у Даника', text: 'Только не зелёный, он заметит', cat: 'wear' },
  { id: 'w-aru', owner: 'aru', name: 'Диски с чем угодно, кроме аэробики', cat: 'music' },
  { id: 'w-mark-1', owner: 'mark', name: 'Плёнка 120', text: 'Просроченная тоже подойдёт', cat: 'tech' },
  { id: 'w-mark-2', owner: 'mark', name: 'Ремешок 22 мм', cat: 'watch' },
  { id: 'w-mark-3', owner: 'mark', name: 'Часы для отца', text: 'К апрелю', cat: 'watch', secret: true },
];

/** Закреплённые: первая главная, ещё до трёх рядом. Сколько угодно меньше. */
export const pinned: Record<string, string[]> = { danik: ['jimgreen', 'apo', 'jacket'], mark: ['tripod', 'watch', 'leica', 'car'], rustam: ['loake'], timur: ['fracap'], olya: ['desert-olya'], aru: ['boombox'] };

/** Предложение, на которое не ответили вовремя. */
export const late: Deal[] = [{ id: 'd-late', who: 'rustam', from: 'rustam', mine: 'leica', theirs: 'loake', state: 'wait' }];

export const catIcon = (c: Cat) => `cat-${c}` as IconName;

/** Подкатегории. Показываем только те, в которых что-то лежит. */
const subs: Partial<Record<Cat, [string, RegExp][]>> = {
  tech: [['Камеры', /камера|leica|тренож|фотоаппарат складной/], ['Объективы', /объектив/]],
  shoes: [['Ботинки', /^ботинки/], ['Дезерты', /дезерт/], ['Броги', /броги/]],
  wear: [['Куртки', /куртк/], ['Головные уборы', /шлем|шапк|кепк/]],
  watch: [['Хронографы', /хронограф/]],
  music: [['Магнитолы', /магнитол/]],
  other: [['Игрушки', /игрушк/]],
};
export const subsIn = (cat: Cat, list: Thing[]) =>
  (subs[cat] ?? []).flatMap(([name, re]) => {
    const inside = list.filter((t) => t.cat === cat && (re.test(plain(t.name)) || (!re.source.startsWith('^') && re.test(plain(t.tags ?? '')))));
    return inside.length ? [{ name, ids: inside.map((t) => t.id) }] : [];
  });

/** Интересы человека это категории его вещей: ничего не придумываем. */
export const tasteOf = (who: string, things: Thing[]): Cat[] => catsIn(things.filter((t) => t.owner === who)).sort((a, z) => z.n - a.n).map((c) => c.id);
/** «Другое» интересом не называем: человеку это ничего не говорит. */
export const tasteText = (list: Cat[]) => list.filter((c) => c !== 'other').slice(0, 3).map((c, k) => (k ? cats[c].toLowerCase() : cats[c])).join(', ');

/** Все снимки вещи, от свежих к первым, без повторов. */
export const shotsOf = (t: Thing): Shot[] => {
  const seen = new Set<unknown>();
  const first = lead(t);
  return [first, ...t.stories.filter((s) => s !== first)].flatMap((s) => s.shots).filter((s) => (seen.has(s.src) ? false : !!seen.add(s.src)));
};

/** Подпись вместо истории: вещь с одним снимком и парой слов. */
export const isCaption = (t: Thing) => t.stories.length === 1 && !t.stories[0].text && t.stories[0].title.length < 60;

/** Сколько откликов вещь собрала: сердца и комментарии. */
export const warmth = (t: Thing) => (t.likes ?? 0) + (t.comments?.length ?? 0);

/** Вещь дня: больше всего откликов среди того, что обновили за сутки. Считаем, а не назначаем. */
export const ofTheDay = (list: Thing[]) => list.filter((t) => ageOf(t.ago) <= 1440).sort((a, z) => warmth(z) - warmth(a))[0];

export type FeedItem = { kind: 'thing'; t: Thing } | { kind: 'col'; c: Col } | { kind: 'taste'; cat: Cat; things: Thing[] };

/** Лента: от свежего, но один автор не идёт дважды подряд. Между вещами коллекции и то, что ближе к интересам. */
export function feedOf(list: Thing[], collections: Col[], interests: Cat[]): FeedItem[] {
  const rest = [...list].sort((a, z) => ageOf(a.ago) - ageOf(z.ago));
  const row: Thing[] = [];
  while (rest.length) {
    const k = Math.max(0, rest.findIndex((t) => t.owner !== row[row.length - 1]?.owner));
    row.push(...rest.splice(k, 1));
  }
  const out: FeedItem[] = row.map((t) => ({ kind: 'thing', t }));
  const cat = interests.find((c) => list.filter((t) => t.cat === c).length > 1);
  if (cat && out.length > 2) out.splice(2, 0, { kind: 'taste', cat, things: list.filter((t) => t.cat === cat).sort((a, z) => warmth(z) - warmth(a)) });
  collections.slice(0, 2).forEach((c, k) => out.splice(Math.min(out.length, 5 + k * 4), 0, { kind: 'col', c }));
  return out;
}

/** Слова запроса ищем в названии и описании. */
export const has = (query: string, ...hay: (string | undefined)[]) => {
  const all = plain(hay.filter(Boolean).join(' '));
  return plain(query).split(/\s+/).filter(Boolean).every((w) => all.includes(w));
};
export const peopleBy = (query: string, folk: string[]) => folk.filter((id) => has(query, people[id].name, people[id].nick, people[id].bio));
