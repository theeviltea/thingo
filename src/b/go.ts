import { router } from 'expo-router';

export type TabPath = '/b' | '/b/explore' | '/b/chats' | '/b/me';
export type Place = 'home' | 'explore' | 'chats' | 'me';
/** Стоим ли мы сейчас в одном из разделов или глубже и из какого раздела ушли вглубь. Обновляет раскладка вкладок. */
export const spot: { tabs: boolean; at?: Place } = { tabs: false };

/** В раздел нижнего меню: рядом переключаем вкладку, из глубины возвращаемся к ней. */
export const toTab = (to: TabPath) => (spot.tabs ? router.navigate(to) : router.dismissTo(to));
/** Назад, а если зашли по ссылке, то туда, откуда экран обычно открывают. */
export const goBack = (to: TabPath = '/b') => () => (router.canGoBack() ? router.back() : router.replace(to));

/** Кем войти в версию: Марком в обжитой аккаунт, гостем мимо знакомства или с самого начала. */
export type Entry = 'mark' | 'guest' | undefined;
let asked: Entry;
/** Хаб говорит это перед переходом. */
export const enterWith = (as: Entry) => { asked = as; spot.at = undefined; };
export const entryNow = (): Entry => asked;
