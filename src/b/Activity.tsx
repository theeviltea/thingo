import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';

import { personOf, useStore } from '@/data/store';
import { cover } from '@/data/things';
import type { News } from '@/data/types';
import { plural, shortWhen } from '@/lib';

import { FollowBtn, toPerson, toTalk, toThing } from './cards';
import { goBack, toTab } from './go';
import { Nav } from './Nav';
import { Avatar, Pic } from './Pic';
import { useB } from './state';
import { PAD, r, usePaint } from './theme';
import { TradeLine } from './Trade';
import { Bar, Btn, Empty, Ico, Row, T, Tap } from './ui';

/** Активность: сначала то, что ждёт ответа, потом новое, потом остальное. От push-настроек не зависит. */
export function Activity() {
  const b = usePaint();
  const store = useStore();
  const { trades, enterAs } = useB();
  const { news, readNews } = store;
  // Что было новым, когда открыли: список не перескакивает на глазах.
  const [fresh] = useState(() => news.filter((n) => n.fresh).map((n) => n.id));
  useEffect(() => { readNews(); }, [readNews]);
  const wait = trades.filter((t) => t.stage === 'asked' || t.stage === 'agreed');
  const asks = Object.keys(store.chats).filter((who) => store.chats[who].request);
  const rest = news.filter((n) => n.kind !== 'offer');
  const now = rest.filter((n) => fresh.includes(n.id));
  const old = rest.filter((n) => !fresh.includes(n.id));
  const title = (text: string) => <T kind="head" head style={{ paddingHorizontal: PAD, paddingTop: 20, paddingBottom: 4 }}>{text}</T>;
  return (
    <View style={{ flex: 1, backgroundColor: b.bg }}>
      <Bar title="Активность" onBack={goBack()} right={store.telegram ? <Ico name="gear" label="Настройки push" onPress={() => router.push('/b/push')} /> : undefined} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 28 }}>
        {!store.telegram ? <Empty title="Здесь будет то, что важно тебе" text="Ответы, новые подписчики и предложения появятся, когда войдёшь" button="Войти через Telegram" onPress={() => enterAs('home')} /> : (
          <>
            {wait.length + asks.length > 0 && title('Ждут тебя')}
            {wait.map((t) => <TradeLine key={t.id} t={t} />)}
            {asks.length > 0 && <View style={{ paddingHorizontal: PAD }}><Row icon="inbox" title={`${asks.length} ${plural(asks.length, 'запрос', 'запроса', 'запросов')} на переписку`} note={asks.map((who) => personOf(who).name).join(', ')} go last onPress={() => toTab('/b/chats')} /></View>}
            {now.length > 0 && title('Новое')}
            {now.map((n) => <Line key={n.id} n={n} />)}
            {old.length > 0 && title('Раньше')}
            {old.map((n) => <Line key={n.id} n={n} />)}
            {!rest.length && !wait.length && !asks.length && <Empty title="Пока тихо" text="Покажи вещь, и здесь появятся первые отклики" button="Добавить вещь" onPress={() => router.push('/b/add')} />}
          </>
        )}
      </ScrollView>
      <Nav here="home" deep />
    </View>
  );
}

const more = (n: News) => (n.more ? ` и ещё ${n.more} ${plural(n.more, 'человек', 'человека', 'человек')}` : '');
function Line({ n }: { n: News }) {
  const b = usePaint();
  const { things, follows } = useStore();
  const t = things.find((x) => x.id === n.thing);
  const p = personOf(n.by);
  const text = n.kind === 'like' ? `Нравится «${t?.name ?? 'вещь'}»` : n.kind === 'follow' ? `Подписал${p.she ? 'ась' : 'ся'} на тебя` : n.text ?? '';
  const go = n.kind === 'follow' ? toPerson(n.by) : n.kind === 'comment' && n.thing ? toTalk(n.thing) : n.thing ? toThing(n.thing) : toPerson(n.by);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: PAD, minHeight: 76, paddingVertical: 8 }}>
      <Tap label={`${p.name}${more(n)}. ${text}`} onPress={go} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar who={n.by} size={44} />
        <View style={{ flex: 1, gap: 1 }}><T kind="strong">{p.name}{more(n)}</T><T kind="small" color={b.soft} lines={2}>{n.kind === 'comment' ? `«${text}»` : text}</T><T kind="tag" color={b.quiet} style={{ paddingTop: 2 }}>{shortWhen(n.at)}</T></View>
      </Tap>
      {n.kind === 'comment' && n.thing && <Btn small kind="line" text="Ответить" label={`Ответить: ${p.name}`} onPress={toTalk(n.thing)} />}
      {n.kind === 'follow' ? (!follows.includes(n.by) && <FollowBtn who={n.by} />) : t && <Tap label={`Вещь: ${t.name}`} onPress={toThing(t.id)}><Pic shot={cover(t)} still radius={r.s} style={{ width: 48, height: 56 }} /></Tap>}
    </View>
  );
}
