import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { useFrame } from '@/components/Frame';
import { Glass } from '@/components/Glass';
import { Haze, Photo } from '@/components/Photo';
import { Shutter, type Snap } from '@/components/Shutter';
import { Dock, Eyes, Field, Lime, Pill, Seam, T } from '@/components/ui';
import { useStore } from '@/data/store';
import { catalog, pairs, sample, type Thing } from '@/data/things';
import { buzz } from '@/lib';
import { c, ease, SLOW } from '@/theme';

/** Первый вход: обещание, игра «что бы ты взял?», своя вещь, телеграм. Всё можно пропустить. */
type Step = 'hello' | 'pairs' | 'shoot' | 'login';

const find = (id: string): Thing => catalog.find((t) => t.id === id) ?? catalog[0];

export default function Start() {
  const { w, h, top } = useFrame();
  const store = useStore();
  const still = useReducedMotion();
  const ms = still ? 0 : SLOW;
  const [step, setStep] = useState<Step>('hello');
  const [flip, setFlip] = useState(false);
  const [round, setRound] = useState(0);
  const [got, setGot] = useState(-1);
  const [liked, setLiked] = useState(pairs[0][0]);
  const [snap, setSnap] = useState<Snap | null>(null);
  const [name, setName] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const half = Math.round(h / 2);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (step !== 'hello' || still) return;
    const t = setInterval(() => setFlip((f) => !f), 3200);
    return () => clearInterval(t);
  }, [step, still]);

  const pick = (k: number) => {
    if (got >= 0) return;
    buzz();
    setGot(k);
    setLiked(pairs[round][k]);
    timer.current = setTimeout(() => {
      setGot(-1);
      if (round + 1 < pairs.length) setRound(round + 1);
      else setStep('shoot');
    }, 900);
  };
  const leave = () => {
    store.finishStart();
    router.replace('/feed');
  };
  const done = () => {
    if (!snap) return;
    store.login();
    if (snap.sample) store.add({ ...sample, name: name || sample.name });
    else store.add({ name, shots: snap.shots });
    leave();
  };

  return (
    <View style={{ width: w, height: h, backgroundColor: c.back, overflow: 'hidden' }}>
      {step === 'hello' && (
        <>
          {[find('jimgreen'), sample].map((t, k) => {
            const up = (k === 0) !== flip;
            return (
              <Animated.View key={t.id} style={{ position: 'absolute', left: 0, top: up ? 0 : half, width: w, height: half, overflow: 'hidden', backgroundColor: t.shots[0].bg, transitionProperty: 'top', transitionDuration: still ? 0 : 900, transitionTimingFunction: ease }}>
                <Photo shot={t.shots[0]} w={w} h={half} mode="half" mid={up ? half / 2 : half * 0.36} glide alt={t.name} />
              </Animated.View>
            );
          })}
          <Seam y={half} size={104}><Eyes wow width={62} /></Seam>
          <Dock tone="mid" column>
            <View style={{ gap: 6, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 10 }}>
              <T kind="hero" head>Меняйся вещами</T>
              <T style={{ opacity: 0.9 }}>Своё отдаёшь, чужое забираешь</T>
            </View>
            <Lime text="Погнали" wide onPress={() => setStep('pairs')} />
          </Dock>
        </>
      )}

      {step === 'pairs' && (
        <>
          {pairs[round].map((id, k) => {
            const t = find(id);
            const ph = got < 0 ? half : got === k ? h : 0;
            return (
              <Animated.View key={id} entering={round ? FadeIn.duration(still ? 0 : 260) : undefined} style={{ position: 'absolute', left: 0, top: k === 0 ? 0 : h - ph, width: w, height: ph, overflow: 'hidden', backgroundColor: t.shots[0].bg, transitionProperty: ['top', 'height'], transitionDuration: ms, transitionTimingFunction: ease }}>
                <Pressable role="button" aria-label={t.name} onPress={() => pick(k)} style={StyleSheet.absoluteFill}>
                  <Photo shot={t.shots[0]} w={w} h={ph} mode="half" cover={h} glide alt={t.name} />
                </Pressable>
              </Animated.View>
            );
          })}
          {got < 0 && (
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: half - 32, alignItems: 'center' }}>
              <Glass tone="mid" radius={32} style={{ height: 64, paddingHorizontal: 28, justifyContent: 'center' }}>
                <T kind="title" head style={{ fontSize: 21, lineHeight: 26 }}>Что бы ты взял?</T>
              </Glass>
            </View>
          )}
          <View pointerEvents="none" style={{ position: 'absolute', left: 12, top }}>
            <Glass tone="mid" radius={24} style={{ height: 48, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              {pairs.map((_, k) => <View key={k} style={{ height: 4, width: k === round ? 20 : 6, borderRadius: 2, backgroundColor: c.paper, opacity: k === round ? 1 : 0.6 }} />)}
            </Glass>
          </View>
          <Pill text="Дальше" onPress={() => { clearTimeout(timer.current); setGot(-1); setStep('shoot'); }} />
        </>
      )}

      {step === 'shoot' && (
        <Animated.View entering={FadeIn.duration(still ? 0 : 320)} style={StyleSheet.absoluteFill}>
          <Haze shot={find(liked).shots[0]} />
          <T kind="hero" head style={{ position: 'absolute', left: 28, right: 28, top: '38%', fontSize: 34, lineHeight: 39, textAlign: 'center' }}>{'Теперь сфоткай,\nчто отдашь ты'}</T>
          <Shutter onSnap={(s) => { setSnap(s); setName(s.sample ? sample.name : ''); setStep('login'); }} />
          <Pill text="Сначала посмотрю" onPress={leave} />
        </Animated.View>
      )}

      {step === 'login' && snap && (
        <Animated.View entering={FadeIn.duration(still ? 0 : 320)} style={[StyleSheet.absoluteFill, { backgroundColor: snap.shots[0].bg }]}>
          <Photo shot={snap.sample ? snap.shots[1] : snap.shots[0]} w={w} h={h} mode="full" mid={h * 0.42} alt="Твоя вещь" />
          <Pill side="left" text="Переснять" onPress={() => setStep('shoot')} />
          <Dock tone="mid" column>
            <View style={{ gap: 6, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 6 }}>
              <T kind="hero" head>Куда писать?</T>
              <T style={{ opacity: 0.9 }}>Напишем, когда предложат обмен</T>
            </View>
            <View style={{ flexDirection: 'row' }}><Field label="Что это за вещь?" value={name} onChangeText={setName} /></View>
            <Lime text="Войти через Telegram" icon="telegram" wide onPress={done} />
          </Dock>
        </Animated.View>
      )}
    </View>
  );
}
