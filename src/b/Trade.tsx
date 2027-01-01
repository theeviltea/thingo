import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { ownerOf, personOf, useStore } from '@/data/store';
import { cover, whom, type Thing } from '@/data/things';
import { plural } from '@/lib';

import { toPerson, toThing } from './cards';
import { Form } from './Edit';
import { goBack, toTab } from './go';
import { Nav } from './Nav';
import { Avatar, Pic } from './Pic';
import { useB, type Stage, type Trade } from './state';
import { face, GAP, PAD, r, usePaint } from './theme';
import { Bar, Btn, Empty, Field, Icon, Rays, T, Tap } from './ui';

/** Сколько ждём ответа на предложение. Срок проверяем, это не решение. */
const WAIT = 72 * 3600000;
const leftOf = (at?: number, now = 0) => {
  if (!at) return '';
  const h = Math.max(1, Math.round((at + WAIT - now) / 3600000));
  return h > 24 ? `${Math.round(h / 24)} ${plural(Math.round(h / 24), 'день', 'дня', 'дней')}` : `${h} ${plural(h, 'час', 'часа', 'часов')}`;
};

/** Состояние одной фразой. Согласие и завершение названы по-разному. */
export const stageText = (t: Trade): string => {
  const p = personOf(t.who);
  const map: Record<Stage, string> = {
    asked: 'Ждёт твоего ответа',
    sent: `Ждём ответа ${p.of}`,
    agreed: 'Договорились, осталось передать',
    half: `Ты передал. Ждём ${whom(p)}`,
    done: 'Обмен завершён',
    no: 'Отказ',
    off: 'Отменено',
    late: 'Срок ответа вышел',
  };
  return map[t.stage];
};
const hot = (s: Stage) => s === 'asked' || s === 'agreed';
const over = (s: Stage) => s === 'no' || s === 'off' || s === 'late';

const pairOf = (t: Trade, things: Thing[]) => ({ give: things.find((x) => x.id === t.mine), take: things.find((x) => x.id === t.theirs) });

/** Обмен строкой: что отдаёшь, что получаешь, с кем и на каком шаге. */
export function TradeLine({ t, bare, small }: { t: Trade; /** Внутри переписки: с кем, уже понятно. */ bare?: boolean; /** В пузыре сообщения: без стрелки и длинных слов. */ small?: boolean }) {
  const b = usePaint();
  const { things } = useStore();
  const { give, take } = pairOf(t, things);
  if (!give || !take) return null;
  const p = personOf(t.who);
  const text = stageText(t);
  const done = t.stage === 'done';
  const line = (word: string, name: string) => <T kind="strong" lines={1}>{!small && <T kind="small" color={b.quiet}>{word} </T>}{name}</T>;
  return (
    <Tap label={`Обмен: ${personOf(t.who).name}. ${stageText(t)}`} onPress={() => router.push({ pathname: '/b/trade/[id]', params: { id: t.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: bare ? 12 : PAD, paddingVertical: 12, borderBottomWidth: bare ? 0 : 1, borderColor: b.line }}>
      <View style={{ flexDirection: 'row', gap: 3, opacity: over(t.stage) ? 0.5 : 1 }}><Pic shot={cover(give)} still radius={r.s} style={{ width: 46, height: 60 }} /><Pic shot={cover(take)} still radius={r.s} style={{ width: 46, height: 60 }} /></View>
      <View style={{ flex: 1, gap: 2 }}>
        {line(done ? 'Отдал' : 'Отдаёшь', give.name)}
        {line(done ? 'Получил' : 'Получаешь', take.name)}
        <T kind="small" color={hot(t.stage) ? b.hot : b.soft} style={{ fontFamily: face.medium }} lines={2}>{bare || t.stage === 'sent' ? text : `${p.name}. ${text}`}</T>
      </View>
      {!small && <Icon name="chevron" size={20} color={b.quiet} />}
    </Tap>
  );
}

const steps = ['Предложение', 'Согласие', 'Передача', 'Готово'];
const stepOf: Record<Stage, number> = { asked: 1, sent: 1, agreed: 2, half: 2, done: 4, no: 1, off: 1, late: 1 };

/** Обмен отдельной страницей. Переписка на неё ссылается, но не заменяет. */
export function TradePage() {
  const b = usePaint();
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const { trade, handOver, open } = useB();
  const [now] = useState(() => Date.now());
  const t = trade(id);
  if (!t) return <Redirect href="/b/chats" />;
  const { give, take } = pairOf(t, store.things);
  const p = personOf(t.who);
  const at = stepOf[t.stage];
  const note: Record<Stage, string> = {
    asked: `${p.name} ждёт ответа. ${t.at ? `Осталось ${leftOf(t.at, now)}, потом предложение закроется само` : ''}`,
    sent: `${p.name} ${p.she ? 'увидела' : 'увидит'} предложение в чатах. ${t.at ? `Если не ответит за ${leftOf(t.at, now)}, оно закроется само` : ''}`.replace('увидела', 'увидит'),
    agreed: 'Вы оба согласны, но вещи пока у своих хозяев. Встретьтесь, передайте и отметьте это здесь, каждый за себя',
    half: `Ты отметил, что передал вещь. Обмен завершится, когда ${p.name} подтвердит то же самое`,
    done: 'Обе стороны подтвердили. Вещи сменили хозяев вместе со своими историями',
    no: 'Вещи остались у своих хозяев',
    off: 'Предложение отменили. Вещи остались у своих хозяев',
    late: 'На предложение не ответили вовремя, и оно закрылось. Вещи остались у своих хозяев',
  };
  const side = (title: string, x?: Thing) => x && (
    <Tap label={`${title}: ${x.name}`} onPress={toThing(x.id)} style={{ flex: 1, borderRadius: r.m, backgroundColor: b.up, overflow: 'hidden' }}>
      <View style={{ padding: 12, paddingBottom: 10 }}><T kind="strong">{title}</T></View>
      <Pic shot={cover(x)} still radius={0} style={{ height: 170, opacity: over(t.stage) ? 0.5 : 1 }} />
      <View style={{ padding: 12 }}><T kind="strong" style={{ fontFamily: face.bold }} lines={2}>{x.name}</T></View>
    </Tap>
  );
  const chat = <Btn grow kind="line" icon="chat" text="В переписку" onPress={() => router.push({ pathname: '/b/chat/[who]', params: { who: t.who } })} />;
  return (
    <View style={{ flex: 1, backgroundColor: b.bg }}>
      <Bar title="Обмен" onBack={goBack('/b/chats')} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: PAD, gap: 18, paddingBottom: 32 }}>
        <Tap label={`Профиль: ${p.name}`} onPress={toPerson(t.who)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}><Avatar who={t.who} size={44} /><View style={{ flex: 1 }}><T kind="strong" style={{ fontSize: 16 }}>{p.name}</T><T kind="small" color={b.quiet}>{t.from === 'me' ? 'Предложение от тебя' : 'Предложение тебе'}</T></View></Tap>
        <View>
          <View style={{ flexDirection: 'row', gap: GAP }}>{side(t.stage === 'done' ? 'Ты отдал' : 'Ты отдаёшь', give)}{side(t.stage === 'done' ? 'Ты получил' : 'Ты получаешь', take)}</View>
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 108, alignItems: 'center' }}><View style={{ width: 44, height: 44, borderRadius: r.m, backgroundColor: b.bg, borderWidth: 1, borderColor: b.line, alignItems: 'center', justifyContent: 'center' }}><Icon name={t.stage === 'done' ? 'tick' : 'swapH'} size={24} color={t.stage === 'done' ? b.hot : b.ink} /></View></View>
        </View>
        {!over(t.stage) && (
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {steps.map((s, k) => <View key={s} style={{ flex: 1, gap: 7 }}><View style={{ height: 5, borderRadius: 2, backgroundColor: k < at ? b.hot : b.line }} /><T kind="tag" color={k < at ? b.ink : b.quiet} lines={1}>{s}</T></View>)}
          </View>
        )}
        <View style={{ gap: 6 }}>
          {t.stage === 'done' && <Rays />}
          <T kind="title" head>{stageText(t)}</T>
          <T color={b.soft}>{note[t.stage]}</T>
        </View>
        {t.stage === 'asked' && <View style={{ gap: 8 }}><Btn kind="main" text="Согласиться" onPress={() => store.answer(t.id, true)} /><View style={{ flexDirection: 'row', gap: 8 }}>{chat}<Btn grow kind="line" text="Отказаться" onPress={() => store.answer(t.id, false)} /></View></View>}
        {t.stage === 'sent' && <View style={{ flexDirection: 'row', gap: 8 }}>{chat}<Btn grow kind="line" text="Отозвать" onPress={() => store.recall(t.id)} /></View>}
        {t.stage === 'agreed' && <View style={{ gap: 8 }}><Btn kind="main" text="Я передал вещь" onPress={() => open({ kind: 'sure', title: 'Вещь уже передана?', note: `После подтверждения с обеих сторон «${give?.name}» уедет вместе с историями`, yes: 'Да, передал', go: () => handOver(t.id) })} /><View style={{ flexDirection: 'row', gap: 8 }}>{chat}<Btn grow kind="line" text="Отменить" onPress={() => open({ kind: 'sure', title: 'Отменить обмен?', note: `${p.name} увидит, что договорённость отменена`, yes: 'Отменить', go: () => store.recall(t.id) })} /></View></View>}
        {(t.stage === 'half' || over(t.stage)) && <View style={{ flexDirection: 'row' }}>{chat}</View>}
        {t.stage === 'done' && take && <View style={{ flexDirection: 'row', gap: 8 }}><Btn grow text="Рассказать о вещи" onPress={() => router.push({ pathname: '/b/tell/[id]', params: { id: take.id } })} />{chat}</View>}
      </ScrollView>
      <Nav here="chats" deep />
    </View>
  );
}

/** Предложить обмен: что предлагаю, что хочу получить, пара слов. */
export function Offer() {
  const b = usePaint();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { w } = useFrame();
  const store = useStore();
  const { need } = useB();
  const [pick, setPick] = useState('');
  const [words, setWords] = useState('');
  const t = store.things.find((x) => x.id === id);
  if (!t || t.owner === 'me') return <Redirect href="/b" />;
  const p = ownerOf(t);
  const old = store.bidOn(t.id);
  const list = store.mine.filter((x) => !x.secret);
  const size = Math.floor((w - PAD * 2 - GAP) / 2);
  if (!store.telegram) return (
    <View style={{ flex: 1, backgroundColor: b.bg }}><Bar title="Обмен" close onBack={goBack()} /><View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 14 }}><T kind="title" head>Чтобы предложить вещь, её надо сначала показать</T><T color={b.soft}>Войди, и выберем, что предложить взамен «{t.name}»</T><Btn kind="main" text="Войти и выбрать" onPress={() => need(`${p.name} увидит предложение в чатах`, () => {})} /></View></View>
  );
  if (old) return <Redirect href={{ pathname: '/b/trade/[id]', params: { id: old.id } }} />;
  return (
    <Form title="Обмен" yes="Отправить предложение" ready={!!pick} onYes={() => { const mine = list.find((x) => x.id === pick); if (!mine) return; if (words.trim()) store.write(t.owner, { text: words.trim() }); store.offer(t.id, mine); store.say('Предложение отправлено'); toTab('/b/chats'); router.push({ pathname: '/b/chat/[who]', params: { who: t.owner } }); }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: PAD }}><Pic shot={cover(t)} still style={{ width: 84, height: 84 }} /><View style={{ flex: 1, gap: 2 }}><T kind="small" color={b.quiet}>Ты получишь</T><T kind="head" lines={2}>{t.name}</T><T kind="small" color={b.quiet}>Сейчас у {p.of}</T></View></View>
      <View style={{ height: 1, backgroundColor: b.line, marginHorizontal: PAD }} />
      <View style={{ gap: 12 }}>
        <View style={{ paddingHorizontal: PAD }}><T kind="title" head>Что предложишь?</T></View>
        {list.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP, paddingHorizontal: PAD }}>{list.map((x) => { const on = x.id === pick; return (
          <Tap key={x.id} role="radio" aria-checked={on} label={`Предложить: ${x.name}`} onPress={() => setPick(on ? '' : x.id)} style={{ width: size, gap: 7 }}>
            <View style={{ borderRadius: r.m + 3, borderWidth: 2.5, borderColor: on ? b.hot : 'transparent', padding: 2 }}><Pic shot={cover(x)} still style={{ height: size * 0.9 }} /><View style={{ position: 'absolute', right: 10, top: 10, width: 28, height: 28, borderRadius: r.s, backgroundColor: on ? b.lime : b.bg, borderWidth: 1.5, borderColor: on ? b.lime : b.ink, alignItems: 'center', justifyContent: 'center' }}>{on && <Icon name="tick" size={18} color={b.dark} />}</View></View>
            <T kind="strong" lines={2}>{x.name}</T>
          </Tap>); })}</View> : <Empty title="Предложить пока нечего" text="Добавь вещь, хватит снимка и названия" button="Добавить вещь" onPress={() => router.replace('/b/add')} />}
      </View>
      {list.length > 0 && <View style={{ paddingHorizontal: PAD }}><Field label="Пара слов" hint="необязательно" value={words} onChangeText={setWords} placeholder="Чем она хороша" maxLength={200} /></View>}
    </Form>
  );
}
