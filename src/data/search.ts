import { cats, cover, people, type Cat, type Thing } from './things';

const plain = (s: string) => s.toLowerCase().replaceAll('ё', 'е');

/** Каждое слово запроса должно найтись в названии, историях, категории, тегах или имени хозяина. */
export function find(list: Thing[], query: string, cat: Cat | null) {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return list.filter((t) => {
    if (cat && t.cat !== cat) return false;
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

const hints: [Cat, RegExp][] = [
  ['watch', /(^|\s)час(ы|ики)|хронограф|watch|casio|seiko|rolex|omega/],
  ['ride', /машин|(^|\s)авто|мотоцикл|мопед|скутер|лодк|яхт|катер|фургон|прицеп|жигул|(^|\s)нива|bmw|mercedes|мерседес|toyota|тойот|subaru|honda|vespa/],
  ['shoes', /ботин|кросс|кед|туфл|сапог|дезерт|броги|лофер|обув|boots?|shoes?|sneaker/],
  ['wear', /куртк|пальто|рубаш|футбол|худи|джинс|свитер|плать|пиджак|шапк|кепк|шарф|брюк|штан|рюкзак|сумк|jacket|coat|denim/],
  ['tech', /камер|фото|объектив|leica|лейк|canon|nikon|sony|fuji|iphone|айфон|ноут|macbook|наушн|приставк|консол|клавиатур|монитор|телефон/],
  ['music', /гитар|винил|пластин|синт|усилит|барабан|пианин|укулел|микрофон/],
  ['books', /книг|комикс|манга|журнал|альбом/],
  ['sport', /велосипед|сноуборд|лыж|скейт|ракет|гантел|мяч|палатк|самокат|ролик/],
  ['home', /ламп|кресл|стул|стол|полк|ваз|ковер|картин|посуд|чайник|кофемаш|диван|комод|торшер|(^|\s)дом(ик)?(\s|$)|квартир|дач/],
];

/** Категория по названию, чтобы не спрашивать лишнего. */
export const guessCat = (name: string): Cat => hints.find(([, re]) => re.test(plain(name)))?.[0] ?? 'other';
