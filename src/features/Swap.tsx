import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { useFrame } from '@/components/Frame';
import { Glass } from '@/components/Glass';
import { Pager } from '@/components/Pager';
import { Haze, Photo, ThingCard } from '@/components/Photo';
import { Shutter, type Snap } from '@/components/Shutter';
import { Count, Dock, DockText, Eyes, Field, Icon, Lime, Round, Seam, Soft, T, Tap } from '@/components/ui';
import { ownerOf, useStore } from '@/data/store';
import { sample, type Thing } from '@/data/things';
import { buzz, shareThing } from '@/lib';
import { c, ease, inkOn, SLOW } from '@/theme';

/**
 * Лента и обмен в одном экране, чтобы вещь не прыгала между маршрутами:
 * wall (плитка) -> open (вещь во весь экран) -> shoot / form (если нечего предложить) -> sent.
 */
type View4 = 'wall' | 'open' | 'shoot' | 'form' | 'sent';
type Rect = { left: number; top: number; width: number; height: number };

const GAP = 6;

export function Swap({ openId }: { openId?: string }) {
  const { w, h, bottom, top } = useFrame();
  const store = useStore();
  const { others, active, sent, telegram } = store;
  const still = useReducedMotion();
  const ms = still ? 0 : SLOW;

  // Порядок фиксируем на время просмотра, чтобы листание не прыгало.
  const list = others;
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

  const wall = useMemo(() => {
    const cw = (w - GAP * 3) / 2;
    const y = [GAP, GAP];
    const rects = list.map((t) => {
      const k = y[0] <= y[1] ? 0 : 1;
      const r = { left: GAP + k * (cw + GAP), top: y[k], width: cw, height: Math.round(cw * t.ratio) };
      y[k] += r.height + GAP;
      return r;
    });
    return { rects, end: Math.max(...y) };
  }, [list, w]);

  const cur: Thing | undefined = list[Math.min(i, list.length - 1)];
  const split = view === 'sent' || view === 'shoot' || view === 'form';
  const half = Math.round(h * (view === 'sent' ? 0.5 : 0.45));
  const offered = cur ? sent[cur.id] : undefined;

  const openAt = (k: number) => {
    clearTimeout(timer.current);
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

  if (!cur) return <Empty />;

  const r = wall.rects[i];
  const rect: Rect = stage.full ? { left: 0, top: 0, width: w, height: split ? half : h } : { left: r.left, top: r.top + top - 10 - stage.y, width: r.width, height: r.height };
  const mode = !stage.full ? 'tile' : split ? 'half' : 'full';
  const tone = view === 'open' ? (cur.shots[shot]?.tone ?? cur.tone) : 'mid';
  const owner = ownerOf(cur);
  const more = list.filter((t) => t.owner === cur.owner).length - 1;
  const mineShot = draft?.shots[0] ?? active?.shots[0];
  const inbox = active ? store.offersFor(active.id).length : 0;

  const pip =
    view === 'wall' ? { left: 26, top: h - bottom - 65, width: 52, height: 52, borderRadius: 26 }
    : view === 'open' ? { left: 12, top, width: 88, height: 116, borderRadius: 26 }
    : { left: 0, top: half, width: w, height: h - half, borderRadius: 0 };

  return (
    <View style={{ width: w, height: h, backgroundColor: c.back, overflow: 'hidden' }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e) => { scroll.current = e.nativeEvent.contentOffset.y; }}
        contentContainerStyle={{ height: wall.end + top - 10 + 200 }}>
        {list.map((t, k) => (
          <View key={t.id} style={{ position: 'absolute', ...wall.rects[k], top: wall.rects[k].top + top - 10 }}>
            <Tap label={`${t.name}, у ${ownerOf(t).of}`} onPress={() => openAt(k)} style={{ width: wall.rects[k].width, height: wall.rects[k].height, borderRadius: 22, overflow: 'hidden', backgroundColor: t.shots[0].bg }}>
              <Photo shot={t.shots[0]} w={wall.rects[k].width} h={wall.rects[k].height} mode="tile" />
              {sent[t.id] && (
                <Glass tone="mid" radius={18} style={{ position: 'absolute', right: 8, bottom: 8, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="swap" size={20} />
                </Glass>
              )}
            </Tap>
          </View>
        ))}
        <View style={{ position: 'absolute', left: 40, right: 40, top: wall.end + top + 24, gap: 6 }}>
          <T kind="title" style={{ textAlign: 'center', fontSize: 22, lineHeight: 27 }}>Пока всё</T>
          <T color={c.quiet} style={{ textAlign: 'center' }}>{active ? 'Выложи ещё одну вещь, и будет на что менять' : 'Выложи первую вещь, и сможешь меняться'}</T>
        </View>
      </ScrollView>

      {stage.show && (
        <Animated.View
          style={[{ position: 'absolute', overflow: 'hidden', zIndex: 1, borderRadius: stage.full ? 0 : 22, transitionProperty: ['left', 'top', 'width', 'height', 'borderRadius'], transitionDuration: ms, transitionTimingFunction: ease }, rect]}>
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
            <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: top + 130, bottom: 110, flexDirection: 'row' }}>
              <Pressable aria-label="Предыдущее фото" style={[{ flex: 2 }, passive]} onPress={() => turn(-1)} />
              <Pressable aria-label="Следующее фото" style={[{ flex: 3 }, passive]} onPress={() => turn(1)} />
            </View>
          )}
        </Animated.View>
      )}

      {split && (view === 'shoot' || (view === 'form' && !mineShot)) && (
        <Animated.View entering={FadeIn.duration(ms)} style={{ position: 'absolute', left: 0, right: 0, top: half, bottom: 0, zIndex: 1, overflow: 'hidden' }}>
          <Haze shot={cur.shots[shot]} />
          <T kind="hero" head style={{ position: 'absolute', left: 28, right: 28, top: '30%', textAlign: 'center' }}>{'Сфоткай, что\nотдашь взамен'}</T>
        </Animated.View>
      )}

      {mineShot && view !== 'shoot' && (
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
          <Round tone="mid" label="THINGO"><Eyes /></Round>
          <Dock tone="mid">
            {active ? (
              <Pressable role="button" aria-label="Открыть мою полку" onPress={() => router.push('/shelf')} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <View style={{ width: 52, height: 52 }} />
                <DockText tone="mid" title={`Меняю ${active.name}`} note={inbox ? 'Есть предложения' : 'Выбирай, на что'} />
              </Pressable>
            ) : (
              <DockText tone="mid" title="Что отдашь ты?" note="Сфоткай вещь и меняйся" />
            )}
            <Tap label="Выложить вещь" onPress={() => router.push('/add')} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.lime, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="add" color={c.ink} />
            </Tap>
          </Dock>
          {inbox > 0 && <Count key={inbox} n={inbox} style={{ position: 'absolute', zIndex: 7, left: 62, top: h - bottom - 72 }} />}
        </>
      )}

      {view === 'open' && (
        <Animated.View key={cur.id} entering={FadeIn.duration(220)} pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 4 }]}>
          {!active && <Round tone={tone} label="В ленту" onPress={close}><Eyes light={tone === 'light'} /></Round>}
          <Round tone={tone} side="right" label="Поделиться ссылкой" onPress={async () => { if (await shareThing(cur.id, cur.name)) store.say('Ссылка скопирована'); }}>
            <Icon name="share" size={22} color={inkOn(tone)} />
          </Round>
          {cur.shots.length > 1 && (
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: top + 22, flexDirection: 'row', justifyContent: 'center', gap: 5 }}>
              {cur.shots.map((_, k) => (
                <View key={k} style={{ height: 4, width: k === shot ? 20 : 6, borderRadius: 2, backgroundColor: inkOn(tone), opacity: k === shot ? 1 : 0.55 }} />
              ))}
            </View>
          )}
          <Dock tone={tone}>
            <DockText tone={tone} title={cur.name} note={more > 0 ? `У ${owner.of}, ещё ${more}` : `У ${owner.of}`} onNote={() => router.push({ pathname: '/shelf/[who]', params: { who: cur.owner } })} />
            <Soft tone={tone} icon="close" label="Назад в ленту" onPress={close} />
            {offered ? <Soft tone={tone} text="Отменить" label="Отменить предложение" onPress={() => store.recall(cur.id)} /> : <Lime text="Меняюсь" onPress={trade} />}
          </Dock>
        </Animated.View>
      )}

      {split && (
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
      {view === 'sent' && (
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
