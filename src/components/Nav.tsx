import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { useStore } from '@/data/store';
import type { IconName } from '@/icons/icons';
import { c, font, inkOn, softOn, type Tone } from '@/theme';

import { Face } from './Photo';
import { useFrame } from './Frame';
import { Count, Dock, Icon, T, Tap } from './ui';

export type Place = 'feed' | 'explore' | 'chats' | 'me';

const places: { id: Place; text: string; icon: IconName; to: '/feed' | '/explore' | '/chats' | '/me' }[] = [
  { id: 'feed', text: 'Главная', icon: 'house', to: '/feed' },
  { id: 'explore', text: 'Обзор', icon: 'search', to: '/explore' },
  { id: 'chats', text: 'Чаты', icon: 'chat', to: '/chats' },
  { id: 'me', text: 'Профиль', icon: 'user', to: '/me' },
];

/** Пять пунктов меню в одной плашке. Есть на всех экранах, кроме съёмки, обмена и переписки. */
export function Nav({ here, onTop, tone = 'mid' }: { here?: Place; /** На кремовой странице плашка тоже светлая. */ tone?: Tone; /** Тап по месту, где уже стоишь. */ onTop?: () => void }) {
  const store = useStore();
  const { w } = useFrame();
  const face = store.me.face;
  const spot = (p: (typeof places)[number]) => {
    const on = here === p.id;
    const color = on ? inkOn(tone) : tone === 'light' ? '#4d4a43' : '#e4e3dd';
    const n = p.id === 'chats' ? store.unread.length : 0;
    return (
      <View key={p.id} style={{ flex: 1 }}>
        <Tap label={p.text} aria-current={on ? 'page' : undefined} onPress={() => (on && onTop ? onTop() : router.navigate(p.to))} style={{ height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', gap: 3, backgroundColor: on ? softOn(tone) : undefined }}>
          <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
            {p.id === 'me' && face ? <View style={{ borderRadius: 15, borderWidth: 1.5, padding: 1.5, margin: -3, borderColor: on ? inkOn(tone) : 'transparent' }}><Face shot={face} size={24} /></View> : <Icon name={p.icon} color={color} />}
            {n > 0 && <Count key={n} n={n} style={{ position: 'absolute', left: 14, top: -8 }} />}
          </View>
          <T lines={1} color={color} style={{ fontFamily: font.medium, fontSize: w < 380 ? 12 : 13, lineHeight: 16, letterSpacing: -0.2 }}>{p.text}</T>
        </Tap>
      </View>
    );
  };
  return (
    <Dock tone={tone} tight>
      {/* Подписи мелкие: под ними стекло плотнее, чем у остальных плашек. */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 39, backgroundColor: tone === 'light' ? 'rgba(252,239,224,.45)' : 'rgba(11,11,10,.34)' }]} />
      {places.slice(0, 2).map(spot)}
      <Tap label="Добавить вещь" onPress={() => router.push('/add')} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.lime, alignItems: 'center', justifyContent: 'center' }}><Icon name="add" color={c.ink} /></Tap>
      {places.slice(2).map(spot)}
    </Dock>
  );
}
