import { useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { useStore } from '@/data/store';
import { ageOf, catsIn, find } from '@/data/search';
import type { Cat, Story, Thing } from '@/data/things';

import { catTile, colTile, Mosaic, PersonLine, personTile, StoryLine, storyTile, thingTile, toCat, type Tile } from './cards';
import { catIcon, has, peopleBy, warmth } from './data';
import { Nav } from './Nav';
import { useB } from './state';
import { PAD, usePaint } from './theme';
import { Chip, Empty, Eyes, Head, Ico, SearchBox, Strip, T, Tabs } from './ui';

type Kind = 'all' | 'things' | 'tales' | 'cols' | 'people';
type Sort = 'new' | 'warm';

/** Смешанная выдача: вещи задают ритм, между ними истории, коллекции, люди и категории. */
export function mix(things: Thing[], others: Tile[], step = 2): Tile[] {
  const out: Tile[] = [];
  const rest = [...others];
  things.forEach((t, k) => { out.push(thingTile(t)); if (k % step === step - 1 && rest.length) out.push(rest.shift()!); });
  return [...out, ...rest];
}
const weave = (...lists: Tile[][]) => { const out: Tile[] = []; for (let k = 0; lists.some((l) => k < l.length); k++) lists.forEach((l) => l[k] && out.push(l[k])); return out; };
export const talesOf = (list: Thing[]) => list.flatMap((t) => t.stories.filter((s) => s.title && s.text).map((s) => ({ t, s })));

export function Explore() {
  const b = usePaint();
  const { top } = useFrame();
  const store = useStore();
  const { cols, open } = useB();
  const { find: ask } = useLocalSearchParams<{ find?: string }>();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<Kind>('all');
  const [cat, setCat] = useState<Cat | null>(null);
  const [sort, setSort] = useState<Sort>('new');
  const list = useRef<ScrollView>(null);

  const q = query.trim();
  const order = (l: Thing[]) => [...l].sort((a, z) => (sort === 'new' ? ageOf(a.ago) - ageOf(z.ago) : warmth(z) - warmth(a)));
  const things = order(find(store.others, q, kind === 'things' || kind === 'tales' ? cat : null));
  const tales = talesOf(store.others).filter(({ t, s }) => (!cat || kind !== 'tales' || t.cat === cat) && has(q, s.title, s.text, t.name));
  const cs = cols.filter((c) => c.owner !== 'me' && has(q, c.name, c.text));
  const folk = (q ? peopleBy(q, store.folk) : store.folk).filter((who) => q || store.others.some((t) => t.owner === who));
  const groups = catsIn(store.others);
  const found = { things: things.length, tales: tales.length, cols: cs.length, people: folk.length };
  const nothing = !!q && !Object.values(found).some(Boolean);

  const mosaic = useMemo(() => {
    // По одной истории от вещи, самые говорящие, чтобы лента не была про одного человека.
    const voices = talesOf(store.others).filter(({ t }, k, l) => l.findIndex((x) => x.t.id === t.id) === k || t.stories.length > 2).slice(1, 9).map(({ t, s }) => storyTile(t, s));
    const people = store.folk.filter((who) => store.others.some((t) => t.owner === who)).map(personTile);
    return mix(order(store.others), weave(voices.slice(0, 2), [...groups].sort((x, y) => y.n - x.n).slice(0, 3).map((g) => catTile(g.id, g.n)), cols.filter((c) => c.owner !== 'me').map((c) => colTile(c)), people.slice(0, 3), voices.slice(2)), 2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.others, cols, sort]);

  const tabs: { id: Kind; text: string; n?: number }[] = [
    { id: 'all', text: 'Всё' },
    { id: 'things', text: 'Вещи', n: q ? found.things : undefined },
    { id: 'tales', text: 'Истории', n: q ? found.tales : undefined },
    { id: 'cols', text: 'Коллекции', n: q ? found.cols : undefined },
    { id: 'people', text: 'Люди', n: q ? found.people : undefined },
  ];
  const pick = (k: Kind) => { setKind(k); list.current?.scrollTo({ y: 0, animated: false }); };
  const none = (what: string) => <Empty title={`${what} не нашлось`} text="Попробуй другое слово или посмотри всё сразу" button="Показать всё" onPress={() => { setQuery(''); setCat(null); pick('all'); }} />;

  return (
    <View style={{ flex: 1, backgroundColor: b.bg }}>
      <View style={{ paddingTop: top }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: PAD, paddingRight: 6, height: 50 }}>
          <T kind="display" head style={{ fontSize: 28, lineHeight: 33 }}>Обзор</T>
          <View style={{ marginLeft: 8, marginTop: 2 }}><Eyes seek width={34} /></View>
          <View style={{ flex: 1 }} />
          <Ico name="tune" label="Порядок" on={sort === 'warm'} onPress={() => open({ kind: 'menu', title: 'Что показать первым', items: [
            { text: 'Новое', icon: sort === 'new' ? 'tick' : 'clock', go: () => setSort('new') },
            { text: 'То, на что больше отвечают', icon: sort === 'warm' ? 'tick' : 'heart', go: () => setSort('warm') },
          ] })} />
        </View>
        <View style={{ paddingHorizontal: PAD, paddingTop: 2 }}><SearchBox key={ask} auto={!!ask} value={query} onChange={setQuery} hint="Вещи, истории, люди" /></View>
        <Tabs items={tabs} at={kind} onPick={pick} />
      </View>
      <ScrollView ref={list} keyboardShouldPersistTaps="handled" style={{ flex: 1 }} contentContainerStyle={{ paddingTop: 14, paddingBottom: 28, gap: 14 }}>
        {kind === 'all' && !q && <Strip>{groups.map((g) => <Chip key={g.id} text={g.name} icon={catIcon(g.id)} onPress={toCat(g.id)} />)}</Strip>}
        {(kind === 'things' || kind === 'tales') && <Strip>{[<Chip key="all" text="Все" on={!cat} onPress={() => setCat(null)} />, ...groups.map((g) => <Chip key={g.id} text={g.name} on={cat === g.id} onPress={() => setCat(cat === g.id ? null : g.id)} />)]}</Strip>}
        {nothing ? none('Ничего') : kind === 'all' ? (q ? (
          <>
            {things.length > 0 && <View style={{ gap: 6 }}><Head text="Вещи" n={things.length} /><Mosaic tiles={things.map((t) => thingTile(t))} /></View>}
            {cs.length > 0 && <View style={{ gap: 6 }}><Head text="Коллекции" n={cs.length} /><Mosaic tiles={cs.map((c) => colTile(c))} /></View>}
            {folk.length > 0 && <View><Head text="Люди" n={folk.length} />{folk.map((who) => <PersonLine key={who} who={who} />)}</View>}
            {tales.length > 0 && <View><Head text="Истории" n={tales.length} />{tales.slice(0, 5).map(({ t, s }, k, l) => <StoryLine key={s.id} t={t} s={s} last={k === l.length - 1} />)}</View>}
          </>
        ) : <Mosaic tiles={mosaic} />)
          : kind === 'things' ? (things.length ? <Mosaic tiles={things.map((t) => thingTile(t))} /> : none('Вещей'))
          : kind === 'tales' ? (tales.length ? <Mosaic tiles={tales.map(({ t, s }: { t: Thing; s: Story }) => storyTile(t, s))} /> : none('Историй'))
          : kind === 'cols' ? (cs.length ? <Mosaic tiles={cs.map((c) => colTile(c))} /> : none('Коллекций'))
          : folk.length ? <View>{folk.map((who) => <PersonLine key={who} who={who} />)}</View> : none('Людей')}
      </ScrollView>
      <Nav here="explore" onTop={() => list.current?.scrollTo({ y: 0, animated: true })} />
    </View>
  );
}
