import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { guessCat } from '@/data/search';
import { useStore } from '@/data/store';
import { cover, sample as leica, type Cat, type Shot, type Thing } from '@/data/things';
import { sampleTwo } from '@/data/mark';
import { fromCamera, manyFromGallery, shareThing } from '@/lib';

import { CatPick, Form, Visible } from './Edit';
import { toTab } from './go';
import { Pic } from './Pic';
import { useB } from './state';
import { face, PAD, r, usePaint } from './theme';
import { Bar, Btn, Chip, Empty, Field, Icon, Rays, Row, Strip, T, Tap, WordWow } from './ui';

const thisYear = new Date().getFullYear();
/** Короткая подпись остаётся подписью, длинный рассказ делится на заголовок и текст. */
const asStory = (s: string) => {
  const t = s.trim();
  if (t.length < 60) return { title: t };
  const cut = t.search(/[.!?\n]/);
  return cut > 0 && cut < 70 ? { title: t.slice(0, cut), text: t.slice(cut + 1).trim() } : { title: '', text: t };
};

/** Снимки: камера, галерея и то, что уже выбрали. Первый станет обложкой. */
function Shots({ shots, onChange, sample, onSample }: { shots: Shot[]; onChange: (s: Shot[]) => void; sample?: Thing; onSample?: () => void }) {
  const b = usePaint();
  const { w } = useFrame();
  const snap = async () => { const s = await fromCamera(); if (s) onChange([...shots, s]); };
  const many = async () => { const s = await manyFromGallery(10 - shots.length); if (s.length) onChange([...shots, ...s]); };
  if (!shots.length) return (
    <View style={{ paddingHorizontal: PAD, gap: 10 }}>
      <View style={{ height: Math.round(w * 0.46), borderRadius: r.l, borderWidth: 1.5, borderStyle: 'dashed', borderColor: b.line, backgroundColor: b.up, flexDirection: 'row' }}>
        <Tap label="Снять" onPress={snap} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }}><Icon name="camera" size={34} /><T kind="strong">Снять</T></Tap>
        <View style={{ width: 1, backgroundColor: b.line, marginVertical: 24 }} />
        <Tap label="Выбрать из галереи" onPress={many} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }}><Icon name="image" size={34} /><T kind="strong">Из галереи</T></Tap>
      </View>
      {sample && <Tap label={`Взять пример: ${sample.name}`} onPress={onSample} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 }}><Pic shot={cover(sample)} still radius={r.s} style={{ width: 40, height: 40 }} /><T kind="small" color={b.soft} style={{ flex: 1 }}>Нечего снять прямо сейчас? Возьми пример</T><Icon name="chevron" size={18} color={b.quiet} /></Tap>}
    </View>
  );
  return (
    <Strip gap={10}>
      {shots.map((s, k) => (
        <View key={k}>
          <Pic shot={s} still style={{ width: 132, height: 164 }} />
          {k === 0 && <View style={{ position: 'absolute', left: 8, bottom: 8, borderRadius: r.s, backgroundColor: b.bg, paddingHorizontal: 8, height: 26, justifyContent: 'center' }}><T kind="tag">Обложка</T></View>}
          <View style={{ position: 'absolute', right: 2, top: 2 }}><Tap label={`Убрать снимок ${k + 1}`} onPress={() => onChange(shots.filter((_, x) => x !== k))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 28, height: 28, borderRadius: r.s, backgroundColor: b.bg, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} /></View></Tap></View>
        </View>
      ))}
      {shots.length < 10 && <Tap label="Ещё снимки" onPress={many} style={{ width: 88, height: 164, borderRadius: r.m, borderWidth: 1.5, borderStyle: 'dashed', borderColor: b.line, alignItems: 'center', justifyContent: 'center' }}><Icon name="add" size={26} /></Tap>}
    </Strip>
  );
}

/** Новая вещь. Обязательны снимок и название, остальное по желанию и на том же экране. */
export function Add() {
  const b = usePaint();
  const store = useStore();
  const { need, colsOf, toggleIn } = useB();
  const sample = [store.account === 'new' ? leica : sampleTwo].find((t) => !store.things.some((x) => x.id === t.id && x.owner === 'me'));
  const [used, setUsed] = useState(false);
  const [shots, setShots] = useState<Shot[]>([]);
  const [name, setName] = useState('');
  const [cat, setCat] = useState<Cat | null>(null);
  const [words, setWords] = useState('');
  const [col, setCol] = useState('');
  const [secret, setSecret] = useState(false);
  const own = store.telegram ? colsOf('me') : [];
  const kind = cat ?? guessCat(name);
  const ready = shots.length > 0 && !!name.trim();
  const publish = () => need('Вещь появится в твоём профиле. Всё, что ты заполнил, на месте', () => {
    const t = store.add({ name, cat: kind, sample: used ? sample : undefined }, { ...asStory(words), shots });
    if (secret) store.change(t.id, { secret });
    if (col) toggleIn(col, t.id);
    router.replace({ pathname: '/b/added/[id]', params: { id: t.id } });
  });
  return (
    <Form title="Новая вещь" yes="Опубликовать" ready={ready} onYes={publish}>
      <Shots shots={shots} onChange={(s) => { setShots(s); if (!s.length) setUsed(false); }} sample={sample} onSample={() => { if (!sample) return; setShots(sample.stories.flatMap((s) => s.shots)); setName(sample.name); setCat(sample.cat); setUsed(true); }} />
      <View style={{ paddingHorizontal: PAD }}><Field label="Что это" value={name} onChangeText={setName} placeholder="Как ты её называешь" maxLength={60} /></View>
      {(shots.length > 0 || !!name) && (
        <>
          <CatPick at={kind} onPick={setCat} />
          <View style={{ paddingHorizontal: PAD }}><Field label="Подпись или история" hint="необязательно" many value={words} onChangeText={setWords} placeholder="Хватит пары слов. Продолжить можно в любой день" maxLength={600} /></View>
          {own.length > 0 && <View style={{ gap: 9 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: PAD }}><T kind="strong">Коллекция</T><T kind="small" color={b.quiet}>необязательно</T></View><Strip>{own.map((c) => <Chip key={c.id} icon="stack" text={c.name} on={col === c.id} onPress={() => setCol(col === c.id ? '' : c.id)} />)}</Strip></View>}
          <Visible secret={secret} onPick={setSecret} />
        </>
      )}
      {!shots.length && !name && store.mine.length > 0 && (
        <View style={{ paddingHorizontal: PAD }}>
          <T kind="strong" style={{ paddingBottom: 4 }}>Или продолжи историю вещи, которая уже есть</T>
          {store.mine.slice(0, 5).map((t, k, l) => <Row key={t.id} left={<Pic shot={cover(t)} still radius={r.s} style={{ width: 44, height: 44 }} />} title={t.name} go last={k === l.length - 1} onPress={() => router.replace({ pathname: '/b/tell/[id]', params: { id: t.id } })} />)}
        </View>
      )}
    </Form>
  );
}

/** Ещё одна глава у вещи, которая уже есть. Новой вещи не появляется. */
export function Tell() {
  const b = usePaint();
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const t = store.mine.find((x) => x.id === id);
  const [shots, setShots] = useState<Shot[]>([]);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [year, setYear] = useState(thisYear);
  if (!t) return <Redirect href="/b/me" />;
  const years = Array.from({ length: 12 }, (_, k) => thisYear - k);
  return (
    <Form title="Продолжение истории" yes="Добавить" ready={!!title.trim()} onYes={() => { store.tell(t.id, { title, text, shots, year }); store.say('История продолжена'); router.dismissTo({ pathname: '/b/t/[id]', params: { id: t.id } }); }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: PAD }}><Pic shot={cover(t)} still radius={r.s} style={{ width: 52, height: 52 }} /><View style={{ flex: 1 }}><T kind="sub" lines={1}>{t.name}</T><T kind="small" color={b.quiet}>Вещь останется той же, у неё станет на одну историю больше</T></View></View>
      <View style={{ paddingHorizontal: PAD }}><Field label="Что случилось" value={title} onChangeText={setTitle} placeholder="Например, «Починил подошву»" maxLength={80} /></View>
      <View style={{ paddingHorizontal: PAD }}><Field label="Подробности" hint="необязательно" many value={text} onChangeText={setText} maxLength={600} /></View>
      <View style={{ gap: 9 }}><T kind="strong" style={{ paddingHorizontal: PAD }}>Когда это было</T><Strip>{years.map((y) => <Chip key={y} text={y === thisYear ? 'Сейчас' : String(y)} on={y === year} onPress={() => setYear(y)} />)}</Strip></View>
      <View style={{ gap: 9 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: PAD }}><T kind="strong">Снимки</T><T kind="small" color={b.quiet}>необязательно</T></View><Shots shots={shots} onChange={setShots} /></View>
    </Form>
  );
}

/** «Вещь добавлена»: единственный экран, где знак радуется. */
export function Added() {
  const b = usePaint();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { h, bottom } = useFrame();
  const store = useStore();
  const t = store.mine.find((x) => x.id === id);
  if (!t) return <Empty title="Вещи нет" text="Похоже, её уже убрали" button="На главную" onPress={() => toTab('/b')} />;
  const open = () => { toTab('/b/me'); router.push({ pathname: '/b/t/[id]', params: { id: t.id } }); };
  return (
    <View style={{ flex: 1, backgroundColor: b.bg }}>
      <Bar plain close onBack={() => toTab('/b')} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 14 }}>
        <WordWow width={h < 700 ? 132 : 172} />
        <T kind="title" head style={{ textAlign: 'center' }}>Вещь добавлена</T>
        <Rays />
        <Tap label={`Посмотреть: ${t.name}`} onPress={open} style={{ borderRadius: r.m, backgroundColor: b.up, overflow: 'hidden', width: 200 }}>
          <Pic shot={cover(t)} still radius={0} style={{ width: 200, height: h < 700 ? 150 : 210 }} />
          <View style={{ padding: 12, gap: 2 }}><T kind="strong" style={{ fontFamily: face.bold }} lines={2}>{t.name}</T><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name={t.secret ? 'lock' : 'globe'} size={15} color={b.quiet} /><T kind="small" color={b.quiet}>{t.secret ? 'Видишь только ты' : 'Видят все'}</T></View></View>
        </Tap>
        <Rays flip />
      </ScrollView>
      <View style={{ paddingHorizontal: PAD, paddingBottom: bottom, gap: 8 }}>
        <Btn kind="main" text="Посмотреть вещь" onPress={open} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn grow text="Добавить ещё" onPress={() => router.replace('/b/add')} />
          <Btn grow icon="share" text="Поделиться" onPress={async () => { if (await shareThing(t.id, t.stories[0].title, t.name)) store.say('Ссылка скопирована'); }} />
        </View>
      </View>
    </View>
  );
}

