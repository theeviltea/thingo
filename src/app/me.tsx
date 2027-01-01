import { View } from 'react-native';
import { router } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { Nav } from '@/components/Nav';
import { Eyes, Round } from '@/components/ui';
import { useStore } from '@/data/store';
import { Blank } from '@/features/Chats';
import { Wall } from '@/features/Wall';
import { c } from '@/theme';

export default function Me() {
  const { telegram } = useStore();
  return telegram ? <Wall kind="person" who="me" /> : <Guest />;
}

/** Ещё не вошёл: одна причина войти и одна кнопка. */
function Guest() {
  const { w, h } = useFrame();
  const store = useStore();
  return (
    <View style={{ width: w, height: h, backgroundColor: c.back }}>
      <Blank title="Здесь твои вещи" text="Войди, и всё, что ты показывал и сохранял, вернётся на место" button="Войти через Telegram" onPress={() => { store.login(); store.finishStart(); }} />
      <Round tone="mid" label="На главную" onPress={() => router.navigate('/feed')}><Eyes /></Round>
      <Nav here="me" />
    </View>
  );
}
