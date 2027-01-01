import { useRef, useState, type ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Fade } from '@/components/Fade';
import { useFrame } from '@/components/Frame';
import { Glass } from '@/components/Glass';
import { Cover, Face, Haze } from '@/components/Photo';
import { Shutter } from '@/components/Shutter';
import { Chip, Icon, Lime, Round, T, Tap } from '@/components/ui';
import { guessCat } from '@/data/search';
import { personOf, useStore } from '@/data/store';
import { cats, cover, sample, type Cat, type Shot } from '@/data/things';
import { clamp, manyFromGallery } from '@/lib';
import { c, font } from '@/theme';

const MAX = 20;

/** С чего начать, если в голове пусто. */
const starts = ['Откуда она у меня', 'Где мы побывали', 'Что с ней случилось', 'Почему не отдам'];

const nowYear = new Date().getFullYear();
const years = Array.from({ length: 40 }, (_, k) => nowYear - 1 - k);

/**
 * Один экран на три случая:
 * новая вещь (снимок и название, история по желанию), новая история про свою вещь (`thing`),
 * ответ на вопрос (`thing` и `ask`, снимок не обязателен). `like`: «у меня тоже», название уже вписано.
 */
export default function Add() {
  const { thing: id, like, ask } = useLocalSearchParams<{ thing?: string; like?: string; ask?: string }>();
  const { w, h, top, bottom } = useFrame();
  const store = useStore();
  const about = store.mine.find((t) => t.id === id);
  const twin = store.things.find((t) => t.id === like);
  const question = about && ask ? store.questions.find((q) => q.thing === about.id && q.text === ask) : undefined;
  const fresh = !about;

  const [shots, setShots] = useState<Shot[]>([]);
  const [isSample, setIsSample] = useState(false);
  const [name, setName] = useState(twin?.name ?? '');
  const [picked, setPicked] = useState<Cat | null>(twin?.cat ?? null);
  const [tell, setTell] = useState(!fresh);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [year, setYear] = useState<number | undefined>(undefined);
  const nameRef = useRef<TextInput>(null);

  const guess = name.trim() ? guessCat(name) : null;
  const cat = picked ?? (guess === 'other' ? null : guess);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/feed'));
  const more = async () => {
    const next = await manyFromGallery(MAX - shots.length);
    setShots((all) => [...all, ...next]);
  };
  const save = () => {
    if (fresh && !name.trim()) {
      store.say('Напиши, что это');
      return nameRef.current?.focus();
    }
    if (!fresh && !title.trim()) return store.say(question ? 'Ответь хотя бы парой слов' : 'Нужна хотя бы одна строка');
    store.login();
    store.finishStart();
    const draft = { title, text, shots, year, ask: question ? { by: question.by, text: question.text } : undefined };
    const to = about?.id ?? store.add({ name, cat: cat ?? undefined, sample: isSample ? sample : undefined }, draft).id;
    if (about) store.tell(about.id, draft);
    store.say(question ? `${personOf(question.by).name} увидит ответ` : about ? 'История на месте' : 'Вещь на месте');
    router.replace({ pathname: '/t/[id]', params: { id: to } });
  };

  if (!shots.length && !question) {
    return (
      <View style={{ width: w, height: h }}>
        <Haze shot={cover(about ?? twin ?? store.active ?? store.others[1])} />
        <View style={{ position: 'absolute', left: 28, right: 28, top: '34%', gap: 12 }}>
          <T kind="hero" head style={{ fontSize: 34, lineHeight: 39, textAlign: 'center' }}>{about ? `Что нового\nу ${about.name}?` : twin ? 'Покажи свою' : 'Покажи вещь'}</T>
          {!about && <T style={{ textAlign: 'center', fontSize: 17, lineHeight: 24 }}>{twin ? twin.name : 'Часы, книга, ботинки, машина.\nПодойдёт любая'}</T>}
        </View>
        <Round tone="mid" label="Закрыть" onPress={close}><Icon name="close" /></Round>
        <Shutter demo={fresh && !twin && !store.mine.some((t) => t.id === sample.id)} onSnap={(s) => { setShots(s.shots); setIsSample(!!s.sample); if (s.sample) setName(sample.name); }} />
      </View>
    );
  }

  const tall = Math.round(Math.min(fresh ? 340 : 280, h * (fresh ? 0.4 : 0.33)));
  return (
    <Animated.View entering={FadeIn.duration(260)} style={{ width: w, height: h, backgroundColor: c.back, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: h * 0.6 }}>
        <Haze shot={shots[0] ?? cover(about ?? sample)} />
        <Fade color={c.back} to="bottom" stops={[[0, 20], [1, 96]]} style={{ top: 0, bottom: 0 }} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 64, paddingBottom: bottom + 110, gap: 22 }}>
        {question && (
          <View style={{ paddingHorizontal: 20, gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Face shot={personOf(question.by).face ?? cover(sample)} size={44} />
              <T kind="note" style={{ flex: 1 }}>{`${personOf(question.by).name} спрашивает про ${about?.name}`}</T>
            </View>
            <T kind="hero" head>{question.text}</T>
          </View>
        )}

        {shots.length > 0 && <Shots shots={shots} tall={tall} onDrop={(k) => setShots((all) => all.filter((_, n) => n !== k))} onMore={more} />}

        {fresh && (
          <>
            <View style={{ paddingHorizontal: 20 }}>
              <TextInput
                ref={nameRef}
                aria-label="Что это?"
                placeholder="Что это?"
                placeholderTextColor={ghost}
                selectionColor={c.lime}
                value={name}
                onChangeText={(v) => setName(v.replace(/\n/g, ' '))}
                multiline
                {...lines(name.length > 18 ? 2 : 1)}
                maxLength={50}
                style={[plain, { fontFamily: font.semi, fontSize: 32, lineHeight: 37, letterSpacing: -0.9, minHeight: name.length > 18 ? 74 : 37 }]}
              />
            </View>
            {(!!name.trim() || picked) && (
              <Row>{(Object.keys(cats) as Cat[]).sort((a, b) => Number(b === (twin?.cat ?? guess)) - Number(a === (twin?.cat ?? guess))).map((k) => <Chip key={k} text={cats[k]} on={cat === k} onPress={() => setPicked(k)} />)}</Row>
            )}
          </>
        )}

        {!tell ? (
          <Tap label="Добавить историю" onPress={() => setTell(true)} style={{ marginHorizontal: 12 }}>
            <Glass tone="dark" radius={26} style={{ minHeight: 76, paddingHorizontal: 18, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={{ flex: 1, gap: 3 }}>
                <T style={{ fontFamily: font.medium, fontSize: 16, lineHeight: 21 }}>Есть что рассказать?</T>
                <T kind="note" color={c.quiet}>Можно и потом. Например, откуда она у тебя</T>
              </View>
              <Icon name="add" />
            </Glass>
          </Tap>
        ) : (
          <>
            <View style={{ paddingHorizontal: 20, gap: 10 }}>
              <TextInput
                aria-label={question ? 'Твой ответ' : 'О чём история'}
                placeholder={question ? 'Ответь, как другу' : 'О чём история?'}
                placeholderTextColor={ghost}
                selectionColor={c.lime}
                value={title}
                onChangeText={(v) => setTitle(v.replace(/\n/g, ' '))}
                multiline
                {...lines(title.length > 22 ? 2 : 1)}
                maxLength={70}
                style={[plain, { fontFamily: font.semi, fontSize: 25, lineHeight: 30, letterSpacing: -0.5, minHeight: title.length > 22 ? 60 : 30 }]}
              />
              <TextInput
                aria-label="Подробнее"
                placeholder={question ? 'Подробнее, если хочется' : 'Можно в двух словах'}
                placeholderTextColor={ghost}
                selectionColor={c.lime}
                value={text}
                onChangeText={setText}
                multiline
                {...lines(Math.max(2, Math.ceil(text.length / 34)))}
                maxLength={1200}
                style={[plain, { fontFamily: font.regular, fontSize: 17, lineHeight: 25, minHeight: Math.max(50, Math.ceil(text.length / 34) * 25) }]}
              />
            </View>
            {!question && (!title || starts.includes(title)) && (
              <Row>{starts.map((s) => <Chip key={s} text={s} on={title === s} onPress={() => setTitle(s)} />)}</Row>
            )}
            {!question && (
              <View style={{ gap: 10 }}>
                <T color={c.quiet} style={{ paddingHorizontal: 20, fontFamily: font.medium }}>Когда это было</T>
                <Row>
                  <Chip text="Сейчас" on={year === undefined} onPress={() => setYear(undefined)} />
                  {years.map((y) => <Chip key={y} text={String(y)} on={year === y} onPress={() => setYear(y)} />)}
                </Row>
              </View>
            )}
            {question && !shots.length && <Row><Chip text="Показать на фото" on={false} onPress={more}><View style={{ paddingLeft: 8 }}><Icon name="image" size={20} /></View></Chip></Row>}
          </>
        )}
      </ScrollView>

      <Round tone="mid" label="Закрыть" onPress={close}><Icon name="close" /></Round>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 12, paddingTop: 40, paddingBottom: bottom + 4 }}>
        <Fade color={c.back} stops={[[1, 50], [0, 100]]} style={{ top: 0, bottom: 0 }} />
        <Lime text={!store.telegram ? 'Войти через Telegram' : question ? 'Ответить' : fresh ? 'Готово' : 'Рассказать'} icon={store.telegram ? undefined : 'telegram'} wide onPress={save} />
      </View>
    </Animated.View>
  );
}

const ghost = 'rgba(250,249,245,.62)';
// На вебе высоту поля задаёт rows, на телефоне поле растёт само.
const lines = (n: number) => (Platform.OS === 'web' ? ({ rows: n } as object) : {});
const plain = { color: c.paper, padding: 0, outlineWidth: 0, outlineStyle: 'solid', outlineColor: 'transparent', textAlignVertical: 'top' } as const;

function Shots({ shots, tall, onDrop, onMore }: { shots: Shot[]; tall: number; onDrop: (k: number) => void; onMore: () => void }) {
  const { w } = useFrame();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: 12 }}>
      {shots.map((s, k) => (
        <View key={k}>
          <Cover shot={s} w={Math.round(clamp((tall * s.w) / s.h, 130, w - 90))} h={tall} radius={22} alt={`Снимок ${k + 1}`} />
          {shots.length > 1 && (
            <View style={{ position: 'absolute', right: 6, top: 6 }}>
              <Tap label={`Убрать снимок ${k + 1}`} onPress={() => onDrop(k)}>
                <Glass tone="mid" radius={18} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} /></Glass>
              </Tap>
            </View>
          )}
        </View>
      ))}
      {shots.length < MAX && (
        <Tap label="Добавить фото или видео" onPress={onMore}>
          <Glass tone="mid" radius={22} style={{ width: 92, height: tall, alignItems: 'center', justifyContent: 'center' }}>
            <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><Icon name="add" size={28} /></View>
          </Glass>
        </Tap>
      )}
    </ScrollView>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>{children}</ScrollView>;
}
