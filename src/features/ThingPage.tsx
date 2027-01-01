import { useRef, type ReactNode, type RefObject } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Fade } from '@/components/Fade';
import { useFrame } from '@/components/Frame';
import { Glass } from '@/components/Glass';
import { Cover, Photo, type Mode } from '@/components/Photo';
import { Icon, Switch, T, Tap } from '@/components/ui';
import { ownerOf, personOf, useStore } from '@/data/store';
import { cover, whenOf, type Shot, type Story, type Thing } from '@/data/things';
import { clamp } from '@/lib';
import { c, font, inkOn, skinOf, type Skin } from '@/theme';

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
  /** Низ страницы у хозяина: обмен, убрать. */
  foot?: ReactNode;
};

/**
 * Страница вещи. Первый экран это свежая история во весь кадр,
 * ниже прокруткой уходим в прошлое до самой первой.
 */
export function ThingPage({ thing, w, h, mode, live, at, onAt, scroller, from, foot }: Props) {
  const { bottom, top, h: screen } = useFrame();
  const still = useReducedMotion();
  const store = useStore();
  const [first, ...older] = thing.stories;
  const shown = clamp(at, 0, first.shots.length - 1);
  const skin = skinOf(thing.tone, first.shots[0].bg);
  const ink = inkOn(first.shots[shown].tone ?? thing.tone);
  const turn = (d: number) => onAt(clamp(shown + d, 0, first.shots.length - 1));
  const more = thing.owner === 'me' ? [] : store.things.filter((t) => t.owner === thing.owner && t.id !== thing.id);

  const side = Gesture.Pan()
    .enabled(live && first.shots.length > 1)
    .activeOffsetX([-16, 16])
    .failOffsetY([-12, 12])
    .onEnd((e) => {
      if (Math.abs(e.translationX) > 30) scheduleOnRN(turn, e.translationX < 0 ? 1 : -1);
    });

  // Слова начинаются на первом экране и уходят под плашку: видно, что есть продолжение.
  const lift = bottom + 78 + 168;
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
          {/* Следующий снимок всегда начинается ниже первого экрана. */}
          <View pointerEvents="none" style={{ minHeight: lift - 36 }}><Words story={first} thing={thing} skin={skin} big /></View>
          {first.swap && <Pair story={first} thing={thing} w={w} />}
          {older.map((s) => (
            <View key={s.id} onLayout={s.id === from ? (e) => jump(e.nativeEvent.layout.y) : undefined} style={{ gap: 20 }}>
              {s.swap ? <Pair story={s} thing={thing} w={w} /> : <Film shots={s.shots} w={w} alt={thing.name} />}
              <Words story={s} thing={thing} skin={skin} />
            </View>
          ))}
          {more.length > 0 && (
            <View style={{ gap: 14 }}>
              <T kind="title" color={skin.ink} style={{ paddingHorizontal: 20 }}>{`Ещё у ${ownerOf(thing).of}`}</T>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }}>
                {more.map((t) => (
                  <Tap key={t.id} label={t.name} onPress={() => router.push({ pathname: '/t/[id]', params: { id: t.id } })} style={{ width: 132, gap: 8 }}>
                    <View style={{ width: 132, height: 172, borderRadius: 22, overflow: 'hidden', backgroundColor: cover(t).bg }}><Photo shot={cover(t)} w={132} h={172} mode="tile" /></View>
                    <T kind="note" color={skin.ink} lines={2}>{t.name}</T>
                  </Tap>
                ))}
              </ScrollView>
            </View>
          )}
          {foot}
        </Animated.View>
      )}
    </ScrollView>
  );
}

function Words({ story, thing, skin, big }: { story: Story; thing: Thing; skin: Skin; big?: boolean }) {
  const named = story.by !== 'me' && (big || story.by !== thing.owner);
  return (
    <View pointerEvents="none" style={{ paddingHorizontal: 20, gap: 8 }}>
      <T color={skin.quiet} style={{ fontFamily: font.medium }}>{named ? `${personOf(story.by).name}, ${whenOf(story).toLowerCase()}` : whenOf(story)}</T>
      <T kind="hero" head color={skin.ink} style={big ? { fontSize: 32, lineHeight: 36 } : { fontSize: 25, lineHeight: 29 }}>{story.title}</T>
      {!!story.text && <T color={skin.soft} style={{ fontSize: 17, lineHeight: 25 }}>{story.text}</T>}
      {story.swap && <T color={skin.soft} style={{ fontSize: 17, lineHeight: 25 }}>{`Обмен с ${personOf(story.swap.to).by}. Взамен уехала вещь «${story.swap.name}».`}</T>}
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
