import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useFrame } from '@/components/Frame';
import { Glass } from '@/components/Glass';
import { Face, Haze, Photo } from '@/components/Photo';
import { Eyes, Field, Icon, T, Tap } from '@/components/ui';
import { catsIn } from '@/data/search';
import { personOf, useStore, type Deal } from '@/data/store';
import { faceOf, type Cat, type Thing } from '@/data/things';
import { fromGallery, plural, sharePerson } from '@/lib';
import { c, font } from '@/theme';

export type Tab = 'things' | 'deals';

type Props = { who: string; things: Thing[]; cat: Cat | null; onCat: (v: Cat | null) => void; tab: Tab; onTab: (t: Tab) => void; onHeight: (h: number) => void };

/** Шапка профиля: аватар, счётчики, подборки по категориям, вкладки. */
export function ProfileHead({ who, things, cat, onCat, tab, onTab, onHeight }: Props) {
  const { top } = useFrame();
  const store = useStore();
  const own = who === 'me';
  const person = personOf(who);
  const [edit, setEdit] = useState(false);

  const face = own ? (store.me.face ?? store.mine[0]?.shots[0]) : faceOf(who);
  const name = own ? store.me.name || 'Твоё имя' : person.name;
  const bio = own ? store.me.bio : person.bio;
  const deals = store.deals.filter((d) => d.a.who === who || d.b.who === who).length;
  const waiting = own ? store.mine.find((t) => store.offersFor(t.id).length) : undefined;
  const offers = own ? store.mine.reduce((n, t) => n + store.offersFor(t.id).length, 0) : 0;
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
      {face && <Haze shot={face} />}
      <View style={[StyleSheet.absoluteFill, { experimental_backgroundImage: 'linear-gradient(to bottom, rgba(11,11,10,0) 30%, #0b0b0a 96%)' }]} />

      <View style={{ paddingHorizontal: 20, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
          <Tap label={edit ? 'Сменить фото' : name} disabled={!edit} onPress={newFace}>
            <View style={{ padding: 3, borderRadius: 51, borderWidth: 2, borderColor: 'rgba(255,255,255,.6)' }}>
              {face ? <Face shot={face} size={92} alt={name} /> : <View style={{ width: 92, height: 92, borderRadius: 46, backgroundColor: '#22231f', alignItems: 'center', justifyContent: 'center' }}><Eyes width={54} /></View>}
              {edit && <View style={{ position: 'absolute', left: 3, top: 3, width: 92, height: 92, borderRadius: 46, backgroundColor: 'rgba(0,0,0,.45)', alignItems: 'center', justifyContent: 'center' }}><Icon name="image" /></View>}
            </View>
          </Tap>
          <View style={{ flex: 1, flexDirection: 'row', justifyContent: own ? 'space-between' : 'space-around' }}>
            <Stat n={things.length} text={plural(things.length, 'вещь', 'вещи', 'вещей')} onPress={() => onTab('things')} />
            <Stat n={deals} text={plural(deals, 'обмен', 'обмена', 'обменов')} onPress={() => onTab('deals')} />
            {own && <Stat n={offers} hot={offers > 0} text={plural(offers, 'предложение', 'предложения', 'предложений')} onPress={waiting ? () => router.push({ pathname: '/offers/[id]', params: { id: waiting.id } }) : undefined} />}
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
        {(['things', 'deals'] as const).map((k) => (
          <Pressable key={k} role="tab" aria-selected={tab === k} onPress={() => onTab(k)} style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderColor: tab === k ? c.paper : 'rgba(255,255,255,.14)' }}>
            <T color={tab === k ? c.paper : c.quiet} style={{ fontFamily: font.medium }}>{k === 'things' ? 'Вещи' : 'Обмены'}</T>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Stat({ n, text, hot, onPress }: { n: number; text: string; hot?: boolean; onPress?: () => void }) {
  return (
    <Pressable role="button" aria-label={`${n} ${text}`} disabled={!onPress} onPress={onPress} style={{ alignItems: 'center', minWidth: 44, paddingVertical: 6 }}>
      <T kind="title" color={hot ? c.lime : c.paper} style={{ fontSize: 22, lineHeight: 27 }}>{n}</T>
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

/** История: что отдал и что получил, парами. */
export function Deals({ who }: { who: string }) {
  const { w } = useFrame();
  const { deals } = useStore();
  const list = deals.filter((d) => d.a.who === who || d.b.who === who);
  if (!list.length) {
    return (
      <View style={{ padding: 40, gap: 6 }}>
        <T kind="title" style={{ textAlign: 'center' }}>Обменов пока не было</T>
        {who === 'me' && <T color={c.quiet} style={{ textAlign: 'center' }}>Здесь останется всё, что ты отдал и получил</T>}
      </View>
    );
  }
  return <Animated.View entering={FadeIn.duration(220)}>{list.map((d) => <Pair key={d.id} deal={d} who={who} w={w} />)}</Animated.View>;
}

function Pair({ deal, who, w }: { deal: Deal; who: string; w: number }) {
  const [gave, got] = deal.a.who === who ? [deal.a, deal.b] : [deal.b, deal.a];
  const side = (w - 2) / 2;
  const tall = Math.round(side * 1.1);
  return (
    <View style={{ marginBottom: 22 }}>
      <View style={{ flexDirection: 'row', gap: 2 }}>
        {[gave, got].map((s, k) => (
          <View key={k} style={{ width: side, height: tall, overflow: 'hidden', backgroundColor: s.thing.shots[0].bg }}>
            <Photo shot={s.thing.shots[0]} w={side} h={tall} mode="tile" alt={s.thing.name} />
          </View>
        ))}
        <View pointerEvents="none" style={{ position: 'absolute', left: w / 2 - 26, top: tall / 2 - 26 }}>
          <Glass tone="mid" radius={26} style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}><Icon name="swapH" /></Glass>
        </View>
      </View>
      <View style={{ flexDirection: 'row', paddingTop: 10 }}>
        <T style={{ width: side, paddingLeft: 20, paddingRight: 10, fontFamily: font.medium }}>{gave.thing.name}</T>
        <T style={{ flex: 1, paddingLeft: 12, paddingRight: 20, fontFamily: font.medium }}>{got.thing.name}</T>
      </View>
      <T kind="note" color={c.quiet} style={{ paddingHorizontal: 20, paddingTop: 3 }}>{`Обмен с ${personOf(got.who).by}`}</T>
    </View>
  );
}
