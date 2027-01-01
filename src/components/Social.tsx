import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated from 'react-native-reanimated';

import { personOf, useStore } from '@/data/store';
import type { Thing } from '@/data/things';
import type { IconName } from '@/icons/icons';
import { plural } from '@/lib';
import { c, font, inkOn, lookSkin, type Skin, type Tone } from '@/theme';
import { useLook } from '@/theme/look';

import { Glass } from './Glass';
import { Face } from './Photo';
import { useSheets } from './Sheets';
import { Eyes, Icon, T, Tap } from './ui';

/** Кто это: лицо, а у команды THINGO глаза. */
export function Avatar({ who, size }: { who: string; size: number }) {
  const store = useStore();
  const look = useLook();
  const face = who === 'me' ? store.me.face : personOf(who).face;
  if (face) return <Face shot={face} size={size} />;
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: look.well, alignItems: 'center', justifyContent: 'center' }}><Eyes width={Math.round(size * 0.62)} /></View>;
}

/** Сердце, комментарии, закладка. Нажатое заливается, как и любой выбор в приложении. */
export function Reactions({ thing, tone }: { thing: Thing; tone: Tone }) {
  const store = useStore();
  const { need, talk } = useSheets();
  const own = thing.owner === 'me';
  const who = personOf(thing.owner).name;
  const liked = store.liked.includes(thing.id);
  const saved = store.saved.includes(thing.id);
  const likes = (thing.likes ?? 0) + (liked ? 1 : 0);
  const talks = thing.comments?.length ?? 0;
  return (
    <View pointerEvents="box-none" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <React tone={tone} icon="heart" on={liked} n={likes} label={`Нравится, ${likes}`} onPress={() => (own ? (likes ? router.push({ pathname: '/people/[kind]', params: { kind: 'likes', id: thing.id } }) : store.say('Пока тихо')) : liked ? store.like(thing.id) : need(`${who} увидит, что тебе нравится`, () => store.like(thing.id)))} />
      <React tone={tone} icon="comment" n={talks} label={`Комментарии, ${talks}`} onPress={() => talk(thing.id)} />
      <View style={{ flex: 1 }} />
      {!own && <React tone={tone} icon="bookmark" on={saved} label={saved ? 'Убрать из сохранённого' : 'Сохранить'} onPress={() => (saved ? store.save(thing.id) : need('Сохранённое будет ждать в профиле', () => { store.save(thing.id); store.say('Лежит в профиле'); }))} />}
    </View>
  );
}

function React({ tone, icon, n, on, label, onPress }: { tone: Tone; icon: IconName; n?: number; on?: boolean; label: string; onPress: () => void }) {
  const ink = inkOn(tone);
  const color = on ? inkOn(tone === 'light' ? 'dark' : 'light') : ink;
  return (
    <Tap label={label} aria-pressed={on} onPress={onPress}>
      <Glass tone={tone} radius={22} style={{ height: 44, minWidth: 44, paddingHorizontal: n === undefined ? 10 : 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        {on && <View style={[StyleSheet.absoluteFill, { borderRadius: 22, backgroundColor: ink }]} />}
        <Animated.View key={String(on)} style={on ? { animationName: { from: { transform: [{ scale: 0.6 }] }, '60%': { transform: [{ scale: 1.2 }] }, to: { transform: [{ scale: 1 }] } }, animationDuration: 320 } : undefined}>
          <Icon name={icon} size={22} color={color} solid={on} />
        </Animated.View>
        {n !== undefined && <T color={color} style={{ fontFamily: font.medium }}>{n}</T>}
      </Glass>
    </Tap>
  );
}

/** Подписаться. Не лаймовая: лайм на экране уже занят плюсом внизу. */
export function Follow({ who, skin: asked }: { who: string; /** Цвета страницы вещи или снимка. Без них по теме. */ skin?: Skin }) {
  const look = useLook();
  const skin = asked ?? lookSkin(look);
  const store = useStore();
  const { need } = useSheets();
  const on = store.follows.includes(who);
  return (
    <Tap label={on ? 'Отписаться' : 'Подписаться'} aria-pressed={on} onPress={() => (on ? store.follow(who) : need(`Новые вещи ${personOf(who).of} будут в «Подписках»`, () => store.follow(who)))} style={{ height: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', backgroundColor: on ? skin.line : skin.ink }}>
      <T lines={1} color={on ? skin.ink : skin.ink === c.ink ? c.paper : c.ink} style={{ fontFamily: font.medium }}>{on ? 'В подписках' : 'Подписаться'}</T>
    </Tap>
  );
}

/** Строка с человеком: поиск, пустые подписки. */
export function PersonRow({ who }: { who: string }) {
  const look = useLook();
  const store = useStore();
  const p = personOf(who);
  const n = store.things.filter((t) => t.owner === who).length;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 72, paddingHorizontal: 20 }}>
      <View style={{ flex: 1 }}>
        <Tap label={`Профиль ${p.of}`} onPress={() => router.push({ pathname: '/u/[who]', params: { who } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {p.face && <Face shot={p.face} size={52} />}
          <View style={{ flex: 1, gap: 2 }}>
            <T style={{ fontFamily: font.medium, fontSize: 17, lineHeight: 22 }}>{p.name}</T>
            <T kind="note" color={look.quiet} lines={1}>{n ? `${n} ${plural(n, 'вещь', 'вещи', 'вещей')}` : 'Вещей пока нет'}</T>
          </View>
        </Tap>
      </View>
      <Follow who={who} />
    </View>
  );
}
