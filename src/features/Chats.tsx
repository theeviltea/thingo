import { useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { Fade } from '@/components/Fade';
import { useFrame } from '@/components/Frame';
import { Glass } from '@/components/Glass';
import { Nav } from '@/components/Nav';
import { Cover, Face, Haze } from '@/components/Photo';
import { useSheets } from '@/components/Sheets';
import { Dock, Eyes, Field, Icon, Round, T, Tap } from '@/components/ui';
import { personOf, useStore, type Msg } from '@/data/store';
import { cover, people, type Thing } from '@/data/things';
import { bids } from '@/lib';
import { c, font } from '@/theme';

/** Заголовок экрана без фото: слева круг, по центру слово. */
export function Heading({ text }: { text: string }) {
  const { top } = useFrame();
  return (
    <>
      <Fade color={c.back} to="bottom" stops={[[1, 62], [0, 100]]} style={{ top: 0, height: top + 84, zIndex: 3 }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 76, right: 76, top, height: 48, zIndex: 5, alignItems: 'center', justifyContent: 'center' }}><T kind="title" head>{text}</T></View>
    </>
  );
}

/** Пусто: глаза, строка, одно действие. */
export function Blank({ title, text, button, onPress }: { title: string; text: string; button?: string; onPress?: () => void }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, paddingHorizontal: 36, paddingBottom: 60 }}>
      <Eyes seek width={72} />
      <View style={{ gap: 8 }}>
        <T kind="title" head style={{ textAlign: 'center', fontSize: 24, lineHeight: 29 }}>{title}</T>
        <T color={c.quiet} style={{ textAlign: 'center', fontSize: 16, lineHeight: 23 }}>{text}</T>
      </View>
      {button && onPress && (
        <Tap label={button} onPress={onPress} style={{ height: 52, paddingHorizontal: 24, borderRadius: 26, backgroundColor: c.paper, justifyContent: 'center' }}><T kind="button" color={c.ink}>{button}</T></Tap>
      )}
    </View>
  );
}

/** Все переписки. Сверху предложения обмена: они тоже разговор. */
export function Chats() {
  const { w, h, top } = useFrame();
  const store = useStore();
  const { need } = useSheets();
  const page = useRef<ScrollView>(null);
  const list = Object.keys(store.chats).reverse();
  const deals = store.mine.map((t) => ({ t, list: store.offersFor(t.id) })).filter((x) => x.list.length);
  const blank = !list.length && !deals.length;
  return (
    <View style={{ width: w, height: h, backgroundColor: c.back, overflow: 'hidden' }}>
      <ScrollView ref={page} showsVerticalScrollIndicator={false} contentContainerStyle={{ minHeight: h, paddingTop: top + 68, paddingBottom: 130 }}>
        {deals.map(({ t, list: offers }) => (
          <Tap key={t.id} label={`${bids(offers.length)} обмена, ${t.name}`} onPress={() => router.push({ pathname: '/offers/[id]', params: { id: t.id } })} style={{ marginHorizontal: 12, marginBottom: 10 }}>
            <View style={{ borderRadius: 28, overflow: 'hidden', backgroundColor: '#1b1c19', flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12 }}>
              <View style={{ flexDirection: 'row' }}>
                <Cover shot={cover(t)} w={64} h={76} radius={18} alt={t.name} />
                <View style={{ marginLeft: -22, marginTop: 10, borderRadius: 20, borderWidth: 2, borderColor: '#1b1c19' }}><Cover shot={cover(offers[0])} w={56} h={66} radius={18} alt={offers[0].name} /></View>
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <T style={{ fontFamily: font.medium, fontSize: 17, lineHeight: 22 }}>{`${bids(offers.length)} обмена`}</T>
                <T kind="note" color={c.quiet} lines={1}>{t.name}</T>
              </View>
              <Dot />
              <Icon name="chevron" color={c.quiet} />
            </View>
          </Tap>
        ))}
        {list.map((who) => <Row key={who} who={who} last={store.chats[who][store.chats[who].length - 1]} fresh={store.unread.includes(who)} />)}
        {blank && (store.telegram
          ? <Blank title="Пока тихо" text="Спроси у хозяина про вещь, и разговор появится здесь" button="Смотреть вещи" onPress={() => router.navigate('/explore')} />
          : <Blank title="Разговоры про вещи" text="Где взял, как ухаживал, не отдашь ли. Всё это здесь" button="Войти через Telegram" onPress={() => need('Чтобы тебе могли ответить', () => undefined)} />)}
      </ScrollView>
      <Heading text="Чаты" />
      <Round tone="mid" label="На главную" onPress={() => router.navigate('/feed')}><Eyes /></Round>
      <Nav here="chats" onTop={() => page.current?.scrollTo({ y: 0, animated: true })} />
    </View>
  );
}

export function Dot() {
  return <View aria-label="Новое" style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.lime }} />;
}

function Row({ who, last, fresh }: { who: string; last: Msg; fresh: boolean }) {
  const p = personOf(who);
  return (
    <Tap label={`Чат с ${p.by}`} onPress={() => router.push({ pathname: '/chat/[who]', params: { who } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, height: 84 }}>
      {p.face && <Face shot={p.face} size={60} />}
      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <T style={{ flex: 1, fontFamily: font.medium, fontSize: 17, lineHeight: 22 }}>{p.name}</T>
          <T kind="note" color={c.quiet}>{last.ago}</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}><T lines={1} color={fresh ? c.paper : c.quiet}>{last.by === 'me' ? `Ты: ${last.text}` : last.text}</T></View>
          {fresh && <Dot />}
        </View>
      </View>
    </Tap>
  );
}

/** Переписка. Вещь, с которой начали, приложена к первому сообщению. */
export function Chat({ who, about }: { who: string; about?: string }) {
  const { w, h, top, bottom } = useFrame();
  const store = useStore();
  const still = useReducedMotion();
  const p = people[who];
  const [text, setText] = useState('');
  const [keys, setKeys] = useState(0);
  const list = useRef<ScrollView>(null);
  const all = store.chats[who] ?? [];
  const named = (id?: string) => store.things.find((t) => t.id === id);
  const sentAbout = all.some((m) => m.thing === about);
  const thing = sentAbout ? undefined : named(about);
  const { readChat } = store;
  const n = all.length;
  useEffect(() => { readChat(who); }, [readChat, who, n]);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const a = Keyboard.addListener('keyboardWillShow', (e) => setKeys(e.endCoordinates.height));
    const b = Keyboard.addListener('keyboardWillHide', () => setKeys(0));
    return () => { a.remove(); b.remove(); };
  }, []);

  const send = () => {
    if (!text.trim()) return;
    store.write(who, text.trim(), thing?.id);
    setText('');
  };
  const back = thing ?? named(all.find((m) => m.thing)?.thing) ?? named(p.fav);

  return (
    <View style={{ width: w, height: h, backgroundColor: c.back, overflow: 'hidden' }}>
      {back && <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: h * 0.5 }}><Haze shot={cover(back)} /><Fade color={c.back} to="bottom" stops={[[0.3, 0], [1, 96]]} style={{ top: 0, bottom: 0 }} /></View>}
      <ScrollView ref={list} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })} contentContainerStyle={{ minHeight: h, justifyContent: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: top + 76, paddingBottom: (keys ? keys + 10 : bottom) + (thing ? 184 : 92) }}>
        {!n && (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
            {p.face && <Face shot={p.face} size={92} alt={p.name} />}
            <T color={c.quiet} style={{ textAlign: 'center', fontSize: 16, lineHeight: 23 }}>{`Начни с вещи ${p.of}`}</T>
          </View>
        )}
        {all.map((m) => {
          const mine = m.by === 'me';
          const t = named(m.thing);
          return (
            <Animated.View key={m.id} entering={FadeInDown.duration(still ? 0 : 220)} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%', gap: 4, alignItems: mine ? 'flex-end' : 'flex-start' }}>
              {t && <Attached thing={t} />}
              <View style={{ borderRadius: 22, paddingHorizontal: 16, paddingVertical: 11, backgroundColor: mine ? c.paper : '#262722' }}>
                <T color={mine ? c.ink : c.paper} style={{ fontSize: 16, lineHeight: 22 }}>{m.text}</T>
              </View>
            </Animated.View>
          );
        })}
      </ScrollView>

      <Round tone="mid" label="Назад" onPress={() => (router.canGoBack() ? router.back() : router.replace('/chats'))}><Icon name="back" /></Round>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top, zIndex: 4, alignItems: 'center' }}>
        <Tap label={`Профиль ${p.of}`} onPress={() => router.push({ pathname: '/u/[who]', params: { who } })}>
          <Glass tone="mid" radius={24} style={{ height: 48, paddingLeft: 6, paddingRight: 18, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {p.face && <Face shot={p.face} size={36} />}
            <T style={{ fontFamily: font.medium, fontSize: 16, lineHeight: 21 }}>{p.name}</T>
          </Glass>
        </Tap>
      </View>

      <Dock tone="mid" column>
        {thing && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 4 }}>
            <Cover shot={cover(thing)} w={60} h={72} radius={16} alt={thing.name} />
            <View style={{ flex: 1, gap: 2 }}>
              <T kind="note" color={c.quiet}>Про вещь</T>
              <T lines={2} style={{ fontFamily: font.medium, fontSize: 16, lineHeight: 21 }}>{thing.name}</T>
            </View>
          </View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Field label="Сообщение" value={text} onChangeText={setText} maxLength={400} returnKeyType="send" onSubmitEditing={send} />
          <Tap label="Отправить" onPress={send} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.lime, alignItems: 'center', justifyContent: 'center', opacity: text.trim() ? 1 : 0.5 }}><Icon name="send" color={c.ink} size={22} /></Tap>
        </View>
      </Dock>
    </View>
  );
}

function Attached({ thing }: { thing: Thing }) {
  return (
    <Tap label={`Открыть: ${thing.name}`} onPress={() => router.push({ pathname: '/t/[id]', params: { id: thing.id } })} style={{ borderRadius: 22, overflow: 'hidden' }}>
      <Cover shot={cover(thing)} w={208} h={232} radius={22} alt={thing.name} />
      <Fade color={thing.tone === 'light' ? cover(thing).bg : c.back} stops={[[0.9, 0], [0, 100]]} style={{ bottom: 0, height: 110 }} />
      <View style={{ position: 'absolute', left: 14, right: 14, bottom: 12 }}><T lines={2} color={thing.tone === 'light' ? c.ink : c.paper} style={{ fontFamily: font.medium, fontSize: 16, lineHeight: 20 }}>{thing.name}</T></View>
    </Tap>
  );
}
