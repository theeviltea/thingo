import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { Nav } from '@/components/Nav';
import { Cover, Face } from '@/components/Photo';
import { useSheets } from '@/components/Sheets';
import { Follow } from '@/components/Social';
import { Icon, Round, T, Tap } from '@/components/ui';
import { personOf, useStore, type News } from '@/data/store';
import { cover } from '@/data/things';
import { Blank, Dot, Heading } from '@/features/Chats';
import { c, font } from '@/theme';

/** Колокольчик: кто оценил, подписался, спросил, предложил обмен. */
export default function Activity() {
  const { w, h, top } = useFrame();
  const store = useStore();
  const { talk } = useSheets();
  const { news, readNews } = store;
  // Открыл, значит увидел. Точки у новых остаются, пока не уйдёшь с экрана.
  const [fresh, setFresh] = useState<string[]>([]);
  const now = news.filter((n) => n.fresh).map((n) => n.id);
  if (now.some((id) => !fresh.includes(id))) setFresh([...fresh, ...now.filter((id) => !fresh.includes(id))]);
  const waiting = now.length > 0;
  useEffect(() => { if (waiting) readNews(); }, [waiting, readNews]);

  const open = (n: News) => {
    if (n.kind === 'follow' || !n.thing) return router.push({ pathname: '/u/[who]', params: { who: n.by } });
    if (n.kind === 'offer') return store.offersFor(n.thing).length ? router.push({ pathname: '/offers/[id]', params: { id: n.thing } }) : router.navigate('/chats');
    router.push({ pathname: '/t/[id]', params: { id: n.thing } });
    if (n.kind === 'comment') talk(n.thing);
  };
  const words = (n: News) => {
    const t = store.things.find((x) => x.id === n.thing)?.name ?? '';
    return n.kind === 'like' ? `Нравится «${t}»` : n.kind === 'follow' ? 'Теперь в твоих подписчиках' : n.kind === 'offer' ? `Предлагает обмен: «${n.text}»` : `${n.text}`;
  };

  return (
    <View style={{ width: w, height: h, backgroundColor: c.back, overflow: 'hidden' }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ minHeight: h, paddingTop: top + 68, paddingBottom: 130 }}>
        {news.map((n) => {
          const p = personOf(n.by);
          const t = store.things.find((x) => x.id === n.thing);
          return (
            <View key={n.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, minHeight: 84 }}>
              <View style={{ flex: 1 }}>
                <Tap label={`${p.name}. ${words(n)}`} onPress={() => open(n)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                  <View>
                    {p.face && <Face shot={p.face} size={52} />}
                    {fresh.includes(n.id) && <View style={{ position: 'absolute', right: -1, top: -1, padding: 2, borderRadius: 7, backgroundColor: c.back }}><Dot /></View>}
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T style={{ fontFamily: font.medium, fontSize: 17, lineHeight: 22 }}>{p.name}</T>
                    <T lines={2} color={c.quiet}>{words(n)}</T>
                  </View>
                  {t && n.kind !== 'follow' && <Cover shot={cover(t)} w={52} h={62} radius={14} alt={t.name} />}
                </Tap>
              </View>
              {n.kind === 'follow' && <Follow who={n.by} />}
            </View>
          );
        })}
        {!news.length && <Blank title="Пока тихо" text="Здесь видно, кто оценил твою вещь и что про неё спросил" button="Добавить вещь" onPress={() => router.push('/add')} />}
      </ScrollView>
      <Heading text="Новости" />
      <Round tone="mid" label="Назад" onPress={() => (router.canGoBack() ? router.back() : router.navigate('/feed'))}><Icon name="back" /></Round>
      <Nav />
    </View>
  );
}
