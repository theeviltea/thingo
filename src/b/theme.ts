import type { TextStyle } from 'react-native';

/**
 * Версия Даника. Плотные поверхности, прямоугольники с умеренным скруглением, жирные чернильные заголовки.
 * Стекла и больших теней здесь нет. Все цвета экрана берутся отсюда.
 */
export const b = {
  bg: '#181917',
  /** Карточка, плашка, поле. */
  up: '#232420',
  /** Кнопка второго плана, выбранная строка. */
  high: '#30312c',
  line: '#3a3b36',
  ink: '#FAF9F5',
  soft: '#dcdbd4',
  quiet: '#aeada5',
  lime: '#D0FA55',
  /** Текст на лайме и на бумаге. */
  dark: '#181917',
  /** Бумажная карточка истории. */
  paper: '#FAF9F5',
  paperQuiet: '#5f5e57',
};

export const r = { s: 6, m: 10, l: 14 };
/** Поле экрана и шаг между карточками. */
export const PAD = 16;
export const GAP = 10;

export const face = { regular: 'Onest_400Regular', medium: 'Onest_500Medium', semi: 'Onest_600SemiBold', bold: 'Onest_700Bold', black: 'Onest_800ExtraBold' };

export const kinds = {
  /** Название раздела и категории. */
  display: { fontFamily: face.black, fontSize: 32, lineHeight: 36, letterSpacing: -0.8 },
  /** Название вещи на её странице, имя в профиле. */
  title: { fontFamily: face.black, fontSize: 26, lineHeight: 30, letterSpacing: -0.55 },
  /** Заголовок блока, вещь в ленте. */
  head: { fontFamily: face.bold, fontSize: 20, lineHeight: 25, letterSpacing: -0.3 },
  /** Заголовок истории, шапка вложенного экрана. */
  sub: { fontFamily: face.bold, fontSize: 17, lineHeight: 22, letterSpacing: -0.15 },
  strong: { fontFamily: face.semi, fontSize: 15, lineHeight: 20 },
  body: { fontFamily: face.regular, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: face.regular, fontSize: 14, lineHeight: 19 },
  /** Только подписи меню и метки типов. */
  tag: { fontFamily: face.medium, fontSize: 12, lineHeight: 15 },
} satisfies Record<string, TextStyle>;
