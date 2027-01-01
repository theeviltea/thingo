import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { Fade } from '@/components/Fade';
import { useFrame } from '@/components/Frame';
import { Nav, type Place } from '@/components/Nav';
import { Face, Photo } from '@/components/Photo';
import { noQuery, Search, SEARCH_ROOM, type Query } from '@/components/Search';
import { Segment } from '@/components/Segment';
import { useSheets } from '@/components/Sheets';
import { PersonRow } from '@/components/Social';
import { Count, Eyes, Icon, Round, T, Tap } from '@/components/ui';
import { ageOf, find, findPeople, themesIn } from '@/data/search';
import { ownerOf, useStore } from '@/data/store';
import { cover, lead, people, themes, type Cat, type Theme, type Thing } from '@/data/things';
import { plural, sharePerson, shareThing } from '@/lib';
import { c, ease, font, inkOn, lookSkin, overPhoto, SLOW, type Look } from '@/theme';
import { useLook } from '@/theme/look';

import { Post, useThingMenu } from './Post';
import { Next } from './Around';
import { Mark, ProfileHead, Saved, Stories, type Tab } from './Profile';
import { OwnerFoot, ThingPage } from './ThingPage';
import { Trade } from './Trade';

/**
 * Три экрана с вещами на одном механизме: главная (посты), обзор (стена), профиль (сетка).
 * Вещь раскрывается в свою страницу на месте, без смены маршрута:
 * wall (плитка) -> open (страница вещи) -> trade (обмен, если хозяин не против).
 */
type Kind = 'home' | 'explore' | 'person';
type Mode = 'wall' | 'open' | 'trade';
type Rect = { left: number; top: number; width: number; height: number };
type Plan = { rects: Rect[]; end: number };

const GAP = 6;

/** Место в обзоре: вещь или тема. */
type Slot = { key: string; ratio: number; thing?: Thing; theme?: Theme };

/** Темы стоят прямо в стене, после второй, четвёртой и седьмой вещи. */
const inWall: Theme[] = ['mend', 'kin', 'open'];
const after = [1, 3, 6];
const paint = (look: Look): Record<Theme, { bg: string; ink: string; quiet: string }> => ({
  mend: { bg: '#fcefe0', ink: c.ink, quiet: '#625d53' },
  kin: { bg: look.cell, ink: look.ink, quiet: look.quiet },
  winters: { bg: '#fcefe0', ink: c.ink, quiet: '#625d53' },
  open: { bg: look.ink, ink: look.onInk, quiet: look.onInkQuiet },
});

function slotsOf(list: Thing[], withThemes: boolean): Slot[] {
  const live = withThemes ? inWall.filter((id) => themesIn(list).some((x) => x.id === id)) : [];
  return list.flatMap((t, k) => {
    const mine: Slot = { key: t.id, ratio: t.ratio, thing: t };
    const theme = live[after.indexOf(k)];
    return theme ? [mine, { key: theme, ratio: 0.86, theme }] : [mine];
  });
}

/** Обзор: две колонки, каждая вещь своей высоты. */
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

/** Главная: посты друг под другом, каждый почти во весь экран. */
const postH = (w: number, h: number) => Math.round(Math.min((w - GAP * 2) * 1.5, h * 0.76));
function postPlan(n: number, w: number, h: number): Plan {
  const ph = postH(w, h);
  return { rects: Array.from({ length: n }, (_, k) => ({ left: GAP, top: GAP + k * (ph + GAP), width: w - GAP * 2, height: ph })), end: GAP + n * (ph + GAP) };
}

/** Профиль: две колонки, единственная вещь во всю ширину. */
function gridPlan(n: number, w: number): Plan {
  const cols = n === 1 ? 1 : 2;
  const cw = (w - GAP * (cols + 1)) / cols;
  const ch = Math.round(cw * (cols === 1 ? 1.05 : 1.2));
  const rects = Array.from({ length: n }, (_, k) => ({ left: GAP + (k % cols) * (cw + GAP), top: GAP + Math.floor(k / cols) * (ch + GAP), width: cw, height: ch }));
  return { rects, end: GAP + Math.ceil(n / cols) * (ch + GAP) };
}

type Feed = 'all' | 'mine';

export function Wall({ kind, openId, from, swap, who = '', cat }: { kind: Kind; openId?: string; from?: string; /** Открыть вещь сразу на обмене. */ swap?: boolean; who?: string; /** Открыть обзор сразу на категории. */ cat?: Cat }) {
  const look = useLook();
  const { w, h, top } = useFrame();
  const store = useStore();
  const { things, mine, others, follows } = store;
  const { need } = useSheets();
  const menu = useThingMenu();
  const self = kind === 'person' && who === 'me';
  const pin = store.me.pin;
  const still = useReducedMotion();
  const ms = still ? 0 : SLOW;

  const [query, setQuery] = useState<Query>(cat ? { ...noQuery, cat } : noQuery);
  const [feed, setFeed] = useState<Feed>('all');
  const [tab, setTab] = useState<Tab>('things');
  const [head, setHead] = useState(360);
  const pool = useMemo(() => {
    if (kind === 'explore') return others;
    // Своё в ленте видно, только пока оно свежее: проверить, как смотрится.
    if (kind === 'home') return [...mine.filter((t) => t.ago === 'сейчас' && !t.secret), ...others].sort((a, b) => ageOf(a.ago) - ageOf(b.ago));
    const first = self ? pin : people[who]?.fav;
    return (self ? mine : others.filter((t) => t.owner === who)).sort((a, b) => Number(b.id === first) - Number(a.id === first));
  }, [kind, self, who, pin, mine, others]);
  const list = useMemo(() => (kind === 'home' ? (feed === 'all' ? pool : pool.filter((t) => follows.includes(t.owner))) : find(pool, query.text, query.cat, query.theme)), [kind, feed, follows, pool, query]);
  const folk = kind === 'explore' ? findPeople(query.text).filter((id) => store.folk.includes(id)) : [];
  const pure = list.length === pool.length && !query.text.trim() && !query.cat && !query.theme;
  const slots = useMemo(() => slotsOf(list, kind === 'explore' && pure), [list, kind, pure]);
  const all = useMemo(() => slotsOf(pool, kind === 'explore'), [pool, kind]);
  const [wanted, setView] = useState<Mode>(openId ? (swap ? 'trade' : 'open') : 'wall');
  const [openedId, setOpenedId] = useState(openId ?? '');
  const [at, setAt] = useState(0);
  const [stage, setStage] = useState<{ show: boolean; full: boolean; y: number }>({ show: !!openId, full: !!openId, y: 0 });
  const scroll = useRef(0);
  const page = useRef<ScrollView>(null);
  const story = useRef<ScrollView>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // В своём профиле последняя клетка это «добавить».
  const plus = self ? 1 : 0;
  const plan = (x: Slot[], extra: number) => (kind === 'home' ? postPlan(x.length, w, h) : kind === 'explore' ? wallPlan(x, w) : gridPlan(x.length + extra, w));
  const wall = plan(slots, plus);
  const rest = plan(all, 1);
  const pad = kind === 'person' ? head : kind === 'home' ? top - 10 : top + SEARCH_ROOM - 10 + folk.length * 72;
  const round = kind === 'home' ? 28 : 22;
  const tileMode = kind === 'home' ? 'full' : kind === 'person' && list.length + plus === 1 ? 'half' : 'tile';
  const restMid = kind === 'home' ? Math.round(postH(w, h) * 0.36) : undefined;

  const cur = pool.find((t) => t.id === openedId) ?? (openId === openedId ? things.find((t) => t.id === openedId) : undefined);
  const own = cur?.owner === 'me';
  // Вещь могла уехать к другому хозяину, пока её страница была открыта.
  const view: Mode = cur ? wanted : 'wall';
  const half = Math.round(h * 0.48);

  const openThing = (id: string) => {
    clearTimeout(timer.current);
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
  const share = async () => { if (await sharePerson(self ? store.me.nick || 'me' : who, self ? store.me.name || 'Мой профиль' : people[who].name)) store.say('Ссылка скопирована'); };
  // Вещи, которые побывали у меня и уехали дальше.
  const gone = self ? store.gone : [];
  const up = () => page.current?.scrollTo({ y: 0, animated: !still });
  const ask = (q: Query) => {
    setQuery(q);
    if (scroll.current > 0) up();
  };

  const placeOf = (id: string) => slots.findIndex((x) => x.key === id);
  const r = wall.rects[Math.max(0, placeOf(openedId))] ?? { left: 0, top: 0, width: w, height: w };
  const rect: Rect = stage.full ? { left: 0, top: 0, width: w, height: view === 'trade' ? half : h } : { left: r.left, top: r.top + pad - stage.y, width: r.width, height: r.height };
  const mode = !stage.full ? tileMode : view === 'trade' ? 'half' : 'full';
  const shot = cur && (lead(cur).shots[at] ?? cover(cur));
  const tone = shot?.tone ?? cur?.tone ?? 'mid';
  // Страница едет под кругами: светлое стекло на тёмной вещи терялось бы на светлых снимках.
  const high = overPhoto(look, tone);
  const ink = inkOn(high);
  const swappable = !!cur && !own && (!!cur.open || !!store.bidOn(cur.id));
  const fresh = store.news.filter((n) => n.fresh).length;
  const here: Place | undefined = openId ? (own ? 'me' : undefined) : kind === 'home' ? 'feed' : kind === 'explore' ? 'explore' : self ? 'me' : undefined;
  const gridOn = kind !== 'person' || tab === 'things';
  const empty = kind === 'home' && feed === 'mine' && !list.length;

  return (
    <View style={{ width: w, height: h, backgroundColor: look.back, overflow: 'hidden' }}>
      <ScrollView
        ref={page}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onScroll={(e) => { scroll.current = e.nativeEvent.contentOffset.y; }}
        contentContainerStyle={{ minHeight: h, height: gridOn ? pad + wall.end + (kind === 'person' ? 110 + (gone.length ? 290 : 0) : 180) : undefined, paddingBottom: gridOn ? 0 : 120 }}>
        {kind === 'person' && <ProfileHead who={who} things={pool} tab={tab} onTab={setTab} onHeight={setHead} onShare={share} />}
        {kind === 'person' && tab === 'stories' && <Stories who={who} />}
        {self && tab === 'saved' && <Saved />}
        {folk.length > 0 && <View style={{ position: 'absolute', left: 0, right: 0, top: top + SEARCH_ROOM - 6 }}>{folk.map((id) => <PersonRow key={id} who={id} />)}</View>}
        {gridOn && pool.map((t) => {
          const k = placeOf(t.id);
          const on = k >= 0;
          const q = on ? wall.rects[k] : rest.rects[all.findIndex((x) => x.key === t.id)];
          const news = self ? store.offersFor(t.id).length : 0;
          return (
            <Slide key={t.id} on={on} still={still} rect={{ ...q, top: q.top + pad }}>
              <Tap fill label={kind === 'person' ? t.name : `${t.name}, у ${ownerOf(t).of}`} disabled={!on} onPress={() => openThing(t.id)} style={{ borderRadius: round, overflow: 'hidden', backgroundColor: cover(t).bg }}>
                <Photo shot={cover(t)} w={q.width} h={q.height} mode={tileMode} mid={restMid} glide />
                {kind !== 'home' && <Label thing={t} small={q.width < 150} owner={kind === 'explore'} />}
                {self && (t.secret ? <Mark icon="lock" label="Видишь только ты" /> : t.id === pin && <Mark icon="pin" label="Любимая" />)}
                {news > 0 && <Count n={news} style={{ position: 'absolute', right: 8, top: 8 }} />}
              </Tap>
              {kind === 'home' && <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { borderRadius: round, overflow: 'hidden' }]}><Post thing={t} h={q.height} /></View>}
            </Slide>
          );
        })}
        {kind === 'explore' && all.map((x, n) => {
          if (!x.theme) return null;
          const k = slots.findIndex((y) => y.key === x.key);
          const q = k >= 0 ? wall.rects[k] : rest.rects[n];
          const id = x.theme;
          return <Slide key={id} on={k >= 0} still={still} rect={{ ...q, top: q.top + pad }}><Topic id={id} things={find(pool, '', null, id)} onPress={() => ask({ ...noQuery, theme: id })} /></Slide>;
        })}
        {gridOn && plus > 0 && (
          <View style={{ position: 'absolute', ...wall.rects[list.length], top: wall.rects[list.length].top + pad }}>
            <Tap fill label="Новая вещь" onPress={() => router.push('/add')} style={{ borderRadius: round, backgroundColor: look.cell, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Icon name="add" size={30} />
              {!list.length && <T style={{ fontFamily: font.medium }}>Добавить первую вещь</T>}
            </Tap>
          </View>
        )}
        {gridOn && gone.length > 0 && (
          <View style={{ position: 'absolute', left: 0, right: 0, top: pad + wall.end + 26 }}><Next title="Уехали к другим" things={gone} skin={lookSkin(look)} owners /></View>
        )}
        {empty && (
          <View style={{ position: 'absolute', left: 0, right: 0, top: top + 84, gap: 22 }}>
            <View style={{ gap: 6, paddingHorizontal: 40 }}>
              <T kind="title" head style={{ textAlign: 'center', fontSize: 22, lineHeight: 27 }}>Здесь будут вещи твоих людей</T>
              <T color={look.quiet} style={{ textAlign: 'center' }}>Подпишись на того, чьи истории хочется дочитать</T>
            </View>
            <View>{store.folk.filter((id) => others.some((t) => t.owner === id)).map((id) => <PersonRow key={id} who={id} />)}</View>
          </View>
        )}
        {/* При поиске с результатами подпись не нужна. */}
        {kind !== 'person' && !empty && (kind === 'home' || pure || (!list.length && !folk.length)) && (
          <View style={{ position: 'absolute', left: 40, right: 40, top: list.length ? wall.end + pad + 30 : pad + 90, gap: 6 }}>
            <T kind="title" style={{ textAlign: 'center', fontSize: 22, lineHeight: 27 }}>{list.length ? 'Пока всё' : 'Такого пока нет'}</T>
            <T color={look.quiet} style={{ textAlign: 'center' }}>{!list.length ? 'Попробуй слово короче' : kind === 'home' ? 'Остальное в «Обзоре»' : 'А что есть у тебя?'}</T>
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
            rest={restMid}
            onSwap={swappable ? trade : undefined}
            foot={own ? <OwnerFoot thing={cur} /> : undefined}
          />
        </Animated.View>
      )}

      {view === 'wall' && kind === 'home' && (
        <>
          <Round label="THINGO" onPress={up}><Eyes /></Round>
          <View style={{ position: 'absolute', left: 68, top, zIndex: 5 }}><Segment items={[{ id: 'all', text: 'Для тебя' }, { id: 'mine', text: 'Подписки' }]} on={feed} onPick={(k) => { setFeed(k); page.current?.scrollTo({ y: 0, animated: false }); }} width={w - 136} /></View>
          <Round side="right" label={fresh ? `Новости, ${fresh}` : 'Новости'} onPress={() => need('Здесь видно, кто оценил и что спросил', () => router.push('/news'))}><Icon name="bell" size={22} /></Round>
          {fresh > 0 && <Count key={fresh} n={fresh} style={{ position: 'absolute', right: 8, top: top - 6, zIndex: 6 }} />}
        </>
      )}
      {view === 'wall' && kind === 'explore' && (
        <>
          <Round label="Наверх" onPress={up}><Eyes seek /></Round>
          <Search things={pool} query={query} onQuery={ask} />
        </>
      )}
      {view === 'wall' && kind === 'person' && (
        <>
          {!self && <Round label="Назад" onPress={() => (router.canGoBack() ? router.back() : router.navigate('/feed'))}><Icon name="back" /></Round>}
          {self && <Round label="На главную" onPress={() => router.navigate('/feed')}><Eyes /></Round>}
          {self
            ? <Round side="right" label="Настройки" onPress={() => router.push('/settings')}><Icon name="gear" /></Round>
            : <Round side="right" label="Поделиться профилем" onPress={share}><Icon name="share" size={22} /></Round>}
        </>
      )}

      {view === 'open' && cur && (
        <Animated.View key={cur.id} entering={FadeIn.duration(220)} pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 4 }]}>
          <Round tone={high} label="Назад" onPress={close}><Icon name="back" color={ink} /></Round>
          <View style={{ position: 'absolute', right: 56, top: 0, zIndex: 5 }}>
            <Round tone={high} side="right" label="Поделиться" onPress={async () => { if (await shareThing(cur.id, lead(cur).title, cur.name)) store.say('Ссылка скопирована'); }}><Icon name="share" size={22} color={ink} /></Round>
          </View>
          <Round tone={high} side="right" label="Ещё" onPress={() => menu(cur, { onSwap: swappable && !store.bidOn(cur.id) ? trade : undefined, onHide: close })}><Icon name="more" color={ink} /></Round>
        </Animated.View>
      )}

      {view !== 'trade' && <Nav tone={view === 'open' && cur?.tone === 'light' ? 'light' : undefined} here={here} onTop={openId ? undefined : () => (view === 'open' ? close() : up())} />}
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
  const look = useLook();
  const p = paint(look)[id];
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
