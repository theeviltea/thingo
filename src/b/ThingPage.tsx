import { useRef } from 'react';
import { ScrollView, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { ownerOf, useStore } from '@/data/store';
import { cats, lead, whenOf, type Story, type Thing } from '@/data/things';
import { shareThing } from '@/lib';

import { Actions, FollowBtn, Link, MiniRow, nameOf, toCat, toCol, toPerson, toTalk } from './cards';
import { catIcon, isCaption, shotsOf } from './data';
import { goBack } from './go';
import { Nav } from './Nav';
import { Avatar, Gallery, Pic, tall } from './Pic';
import { useB, type Item } from './state';
import { face, PAD, r, usePaint } from './theme';
import { Bar, Btn, Head, Ico, Icon, Line, Strip, Stroke, T, Tap } from './ui';

/** Вещь: одна на всё приложение. Откуда ни зайди, те же снимки, истории и одна ветка комментариев. */
export function ThingPage() {
  const b = usePaint();
  const { id, s } = useLocalSearchParams<{ id: string; s?: string }>();
  const store = useStore();
  const { open, act, need } = useB();
  const t = store.things.find((x) => x.id === id);
  const list = useRef<ScrollView>(null);
  if (!t || (t.secret && t.owner !== 'me')) return <Redirect href="/b" />;
  const own = t.owner === 'me';
  const copy = async () => { if (await shareThing(t.id, lead(t).title, t.name)) store.say('Ссылка скопирована'); };
  const menu: Item[] = own
    ? [
        { text: 'Продолжить историю', icon: 'add', go: () => router.push({ pathname: '/b/tell/[id]', params: { id: t.id } }) },
        { text: 'В коллекцию', icon: 'stack', go: () => open({ kind: 'cols', thing: t.id }) },
        { text: 'Изменить вещь', icon: 'edit', go: () => router.push({ pathname: '/b/edit/[id]', params: { id: t.id } }) },
        { text: 'Поделиться', icon: 'share', go: copy },
      ]
    : [
        { text: 'Написать хозяину', icon: 'chat', go: () => need('Сообщение придёт хозяину вместе с этой вещью', () => router.push({ pathname: '/b/chat/[who]', params: { who: t.owner, thing: t.id } })) },
        { text: store.saved.includes(t.id) ? 'Убрать из сохранённого' : 'Сохранить', icon: 'bookmark', go: () => act('save', t.id, 'Сохранённое видишь только ты') },
        { text: 'Поделиться', icon: 'share', go: copy },
        { text: 'Пожаловаться', icon: 'flag', go: () => store.say('Спасибо, посмотрим') },
      ];
  return (
    <View style={{ flex: 1, backgroundColor: b.bg }}>
      <Bar title="Вещь" onBack={goBack(own ? '/b/me' : '/b')} right={<Ico name="more" label="Ещё" onPress={() => open({ kind: 'menu', title: t.name, items: menu })} />} />
      <ScrollView ref={list} key={t.id} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 32 }}>
        <ThingBody t={t} focus={s} onFocus={(y) => list.current?.scrollTo({ y: Math.max(0, y - 20), animated: false })} />
      </ScrollView>
      <Nav here={own ? 'me' : 'home'} deep />
    </View>
  );
}

/** С какого времени вещь у нынешнего хозяина: только если это видно по историям. */
const sinceOf = (t: Thing) => {
  const first = [...t.stories].reverse().find((s) => s.by === t.owner);
  if (!first || t.stories.length < 2) return '';
  return first.when && first.when !== 'Сегодня' ? first.when : String(first.year);
};

export function ThingBody({ t, focus, onFocus, demo }: { t: Thing; focus?: string; onFocus?: (y: number) => void; /** Показ состояний: только содержимое, без соседних вещей. */ demo?: boolean }) {
  const b = usePaint();
  const { w } = useFrame();
  const store = useStore();
  const { look, colOf, open } = useB();
  const shots = shotsOf(t);
  const inner = w - PAD * 2;
  const own = t.owner === 'me';
  const who = nameOf(t.owner, store.me.name);
  const col = demo ? undefined : colOf(t.id);
  const more = demo ? [] : store.things.filter((x) => x.owner === t.owner && x.id !== t.id && (own || !x.secret));
  const top = useRef(0);
  const from = sinceOf(t);
  const talk = t.comments ?? [];
  const many = t.stories.length > 1;
  const only = t.stories[0];
  return (
    <View>
      <View style={{ paddingHorizontal: PAD, paddingTop: 14, gap: 12 }}>
        <Gallery shots={shots} w={inner} h={tall(shots[0], inner)} name={t.name} onOpen={(k) => look(shots, k)} />
        <T kind="title" head>{t.name}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Tap label={`Профиль: ${who}`} onPress={toPerson(t.owner)} style={{ flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Avatar who={t.owner} size={44} />
            <View style={{ flex: 1 }}><T kind="strong" style={{ fontSize: 16 }} lines={1}>{who}</T><T kind="small" color={b.quiet} lines={1}>{own ? 'Твоя вещь' : 'Хозяин'}{from ? ` с ${from}` : ''}</T></View>
          </Tap>
          {own ? <Btn small icon="edit" label="Изменить вещь" onPress={() => router.push({ pathname: '/b/edit/[id]', params: { id: t.id } })} /> : <FollowBtn who={t.owner} />}
        </View>
      </View>
      <View style={{ paddingHorizontal: PAD, paddingVertical: 4 }}><Actions t={t} /></View>

      {!many && !!only.title && (
        <View style={{ paddingHorizontal: PAD, paddingTop: 6, paddingBottom: 14, gap: 6 }}>
          {isCaption(t) ? <T color={b.soft} style={{ fontSize: 17, lineHeight: 25 }}>{only.title}</T> : <><T kind="head" head>{only.title}</T><T color={b.soft} style={{ lineHeight: 25 }}>{only.text}</T>{!!whenOf(only) && <T kind="small" color={b.quiet}>{whenOf(only)}</T>}</>}
        </View>
      )}
      {many && (
        <View onLayout={(e) => { top.current = e.nativeEvent.layout.y; }} style={{ paddingTop: 10 }}>
          <Head text="История вещи" n={t.stories.length} />
          {t.stories.map((s, k) => <Chapter key={s.id} t={t} s={s} last={k === t.stories.length - 1} onLayout={(y) => { if (s.id === focus) onFocus?.(top.current + y); }} />)}
        </View>
      )}

      {own && !demo && (
        <View style={{ paddingHorizontal: PAD, paddingBottom: 14, gap: 10 }}>
          <Btn icon="add" text={many || !!only.text ? 'Продолжить историю' : 'Рассказать, что с ней было'} onPress={() => router.push({ pathname: '/b/tell/[id]', params: { id: t.id } })} />
        </View>
      )}

      <View style={{ paddingHorizontal: PAD }}>
        <Line />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 22, paddingVertical: 4 }}>
          <Link icon={catIcon(t.cat)} text={cats[t.cat]} onPress={toCat(t.cat)} />
          {col ? <Link icon="stack" text={col.name} onPress={toCol(col.id)} /> : own && !demo ? <Link icon="stack" text="В коллекцию" onPress={() => open({ kind: 'cols', thing: t.id })} /> : null}
          {own && !demo && <Link icon={t.secret ? 'lock' : 'globe'} text={t.secret ? 'Видишь только ты' : 'Видят все'} onPress={() => router.push({ pathname: '/b/edit/[id]', params: { id: t.id } })} />}
        </View>
        {t.open && !own && !demo && (
          <>
            <Line />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
              <Icon name="swapH" size={24} />
              <T kind="strong" style={{ flex: 1 }}>{ownerOf(t).name} не против обмена</T>
              <Btn small text="Предложить" label="Предложить обмен" onPress={() => router.push({ pathname: '/b/offer/[id]', params: { id: t.id } })} />
            </View>
          </>
        )}
        <Line />
      </View>

      <View style={{ paddingTop: 10, paddingBottom: 14 }}>
        <Head text="Комментарии" n={talk.length || undefined} more={talk.length > 2 ? 'Все' : undefined} onMore={talk.length > 2 ? toTalk(t.id) : undefined} />
        {talk.slice(-2).map((m) => <Remark key={m.id} by={m.by} text={m.text} ago={m.ago} owner={m.by === t.owner} />)}
        <Tap label="Написать комментарий" onPress={toTalk(t.id)} style={{ marginHorizontal: PAD, marginTop: 8, height: 48, borderRadius: r.m, borderWidth: 1, borderColor: b.line, backgroundColor: b.up, justifyContent: 'center', paddingHorizontal: 14 }}><T color={b.quiet}>{own ? 'Ответить или добавить' : talk.length ? 'Ответить или спросить' : 'Спросить про вещь'}</T></Tap>
      </View>

      {more.length > 0 && <View style={{ paddingTop: 8, gap: 6 }}><Head text={own ? 'Другие твои вещи' : `Ещё у ${ownerOf(t).of}`} more="Профиль" onMore={toPerson(t.owner)} /><Strip gap={0}><MiniRow list={more} owner={false} /></Strip></View>}
      {!demo && !t.id.startsWith('my') && <T kind="small" color={b.quiet} style={{ paddingHorizontal: PAD, paddingTop: 26 }}>Демо: снимки настоящие или временные, люди и события придуманы для прототипа</T>}
    </View>
  );
}

/** Глава: дата, что случилось и снимки того времени. */
function Chapter({ t, s, last, onLayout }: { t: Thing; s: Story; last: boolean; onLayout: (y: number) => void }) {
  const b = usePaint();
  const { look } = useB();
  const { me } = useStore();
  const [, day, year] = whenOf(s).match(/^(?:(.*) )?(\d{4})$/) ?? [null, whenOf(s).toLowerCase(), String(s.year)];
  return (
    <View onLayout={(e) => onLayout(e.nativeEvent.layout.y)} style={{ flexDirection: 'row', paddingHorizontal: PAD, gap: 14 }}>
      <View style={{ width: 56 }}>
        <T kind="sub" style={{ fontFamily: face.black }}>{year}</T>
        <Stroke width={38} height={5} />
        {!!day && <T kind="small" color={b.quiet} style={{ paddingTop: 5 }}>{day}</T>}
      </View>
      <View style={{ flex: 1, gap: 6, paddingBottom: 18, marginBottom: 18, borderBottomWidth: last ? 0 : 1, borderColor: b.line }}>
        {s.by !== t.owner && <T kind="small" color={b.quiet}>Рассказывает {nameOf(s.by, me.name)}, прошлый хозяин</T>}
        <T kind="sub" head>{s.title || 'Новый снимок'}</T>
        {!!s.text && <T color={b.soft}>{s.text}</T>}
        {s.swap ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 4 }}><Pic shot={s.swap.gave} still radius={r.s} style={{ width: 48, height: 48 }} /><T kind="small" color={b.soft} style={{ flex: 1 }}>Обмен. Взамен уехала вещь «{s.swap.name}», теперь она у {s.swap.to === 'me' ? 'тебя' : ownerOf({ owner: s.swap.to } as Thing).of}</T></View>
        ) : s.shots.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingTop: 4 }}>{s.shots.map((x, k) => <Tap key={k} label={`Снимок ${k + 1}`} onPress={() => look(s.shots, k)}><Pic shot={x} still radius={r.s} style={{ width: 84, height: 84 }} /></Tap>)}</View>
        )}
      </View>
    </View>
  );
}

export function Remark({ by, text, ago, owner }: { by: string; text: string; ago: string; owner?: boolean }) {
  const b = usePaint();
  const { me } = useStore();
  return (
    <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: PAD, paddingVertical: 8 }}>
      <Tap label={`Профиль: ${nameOf(by, me.name)}`} onPress={toPerson(by)}><Avatar who={by} size={36} /></Tap>
      <View style={{ flex: 1, gap: 1 }}><View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}><T kind="strong">{nameOf(by, me.name)}</T><T kind="small" color={b.quiet}>{owner ? `хозяин, ${ago}` : ago}</T></View><T color={b.soft}>{text}</T></View>
    </View>
  );
}
