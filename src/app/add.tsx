import { useState, type ReactNode } from 'react';
import { Platform, ScrollView, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Fade } from '@/components/Fade';
import { useFrame } from '@/components/Frame';
import { Glass } from '@/components/Glass';
import { Cover, Face, Haze } from '@/components/Photo';
import { Shutter } from '@/components/Shutter';
import { Chip, Field, Icon, Lime, Round, T, Tap } from '@/components/ui';
import { guessCat } from '@/data/search';
import { useStore } from '@/data/store';
import { catalog, cats, cover, sample, type Cat, type Shot } from '@/data/things';
import { clamp, manyFromGallery } from '@/lib';
import { c, font } from '@/theme';

const MAX = 20;
const NEW = 'new';

/** С чего начать, если в голове пусто. */
const starts = ['Откуда она у меня', 'Где мы побывали', 'Что с ней случилось', 'Почему не отдам'];

const nowYear = new Date().getFullYear();
const years = Array.from({ length: 40 }, (_, k) => nowYear - 1 - k);

/** Рассказать историю: снимки, пара строк, про какую вещь и когда это было. */
export default function Add() {
  const { thing: preset } = useLocalSearchParams<{ thing?: string }>();
  const { w, h, top, bottom } = useFrame();
  const store = useStore();
  const known = store.mine.find((t) => t.id === preset);
  const [to, setTo] = useState(known?.id ?? NEW);
  const [shots, setShots] = useState<Shot[]>([]);
  const [isSample, setIsSample] = useState(false);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [year, setYear] = useState<number | undefined>(undefined);
  const [picked, setPicked] = useState<Cat | null>(null);

  const about = store.mine.find((t) => t.id === to);
  const guess = name.trim() ? guessCat(name) : null;
  const cat = picked ?? (guess === 'other' ? null : guess);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/feed'));
  const more = async () => {
    const next = await manyFromGallery(MAX - shots.length);
    setShots((all) => [...all, ...next]);
  };
  const save = () => {
    store.finishStart();
    const draft = { title, text, shots, year };
    const id = about?.id ?? store.add({ name, cat: cat ?? undefined, sample: isSample ? sample : undefined }, draft).id;
    if (about) store.tell(about.id, draft);
    store.say('История на месте');
    router.replace({ pathname: '/t/[id]', params: { id } });
  };

  if (!shots.length) {
    return (
      <View style={{ width: w, height: h }}>
        <Haze shot={cover(known ?? store.active ?? catalog[1])} />
        <T kind="hero" head style={{ position: 'absolute', left: 28, right: 28, top: '36%', fontSize: 34, lineHeight: 39, textAlign: 'center' }}>{known ? `Что нового\nу ${known.name}?` : 'Покажи вещь,\nс которой есть\nчто вспомнить'}</T>
        <Round tone="mid" label="Закрыть" onPress={close}><Icon name="close" /></Round>
        <Shutter demo={!store.mine.some((t) => t.id === sample.id)} onSnap={(s) => { setShots(s.shots); setIsSample(!!s.sample); if (s.sample) { setName(sample.name); setTitle(sample.stories[0].title); } }} />
      </View>
    );
  }

  const tall = Math.round(Math.min(300, h * 0.34));
  return (
    <Animated.View entering={FadeIn.duration(260)} style={{ width: w, height: h, backgroundColor: c.back, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: h * 0.6 }}>
        <Haze shot={shots[0]} />
        <Fade color={c.back} to="bottom" stops={[[0, 20], [1, 96]]} style={{ top: 0, bottom: 0 }} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 64, paddingBottom: bottom + 110, gap: 22 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: 12 }}>
          {shots.map((s, k) => (
            <View key={k}>
              <Cover shot={s} w={Math.round(clamp((tall * s.w) / s.h, 130, w - 90))} h={tall} radius={22} alt={`Снимок ${k + 1}`} />
              {shots.length > 1 && (
                <View style={{ position: 'absolute', right: 6, top: 6 }}>
                  <Tap label={`Убрать снимок ${k + 1}`} onPress={() => setShots((all) => all.filter((_, n) => n !== k))}>
                    <Glass tone="mid" radius={18} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} /></Glass>
                  </Tap>
                </View>
              )}
            </View>
          ))}
          {shots.length < MAX && (
            <Tap label="Добавить фото или видео" onPress={more}>
              <Glass tone="mid" radius={22} style={{ width: 92, height: tall, alignItems: 'center', justifyContent: 'center' }}><Icon name="add" size={28} /></Glass>
            </Tap>
          )}
        </ScrollView>

        <View style={{ paddingHorizontal: 20, gap: 10 }}>
          <TextInput
            aria-label="О чём история"
            placeholder="О чём история?"
            placeholderTextColor="rgba(250,249,245,.62)"
            selectionColor={c.lime}
            value={title}
            onChangeText={(v) => setTitle(v.replace(/\n/g, ' '))}
            multiline
            {...lines(title.length > 20 ? 2 : 1)}
            maxLength={70}
            style={[plain, { fontFamily: font.semi, fontSize: 28, lineHeight: 33, letterSpacing: -0.6, minHeight: title.length > 20 ? 66 : 33 }]}
          />
          <TextInput
            aria-label="Текст истории"
            placeholder="Расскажи, как другу. Можно в двух словах"
            placeholderTextColor="rgba(250,249,245,.62)"
            selectionColor={c.lime}
            value={text}
            onChangeText={setText}
            multiline
            {...lines(Math.max(2, Math.ceil(text.length / 34)))}
            maxLength={1200}
            style={[plain, { fontFamily: font.regular, fontSize: 17, lineHeight: 25, minHeight: Math.max(50, Math.ceil(text.length / 34) * 25) }]}
          />
        </View>

        {(!title || starts.includes(title)) && (
          <Row>{starts.map((s) => <Chip key={s} text={s} on={title === s} onPress={() => setTitle(s)} />)}</Row>
        )}

        <Part label="Про какую вещь">
          {store.mine.length > 0 && (
            <Row>
              {store.mine.map((t) => <Chip key={t.id} text={t.name} on={to === t.id} onPress={() => setTo(t.id)}><Face shot={cover(t)} size={34} /></Chip>)}
              <Chip text="Новая вещь" on={to === NEW} onPress={() => setTo(NEW)} />
            </Row>
          )}
          {!about && (
            <>
              <View style={{ flexDirection: 'row', paddingHorizontal: 20 }}><Field label="Часы, книга, ботинки, машина" value={name} onChangeText={setName} /></View>
              {(!!name.trim() || picked) && (
                <Row>{(Object.keys(cats) as Cat[]).sort((a, b) => Number(b === guess) - Number(a === guess)).map((k) => <Chip key={k} text={cats[k]} on={cat === k} onPress={() => setPicked(k)} />)}</Row>
              )}
            </>
          )}
        </Part>

        <Part label="Когда это было">
          <Row>
            <Chip text="Сейчас" on={year === undefined} onPress={() => setYear(undefined)} />
            {years.map((y) => <Chip key={y} text={String(y)} on={year === y} onPress={() => setYear(y)} />)}
          </Row>
        </Part>
      </ScrollView>

      <Round tone="mid" label="Закрыть" onPress={close}><Icon name="close" /></Round>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 12, paddingTop: 40, paddingBottom: bottom + 4 }}>
        <Fade color={c.back} stops={[[1, 50], [0, 100]]} style={{ top: 0, bottom: 0 }} />
        <Lime text="Рассказать" wide onPress={save} />
      </View>
    </Animated.View>
  );
}

// На вебе высоту поля задаёт rows, на телефоне поле растёт само.
const lines = (n: number) => (Platform.OS === 'web' ? ({ rows: n } as object) : {});
const plain = { color: c.paper, padding: 0, outlineWidth: 0, outlineStyle: 'solid', outlineColor: 'transparent', textAlignVertical: 'top' } as const;

function Row({ children }: { children: ReactNode }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>{children}</ScrollView>;
}

function Part({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <T color={c.quiet} style={{ paddingHorizontal: 20, fontFamily: font.medium }}>{label}</T>
      {children}
    </View>
  );
}
