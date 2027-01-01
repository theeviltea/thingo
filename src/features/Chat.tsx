import { useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { Fade } from '@/components/Fade';
import { useFrame } from '@/components/Frame';
import { Glass } from '@/components/Glass';
import { Cover, Haze } from '@/components/Photo';
import { useSheets, type MenuItem } from '@/components/Sheets';
import { Avatar } from '@/components/Social';
import { Chip, Dock, DockText, Field, Icon, Round, Soft, T, Tap } from '@/components/ui';
import { meet } from '@/data/inbox';
import { personOf, useStore, type Msg } from '@/data/store';
import { cover, people, type Shot, type Thing } from '@/data/things';
import { buzz, clock, copyText, dayOf, manyFromGallery } from '@/lib';
import { c, font } from '@/theme';
import { useLook } from '@/theme/look';

import { useChatMenu } from './Chats';
import { DealCard } from './Deal';

/** Переписка. Вещь, с которой начали, приложена к первому сообщению, обмен живёт здесь же карточкой. */
export function Chat({ who, about }: { who: string; about?: string }) {
  const look = useLook();
  const { w, h, top, bottom } = useFrame();
  const store = useStore();
  const still = useReducedMotion();
  const { menu, pick } = useSheets();
  const more = useChatMenu();
  const p = people[who];
  const chat = store.chats[who];
  const [text, setText] = useState('');
  const [re, setRe] = useState<Msg | undefined>(undefined);
  const [keys, setKeys] = useState(0);
  const [low, setLow] = useState(78);
  // Новые на момент входа: черта «Новые» стоит, пока не выйдешь.
  const [since] = useState(() => (chat?.unread ? chat.msgs[chat.msgs.length - chat.unread]?.id : undefined));
  const [entered] = useState(() => Date.now());
  const list = useRef<ScrollView>(null);
  const all = chat?.msgs ?? [];
  const named = (id?: string) => store.things.find((t) => t.id === id);
  const thing = all.some((m) => m.thing === about) ? undefined : named(about);
  const busy = store.typing.includes(who);
  const banned = store.blocked.includes(who);
  const deal = store.deals.find((d) => d.who === who && d.state === 'yes');
  const last = all[all.length - 1];
  // Подсказки нужны, только когда с той стороны спросили.
  const hints = !!deal && last?.by === who && last.text.endsWith('?') && !text && !re && !chat?.request && !banned;
  const theirs = store.others.filter((t) => t.owner === who && t.open && !store.bidOn(t.id));
  const { readChat } = store;
  const unread = chat?.unread ?? 0;
  useEffect(() => { if (unread && !chat?.request) readChat(who); }, [readChat, who, unread, chat?.request]);
  // Плашка выросла (ответ, вещь, подсказки): последнее сообщение остаётся на виду.
  useEffect(() => {
    const t = setTimeout(() => list.current?.scrollToEnd({ animated: false }), 30);
    return () => clearTimeout(t);
  }, [low, hints]);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const a = Keyboard.addListener('keyboardWillShow', (e) => setKeys(e.endCoordinates.height));
    const b = Keyboard.addListener('keyboardWillHide', () => setKeys(0));
    return () => { a.remove(); b.remove(); };
  }, []);

  const send = () => {
    if (!text.trim()) return;
    store.write(who, { text: text.trim(), thing: thing?.id, re: re?.id });
    setText('');
    setRe(undefined);
  };
  const attach = () => {
    const items: MenuItem[] = [{ text: 'Фото или видео', icon: 'image', go: async () => { const shots = await manyFromGallery(10); if (shots.length) store.write(who, { shots }); } }];
    if (store.mine.length) items.push({ text: 'Моя вещь', icon: 'grid', go: () => pick('Какую показать', store.mine, (id) => store.write(who, { thing: id })) });
    if (theirs.length) items.push({ text: 'Предложить обмен', icon: 'swap', go: () => pick(`Что взять у ${p.of}`, theirs, (id) => router.push({ pathname: '/t/[id]', params: { id, swap: '1' } })) });
    menu('Добавить', items);
  };
  const hold = (m: Msg) => {
    buzz();
    const items: MenuItem[] = [{ text: 'Ответить', icon: 'reply', go: () => setRe(m) }];
    if (m.text) items.push({ text: 'Скопировать', icon: 'copy', go: async () => { if (await copyText(m.text)) store.say('Скопировано'); } });
    if (m.by === 'me') items.push({ text: 'Удалить', icon: 'trash', go: () => store.dropMsg(who, m.id) });
    menu(m.text || 'Сообщение', items);
  };
  const back = thing ?? named([...all].reverse().find((m) => m.thing)?.thing) ?? named(deal?.theirs) ?? named(p.fav);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/chats'));

  return (
    <View style={{ width: w, height: h, backgroundColor: look.back, overflow: 'hidden' }}>
      {back && <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: h * 0.5 }}><Haze shot={cover(back)} /><Fade color={look.back} to="bottom" stops={[[0.3, 0], [1, 96]]} style={{ top: 0, bottom: 0 }} /></View>}
      <ScrollView ref={list} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })} contentContainerStyle={{ minHeight: h, justifyContent: 'flex-end', gap: 4, paddingHorizontal: 12, paddingTop: top + 84, paddingBottom: (keys ? keys + 10 : bottom) + low + (hints ? 66 : 14) }}>
        {!all.length && (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
            <Avatar who={who} size={92} />
            <T color={look.quiet} style={{ textAlign: 'center', fontSize: 16, lineHeight: 23 }}>{who === 'thingo' ? 'Мы всё читаем' : `Начни с вещи ${p.of}`}</T>
          </View>
        )}
        {all.map((m, k) => {
          const day = dayOf(m.at);
          const prev = all[k - 1];
          const fresh = !prev || dayOf(prev.at) !== day;
          // Подряд от одного человека: один блок, время только у последнего.
          const next = all[k + 1];
          const tail = !next || next.by !== m.by || next.sys || next.at - m.at > 600000 || dayOf(next.at) !== day;
          return (
            <View key={m.id} style={{ gap: 4, paddingTop: !fresh && prev && (prev.by !== m.by || m.at - prev.at > 600000) ? 8 : 0 }}>
              {fresh && <T kind="note" color={look.quiet} style={{ textAlign: 'center', fontFamily: font.medium, paddingTop: k ? 18 : 0, paddingBottom: 8 }}>{day}</T>}
              {m.id === since && <NewLine />}
              {m.sys ? (
                <View style={{ alignItems: 'center', paddingVertical: 10 }}><View style={{ maxWidth: 280, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: look.faint }}><T kind="note" color={look.soft} style={{ textAlign: 'center' }}>{m.text}</T></View></View>
              ) : (
                <Animated.View entering={FadeInDown.duration(still ? 0 : 200)} style={{ alignSelf: m.by === 'me' ? 'flex-end' : 'flex-start', maxWidth: '84%', gap: 4, alignItems: m.by === 'me' ? 'flex-end' : 'flex-start' }}>
                  <Message m={m} thing={named(m.thing)} quoted={all.find((x) => x.id === m.re)} who={who} deal={store.deals.find((d) => d.id === m.deal)} onHold={() => hold(m)} />
                  {tail && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8 }}>
                      <T kind="note" color={look.quiet}>{clock(m.at)}</T>
                      {m.by === 'me' && <Icon name={all.slice(k).some((x) => x.by === who) || entered - m.at > 3600000 ? 'ticks' : 'tick'} size={16} color={look.quiet} />}
                    </View>
                  )}
                </Animated.View>
              )}
            </View>
          );
        })}
        {busy && <Typing name={p.name} />}
      </ScrollView>

      <Fade color={look.back} to="bottom" stops={[[0.94, 0], [0.8, 52], [0, 100]]} style={{ top: 0, height: top + 92, zIndex: 3 }} />
      <Round label="Назад" onPress={leave}><Icon name="back" /></Round>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 68, right: 68, top, zIndex: 4, alignItems: 'center' }}>
        <Tap label={who === 'thingo' ? 'Команда THINGO' : `Профиль ${p.of}`} disabled={who === 'thingo'} onPress={() => router.push({ pathname: '/u/[who]', params: { who } })}>
          <Glass tone={look.tone} radius={24} style={{ height: 48, paddingLeft: 6, paddingRight: 18, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Avatar who={who} size={36} />
            <View>
              <T lines={1} style={{ fontFamily: font.medium, fontSize: 16, lineHeight: 19 }}>{p.name}</T>
              {(busy || who === 'thingo' || chat?.muted) && <T kind="note" color={look.quiet} style={{ lineHeight: 15 }}>{busy ? 'печатает' : who === 'thingo' ? 'команда' : 'без звука'}</T>}
            </View>
          </Glass>
        </Tap>
      </View>
      {(chat || banned) && <Round side="right" label="Ещё" onPress={() => more(who, leave)}><Icon name="more" /></Round>}

      {banned ? (
        <Dock>
          <DockText title={`${p.name} в чёрном списке`} note="Писать друг другу нельзя" />
          <Soft text="Вернуть" label="Разблокировать" onPress={() => store.block(who)} />
        </Dock>
      ) : chat?.request ? (
        <Dock column onTall={setLow}>
          <DockText title={`Ответить ${p.she ? 'ей' : 'ему'}?`} note="Примешь, и переписка ляжет в общий список" />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Big text="Принять" main onPress={() => { store.accept(who); store.say('Теперь можно говорить'); }} /></View>
            <View style={{ flex: 1 }}><Big text="Удалить" onPress={() => { leave(); store.dropChat(who); store.say('Удалено'); }} /></View>
            <Soft icon="block" label="Заблокировать" onPress={() => { leave(); store.block(who); store.say('Больше не побеспокоит'); }} />
          </View>
        </Dock>
      ) : (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: 0, zIndex: 4 }}>
          {hints && (
            <Animated.View entering={FadeIn.duration(200)} style={{ position: 'absolute', left: 0, right: 0, bottom: (keys ? keys + 10 : bottom) + low + 8 }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingHorizontal: 12 }}>
                {meet.map((q) => <Chip key={q} text={q} on={false} onPress={() => store.write(who, { text: q })} />)}
              </ScrollView>
            </Animated.View>
          )}
          <Dock column onTall={setLow}>
            {thing && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 4 }}>
                <Cover shot={cover(thing)} w={60} h={72} radius={16} alt={thing.name} />
                <View style={{ flex: 1, gap: 2 }}>
                  <T kind="note" color={look.quiet}>Про вещь</T>
                  <T lines={2} style={{ fontFamily: font.medium, fontSize: 16, lineHeight: 21 }}>{thing.name}</T>
                </View>
              </View>
            )}
            {re && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 8 }}>
                <View style={{ width: 2, alignSelf: 'stretch', borderRadius: 1, backgroundColor: look.ink }} />
                <View style={{ flex: 1, gap: 1 }}>
                  <T kind="note" style={{ fontFamily: font.medium }}>{re.by === 'me' ? 'Ты' : p.name}</T>
                  <T kind="note" lines={1} color={look.quiet}>{re.text || 'Вложение'}</T>
                </View>
                <Tap label="Не отвечать на это" onPress={() => setRe(undefined)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={20} /></Tap>
              </View>
            )}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Tap label="Добавить фото или вещь" onPress={attach} style={{ width: 44, height: 52, alignItems: 'center', justifyContent: 'center' }}><Icon name="add" /></Tap>
              <Field label="Сообщение" value={text} onChangeText={setText} maxLength={400} returnKeyType="send" onSubmitEditing={send} />
              <Tap label="Отправить" onPress={send} style={{ marginLeft: 2, width: 52, height: 52, borderRadius: 26, backgroundColor: c.lime, alignItems: 'center', justifyContent: 'center', opacity: text.trim() ? 1 : 0.5 }}><Icon name="send" color={c.ink} size={22} /></Tap>
            </View>
          </Dock>
        </View>
      )}
    </View>
  );
}

function Big({ text, main, onPress }: { text: string; main?: boolean; onPress: () => void }) {
  const look = useLook();
  return <Tap label={text} onPress={onPress} style={{ height: 52, borderRadius: 26, backgroundColor: main ? look.ink : look.light ? look.press : 'rgba(255,255,255,.16)', alignItems: 'center', justifyContent: 'center' }}><T kind="button" color={main ? look.onInk : look.ink}>{text}</T></Tap>;
}

/** Одно сообщение: вложения сверху, слова под ними. */
function Message({ m, thing, quoted, who, deal, onHold }: { m: Msg; thing?: Thing; quoted?: Msg; who: string; deal?: Parameters<typeof DealCard>[0]['deal']; onHold: () => void }) {
  const look = useLook();
  const mine = m.by === 'me';
  const ink = mine ? look.onInk : look.ink;
  return (
    <>
      {deal && <DealCard deal={deal} />}
      {thing && <Attached thing={thing} />}
      {m.shots && <Shots shots={m.shots} onHold={onHold} />}
      {!!m.text && (
        <Pressable aria-label={`${mine ? 'Ты' : personOf(who).name}: ${m.text}`} delayLongPress={350} onLongPress={onHold} style={{ borderRadius: 22, paddingHorizontal: 16, paddingVertical: 11, gap: 6, backgroundColor: mine ? look.ink : look.bubble }}>
          {quoted && (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ width: 2, borderRadius: 1, backgroundColor: ink, opacity: 0.5 }} />
              <View style={{ flexShrink: 1 }}>
                <T kind="note" color={ink} style={{ fontFamily: font.medium }}>{quoted.by === 'me' ? 'Ты' : personOf(who).name}</T>
                <T kind="note" lines={1} color={mine ? look.onInkQuiet : look.quiet}>{quoted.text || 'Вложение'}</T>
              </View>
            </View>
          )}
          <T color={ink} style={{ fontSize: 16, lineHeight: 22 }}>{m.text}</T>
        </Pressable>
      )}
    </>
  );
}

function Shots({ shots, onHold }: { shots: Shot[]; onHold: () => void }) {
  const one = shots.length === 1;
  return (
    <Pressable aria-label={one ? 'Фото' : `Фото, ${shots.length}`} delayLongPress={350} onLongPress={onHold} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, maxWidth: 264, justifyContent: 'flex-end' }}>
      {shots.map((s, k) => <Cover key={k} shot={s} w={one ? 220 : 130} h={one ? Math.round(Math.min(280, (220 * s.h) / s.w)) : 150} radius={22} />)}
    </Pressable>
  );
}

function Attached({ thing }: { thing: Thing }) {
  const light = thing.tone === 'light';
  return (
    <Tap label={`Открыть: ${thing.name}`} onPress={() => router.push({ pathname: '/t/[id]', params: { id: thing.id } })} style={{ borderRadius: 22, overflow: 'hidden' }}>
      <Cover shot={cover(thing)} w={208} h={232} radius={22} alt={thing.name} />
      <Fade color={light ? cover(thing).bg : c.back} stops={[[0.9, 0], [0, 100]]} style={{ bottom: 0, height: 110 }} />
      <View style={{ position: 'absolute', left: 14, right: 14, bottom: 12 }}><T lines={2} color={light ? c.ink : c.paper} style={{ fontFamily: font.medium, fontSize: 16, lineHeight: 20 }}>{thing.name}</T></View>
    </Tap>
  );
}

function NewLine() {
  const look = useLook();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 8, paddingVertical: 10 }}>
      <View style={{ flex: 1, height: 1, backgroundColor: look.line }} />
      <T kind="note" color={look.quiet} style={{ fontFamily: font.medium }}>Новые</T>
      <View style={{ flex: 1, height: 1, backgroundColor: look.line }} />
    </View>
  );
}

/** Три точки, пока с той стороны пишут. */
function Typing({ name }: { name: string }) {
  const look = useLook();
  const still = useReducedMotion();
  return (
    <View role="status" aria-label={`${name} печатает`} style={{ alignSelf: 'flex-start', marginTop: 8, height: 44, borderRadius: 22, paddingHorizontal: 18, backgroundColor: look.bubble, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      {[0, 1, 2].map((k) => <Animated.View key={k} style={[{ width: 7, height: 7, borderRadius: 4, backgroundColor: look.quiet }, !still && { animationName: { from: { opacity: 0.3 }, '50%': { opacity: 1 }, to: { opacity: 0.3 } }, animationDuration: 1000, animationDelay: k * 160, animationIterationCount: 'infinite' }]} />)}
    </View>
  );
}
