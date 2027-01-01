import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { personOf, useStore } from '@/data/store';
import { cover, people, type Thing } from '@/data/things';
import { plural, sharePerson } from '@/lib';

import { ColCell, FollowBtn, Mosaic, PersonLine, StoryLine, thingTile, toCat, toThing, WishLine } from './cards';
import { tasteText } from './data';
import { goBack, toTab } from './go';
import { Nav } from './Nav';
import { Avatar, Pic } from './Pic';
import { useB } from './state';
import { face, GAP, PAD, r, usePaint } from './theme';
import { Bar, Btn, Empty, Eyes, Head, Ico, Icon, Strip, Stroke, T, Tabs, Tap } from './ui';

type Kind = 'things' | 'tales' | 'wish';

export function Me() {
  const { telegram, account } = useStore();
  return telegram ? <Page key={account} who="me" /> : <Guest />;
}
export function Person() {
  const { who } = useLocalSearchParams<{ who: string }>();
  if (!people[who]) return <Redirect href="/b" />;
  return <Page key={who} who={who} />;
}

function Guest() {
  const b = usePaint();
  const { enterAs } = useB();
  const { top } = useFrame();
  return (
    <View style={{ flex: 1, backgroundColor: b.bg }}>
      <View style={{ flex: 1, paddingHorizontal: PAD + 8, paddingTop: top, justifyContent: 'center', gap: 14 }}>
        <Eyes width={72} />
        <T kind="display" head>Здесь будет то, что про тебя</T>
        <T color={b.soft}>Вещи, их истории, коллекции и то, что ты ищешь. Пока просто смотришь, профиль не нужен</T>
        <Btn kind="main" icon="telegram" text="Войти через Telegram" onPress={() => enterAs('home')} />
        <T kind="small" color={b.quiet}>В прототипе вход ненастоящий: ты окажешься в демо-аккаунте Марка</T>
        <Btn kind="line" icon="layout" text="Другие версии" onPress={() => router.dismissTo('/')} />
      </View>
      <Nav here="me" />
    </View>
  );
}

function Page({ who }: { who: string }) {
  const b = usePaint();
  const { top } = useFrame();
  const store = useStore();
  const { colsOf, wishesOf, pinsOf, taste, need } = useB();
  const [kind, setKind] = useState<Kind>('things');
  const list = useRef<ScrollView>(null);
  const own = who === 'me';
  const p = own ? { ...store.me, fans: store.fansN, follows: store.followsN } : personOf(who);
  const things = store.things.filter((t) => t.owner === who && (own || !t.secret));
  const pins = pinsOf(who);
  const cs = colsOf(who);
  const wishes = wishesOf(who);
  const likes = taste(who);
  const tales = things.flatMap((t) => t.stories.filter((s) => s.title && s.by === who).map((s) => ({ t, s }))).sort((a, z) => z.s.year - a.s.year);
  const years = [...new Set(tales.map((x) => x.s.year))];
  const rest = things.filter((t) => !pins.includes(t));
  const shown = rest.length ? rest : pins.length > 1 ? [] : things.filter((t) => !pins.includes(t));
  const share = async () => { if (await sharePerson(who, p.name)) store.say('Ссылка скопирована'); };
  const tabs: { id: Kind; text: string; n?: number }[] = [
    { id: 'things', text: 'Все вещи', n: things.length },
    ...(tales.length ? [{ id: 'tales' as const, text: 'Истории', n: tales.length }] : []),
    ...(wishes.length || own ? [{ id: 'wish' as const, text: 'Ищу', n: wishes.length || undefined }] : []),
  ];
  const num = (n: number, one: string, few: string, many: string, go?: () => void) => (
    <Tap role={go ? 'link' : 'none'} disabled={!go} label={`${n} ${plural(n, one, few, many)}`} onPress={go} style={{ minHeight: 44, justifyContent: 'center' }}><T><T kind="sub" style={{ fontFamily: face.black }}>{n}</T> <T kind="small" color={b.soft}>{plural(n, one, few, many)}</T></T></Tap>
  );
  return (
    <View style={{ flex: 1, backgroundColor: b.bg }}>
      {own ? (
        <View style={{ paddingTop: top }}>
          <View style={{ height: 50, flexDirection: 'row', alignItems: 'center', paddingLeft: PAD, paddingRight: 6 }}>
            <T kind="display" head style={{ fontSize: 28, lineHeight: 33 }}>Профиль</T>
            <View style={{ flex: 1 }} />
            <Ico name="bookmark" label="Сохранённое" onPress={() => router.push('/b/saved')} />
            <Ico name="gear" label="Настройки" onPress={() => router.push('/b/settings')} />
          </View>
        </View>
      ) : <Bar title={`@${p.nick}`} onBack={goBack('/b/explore')} right={<Ico name="share" label="Поделиться профилем" onPress={share} />} />}
      <ScrollView ref={list} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={{ paddingHorizontal: PAD, paddingTop: 14, gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
            <Avatar who={who} size={84} />
            <View style={{ flex: 1, gap: 2 }}>
              <T kind="title" head lines={2}>{p.name || 'Твоё имя'}</T>
              <T kind="small" color={b.quiet} lines={1}>{[own && p.nick && `@${p.nick}`, p.city].filter(Boolean).join(', ') || (own ? 'Добавь ник и город' : '')}</T>
              {likes.length > 0 && <T kind="small" color={b.hot} onPress={toCat(likes[0])} lines={1} style={{ fontFamily: face.medium }}>{tasteText(likes)}</T>}
            </View>
          </View>
          {!!p.bio && <T color={b.soft}>{p.bio}</T>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, marginVertical: -6 }}>
            {num(things.length, 'вещь', 'вещи', 'вещей')}
            {num(p.fans, 'подписчик', 'подписчика', 'подписчиков', own ? () => router.push({ pathname: '/b/people/[kind]', params: { kind: 'fans' } }) : undefined)}
            {own && num(p.follows, 'подписка', 'подписки', 'подписок', () => router.push({ pathname: '/b/people/[kind]', params: { kind: 'follows' } }))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {own ? <><Btn small grow text="Изменить профиль" onPress={() => router.push('/b/edit-me')} /><Btn small icon="share" label="Поделиться профилем" onPress={share} /></>
              : <><FollowBtn who={who} grow /><Btn small grow kind="line" text="Написать" onPress={() => need(`${p.name} ответит здесь же, в чатах`, () => router.push({ pathname: '/b/chat/[who]', params: { who } }))} /></>}
          </View>
        </View>

        {(pins.length > 0 || (own && things.length > 1)) && <View style={{ paddingTop: 20, gap: 6 }}>
          <Head text={own ? 'Закреплённые' : 'Главное'} more={own ? 'Выбрать' : undefined} onMore={own ? () => router.push('/b/pins') : undefined} />
          {pins.length > 0 ? <Pinned pins={pins} /> : <T color={b.quiet} style={{ paddingHorizontal: PAD }}>Выбери от одной до четырёх вещей, которые говорят о тебе лучше всего</T>}
        </View>}

        {(cs.length > 0 || (own && things.length > 1)) && <View style={{ paddingTop: 20, gap: 6 }}>
          <Head text="Коллекции" n={cs.length || undefined} more={own ? 'Новая' : undefined} onMore={own ? () => router.push('/b/col') : undefined} />
          {cs.length > 0 ? <Strip gap={GAP}>{cs.map((c) => <ColCell key={c.id} c={c} w={172} owner={false} />)}</Strip> : <T color={b.quiet} style={{ paddingHorizontal: PAD }}>Собери вместе вещи, которые чем-то связаны</T>}
        </View>}

        <View style={{ paddingTop: 16 }}><Tabs items={tabs} at={kind} onPick={setKind} /></View>
        <View style={{ paddingTop: 14 }}>
          {kind === 'things' ? (
            things.length ? <Mosaic tiles={(shown.length > 1 ? [...shown, ...pins] : things).map((t) => thingTile(t, false))} /> : <Empty title={own ? 'Покажи первую вещь' : 'Вещей пока нет'} text={own ? 'Хватит одного снимка и названия' : `${p.name} пока просто смотрит`} button={own ? 'Добавить вещь' : undefined} onPress={() => router.push('/b/add')} />
          ) : kind === 'tales' ? years.map((y) => (
            <View key={y} style={{ paddingBottom: 14 }}>
              <View style={{ paddingHorizontal: PAD, paddingBottom: 2 }}><T kind="title" head>{y}</T><Stroke width={56} /></View>
              {tales.filter((x) => x.s.year === y).map(({ t, s }, k, l) => <StoryLine key={s.id} t={t} s={s} last={k === l.length - 1} />)}
            </View>
          )) : (
            <View>
              {own && <T color={b.quiet} style={{ paddingHorizontal: PAD, paddingBottom: 6 }}>То, чего у тебя ещё нет. Сохранённые чужие вещи лежат отдельно, под закладкой</T>}
              {wishes.map((x, k) => <WishLine key={x.id} x={x} own={own} last={k === wishes.length - 1 && !own} onPress={own ? () => router.push({ pathname: '/b/wish', params: { id: x.id } }) : () => need(`${p.name} получит сообщение от тебя`, () => router.push({ pathname: '/b/chat/[who]', params: { who, say: `Привет! Ты ищешь «${x.name}», кажется, у меня есть` } }))} />)}
              {own && <View style={{ padding: PAD }}><Btn icon="add" text="Добавить в «Ищу»" onPress={() => router.push('/b/wish')} /></View>}
            </View>
          )}
        </View>
      </ScrollView>
      <Nav here={own ? 'me' : 'explore'} deep={!own} onTop={own ? () => list.current?.scrollTo({ y: 0, animated: true }) : undefined} />
    </View>
  );
}

/** Одна главная вещь крупно и до трёх рядом столбцом. Сколько закреплено, столько и видно. */
function Pinned({ pins }: { pins: Thing[] }) {
  const b = usePaint();
  const { w } = useFrame();
  const [hero, ...side] = pins;
  const h = Math.round((w - PAD * 2) * (side.length > 1 ? 0.92 : 0.78));
  return (
    <View style={{ paddingHorizontal: PAD, flexDirection: 'row', gap: 6, height: h }}>
      <Tap label={`Вещь: ${hero.name}`} onPress={toThing(hero.id)} style={{ flex: 2.1, borderRadius: r.m, overflow: 'hidden', backgroundColor: b.up }}>
        <Pic shot={cover(hero)} still radius={0} style={{ flex: 1 }} />
        <View style={{ padding: 12 }}><T kind="sub" lines={2}>{hero.name}</T></View>
      </Tap>
      {side.length > 0 && <View style={{ flex: 1, gap: 6 }}>{side.map((t) => <Tap key={t.id} label={`Вещь: ${t.name}`} onPress={toThing(t.id)} style={{ flex: 1 }}><Pic shot={cover(t)} still alt={t.name} style={{ flex: 1 }} /></Tap>)}</View>}
    </View>
  );
}

const Plain = ({ title, children, here = 'me' as const }: { title: string; children: ReactNode; here?: 'me' | 'explore' }) => {
  const b = usePaint();
  return (
  <View style={{ flex: 1, backgroundColor: b.bg }}><Bar title={title} onBack={goBack('/b/me')} /><ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingVertical: 14 }}>{children}</ScrollView><Nav here={here} deep /></View>
);
};

export function Saved() {
  const b = usePaint();
  const { saved, things } = useStore();
  const list = saved.flatMap((id) => things.find((t) => t.id === id && t.owner !== 'me') ?? []);
  return (
    <Plain title="Сохранённое">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: PAD, paddingBottom: 14 }}><Icon name="lock" size={18} color={b.quiet} /><T kind="small" color={b.quiet} style={{ flex: 1 }}>Видишь только ты. Хозяева не знают, что ты сохранил</T></View>
      {list.length ? <Mosaic tiles={list.map((t) => thingTile(t))} /> : <Empty title="Пока пусто" text="Нажми на закладку под вещью, и она окажется здесь" button="В обзор" onPress={() => toTab('/b/explore')} />}
    </Plain>
  );
}

export function Crowd() {
  const b = usePaint();
  const { kind } = useLocalSearchParams<{ kind: string }>();
  const store = useStore();
  const fans = kind !== 'follows';
  const list = fans ? store.fans : store.follows;
  const rest = (fans ? store.fansN : store.followsN) - list.length;
  return (
    <Plain title={fans ? 'Подписчики' : 'Подписки'}>
      {list.map((who) => <PersonLine key={who} who={who} />)}
      {rest > 0 && <T color={b.quiet} style={{ padding: PAD, textAlign: 'center' }}>И ещё {rest}, с кем вы не знакомы</T>}
      {!list.length && <Empty title="Пока никого" text={fans ? 'Покажи вещь, и кто-нибудь заглянет' : 'Подпишись на тех, чьи истории хочется дочитать'} button="В обзор" onPress={() => toTab('/b/explore')} />}
    </Plain>
  );
}
