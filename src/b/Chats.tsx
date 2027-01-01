import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { personOf, useStore } from '@/data/store';
import { people } from '@/data/things';
import type { Msg } from '@/data/types';
import { shortWhen } from '@/lib';

import { nameOf } from './cards';
import { has } from './data';
import { Nav } from './Nav';
import { Avatar } from './Pic';
import { useB } from './state';
import { face, PAD, usePaint } from './theme';
import { TradeLine } from './Trade';
import { Badge, Btn, Empty, Eyes, Icon, SearchBox, T, Tabs, Tap } from './ui';

type Kind = 'talks' | 'trades' | 'asks';
export const toChat = (who: string) => () => router.push({ pathname: '/b/chat/[who]', params: { who } });

/** Последнее сообщение словами: вложения и обмены называем, а не прячем. */
const lineOf = (m: Msg | undefined) => {
  if (!m) return 'Пока ни слова';
  const body = m.text || (m.deal ? 'Предложение обмена' : m.shots?.length ? 'Фото' : m.thing ? 'Вещь' : '');
  return m.sys ? body : m.by === 'me' ? `Ты: ${body}` : body;
};

export function Chats() {
  const b = usePaint();
  const { top } = useFrame();
  const store = useStore();
  const { trades, enterAs, open } = useB();
  const [kind, setKind] = useState<Kind>('talks');
  const [query, setQuery] = useState('');
  const list = useRef<ScrollView>(null);
  const all = Object.keys(store.chats).filter((who) => people[who]).sort((a, z) => (store.chats[z].msgs.at(-1)?.at ?? 0) - (store.chats[a].msgs.at(-1)?.at ?? 0));
  const asks = all.filter((who) => store.chats[who].request);
  const talks = all.filter((who) => !store.chats[who].request && has(query, people[who].name, ...store.chats[who].msgs.map((m) => m.text)));
  const wait = trades.filter((t) => t.stage === 'asked' || t.stage === 'agreed').length;
  const live = trades.filter((t) => ['asked', 'agreed', 'half', 'sent'].includes(t.stage));
  const past = trades.filter((t) => !live.includes(t));
  const head = (
    <View style={{ paddingTop: top }}>
      <View style={{ height: 50, justifyContent: 'center', paddingHorizontal: PAD }}><T kind="display" head style={{ fontSize: 28, lineHeight: 33 }}>Чаты</T></View>
      {store.telegram && <Tabs items={[{ id: 'talks', text: 'Диалоги' }, { id: 'trades', text: 'Обмены', n: wait || undefined }, { id: 'asks', text: 'Запросы', n: asks.length || undefined }]} at={kind} onPick={(k) => { setKind(k); list.current?.scrollTo({ y: 0, animated: false }); }} />}
    </View>
  );
  if (!store.telegram) return (
    <View style={{ flex: 1, backgroundColor: b.bg }}>{head}
      <View style={{ flex: 1, paddingHorizontal: PAD + 8, justifyContent: 'center', gap: 14 }}><Eyes width={72} /><T kind="title" head>Спроси хозяина, он знает про вещь больше, чем написал</T><T color={b.soft}>Переписки и предложения обмена появятся здесь, когда войдёшь</T><Btn kind="main" icon="telegram" text="Войти через Telegram" onPress={() => enterAs('home')} /></View>
      <Nav here="chats" />
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: b.bg }}>{head}
      <ScrollView ref={list} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
        {kind === 'talks' && (
          <>
            <View style={{ padding: PAD, paddingBottom: 8 }}><SearchBox value={query} onChange={setQuery} hint="Имя или слово из переписки" /></View>
            {talks.map((who) => {
              const c = store.chats[who];
              const last = c.msgs.at(-1);
              const fresh = c.unread > 0 && !c.muted;
              return (
                <Tap key={who} label={`Чат: ${people[who].name}${fresh ? `, новых: ${c.unread}` : ''}`} onPress={toChat(who)} onLongPress={() => open({ kind: 'menu', title: people[who].name, items: [
                  { text: c.muted ? 'Включить звук' : 'Без звука', icon: c.muted ? 'bell' : 'mute', go: () => store.muteChat(who) },
                  { text: 'Удалить переписку', icon: 'trash', go: () => store.dropChat(who) },
                  { text: 'Заблокировать', icon: 'block', go: () => store.block(who) },
                ] })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: PAD, minHeight: 72 }}>
                  {who === 'thingo' ? <View style={{ width: 48, alignItems: 'center' }}><Eyes width={40} /></View> : <Avatar who={who} size={48} />}
                  <View style={{ flex: 1, minHeight: 72, justifyContent: 'center', gap: 2, borderBottomWidth: 1, borderColor: b.line }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><T kind="strong" style={{ fontSize: 16, flexShrink: 1 }} lines={1}>{people[who].name}</T>{c.muted && <Icon name="mute" size={15} color={b.quiet} />}<View style={{ flex: 1 }} /><T kind="small" color={b.quiet}>{last ? shortWhen(last.at) : ''}</T></View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><T kind="small" color={fresh ? b.ink : b.quiet} lines={1} style={{ flex: 1, fontSize: 15, lineHeight: 20, fontFamily: fresh ? face.medium : face.regular }}>{store.typing.includes(who) ? 'печатает' : lineOf(last)}</T>{fresh && <Badge n={c.unread} />}</View>
                  </View>
                </Tap>
              );
            })}
            {!talks.length && <Empty title={query ? 'Не нашлось' : 'Пока тихо'} text={query ? 'Попробуй имя или другое слово' : 'Открой любую вещь и спроси хозяина'} />}
          </>
        )}
        {kind === 'trades' && (
          <>
            {live.map((t) => <TradeLine key={t.id} t={t} />)}
            {past.length > 0 && <T kind="strong" color={b.quiet} style={{ paddingHorizontal: PAD, paddingTop: 22, paddingBottom: 4 }}>Раньше</T>}
            {past.map((t) => <TradeLine key={t.id} t={t} />)}
            {!trades.length && <Empty title="Обменов нет" text="Это не обязательно. Но если хозяин не против, на странице вещи можно предложить свою" />}
          </>
        )}
        {kind === 'asks' && (
          <>
            {asks.length > 0 && <T color={b.quiet} style={{ padding: PAD, paddingBottom: 4 }}>Вы не знакомы. Пока не примешь, человек не узнает, что ты прочитал</T>}
            {asks.map((who) => (
              <View key={who} style={{ paddingHorizontal: PAD, paddingVertical: 14, gap: 12, borderBottomWidth: 1, borderColor: b.line }}>
                <Tap label={`Запрос: ${people[who].name}`} onPress={toChat(who)} style={{ flexDirection: 'row', gap: 12 }}><Avatar who={who} size={48} /><View style={{ flex: 1, gap: 2 }}><T kind="strong" style={{ fontSize: 16 }}>{people[who].name}</T><T kind="small" color={b.quiet}>@{personOf(who).nick}</T><T color={b.soft} lines={3}>{store.chats[who].msgs.find((m) => m.text)?.text}</T></View></Tap>
                <View style={{ flexDirection: 'row', gap: 8 }}><Btn small grow text="Принять" label={`Принять: ${nameOf(who)}`} onPress={() => { store.accept(who); toChat(who)(); }} /><Btn small grow kind="line" text="Отклонить" label={`Отклонить: ${nameOf(who)}`} onPress={() => store.dropChat(who)} /><Btn small kind="line" icon="block" label={`Заблокировать: ${nameOf(who)}`} onPress={() => store.block(who)} /></View>
              </View>
            ))}
            {!asks.length && <Empty title="Запросов нет" text="Сюда попадают сообщения от тех, на кого ты не подписан" />}
          </>
        )}
      </ScrollView>
      <Nav here="chats" onTop={() => list.current?.scrollTo({ y: 0, animated: true })} />
    </View>
  );
}
