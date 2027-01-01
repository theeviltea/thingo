import { View } from 'react-native';
import { router } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { Nav } from '@/components/Nav';
import { Eyes, Round, T, Tap } from '@/components/ui';
import { useStore } from '@/data/store';
import { Blank } from '@/features/Chats';
import { Wall } from '@/features/Wall';
import { useLook } from '@/theme/look';

export default function Me() {
  const { telegram } = useStore();
  return telegram ? <Wall kind="person" who="me" /> : <Guest />;
}

/** Ещё не вошёл: одна причина войти и одна кнопка. */
function Guest() {
  const look = useLook();
  const { w, h, top } = useFrame();
  const store = useStore();
  return (
    <View style={{ width: w, height: h, backgroundColor: look.back }}>
      <Blank title="Здесь твои вещи" text="Войди, и всё, что ты показывал и сохранял, вернётся на место" button="Войти через Telegram" onPress={() => { store.login(); store.finishStart(); }} />
      <Round label="На главную" onPress={() => router.navigate('/feed')}><Eyes /></Round>
      <View style={{ position: 'absolute', right: 8, top }}>
        <Tap label="Другие версии" onPress={() => router.dismissTo('/')} style={{ height: 48, paddingHorizontal: 12, justifyContent: 'center' }}><T style={{ fontSize: 15, lineHeight: 20, color: look.quiet }}>Другие версии</T></Tap>
      </View>
      <Nav here="me" />
    </View>
  );
}
