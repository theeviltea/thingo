import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Fade } from '@/components/Fade';
import { useFrame } from '@/components/Frame';
import { Glass } from '@/components/Glass';
import { Face, Haze, Photo } from '@/components/Photo';
import { Eyes, Field, Icon, T, Tap } from '@/components/ui';
import { catsIn } from '@/data/search';
import { personOf, useStore } from '@/data/store';
import { cover, favOf, type Cat, type Thing } from '@/data/things';
import { fromGallery, plural, sharePerson } from '@/lib';
import { c, font } from '@/theme';

export type Tab = 'things' | 'years';

type Props = { who: string; things: Thing[]; cat: Cat | null; onCat: (v: Cat | null) => void; tab: Tab; onTab: (t: Tab) => void; onHeight: (h: number) => void };

/** Шапка профиля: аватар, счётчики, подборки по категориям, вкладки. */
export function ProfileHead({ who, things, cat, onCat, tab, onTab, onHeight }: Props) {
  const { top } = useFrame();
  const store = useStore();
  const own = who === 'me';
  const person = personOf(who);
  const [edit, setEdit] = useState(false);

  const face = own ? store.me.face : person.face;
  // Лицо только на аватаре, фон под шапкой остаётся за вещами.
  const back = own ? store.active && cover(store.active) : favOf(who);
  const name = own ? store.me.name || 'Твоё имя' : person.name;
  const bio = own ? store.me.bio : person.bio;
  const tales = store.things.reduce((n, t) => n + t.stories.filter((s) => s.by === who).length, 0);
  const sets = catsIn(things);

  const newFace = async () => {
    const shot = await fromGallery();
    if (shot && !shot.video) store.setMe({ face: shot });
  };
  const share = async () => {
    if (await sharePerson(who, name)) store.say('Ссылка скопирована');
  };

  return (
    <View onLayout={(e) => onHeight(Math.round(e.nativeEvent.layout.height))} style={{ paddingTop: top + 64 }}>
      {back && <Haze shot={back} />}
      <Fade color={c.back} to="bottom" stops={[[0, 30], [1, 96]]} style={{ top: 0, bottom: 0 }} />

      <View style={{ paddingHorizontal: 20, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
          <Tap label={edit ? 'Сменить фото' : name} disabled={!edit} onPress={newFace}>
            <View style={{ padding: 3, borderRadius: 51, borderWidth: 2, borderColor: 'rgba(255,255,255,.6)' }}>
              {face ? <Face shot={face} size={92} alt={name} /> : <View style={{ width: 92, height: 92, borderRadius: 46, backgroundColor: '#22231f', alignItems: 'center', justifyContent: 'center' }}><Eyes width={54} /></View>}
              {edit && <View style={{ position: 'absolute', left: 3, top: 3, width: 92, height: 92, borderRadius: 46, backgroundColor: 'rgba(0,0,0,.45)', alignItems: 'center', justifyContent: 'center' }}><Icon name="image" /></View>}
            </View>
          </Tap>
          <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-around' }}>
            <Stat n={things.length} text={plural(things.length, 'вещь', 'вещи', 'вещей')} onPress={() => onTab('things')} />
            <Stat n={tales} text={plural(tales, 'история', 'истории', 'историй')} onPress={() => onTab('years')} />
          </View>
        </View>

        {edit ? (
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row' }}><Field label="Имя" value={store.me.name} onChangeText={(v) => store.setMe({ name: v })} maxLength={30} /></View>
            <View style={{ flexDirection: 'row' }}><Field label="Что любишь и собираешь" value={store.me.bio} onChangeText={(v) => store.setMe({ bio: v })} maxLength={80} /></View>
          </View>
        ) : (
          <View style={{ gap: 3 }}>
            <T kind="title" head style={{ fontSize: 22, lineHeight: 27 }}>{name}</T>
            {!!bio && <T color="#e4e3dd">{bio}</T>}
          </View>
        )}

        {own && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Wide text={edit ? 'Готово' : 'Изменить'} solid={edit} onPress={() => setEdit(!edit)} />
            {!edit && <Wide text="Поделиться" onPress={share} />}
          </View>
        )}
      </View>

      {sets.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 18 }} contentContainerStyle={{ gap: 14, paddingHorizontal: 20 }}>
          {sets.map((s) => {
            const on = cat === s.id;
            return (
              <Tap key={s.id} label={`${s.name}: ${s.n}`} aria-selected={on} onPress={() => { onTab('things'); onCat(on ? null : s.id); }} style={{ alignItems: 'center', gap: 6, opacity: cat && !on ? 0.5 : 1 }}>
                <View style={{ padding: 3, borderRadius: 37, borderWidth: 2, borderColor: on ? c.paper : 'rgba(255,255,255,.3)' }}><Face shot={s.face} size={64} /></View>
                <T kind="note">{s.name}</T>
              </Tap>
            );
          })}
        </ScrollView>
      )}

      <View role="tablist" style={{ flexDirection: 'row', marginTop: 14 }}>
        {(['things', 'years'] as const).map((k) => (
          <Pressable key={k} role="tab" aria-selected={tab === k} onPress={() => onTab(k)} style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderColor: tab === k ? c.paper : 'rgba(255,255,255,.14)' }}>
            <T color={tab === k ? c.paper : c.quiet} style={{ fontFamily: font.medium }}>{k === 'things' ? 'Вещи' : 'По годам'}</T>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Stat({ n, text, onPress }: { n: number; text: string; onPress: () => void }) {
  return (
    <Pressable role="button" aria-label={`${n} ${text}`} onPress={onPress} style={{ alignItems: 'center', minWidth: 60, paddingVertical: 6 }}>
      <T kind="title" style={{ fontSize: 22, lineHeight: 27 }}>{n}</T>
      <T kind="note" color="#e4e3dd">{text}</T>
    </Pressable>
  );
}

function Wide({ text, solid, onPress }: { text: string; solid?: boolean; onPress: () => void }) {
  return (
    <View style={{ flex: 1 }}>
      <Tap label={text} onPress={onPress}>
        <Glass tone="dark" radius={22} style={{ height: 44, alignItems: 'center', justifyContent: 'center' }}>
          {solid && <View style={[StyleSheet.absoluteFill, { borderRadius: 22, backgroundColor: c.paper }]} />}
          <T color={solid ? c.ink : c.paper} style={{ fontFamily: font.medium }}>{text}</T>
        </Glass>
      </Tap>
    </View>
  );
}

/** Жизнь по годам: все истории человека, даже про вещи, которые уже уехали к другим. */
export function Years({ who }: { who: string }) {
  const { things } = useStore();
  const all = things.flatMap((t) => t.stories.filter((s) => s.by === who).map((s) => ({ s, t }))).sort((a, b) => b.s.year - a.s.year || (b.s.at ?? 0) - (a.s.at ?? 0));
  if (!all.length) {
    return (
      <View style={{ padding: 40, gap: 6 }}>
        <T kind="title" style={{ textAlign: 'center' }}>Историй пока нет</T>
        {who === 'me' && <T color={c.quiet} style={{ textAlign: 'center' }}>Здесь сложится твоя жизнь по годам, через вещи</T>}
      </View>
    );
  }
  const years = [...new Set(all.map((x) => x.s.year))];
  return (
    <Animated.View entering={FadeIn.duration(220)} style={{ paddingHorizontal: 20, paddingTop: 26, gap: 34 }}>
      {years.map((y) => (
        <View key={y} style={{ gap: 14 }}>
          <T kind="hero" head>{y}</T>
          {all.filter((x) => x.s.year === y).map(({ s, t }) => (
            <Tap key={s.id} label={`${s.title}. ${t.name}`} onPress={() => router.push({ pathname: '/t/[id]', params: { id: t.id, s: s.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <View style={{ width: 92, height: 116, borderRadius: 20, overflow: 'hidden', backgroundColor: s.shots[0].bg }}><Photo shot={s.shots[0]} w={92} h={116} mode="tile" /></View>
              <View style={{ flex: 1, gap: 5 }}>
                <T style={{ fontFamily: font.medium, fontSize: 17, lineHeight: 22 }}>{s.title}</T>
                <T kind="note" color={c.quiet}>{t.name}</T>
              </View>
            </Tap>
          ))}
        </View>
      ))}
    </Animated.View>
  );
}
