import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { Face, Photo } from '@/components/Photo';
import { Chip, Dock, DockText, Field, Lime, Soft, T, Tap } from '@/components/ui';
import { twinsOf } from '@/data/search';
import { ownerOf, personOf, useStore } from '@/data/store';
import { cover, type Thing } from '@/data/things';
import { font, type Skin } from '@/theme';

const names = (list: string[]) => list.map((x) => (x === 'me' ? 'ты' : personOf(x).name));
const join = (list: string[]) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} и ${list[list.length - 1]}`);

/** Люди вокруг вещи. Именами, а не числом: в кругу друзей важно кто, а не сколько. */
export function People({ thing, skin }: { thing: Thing; skin: Skin }) {
  const store = useStore();
  const want = [...(thing.want ?? [])].sort((a, b) => Number(a === 'me') - Number(b === 'me'));
  const same = [...new Set(twinsOf(store.things, thing).map((t) => t.owner))];
  const faces = [...want, ...same].flatMap((x) => (x === 'me' ? store.me.face : personOf(x).face) ?? []);
  if (!want.length && !same.length) return null;
  const only = want.length === 1 && want[0] === 'me';
  const line = [want.length ? `${only ? 'Хочешь' : want.length > 1 ? 'Хотят' : 'Хочет'} ${join(names(want))}` : '', same.length ? `${want.length ? 'есть' : 'Есть и'} у ${join(same.map((x) => personOf(x).of))}` : ''].filter(Boolean).join(', ');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
      <View style={{ flexDirection: 'row' }}>
        {faces.slice(0, 4).map((f, k) => <View key={k} style={{ marginLeft: k ? -10 : 0, borderRadius: 18, borderWidth: 2, borderColor: skin.bg }}><Face shot={f} size={32} /></View>)}
      </View>
      <T color={skin.soft} style={{ flex: 1, fontFamily: font.medium }}>{line}</T>
    </View>
  );
}

/** Куда дальше: ряд карточек внизу страницы вещи. */
export function Next({ title, things, skin, owners }: { title: string; things: Thing[]; skin: Skin; /** Подписать хозяином, а не названием. */ owners?: boolean }) {
  if (!things.length) return null;
  return (
    <View style={{ gap: 14 }}>
      <T kind="title" head color={skin.ink} style={{ paddingHorizontal: 20 }}>{title}</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }}>
        {things.map((t) => {
          const who = ownerOf(t);
          const face = who.face;
          return (
            <Tap key={t.id} label={`${t.name}, у ${who.of}`} onPress={() => router.push({ pathname: '/t/[id]', params: { id: t.id } })} style={{ width: 142, gap: 9 }}>
              <View style={{ width: 142, height: 178, borderRadius: 22, overflow: 'hidden', backgroundColor: cover(t).bg }}><Photo shot={cover(t)} w={142} h={178} mode="tile" /></View>
              {owners ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{face && <Face shot={face} size={24} />}<T color={skin.ink} lines={1} style={{ flex: 1, fontFamily: font.medium }}>{who.name}</T></View>
              ) : (
                <T color={skin.ink} lines={2} style={{ fontFamily: font.medium }}>{t.name}</T>
              )}
            </Tap>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** Спросить хозяина. Готовые вопросы помогают начать, можно написать свой. */
export function Ask({ thing, onClose }: { thing: Thing; onClose: () => void }) {
  const store = useStore();
  const still = useReducedMotion();
  const [text, setText] = useState('');
  const done = [...store.asked.filter((q) => q.thing === thing.id).map((q) => q.text), ...thing.stories.flatMap((s) => s.ask?.text ?? [])];
  const ready = (thing.talk ?? []).filter((x) => !done.includes(x.q));
  const send = () => {
    if (!text.trim()) return store.say('Напиши, что хочешь узнать');
    store.login();
    store.finishStart();
    store.ask(thing.id, text.trim());
    onClose();
  };
  return (
    <>
      <Shade onPress={onClose} />
      <Animated.View entering={FadeInDown.duration(still ? 0 : 260)} pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 7 }]}>
        <Dock tone="mid" column>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <DockText tone="mid" title={`Спроси у ${ownerOf(thing).of}`} note="Ответ станет новой главой вещи" />
            <Soft tone="mid" icon="close" label="Не спрашивать" onPress={onClose} />
          </View>
          {ready.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -13, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 13 }}>
              {ready.map((x) => <Chip key={x.q} text={x.q} on={text === x.q} onPress={() => setText(x.q)} />)}
            </ScrollView>
          )}
          <View style={{ flexDirection: 'row' }}><Field label="Свой вопрос" value={text} onChangeText={setText} maxLength={120} returnKeyType="send" onSubmitEditing={send} /></View>
          <Lime text={store.telegram ? 'Спросить' : 'Войти через Telegram'} icon={store.telegram ? undefined : 'telegram'} wide onPress={send} />
        </Dock>
      </Animated.View>
    </>
  );
}

/** Вход просим только в момент, когда он нужен, и сразу доделываем начатое. */
export function Gate({ title, note, onDone, onClose }: { title: string; note: string; onDone: () => void; onClose: () => void }) {
  const store = useStore();
  const still = useReducedMotion();
  return (
    <>
      <Shade onPress={onClose} />
      <Animated.View entering={FadeInDown.duration(still ? 0 : 260)} pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 7 }]}>
        <Dock tone="mid" column>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <DockText tone="mid" title={title} note={note} />
            <Soft tone="mid" icon="close" label="Не сейчас" onPress={onClose} />
          </View>
          <Lime text="Войти через Telegram" icon="telegram" wide onPress={() => { store.login(); store.finishStart(); onDone(); }} />
        </Dock>
      </Animated.View>
    </>
  );
}

function Shade({ onPress }: { onPress: () => void }) {
  return (
    <Animated.View entering={FadeIn.duration(200)} style={[StyleSheet.absoluteFill, { zIndex: 6, backgroundColor: 'rgba(11,11,10,.5)' }]}>
      <Pressable role="button" aria-label="Закрыть" onPress={onPress} style={{ flex: 1 }} />
    </Animated.View>
  );
}
