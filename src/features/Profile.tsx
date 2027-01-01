import { View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Fade } from '@/components/Fade';
import { useFrame } from '@/components/Frame';
import { Glass } from '@/components/Glass';
import { Face, Haze, Photo } from '@/components/Photo';
import { Segment } from '@/components/Segment';
import { useSheets } from '@/components/Sheets';
import { Follow } from '@/components/Social';
import { Eyes, Icon, T, Tap } from '@/components/ui';
import { personOf, useStore } from '@/data/store';
import { cover, type Thing } from '@/data/things';
import type { IconName } from '@/icons/icons';
import { plural } from '@/lib';
import { c, font } from '@/theme';
import { useLook } from '@/theme/look';

export type Tab = 'things' | 'stories' | 'saved';

type Props = { who: string; things: Thing[]; tab: Tab; onTab: (t: Tab) => void; onHeight: (h: number) => void; onShare: () => void };

/** Шапка профиля: лицо, подписчики, подписаться или написать, вещи и истории. */
export function ProfileHead({ who, things, tab, onTab, onHeight, onShare }: Props) {
  const look = useLook();
  const { top, w } = useFrame();
  const store = useStore();
  const { need } = useSheets();
  const own = who === 'me';
  const person = personOf(who);
  const go = (kind: 'fans' | 'follows') => router.push({ pathname: '/people/[kind]', params: { kind, who } });

  const face = own ? store.me.face : person.face;
  // Лицо только на аватаре, фон под шапкой остаётся за любимой вещью.
  const fav = things.find((t) => t.id === (own ? store.me.pin : person.fav)) ?? things[0];
  const name = own ? store.me.name || 'Твоё имя' : person.name;
  const bio = own ? store.me.bio : person.bio;
  const place = own ? [store.me.nick && `@${store.me.nick}`, store.me.city] : [`@${person.nick}`, person.city];
  const told = store.things.reduce((n, t) => n + t.stories.filter((s) => s.by === who && s.title).length, 0);
  const fans = own ? store.fansN : person.fans + (store.follows.includes(who) ? 1 : 0);
  const follows = own ? store.followsN : person.follows + (store.fans.includes(who) ? 1 : 0);
  const tabs: { id: Tab; text: string; n?: number }[] = [{ id: 'things', text: 'Вещи', n: things.length }, { id: 'stories', text: 'Истории', n: told }];
  if (own) tabs.push({ id: 'saved', text: 'Сохранил' });

  return (
    <View onLayout={(e) => onHeight(Math.round(e.nativeEvent.layout.height))} style={{ paddingTop: top + 64, paddingBottom: 6 }}>
      {fav && <Haze shot={cover(fav)} />}
      <Fade color={look.back} to="bottom" stops={[[0, 30], [1, 96]]} style={{ top: 0, bottom: 0 }} />

      <View style={{ paddingHorizontal: 20, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <View style={{ padding: 3, borderRadius: 51, borderWidth: 2, borderColor: look.light ? 'rgba(24,25,23,.5)' : 'rgba(255,255,255,.6)' }}>
            {face ? <Face shot={face} size={92} alt={name} /> : <View style={{ width: 92, height: 92, borderRadius: 46, backgroundColor: look.well, alignItems: 'center', justifyContent: 'center' }}><Eyes width={54} /></View>}
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <T kind="title" head lines={1} style={{ fontSize: 22, lineHeight: 27 }}>{name}</T>
            <T kind="note" lines={1} color={look.quiet}>{place.filter(Boolean).join(', ')}</T>
            <View style={{ flexDirection: 'row', gap: 14 }}>
              <Stat n={fans} text={plural(fans, 'подписчик', 'подписчика', 'подписчиков')} onPress={() => go('fans')} />
              <Stat n={follows} text={plural(follows, 'подписка', 'подписки', 'подписок')} onPress={() => go('follows')} />
            </View>
          </View>
        </View>

        {!!bio && <T color={look.soft} style={{ fontSize: 16, lineHeight: 22 }}>{bio}</T>}

        <View style={{ flexDirection: 'row', gap: 8 }}>
          {own ? (
            <>
              <Quiet text="Изменить профиль" onPress={() => router.push('/edit-me')} />
              <Quiet text="Поделиться профилем" icon="share" onPress={onShare} />
            </>
          ) : (
            <>
              <Follow who={who} />
              <Quiet text="Написать" onPress={() => need(`${person.name} ответит в «Чатах»`, () => router.push({ pathname: '/chat/[who]', params: { who } }))} />
            </>
          )}
        </View>
      </View>

      <View style={{ paddingHorizontal: 12, marginTop: 20 }}><Segment items={tabs} on={tab} onPick={onTab} width={w - 24} /></View>
    </View>
  );
}

/** Число и слово: ведут в список людей. */
function Stat({ n, text, onPress }: { n: number; text: string; onPress: () => void }) {
  const look = useLook();
  return (
    <Tap label={`${n} ${text}`} onPress={onPress} style={{ height: 40, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <T style={{ fontFamily: font.medium }}>{n}</T>
      <T kind="note" color={look.soft}>{text}</T>
    </Tap>
  );
}

function Quiet({ text, icon, onPress }: { text: string; /** Вместо слова. */ icon?: IconName; onPress: () => void }) {
  const look = useLook();
  return (
    <Tap label={text} onPress={onPress}>
      <Glass tone={look.light ? 'light' : 'dark'} radius={22} style={{ height: 44, minWidth: 44, paddingHorizontal: icon ? 10 : 18, alignItems: 'center', justifyContent: 'center' }}>
        {icon ? <Icon name={icon} size={22} /> : <T lines={1} style={{ fontFamily: font.medium }}>{text}</T>}
      </Glass>
    </Tap>
  );
}

/** Значок в углу своей плитки: любимая или закрытая. */
export function Mark({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View aria-label={label} style={{ position: 'absolute', left: 8, top: 8 }}>
      <Glass tone="mid" radius={15} style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={16} color={c.paper} /></Glass>
    </View>
  );
}

/** Истории человека по годам, даже про вещи, которые уже уехали к другим. */
export function Stories({ who }: { who: string }) {
  const look = useLook();
  const { things } = useStore();
  const all = things.flatMap((t) => t.stories.filter((s) => s.by === who && s.title).map((s) => ({ s, t }))).sort((a, b) => b.s.year - a.s.year || (b.s.at ?? 0) - (a.s.at ?? 0));
  if (!all.length) {
    return (
      <View style={{ padding: 40, gap: 6 }}>
        <T kind="title" style={{ textAlign: 'center' }}>Историй пока нет</T>
        {who === 'me' && <T color={look.quiet} style={{ textAlign: 'center' }}>Здесь сложится твоя жизнь по годам, через вещи</T>}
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
              <View style={{ width: 92, height: 116, borderRadius: 20, overflow: 'hidden', backgroundColor: (s.shots[0] ?? cover(t)).bg }}><Photo shot={s.shots[0] ?? cover(t)} w={92} h={116} mode="tile" /></View>
              <View style={{ flex: 1, gap: 5 }}>
                <T style={{ fontFamily: font.medium, fontSize: 17, lineHeight: 22 }}>{s.title}</T>
                <T kind="note" color={look.quiet}>{s.when ? `${t.name}, ${s.when.toLowerCase().replace(` ${y}`, '')}` : t.name}</T>
              </View>
            </Tap>
          ))}
        </View>
      ))}
    </Animated.View>
  );
}

/** Сохранённое: чужие вещи, которые запомнились. Видишь только ты. */
export function Saved() {
  const look = useLook();
  const { w } = useFrame();
  const { things, saved } = useStore();
  const list = saved.flatMap((id) => things.find((t) => t.id === id) ?? []);
  const cw = (w - 18) / 2;
  if (!list.length) {
    return (
      <View style={{ padding: 40, gap: 6 }}>
        <T kind="title" style={{ textAlign: 'center' }}>Пока пусто</T>
        <T color={look.quiet} style={{ textAlign: 'center' }}>Закладка на вещи кладёт её сюда. Видишь только ты</T>
      </View>
    );
  }
  return (
    <Animated.View entering={FadeIn.duration(220)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 6 }}>
      {list.map((t) => {
        const who = personOf(t.owner);
        return (
          <Tap key={t.id} label={`${t.name}, у ${who.of}`} onPress={() => router.push({ pathname: '/t/[id]', params: { id: t.id } })} style={{ width: cw, gap: 9, paddingBottom: 16 }}>
            <View style={{ width: cw, height: Math.round(cw * 1.2), borderRadius: 22, overflow: 'hidden', backgroundColor: cover(t).bg }}><Photo shot={cover(t)} w={cw} h={Math.round(cw * 1.2)} mode="tile" /></View>
            <View style={{ paddingHorizontal: 8, gap: 3 }}>
              <T style={{ fontFamily: font.medium }} lines={2}>{t.name}</T>
              <T kind="note" color={look.quiet}>{`У ${who.of}`}</T>
            </View>
          </Tap>
        );
      })}
    </Animated.View>
  );
}
