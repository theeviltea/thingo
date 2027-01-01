import { useRef } from 'react';
import { ScrollView, TextInput, View } from 'react-native';

import { catsIn } from '@/data/search';
import { themes, type Cat, type Theme, type Thing } from '@/data/things';
import { c, font } from '@/theme';
import { useLook } from '@/theme/look';

import { Fade } from './Fade';
import { useFrame } from './Frame';
import { Glass } from './Glass';
import { Face } from './Photo';
import { Chip, Icon, Tap } from './ui';

export type Query = { text: string; cat: Cat | null; theme: Theme | null };
export const noQuery: Query = { text: '', cat: null, theme: null };

/** Сколько места сверху занимают строка и категории. */
export const SEARCH_ROOM = 118;

/** Шапка обзора: строка поиска и категории. Открытая тема встаёт в тот же ряд. */
export function Search({ things, query, onQuery }: { things: Thing[]; query: Query; onQuery: (q: Query) => void }) {
  const { w, top } = useFrame();
  const look = useLook();
  const input = useRef<TextInput>(null);
  const busy = !!query.text || !!query.cat || !!query.theme;
  const clear = () => {
    onQuery(noQuery);
    input.current?.blur();
  };
  const pick = (cat: Cat | null) => onQuery({ ...query, theme: null, cat: query.cat === cat ? null : cat });
  return (
    <>
      <Fade color={look.back} to="bottom" stops={[[0.92, 0], [0.78, 70], [0, 100]]} style={{ top: 0, height: top + SEARCH_ROOM - 8, zIndex: 3 }} />
      <View style={{ position: 'absolute', right: 12, top, zIndex: 5, height: 48, width: w - 80 }}>
        <Glass tone={look.tone} radius={24} style={{ height: 48, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 46, alignItems: 'center' }}><Icon name="search" size={22} /></View>
          {/* Поле в обёртке: на вебе голый input уходит под стекло. */}
          <View style={{ flex: 1, minWidth: 0 }}>
            <TextInput
              ref={input}
              aria-label="Вещи, люди, категории"
              placeholder="Вещи, люди, категории"
              placeholderTextColor={look.light ? look.hint : 'rgba(250,249,245,.78)'}
              selectionColor={c.lime}
              value={query.text}
              onChangeText={(text) => onQuery({ ...query, text })}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
              style={{ width: '100%', height: 48, padding: 0, color: look.ink, fontFamily: font.regular, fontSize: 16, outlineWidth: 0, outlineStyle: 'solid', outlineColor: 'transparent' }}
            />
          </View>
          {busy && <Tap label="Сбросить" onPress={clear} style={{ width: 44, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={20} /></Tap>}
        </Glass>
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, top: top + 58, zIndex: 5 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingHorizontal: 12 }}>
          {query.theme && <Chip text={themes[query.theme]} on onPress={() => onQuery({ ...query, theme: null })} />}
          <Chip text="Все" on={!query.cat && !query.theme} onPress={() => pick(null)} />
          {catsIn(things).map((k) => (
            <Chip key={k.id} text={k.name} on={query.cat === k.id} onPress={() => pick(k.id)}>
              <Face shot={k.face} size={34} />
            </Chip>
          ))}
        </ScrollView>
      </View>
    </>
  );
}
