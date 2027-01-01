import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { guessCat } from '@/data/search';
import { useStore } from '@/data/store';
import { cats, cover, type Cat, type Thing } from '@/data/things';
import { fromGallery } from '@/lib';

import { catIcon } from './data';
import { goBack, toTab } from './go';
import { Avatar, Pic } from './Pic';
import { useB } from './state';
import { GAP, PAD, r, usePaint } from './theme';
import { Bar, Btn, Chip, Field, Icon, Row, Strip, Switch, T, Tap } from './ui';

/** Экран правки: поля и одна кнопка внизу. */
export function Form({ title, yes, ready = true, onYes, children }: { title: string; yes: string; ready?: boolean; onYes: () => void; children: ReactNode }) {
  const b = usePaint();
  const { bottom } = useFrame();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: b.bg }}>
      <Bar title={title} close onBack={goBack('/b/me')} />
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingVertical: 18, gap: 22 }}>{children}</ScrollView>
      <View style={{ padding: 12, paddingHorizontal: PAD, paddingBottom: bottom, borderTopWidth: 1, borderColor: b.line, opacity: ready ? 1 : 0.5 }}><Btn kind="main" text={yes} onPress={() => ready && onYes()} /></View>
    </KeyboardAvoidingView>
  );
}

const Box = ({ children }: { children: ReactNode }) => <View style={{ paddingHorizontal: PAD }}>{children}</View>;

export function CatPick({ at, onPick }: { at: Cat; onPick: (c: Cat) => void }) {
  return (
    <View style={{ gap: 9 }}>
      <Box><T kind="strong">Категория</T></Box>
      <Strip>{[at, ...(Object.keys(cats) as Cat[]).filter((c) => c !== at)].map((c) => <Chip key={c} text={cats[c]} icon={catIcon(c)} on={c === at} onPress={() => onPick(c)} />)}</Strip>
    </View>
  );
}

/** Кто видит: два понятных варианта, выбранный назван словами. */
export function Visible({ secret, onPick, what = 'вещь', open = 'Попадёт в ленту, поиск и твой профиль' }: { secret: boolean; onPick: (v: boolean) => void; what?: string; open?: string }) {
  const b = usePaint();
  const one = (v: boolean, icon: 'globe' | 'lock', text: string) => (
    <Tap role="radio" aria-checked={secret === v} label={text} onPress={() => onPick(v)} style={{ flex: 1, minHeight: 48, borderRadius: r.m, borderWidth: 1.5, borderColor: secret === v ? b.hot : b.line, backgroundColor: b.up, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Icon name={icon} size={20} color={secret === v ? b.hot : b.ink} /><T kind="strong">{text}</T></Tap>
  );
  return (
    <Box><View role="radiogroup" aria-label="Кто видит" style={{ gap: 9 }}>
      <T kind="strong">Кто видит</T>
      <View style={{ flexDirection: 'row', gap: 8 }}>{one(false, 'globe', 'Все')}{one(true, 'lock', 'Только я')}</View>
      <T kind="small" color={b.quiet}>{secret ? `Эту ${what} не увидит никто, кроме тебя: ни в ленте, ни в поиске` : open}</T>
    </View></Box>
  );
}

/** Сетка своих вещей, из которой выбирают. Номер показывает порядок. */
function Choose({ list, at, onPick, order }: { list: Thing[]; at: string[]; onPick: (id: string) => void; order?: boolean }) {
  const b = usePaint();
  const { w } = useFrame();
  const size = Math.floor((w - PAD * 2 - GAP * 2) / 3);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP, paddingHorizontal: PAD }}>
      {list.map((t) => {
        const k = at.indexOf(t.id);
        return (
          <Tap key={t.id} role="checkbox" aria-checked={k >= 0} label={t.name} onPress={() => onPick(t.id)} style={{ width: size, gap: 6 }}>
            <View style={{ borderRadius: r.m + 3, borderWidth: 2, padding: 2, borderColor: k >= 0 ? b.hot : 'transparent' }}><Pic shot={cover(t)} still style={{ height: size }} />{k >= 0 && <View style={{ position: 'absolute', right: 8, top: 8, minWidth: 26, height: 26, borderRadius: r.s, backgroundColor: b.lime, alignItems: 'center', justifyContent: 'center' }}>{order ? <T kind="strong" color={b.dark}>{k + 1}</T> : <Icon name="tick" size={18} color={b.dark} />}</View>}</View>
            <T kind="small" lines={2}>{t.name}</T>
          </Tap>
        );
      })}
    </View>
  );
}

export function Pins() {
  const b = usePaint();
  const store = useStore();
  const { pinsOf, setPins } = useB();
  const [at, setAt] = useState(() => pinsOf('me').map((t) => t.id));
  const pick = (id: string) => (at.includes(id) ? setAt(at.filter((x) => x !== id)) : at.length < 4 ? setAt([...at, id]) : store.say('Помещается четыре. Сними одну, и поместится эта'));
  return (
    <Form title="Закреплённые" yes="Готово" onYes={() => { setPins(at); goBack('/b/me')(); }}>
      <Box><T color={b.soft}>Первая станет главной, ещё до трёх встанут рядом. Можно оставить одну или ни одной</T></Box>
      <Choose list={store.mine} at={at} onPick={pick} order />
    </Form>
  );
}

export function EditCol() {
  const { id, thing } = useLocalSearchParams<{ id?: string; thing?: string }>();
  const store = useStore();
  const { cols, saveCol, dropCol, open } = useB();
  const old = cols.find((c) => c.id === id && c.owner === 'me');
  const [name, setName] = useState(old?.name ?? '');
  const [text, setText] = useState(old?.text ?? '');
  const [secret, setSecret] = useState(!!old?.secret);
  const [at, setAt] = useState<string[]>(old?.things ?? (thing ? [thing] : []));
  const save = () => { const key = saveCol({ id: old?.id, name: name.trim(), text: text.trim() || undefined, things: at, secret }); store.say(old ? 'Сохранено' : 'Коллекция готова'); if (old) goBack('/b/me')(); else router.replace({ pathname: '/b/k/[id]', params: { id: key } }); };
  return (
    <Form title={old ? 'Коллекция' : 'Новая коллекция'} yes={old ? 'Сохранить' : 'Создать'} ready={!!name.trim()} onYes={save}>
      <Box><Field label="Название" value={name} onChangeText={setName} placeholder="Например, «Достались от деда»" maxLength={40} /></Box>
      <Box><Field label="Что их связывает" hint="необязательно" value={text} onChangeText={setText} maxLength={90} /></Box>
      <View style={{ gap: 10 }}><Box><T kind="strong">Вещи</T></Box><Choose list={store.mine} at={at} onPick={(x) => setAt(at.includes(x) ? at.filter((y) => y !== x) : [...at, x])} /></View>
      <Visible secret={secret} onPick={setSecret} what="коллекцию" />
      {old && <Box><Btn kind="line" icon="trash" text="Удалить коллекцию" onPress={() => open({ kind: 'sure', title: 'Удалить коллекцию?', note: 'Вещи останутся на месте, пропадёт только подборка', yes: 'Удалить', go: () => { dropCol(old.id); toTab('/b/me'); } })} /></Box>}
    </Form>
  );
}

export function EditWish() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const store = useStore();
  const { wishesOf, saveWish, dropWish } = useB();
  const old = wishesOf('me').find((x) => x.id === id);
  const [name, setName] = useState(old?.name ?? '');
  const [text, setText] = useState(old?.text ?? '');
  const [cat, setCat] = useState<Cat | null>(old?.cat ?? null);
  const [secret, setSecret] = useState(!!old?.secret);
  const back = goBack('/b/me');
  return (
    <Form title="Ищу" yes={old ? 'Сохранить' : 'Добавить'} ready={!!name.trim()} onYes={() => { saveWish({ id: old?.id, name: name.trim(), text: text.trim() || undefined, cat: cat ?? guessCat(name), secret }); store.say('Сохранено'); back(); }}>
      <Box><Field label="Что ищешь" value={name} onChangeText={setName} placeholder="Например, проигрыватель" maxLength={60} /></Box>
      <Box><Field label="Подробности" hint="необязательно" value={text} onChangeText={setText} maxLength={90} /></Box>
      <CatPick at={cat ?? guessCat(name)} onPick={setCat} />
      <Visible secret={secret} onPick={setSecret} what="запись" open="Увидят те, кто зайдёт в твой профиль. Вдруг у кого-то есть" />
      {old && <Box><Btn kind="line" icon="trash" text="Убрать из списка" onPress={() => { dropWish(old.id); back(); }} /></Box>}
    </Form>
  );
}

export function EditMe() {
  const store = useStore();
  const { taste, setInterests } = useB();
  const { me } = store;
  const [name, setName] = useState(me.name);
  const [nick, setNick] = useState(me.nick);
  const [city, setCity] = useState(me.city);
  const [bio, setBio] = useState(me.bio);
  const [likes, setLikes] = useState<Cat[]>(() => taste('me'));
  if (!store.telegram) return <Redirect href="/b/me" />;
  return (
    <Form title="Изменить профиль" yes="Сохранить" ready={!!name.trim()} onYes={() => { store.setMe({ name: name.trim(), nick: nick.trim(), city: city.trim(), bio: bio.trim() }); setInterests(likes); goBack('/b/me')(); }}>
      <Box><View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}><Avatar who="me" size={84} /><Btn small kind="line" icon="image" text="Сменить фото" onPress={async () => { const s = await fromGallery(); if (s) store.setMe({ face: s }); }} /></View></Box>
      <Box><Field label="Имя" value={name} onChangeText={setName} maxLength={30} /></Box>
      <Box><Field label="Ник" before="@" value={nick} onChangeText={(v) => setNick(v.toLowerCase().replace(/[^a-z0-9._]/g, ''))} autoCapitalize="none" maxLength={24} /></Box>
      <Box><Field label="Город" hint="необязательно" value={city} onChangeText={setCity} maxLength={30} /></Box>
      <Box><Field label="О себе" hint={`${bio.length} из 80`} many value={bio} onChangeText={setBio} maxLength={80} /></Box>
      <View style={{ gap: 9 }}><Box><T kind="strong">Интересы</T></Box><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: PAD }}>{(Object.keys(cats) as Cat[]).filter((c) => c !== 'other').map((c) => <Chip key={c} text={cats[c]} on={likes.includes(c)} onPress={() => setLikes(likes.includes(c) ? likes.filter((x) => x !== c) : [...likes, c])} />)}</View></View>
    </Form>
  );
}

export function EditThing() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const { open } = useB();
  const t = store.mine.find((x) => x.id === id);
  const [name, setName] = useState(t?.name ?? '');
  const [cat, setCat] = useState<Cat>(t?.cat ?? 'other');
  const [secret, setSecret] = useState(!!t?.secret);
  const [swap, setSwap] = useState(!!t?.open);
  if (!t) return <Redirect href="/b/me" />;
  return (
    <Form title="Изменить вещь" yes="Сохранить" ready={!!name.trim()} onYes={() => { store.change(t.id, { name: name.trim(), cat, secret }); if (swap !== !!t.open) store.setOpen(t.id, swap); store.say('Сохранено'); goBack('/b/me')(); }}>
      <Box><Pic shot={cover(t)} still style={{ width: 120, height: 120 }} /></Box>
      <Box><Field label="Название" value={name} onChangeText={setName} maxLength={60} /></Box>
      <CatPick at={cat} onPick={setCat} />
      <Visible secret={secret} onPick={setSecret} />
      <Box>
        <Row icon="swapH" title="Можно меняться" note="Другие смогут предложить взамен свою вещь" right={<Switch label="Можно меняться" on={swap} onPress={() => setSwap(!swap)} />} />
        <Row icon="stack" title="Коллекции" go onPress={() => open({ kind: 'cols', thing: t.id })} />
        <Row icon="trash" title="Удалить вещь" last onPress={() => open({ kind: 'sure', title: 'Удалить вещь?', note: `«${t.name}», её истории и комментарии пропадут. Вернуть не получится`, yes: 'Удалить', go: () => { store.remove(t.id); store.say('Вещь удалена'); toTab('/b/me'); } })} />
      </Box>
    </Form>
  );
}
