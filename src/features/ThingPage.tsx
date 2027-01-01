import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Fade } from '@/components/Fade';
import { useFrame } from '@/components/Frame';
import { Glass } from '@/components/Glass';
import { Cover, Face, Photo, type Mode } from '@/components/Photo';
import { Icon, Switch, T, Tap } from '@/components/ui';
import { twinsOf } from '@/data/search';
import { ownerOf, personOf, useStore } from '@/data/store';
import { cover, inTheme, lead, since, themes, told, whenOf, type Shot, type Story, type Thing } from '@/data/things';
import { clamp, tales } from '@/lib';
import { c, font, inkOn, skinOf, type Skin } from '@/theme';

import { Next, People } from './Around';

type Props = {
  thing: Thing;
  /** Размер сцены сейчас: плитка, половина экрана или весь экран. */
  w: number;
  h: number;
  mode: Mode;
  /** Вещь открыта: видны слова, работает прокрутка. */
  live: boolean;
  at: number;
  onAt: (n: number) => void;
  scroller: RefObject<ScrollView | null>;
  /** Открыть сразу на этой истории. */
  from?: string;
  /** Предложить обмен, если хозяин не против. */
  onSwap?: () => void;
  /** Низ страницы у хозяина: обмен, убрать. */
  foot?: ReactNode;
};

/**
 * Страница вещи. На первом экране сама вещь: снимок, имя, хозяин.
 * Ниже её биография, от свежего к самому первому, а в конце куда идти дальше.
 */
export function ThingPage({ thing, w, h, mode, live, at, onAt, scroller, from, onSwap, foot }: Props) {
  const { bottom, top, h: screen } = useFrame();
  const still = useReducedMotion();
  const store = useStore();
  const first = lead(thing);
  const own = thing.owner === 'me';
  const who = ownerOf(thing);
  const n = told(thing);
  const count = !n ? 'Пока без истории' : n > 1 ? `${tales(n)}, с ${since(thing)}` : tales(n);
  const shown = clamp(at, 0, first.shots.length - 1);
  const skin = skinOf(thing.tone, first.shots[0].bg);
  const ink = inkOn(first.shots[shown].tone ?? thing.tone);
  const turn = (d: number) => onAt(clamp(shown + d, 0, first.shots.length - 1));
  const waiting = store.asked.filter((q) => q.thing === thing.id);

  // Куда дальше: такая же у других, вещи с похожей судьбой, остальное у хозяина. Без повторов.
  const same = twinsOf(store.things, thing);
  const topic = thing.themes?.find((id) => store.things.some((t) => t.id !== thing.id && t.owner !== thing.owner && inTheme(t, id)));
  const alike = topic ? store.things.filter((t) => t.id !== thing.id && inTheme(t, topic) && !same.includes(t)) : [];
  const more = own ? [] : store.things.filter((t) => t.owner === thing.owner && t.id !== thing.id && !alike.includes(t));

  const side = Gesture.Pan()
    .enabled(live && first.shots.length > 1)
    .activeOffsetX([-16, 16])
    .failOffsetY([-12, 12])
    .onEnd((e) => {
      if (Math.abs(e.translationX) > 30) scheduleOnRN(turn, e.translationX < 0 ? 1 : -1);
    });

  // Имя и хозяин целиком на первом экране, история уходит под плашку: видно, что есть продолжение.
  const [headH, setHeadH] = useState(100);
  const lift = bottom + 78 + headH + (screen < 720 ? 62 : 92);
  // Ответили, пока страница открыта: подвозим к ответу.
  const fresh = thing.stories[0];
  const last = useRef(fresh.id);
  useEffect(() => {
    if (last.current === fresh.id) return;
    last.current = fresh.id;
    if (live && fresh.ask) scroller.current?.scrollTo({ y: Math.round(screen * 0.24), animated: !still });
  }, [fresh, live, screen, still, scroller]);

  const jumped = useRef(false);
  const jump = (y: number) => {
    if (jumped.current) return;
    jumped.current = true;
    scroller.current?.scrollTo({ y: h - lift + y - top - 64, animated: false });
  };

  return (
    <ScrollView ref={scroller} scrollEnabled={live} showsVerticalScrollIndicator={false} style={{ flex: 1, backgroundColor: live ? skin.bg : undefined }} contentContainerStyle={{ paddingBottom: live ? bottom + 130 : 0 }}>
      <GestureDetector gesture={side} touchAction="pan-y">
        <View style={{ width: w, height: h, overflow: 'hidden', backgroundColor: first.shots[shown].bg }}>
          {first.shots.map((s, k) => (
            <Photo key={k} shot={s} w={w} h={h} mode={mode} glide mid={live ? screen * 0.42 : undefined} hidden={k !== shown} alt={k === shown ? thing.name : undefined} />
          ))}
          {live && (
            <>
              <Animated.View entering={FadeIn.duration(still ? 0 : 320)} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: h * 0.58 }}><Fade color={skin.bg} stops={[[1, 0], [0.84, 26], [0.5, 56], [0, 100]]} style={{ top: 0, bottom: 0 }} /></Animated.View>
              {first.shots.length > 1 && (
                <>
                  <View style={{ position: 'absolute', left: 0, right: 0, top: top + 60, bottom: lift, flexDirection: 'row' }}>
                    <Pressable aria-label="Предыдущее фото" style={{ flex: 2 }} onPress={() => turn(-1)} />
                    <Pressable aria-label="Следующее фото" style={{ flex: 3 }} onPress={() => turn(1)} />
                  </View>
                  <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: top + 22, flexDirection: 'row', justifyContent: 'center', gap: 5 }}>
                    {first.shots.map((_, k) => <View key={k} style={{ height: 4, width: k === shown ? 20 : 6, borderRadius: 2, backgroundColor: ink, opacity: k === shown ? 1 : 0.55 }} />)}
                  </View>
                </>
              )}
            </>
          )}
        </View>
      </GestureDetector>

      {live && (
        <Animated.View entering={FadeIn.duration(still ? 0 : 320)} pointerEvents="box-none" style={{ marginTop: -lift, gap: 72 }}>
          <View pointerEvents="box-none" style={{ gap: 26 }}>
            <View pointerEvents="box-none" onLayout={(e) => setHeadH(Math.round(e.nativeEvent.layout.height))} style={{ paddingHorizontal: 20, gap: 12 }}>
              <View pointerEvents="none"><T kind="hero" head color={skin.ink} style={{ fontSize: 34, lineHeight: 38, letterSpacing: -1 }}>{thing.name}</T></View>
              {own ? (
                <T color={skin.soft} style={{ fontFamily: font.medium }}>{count}</T>
              ) : (
                <Tap label={`Профиль ${who.of}`} onPress={() => router.push({ pathname: '/u/[who]', params: { who: thing.owner } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 44, alignSelf: 'flex-start' }}>
                  {who.face && <Face shot={who.face} size={36} />}
                  <View>
                    <T color={skin.ink} style={{ fontFamily: font.medium, lineHeight: 19 }}>{who.name}</T>
                    <T kind="note" color={skin.soft}>{count}</T>
                  </View>
                </Tap>
              )}
            </View>
            {waiting.map((q) => (
              <View key={q.text} style={{ paddingHorizontal: 20, gap: 8 }}>
                <Asked by="me" text={q.text} skin={skin} />
                <T color={skin.quiet}>{`${who.name} увидит вопрос. Ответ появится здесь`}</T>
              </View>
            ))}
            <Chapter story={thing.stories[0]} bare={thing.stories[0] === first} thing={thing} skin={skin} w={w} />
            <People thing={thing} skin={skin} />
            {onSwap && <Swap thing={thing} skin={skin} onPress={onSwap} />}
          </View>
          {thing.stories.slice(1).map((s) => (
            <View key={s.id} onLayout={s.id === from ? (e) => jump(e.nativeEvent.layout.y) : undefined}>
              <Chapter story={s} bare={s === first} thing={thing} skin={skin} w={w} />
            </View>
          ))}
          <Next title={`Есть не только у ${own ? 'тебя' : who.of}`} things={same} skin={skin} owners />
          {topic && <Next title={themes[topic]} things={alike} skin={skin} />}
          <Next title={`Ещё у ${who.of}`} things={more} skin={skin} />
          {foot}
        </Animated.View>
      )}
    </ScrollView>
  );
}

/** Глава биографии. `bare`: её снимки уже стоят на первом экране, нужны только слова. */
function Chapter({ story, bare, thing, skin, w }: { story: Story; bare: boolean; thing: Thing; skin: Skin; w: number }) {
  // Вещь пока просто показали: снимки уже наверху, добавить нечего.
  if (bare && !story.title && !story.ask && !story.swap) return null;
  return (
    <View pointerEvents="box-none" style={{ gap: 20 }}>
      {story.swap ? <Pair story={story} thing={thing} w={w} /> : !bare && story.shots.length > 0 && <Film shots={story.shots} w={w} alt={thing.name} />}
      <Words story={story} thing={thing} skin={skin} />
    </View>
  );
}

function Words({ story, thing, skin }: { story: Story; thing: Thing; skin: Skin }) {
  const foreign = story.by !== thing.owner && story.by !== 'me';
  return (
    <View pointerEvents="none" style={{ paddingHorizontal: 20, gap: 8 }}>
      <T color={skin.quiet} style={{ fontFamily: font.medium }}>{foreign ? `${personOf(story.by).name}, ${whenOf(story).toLowerCase()}` : whenOf(story)}</T>
      {story.ask && <Asked by={story.ask.by} text={story.ask.text} skin={skin} />}
      {!!story.title && <T kind="hero" head color={skin.ink} style={{ fontSize: 25, lineHeight: 29 }}>{story.title}</T>}
      {!!story.text && <T color={skin.soft} style={{ fontSize: 17, lineHeight: 25 }}>{story.text}</T>}
      {story.swap && <T color={skin.soft} style={{ fontSize: 17, lineHeight: 25 }}>{`Обмен с ${personOf(story.swap.to).by}. Взамен уехала вещь «${story.swap.name}».`}</T>}
    </View>
  );
}

/** Вопрос, из которого выросла глава. */
function Asked({ by, text, skin }: { by: string; text: string; skin: Skin }) {
  const store = useStore();
  const face = by === 'me' ? store.me.face : personOf(by).face;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start', maxWidth: '100%', padding: 5, paddingRight: 16, borderRadius: 22, backgroundColor: skin.line, marginVertical: 2 }}>
      {face && <Face shot={face} size={32} />}
      <T color={skin.ink} style={{ flexShrink: 1, fontFamily: font.medium }}>{text}</T>
    </View>
  );
}

/** Обмен тихий: строка на странице, а не призыв в плашке. */
function Swap({ thing, skin, onPress }: { thing: Thing; skin: Skin; onPress: () => void }) {
  const store = useStore();
  const sent = !!store.sent[thing.id];
  const who = ownerOf(thing);
  return (
    <View style={{ marginHorizontal: 20, paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: skin.line, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Icon name="swap" color={skin.ink} />
      <T color={skin.ink} style={{ flex: 1, fontFamily: font.medium }}>{sent ? `${who.name} думает над обменом` : `${who.name} не против обмена`}</T>
      <Tap label={sent ? 'Отменить предложение' : 'Предложить обмен'} onPress={() => { if (!sent) return onPress(); store.recall(thing.id); store.say('Предложение отменено'); }} style={{ height: 44, justifyContent: 'center' }}>
        <T color={skin.ink} style={{ fontFamily: font.medium, textDecorationLine: 'underline' }}>{sent ? 'Отменить' : 'Предложить'}</T>
      </Tap>
    </View>
  );
}

/** Плёнка: один снимок во всю ширину, несколько листаются вбок в своих пропорциях. */
export function Film({ shots, w, alt }: { shots: Shot[]; w: number; alt?: string }) {
  if (shots.length === 1) return <Cover shot={shots[0]} w={w} h={Math.round(Math.min((w * shots[0].h) / shots[0].w, w * 1.3))} alt={alt} />;
  const tall = Math.round(Math.min(400, w * 0.98));
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" contentContainerStyle={{ gap: 6, paddingHorizontal: 12 }}>
      {shots.map((s, k) => <Cover key={k} shot={s} w={Math.round(clamp((tall * s.w) / s.h, 180, w - 60))} h={tall} radius={22} alt={alt} />)}
    </ScrollView>
  );
}

/** Вещь сменила хозяина: слева что отдали, справа что получили. */
function Pair({ story, thing, w }: { story: Story; thing: Thing; w: number }) {
  if (!story.swap) return null;
  const side = (w - 24 - 4) / 2;
  const tall = Math.round(side * 1.2);
  return (
    <View style={{ flexDirection: 'row', gap: 4, paddingHorizontal: 12 }}>
      {[story.swap.gave, story.shots[0]].map((s, k) => (
        <View key={k} style={{ width: side, height: tall, borderRadius: 22, overflow: 'hidden', backgroundColor: s.bg }}>
          <Photo shot={s} w={side} h={tall} mode="tile" alt={k ? thing.name : story.swap?.name} />
        </View>
      ))}
      <View pointerEvents="none" style={{ position: 'absolute', left: w / 2 - 26, top: tall / 2 - 26 }}>
        <Glass tone="mid" radius={26} style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}><Icon name="swapH" /></Glass>
      </View>
    </View>
  );
}

/** Настройки своей вещи внизу её страницы. */
export function OwnerFoot({ thing, sure, onDrop }: { thing: Thing; sure: boolean; onDrop: () => void }) {
  const store = useStore();
  const skin = skinOf(thing.tone, cover(thing).bg);
  return (
    <View style={{ marginHorizontal: 20, borderTopWidth: 1, borderColor: skin.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 18, borderBottomWidth: 1, borderColor: skin.line }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T color={skin.ink} style={{ fontFamily: font.medium, fontSize: 17, lineHeight: 22 }}>Можно меняться</T>
          <T kind="note" color={skin.quiet}>Другие смогут предложить взамен свою вещь</T>
        </View>
        <Switch label="Можно меняться" on={!!thing.open} onChange={(v) => store.setOpen(thing.id, v)} ink={skin.ink} />
      </View>
      <Tap label={sure ? 'Точно убрать?' : 'Убрать вещь'} onPress={onDrop} style={{ height: 58, justifyContent: 'center' }}>
        <T color={sure ? c.ink : skin.quiet} style={[{ fontFamily: font.medium, fontSize: 17, lineHeight: 22, alignSelf: 'flex-start' }, sure && { backgroundColor: c.paper, borderRadius: 12, overflow: 'hidden', paddingHorizontal: 12, paddingVertical: 6 }]}>{sure ? 'Точно убрать?' : 'Убрать вещь'}</T>
      </Tap>
    </View>
  );
}
