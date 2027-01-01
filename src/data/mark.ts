import { close, m10a, m10b, type Shot, type Thing } from './things';

/**
 * Вещи Марка: пока ты гость, он просто ещё один человек в ленте.
 * Вошёл в его аккаунт, и всё это становится твоим.
 *
 * Часы, бумбокс, камера на треноге, машинка и шлем это рендеры свободных 3D-моделей (см. assets/things/README.md),
 * их заменят настоящие фото.
 */
const cam1: Shot = { src: require('@/assets/things/cam1.webp'), w: 960, h: 1280, bg: '#3a3b35', full: { cx: 505, cy: 560, span: 590 }, half: { cx: 510, cy: 420, span: 580 }, tile: { cx: 510, cy: 440, span: 540 } };
const box1: Shot = { src: require('@/assets/things/box1.webp'), w: 960, h: 1280, bg: '#3a2416', full: { cx: 478, cy: 600, span: 590 }, half: { cx: 478, cy: 600, span: 640 }, tile: { cx: 478, cy: 596, span: 560 } };
const watch1: Shot = { src: require('@/assets/things/watch1.webp'), w: 960, h: 1280, bg: '#2c2d35', full: { cx: 446, cy: 634, span: 590 }, half: { cx: 446, cy: 640, span: 600 }, tile: { cx: 446, cy: 634, span: 520 } };
const car1: Shot = { src: require('@/assets/things/car1.webp'), w: 1280, h: 960, bg: '#fcefe0', free: true, full: { cx: 660, cy: 480, span: 1180 }, half: { cx: 660, cy: 480, span: 1180 }, tile: { cx: 700, cy: 500, span: 900 } };
const car3: Shot = { src: require('@/assets/things/car3.webp'), w: 1280, h: 960, bg: '#fcefe0', free: true, full: { cx: 640, cy: 480, span: 1180 } };

export const markThings: Thing[] = [
  {
    id: 'tripod', owner: 'mark', name: 'Камера на треноге', cat: 'tech', tags: 'фотоаппарат штатив складной старинный дед плёнка', tone: 'mid', ratio: 1.62, themes: ['kin', 'mend'],
    ago: 'вчера', likes: 96,
    comments: [{ id: 'tripod-c0', by: 'rustam', text: 'Меха светят? Неси, посмотрю', ago: '3 дн назад' }, { id: 'tripod-c1', by: 'aru', text: 'Дед бы сказал, что ты держишь её как младенца', ago: 'вчера' }, { id: 'tripod-c2', by: 'mark', text: 'Потому что она старше нас обоих', ago: 'вчера' }],
    talk: [
      { q: 'А плёнку где берёшь?', title: 'Режу сам из широкой', text: 'В ванной, без света, на ощупь. Соседи думают, что у меня фотолаборатория или проблемы.' },
      { q: 'Она точно снимает?', title: 'Снимает. Через раз', text: 'Но когда снимает, на кадр хочется смотреть дольше, чем секунду.' },
    ],
    stories: [
      { id: 'tripod-4', by: 'mark', year: 2026, when: '30 дек 2026', title: 'Первый кадр вышел со второй попытки', text: 'Первую я снял с закрытой крышкой. Дед Аружан, говорят, тоже так начинал.', shots: [cam1, close(require('@/assets/things/cam2.webp'), 1000, 1000)] },
      { id: 'tripod-3', by: 'mark', year: 2026, when: '14 сен 2026', title: 'Теперь у меня', shots: [cam1], swap: { gave: box1, name: 'Бумбокс', to: 'aru' } },
      { id: 'tripod-1', by: 'aru', year: 2019, when: '3 мая 2019', title: 'Дед снимал на неё всю улицу', text: 'Кто выходил во двор в чистом, тот и попадал в кадр. Снимки лежат в коробке из-под печенья.', shots: [close(require('@/assets/things/cam3.webp'), 900, 1125)] },
    ],
  },
  {
    id: 'watch', owner: 'mark', name: 'Походные часы', cat: 'watch', tags: 'хронограф барометр компас горы', tone: 'dark', ratio: 1.36, open: true, themes: ['winters'],
    ago: '2 дн назад', likes: 73,
    comments: [{ id: 'watch-c0', by: 'masha', text: 'Лаванда это сильно', ago: '1 ч назад' }],
    talk: [
      { q: 'Барометр не врёт?', title: 'Врёт в нашу пользу', text: 'Обещает дождь чаще, чем он бывает. Зато куртка всегда с собой.' },
      { q: 'Почему решил менять?', title: 'Хочу, чтобы снова ходили в горы', text: 'Я последний год хожу только до метро. Часам обидно.' },
    ],
    stories: [
      { id: 'watch-2', by: 'mark', year: 2026, when: '29 дек 2026', title: 'Пережили три перевала и одну стиральную машину', text: 'На перевалах шли точно. После стирки тоже, но теперь пахнут лавандой.', shots: [watch1, close(require('@/assets/things/watch2.webp'), 1000, 1000)] },
      { id: 'watch-1', by: 'mark', year: 2023, when: '8 авг 2023', title: 'Купил после того, как заблудился', text: 'Тропа показывала в одну сторону, телефон в другую. Вышел по солнцу и пошёл за часами.', shots: [close(require('@/assets/things/watch3.webp'), 900, 1125)] },
    ],
  },
  {
    id: 'leica', owner: 'mark', name: 'Leica M10', cat: 'tech', tags: 'лейка камера фотоаппарат фото summilux', tone: 'dark', ratio: 1.3,
    ago: '3 дн назад', likes: 214,
    comments: [{ id: 'leica-c0', by: 'gleb', text: 'Не продаёшь?', ago: '3 дн назад' }, { id: 'leica-c1', by: 'mark', text: 'Не продаю', ago: '3 дн назад' }, { id: 'leica-c2', by: 'danik', text: 'Глеб, встань в очередь', ago: '2 дн назад' }],
    talk: [
      { q: 'Какой объектив используешь?', title: 'Summilux 50, и ни разу не снимал', text: 'Думал, быстро надоест одно фокусное. Оказалось, надоедает выбирать.' },
      { q: 'Берёшь в поездки?', title: 'Беру даже за хлебом', text: 'Самые живые кадры вышли в очереди на кассу.' },
    ],
    stories: [
      { id: 'leica-3', by: 'mark', year: 2026, when: '28 дек 2026', title: 'Беру её даже за хлебом', text: 'Телефон снимает не хуже. Но с телефоном я не останавливаюсь посмотреть.', shots: [m10a, m10b] },
      { id: 'leica-2', by: 'mark', year: 2024, when: '11 июн 2024', title: 'Где мы побывали', text: 'Три города за неделю. Снял двенадцать плёнок, хотя камера цифровая.', shots: [close(require('@/assets/things/m10-dot.webp'), 620, 460), close(require('@/assets/things/m10-lens.webp'), 560, 620)] },
      { id: 'leica-1', by: 'mark', year: 2022, when: '4 мар 2022', title: 'Продал машину, купил камеру', text: 'Хожу пешком. Кадров стало больше.', shots: [] },
    ],
  },
  {
    id: 'car', owner: 'mark', name: 'Жестяная машинка', cat: 'other', tags: 'игрушка модель авто дача', tone: 'light', ratio: 1.06, open: true, themes: ['mend'],
    ago: '8 дн назад', likes: 58,
    comments: [{ id: 'car-c0', by: 'olya', text: 'Она мне снится', ago: '5 дн назад' }, { id: 'car-c1', by: 'sam', text: 'Видел такую на барахолке, просили как за настоящую', ago: '4 дн назад' }],
    talk: [
      { q: 'Заводится?', title: 'Три оборота ключа, и под диван', text: 'Достаю линейкой. Каждый раз как в детстве.' },
      { q: 'Сколько ей лет?', title: 'Больше, чем полу, под которым лежала', text: 'На дне выбит год, но две последние цифры стёрлись.' },
    ],
    stories: [
      { id: 'car-2', by: 'mark', year: 2026, when: '24 дек 2026', title: 'Сосед предложил за неё самокат', text: 'Ему семь. Торговался лучше меня.', shots: [car1, { ...close(require('@/assets/things/car2.webp'), 1000, 900), bg: '#fcefe0' }] },
      { id: 'car-1', by: 'mark', year: 2025, when: '12 окт 2025', title: 'Нашёл на даче под полом', text: 'Лежала лет сорок. Одно колесо не крутится, остальные быстрее, чем надо.', shots: [car3] },
    ],
  },
  {
    id: 'boombox', owner: 'aru', name: 'Бумбокс', cat: 'music', tags: 'магнитола колонка радио диски', tone: 'mid', ratio: 1.28, themes: ['mend'],
    ago: '11 ч назад', likes: 67,
    comments: [{ id: 'boombox-c0', by: 'mark', text: 'Скучаю по нему. По громкости не очень', ago: '10 ч назад' }, { id: 'boombox-c1', by: 'aru', text: 'Приходи, сделаю потише', ago: '9 ч назад' }],
    talk: [
      { q: 'Что слушаешь на нём?', title: 'Один диск, зато целиком', text: 'Он шёл в комплекте. Оказалось, сборник для аэробики.' },
      { q: 'Соседи живы?', title: 'Живы и подпевают', text: 'Нижние даже попросили название песни.' },
    ],
    stories: [
      { id: 'boombox-3', by: 'aru', year: 2027, when: 'Сегодня', title: 'Соседи теперь знают, что я дома', text: 'Он громче, чем кажется. И громче, чем надо.', shots: [box1, close(require('@/assets/things/box3.webp'), 900, 1125)] },
      { id: 'boombox-2', by: 'aru', year: 2026, when: '14 сен 2026', title: 'Теперь у меня', shots: [box1], swap: { gave: cam1, name: 'Камера на треноге', to: 'mark' } },
      { id: 'boombox-1', by: 'mark', year: 2025, when: '2 фев 2025', title: 'Молчал два года, оказалось, пыль', text: 'Протёр линзу ватной палочкой, и он заиграл с того же места.', shots: [close(require('@/assets/things/box2.webp'), 1000, 900)] },
    ],
  },
];

/** Вещь-пример для обжитого аккаунта: камеру он уже показал. */
export const sampleTwo: Thing = {
  id: 'helmet', owner: 'me', name: 'Лётный шлем', cat: 'wear', tags: 'шлем очки авиация кожа', tone: 'mid', ratio: 1.5,
  stories: [
    {
      id: 'helmet-1', by: 'me', year: 2026, title: 'Сосед летал в нём над степью', text: 'Отдал со словами: тебе нужнее.',
      shots: [
        { src: require('@/assets/things/helm1.webp'), w: 960, h: 1280, bg: '#2b2d30', full: { cx: 500, cy: 600, span: 590 }, half: { cx: 505, cy: 470, span: 580 }, tile: { cx: 505, cy: 450, span: 540 } },
        close(require('@/assets/things/helm2.webp'), 1000, 1000),
      ],
    },
  ],
};
