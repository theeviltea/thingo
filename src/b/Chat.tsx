import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Redirect, useLocalSearchParams } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { useStore } from '@/data/store';
import { cover, people } from '@/data/things';
import { clock, dayOf, fromGallery } from '@/lib';

import { toPerson, toThing } from './cards';
import { Composer } from './Composer';
import { goBack, toTab } from './go';
import { Avatar, Pic, tall } from './Pic';
import { useB } from './state';
import { face, PAD, r, usePaint } from './theme';
import { TradeLine } from './Trade';
import { Bar, Btn, Eyes, Ico, Icon, T, Tap } from './ui';

/** Переписка с человеком. Сверху вещь, о которой говорите; обмен строкой, подробности на своей странице. */
export function Chat() {
  const b = usePaint();
  const { who, thing, say } = useLocalSearchParams<{ who: string; thing?: string; say?: string }>();
  const { w, bottom } = useFrame();
  const store = useStore();
  const { trade, trades, open, look } = useB();
  const [text, setText] = useState(say ?? '');
  const list = useRef<ScrollView>(null);
  const c = store.chats[who];
  const unread = c?.unread ?? 0;
  const { readChat } = store;
  useEffect(() => { if (unread && !c?.request) readChat(who); }, [unread, who, readChat, c?.request]);
  if (!people[who] || !store.telegram) return <Redirect href="/b/chats" />;
  const p = people[who];
  const msgs = c?.msgs ?? [];
  const sent = msgs.some((m) => m.thing === thing);
  const about = store.things.find((t) => t.id === (thing ?? [...msgs].reverse().find((m) => m.thing)?.thing));
  const live = trades.find((t) => t.who === who && ['asked', 'agreed', 'half', 'sent'].includes(t.stage));
  const send = () => { const v = text.trim(); if (!v) return; store.write(who, { text: v, thing: thing && !sent ? thing : undefined }); setText(''); };
  const menu = () => open({ kind: 'menu', title: p.name, items: [
    { text: 'Открыть профиль', icon: 'user', go: toPerson(who) },
    { text: c?.muted ? 'Включить звук' : 'Без звука', icon: c?.muted ? 'bell' : 'mute', go: () => store.muteChat(who) },
    { text: 'Пожаловаться', icon: 'flag', go: () => store.say('Спасибо, посмотрим') },
    { text: 'Заблокировать', icon: 'block', go: () => { store.block(who); toTab('/b/chats'); } },
  ] });
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: b.bg }}>
      <Bar title={p.name} onBack={goBack('/b/chats')} right={<Ico name="more" label="Ещё" onPress={menu} />} />
      {live ? <View style={{ backgroundColor: b.up, borderBottomWidth: 1, borderColor: b.line }}><TradeLine t={live} bare /></View> : about && (
        <Tap label={`Вещь: ${about.name}`} onPress={toThing(about.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: PAD, paddingVertical: 10, backgroundColor: b.up, borderBottomWidth: 1, borderColor: b.line }}><Pic shot={cover(about)} still radius={r.s} style={{ width: 44, height: 44 }} /><View style={{ flex: 1 }}><T kind="small" color={b.quiet}>Говорите про вещь</T><T kind="strong" lines={1}>{about.name}</T></View><Icon name="chevron" size={20} color={b.quiet} /></Tap>
      )}
      <ScrollView ref={list} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })} contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: PAD, paddingVertical: 14, gap: 4 }}>
        {!msgs.length && <View style={{ alignItems: 'center', gap: 10, paddingVertical: 30 }}>{who === 'thingo' ? <Eyes width={64} /> : <Avatar who={who} size={72} />}<T kind="sub">{p.name}</T>{!!p.bio && <T color={b.quiet} style={{ textAlign: 'center' }}>{p.bio}</T>}</View>}
        {msgs.map((m, k) => {
          const mine = m.by === 'me';
          const prev = msgs[k - 1];
          const next = msgs[k + 1];
          const day = !prev || dayOf(prev.at) !== dayOf(m.at);
          const tail = !next || next.by !== m.by || next.at - m.at > 600000 || !!next.sys;
          const t = m.thing ? store.things.find((x) => x.id === m.thing) : undefined;
          const d = m.deal ? trade(m.deal) : undefined;
          const re = m.re ? msgs.find((x) => x.id === m.re) : undefined;
          return (
            <View key={m.id} style={{ gap: 4 }}>
              {day && <T kind="small" color={b.quiet} style={{ textAlign: 'center', paddingVertical: 10 }}>{dayOf(m.at)}</T>}
              {m.sys ? <T kind="small" color={b.quiet} style={{ textAlign: 'center', paddingVertical: 6 }}>{m.text}</T> : (
                <View style={{ alignItems: mine ? 'flex-end' : 'flex-start', gap: 4, paddingBottom: tail ? 8 : 0 }}>
                  {t && t.id !== about?.id && <Tap label={`Вещь: ${t.name}`} onPress={toThing(t.id)} style={{ width: 200, borderRadius: r.l, overflow: 'hidden', backgroundColor: b.up }}><Pic shot={cover(t)} still radius={0} style={{ height: 150 }} /><View style={{ padding: 10 }}><T kind="strong" lines={2}>{t.name}</T></View></Tap>}
                  {m.shots?.map((s, n) => <Tap key={n} label="Открыть фото" onPress={() => look(m.shots!, n)}><Pic shot={s} still radius={r.l} style={{ width: Math.min(220, w * 0.6), height: tall(s, Math.min(220, w * 0.6)) }} /></Tap>)}
                  {d && d.id !== live?.id && <View style={{ width: Math.min(310, w - 64), borderRadius: r.l, backgroundColor: b.up }}><TradeLine t={d} bare small /></View>}
                  {d && d.id === live?.id && <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', borderRadius: r.l, backgroundColor: b.up, paddingHorizontal: 14, paddingVertical: 10 }}><Icon name="swapH" size={20} /><T kind="strong">{mine ? 'Ты предложил обмен' : `${p.name} предлагает обмен`}</T></View>}
                  {!!m.text && <View style={{ maxWidth: '84%', borderRadius: r.l, backgroundColor: mine ? b.ink : b.high, paddingHorizontal: 14, paddingVertical: 10, gap: 4 }}>{re && <View style={{ borderLeftWidth: 3, borderColor: mine ? b.onInk : b.hot, paddingLeft: 8 }}><T kind="small" color={mine ? b.paperQuiet : b.soft} lines={2}>{re.text}</T></View>}<T color={mine ? b.onInk : b.ink}>{m.text}</T></View>}
                  {tail && <T kind="tag" color={b.quiet}>{clock(m.at)}</T>}
                </View>
              )}
            </View>
          );
        })}
        {store.typing.includes(who) && <T kind="small" color={b.quiet} style={{ paddingVertical: 4 }}>{p.name} печатает</T>}
      </ScrollView>
      {c?.request ? (
        <View style={{ borderTopWidth: 1, borderColor: b.line, padding: PAD, paddingBottom: bottom, gap: 12 }}>
          <View style={{ gap: 2 }}><T kind="sub">Вы пока не знакомы</T><T kind="small" color={b.quiet}>{p.name} не узнает, что ты прочитал, пока не примешь</T></View>
          <View style={{ flexDirection: 'row', gap: 8 }}><Btn grow kind="main" text="Принять" onPress={() => store.accept(who)} /><Btn grow kind="line" text="Отклонить" onPress={() => { toTab('/b/chats'); store.dropChat(who); }} /><Btn kind="line" icon="block" label="Заблокировать" onPress={() => { toTab('/b/chats'); store.block(who); }} /></View>
        </View>
      ) : (
        <>
          {thing && !sent && about && <View style={{ paddingHorizontal: PAD, paddingBottom: 8 }}><T kind="small" color={b.quiet} style={{ fontFamily: face.medium }}>К первому сообщению приложим «{about.name}»</T></View>}
          <Composer value={text} onChange={setText} onSend={send} hint="Сообщение" left={<View style={{ height: 48, justifyContent: 'center', marginLeft: -6 }}><Ico name="image" label="Отправить фото" onPress={async () => { const s = await fromGallery(); if (s) store.write(who, { shots: [s] }); }} /></View>} />
        </>
      )}
    </KeyboardAvoidingView>
  );
}
