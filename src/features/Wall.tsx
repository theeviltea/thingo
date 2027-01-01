import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { Fade } from '@/components/Fade';
import { useFrame } from '@/components/Frame';
import { Face, Photo } from '@/components/Photo';
import { noQuery, Search, SEARCH_ROOM, type Query } from '@/components/Search';
import { Count, Dock, DockText, Eyes, Icon, Lime, Pill, Round, Soft, T, Tap } from '@/components/ui';
import { find } from '@/data/search';
import { ownerOf, useStore } from '@/data/store';
import { cover, faceOf, people, since, type Thing } from '@/data/things';
import { plural, sharePerson, shareThing } from '@/lib';
import { c, ease, font, inkOn, SLOW } from '@/theme';

import { ProfileHead, Years, type Tab } from './Profile';
import { OwnerFoot, ThingPage } from './ThingPage';
import { Trade } from './Trade';

/**
 * Лента и профиль. Плитка раскрывается в страницу вещи на месте, без смены маршрута:
 * wall (плитка) -> open (вещь и её истории) -> trade (обмен, если хозяин не против).
 * Без who это лента всех чужих вещей с поиском, с who это профиль: шапка и сетка.
 */
type Mode = 'wall' | 'open' | 'trade';
type Rect = { left: number; top: number; width: number; height: number };
type Plan = { rects: Rect[]; end: number };

const GAP = 6;
const THIN = 2;

/** Лента: две колонки, каждая вещь своей высоты. */
function wallPlan(list: Thing[], w: number): Plan {
  const cw = (w - GAP * 3) / 2;
  const y = [GAP, GAP];
  const rects = list.map((t) => {
    const k = y[0] <= y[1] ? 0 : 1;
    const r = { left: GAP + k * (cw + GAP), top: y[k], width: cw, height: Math.round(cw * t.ratio) };
    y[k] += r.height + GAP;
    return r;
  });
  return { rects, end: Math.max(...y) };
}

const colsFor = (n: number) => (n === 1 ? 1 : n === 2 || n === 4 ? 2 : 3);

/** Профиль: сетка без дыр. Одна вещь во всю ширину, 2 и 4 в две колонки, дальше в три. */
function gridPlan(n: number, w: number): Plan {
  const cols = colsFor(n);
  const cw = (w - THIN * (cols - 1)) / cols;
  const ch = Math.round(cw * (cols === 1 ? 1.05 : 1.25));
  const rects = Array.from({ length: n }, (_, k) => ({ left: (k % cols) * (cw + THIN), top: THIN + Math.floor(k / cols) * (ch + THIN), width: cw, height: ch }));
  return { rects, end: THIN + Math.ceil(n / cols) * (ch + THIN) };
}

const tales = (n: number) => `${n} ${plural(n, 'история', 'истории', 'историй')}`;
const bids = (n: number) => `${n} ${plural(n, 'предложение', 'предложения', 'предложений')}`;

export function Wall({ openId, from, who }: { openId?: string; from?: string; who?: string }) {
  const { w, h, top } = useFrame();
  const store = useStore();
  const { mine, others, active, sent } = store;
  const own = who === 'me';
  const still = useReducedMotion();
  const ms = still ? 0 : SLOW;

  const [query, setQuery] = useState<Query>(noQuery);
  const [seek, setSeek] = useState(false);
  const [tab, setTab] = useState<Tab>('things');
  const [head, setHead] = useState(380);
  const pool = useMemo(() => (!who ? others : own ? mine : others.filter((t) => t.owner === who)), [who, own, mine, others]);
  const list = useMemo(() => find(pool, query.text, query.cat), [pool, query]);
  const [wanted, setView] = useState<Mode>(openId ? 'open' : 'wall');
  const [openedId, setOpenedId] = useState(openId ?? '');
  const [at, setAt] = useState(0);
  const [stage, setStage] = useState<{ show: boolean; full: boolean; y: number }>({ show: !!openId, full: !!openId, y: 0 });
  const [sure, setSure] = useState(false);
  const scroll = useRef(0);
  const page = useRef<ScrollView>(null);
  const story = useRef<ScrollView>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // В своём профиле последняя клетка это «добавить».
  const plus = own && !query.cat ? 1 : 0;
  const wall = useMemo(() => (who ? gridPlan(list.length + plus, w) : wallPlan(list, w)), [who, list, plus, w]);
  const rest = useMemo(() => (who ? gridPlan(pool.length + 1, w) : wallPlan(pool, w)), [who, pool, w]);
  const pad = who ? head : top - 10 + (seek ? SEARCH_ROOM : 0);
  const round = who ? 0 : 22;
  const tileMode = who && colsFor(list.length + plus) === 1 ? 'half' : 'tile';

  const cur = pool.find((t) => t.id === openedId);
  // Вещь могла уехать к другому хозяину, пока её страница была открыта.
  const view: Mode = cur ? wanted : 'wall';
  const half = Math.round(h * 0.48);

  const openThing = (id: string) => {
    clearTimeout(timer.current);
    setSeek(false);
    setSure(false);
    setOpenedId(id);
    setAt(0);
    setStage({ show: true, full: false, y: scroll.current });
    timer.current = setTimeout(() => {
      setStage({ show: true, full: true, y: 0 });
      setView('open');
    }, 40);
  };
  const close = () => {
    // Пришли по ссылке с другого экрана: возвращаемся туда.
    if (openId && router.canGoBack()) return router.back();
    clearTimeout(timer.current);
    story.current?.scrollTo({ y: 0, animated: false });
    setAt(0);
    setView('wall');
    setStage({ show: true, full: false, y: scroll.current });
    timer.current = setTimeout(() => setStage({ show: false, full: false, y: 0 }), ms);
  };
  const trade = () => {
    story.current?.scrollTo({ y: 0, animated: false });
    setAt(0);
    setView('trade');
  };
  const openSeek = (v: boolean) => {
    setSeek(v);
    if (v) page.current?.scrollTo({ y: 0, animated: !still });
  };
  const drop = () => {
    if (!cur) return;
    if (!sure) return setSure(true);
    setView('wall');
    setStage({ show: false, full: false, y: 0 });
    store.remove(cur.id);
    store.say('Убрано');
  };
  const tell = (id?: string) => router.push(id ? { pathname: '/add', params: { thing: id } } : '/add');

  const k0 = list.findIndex((t) => t.id === openedId);
  const r = wall.rects[Math.max(0, k0)] ?? { left: 0, top: 0, width: w, height: w };
  const rect: Rect = stage.full ? { left: 0, top: 0, width: w, height: view === 'trade' ? half : h } : { left: r.left, top: r.top + pad - stage.y, width: r.width, height: r.height };
  const mode = !stage.full ? tileMode : view === 'trade' ? 'half' : 'full';
  const shot = cur?.stories[0].shots[at] ?? (cur && cover(cur));
  const tone = shot?.tone ?? cur?.tone ?? 'mid';
  const ink = inkOn(tone);
  const offers = own && cur ? store.offersFor(cur.id).length : 0;
  const waiting = mine.find((t) => store.offersFor(t.id).length);
  const inbox = mine.reduce((n, t) => n + store.offersFor(t.id).length, 0);
  const myFace = store.me.face ?? (active && cover(active));

  return (
    <View style={{ width: w, height: h, backgroundColor: c.back, overflow: 'hidden' }}>
      <ScrollView
        ref={page}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onScroll={(e) => { scroll.current = e.nativeEvent.contentOffset.y; }}
        contentContainerStyle={{ minHeight: h, height: tab === 'things' ? pad + wall.end + (who ? 120 : 190) : undefined, paddingBottom: tab === 'things' ? 0 : 130 }}>
        {who && <ProfileHead who={who} things={pool} cat={query.cat} onCat={(cat) => setQuery({ text: '', cat })} tab={tab} onTab={setTab} onHeight={setHead} />}
        {who && tab === 'years' && <Years who={who} />}
        {tab === 'things' && pool.map((t, n) => {
          const k = list.indexOf(t);
          const on = k >= 0;
          const q = on ? wall.rects[k] : rest.rects[n];
          const light = (cover(t).tone ?? t.tone) === 'light';
          return (
            <Animated.View
              key={t.id}
              pointerEvents={on ? 'auto' : 'none'}
              aria-hidden={!on}
              style={{ position: 'absolute', ...q, top: q.top + pad, opacity: on ? 1 : 0, transform: [{ scale: on ? 1 : 0.86 }], transitionProperty: ['left', 'top', 'width', 'height', 'opacity', 'transform'], transitionDuration: still ? 0 : 420, transitionTimingFunction: ease }}>
              <Tap fill label={who ? t.name : `${t.stories[0].title}. ${t.name}, у ${ownerOf(t).of}`} disabled={!on} onPress={() => openThing(t.id)} style={{ borderRadius: round, overflow: 'hidden', backgroundColor: cover(t).bg }}>
                <Photo shot={cover(t)} w={q.width} h={q.height} mode={tileMode} glide />
                {!who && (
                  <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 13, paddingBottom: 12, paddingTop: 64 }}>
                    <Fade color={light ? cover(t).bg : c.back} stops={light ? [[0.96, 30], [0, 92]] : [[0.82, 0], [0.5, 45], [0, 100]]} style={{ top: 0, bottom: 0 }} />
                    <T color={light ? c.ink : c.paper} style={{ fontFamily: font.medium, fontSize: 15, lineHeight: 19 }}>{t.stories[0].title}</T>
                  </View>
                )}
                {own && store.offersFor(t.id).length > 0 && <Count n={store.offersFor(t.id).length} style={{ position: 'absolute', right: 8, top: 8 }} />}
              </Tap>
            </Animated.View>
          );
        })}
        {tab === 'things' && plus > 0 && (
          <View style={{ position: 'absolute', ...wall.rects[list.length], top: wall.rects[list.length].top + pad }}>
            <Tap fill label="Новая вещь" onPress={() => tell()} style={{ backgroundColor: '#1b1c19', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Icon name="add" size={30} />
              {!list.length && <T style={{ fontFamily: font.medium }}>Рассказать про первую вещь</T>}
            </Tap>
          </View>
        )}
        {/* При поиске с результатами подпись не нужна. */}
        {!who && (!list.length || list.length === pool.length) && (
          <View style={{ position: 'absolute', left: 40, right: 40, top: list.length ? wall.end + pad + 34 : pad + 120, gap: 6 }}>
            <T kind="title" style={{ textAlign: 'center', fontSize: 22, lineHeight: 27 }}>{list.length ? 'Пока всё' : 'Такого пока нет'}</T>
            <T color={c.quiet} style={{ textAlign: 'center' }}>{list.length ? 'Дальше твоя история' : 'Попробуй слово короче'}</T>
          </View>
        )}
      </ScrollView>

      {stage.show && cur && (
        <Animated.View
          style={[{ position: 'absolute', overflow: 'hidden', zIndex: 1, borderRadius: stage.full ? 0 : round, transitionProperty: ['left', 'top', 'width', 'height', 'borderRadius'], transitionDuration: ms, transitionTimingFunction: ease }, rect]}>
          <ThingPage
            key={cur.id}
            thing={cur}
            w={rect.width}
            h={rect.height}
            mode={mode}
            live={view === 'open'}
            at={at}
            onAt={setAt}
            scroller={story}
            from={cur.id === openId ? from : undefined}
            foot={own ? <OwnerFoot thing={cur} sure={sure} onDrop={drop} /> : undefined}
          />
        </Animated.View>
      )}

      {view === 'wall' && (
        <>
          {!who ? (
            <>
              <Round tone="mid" label="THINGO" onPress={() => page.current?.scrollTo({ y: 0, animated: !still })}><Eyes seek={seek} /></Round>
              <Search things={pool} open={seek} onOpen={openSeek} query={query} onQuery={setQuery} />
            </>
          ) : (
            <>
              <Round tone="mid" label={own ? 'В ленту' : 'Назад'} onPress={() => (own || !router.canGoBack() ? router.navigate('/feed') : router.back())}>{own ? <Eyes /> : <Icon name="back" />}</Round>
              {!own && <Round tone="mid" side="right" label="Поделиться профилем" onPress={async () => { if (await sharePerson(who, people[who].name)) store.say('Ссылка скопирована'); }}><Icon name="share" size={22} /></Round>}
              {own && waiting && <Pill text={bids(inbox)} onPress={() => router.push({ pathname: '/offers/[id]', params: { id: waiting.id } })} />}
            </>
          )}
          {(!who || own) && (
            <Dock tone="mid">
              {myFace && !own && (
                <View>
                  <Tap label="Мой профиль" onPress={() => router.navigate('/me')}><Face shot={myFace} size={52} /></Tap>
                  {inbox > 0 && <Count key={inbox} n={inbox} style={{ position: 'absolute', right: -6, top: -6 }} />}
                </View>
              )}
              <Pressable role="button" aria-label={active ? `Дописать историю: ${active.name}` : 'Рассказать про вещь'} onPress={() => tell(active?.id)} style={{ flex: 1, minWidth: 0, minHeight: 52, justifyContent: 'center' }}>
                {active ? <DockText tone="mid" title={`Как там ${active.name}?`} note="Допиши историю" /> : <DockText tone="mid" title="Что расскажешь ты?" note="Подойдёт любая вещь" />}
              </Pressable>
              <Tap label="Рассказать" onPress={() => tell(active?.id)} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.lime, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="add" color={c.ink} />
              </Tap>
            </Dock>
          )}
        </>
      )}

      {view === 'open' && cur && (
        <Animated.View key={cur.id} entering={FadeIn.duration(220)} pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 4 }]}>
          <Round
            tone={tone}
            side="right"
            label="Поделиться историей"
            onPress={async () => {
              if (own) router.push({ pathname: '/story/[id]', params: { id: cur.id } });
              else if (await shareThing(cur.id, cur.stories[0].title, cur.name)) store.say('Ссылка скопирована');
            }}>
            <Icon name="share" size={22} color={ink} />
          </Round>
          {offers > 0 && <Pill side="left" tone={tone} text={bids(offers)} onPress={() => router.push({ pathname: '/offers/[id]', params: { id: cur.id } })} />}
          {own ? (
            <Dock tone={tone}>
              <DockText tone={tone} title={cur.name} note={cur.stories.length > 1 ? `${tales(cur.stories.length)}, с ${since(cur)}` : tales(1)} />
              <Soft tone={tone} icon="close" label="Закрыть вещь" onPress={close} />
              <Lime text="Дописать" onPress={() => tell(cur.id)} />
            </Dock>
          ) : (
            <Dock tone={tone}>
              <Pressable role="button" aria-label={`Профиль ${ownerOf(cur).of}`} disabled={!!who} onPress={() => router.push({ pathname: '/u/[who]', params: { who: cur.owner } })} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <OwnerFace who={cur.owner} />
                <DockText tone={tone} title={cur.name} note={sent[cur.id] ? 'Обмен предложен' : `${ownerOf(cur).name}, ${tales(cur.stories.length)}`} />
              </Pressable>
              {sent[cur.id] ? (
                <Soft tone={tone} icon="swap" on label="Отменить предложение" onPress={() => { store.recall(cur.id); store.say('Предложение отменено'); }} />
              ) : cur.open ? (
                <Soft tone={tone} icon="swap" label="Предложить обмен" onPress={trade} />
              ) : null}
              <Soft tone={tone} icon="close" label="Закрыть вещь" onPress={close} />
            </Dock>
          )}
        </Animated.View>
      )}

      {view === 'trade' && cur && <Trade thing={cur} half={half} onClose={() => setView('open')} />}
    </View>
  );
}

function OwnerFace({ who }: { who: string }) {
  const face = faceOf(who);
  return face ? <Face shot={face} size={52} /> : null;
}
