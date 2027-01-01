import { useRef, useState, type ReactNode, type RefObject } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Fade } from '@/components/Fade';
import { useFrame } from '@/components/Frame';
import { Glass } from '@/components/Glass';
import { CommentRow } from '@/components/CommentRow';
import { NAV } from '@/components/Nav';
import { Cover, Face, Photo, type Mode } from '@/components/Photo';
import { useSheets } from '@/components/Sheets';
import { Follow, Reactions } from '@/components/Social';
import { Count, Icon, Switch, T, Tap } from '@/components/ui';
import { twinsOf } from '@/data/search';
import { ownerOf, personOf, useStore } from '@/data/store';
import { cover, inTheme, lead, themes, told, whenOf, type Shot, type Story, type Thing } from '@/data/things';
import { bids, clamp } from '@/lib';
import { c, font, inkOn, lookSkin, photoSkin, skinOf, type Look, type Skin } from '@/theme';
import { useLook } from '@/theme/look';

import { Next } from './Around';

/** Светлая вещь живёт на своём цвете, остальные на цвете темы. */
const pageSkin = (look: Look, thing: Thing, bg: string): Skin => (thing.tone === 'light' ? skinOf('light', bg) : lookSkin(look));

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
  /** Где стоит вещь на плитке, пока страница не раскрыта. */
  rest?: number;
  /** Предложить обмен, если хозяин не против. */
  onSwap?: () => void;
  /** Низ страницы у хозяина: обмен, убрать. */
  foot?: ReactNode;
};

/**
 * Страница вещи. На первом экране сама вещь: снимок, имя, хозяин, реакции.
 * Ниже истории с самого начала, комментарии и куда идти дальше.
 */
export function ThingPage({ thing, w, h, mode, live, at, onAt, scroller, from, rest, onSwap, foot }: Props) {
  const { bottom, top, h: screen } = useFrame();
  const look = useLook();
  const still = useReducedMotion();
  const store = useStore();
  const first = lead(thing);
  const { talk } = useSheets();
  const own = thing.owner === 'me';
  const who = ownerOf(thing);
  const face = own ? store.me.face : who.face;
  const talks = thing.comments ?? [];
  const closed = own && store.prefs.talk === 'none';
  // Рассказ с самого начала: хранится от свежих, читается от первой.
  const line = [...thing.stories].reverse().filter((s) => s.title || s.swap);
  const shown = clamp(at, 0, first.shots.length - 1);
  const skin = pageSkin(look, thing, first.shots[0].bg);
  // Тёмный снимок в светлой теме не растворяем в странице: он остаётся карточкой, слова на нём белые.
  const card = look.light && thing.tone !== 'light';
  const head = card ? photoSkin : skin;
  const ink = inkOn(first.shots[shown].tone ?? thing.tone);
  const turn = (d: number) => onAt(clamp(shown + d, 0, first.shots.length - 1));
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

  // Имя, хозяин и реакции целиком на первом экране, под ними видно, что начинаются истории.
  const [headH, setHeadH] = useState(160);
  const peek = screen < 720 ? 24 : 92;
  const cut = card && live ? bottom + NAV + peek - 20 : 0;
  const lift = bottom + NAV + headH + peek;
  // Ушли вглубь: под кругами темнеет, чтобы слова не спорили с кнопками.
  const [deep, setDeep] = useState(false);
  const target = line.some((s) => s.id === store.fresh) ? store.fresh : from;
  const jumped = useRef('');
  const jump = (y: number) => {
    if (!target || jumped.current === target) return;
    jumped.current = target;
    if (target === store.fresh) store.readFresh();
    scroller.current?.scrollTo({ y: h - bottom - NAV - peek + y - top, animated: false });
  };

  return (
    <>
    <ScrollView ref={scroller} scrollEnabled={live} scrollEventThrottle={32} onScroll={(e) => setDeep(e.nativeEvent.contentOffset.y > h - lift - top - 60)} showsVerticalScrollIndicator={false} style={{ flex: 1, backgroundColor: live ? skin.bg : undefined }} contentContainerStyle={{ paddingBottom: live ? bottom + 130 : 0 }}>
      <GestureDetector gesture={side} touchAction="pan-y">
        <View style={{ width: w, height: h - cut, borderBottomLeftRadius: cut ? 30 : 0, borderBottomRightRadius: cut ? 30 : 0, overflow: 'hidden', backgroundColor: first.shots[shown].bg }}>
          {first.shots.map((s, k) => (
            <Photo key={k} shot={s} w={w} h={h} mode={mode} glide mid={mode === 'full' ? (rest !== undefined && h < screen ? rest : screen * 0.42) : undefined} hidden={k !== shown} watch={live} alt={k === shown ? thing.name : undefined} />
          ))}
          {live && (
            <>
              <Animated.View entering={FadeIn.duration(still ? 0 : 320)} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: h * 0.58 }}><Fade color={head.bg} stops={card ? [[0.9, 0], [0.74, 30], [0.4, 62], [0, 100]] : [[1, 0], [0.84, 26], [0.5, 56], [0, 100]]} style={{ top: 0, bottom: 0 }} /></Animated.View>
              {first.shots.length > 1 && (
                <>
                  <View style={{ position: 'absolute', left: 0, right: 0, top: top + 60, bottom: lift - cut, flexDirection: 'row' }}>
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
        <Animated.View entering={FadeIn.duration(still ? 0 : 320)} pointerEvents="box-none" style={{ marginTop: cut - lift, gap: 48 }}>
          <View pointerEvents="box-none" onLayout={(e) => setHeadH(Math.round(e.nativeEvent.layout.height))} style={{ paddingHorizontal: 20, gap: 14 }}>
            <View pointerEvents="none"><T kind="hero" head color={head.ink} style={{ fontSize: 34, lineHeight: 38, letterSpacing: -1 }}>{thing.name}</T></View>
            <View pointerEvents="box-none" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View pointerEvents="box-none" style={{ flex: 1, alignItems: 'flex-start' }}>
                <Tap label={own ? 'Мой профиль' : `Профиль ${who.of}`} onPress={() => (own ? router.navigate('/me') : router.push({ pathname: '/u/[who]', params: { who: thing.owner } }))} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 44 }}>
                  {face && <Face shot={face} size={44} />}
                  <View>
                    <T color={head.ink} style={{ fontFamily: font.medium, fontSize: 16, lineHeight: 20 }}>{own ? store.me.name || 'Ты' : who.name}</T>
                    <T kind="note" color={head.soft}>{thing.secret ? 'Видишь только ты' : thing.ago && w >= 380 ? `Хозяин вещи, ${thing.ago}` : 'Хозяин вещи'}</T>
                  </View>
                </Tap>
              </View>
              {own ? (
                <Tap label="Дописать историю" onPress={() => router.push({ pathname: '/add', params: { thing: thing.id } })} style={{ height: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', backgroundColor: head.ink }}>
                  <T lines={1} color={head.ink === c.ink ? c.paper : c.ink} style={{ fontFamily: font.medium }}>{told(thing) ? 'Дописать' : 'Рассказать'}</T>
                </Tap>
              ) : (
                <Follow who={thing.owner} skin={head} />
              )}
            </View>
            <Reactions thing={thing} tone={thing.tone === 'light' ? 'light' : 'mid'} />
          </View>

          <View style={{ gap: 26 }}>
            <Title text="Истории" n={line.length} skin={skin} />
            {!line.length && <T color={skin.soft} style={{ paddingHorizontal: 20, fontSize: 17, lineHeight: 25 }}>{own ? 'Пока пусто. Начни с того, откуда она у тебя' : 'Хозяин пока ничего не рассказал'}</T>}
            <View>
              {line.map((s, k) => (
                <View key={s.id} onLayout={s.id === target ? (e) => jump(e.nativeEvent.layout.y - 12) : undefined}>
                  <Chapter story={s} bare={s === first && first.shots.length === 1} last={k === line.length - 1} thing={thing} skin={skin} w={w} />
                </View>
              ))}
            </View>
            {onSwap && <Swap thing={thing} skin={skin} onPress={onSwap} />}
          </View>

          <View style={{ gap: 20 }}>
            <Title text="Комментарии" n={talks.length} skin={skin} />
            {talks.length > 0 && <View style={{ paddingHorizontal: 20, gap: 20 }}>{talks.slice(-2).map((m) => <CommentRow key={m.id} c={m} owner={thing.owner} skin={skin} />)}</View>}
            {closed ? <T color={skin.quiet} style={{ paddingHorizontal: 20 }}>Ты закрыл комментарии в настройках</T> : <View style={{ paddingHorizontal: 20 }}>
              <Tap label="Открыть комментарии" onPress={() => talk(thing.id)} style={{ height: 48, paddingHorizontal: 18, borderRadius: 24, justifyContent: 'center', backgroundColor: skin.line }}>
                <T color={skin.soft} style={{ fontSize: 16, lineHeight: 21 }}>{talks.length > 2 ? `Все ${talks.length}. Спросить или ответить` : own ? (talks.length ? 'Ответить' : 'Пока никто не спрашивал') : 'Спроси или скажи'}</T>
              </Tap>
            </View>}
          </View>

          <Next title={`Есть не только у ${own ? 'тебя' : who.of}`} things={same} skin={skin} owners />
          {topic && <Next title={themes[topic]} things={alike} skin={skin} />}
          <Next title={`Ещё у ${who.of}`} things={more} skin={skin} />
          {foot}
        </Animated.View>
      )}
    </ScrollView>
    {live && <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: top + 96, opacity: deep ? 1 : 0, transitionProperty: 'opacity', transitionDuration: 200 }}><Fade color={skin.bg} to="bottom" stops={[[1, 40], [0, 100]]} style={{ top: 0, bottom: 0 }} /></Animated.View>}
    </>
  );
}

function Title({ text, n, skin }: { text: string; n: number; skin: Skin }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, paddingHorizontal: 20 }}>
      <T kind="title" head color={skin.ink} style={{ fontSize: 22, lineHeight: 27 }}>{text}</T>
      {n > 0 && <T color={skin.quiet} style={{ fontFamily: font.medium, fontSize: 17 }}>{n}</T>}
    </View>
  );
}

const RAIL = 48;

/** Одна история на линии времени. `bare`: её единственный снимок уже стоит на первом экране. */
function Chapter({ story, bare, last, thing, skin, w }: { story: Story; bare: boolean; last: boolean; thing: Thing; skin: Skin; w: number }) {
  const foreign = story.by !== thing.owner;
  const { big } = useStore().prefs;
  return (
    <View style={{ paddingBottom: last ? 0 : 44 }}>
      {!last && <View pointerEvents="none" style={{ position: 'absolute', left: 25, top: 18, bottom: -6, width: 2, backgroundColor: skin.line }} />}
      <View pointerEvents="none" style={{ position: 'absolute', left: 21, top: 5, width: 10, height: 10, borderRadius: 5, backgroundColor: skin.ink }} />
      <View style={{ gap: 18 }}>
        <View style={{ paddingLeft: RAIL, paddingRight: 20, gap: 7 }}>
          <T color={skin.quiet} style={{ fontFamily: font.medium, lineHeight: 20 }}>{foreign ? `${story.by === 'me' ? 'Ты' : personOf(story.by).name}, ${whenOf(story).toLowerCase()}` : whenOf(story)}</T>
          <T kind="hero" head color={skin.ink} style={{ fontSize: 23, lineHeight: 28, letterSpacing: -0.6 }}>{story.title}</T>
          {!!story.text && <T color={skin.soft} style={big ? { fontSize: 20, lineHeight: 29 } : { fontSize: 17, lineHeight: 25 }}>{story.text}</T>}
          {story.swap && <T color={skin.soft} style={{ fontSize: 17, lineHeight: 25 }}>{`Обмен с ${personOf(story.swap.to).by}. Взамен уехала вещь «${story.swap.name}».`}</T>}
        </View>
        {story.swap ? <Pair story={story} thing={thing} w={w} /> : !bare && story.shots.length > 0 && <Film shots={story.shots} w={w} left={RAIL} alt={thing.name} />}
      </View>
    </View>
  );
}

/** Обмен тихий: строка на странице, а не призыв в плашке. */
function Swap({ thing, skin, onPress }: { thing: Thing; skin: Skin; onPress: () => void }) {
  const store = useStore();
  const sent = store.bidOn(thing.id);
  const who = ownerOf(thing);
  return (
    <View style={{ marginHorizontal: 20, paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: skin.line, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Icon name="swap" color={skin.ink} />
      <T color={skin.ink} style={{ flex: 1, fontFamily: font.medium }}>{sent ? (sent.state === 'yes' ? 'По рукам, осталось встретиться' : `${who.name} думает над обменом`) : `${who.name} не против обмена`}</T>
      <Tap label={sent ? 'Открыть переписку' : 'Предложить обмен'} onPress={() => (sent ? router.push({ pathname: '/chat/[who]', params: { who: thing.owner } }) : onPress())} style={{ height: 44, justifyContent: 'center' }}>
        <T color={skin.ink} style={{ fontFamily: font.medium, textDecorationLine: 'underline' }}>{sent ? 'В чат' : 'Предложить'}</T>
      </Tap>
    </View>
  );
}

/** Плёнка: один снимок по ширине текста, несколько листаются вбок в своих пропорциях. */
export function Film({ shots, w, left = 12, alt }: { shots: Shot[]; w: number; left?: number; alt?: string }) {
  const wide = w - left - 12;
  if (shots.length === 1) return <View style={{ paddingLeft: left }}><Cover shot={shots[0]} w={wide} h={Math.round(Math.min((wide * shots[0].h) / shots[0].w, wide * 1.25))} radius={22} alt={alt} /></View>;
  const tall = Math.round(Math.min(340, w * 0.82));
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" contentContainerStyle={{ gap: 6, paddingLeft: left, paddingRight: 12 }}>
      {shots.map((s, k) => <Cover key={k} shot={s} w={Math.round(clamp((tall * s.w) / s.h, 180, wide - 30))} h={tall} radius={22} alt={alt} />)}
    </ScrollView>
  );
}

/** Вещь сменила хозяина: слева что отдали, справа что получили. */
function Pair({ story, thing, w }: { story: Story; thing: Thing; w: number }) {
  if (!story.swap) return null;
  const side = (w - RAIL - 12 - 4) / 2;
  const tall = Math.round(side * 1.2);
  return (
    <View style={{ flexDirection: 'row', gap: 4, paddingLeft: RAIL, paddingRight: 12 }}>
      {[story.swap.gave, story.shots[0]].map((s, k) => (
        <View key={k} style={{ width: side, height: tall, borderRadius: 22, overflow: 'hidden', backgroundColor: s.bg }}>
          <Photo shot={s} w={side} h={tall} mode="tile" alt={k ? thing.name : story.swap?.name} />
        </View>
      ))}
      <View pointerEvents="none" style={{ position: 'absolute', left: RAIL + side - 24, top: tall / 2 - 26 }}>
        <Glass tone="mid" radius={26} style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}><Icon name="swapH" color={c.paper} /></Glass>
      </View>
    </View>
  );
}

/** Низ своей вещи: предложения, обмен, правка. */
export function OwnerFoot({ thing }: { thing: Thing }) {
  const store = useStore();
  const skin = pageSkin(useLook(), thing, cover(thing).bg);
  const offers = store.offersFor(thing.id).length;
  const row = { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 72, borderBottomWidth: 1, borderColor: skin.line } as const;
  const words = (title: string, note: string) => (
    <View style={{ flex: 1, gap: 2 }}>
      <T color={skin.ink} style={{ fontFamily: font.medium, fontSize: 17, lineHeight: 22 }}>{title}</T>
      <T kind="note" color={skin.quiet}>{note}</T>
    </View>
  );
  return (
    <View style={{ marginHorizontal: 20, borderTopWidth: 1, borderColor: skin.line }}>
      {offers > 0 && (
        <Tap label={`${bids(offers)} обмена`} onPress={() => router.push({ pathname: '/offers/[id]', params: { id: thing.id } })} style={row}>
          {words(`${bids(offers)} обмена`, 'Листай и выбирай')}
          <Count n={offers} />
          <Icon name="chevron" size={20} color={skin.quiet} />
        </Tap>
      )}
      <View style={row}>
        {words('Можно меняться', 'Другие смогут предложить взамен свою вещь')}
        <Switch label="Можно меняться" on={!!thing.open} onChange={(v) => store.setOpen(thing.id, v)} ink={skin.ink} />
      </View>
      <Tap label="Изменить вещь" onPress={() => router.push({ pathname: '/edit/[id]', params: { id: thing.id } })} style={row}>
        {words('Изменить вещь', 'Название, обложка, истории, кто видит')}
        <Icon name="chevron" size={20} color={skin.quiet} />
      </Tap>
    </View>
  );
}
