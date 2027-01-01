import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Fade } from '@/components/Fade';
import { useFrame } from '@/components/Frame';
import { Face, Photo } from '@/components/Photo';
import { Dock, Eyes, Lime, Round, T, Tap } from '@/components/ui';
import { ownerOf, useStore } from '@/data/store';
import { catalog, cover } from '@/data/things';
import { c, font } from '@/theme';

const shown = ['jimgreen', 'loake', 'fracap'].flatMap((id) => catalog.find((t) => t.id === id) ?? []);

/** Первый вход: чужие вещи и одна кнопка. Ничего не просим, вход понадобится позже, вместе с первым действием. */
export default function Start() {
  const { w, h } = useFrame();
  const store = useStore();
  const still = useReducedMotion();
  const [k, setK] = useState(0);

  useEffect(() => {
    if (still) return;
    const t = setInterval(() => setK((n) => (n + 1) % shown.length), 4200);
    return () => clearInterval(t);
  }, [still]);

  const go = (id?: string) => {
    store.finishStart();
    router.replace('/feed');
    if (id) router.push({ pathname: '/t/[id]', params: { id } });
  };

  return (
    <View style={{ width: w, height: h, backgroundColor: c.back, overflow: 'hidden' }}>
      {shown.map((t, n) => {
        const light = t.tone === 'light';
        const who = ownerOf(t);
        const ink = light ? c.ink : c.paper;
        return (
          <Animated.View key={t.id} aria-hidden={n !== k} pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: cover(t).bg, opacity: n === k ? 1 : 0, transitionProperty: 'opacity', transitionDuration: still ? 0 : 900 }]}>
            <Photo shot={cover(t)} w={w} h={h} mode="full" mid={h * 0.36} alt={n === k ? t.name : undefined} />
            <Fade color={light ? cover(t).bg : c.back} stops={[[1, 18], [0.78, 50], [0, 100]]} style={{ bottom: 0, height: h * 0.68 }} />
            <View style={{ position: 'absolute', left: 24, right: 24, bottom: 304, gap: 14 }}>
              <T kind="hero" color={ink} style={{ fontSize: 34, lineHeight: 38, letterSpacing: -1 }}>{t.name}</T>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                {who.face && <Face shot={who.face} size={36} />}
                <T color={ink} style={{ flex: 1, fontFamily: font.medium }}>{t.stories[0].title}</T>
              </View>
            </View>
          </Animated.View>
        );
      })}
      <Pressable role="button" aria-label={`Открыть: ${shown[k].name}`} onPress={() => go(shown[k].id)} style={{ position: 'absolute', left: 0, right: 0, top: 80, bottom: 244 }} />
      <Round tone={shown[k].tone === 'light' ? 'light' : 'mid'} label="THINGO"><Eyes light={shown[k].tone === 'light'} /></Round>
      <Dock tone="mid" column>
        <View style={{ gap: 6, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 10 }}>
          <T kind="title" head style={{ fontSize: 22, lineHeight: 27 }}>У каждой вещи есть история</T>
          <T style={{ opacity: 0.9 }}>А у хозяина можно про неё спросить</T>
        </View>
        <Lime text="Смотреть вещи" wide onPress={() => go()} />
        <Tap label="Войти через Telegram" onPress={() => { store.login(); go(); }} style={{ height: 48, alignItems: 'center', justifyContent: 'center' }}><T style={{ fontFamily: font.medium }}>Уже есть профиль? Войти</T></Tap>
      </Dock>
    </View>
  );
}
