import { useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Redirect, router } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { useStore } from '@/data/store';
import { cats, cover } from '@/data/things';
import { plural } from '@/lib';

import { ColPost, MiniRow, nameOf, PersonLine, Post, toCat, toThing } from './cards';
import { feedOf, ofTheDay, warmth } from './data';
import { toTab } from './go';
import { Nav } from './Nav';
import { Pic } from './Pic';
import { useB } from './state';
import { PAD, r, usePaint } from './theme';
import { Badge, Btn, Head, Ico, Icon, Line, Strip, T, Tabs, Tap, Wordmark } from './ui';

type Kind = 'you' | 'follow';

export function Home() {
  const b = usePaint();
  const { top } = useFrame();
  const store = useStore();
  const { cols, interests, taste } = useB();
  const [kind, setKind] = useState<Kind>('you');
  const list = useRef<ScrollView>(null);
  const near = interests.length ? interests : store.telegram ? taste('me') : interests;
  const all = useMemo(() => feedOf(store.others, cols.filter((c) => c.owner !== 'me'), near), [store.others, cols, near]);
  const mineToo = store.things.filter((t) => t.owner === 'me' && !t.secret && t.ago === 'сейчас');
  const followed = store.others.filter((t) => store.follows.includes(t.owner));
  const day = ofTheDay(store.others);
  const fresh = store.news.filter((n) => n.fresh).length;
  const up = () => list.current?.scrollTo({ y: 0, animated: true });
  const pick = (k: Kind) => { setKind(k); list.current?.scrollTo({ y: 0, animated: false }); };
  if (!store.seen) return <Redirect href="/b/start" />;
  return (
    <View style={{ flex: 1, backgroundColor: b.bg }}>
      <View style={{ paddingTop: top, backgroundColor: b.bg }}>
        <View style={{ height: 54, flexDirection: 'row', alignItems: 'center', paddingLeft: PAD, paddingRight: 6 }}>
          <Tap label="THINGO, к началу ленты" onPress={up} style={{ height: 50, justifyContent: 'center' }}><Wordmark width={80} /></Tap>
          <View style={{ flex: 1 }} />
          <Ico name="search" label="Поиск" onPress={() => router.navigate({ pathname: '/b/explore', params: { find: String(Date.now()) } })} />
          <Ico name="bell" label={fresh ? `Активность, нового: ${fresh}` : 'Активность'} onPress={() => router.push('/b/activity')}>{store.telegram && fresh > 0 && <Badge n={fresh} style={{ position: 'absolute', right: 2, top: 3 }} />}</Ico>
        </View>
        <Tabs big items={[{ id: 'you', text: 'Для тебя' }, { id: 'follow', text: 'Подписки' }]} at={kind} onPick={pick} />
      </View>
      <ScrollView ref={list} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
        {kind === 'you' ? (
          <>
            {day && (
              <Tap label={`Вещь дня: ${day.name}`} onPress={toThing(day.id)} style={{ margin: PAD, marginBottom: 2, padding: 10, borderRadius: r.l, backgroundColor: b.up, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Pic shot={cover(day)} still style={{ width: 68, height: 68 }} />
                <View style={{ flex: 1, gap: 2 }}>
                  <T kind="tag" color={b.hot}>Вещь дня</T>
                  <T kind="sub" lines={1}>{day.name}</T>
                  <T kind="small" color={b.quiet} lines={1}>{nameOf(day.owner)}, {warmth(day)} {plural(warmth(day), 'отклик', 'отклика', 'откликов')}</T>
                </View>
                <Icon name="chevron" size={20} color={b.quiet} />
              </Tap>
            )}
            {mineToo.map((t) => <View key={t.id}><Post t={t} /><Line /></View>)}
            {all.map((x, k) => (
              <View key={x.kind === 'thing' ? x.t.id : x.kind === 'col' ? x.c.id : x.cat}>
                {k > 0 && <Line />}
                {x.kind === 'thing' ? <Post t={x.t} /> : x.kind === 'col' ? <ColPost c={x.c} /> : (
                  <View style={{ paddingVertical: 12, gap: 6 }}>
                    <Head text={`Тебе близко: ${cats[x.cat].toLowerCase()}`} onMore={toCat(x.cat)} />
                    <Strip gap={0}><MiniRow list={x.things.slice(0, 6)} /></Strip>
                  </View>
                )}
              </View>
            ))}
            <View style={{ paddingHorizontal: PAD, paddingTop: 22, gap: 12, borderTopWidth: 1, borderColor: b.line }}>
              <T color={b.quiet}>Это всё новое. Дальше можно поискать по темам</T>
              <Btn text="В обзор" onPress={() => toTab('/b/explore')} />
            </View>
          </>
        ) : followed.length ? followed.map((t, k) => <View key={t.id}>{k > 0 && <Line />}<Post t={t} /></View>) : <NoOne />}
      </ScrollView>
      <Nav here="home" onTop={up} />
    </View>
  );
}

/** Подписок нет: говорим честно и показываем, на кого можно подписаться. */
function NoOne() {
  const b = usePaint();
  const { folk, things } = useStore();
  const ready = folk.filter((who) => things.some((t) => t.owner === who));
  return (
    <View style={{ paddingTop: 28 }}>
      <View style={{ paddingHorizontal: PAD, paddingBottom: 14, gap: 8 }}>
        <T kind="title" head>Здесь будут вещи тех, на кого ты подписан</T>
        <T color={b.soft}>Чужое сюда не подмешиваем. Вот люди, которым есть что показать:</T>
      </View>
      {ready.map((who) => <PersonLine key={who} who={who} />)}
      <View style={{ padding: PAD }}><Btn text="Посмотреть в обзоре" onPress={() => toTab('/b/explore')} /></View>
    </View>
  );
}
