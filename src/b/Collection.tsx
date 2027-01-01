import { ScrollView, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { useStore } from '@/data/store';

import { ColCell, FollowBtn, Mosaic, nameOf, StoryCell, thingsN, thingTile, toPerson } from './cards';
import { goBack } from './go';
import { Nav } from './Nav';
import { Avatar } from './Pic';
import { useB } from './state';
import { GAP, PAD, usePaint } from './theme';
import { Bar, Empty, Head, Ico, Icon, Strip, T, Tap } from './ui';

/** Коллекция: несколько самостоятельных вещей одного человека и то, что их связывает. */
export function Collection() {
  const b = usePaint();
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const { w } = useFrame();
  const { cols, colsOf } = useB();
  const c = cols.find((x) => x.id === id);
  if (!c) return <Redirect href="/b/explore" />;
  const own = c.owner === 'me';
  const list = c.things.flatMap((k) => store.things.find((t) => t.id === k && (own || !t.secret)) ?? []);
  const first = list.flatMap((t) => t.stories.filter((s) => s.title && s.text).slice(-1).map((s) => ({ t, s })))[0];
  const more = colsOf(c.owner).filter((x) => x.id !== c.id);
  return (
    <View style={{ flex: 1, backgroundColor: b.bg }}>
      <Bar title="Коллекция" onBack={goBack(own ? '/b/me' : '/b/explore')} right={own ? <Ico name="edit" label="Изменить коллекцию" onPress={() => router.push({ pathname: '/b/col', params: { id: c.id } })} /> : undefined} />
      <ScrollView key={c.id} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 32, gap: 18 }}>
        <View style={{ paddingHorizontal: PAD, paddingTop: 18, gap: 8 }}>
          <T kind="display" head>{c.name}</T>
          {!!c.text && <T color={b.soft}>{c.text}</T>}
          {own && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name={c.secret ? 'lock' : 'globe'} size={16} color={b.quiet} /><T kind="small" color={b.quiet}>{c.secret ? 'Видишь только ты' : 'Видят все'}</T></View>}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 4 }}>
            <Tap label={`Профиль: ${nameOf(c.owner)}`} onPress={toPerson(c.owner)} style={{ flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 }}><Avatar who={c.owner} /><View><T kind="strong">{nameOf(c.owner, store.me.name)}</T><T kind="small" color={b.quiet}>{thingsN(list.length)}</T></View></Tap>
            {!own && <FollowBtn who={c.owner} />}
          </View>
        </View>
        {list.length ? <View style={{ gap: GAP }}><Mosaic tiles={list.map((t) => thingTile(t, false))} />{first && <View style={{ paddingHorizontal: PAD }}><StoryCell t={first.t} s={first.s} w={w - PAD * 2} /></View>}</View> : <Empty title="Пока пусто" text={own ? 'Добавь сюда вещи, которые чем-то связаны' : 'Хозяин ещё ничего сюда не положил'} button={own ? 'Выбрать вещи' : undefined} onPress={() => router.push({ pathname: '/b/col', params: { id: c.id } })} />}
        {more.length > 0 && <View style={{ gap: 4 }}><Head text={own ? 'Другие твои коллекции' : `Ещё собирает ${nameOf(c.owner)}`} /><Strip gap={GAP}>{more.map((x) => <ColCell key={x.id} c={x} w={220} owner={false} />)}</Strip></View>}
      </ScrollView>
      <Nav here={own ? 'me' : 'explore'} deep />
    </View>
  );
}
