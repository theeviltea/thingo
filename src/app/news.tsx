import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { Nav } from '@/components/Nav';
import { Cover } from '@/components/Photo';
import { Screen } from '@/components/Rows';
import { useSheets } from '@/components/Sheets';
import { Avatar, Follow } from '@/components/Social';
import { Icon, Round, T, Tap } from '@/components/ui';
import { personOf, useStore, type News } from '@/data/store';
import { cover } from '@/data/things';
import { Blank } from '@/features/Chats';
import { plural, shortWhen } from '@/lib';
import { font } from '@/theme';
import { useLook } from '@/theme/look';

/** Колокольчик: кто оценил, подписался, спросил, предложил обмен. */
export default function Activity() {
  const look = useLook();
  const store = useStore();
  const { talk } = useSheets();
  const { news, readNews } = store;
  // Открыл, значит увидел. Новое остаётся сверху, пока не уйдёшь с экрана.
  const [fresh, setFresh] = useState<string[]>([]);
  const now = news.filter((n) => n.fresh).map((n) => n.id);
  if (now.some((id) => !fresh.includes(id))) setFresh([...fresh, ...now.filter((id) => !fresh.includes(id))]);
  const waiting = now.length > 0;
  useEffect(() => { if (waiting) readNews(); }, [waiting, readNews]);

  const open = (n: News) => {
    if (n.kind === 'follow' || !n.thing) return router.push({ pathname: '/u/[who]', params: { who: n.by } });
    if (n.kind === 'offer') return router.push({ pathname: '/chat/[who]', params: { who: n.by } });
    router.push({ pathname: '/t/[id]', params: { id: n.thing } });
    if (n.kind === 'comment') talk(n.thing);
  };
  const words = (n: News) => {
    const t = store.things.find((x) => x.id === n.thing)?.name ?? '';
    return n.kind === 'like' ? `Нравится «${t}»` : n.kind === 'follow' ? 'Теперь в твоих подписчиках' : n.kind === 'offer' ? `Предлагает обмен: «${n.text}»` : `${n.text}`;
  };
  const row = (n: News) => {
    const p = personOf(n.by);
    const t = store.things.find((x) => x.id === n.thing);
    const who = n.more ? `${p.name} и ещё ${n.more} ${plural(n.more, 'человек', 'человека', 'человек')}` : p.name;
    return (
      <View key={n.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, minHeight: 84 }}>
        <View style={{ flex: 1 }}>
          <Tap label={`${who}. ${words(n)}`} onPress={() => open(n)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Avatar who={n.by} size={52} />
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                <T lines={2} style={{ flexShrink: 1, fontFamily: font.medium, fontSize: 16, lineHeight: 21 }}>{who}</T>
                <T kind="note" color={look.quiet}>{shortWhen(n.at)}</T>
              </View>
              <T lines={2} color={look.quiet}>{words(n)}</T>
            </View>
            {t && n.kind !== 'follow' && <Cover shot={cover(t)} w={52} h={62} radius={14} alt={t.name} />}
          </Tap>
        </View>
        {n.kind === 'follow' && <Follow who={n.by} />}
      </View>
    );
  };
  const hot = news.filter((n) => fresh.includes(n.id));
  const old = news.filter((n) => !fresh.includes(n.id));
  return (
    <Screen title="Новости" onBack={() => (router.canGoBack() ? router.back() : router.navigate('/feed'))} right={<Round side="right" label="Уведомления" onPress={() => router.push({ pathname: '/settings/[page]', params: { page: 'push' } })}><Icon name="gear" /></Round>} bottom={<Nav />}>
      {([['Новое', hot], ['Раньше', old]] as const).map(([title, list]) => list.length > 0 && (
        <View key={title} style={{ gap: 2 }}>
          <T color={look.quiet} style={{ paddingHorizontal: 20, fontFamily: font.medium }}>{title}</T>
          {list.map(row)}
        </View>
      ))}
      {!news.length && <Blank title="Пока тихо" text="Здесь видно, кто оценил твою вещь и что про неё спросил" button="Добавить вещь" onPress={() => router.push('/add')} />}
    </Screen>
  );
}
