import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { catsIn } from '@/data/search';
import { personOf, useStore } from '@/data/store';
import { cover } from '@/data/things';

import { catIcon } from './data';
import { Avatar, Pic } from './Pic';
import { useB } from './state';
import { face, GAP, PAD, r, usePaint } from './theme';
import { Btn, Icon, T, Tap, Wordmark } from './ui';

/** Первый вход: сначала настоящие вещи и люди, потом необязательные интересы. Ни регистрации, ни первой публикации. */
export function Start() {
  const b = usePaint();
  const { w, h, top, bottom } = useFrame();
  const store = useStore();
  const { interests, setInterests, enterAs } = useB();
  const [step, setStep] = useState(0);
  const go = () => { store.finishStart(); router.replace('/b'); };
  const big = h > 720;
  if (step === 0) {
    const pick = (id: string) => store.others.find((t) => t.id === id);
    const a = pick('jimgreen');
    const side = [pick('boombox'), pick('loake')];
    const voice = pick('loake');
    return (
      <View style={{ flex: 1, backgroundColor: b.bg, paddingTop: top + 4 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: PAD, gap: big ? 20 : 14, paddingBottom: 12 }}>
          <Wordmark width={big ? 132 : 104} />
          <View style={{ flexDirection: 'row', gap: GAP, height: Math.round(Math.min(w * 0.86, h * 0.4)) }}>
            {a && <Pic shot={cover(a)} still alt={a.name} style={{ flex: 1.35 }} />}
            <View style={{ flex: 1, gap: GAP }}>{side.map((t) => t && <Pic key={t.id} shot={cover(t)} still alt={t.name} style={{ flex: 1 }} />)}</View>
          </View>
          {voice && big && (
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Avatar who={voice.owner} size={44} /><View style={{ flex: 1 }}><T kind="strong">«{voice.stories[2].title}»</T><T kind="small" color={b.quiet}>{personOf(voice.owner).name} про {voice.name}</T></View></View>
          )}
          <View style={{ gap: 8, marginTop: 'auto' }}>
            <T kind="display" head>Вещи, люди и то, что между ними было</T>
            <T color={b.soft}>Смотри, спрашивай хозяев, сохраняй. Показывать своё не обязательно</T>
          </View>
        </ScrollView>
        <View style={{ paddingHorizontal: PAD, paddingBottom: bottom, gap: 4 }}>
          <Btn kind="main" text="Посмотреть, что внутри" onPress={() => setStep(1)} />
          <Tap label="Войти через Telegram" onPress={() => { enterAs('home'); router.replace('/b'); }} style={{ minHeight: 46, alignItems: 'center', justifyContent: 'center' }}><T kind="strong">Уже есть профиль? Войти</T></Tap>
        </View>
      </View>
    );
  }
  const size = (w - PAD * 2 - GAP) / 2;
  return (
    <View style={{ flex: 1, backgroundColor: b.bg, paddingTop: top + 8 }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: PAD, gap: 18, paddingBottom: 20 }}>
        <View style={{ gap: 8 }}><T kind="display" head>Что тебе ближе?</T><T color={b.soft}>Покажем это раньше остального. Можно не выбирать</T></View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}>
          {catsIn(store.others).map((g) => {
            const on = interests.includes(g.id);
            return (
              <Tap key={g.id} role="checkbox" aria-checked={on} label={g.name} onPress={() => setInterests(on ? interests.filter((x) => x !== g.id) : [...interests, g.id])} style={{ width: size, borderRadius: r.m, borderWidth: 2, borderColor: on ? b.hot : b.up, backgroundColor: b.up, overflow: 'hidden' }}>
                <Pic shot={g.face} still radius={0} style={{ height: 92 }} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 }}><Icon name={on ? 'tick' : catIcon(g.id)} size={22} color={on ? b.hot : b.ink} /><T kind="strong" style={{ fontFamily: face.bold }}>{g.name}</T></View>
              </Tap>
            );
          })}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: PAD, paddingBottom: bottom, paddingTop: 10, borderTopWidth: 1, borderColor: b.line }}><Btn kind={interests.length ? 'main' : 'plain'} text={interests.length ? 'Показать' : 'Пропустить'} onPress={go} /></View>
    </View>
  );
}
