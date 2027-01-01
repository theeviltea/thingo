import { useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { Nav } from '@/components/Nav';
import { Heading, Screen } from '@/components/Rows';
import { useSheets, type MenuItem } from '@/components/Sheets';
import { Avatar } from '@/components/Social';
import { Count, Eyes, Field, Icon, Round, T, Tap } from '@/components/ui';
import { plain } from '@/data/search';
import { personOf, useStore, type Chat, type Msg } from '@/data/store';
import { whom } from '@/data/things';
import { buzz, plural, shortWhen } from '@/lib';
import { font } from '@/theme';
import { useLook } from '@/theme/look';

import { DealStrip } from './Deal';

/** Пусто: глаза, строка, одно действие. */
export function Blank({ title, text, button, onPress }: { title: string; text: string; button?: string; onPress?: () => void }) {
  const look = useLook();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, paddingHorizontal: 36, paddingBottom: 60 }}>
      <Eyes seek width={72} />
      <View style={{ gap: 8 }}>
        <T kind="title" head style={{ textAlign: 'center', fontSize: 24, lineHeight: 29 }}>{title}</T>
        <T color={look.quiet} style={{ textAlign: 'center', fontSize: 16, lineHeight: 23 }}>{text}</T>
      </View>
      {button && onPress && (
        <Tap label={button} onPress={onPress} style={{ height: 52, paddingHorizontal: 24, borderRadius: 26, backgroundColor: look.ink, justifyContent: 'center' }}><T kind="button" color={look.onInk}>{button}</T></Tap>
      )}
    </View>
  );
}

/** Одной строкой: что было последним. */
function lastLine(m: Msg, thing?: string) {
  const text = m.text || (m.deal ? 'Предложение обмена' : m.shots ? 'Фото' : thing ?? '');
  return m.by === 'me' && !m.sys ? `Ты: ${text}` : text;
}

/** Все переписки. Сверху живые обмены и запросы от незнакомых. */
export function Chats() {
  const look = useLook();
  const { w, h, top } = useFrame();
  const store = useStore();
  const page = useRef<ScrollView>(null);
  const [query, setQuery] = useState('');
  const all = Object.keys(store.chats).filter((who) => store.chats[who].msgs.length);
  const at = (who: string) => store.chats[who].msgs[store.chats[who].msgs.length - 1].at;
  const asks = store.prefs.write === 'all' ? all.filter((who) => store.chats[who].request) : [];
  const q = plain(query).trim();
  const list = all
    .filter((who) => !store.chats[who].request)
    .filter((who) => !q || plain(`${personOf(who).name} ${store.chats[who].msgs.map((m) => m.text).join(' ')}`).includes(q))
    .sort((a, b) => at(b) - at(a));
  const deals = store.deals.filter((d) => (d.state === 'wait' || d.state === 'yes') && store.chats[d.who]);
  // Сначала то, что ждёт меня.
  const rank = { yes: 0, wait: 1 } as Record<string, number>;
  deals.sort((a, b) => (rank[a.state] - rank[b.state]) || Number(a.from === 'me') - Number(b.from === 'me'));
  const blank = !all.length;
  return (
    <View style={{ width: w, height: h, backgroundColor: look.back, overflow: 'hidden' }}>
      <ScrollView ref={page} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} contentContainerStyle={{ minHeight: h, paddingTop: top + 68, paddingBottom: 110 }}>
        {all.length > 4 && <View style={{ paddingHorizontal: 12, paddingBottom: 12, flexDirection: 'row' }}><Field label="Имя или слово из переписки" value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} returnKeyType="search" /></View>}
        {!q && deals.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6, paddingHorizontal: 12, paddingBottom: 10 }}><DealStrip deals={deals} /></ScrollView>
        )}
        {!q && asks.length > 0 && (
          <Tap label={`Запросы, ${asks.length}`} onPress={() => router.push('/requests')} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, height: 84 }}>
            <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: look.cell, alignItems: 'center', justifyContent: 'center' }}><Icon name="inbox" /></View>
            <View style={{ flex: 1, gap: 3 }}>
              <T style={{ fontFamily: font.medium, fontSize: 17, lineHeight: 22 }}>Запросы</T>
              <T lines={1} color={look.quiet}>{`${asks.map((who) => personOf(who).name).join(', ')}. Вы пока не знакомы`}</T>
            </View>
            <T color={look.quiet} style={{ fontFamily: font.medium }}>{asks.length}</T>
            <Icon name="chevron" size={20} color={look.quiet} />
          </Tap>
        )}
        {list.map((who) => <ChatRow key={who} who={who} chat={store.chats[who]} />)}
        {!!q && !list.length && <T color={look.quiet} style={{ textAlign: 'center', paddingTop: 60 }}>Такого разговора нет</T>}
        {blank && (store.telegram
          ? <Blank title="Пока тихо" text="Спроси у хозяина про вещь, и разговор появится здесь" button="Смотреть вещи" onPress={() => router.navigate('/explore')} />
          : <Blank title="Разговоры про вещи" text="Где взял, как ухаживал, не отдашь ли. Всё это здесь" button="Войти через Telegram" onPress={() => { store.login(); store.finishStart(); }} />)}
      </ScrollView>
      <Heading text="Чаты" />
      <Round label="На главную" onPress={() => router.navigate('/feed')}><Eyes /></Round>
      <Nav here="chats" onTop={() => page.current?.scrollTo({ y: 0, animated: true })} />
    </View>
  );
}

/** Что можно сделать с перепиской, не заходя в неё и внутри. */
export function useChatMenu() {
  const store = useStore();
  const { menu, sure } = useSheets();
  return (who: string, inside?: () => void) => {
    const p = personOf(who);
    const chat = store.chats[who];
    const items: MenuItem[] = [];
    if (inside && who !== 'thingo') items.push({ text: 'Профиль', icon: 'user', go: () => router.push({ pathname: '/u/[who]', params: { who } }) });
    if (!inside && !chat?.unread) items.push({ text: 'Пометить непрочитанным', icon: 'chat', go: () => store.unreadChat(who) });
    if (chat) items.push({ text: chat.muted ? 'Включить звук' : 'Без звука', icon: chat.muted ? 'bell' : 'mute', go: () => { store.muteChat(who); store.say(chat.muted ? 'Снова слышно' : 'Тихо, но не потеряется'); } });
    if (chat) items.push({ text: 'Удалить переписку', icon: 'trash', go: () => sure({ title: 'Удалить переписку?', note: `У ${p.of} она останется`, yes: 'Удалить', go: () => { inside?.(); store.dropChat(who); store.say('Удалено'); } }) });
    if (who !== 'thingo') {
      items.push({ text: 'Пожаловаться', icon: 'flag', go: () => store.say('Посмотрим сегодня же') });
      items.push({ text: store.blocked.includes(who) ? 'Разблокировать' : 'Заблокировать', icon: 'block', go: () => {
        if (store.blocked.includes(who)) return store.block(who);
        sure({ title: `Заблокировать ${whom(p)}?`, note: `Не сможет писать и комментировать, ${p.she ? 'её' : 'его'} вещи пропадут из ленты. Вернуть можно в настройках`, yes: 'Заблокировать', go: () => { inside?.(); store.block(who); store.say('Больше не побеспокоит'); } });
      } });
    }
    menu(p.name, items);
  };
}

function ChatRow({ who, chat }: { who: string; chat: Chat }) {
  const look = useLook();
  const store = useStore();
  const open = useChatMenu();
  const p = personOf(who);
  const last = chat.msgs[chat.msgs.length - 1];
  const fresh = chat.unread > 0;
  const busy = store.typing.includes(who);
  return (
    <Tap label={`Чат с ${p.by}${fresh ? `, новых: ${chat.unread}` : ''}`} delayLongPress={350} onLongPress={() => { buzz(); open(who); }} onPress={() => router.push({ pathname: '/chat/[who]', params: { who } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, height: 84 }}>
      <Avatar who={who} size={60} />
      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <T lines={1} style={{ flexShrink: 1, fontFamily: font.medium, fontSize: 17, lineHeight: 22 }}>{p.name}</T>
          {chat.muted && <Icon name="mute" size={16} color={look.quiet} />}
          <View style={{ flex: 1 }} />
          <T kind="note" color={look.quiet}>{shortWhen(last.at)}</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 24 }}>
          <View style={{ flex: 1 }}><T lines={1} color={fresh && !chat.muted ? look.ink : look.quiet}>{busy ? 'Печатает…' : lastLine(last, store.things.find((t) => t.id === last.thing)?.name)}</T></View>
          {fresh && (chat.muted ? <View style={{ minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 7, backgroundColor: look.light ? look.well : '#33342f', alignItems: 'center', justifyContent: 'center' }}><T kind="note" style={{ fontFamily: font.medium }}>{chat.unread}</T></View> : <Count n={chat.unread} />)}
        </View>
      </View>
    </Tap>
  );
}

/** Написали незнакомые: сначала смотришь, потом решаешь. */
export function Requests() {
  const look = useLook();
  const store = useStore();
  const list = Object.keys(store.chats).filter((who) => store.chats[who].request);
  return (
    <Screen title="Запросы" onBack={() => (router.canGoBack() ? router.back() : router.replace('/chats'))} bottom={<Nav here="chats" onTop={() => router.navigate('/chats')} />}>
      <T color={look.quiet} style={{ paddingHorizontal: 20 }}>Ты на них не подписан. Они не узнают, что ты прочитал, пока не ответишь</T>
      <View>
        {list.map((who) => {
          const p = personOf(who);
          const last = store.chats[who].msgs[store.chats[who].msgs.length - 1];
          const n = store.things.filter((t) => t.owner === who).length;
          return (
            <View key={who} style={{ paddingHorizontal: 20, paddingVertical: 12, gap: 14 }}>
              <Pressable role="button" aria-label={`Запрос от ${p.of}`} onPress={() => router.push({ pathname: '/chat/[who]', params: { who } })} style={{ flexDirection: 'row', gap: 14 }}>
                <Avatar who={who} size={60} />
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}><T style={{ flex: 1, fontFamily: font.medium, fontSize: 17, lineHeight: 22 }}>{p.name}</T><T kind="note" color={look.quiet}>{shortWhen(last.at)}</T></View>
                  <T kind="note" color={look.quiet}>{`${p.fans} ${plural(p.fans, 'подписчик', 'подписчика', 'подписчиков')}, ${n ? `${n} ${plural(n, 'вещь', 'вещи', 'вещей')}` : 'вещей пока нет'}`}</T>
                  <T lines={3}>{store.chats[who].msgs.map((m) => m.text).join('. ')}</T>
                </View>
              </Pressable>
            </View>
          );
        })}
        {!list.length && <T color={look.quiet} style={{ textAlign: 'center', paddingTop: 80 }}>Новых запросов нет</T>}
      </View>
    </Screen>
  );
}
