import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { Photo } from '@/components/Photo';
import { Dock, DockText, Icon, Lime, Round, T, Wordmark } from '@/components/ui';
import { useStore } from '@/data/store';
import { shareThing } from '@/lib';
import { inkOn } from '@/theme';

/** Карточка для сторис. Тап прячет интерфейс, остаётся чистый кадр под скриншот. */
export default function Story() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { w, h, top, bottom } = useFrame();
  const store = useStore();
  const [clean, setClean] = useState(false);
  const t = store.things.find((x) => x.id === id) ?? store.things[0];
  const shot = t.shots[t.id === 'm10' ? 1 : 0];
  const ink = inkOn(t.tone);
  return (
    <Pressable aria-label="Показать или спрятать плашку" onPress={() => setClean(!clean)} style={{ width: w, height: h, backgroundColor: shot.bg, overflow: 'hidden' }}>
      <Photo shot={shot} w={w} h={h} mode="full" mid={h * 0.56} alt={t.name} />
      {t.tone === 'mid' && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: h * 0.5, experimental_backgroundImage: 'linear-gradient(to bottom, rgba(16,16,14,.78), rgba(16,16,14,0))' }} />}
      <View pointerEvents="none" style={{ position: 'absolute', left: 28, right: 28, top: top + 72, gap: 10 }}>
        <T kind="hero" head color={ink} style={{ fontSize: 52, lineHeight: 53, letterSpacing: -1.8 }}>{'На что\nменяешь?'}</T>
        <T color={ink} style={{ fontSize: 20, lineHeight: 26 }}>{t.name}</T>
      </View>
      {clean ? (
        <View style={{ position: 'absolute', left: 28, bottom: bottom + 24 }}><Wordmark light={t.tone === 'light'} /></View>
      ) : (
        <>
          <Round tone={t.tone} label="Закрыть" onPress={() => router.replace('/shelf')}><Icon name="close" color={ink} /></Round>
          <Dock tone={t.tone}>
            <DockText tone={t.tone} title="Карточка готова" note="Тапни по фото и сделай скриншот" />
            <Lime text="Ссылка" onPress={async () => { if (await shareThing(t.id, t.name)) store.say('Ссылка скопирована'); }} />
          </Dock>
        </>
      )}

    </Pressable>
  );
}
