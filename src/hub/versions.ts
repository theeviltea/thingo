import type { ImageSource } from 'expo-image';
import type { Href } from 'expo-router';

/** Экраны, которые сравниваем. */
export const screens = [
  { id: 'home', text: 'Главная' },
  { id: 'explore', text: 'Обзор' },
  { id: 'category', text: 'Категория' },
  { id: 'thing', text: 'Вещь' },
  { id: 'person', text: 'Человек' },
  { id: 'me', text: 'Мой профиль' },
  { id: 'chats', text: 'Чаты' },
  { id: 'trade', text: 'Обмен' },
  { id: 'add', text: 'Добавить' },
  { id: 'start', text: 'Первый вход' },
] as const;
export type Screen = (typeof screens)[number]['id'];

export type Version = {
  id: string;
  name: string;
  /** Чем отличается, одной фразой. */
  line: string;
  shots: Record<Screen, number | ImageSource>;
  /** Те же экраны в светлой теме. */
  light: Record<Screen, number | ImageSource>;
  /** Куда ведёт каждый экран. */
  to: Record<Screen, Href>;
  /** Кем открыть экран: Марк это обжитой демо-аккаунт. */
  mark: Screen[];
};

/**
 * Версии и варианты дизайна. Новый вариант: ещё одна запись здесь, свои снимки в assets/hub
 * и свои экраны в src/app/<папка>.
 */
export const versions: Version[] = [
  {
    id: 'anton',
    name: 'Anton 1.0 Beta',
    line: 'Фото во весь экран, слова поверх стекла, в меню одни иконки',
    shots: {
        home: require('@/assets/hub/anton-home.webp'), explore: require('@/assets/hub/anton-explore.webp'), category: require('@/assets/hub/anton-category.webp'), thing: require('@/assets/hub/anton-thing.webp'), person: require('@/assets/hub/anton-person.webp'),
        me: require('@/assets/hub/anton-me.webp'), chats: require('@/assets/hub/anton-chats.webp'), trade: require('@/assets/hub/anton-trade.webp'), add: require('@/assets/hub/anton-add.webp'), start: require('@/assets/hub/anton-start.webp'),
    },
    light: {
        home: require('@/assets/hub/anton-home-light.webp'), explore: require('@/assets/hub/anton-explore-light.webp'), category: require('@/assets/hub/anton-category-light.webp'), thing: require('@/assets/hub/anton-thing-light.webp'), person: require('@/assets/hub/anton-person-light.webp'),
        me: require('@/assets/hub/anton-me-light.webp'), chats: require('@/assets/hub/anton-chats-light.webp'), trade: require('@/assets/hub/anton-trade-light.webp'), add: require('@/assets/hub/anton-add-light.webp'), start: require('@/assets/hub/anton-start-light.webp'),
    },
    to: { home: '/feed', explore: '/explore', category: { pathname: '/explore', params: { cat: 'shoes' } }, thing: '/t/jimgreen', person: '/u/danik', me: '/me', chats: '/chats', trade: '/chat/timur', add: '/add', start: '/start' },
    mark: ['me', 'chats', 'trade'],
  },
  {
    id: 'danik',
    name: 'Danik 1.0 Beta',
    line: 'Фото и текст отдельно, плотные блоки, жирные заголовки, коллекции и «Ищу»',
    shots: {
        home: require('@/assets/hub/danik-home.webp'), explore: require('@/assets/hub/danik-explore.webp'), category: require('@/assets/hub/danik-category.webp'), thing: require('@/assets/hub/danik-thing.webp'), person: require('@/assets/hub/danik-person.webp'),
        me: require('@/assets/hub/danik-me.webp'), chats: require('@/assets/hub/danik-chats.webp'), trade: require('@/assets/hub/danik-trade.webp'), add: require('@/assets/hub/danik-add.webp'), start: require('@/assets/hub/danik-start.webp'),
    },
    light: {
        home: require('@/assets/hub/danik-home-light.webp'), explore: require('@/assets/hub/danik-explore-light.webp'), category: require('@/assets/hub/danik-category-light.webp'), thing: require('@/assets/hub/danik-thing-light.webp'), person: require('@/assets/hub/danik-person-light.webp'),
        me: require('@/assets/hub/danik-me-light.webp'), chats: require('@/assets/hub/danik-chats-light.webp'), trade: require('@/assets/hub/danik-trade-light.webp'), add: require('@/assets/hub/danik-add-light.webp'), start: require('@/assets/hub/danik-start-light.webp'),
    },
    to: { home: '/b', explore: '/b/explore', category: '/b/c/shoes', thing: '/b/t/jimgreen', person: '/b/u/danik', me: '/b/me', chats: '/b/chats', trade: '/b/trade/d-timur', add: '/b/add', start: '/b/start' },
    mark: ['me', 'chats', 'trade'],
  },
];

export const versionAt = (path: string) => versions[path === '/b' || path.startsWith('/b/') ? 1 : 0].name;
