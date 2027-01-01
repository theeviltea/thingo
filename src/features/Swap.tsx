import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { useFrame } from '@/components/Frame';
import { Glass } from '@/components/Glass';
import { Pager } from '@/components/Pager';
import { Face, Haze, Photo, ThingCard } from '@/components/Photo';
import { noQuery, Search, SEARCH_ROOM, type Query } from '@/components/Search';
import { Shutter, type Snap } from '@/components/Shutter';
import { Count, Dock, DockText, Eyes, Field, Icon, Lime, Pill, Round, Seam, Soft, T, Tap } from '@/components/ui';
import { find } from '@/data/search';
import { ownerOf, useStore } from '@/data/store';
import { faceOf, people, sample, type Thing } from '@/data/things';
import { buzz, plural, sharePerson, shareThing } from '@/lib';
import { c, ease, font, inkOn, SLOW } from '@/theme';

import { Deals, ProfileHead, type Tab } from './Profile';

/**
 * Лента, профиль и обмен в одном экране, чтобы вещь не прыгала между маршрутами:
 * wall (плитка) -> open (вещь во весь экран) -> shoot / form (если нечего предложить) -> sent.
 * Без who это лента всех чужих вещей с поиском, с who это профиль: шапка и сетка.
 */
type View4 = 'wall' | 'open' | 'shoot' | 'form' | 'sent';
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

export function Swap({ openId, who }: { openId?: string; who?: string }) {
  const { w, h, bottom, top } = useFrame();
  const store = useStore();
  const { mine, others, active, sent, telegram } = store;
  const own = who === 'me';
  const still = useReducedMotion();
  const ms = still ? 0 : SLOW;

  const [query, setQuery] = useState<Query>(noQuery);
  const [seek, setSeek] = useState(false);
  const [tab, setTab] = useState<Tab>('things');
  const [head, setHead] = useState(380);
  const pool = useMemo(() => (!who ? others : own ? mine : others.filter((t) => t.owner === who)), [who, own, mine, others]);
  const list = useMemo(() => find(pool, query.text, query.cat), [pool, query]);
  const start = Math.max(0, list.findIndex((t) => t.id === openId));
  const [view, setView] = useState<View4>(openId ? 'open' : 'wall');
  const [i, setI] = useState(start);
  const [shot, setShot] = useState(0);
  const [stage, setStage] = useState<{ show: boolean; full: boolean; y: number }>({ show: !!openId, full: !!openId, y: 0 });
  const [draft, setDraft] = useState<Snap | null>(null);
  const [name, setName] = useState('');
  const [tg, setTg] = useState('');
  const scroll = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // В своём профиле последняя клетка это «добавить».
  const plus = own && !query.cat ? 1 : 0;
  const wall = useMemo(() => (who ? gridPlan(list.length + plus, w) : wallPlan(list, w)), [who, list, plus, w]);
  const rest = useMemo(() => (who ? gridPlan(pool.length + 1, w) : wallPlan(pool, w)), [who, pool, w]);
  const pad = who ? head : top - 10 + (seek ? SEARCH_ROOM : 0);
  const round = who ? 0 : 22;
  const tileMode = who && colsFor(list.length + plus) === 1 ? 'half' : 'tile';

  const cur: Thing | undefined = list[Math.min(i, list.length - 1)];
  const split = view === 'sent' || view === 'shoot' || view === 'form';
  const half = Math.round(h * (view === 'sent' ? 0.5 : 0.45));
  const offered = cur ? sent[cur.id] : undefined;
  const [sure, setSure] = useState(false);
  const page = useRef<ScrollView>(null);

  const openAt = (k: number) => {
    clearTimeout(timer.current);
    setSeek(false);
    setSure(false);
    setI(k);
    setShot(0);
    setStage({ show: true, full: false, y: scroll.current });
    timer.current = setTimeout(() => {
      setStage({ show: true, full: true, y: 0 });
      setView('open');
    }, 40);
  };
  const close = () => {
    clearTimeout(timer.current);
    setDraft(null);
    setShot(0);
    setView('wall');
    setStage({ show: true, full: false, y: scroll.current });
    timer.current = setTimeout(() => setStage({ show: false, full: false, y: 0 }), ms);
  };
  const turn = (d: 1 | -1) => cur && setShot((s) => Math.min(cur.shots.length - 1, Math.max(0, s + d)));

  const send = (thing: Thing) => {
    if (!cur) return;
    store.offer(cur.id, thing.id);
    buzz(true);
    setView('sent');
  };
  const trade = () => {
    setShot(0);
    if (!active) return setView('shoot');
    if (!telegram) return setView('form');
    send(active);
  };
  const submit = () => {
    store.login();
    store.finishStart();
    if (active && !draft) return send(active);
    if (!draft) return;
    send(draft.sample ? store.add({ ...sample, name: name || sample.name }) : store.add({ name, shots: draft.shots }));
    setDraft(null);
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
    setI(0);
    store.remove(cur.id);
    store.say('Убрано');
  };

  if (!who && !others.length) return <Empty />;

  const r = wall.rects[Math.min(i, wall.rects.length - 1)] ?? { left: 0, top: 0, width: w, height: w };
  const rect: Rect = stage.full ? { left: 0, top: 0, width: w, height: split ? half : h } : { left: r.left, top: r.top + pad - stage.y, width: r.width, height: r.height };
  const mode = !stage.full ? tileMode : split ? 'half' : 'full';
  const tone = view === 'open' && cur ? (cur.shots[shot]?.tone ?? cur.tone) : 'mid';
  const owner = cur && ownerOf(cur);
  const face = cur && faceOf(cur.owner);
  const mineOffers = own && cur ? store.offersFor(cur.id).length : 0;
  const mineShot = draft?.shots[0] ?? active?.shots[0];
  const inbox = active ? store.offersFor(active.id).length : 0;

  const pip =
    view === 'wall' ? { left: 26, top: h - bottom - 65, width: 52, height: 52, borderRadius: 26 }
    : view === 'open' ? { left: 12, top, width: 88, height: 116, borderRadius: 26 }
    : { left: 0, top: half, width: w, height: h - half, borderRadius: 0 };

  return (
    <View style={{ width: w, height: h, backgroundColor: c.back, overflow: 'hidden' }}>
      <ScrollView
        ref={page}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onScroll={(e) => { scroll.current = e.nativeEvent.contentOffset.y; }}
        contentContainerStyle={{ minHeight: h, height: tab === 'things' ? pad + wall.end + (who ? 120 : 190) : undefined, paddingBottom: tab === 'things' ? 0 : 120 }}>
        {who && <ProfileHead who={who} things={pool} cat={query.cat} onCat={(cat) => setQuery({ text: '', cat })} tab={tab} onTab={setTab} onHeight={setHead} />}
        {who && tab === 'deals' && <Deals who={who} />}
        {tab === 'things' && pool.map((t, n) => {
          const k = list.indexOf(t);
          const on = k >= 0;
          const q = on ? wall.rects[k] : rest.rects[n];
          return (
            <Animated.View
              key={t.id}
              pointerEvents={on ? 'auto' : 'none'}
              aria-hidden={!on}
              style={{ position: 'absolute', ...q, top: q.top + pad, opacity: on ? 1 : 0, transform: [{ scale: on ? 1 : 0.86 }], transitionProperty: ['left', 'top', 'width', 'height', 'opacity', 'transform'], transitionDuration: still ? 0 : 420, transitionTimingFunction: ease }}>
              <Tap fill label={who ? t.name : `${t.name}, у ${ownerOf(t).of}`} disabled={!on} onPress={() => openAt(k)} style={{ borderRadius: round, overflow: 'hidden', backgroundColor: t.shots[0].bg }}>
                <Photo shot={t.shots[0]} w={q.width} h={q.height} mode={tileMode} glide />
                {sent[t.id] && (
                  <Glass tone="mid" radius={18} style={{ position: 'absolute', right: 8, bottom: 8, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="swap" size={20} />
                  </Glass>
                )}
                {own && store.offersFor(t.id).length > 0 && <Count n={store.offersFor(t.id).length} style={{ position: 'absolute', right: 8, top: 8 }} />}
              </Tap>
            </Animated.View>
          );
        })}
        {tab === 'things' && plus > 0 && (
          <View style={{ position: 'absolute', ...wall.rects[list.length], top: wall.rects[list.length].top + pad }}>
            <Tap fill label="Выложить вещь" onPress={() => router.push('/add')} style={{ backgroundColor: '#1b1c19', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Icon name="add" size={30} />
              {!list.length && <T style={{ fontFamily: font.medium }}>Выложить первую вещь</T>}
            </Tap>
          </View>
        )}
        {/* При поиске с результатами подпись не нужна. */}
        {!who && (!list.length || list.length === pool.length) && (
          <View style={{ position: 'absolute', left: 40, right: 40, top: list.length ? wall.end + pad + 34 : pad + 120, gap: 6 }}>
            <T kind="title" style={{ textAlign: 'center', fontSize: 22, lineHeight: 27 }}>{list.length ? 'Пока всё' : 'Такого пока нет'}</T>
            <T color={c.quiet} style={{ textAlign: 'center' }}>{!list.length ? 'Попробуй слово короче' : active ? 'Выложи ещё одну вещь, и будет на что менять' : 'Выложи первую вещь, и сможешь меняться'}</T>
          </View>
        )}
      </ScrollView>

      {stage.show && cur && (
        <Animated.View
          style={[{ position: 'absolute', overflow: 'hidden', zIndex: 1, borderRadius: stage.full ? 0 : round, transitionProperty: ['left', 'top', 'width', 'height', 'borderRadius'], transitionDuration: ms, transitionTimingFunction: ease }, rect]}>
          <Pager
            count={list.length}
            index={i}
            onIndex={(n) => { setI(n); setShot(0); buzz(); }}
            onSide={turn}
            enabled={view === 'open'}
            h={h}
            render={(k) => (
              <ThingCard thing={list[k]} at={k === i ? shot : 0} w={k === i ? rect.width : w} h={k === i ? rect.height : h} mode={k === i ? mode : 'full'} glide={k === i} />
            )}
          />
          {view === 'open' && cur.shots.length > 1 && (
            <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: top + 130, bottom: 170, flexDirection: 'row' }}>
              <Pressable aria-label="Предыдущее фото" style={[{ flex: 2 }, passive]} onPress={() => turn(-1)} />
              <Pressable aria-label="Следующее фото" style={[{ flex: 3 }, passive]} onPress={() => turn(1)} />
            </View>
          )}
        </Animated.View>
      )}

      {split && cur && (view === 'shoot' || (view === 'form' && !mineShot)) && (
        <Animated.View entering={FadeIn.duration(ms)} style={{ position: 'absolute', left: 0, right: 0, top: half, bottom: 0, zIndex: 1, overflow: 'hidden' }}>
          <Haze shot={cur.shots[shot]} />
          <T kind="hero" head style={{ position: 'absolute', left: 28, right: 28, top: '30%', textAlign: 'center' }}>{'Сфоткай, что\nотдашь взамен'}</T>
        </Animated.View>
      )}

      {mineShot && view !== 'shoot' && !(own && view !== 'wall') && (
        <Animated.View
          pointerEvents="none"
          style={[
            { position: 'absolute', overflow: 'hidden', backgroundColor: mineShot.bg, zIndex: view === 'wall' ? 6 : split ? 1 : 3, transitionProperty: ['left', 'top', 'width', 'height', 'borderRadius'], transitionDuration: ms, transitionTimingFunction: ease },
            view === 'open' && { boxShadow: '0px 0px 0px 2px rgba(255,255,255,.55), 0px 14px 34px rgba(0,0,0,.35)' },
            pip,
          ]}>
          <Photo shot={mineShot} w={pip.width} h={pip.height} mode="half" mid={split ? (pip.height - 90) / 2 : undefined} glide alt="Твоя вещь" />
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
          <Dock tone="mid">
            {active ? (
              <Pressable role="button" aria-label={own ? 'В ленту' : 'Открыть мой профиль'} onPress={() => (own ? router.navigate('/feed') : router.navigate('/me'))} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <View style={{ width: 52, height: 52 }} />
                <DockText tone="mid" title={own ? active.name : `Меняю ${active.name}`} note={inbox ? `${inbox} ${plural(inbox, 'предложение', 'предложения', 'предложений')}` : own ? 'Меняешь сейчас' : 'Выбирай, на что'} />
              </Pressable>
            ) : (
              <DockText tone="mid" title="Что отдашь ты?" note="Сфоткай вещь и меняйся" />
            )}
            {own && active ? (
              inbox ? <Lime text="Смотреть" onPress={() => router.push({ pathname: '/offers/[id]', params: { id: active.id } })} /> : <Lime text="В ленту" onPress={() => router.navigate('/feed')} />
            ) : (
              <Tap label="Выложить вещь" onPress={() => router.push('/add')} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.lime, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="add" color={c.ink} />
              </Tap>
            )}
          </Dock>
          {inbox > 0 && <Count key={inbox} n={inbox} style={{ position: 'absolute', zIndex: 7, left: 62, top: h - bottom - 72 }} />}
        </>
      )}

      {view === 'open' && cur && owner && (
        <Animated.View key={cur.id} entering={FadeIn.duration(220)} pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 4 }]}>
          {own ? <Pill tone={tone} side="left" text={sure ? 'Точно убрать?' : 'Убрать'} onPress={drop} /> : !active && <Round tone={tone} label="Назад" onPress={close}><Eyes light={tone === 'light'} /></Round>}
          <Round tone={tone} side="right" label="Поделиться ссылкой" onPress={async () => { if (own) router.push({ pathname: '/story/[id]', params: { id: cur.id } }); else if (await shareThing(cur.id, cur.name)) store.say('Ссылка скопирована'); }}>
            <Icon name="share" size={22} color={inkOn(tone)} />
          </Round>
          {cur.shots.length > 1 && (
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: top + 22, flexDirection: 'row', justifyContent: 'center', gap: 5 }}>
              {cur.shots.map((_, k) => (
                <View key={k} style={{ height: 4, width: k === shot ? 20 : 6, borderRadius: 2, backgroundColor: inkOn(tone), opacity: k === shot ? 1 : 0.55 }} />
              ))}
            </View>
          )}
          {!who && face && (
            <View style={{ position: 'absolute', left: 12, bottom: bottom + 88 }}>
              <Tap label={`Профиль ${owner.of}`} onPress={() => router.push({ pathname: '/u/[who]', params: { who: cur.owner } })}>
                <Glass tone={tone} radius={22} style={{ height: 44, paddingLeft: 5, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 9 }}>
                  <Face shot={face} size={34} />
                  <T color={inkOn(tone)} style={{ fontFamily: font.medium }}>{owner.name}</T>
                </Glass>
              </Tap>
            </View>
          )}
          <Dock tone={tone}>
            <DockText tone={tone} title={cur.name} note={own ? (mineOffers ? `${mineOffers} ${plural(mineOffers, 'предложение', 'предложения', 'предложений')}` : cur.id === active?.id ? 'Меняешь сейчас' : cur.words) : cur.words} />
            <Soft tone={tone} icon="close" label="Закрыть вещь" onPress={close} />
            {own ? (
              mineOffers ? <Lime text="Смотреть" onPress={() => router.push({ pathname: '/offers/[id]', params: { id: cur.id } })} />
              : cur.id === active?.id ? <Lime text="В сторис" onPress={() => router.push({ pathname: '/story/[id]', params: { id: cur.id } })} />
              : <Lime text="Менять" onPress={() => { store.setActive(cur.id); close(); }} />
            ) : offered ? (
              <Soft tone={tone} text="Отменить" label="Отменить предложение" onPress={() => store.recall(cur.id)} />
            ) : (
              <Lime text="Меняюсь" onPress={trade} />
            )}
          </Dock>
        </Animated.View>
      )}

      {split && cur && (
        <>
          <Seam y={half} size={view === 'sent' ? 88 : 64}>{view === 'sent' ? <Eyes width={54} /> : <Icon name="swap" size={28} />}</Seam>
          {view !== 'sent' && <Round tone={cur.tone === 'light' ? 'light' : 'mid'} label="Назад" onPress={() => { setDraft(null); setView('open'); }}><Icon name="back" color={cur.tone === 'light' ? c.ink : c.paper} /></Round>}
        </>
      )}
      {view === 'shoot' && <Shutter onSnap={(s) => { setDraft(s); setName(s.sample ? sample.name : ''); setView('form'); }} />}
      {view === 'form' && (
        <Dock tone="mid" column>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {draft && <Field label="Что это?" value={name} onChangeText={setName} style={{ flex: 1.3 }} />}
            {!telegram && <Field label="Телеграм" value={tg} onChangeText={setTg} autoCapitalize="none" autoCorrect={false} />}
          </View>
          <Lime text="Предложить обмен" wide onPress={submit} />
        </Dock>
      )}
      {view === 'sent' && cur && owner && (
        <Dock tone="mid">
          <DockText tone="mid" title="Отправлено" note={`${owner.name} ответит в телеграме`} />
          <Soft tone="mid" text="Отменить" label="Отменить предложение" onPress={() => { store.recall(cur.id); setView('open'); }} />
          <Lime text="Ок" onPress={close} />
        </Dock>
      )}
    </View>
  );
}

function Empty() {
  const { w, h } = useFrame();
  return (
    <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center', padding: 40, gap: 20 }}>
      <Eyes width={88} />
      <T kind="title" style={{ textAlign: 'center' }}>Здесь пока пусто</T>
      <Lime text="Выложить вещь" onPress={() => router.push('/add')} />
    </View>
  );
}

// На вебе зоны тапа не должны перехватывать свайп у листалки.
const passive = Platform.OS === 'web' ? ({ touchAction: 'none' } as object) : {};
