import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { Redirect, router } from 'expo-router';

import { Fade } from '@/components/Fade';
import { useFrame } from '@/components/Frame';
import { Cover, Face, Haze } from '@/components/Photo';
import { Flip, Group, Row, Screen } from '@/components/Rows';
import { useSheets } from '@/components/Sheets';
import { Avatar } from '@/components/Social';
import { Chip, Icon, Lime, T, Tap } from '@/components/ui';
import { useStore } from '@/data/store';
import { cats, cover, lead, whenOf, type Cat } from '@/data/things';
import { fromGallery } from '@/lib';
import { c, font } from '@/theme';
import { useLook } from '@/theme/look';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/me'));

/** Кнопка «Готово» внизу экранов правки. */
function Done({ text = 'Готово', onPress }: { text?: string; onPress: () => void }) {
  const look = useLook();
  const { bottom } = useFrame();
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 12, paddingTop: 40, paddingBottom: bottom + 4, zIndex: 4 }}>
      <Fade color={look.back} stops={[[1, 50], [0, 100]]} style={{ top: 0, bottom: 0 }} />
      <Lime text={text} wide onPress={onPress} />
    </View>
  );
}

/** Поле в группе: подпись сверху, текст снизу, без рамок. */
function Line({ label, value, onChange, max, many, before, hint }: { label: string; value: string; onChange: (v: string) => void; max: number; many?: boolean; before?: string; hint?: string }) {
  const look = useLook();
  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 4 }}>
      <View style={{ flexDirection: 'row' }}>
        <T kind="note" color={look.quiet} style={{ flex: 1 }}>{label}</T>
        {many && <T kind="note" color={look.quiet}>{`${value.length} из ${max}`}</T>}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        {before && <T color={look.quiet} style={{ fontSize: 17, lineHeight: 24 }}>{before}</T>}
        <TextInput aria-label={label} placeholder={hint} placeholderTextColor={look.hint} selectionColor={c.lime} value={value} onChangeText={onChange} maxLength={max} multiline={many} autoCapitalize={before ? 'none' : 'sentences'}
          style={{ flex: 1, minWidth: 0, padding: 0, minHeight: many ? 48 : 24, color: look.ink, fontFamily: font.medium, fontSize: 17, lineHeight: 24, outlineWidth: 0, outlineStyle: 'solid', outlineColor: 'transparent', textAlignVertical: 'top' }} />
      </View>
    </View>
  );
}

/** Правка профиля. Меняем черновик, сохраняем одной кнопкой. */
export function EditMe() {
  const look = useLook();
  const store = useStore();
  const { menu, sure } = useSheets();
  const [me, setMe] = useState(store.me);
  const set = (next: Partial<typeof me>) => setMe((m) => ({ ...m, ...next }));
  if (!store.telegram) return <Redirect href="/me" />;
  const dirty = JSON.stringify(me) !== JSON.stringify(store.me);
  const pinned = store.mine.find((t) => t.id === me.pin);
  const photo = async () => { const s = await fromGallery(); if (s && !s.video) set({ face: s }); };
  const save = () => {
    if (!me.name.trim()) return store.say('Без имени никак');
    store.setMe({ ...me, name: me.name.trim(), nick: me.nick.trim(), bio: me.bio.trim(), city: me.city.trim() });
    store.say('Сохранено');
    leave();
  };
  return (
    <Screen title="Профиль" onBack={() => (dirty ? sure({ title: 'Не сохранять?', note: 'Правки пропадут', yes: 'Не сохранять', go: leave }) : leave())} bottom={<Done onPress={save} />}>
      {pinned && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 300 }}><Haze shot={cover(pinned)} /><Fade color={look.back} to="bottom" stops={[[0.2, 0], [1, 96]]} style={{ top: 0, bottom: 0 }} /></View>}
      <View style={{ alignItems: 'center', paddingTop: 8 }}>
        <Tap label="Сменить фото" onPress={() => menu('Фото профиля', [{ text: 'Выбрать из галереи', icon: 'image', go: photo }, ...(me.face ? [{ text: 'Убрать фото', icon: 'trash' as const, go: () => set({ face: undefined }) }] : [])])}>
          {me.face ? <Face shot={me.face} size={112} alt={me.name} /> : <Avatar who="nobody" size={112} />}
          <View style={{ position: 'absolute', right: 0, bottom: 0, width: 40, height: 40, borderRadius: 20, backgroundColor: look.ink, alignItems: 'center', justifyContent: 'center' }}><Icon name="image" size={20} color={look.onInk} /></View>
        </Tap>
      </View>
      <Group>
        <Line label="Имя" value={me.name} onChange={(name) => set({ name })} max={30} hint="Как тебя зовут" />
        <Line label="Ник" value={me.nick} onChange={(v) => set({ nick: v.toLowerCase().replace(/[^a-z0-9_.]/g, '') })} max={24} before="@" hint="латиницей" />
        <Line label="Город" value={me.city} onChange={(city) => set({ city })} max={30} hint="Чтобы меняться рядом" />
        <Line label="О себе" value={me.bio} onChange={(bio) => set({ bio })} max={80} many hint="Что любишь и собираешь" />
      </Group>
      {store.mine.length > 1 && (
        <View style={{ gap: 12 }}>
          <View style={{ paddingHorizontal: 28, gap: 2 }}>
            <T style={{ fontFamily: font.medium, fontSize: 16, lineHeight: 21 }}>Любимая вещь</T>
            <T kind="note" color={look.quiet}>Стоит в профиле первой, её снимок под шапкой</T>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: 12 }}>
            {store.mine.map((t) => {
              const on = t.id === me.pin;
              return (
                <Tap key={t.id} label={t.name} aria-pressed={on} onPress={() => set({ pin: on ? undefined : t.id })} style={{ padding: 3, borderRadius: 25, borderWidth: 2, borderColor: on ? look.ink : 'transparent' }}>
                  <Cover shot={cover(t)} w={84} h={104} radius={20} alt={t.name} />
                  {on && <View style={{ position: 'absolute', right: 9, top: 9, width: 26, height: 26, borderRadius: 13, backgroundColor: look.ink, alignItems: 'center', justifyContent: 'center' }}><Icon name="tick" size={16} color={look.onInk} /></View>}
                </Tap>
              );
            })}
          </ScrollView>
        </View>
      )}
      <Group note="Через него ты входишь. Номер никто не видит">
        <Row icon="telegram" title="Telegram" value="Подключён" quiet onPress={() => store.say('Вход только через него')} />
      </Group>
    </Screen>
  );
}

/** Правка вещи: имя, категория, обложка, кто видит, истории. */
export function EditThing({ id }: { id: string }) {
  const look = useLook();
  const store = useStore();
  const { sure } = useSheets();
  const t = store.mine.find((x) => x.id === id);
  const [name, setName] = useState(t?.name ?? '');
  if (!t) return <Redirect href="/me" />;
  const covers = t.stories.filter((s) => s.shots.length && !s.swap);
  const save = () => {
    if (!name.trim()) return store.say('Напиши, что это');
    store.change(t.id, { name: name.trim() });
    store.say('Сохранено');
    leave();
  };
  return (
    <Screen title="Вещь" onBack={leave} bottom={<Done onPress={save} />}>
      <Group>
        <Line label="Что это" value={name} onChange={setName} max={50} hint="Часы, книга, ботинки" />
      </Group>
      <View style={{ gap: 10 }}>
        <T color={look.quiet} style={{ paddingHorizontal: 28, fontFamily: font.medium }}>Категория</T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 12 }}>
          {(Object.keys(cats) as Cat[]).sort((a, b) => Number(b === t.cat) - Number(a === t.cat)).map((k) => <Chip key={k} text={cats[k]} on={t.cat === k} onPress={() => store.change(t.id, { cat: k })} />)}
        </ScrollView>
      </View>
      {covers.length > 1 && (
        <View style={{ gap: 10 }}>
          <T color={look.quiet} style={{ paddingHorizontal: 28, fontFamily: font.medium }}>Обложка</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: 12 }}>
            {covers.map((s) => {
              const on = lead(t).id === s.id;
              return <Tap key={s.id} label={s.title || 'Снимок'} aria-pressed={on} onPress={() => store.change(t.id, { front: s.id })} style={{ padding: 3, borderRadius: 25, borderWidth: 2, borderColor: on ? look.ink : 'transparent' }}><Cover shot={s.shots[0]} w={96} h={120} radius={20} /></Tap>;
            })}
          </ScrollView>
        </View>
      )}
      <Group>
        <Flip icon="swap" title="Можно меняться" note="Другие смогут предложить взамен свою вещь" on={!!t.open} onChange={(v) => store.setOpen(t.id, v)} />
        <Flip icon="eye" title="Вижу только я" note="Не попадёт в ленту, поиск и на глаза гостям" on={!!t.secret} onChange={(secret) => store.change(t.id, { secret })} />
      </Group>
      <Group title="Истории">
        {t.stories.filter((s) => s.title).map((s) => {
          const mine = s.by === 'me' && !s.swap;
          return (
            <Row key={s.id} title={s.title} note={mine ? whenOf(s) : `${whenOf(s)}, ${s.swap ? 'обмен' : 'не твоя'}`} quiet={!mine} onPress={() => (mine ? router.push({ pathname: '/add', params: { thing: t.id, story: s.id } }) : store.say(s.swap ? 'Обмен из истории не вычеркнуть' : 'Её рассказал прошлый хозяин'))}>
              {s.shots[0] ? <Cover shot={s.shots[0]} w={44} h={52} radius={14} /> : <View style={{ width: 44, height: 52, borderRadius: 14, backgroundColor: look.well, alignItems: 'center', justifyContent: 'center' }}><Icon name="text" size={20} color={look.quiet} /></View>}
            </Row>
          );
        })}
        <Row icon="add" title="Дописать историю" quiet onPress={() => router.push({ pathname: '/add', params: { thing: t.id } })} />
      </Group>
      <Group>
        <Row icon="trash" title="Убрать вещь" quiet onPress={() => sure({ title: 'Убрать вещь?', note: 'Истории и комментарии пропадут вместе с ней', yes: 'Убрать', go: () => { router.navigate('/me'); store.remove(t.id); store.say('Убрано'); } })} />
      </Group>
    </Screen>
  );
}
