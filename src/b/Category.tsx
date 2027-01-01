import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { catsIn } from '@/data/search';
import { useStore } from '@/data/store';
import { cats, type Cat } from '@/data/things';
import { plural } from '@/lib';

import { ColCell, Mosaic, PersonLine, StoryLine, storyTile, thingsN, thingTile } from './cards';
import { catIcon, subsIn } from './data';
import { mix, talesOf } from './Explore';
import { goBack } from './go';
import { Nav } from './Nav';
import { useB } from './state';
import { GAP, PAD, r, usePaint } from './theme';
import { Bar, Chip, Empty, Head, Icon, Strip, T } from './ui';

/** Тема внутри обзора: вещи вперемешку с историями, ниже коллекции, истории и люди. Пустых рубрик нет. */
export function Category() {
  const b = usePaint();
  const { cat } = useLocalSearchParams<{ cat: string }>();
  const store = useStore();
  const { cols } = useB();
  const [sub, setSub] = useState('');
  if (!(cat in cats)) return <Redirect href="/b/explore" />;
  const id = cat as Cat;
  const all = store.others.filter((t) => t.cat === id);
  const subs = subsIn(id, all);
  const inside = subs.find((s) => s.name === sub);
  const things = inside ? all.filter((t) => inside.ids.includes(t.id)) : all;
  const tales = talesOf(things);
  // В мозаике звучит по истории от вещи, остальные живут списком ниже.
  const loud = tales.filter(({ t }, k) => tales.findIndex((x) => x.t.id === t.id) === k).slice(0, Math.ceil(things.length / 2));
  const quiet = tales.filter((x) => !loud.includes(x)).slice(0, 4);
  const cs = cols.filter((c) => c.owner !== 'me' && c.things.some((k) => things.some((t) => t.id === k)));
  const folk = [...new Set(things.map((t) => t.owner))];
  const near = catsIn(store.others).filter((g) => g.id !== id);
  return (
    <View style={{ flex: 1, backgroundColor: b.bg }}>
      <Bar plain onBack={goBack('/b/explore')} />
      <ScrollView key={id} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 32, gap: 18 }}>
        <View style={{ paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 60, height: 60, borderRadius: r.l, backgroundColor: b.lime, alignItems: 'center', justifyContent: 'center' }}><Icon name={catIcon(id)} size={32} color={b.dark} /></View>
          <View style={{ flex: 1 }}>
            <T kind="display" head>{cats[id]}</T>
            <T color={b.quiet}>{all.length ? `${thingsN(all.length)}, ${[...new Set(all.map((t) => t.owner))].length} ${plural([...new Set(all.map((t) => t.owner))].length, 'человек', 'человека', 'человек')}` : 'Пока пусто'}</T>
          </View>
        </View>
        {subs.length > 1 && <Strip>{[<Chip key="all" text="Все" on={!inside} onPress={() => setSub('')} />, ...subs.map((s) => <Chip key={s.name} text={s.name} on={sub === s.name} onPress={() => setSub(sub === s.name ? '' : s.name)} />)]}</Strip>}
        {things.length ? <Mosaic tiles={things.length < 2 ? [...things.map((t) => thingTile(t)), ...loud.map(({ t, s }) => storyTile(t, s))] : mix(things, loud.map(({ t, s }) => storyTile(t, s)), 2)} /> : <Empty title="Здесь ещё никого" text="Покажи первую вещь в этой теме" button="Добавить вещь" onPress={() => router.push('/b/add')} />}
        {cs.length > 0 && <View style={{ gap: 4 }}><Head text="Коллекции" /><Strip gap={GAP}>{cs.map((c) => <ColCell key={c.id} c={c} w={220} />)}</Strip></View>}
        {quiet.length > 0 && <View><Head text="Истории" />{quiet.map(({ t, s }, k) => <StoryLine key={s.id} t={t} s={s} last={k === quiet.length - 1} />)}</View>}
        {folk.length > 0 && <View><Head text="Кому это близко" />{folk.map((who) => <PersonLine key={who} who={who} note={`${thingsN(things.filter((t) => t.owner === who).length)} в этой теме`} />)}</View>}
        {near.length > 0 && <View style={{ gap: 4 }}><Head text="Рядом" /><Strip>{near.map((g) => <Chip key={g.id} text={g.name} icon={catIcon(g.id)} onPress={() => router.push({ pathname: '/b/c/[cat]', params: { cat: g.id } })} />)}</Strip></View>}
      </ScrollView>
      <Nav here="explore" deep />
    </View>
  );
}
