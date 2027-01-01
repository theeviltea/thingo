import { View } from 'react-native';
import { router } from 'expo-router';

import { useStore } from '@/data/store';
import { c, font, softOn } from '@/theme';

import { Face } from './Photo';
import { Count, Dock, Icon, T, Tap } from './ui';

/** Три места приложения. Подписаны, чтобы с первого взгляда было понятно, где ты. */
export function Nav({ here, onTop }: { here: 'feed' | 'me'; /** Тап по месту, где уже стоишь. */ onTop: () => void }) {
  const store = useStore();
  const news = store.questions.length + store.mine.reduce((n, t) => n + store.offersFor(t.id).length, 0);
  const go = (to: 'feed' | 'me') => (here === to ? onTop() : router.navigate(to === 'feed' ? '/feed' : '/me'));
  const face = store.me.face;
  return (
    <Dock tone="mid">
      <Place text="Вещи" on={here === 'feed'} onPress={() => go('feed')}><Icon name="grid" color={here === 'feed' ? c.paper : c.quiet} /></Place>
      <Tap label="Добавить вещь" onPress={() => router.push('/add')} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.lime, alignItems: 'center', justifyContent: 'center' }}><Icon name="add" color={c.ink} /></Tap>
      <Place text="Моё" on={here === 'me'} onPress={() => go('me')}>
        {face ? <View style={{ borderRadius: 15, borderWidth: 1.5, padding: 1.5, margin: -3, borderColor: here === 'me' ? c.paper : 'transparent' }}><Face shot={face} size={24} /></View> : <Icon name="user" color={here === 'me' ? c.paper : c.quiet} />}
        {news > 0 && <Count key={news} n={news} style={{ position: 'absolute', left: 16, top: -9 }} />}
      </Place>
    </Dock>
  );
}

function Place({ text, on, onPress, children }: { text: string; on: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <View style={{ flex: 1 }}>
      <Tap label={text} aria-current={on ? 'page' : undefined} onPress={onPress} style={{ height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', gap: 3, backgroundColor: on ? softOn('mid') : undefined }}>
        <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
        <T kind="note" color={on ? c.paper : c.quiet} style={{ fontFamily: font.medium }}>{text}</T>
      </Tap>
    </View>
  );
}
