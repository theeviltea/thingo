import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { Fade } from '@/components/Fade';
import { useFrame } from '@/components/Frame';
import { Nav } from '@/components/Nav';
import { Face, Photo } from '@/components/Photo';
import { noQuery, Search, SEARCH_ROOM, type Query } from '@/components/Search';
import { Count, Dock, DockText, Eyes, Icon, Lime, Round, Soft, T, Tap } from '@/components/ui';
import { find, themesIn, twinsOf } from '@/data/search';
import { ownerOf, personOf, useStore } from '@/data/store';
import { cover, lead, people, themes, type Theme, type Thing } from '@/data/things';
import { bids, plural, sharePerson, shareThing } from '@/lib';
import { c, ease, font, inkOn, SLOW } from '@/theme';

import { Ask, Gate } from './Around';
import { ProfileHead, Wanted, Years, type Tab } from './Profile';
import { OwnerFoot, ThingPage } from './ThingPage';
import { Trade } from './Trade';

/**
 * Лента и профиль. Плитка раскрывается в страницу вещи на месте, без смены маршрута:
 * wall (плитка) -> open (вещь и её истории) -> trade (обмен, если хозяин не против).
 * Без who это стена чужих вещей с темами и поиском, с who это профиль: шапка и сетка.
 */
type Mode = 'wall' | 'open' | 'trade';
type Rect = { left: number; top: number; width: number; height: number };
type Plan = { rects: Rect[]; end: number };

const GAP = 6;
const THIN = 2;

/** Место в ленте: вещь или тема. */
type Slot = { key: string; ratio: number; thing?: Thing; theme?: Theme };

/** Темы стоят прямо в стене, после второй, четвёртой и седьмой вещи. */
const inWall: Theme[] = ['mend', 'kin', 'open'];
const after = [1, 3, 6];
const paint: Record<Theme, { bg: string; ink: string; quiet: string }> = {
  mend: { bg: '#fcefe0', ink: c.ink, quiet: '#625d53' },
  kin: { bg: '#1b1c19', ink: c.paper, quiet: c.quiet },
  winters: { bg: '#fcefe0', ink: c.ink, quiet: '#625d53' },
  open: { bg: c.paper, ink: c.ink, quiet: '#625d53' },
};

function slotsOf(list: Thing[], withThemes: boolean): Slot[] {
  const live = withThemes ? inWall.filter((id) => themesIn(list).some((x) => x.id === id)) : [];
  return list.flatMap((t, k) => {
    const mine: Slot = { key: t.id, ratio: t.ratio, thing: t };
    const theme = live[after.indexOf(k)];
    return theme ? [mine, { key: theme, ratio: 0.86, theme }] : [mine];
  });
}

/** Лента: две колонки, каждая вещь своей высоты. */
function wallPlan(list: Slot[], w: number): Plan {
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

export function Wall({ openId, from, who }: { openId?: string; from?: string; who?: string }) {
  const { w, h, top } = useFrame();
  const store = useStore();
  const { mine, others } = store;
  const own = who === 'me';
  const still = useReducedMotion();
  const ms = still ? 0 : SLOW;

  const [query, setQuery] = useState<Query>(noQuery);
  const [seek, setSeek] = useState(false);
  const [tab, setTab] = useState<Tab>('things');
  const [head, setHead] = useState(380);
  const pool = useMemo(() => (!who ? others : own ? mine : others.filter((t) => t.owner === who)), [who, own, mine, others]);
  const list = useMemo(() => find(pool, query.text, query.cat, query.theme), [pool, query]);
  const pure = list.length === pool.length && !query.text.trim() && !query.cat && !query.theme;
  const slots = useMemo(() => slotsOf(list, !who && pure), [list, who, pure]);
  const all = useMemo(() => slotsOf(pool, !who), [pool, who]);
  const [wanted, setView] = useState<Mode>(openId ? 'open' : 'wall');
  const [openedId, setOpenedId] = useState(openId ?? '');
  const [at, setAt] = useState(0);
  const [stage, setStage] = useState<{ show: boolean; full: boolean; y: number }>({ show: !!openId, full: !!openId, y: 0 });
  const [sure, setSure] = useState(false);
  const [sheet, setSheet] = useState<'' | 'ask' | 'want'>('');
  const scroll = useRef(0);
  const page = useRef<ScrollView>(null);
  const story = useRef<ScrollView>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // В своём профиле последняя клетка это «добавить».
  const plus = own && !query.cat ? 1 : 0;
  const wall = useMemo(() => (who ? gridPlan(list.length + plus, w) : wallPlan(slots, w)), [who, list, slots, plus, w]);
  const rest = useMemo(() => (who ? gridPlan(pool.length + 1, w) : wallPlan(all, w)), [who, pool, all, w]);
  const pad = who ? head : top - 10 + (seek ? SEARCH_ROOM : 0);
  const round = who ? 0 : 22;
  const tileMode = who && colsFor(list.length + plus) === 1 ? 'half' : 'tile';

  const cur = pool.find((t) => t.id === openedId);
  // Вещь могла уехать к другому хозяину, пока её страница была открыта.
  const view: Mode = cur ? wanted : 'wall';
  const half = Math.round(h * 0.48);

  const openThing = (id: string) => {
    clearTimeout(timer.current);
    setSheet('');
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
    setSheet('');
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
  const pickTheme = (theme: Theme) => {
    setQuery({ ...noQuery, theme });
    page.current?.scrollTo({ y: 0, animated: !still });
  };
  const tell = (id: string) => router.push({ pathname: '/add', params: { thing: id } });
  const wish = () => {
    if (!cur) return;
    if (!store.telegram) return setSheet('want');
    store.say(wished ? 'Больше не хочешь' : 'Лежит в «Моё», вкладка «Хочу»');
    store.wish(cur.id);
  };

  const placeOf = (id: string) => (who ? list.findIndex((t) => t.id === id) : slots.findIndex((x) => x.key === id));
  const r = wall.rects[Math.max(0, placeOf(openedId))] ?? { left: 0, top: 0, width: w, height: w };
  const rect: Rect = stage.full ? { left: 0, top: 0, width: w, height: view === 'trade' ? half : h } : { left: r.left, top: r.top + pad - stage.y, width: r.width, height: r.height };
  const mode = !stage.full ? tileMode : view === 'trade' ? 'half' : 'full';
  const shot = cur && (lead(cur).shots[at] ?? cover(cur));
  const tone = shot?.tone ?? cur?.tone ?? 'mid';
  const ink = inkOn(tone);
  // Страница едет под кругами: светлое стекло на тёмной вещи терялось бы на светлых снимках.
  const high = tone === 'dark' ? 'mid' : tone;
  const offers = own && cur ? store.offersFor(cur.id).length : 0;
  const asks = own && cur ? store.questions.find((q) => q.thing === cur.id) : undefined;
  const wished = !!cur?.want?.includes('me');
  const same = cur && !own ? twinsOf(mine, cur)[0] : undefined;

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
        {who && <ProfileHead who={who} things={pool} cat={query.cat} onCat={(cat) => setQuery({ ...noQuery, cat })} tab={tab} onTab={setTab} onHeight={setHead} />}
        {who && tab === 'years' && <Years who={who} />}
        {who && tab === 'want' && <Wanted />}
        {tab === 'things' && pool.map((t, n) => {
          const k = placeOf(t.id);
          const on = k >= 0;
          const q = on ? wall.rects[k] : rest.rects[who ? n : all.findIndex((x) => x.key === t.id)];
          const news = own ? store.offersFor(t.id).length + store.questions.filter((x) => x.thing === t.id).length : 0;
          return (
            <Slide key={t.id} on={on} still={still} rect={{ ...q, top: q.top + pad }}>
              <Tap fill label={who ? t.name : `${t.name}, у ${ownerOf(t).of}`} disabled={!on} onPress={() => openThing(t.id)} style={{ borderRadius: round, overflow: 'hidden', backgroundColor: cover(t).bg }}>
                <Photo shot={cover(t)} w={q.width} h={q.height} mode={tileMode} glide />
                <Label thing={t} small={q.width < 150} owner={!who} />
                {news > 0 && <Count n={news} style={{ position: 'absolute', right: 8, top: 8 }} />}
              </Tap>
            </Slide>
          );
        })}
        {!who && all.map((x, n) => {
          if (!x.theme) return null;
          const k = slots.findIndex((y) => y.key === x.key);
          const q = k >= 0 ? wall.rects[k] : rest.rects[n];
          const id = x.theme;
          return <Slide key={id} on={k >= 0} still={still} rect={{ ...q, top: q.top + pad }}><Topic id={id} things={find(pool, '', null, id)} onPress={() => pickTheme(id)} /></Slide>;
        })}
        {tab === 'things' && plus > 0 && (
          <View style={{ position: 'absolute', ...wall.rects[list.length], top: wall.rects[list.length].top + pad }}>
            <Tap fill label="Новая вещь" onPress={() => router.push('/add')} style={{ backgroundColor: '#1b1c19', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Icon name="add" size={30} />
              {!list.length && <T style={{ fontFamily: font.medium }}>Добавить первую вещь</T>}
            </Tap>
          </View>
        )}
        {/* При поиске с результатами подпись не нужна. */}
        {!who && (!list.length || pure) && (
          <View style={{ position: 'absolute', left: 40, right: 40, top: list.length ? wall.end + pad + 34 : pad + 120, gap: 6 }}>
            <T kind="title" style={{ textAlign: 'center', fontSize: 22, lineHeight: 27 }}>{list.length ? 'Пока всё' : 'Такого пока нет'}</T>
            <T color={c.quiet} style={{ textAlign: 'center' }}>{list.length ? 'А что есть у тебя?' : 'Попробуй слово короче'}</T>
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
            onSwap={!own && (cur.open || store.sent[cur.id]) ? trade : undefined}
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
            </>
          )}
          {(!who || own) && <Nav here={own ? 'me' : 'feed'} onTop={() => page.current?.scrollTo({ y: 0, animated: !still })} />}
        </>
      )}

      {view === 'open' && cur && (
        <Animated.View key={cur.id} entering={FadeIn.duration(220)} pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 4 }]}>
          <Round tone={high} label="Назад" onPress={close}><Icon name="back" color={ink} /></Round>
          <Round
            tone={high}
            side="right"
            label="Поделиться вещью"
            onPress={async () => {
              if (own) router.push({ pathname: '/story/[id]', params: { id: cur.id } });
              else if (await shareThing(cur.id, lead(cur).title, cur.name)) store.say('Ссылка скопирована');
            }}>
            <Icon name="share" size={22} color={ink} />
          </Round>
          {own ? (
            <Dock tone={tone}>
              {asks ? (
                <>
                  <DockText tone={tone} title={`${personOf(asks.by).name} спрашивает`} note={asks.text} />
                  <Lime text="Ответить" onPress={() => router.push({ pathname: '/add', params: { thing: cur.id, ask: asks.text } })} />
                </>
              ) : offers > 0 ? (
                <>
                  <DockText tone={tone} title={bids(offers)} note="Хотят меняться" />
                  <Lime text="Смотреть" onPress={() => router.push({ pathname: '/offers/[id]', params: { id: cur.id } })} />
                </>
              ) : (
                <>
                  <DockText tone={tone} title={cur.stories.some((s) => s.title) ? 'Что нового?' : 'Откуда она у тебя?'} note="Допиши историю" />
                  <Lime text="Рассказать" onPress={() => tell(cur.id)} />
                </>
              )}
            </Dock>
          ) : (
            <Dock tone={tone}>
              <Soft tone={tone} text="Хочу" label="Хочу" pad={w < 380 ? 12 : 16} on={wished} onPress={wish} />
              <Soft tone={tone} text="У меня тоже" label={same ? 'Открыть мою' : 'У меня тоже'} pad={w < 380 ? 12 : 16} on={!!same} onPress={() => router.push(same ? { pathname: '/t/[id]', params: { id: same.id } } : { pathname: '/add', params: { like: cur.id } })} />
              <View style={{ flex: 1 }}><Lime text="Спросить" wide onPress={() => setSheet('ask')} /></View>
            </Dock>
          )}
          {sheet === 'ask' && <Ask thing={cur} onClose={() => { setSheet(''); story.current?.scrollTo({ y: 0, animated: !still }); }} />}
          {sheet === 'want' && <Gate title="Сохраним за тобой" note={`${ownerOf(cur).name} увидит, что ты хочешь такую вещь`} onClose={() => setSheet('')} onDone={() => { setSheet(''); store.wish(cur.id); store.say('Лежит в «Моё», вкладка «Хочу»'); }} />}
        </Animated.View>
      )}

      {view === 'trade' && cur && <Trade thing={cur} half={half} onClose={() => setView('open')} />}
    </View>
  );
}

/** Плитка на своём месте: при фильтре уезжает и гаснет, а не исчезает рывком. */
function Slide({ on, still, rect, children }: { on: boolean; still: boolean; rect: Rect; children: ReactNode }) {
  return (
    <Animated.View
      pointerEvents={on ? 'auto' : 'none'}
      aria-hidden={!on}
      style={{ position: 'absolute', ...rect, opacity: on ? 1 : 0, transform: [{ scale: on ? 1 : 0.86 }], transitionProperty: ['left', 'top', 'width', 'height', 'opacity', 'transform'], transitionDuration: still ? 0 : 420, transitionTimingFunction: ease }}>
      {children}
    </Animated.View>
  );
}

/** Подпись плитки: что это и чьё. Слова истории ждут внутри. */
function Label({ thing, small, owner }: { thing: Thing; small: boolean; owner: boolean }) {
  const shot = cover(thing);
  const light = (shot.tone ?? thing.tone) === 'light';
  const ink = light ? c.ink : c.paper;
  const who = ownerOf(thing);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: small ? 9 : 13, paddingBottom: small ? 9 : 12, paddingTop: 64, gap: 7 }}>
      <Fade color={light ? shot.bg : c.back} stops={light ? [[0.96, 30], [0, 92]] : [[0.82, 0], [0.5, 45], [0, 100]]} style={{ top: 0, bottom: 0 }} />
      <T color={ink} lines={3} style={{ fontFamily: font.semi, fontSize: small ? 13 : 16, lineHeight: small ? 16 : 20, letterSpacing: -0.16 }}>{thing.name}</T>
      {owner && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          {who.face && <Face shot={who.face} size={22} />}
          <T kind="note" color={ink} style={{ fontFamily: font.medium }}>{who.name}</T>
        </View>
      )}
    </View>
  );
}

/** Тема в ленте: слова вместо фото, внизу видно, что внутри. */
function Topic({ id, things, onPress }: { id: Theme; things: Thing[]; onPress: () => void }) {
  const p = paint[id];
  return (
    <Tap fill label={`Тема: ${themes[id]}, ${things.length}`} onPress={onPress} style={{ borderRadius: 22, backgroundColor: p.bg, padding: 14, justifyContent: 'space-between' }}>
      <T color={p.ink} style={{ fontFamily: font.semi, fontSize: 21, lineHeight: 25, letterSpacing: -0.4 }}>{themes[id]}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
        <View style={{ flexDirection: 'row' }}>
          {things.slice(0, 3).map((t, k) => <View key={t.id} style={{ marginLeft: k ? -9 : 0, borderRadius: 17, borderWidth: 2, borderColor: p.bg }}><Face shot={cover(t)} size={30} /></View>)}
        </View>
        <T kind="note" color={p.quiet} style={{ fontFamily: font.medium }}>{`${things.length} ${plural(things.length, 'вещь', 'вещи', 'вещей')}`}</T>
      </View>
    </Tap>
  );
}
