import { cubicBezier } from 'react-native-reanimated';

export const c = {
  lime: '#D0FA55',
  ink: '#181917',
  paper: '#FAF9F5',
  back: '#0b0b0a',
  /** Группа строк, пустая клетка, обмен в переписке. */
  cell: '#1b1c19',
  quiet: '#c9c8c2',
};

export const font = {
  regular: 'Onest_400Regular',
  medium: 'Onest_500Medium',
  semi: 'Onest_600SemiBold',
};

/**
 * Тема приложения. Правило одно: всё, что лежит на фото, берёт тон у фото (c, inkOn),
 * всё остальное берёт цвета отсюда, через useLook().
 */
export type Look = {
  light: boolean;
  back: string;
  /** Группа строк, пустая клетка, обмен в переписке. */
  cell: string;
  /** Чужое сообщение, место под снимок. */
  bubble: string;
  well: string;
  ink: string;
  /** Слова на заливке цвета ink: выбранная пилюля, главная кнопка без лайма. */
  onInk: string;
  /** Второстепенное на той же заливке. */
  onInkQuiet: string;
  soft: string;
  quiet: string;
  /** Подсказка в пустом поле. */
  hint: string;
  line: string;
  /** Тихая подложка кнопки и служебной строки. */
  press: string;
  faint: string;
  /** Вуаль поверх размытого снимка. */
  veil: string;
  /** Стекло меню, шапки и листов. */
  tone: Tone;
};
export const looks: Record<'dark' | 'light', Look> = {
  dark: {
    light: false, back: c.back, cell: c.cell, bubble: '#262722', well: '#22231f', ink: c.paper, onInk: c.ink, onInkQuiet: '#625d53', soft: '#e4e3dd', quiet: c.quiet,
    hint: 'rgba(250,249,245,.62)', line: 'rgba(255,255,255,.14)', press: 'rgba(255,255,255,.14)', faint: 'rgba(255,255,255,.08)', veil: 'rgba(16,16,14,.5)', tone: 'mid',
  },
  light: {
    light: true, back: c.paper, cell: '#EFEEE8', bubble: '#E9E8E1', well: '#E3E2DA', ink: c.ink, onInk: c.paper, onInkQuiet: '#b9b8b0', soft: '#3b3a35', quiet: '#62615a',
    hint: 'rgba(24,25,23,.66)', line: 'rgba(24,25,23,.11)', press: 'rgba(24,25,23,.09)', faint: 'rgba(24,25,23,.06)', veil: 'rgba(250,249,245,.8)', tone: 'light',
  },
};

/** Тон стекла подбирается под фото: тёмный фон, пёстрый, светлый. */
export type Tone = 'dark' | 'mid' | 'light';

export const inkOn = (tone: Tone) => (tone === 'light' ? c.ink : c.paper);
export const softOn = (tone: Tone) => (tone === 'light' ? 'rgba(24,25,23,.09)' : 'rgba(255,255,255,.16)');

/** Страница вещи берёт цвет у её фото: светлая вещь живёт на светлом. */
export type Skin = { bg: string; ink: string; soft: string; quiet: string; line: string };
export const skinOf = (tone: Tone, bg: string): Skin =>
  tone === 'light'
    ? { bg, ink: c.ink, soft: '#3b3a35', quiet: '#625d53', line: 'rgba(24,25,23,.14)' }
    : photoSkin;
/** Слова поверх тёмного снимка: одинаковые в обеих темах. */
export const photoSkin: Skin = { bg: c.back, ink: c.paper, soft: '#e4e3dd', quiet: c.quiet, line: 'rgba(255,255,255,.14)' };
/** Страница без своего цвета: как вся тема. */
export const lookSkin = (k: Look): Skin => ({ bg: k.back, ink: k.ink, soft: k.soft, quiet: k.quiet, line: k.line });
/** Круглые кнопки и меню поверх вещи: в светлой теме всегда светлые, в тёмной подбираются под снимок. */
export const overPhoto = (k: Look, tone: Tone): Tone => (k.light ? 'light' : tone === 'dark' ? 'mid' : tone);

export const ease = cubicBezier(0.2, 0.8, 0.2, 1);
export const SLOW = 550;
