import { View } from 'react-native';
import { router } from 'expo-router';

import { useStore } from '@/data/store';
import type { IconName } from '@/icons/icons';
import { c, inkOn, softOn, type Tone } from '@/theme';
import { useLook } from '@/theme/look';

import { Face } from './Photo';
import { Count, Dock, Icon, Tap } from './ui';

export type Place = 'feed' | 'explore' | 'chats' | 'me';

const places: { id: Place; text: string; icon: IconName; to: '/feed' | '/explore' | '/chats' | '/me' }[] = [
  { id: 'feed', text: 'Главная', icon: 'house', to: '/feed' },
  { id: 'explore', text: 'Обзор', icon: 'search', to: '/explore' },
  { id: 'chats', text: 'Чаты', icon: 'chat', to: '/chats' },
  { id: 'me', text: 'Профиль', icon: 'user', to: '/me' },
];

/** Высота меню вместе с отступом над ним: столько места оставляют экраны. */
export const NAV = 64;

/** Меню: четыре места и плюс, одни иконки. Слова остаются для скринридера. Есть везде, кроме съёмки, обмена, переписки и правки. */
export function Nav({ here, onTop, tone: asked }: { here?: Place; /** На кремовой странице плашка светлая и в тёмной теме. */ tone?: Tone; /** Тап по месту, где уже стоишь. */ onTop?: () => void }) {
  const store = useStore();
  const look = useLook();
  const tone = asked ?? look.tone;
  const face = store.me.face;
  const spot = (p: (typeof places)[number]) => {
    const on = here === p.id;
    const n = p.id === 'chats' ? store.unread.length : 0;
    return (
      <View key={p.id} style={{ flex: 1, alignItems: 'center' }}>
        <Tap label={n ? `${p.text}, новых: ${n}` : p.text} aria-current={on ? 'page' : undefined} onPress={() => (on && onTop ? onTop() : router.navigate(p.to))} style={{ width: 56, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? softOn(tone) : undefined }}>
          {p.id === 'me' && face ? <View style={{ borderRadius: 18, borderWidth: 2, padding: 2, borderColor: on ? inkOn(tone) : 'transparent' }}><Face shot={face} size={28} /></View> : <Icon name={p.icon} size={26} color={inkOn(tone)} />}
          {n > 0 && <Count key={n} n={n} style={{ position: 'absolute', left: 31, top: 2 }} />}
        </Tap>
      </View>
    );
  };
  return (
    <Dock tone={tone} low>
      {places.slice(0, 2).map(spot)}
      <View style={{ flex: 1, alignItems: 'center' }}><Tap label="Добавить вещь" onPress={() => router.push('/add')} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.lime, alignItems: 'center', justifyContent: 'center' }}><Icon name="add" color={c.ink} /></Tap></View>
      {places.slice(2).map(spot)}
    </Dock>
  );
}
