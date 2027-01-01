import { useRef, useState, type ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Fade } from '@/components/Fade';
import { useFrame } from '@/components/Frame';
import { Glass } from '@/components/Glass';
import { Cover, Haze } from '@/components/Photo';
import { useSheets } from '@/components/Sheets';
import { Shutter } from '@/components/Shutter';
import { Chip, Icon, Lime, Round, T, Tap } from '@/components/ui';
import { guessCat } from '@/data/search';
import { useStore } from '@/data/store';
import { sampleTwo } from '@/data/mark';
import { cats, cover, sample, type Cat, type Shot } from '@/data/things';
import { clamp, manyFromGallery } from '@/lib';
import { c, font } from '@/theme';
import { useLook } from '@/theme/look';

const MAX = 20;
const nowYear = new Date().getFullYear();

/** С чего начать, если в голове пусто. */
const starts = ['Откуда она у меня', 'Где мы побывали', 'Что с ней случилось', 'Почему не отдам'];

const years = Array.from({ length: 40 }, (_, k) => nowYear - 1 - k);

/**
 * Один экран на три случая: новая вещь (снимок и название, история по желанию),
 * новая история про свою вещь (`thing`) и правка старой (`story`).
 */
export default function Add() {
  const look = useLook();
  const { thing: id, story } = useLocalSearchParams<{ thing?: string; story?: string }>();
  const { w, h, top, bottom } = useFrame();
  const store = useStore();
  const about = store.mine.find((t) => t.id === id);
  const fresh = !about;
  const old = about?.stories.find((s) => s.id === story);
  const { sure } = useSheets();
  // Камеру из примеров обжитой уже показал, у него в запасе шлем.
  const demo = store.account === 'home' ? sampleTwo : sample;

  const [shots, setShots] = useState<Shot[]>(old?.shots ?? []);
  const [isSample, setIsSample] = useState(false);
  const [name, setName] = useState('');
  const [picked, setPicked] = useState<Cat | null>(null);
  const [tell, setTell] = useState(!fresh);
  const [title, setTitle] = useState(old?.title ?? '');
  const [text, setText] = useState(old?.text ?? '');
  const [year, setYear] = useState<number | undefined>(old && old.year !== nowYear ? old.year : undefined);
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
    if (!fresh && !title.trim()) return store.say('Нужна хотя бы одна строка');
    store.login('new');
    store.finishStart();
    const draft = { title, text, shots, year };
    if (about && old) {
      store.rewrite(about.id, old.id, { ...draft, year: year ?? nowYear });
      store.say('Сохранено');
      return close();
    }
    store.say(about ? 'История на месте' : 'Вещь на месте');
    if (about) {
      store.tell(about.id, draft);
      // Страница вещи уже под нами и сама доедет до новой истории.
      if (router.canGoBack()) return router.back();
    }
    const to = about?.id ?? store.add({ name, cat: cat ?? undefined, sample: isSample ? demo : undefined }, draft).id;
    router.replace({ pathname: '/t/[id]', params: { id: to } });
  };

  // Историю без снимков править можно, начинать с неё нельзя.
  if (!shots.length && !old) {
    return (
      <View style={{ width: w, height: h }}>
        <Haze shot={cover(about ?? store.active ?? store.others[1])} />
        <View style={{ position: 'absolute', left: 28, right: 28, top: '34%', gap: 12 }}>
          <T kind="hero" head style={{ fontSize: 34, lineHeight: 39, textAlign: 'center' }}>{about ? `Что нового\nу ${about.name}?` : 'Покажи вещь'}</T>
          {!about && <T style={{ textAlign: 'center', fontSize: 17, lineHeight: 24 }}>{'Часы, книга, ботинки, машина.\nПодойдёт любая'}</T>}
        </View>
        <Round label="Закрыть" onPress={close}><Icon name="close" /></Round>
        <Shutter demo={fresh && !store.mine.some((t) => t.id === demo.id) ? demo : undefined} onSnap={(s) => { setShots(s.shots); setIsSample(!!s.sample); if (s.sample) setName(demo.name); }} />
      </View>
    );
  }

  const tall = Math.round(Math.min(fresh ? 340 : 280, h * (fresh ? 0.4 : 0.33)));
  return (
    <Animated.View entering={FadeIn.duration(260)} style={{ width: w, height: h, backgroundColor: look.back, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: h * 0.6 }}>
        <Haze shot={shots[0] ?? cover(about ?? sample)} />
        <Fade color={look.back} to="bottom" stops={[[0, 20], [1, 96]]} style={{ top: 0, bottom: 0 }} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 64, paddingBottom: bottom + 110, gap: 22 }}>
        <Shots shots={shots} tall={tall} free={!!old && (about?.stories.filter((s) => s.shots.length).length ?? 0) > 1} onDrop={(k) => setShots((all) => all.filter((_, n) => n !== k))} onMore={more} />

        {fresh && (
          <>
            <View style={{ paddingHorizontal: 20 }}>
              <TextInput
                ref={nameRef}
                aria-label="Что это?"
                placeholder="Что это?"
                placeholderTextColor={look.hint}
                selectionColor={c.lime}
                value={name}
                onChangeText={(v) => setName(v.replace(/\n/g, ' '))}
                multiline
                {...lines(name.length > 18 ? 2 : 1)}
                maxLength={50}
                style={[plain, { color: look.ink, fontFamily: font.semi, fontSize: 32, lineHeight: 37, letterSpacing: -0.9, minHeight: name.length > 18 ? 74 : 37 }]}
              />
            </View>
            {(!!name.trim() || picked) && (
              <Row>{(Object.keys(cats) as Cat[]).sort((a, b) => Number(b === guess) - Number(a === guess)).map((k) => <Chip key={k} text={cats[k]} on={cat === k} onPress={() => setPicked(k)} />)}</Row>
            )}
          </>
        )}

        {!tell ? (
          <Tap label="Добавить историю" onPress={() => setTell(true)} style={{ marginHorizontal: 12 }}>
            <Glass tone={look.light ? 'light' : 'dark'} radius={26} style={{ minHeight: 76, paddingHorizontal: 18, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={{ flex: 1, gap: 3 }}>
                <T style={{ fontFamily: font.medium, fontSize: 16, lineHeight: 21 }}>Есть что рассказать?</T>
                <T kind="note" color={look.quiet}>Можно и потом. Например, откуда она у тебя</T>
              </View>
              <Icon name="add" />
            </Glass>
          </Tap>
        ) : (
          <>
            <View style={{ paddingHorizontal: 20, gap: 10 }}>
              <TextInput
                aria-label="О чём история"
                placeholder="О чём история?"
                placeholderTextColor={look.hint}
                selectionColor={c.lime}
                value={title}
                onChangeText={(v) => setTitle(v.replace(/\n/g, ' '))}
                multiline
                {...lines(title.length > 22 ? 2 : 1)}
                maxLength={70}
                style={[plain, { color: look.ink, fontFamily: font.semi, fontSize: 25, lineHeight: 30, letterSpacing: -0.5, minHeight: title.length > 22 ? 60 : 30 }]}
              />
              <TextInput
                aria-label="Подробнее"
                placeholder="Можно в двух словах"
                placeholderTextColor={look.hint}
                selectionColor={c.lime}
                value={text}
                onChangeText={setText}
                multiline
                {...lines(Math.max(2, Math.ceil(text.length / 34)))}
                maxLength={1200}
                style={[plain, { color: look.ink, fontFamily: font.regular, fontSize: 17, lineHeight: 25, minHeight: Math.max(50, Math.ceil(text.length / 34) * 25) }]}
              />
            </View>
            {(!title || starts.includes(title)) && (
              <Row>{starts.map((s) => <Chip key={s} text={s} on={title === s} onPress={() => setTitle(s)} />)}</Row>
            )}
            <View style={{ gap: 10 }}>
              <T color={look.quiet} style={{ paddingHorizontal: 20, fontFamily: font.medium }}>Когда это было</T>
              <Row>
                <Chip text="Сейчас" on={year === undefined} onPress={() => setYear(undefined)} />
                {[...years].sort((a, b) => Number(b === old?.year) - Number(a === old?.year)).map((y) => <Chip key={y} text={String(y)} on={year === y} onPress={() => setYear(y)} />)}
              </Row>
            </View>
          </>
        )}
      </ScrollView>

      <Round label="Закрыть" onPress={close}><Icon name="close" /></Round>
      {about && old && (
        <Round side="right" label="Удалить историю" onPress={() => {
          if (old.shots.length && about.stories.filter((s) => s.shots.length).length < 2) return store.say('Это единственный снимок вещи');
          sure({ title: 'Удалить историю?', note: 'Сама вещь останется', yes: 'Удалить', go: () => { store.drop(about.id, old.id); store.say('Удалено'); close(); } });
        }}><Icon name="trash" size={22} /></Round>
      )}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 12, paddingTop: 40, paddingBottom: bottom + 4 }}>
        <Fade color={look.back} stops={[[1, 50], [0, 100]]} style={{ top: 0, bottom: 0 }} />
        <Lime text={!store.telegram ? 'Войти через Telegram' : fresh || old ? 'Готово' : 'Рассказать'} icon={store.telegram ? undefined : 'telegram'} wide onPress={save} />
      </View>
    </Animated.View>
  );
}

// На вебе высоту поля задаёт rows, на телефоне поле растёт само.
const lines = (n: number) => (Platform.OS === 'web' ? ({ rows: n } as object) : {});
const plain = { padding: 0, outlineWidth: 0, outlineStyle: 'solid', outlineColor: 'transparent', textAlignVertical: 'top' } as const;

function Shots({ shots, tall, free, onDrop, onMore }: { shots: Shot[]; tall: number; /** Можно убрать и последний: у вещи есть другие снимки. */ free?: boolean; onDrop: (k: number) => void; onMore: () => void }) {
  const look = useLook();
  const { w } = useFrame();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: 12 }}>
      {shots.map((s, k) => (
        <View key={k}>
          <Cover shot={s} w={Math.round(clamp((tall * s.w) / s.h, 130, w - 90))} h={tall} radius={22} alt={`Снимок ${k + 1}`} />
          {(shots.length > 1 || free) && (
            <View style={{ position: 'absolute', right: 6, top: 6 }}>
              <Tap label={`Убрать снимок ${k + 1}`} onPress={() => onDrop(k)}>
                <Glass tone={look.tone} radius={18} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} /></Glass>
              </Tap>
            </View>
          )}
        </View>
      ))}
      {shots.length < MAX && (
        <Tap label="Добавить фото или видео" onPress={onMore}>
          <Glass tone={look.tone} radius={22} style={{ width: 92, height: tall, alignItems: 'center', justifyContent: 'center' }}>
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
