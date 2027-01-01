import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';

import { Face, Photo } from '@/components/Photo';
import { T, Tap } from '@/components/ui';
import { ownerOf } from '@/data/store';
import { cover, type Thing } from '@/data/things';
import { font, type Skin } from '@/theme';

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
