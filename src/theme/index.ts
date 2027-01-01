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

/** Тон стекла подбирается под фото: тёмный фон, пёстрый, светлый. */
export type Tone = 'dark' | 'mid' | 'light';

export const inkOn = (tone: Tone) => (tone === 'light' ? c.ink : c.paper);
export const softOn = (tone: Tone) => (tone === 'light' ? 'rgba(24,25,23,.09)' : 'rgba(255,255,255,.16)');

/** Страница вещи берёт цвет у её фото: светлая вещь живёт на светлом. */
export type Skin = { bg: string; ink: string; soft: string; quiet: string; line: string };
export const skinOf = (tone: Tone, bg: string): Skin =>
  tone === 'light'
    ? { bg, ink: c.ink, soft: '#3b3a35', quiet: '#625d53', line: 'rgba(24,25,23,.14)' }
    : { bg: c.back, ink: c.paper, soft: '#e4e3dd', quiet: c.quiet, line: 'rgba(255,255,255,.14)' };

export const ease = cubicBezier(0.2, 0.8, 0.2, 1);
export const SLOW = 550;
