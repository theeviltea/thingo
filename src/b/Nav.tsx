import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { useStore } from '@/data/store';
import type { IconName } from '@/icons/icons';

import { spot, toTab, type Place, type TabPath } from './go';
import { r, usePaint } from './theme';
import { Badge, Icon, T, Tap } from './ui';

const places: { id: Place; text: string; icon: IconName; to: TabPath }[] = [
  { id: 'home', text: 'Главная', icon: 'house', to: '/b' },
  { id: 'explore', text: 'Обзор', icon: 'search', to: '/b/explore' },
  { id: 'chats', text: 'Чаты', icon: 'chat', to: '/b/chats' },
  { id: 'me', text: 'Профиль', icon: 'user', to: '/b/me' },
];

/** Нижняя панель: непрозрачная, с подписями, всегда на месте. Экран над ней заканчивается, а не заезжает под неё. */
export function Nav({ here: home, deep, onTop }: { here: Place; /** Экран внутри раздела: светится тот, откуда пришли, а here нужен, если зашли сразу сюда. */ deep?: boolean; /** Тап по разделу, где уже стоишь. */ onTop?: () => void }) {
  const b = usePaint();
  const { bottom } = useFrame();
  const { unread, telegram } = useStore();
  const [from] = useState(() => spot.at);
  const here = (deep && from) || home;
  const place = (p: (typeof places)[number]) => {
    const on = here === p.id;
    const n = p.id === 'chats' && telegram ? unread.length : 0;
    return (
      <Tap key={p.id} role="tab" aria-selected={on} label={n ? `${p.text}, новых: ${n}` : p.text} onPress={() => (on && onTop ? onTop() : toTab(p.to))} style={{ flex: 1, height: 56, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
        <View><Icon name={p.icon} size={25} color={on ? b.hot : b.ink} />{n > 0 && <Badge n={n} style={{ position: 'absolute', left: 15, top: -7 }} />}</View>
        <T kind="tag" color={on ? b.hot : b.soft} lines={1}>{p.text}</T>
      </Tap>
    );
  };
  return (
    <View role="tablist" style={{ flexDirection: 'row', backgroundColor: b.bg, borderTopWidth: 1, borderColor: b.line, paddingBottom: Math.max(bottom - 8, 4), paddingTop: 2 }}>
      {places.slice(0, 2).map(place)}
      <Tap label="Добавить вещь" onPress={() => router.push('/b/add')} style={{ flex: 1, height: 56, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
        <View style={{ width: 34, height: 28, borderRadius: r.s + 2, backgroundColor: b.lime, alignItems: 'center', justifyContent: 'center', marginTop: -3 }}><Icon name="add" size={22} color={b.dark} /></View>
        <T kind="tag" color={b.soft} lines={1}>Добавить</T>
      </Tap>
      {places.slice(2).map(place)}
    </View>
  );
}
