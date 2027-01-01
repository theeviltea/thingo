import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { Fade } from '@/components/Fade';
import { useFrame } from '@/components/Frame';
import { Haze, Photo } from '@/components/Photo';
import { Shutter, type Snap } from '@/components/Shutter';
import { Dock, Field, Lime, Pill, Round, T, Eyes } from '@/components/ui';
import { useStore } from '@/data/store';
import { catalog, cover, sample } from '@/data/things';
import { c, font } from '@/theme';

/** Первый вход: три чужие истории, своя вещь, телеграм. Всё можно пропустить. */
type Step = 'hello' | 'shoot' | 'login';

const shown = ['jimgreen', 'fracap', 'desert'].flatMap((id) => catalog.find((t) => t.id === id) ?? []);

export default function Start() {
  const { w, h } = useFrame();
  const store = useStore();
  const still = useReducedMotion();
  const [step, setStep] = useState<Step>('hello');
  const [k, setK] = useState(0);
  const [snap, setSnap] = useState<Snap | null>(null);
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');

  useEffect(() => {
    if (step !== 'hello' || still) return;
    const t = setInterval(() => setK((n) => (n + 1) % shown.length), 4200);
    return () => clearInterval(t);
  }, [step, still]);

  const leave = () => {
    store.finishStart();
    router.replace('/feed');
  };
  const done = () => {
    if (!snap) return;
    store.login();
    store.add({ name, sample: snap.sample ? sample : undefined }, { title, text: snap.sample ? sample.stories[0].text : undefined, shots: snap.shots });
    leave();
  };

  return (
    <View style={{ width: w, height: h, backgroundColor: c.back, overflow: 'hidden' }}>
      {step === 'hello' && (
        <>
          {shown.map((t, n) => (
            <Animated.View key={t.id} aria-hidden={n !== k} style={[StyleSheet.absoluteFill, { opacity: n === k ? 1 : 0, transitionProperty: 'opacity', transitionDuration: still ? 0 : 900 }]}>
              <Photo shot={cover(t)} w={w} h={h} mode="full" mid={h * 0.36} alt={n === k ? t.name : undefined} />
              <Fade color={c.back} stops={[[1, 18], [0.78, 50], [0, 100]]} style={{ bottom: 0, height: h * 0.68 }} />
              <View style={{ position: 'absolute', left: 24, right: 24, bottom: 262, gap: 8 }}>
                <T kind="hero" style={{ fontSize: 32, lineHeight: 36 }}>{t.stories[0].title}</T>
                <T color={c.quiet} style={{ fontFamily: font.medium }}>{t.name}</T>
              </View>
            </Animated.View>
          ))}
          <Round tone="mid" label="THINGO"><Eyes /></Round>
          <Dock tone="mid" column>
            <View style={{ gap: 6, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 10 }}>
              <T kind="title" head style={{ fontSize: 22, lineHeight: 27 }}>У каждой вещи есть история</T>
              <T style={{ opacity: 0.9 }}>Рассказывай свои, смотри чужие</T>
            </View>
            <Lime text="Погнали" wide onPress={() => setStep('shoot')} />
          </Dock>
        </>
      )}

      {step === 'shoot' && (
        <Animated.View entering={FadeIn.duration(still ? 0 : 320)} style={StyleSheet.absoluteFill}>
          <Haze shot={cover(shown[k])} />
          <T kind="hero" head style={{ position: 'absolute', left: 28, right: 28, top: '36%', fontSize: 34, lineHeight: 39, textAlign: 'center' }}>{'Покажи вещь,\nс которой есть\nчто вспомнить'}</T>
          <Shutter onSnap={(s) => { setSnap(s); setName(s.sample ? sample.name : ''); setTitle(s.sample ? sample.stories[0].title : ''); setStep('login'); }} />
          <Pill text="Сначала посмотрю" onPress={leave} />
        </Animated.View>
      )}

      {step === 'login' && snap && (
        <Animated.View entering={FadeIn.duration(still ? 0 : 320)} style={[StyleSheet.absoluteFill, { backgroundColor: snap.shots[0].bg }]}>
          <Photo shot={snap.sample ? snap.shots[1] : snap.shots[0]} w={w} h={h} mode="full" mid={h * 0.36} alt="Твоя вещь" />
          <Pill side="left" text="Переснять" onPress={() => setStep('shoot')} />
          <Dock tone="mid" column>
            <View style={{ paddingHorizontal: 10, paddingTop: 8, paddingBottom: 6 }}>
              <T kind="hero" head>Твоя первая история</T>
            </View>
            <View style={{ flexDirection: 'row' }}><Field label="Что это за вещь?" value={name} onChangeText={setName} /></View>
            <View style={{ flexDirection: 'row' }}><Field label="Одной строкой: что с ней было?" value={title} onChangeText={setTitle} maxLength={70} /></View>
            <Lime text="Войти через Telegram" icon="telegram" wide onPress={done} />
          </Dock>
        </Animated.View>
      )}
    </View>
  );
}
