import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { Nav } from '@/components/Nav';
import { Screen } from '@/components/Rows';
import { Segment } from '@/components/Segment';
import { PersonRow } from '@/components/Social';
import { T } from '@/components/ui';
import { personOf, useStore } from '@/data/store';
import { markFans } from '@/data/inbox';
import { plural } from '@/lib';
import { useLook } from '@/theme/look';

type Kind = 'fans' | 'follows' | 'likes';

/** Список людей: подписчики, подписки, кому понравилось. Сначала знакомые, остальные числом. */
export function Crowd({ kind, who = 'me', id }: { kind: Kind; who?: string; id?: string }) {
  const look = useLook();
  const { w } = useFrame();
  const store = useStore();
  const [at, setAt] = useState<Kind>(kind);
  const own = who === 'me';
  const p = personOf(who);
  const thing = store.things.find((t) => t.id === id);
  const known = (list: string[]) => list.filter((x) => x !== who && store.folk.includes(x));
  // Чужие списки в демо собраны из тех же людей, у каждого свой порядок.
  const shift = store.folk.indexOf(who);
  const some = (n: number, k: number) => known([...store.folk.slice(shift + 1), ...store.folk.slice(0, shift + 1)]).filter((_, x) => x % 3 !== k).slice(0, n);
  const list = at === 'likes' ? known(markFans).slice(0, Math.min(6, thing?.likes ?? 0)) : own ? (at === 'fans' ? store.fans : store.follows) : some(Math.min(6, at === 'fans' ? p.fans : p.follows), at === 'fans' ? 0 : 1);
  const all = at === 'likes' ? (thing?.likes ?? 0) : own ? (at === 'fans' ? store.fansN : store.followsN) : at === 'fans' ? p.fans : p.follows;
  const rest = Math.max(0, all - list.length);
  return (
    <Screen title={at === 'likes' ? 'Нравится' : own ? 'Люди' : p.name} onBack={() => (router.canGoBack() ? router.back() : router.replace('/me'))} bottom={<Nav here={own ? 'me' : undefined} />}>
      {at !== 'likes' && (
        <View style={{ paddingHorizontal: 12 }}>
          <Segment items={[{ id: 'fans' as Kind, text: 'Подписчики', n: own ? store.fansN : p.fans }, { id: 'follows' as Kind, text: 'Подписки', n: own ? store.followsN : p.follows }]} on={at} onPick={setAt} width={w - 24} />
        </View>
      )}
      <View style={{ marginTop: -8 }}>
        {list.map((x) => <PersonRow key={x} who={x} />)}
        {rest > 0 && <T color={look.quiet} style={{ textAlign: 'center', paddingTop: 18 }}>{`${list.length ? 'И ещё ' : ''}${rest} ${plural(rest, 'человек', 'человека', 'человек')}, с кем вы не знакомы`}</T>}
        {!all && <T color={look.quiet} style={{ textAlign: 'center', paddingTop: 60, paddingHorizontal: 40 }}>{at === 'fans' ? 'Покажи вещь, и кто-нибудь придёт' : 'Подпишись на того, чьи истории хочется дочитать'}</T>}
      </View>
    </Screen>
  );
}

