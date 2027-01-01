import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { Fade } from '@/components/Fade';
import { useFrame } from '@/components/Frame';
import { Photo } from '@/components/Photo';
import { Dock, DockText, Icon, Lime, Round, T, Wordmark } from '@/components/ui';
import { useStore } from '@/data/store';
import { cover, lead, type Shot } from '@/data/things';
import { shareThing } from '@/lib';
import { c, inkOn } from '@/theme';

/** Карточка для сторис. Тап прячет интерфейс, остаётся чистый кадр под скриншот. */
export default function Story() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { w, h, top, bottom } = useFrame();
  const store = useStore();
  const [clean, setClean] = useState(false);
  const t = store.things.find((x) => x.id === id) ?? store.things[0];
  const tale = lead(t);
  const shot: Shot = t.id === 'm10' && tale.shots[1] ? tale.shots[1] : cover(t);
  const ink = inkOn(t.tone);
  const long = t.name.length > 16;
  return (
    <Pressable aria-label="Показать или спрятать плашку" onPress={() => setClean(!clean)} style={{ width: w, height: h, backgroundColor: shot.bg, overflow: 'hidden' }}>
      <Photo shot={shot} w={w} h={h} mode="full" mid={h * 0.56} alt={t.name} />
      {t.tone === 'mid' && <Fade color={c.back} to="bottom" stops={[[0.8, 0], [0, 100]]} style={{ top: 0, height: h * 0.5 }} />}
      <View pointerEvents="none" style={{ position: 'absolute', left: 28, right: 28, top: top + 72, gap: 10 }}>
        <T kind="hero" head color={ink} style={long ? { fontSize: 38, lineHeight: 41, letterSpacing: -1.2 } : { fontSize: 48, lineHeight: 50, letterSpacing: -1.6 }}>{t.name}</T>
        {!!tale.title && <T color={ink} style={{ fontSize: 20, lineHeight: 26 }}>{tale.title}</T>}
      </View>
      {clean ? (
        <View style={{ position: 'absolute', left: 28, bottom: bottom + 24 }}><Wordmark light={t.tone === 'light'} /></View>
      ) : (
        <>
          <Round tone={t.tone} label="Закрыть" onPress={() => (router.canGoBack() ? router.back() : router.replace('/me'))}><Icon name="close" color={ink} /></Round>
          <Dock tone={t.tone}>
            <DockText tone={t.tone} title="Карточка готова" note="Тапни по фото и сделай скриншот" />
            <Lime text="Ссылка" onPress={async () => { if (await shareThing(t.id, tale.title, t.name)) store.say('Ссылка скопирована'); }} />
          </Dock>
        </>
      )}

    </Pressable>
  );
}
