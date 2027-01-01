import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useFrame } from '@/components/Frame';
import { Glass } from '@/components/Glass';
import { Haze, Photo } from '@/components/Photo';
import { Shutter } from '@/components/Shutter';
import { Chip, Dock, DockText, Field, Icon, Lime, Round, Soft, T, Tap } from '@/components/ui';
import { useStore } from '@/data/store';
import { guessCat } from '@/data/search';
import { catalog, cats, sample, type Cat, type Shot, type Thing } from '@/data/things';
import { fromGallery, shareThing } from '@/lib';
import { c } from '@/theme';

const MAX = 5;

/** Выложить вещь: снял, назвал, получил ссылку. */
export default function Add() {
  const { w, h, bottom } = useFrame();
  const store = useStore();
  const [shots, setShots] = useState<Shot[]>([]);
  const [isSample, setIsSample] = useState(false);
  const [at, setAt] = useState(0);
  const [name, setName] = useState('');
  const [words, setWords] = useState('');
  const [picked, setPicked] = useState<Cat | null>(null);
  const guess = name.trim() ? guessCat(name) : null;
  const cat = picked ?? (guess === 'other' ? null : guess);
  const [done, setDone] = useState<Thing | null>(null);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/feed'));
  const more = async () => {
    const s = await fromGallery();
    if (!s) return;
    setShots((all) => [...all, s]);
    setAt(shots.length);
  };
  const save = () => {
    store.finishStart();
    setDone(store.add(isSample ? { ...sample, shots, name: name || sample.name, words: words || sample.words, cat: cat ?? sample.cat } : { name, words, shots, cat: cat ?? 'other' }));
  };

  if (!shots.length) {
    return (
      <View style={{ width: w, height: h }}>
        <Haze shot={(store.active ?? catalog[1]).shots[0]} />
        <T kind="hero" head style={{ position: 'absolute', left: 28, right: 28, top: '38%', fontSize: 34, lineHeight: 39, textAlign: 'center' }}>{'Сфоткай вещь,\nкоторую отдашь'}</T>
        <Round tone="mid" label="Закрыть" onPress={close}><Icon name="close" /></Round>
        <Shutter onSnap={(s) => { setShots(s.shots); setIsSample(!!s.sample); setName(s.sample ? sample.name : ''); }} />
      </View>
    );
  }

  return (
    <Animated.View entering={FadeIn.duration(260)} style={{ width: w, height: h, backgroundColor: shots[at].bg, overflow: 'hidden' }}>
      {shots.map((s, k) => <Photo key={k} shot={s} w={w} h={h} mode="full" hidden={k !== at} alt={k === at ? name || 'Твоя вещь' : undefined} />)}
      <Round tone="mid" label="Закрыть" onPress={done ? () => router.replace('/feed') : close}><Icon name="close" /></Round>
      {!done && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: bottom + 204, flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
          {shots.map((s, k) => (
            <Tap key={k} label={`Фото ${k + 1}`} onPress={() => setAt(k)} style={{ width: 56, height: 56, borderRadius: 20, overflow: 'hidden', borderWidth: 2, borderColor: k === at ? c.lime : 'rgba(255,255,255,.6)', backgroundColor: s.bg }}>
              {!s.video && <Image source={s.src} contentFit="cover" style={StyleSheet.absoluteFill} />}
            </Tap>
          ))}
          {shots.length < MAX && (
            <Tap label="Добавить фото или видео" onPress={more}>
              <Glass tone="mid" radius={20} style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}><Icon name="add" /></Glass>
            </Tap>
          )}
        </View>
      )}
      {!done && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ position: 'absolute', left: 0, right: 0, bottom: bottom + 148 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 12 }}>
          {(Object.keys(cats) as Cat[]).sort((a, b) => Number(b === guess) - Number(a === guess)).map((k) => <Chip key={k} text={cats[k]} on={cat === k} onPress={() => setPicked(k)} />)}
        </ScrollView>
      )}
      {done ? (
        <Dock tone="mid">
          <DockText tone="mid" title="Ссылка готова" note="Кидай в чат" />
          <Soft tone="mid" icon="link" label="Скопировать ссылку" onPress={async () => { if (await shareThing(done.id, done.name)) store.say('Ссылка скопирована'); }} />
          <Lime text="В сторис" onPress={() => router.replace({ pathname: '/story/[id]', params: { id: done.id } })} />
        </Dock>
      ) : (
        <Dock tone="mid" column>
          <View style={{ flexDirection: 'row' }}><Field label="Что это?" value={name} onChangeText={setName} /></View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Field label="Пара слов" value={words} onChangeText={setWords} style={{ height: 52, borderRadius: 26 }} />
            <Lime text="Готово" onPress={save} />
          </View>
        </Dock>
      )}
    </Animated.View>
  );
}
