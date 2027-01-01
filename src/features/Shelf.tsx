import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { useFrame } from '@/components/Frame';
import { Photo } from '@/components/Photo';
import { Count, Dock, DockText, Eyes, Lime, Round, Soft, T } from '@/components/ui';
import { useStore } from '@/data/store';
import { people, type Thing } from '@/data/things';
import { shareThing } from '@/lib';
import { c, ease, SLOW } from '@/theme';

const GAP = 3;
const THIN = 46;
const LOW = 112;
/** Часть последней полосы, которую закрывает плашка. */
const TAIL = 92;

const plural = (n: number, one: string, few: string, many: string) => {
  const d = n % 10, t = n % 100;
  return `${n} ${d === 1 && t !== 11 ? one : d > 1 && d < 5 && (t < 12 || t > 14) ? few : many}`;
};

/** Полка: вся коллекция полосами на одном экране. Тап раскрывает вещь. */
export function Shelf({ who }: { who: string }) {
  const { w, h } = useFrame();
  const store = useStore();
  const still = useReducedMotion();
  const own = who === 'me';
  const list = own ? store.mine : store.others.filter((t) => t.owner === who);
  const [open, setOpen] = useState<string | null>(null);

  const last = list.length - 1;
  const at = list.findIndex((t) => t.id === open);
  const space = h - GAP * last;
  const tall = (k: number) => {
    if (list.length === 1) return h;
    const end = k === last ? TAIL : 0;
    if (at < 0) return Math.max(LOW, (space - TAIL) / list.length) + end;
    if (k !== at) return THIN + end;
    return Math.max(360, space - THIN * last - (at === last ? 0 : TAIL));
  };

  const cur: Thing | undefined = list.length === 1 ? list[0] : list[at];
  const offers = own && cur ? store.offersFor(cur.id).length : 0;
  const person = people[who];
  // Стекло подстраивается под ту полосу, на которой лежит.
  const tone = list[last]?.tone === 'light' ? 'light' : 'mid';

  const share = async () => {
    const t = cur ?? list[0];
    if (!t) return;
    if (own) return router.push({ pathname: '/story/[id]', params: { id: t.id } });
    if (await shareThing(t.id, t.name)) store.say('Ссылка скопирована');
  };

  return (
    <View style={{ width: w, height: h, backgroundColor: c.back }}>
      <Animated.ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        {list.map((t, k) => {
          const bh = tall(k);
          const mid = (k === last && at !== last && list.length > 1 ? bh - TAIL : bh) / 2;
          const n = own ? store.offersFor(t.id).length : 0;
          return (
            <Animated.View key={t.id} style={{ width: w, height: bh, marginTop: k ? GAP : 0, overflow: 'hidden', backgroundColor: t.shots[0].bg, transitionProperty: 'height', transitionDuration: still ? 0 : SLOW, transitionTimingFunction: ease }}>
              <Pressable role="button" aria-label={t.name} aria-expanded={k === at} onPress={() => list.length > 1 && setOpen(k === at ? null : t.id)} style={StyleSheet.absoluteFill}>
                <Photo shot={t.shots[0]} w={w} h={bh} mode={list.length === 1 ? 'full' : 'strip'} mid={mid} cover={list.length === 1 ? h : Math.max(360, space - THIN * last)} glide alt={t.name} />
                {n > 0 && list.length > 1 && <Count n={n} style={{ position: 'absolute', right: 14, top: 11 }} />}
              </Pressable>
            </Animated.View>
          );
        })}
      </Animated.ScrollView>
      {!list.length && (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', gap: 16, paddingBottom: 60 }]}>
          <Eyes width={88} />
          <T kind="title">Полка пока пустая</T>
        </View>
      )}
      <Round tone={list[0]?.tone === 'light' ? 'light' : 'mid'} label="В ленту" onPress={() => router.replace('/feed')}><Eyes light={list[0]?.tone === 'light'} /></Round>
      <Dock tone={tone}>
        {cur ? (
          <>
            <DockText tone={tone} title={cur.name} note={own ? (offers ? plural(offers, 'предложение', 'предложения', 'предложений') : 'Пока тихо') : `У ${person?.of}`} />
            <Soft tone={tone} icon="share" label="Карточка и ссылка" onPress={share} />
            {own ? (
              offers ? <Lime text="Смотреть" onPress={() => router.push({ pathname: '/offers/[id]', params: { id: cur.id } })} />
              : list.length > 1 ? <Lime text="Менять" onPress={() => { store.setActive(cur.id); router.replace('/feed'); }} />
              : <Lime icon="add" label="Выложить вещь" onPress={() => router.push('/add')} />
            ) : (
              <Lime text="Меняюсь" onPress={() => router.replace({ pathname: '/t/[id]', params: { id: cur.id } })} />
            )}
          </>
        ) : (
          <>
            <DockText tone={tone} title={own ? 'Моя полка' : (person?.name ?? 'Полка')} note={list.length ? plural(list.length, 'вещь', 'вещи', 'вещей') : 'Начни с одной вещи'} />
            {own && <Lime text="Выложить" onPress={() => router.push('/add')} />}
          </>
        )}
      </Dock>
    </View>
  );
}
