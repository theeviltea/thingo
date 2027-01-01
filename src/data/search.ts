import { cats, cover, inTheme, people, themes, type Cat, type Theme, type Thing } from './things';

export const plain = (s: string) => s.toLowerCase().replaceAll('ё', 'е');

/** Каждое слово запроса должно найтись в названии, историях, категории, тегах или имени хозяина. */
export function find(list: Thing[], query: string, cat: Cat | null, theme: Theme | null = null) {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return list.filter((t) => {
    if (cat && t.cat !== cat) return false;
    if (theme && !inTheme(t, theme)) return false;
    const hay = plain([t.name, t.tags, cats[t.cat], people[t.owner]?.name, ...t.stories.flatMap((s) => [s.title, s.text])].join(' '));
    return words.every((w) => hay.includes(w));
  });
}

/** Категории, в которых что-то есть. Пустые не показываем. */
export const catsIn = (list: Thing[]) =>
  (Object.keys(cats) as Cat[]).flatMap((id) => {
    const inside = list.filter((t) => t.cat === id);
    return inside.length ? [{ id, name: cats[id], n: inside.length, face: cover(inside[0]) }] : [];
  });

/** Темы, в которых что-то есть. */
export const themesIn = (list: Thing[]) =>
  (Object.keys(themes) as Theme[]).flatMap((id) => {
    const n = list.filter((t) => inTheme(t, id)).length;
    return n ? [{ id, name: themes[id], n }] : [];
  });

/** «4 ч назад» в минуты: лента идёт от свежего. */
export const ageOf = (ago = '') => {
  const n = Number(ago.match(/\d+/)?.[0] ?? 1);
  return ago === 'сейчас' ? 0 : ago.includes(' ч ') ? n * 60 : ago === 'вчера' ? 1440 : ago.includes('дн') ? n * 1440 : 10080;
};

/** Люди по имени. */
export const findPeople = (query: string) => {
  const q = plain(query).trim();
  return q ? Object.keys(people).filter((id) => plain(people[id].name).startsWith(q)) : [];
};

/** Такая же вещь у других: сравниваем по названию. */
export const twinsOf = (list: Thing[], t: Thing) => list.filter((x) => x.id !== t.id && plain(x.name).trim() === plain(t.name).trim());

const hints: [Cat, RegExp][] = [
  ['watch', /(^|\s)час(ы|ики)|хронограф|watch|casio|seiko|rolex|omega/],
  ['ride', /машин|(^|\s)авто|мотоцикл|мопед|скутер|лодк|яхт|катер|фургон|прицеп|жигул|(^|\s)нива|bmw|mercedes|мерседес|toyota|тойот|subaru|honda|vespa/],
  ['shoes', /ботин|кросс|кед|туфл|сапог|дезерт|броги|лофер|обув|boots?|shoes?|sneaker/],
  ['wear', /куртк|пальто|рубаш|футбол|худи|джинс|свитер|плать|пиджак|шапк|кепк|шарф|брюк|штан|рюкзак|сумк|jacket|coat|denim/],
  ['tech', /камер|фото|объектив|leica|лейк|canon|nikon|sony|fuji|iphone|айфон|ноут|macbook|наушн|приставк|консол|клавиатур|монитор|телефон/],
  ['music', /проигрыват|гитар|винил|пластин|синт|усилит|барабан|пианин|укулел|микрофон/],
  ['books', /книг|комикс|манга|журнал|альбом/],
  ['sport', /велосипед|сноуборд|лыж|скейт|ракет|гантел|мяч|палатк|самокат|ролик/],
  ['home', /ламп|кресл|стул|стол|полк|ваз|ковер|картин|посуд|чайник|кофемаш|диван|комод|торшер|(^|\s)дом(ик)?(\s|$)|квартир|дач/],
];

/** Категория по названию, чтобы не спрашивать лишнего. */
export const guessCat = (name: string): Cat => hints.find(([, re]) => re.test(plain(name)))?.[0] ?? 'other';
