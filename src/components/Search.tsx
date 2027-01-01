import { useRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp, useReducedMotion } from 'react-native-reanimated';

import { catsIn, themesIn } from '@/data/search';
import { cats, themes, type Cat, type Theme, type Thing } from '@/data/things';
import { buzz } from '@/lib';
import { c, ease, font } from '@/theme';

import { useFrame } from './Frame';
import { Glass } from './Glass';
import { Face } from './Photo';
import { Chip, Icon, Tap } from './ui';

export type Query = { text: string; cat: Cat | null; theme: Theme | null };
export const noQuery: Query = { text: '', cat: null, theme: null };

/** Высота, на которую лента съезжает под открытый поиск. */
export const SEARCH_ROOM = 164;

// На телефоне сначала категории, клавиатура по тапу в поле. С мышью сразу печатаем.
const typeAtOnce = Platform.OS === 'web' && typeof window !== 'undefined' && !!window.matchMedia?.('(hover: hover)').matches;

type Props = { things: Thing[]; open: boolean; onOpen: (v: boolean) => void; query: Query; onQuery: (q: Query) => void };

/** Кружок в углу, который раскрывается в поле с категориями и темами. Свёрнутый с фильтром показывает, что выбрано. */
export function Search({ things, open, onOpen, query, onQuery }: Props) {
  const { w, top } = useFrame();
  const still = useReducedMotion();
  const input = useRef<TextInput>(null);
  const label = query.text.trim() || (query.theme ? themes[query.theme] : query.cat ? cats[query.cat] : '');
  const closed = label ? Math.min(w - 84, 100 + label.length * 8.8) : 48;

  const show = () => {
    buzz();
    onOpen(true);
    if (typeAtOnce) input.current?.focus();
  };
  const hide = () => {
    input.current?.blur();
    onOpen(false);
  };
  const clear = () => {
    onQuery(noQuery);
    hide();
  };
  // Категория и тема это два способа открыть одну стену, вместе они почти всегда дают пустоту.
  const pick = (cat: Cat | null) => onQuery({ ...query, theme: null, cat: query.cat === cat ? null : cat });
  const topic = (theme: Theme) => onQuery({ ...query, cat: null, theme: query.theme === theme ? null : theme });

  return (
    <>
      <Animated.View style={{ position: 'absolute', right: 12, top, zIndex: 5, height: 48, width: open ? w - 80 : closed, transitionProperty: 'width', transitionDuration: still ? 0 : 420, transitionTimingFunction: ease }}>
        <Glass tone="mid" radius={24} style={{ height: 48, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' }}>
          <View style={{ flex: 1, minWidth: 0, height: 48, flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 46, alignItems: 'center' }}><Icon name="search" size={22} /></View>
            <TextInput
              ref={input}
              aria-label="Что ищешь?"
              placeholder="Что ищешь?"
              placeholderTextColor="rgba(250,249,245,.78)"
              selectionColor={c.lime}
              value={open ? query.text : label}
              onChangeText={(text) => onQuery({ ...query, text })}
              onSubmitEditing={hide}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
              editable={open}
              pointerEvents={open ? 'auto' : 'none'}
              tabIndex={open ? 0 : -1}
              style={{ flex: 1, minWidth: 0, height: 48, padding: 0, color: c.paper, fontFamily: font.regular, fontSize: 16, outlineWidth: 0, outlineStyle: 'solid', outlineColor: 'transparent' }}
            />
            {/* Поверх поля, а не вокруг: внутри кнопки в поле нельзя печатать. */}
            {!open && <Pressable role="button" aria-label="Поиск" onPress={show} style={StyleSheet.absoluteFill} />}
          </View>
          {(open || !!label) && (
            <Tap label={label ? 'Сбросить поиск' : 'Закрыть поиск'} onPress={clear} style={{ width: 44, height: 48, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="close" size={20} />
            </Tap>
          )}
        </Glass>
      </Animated.View>

      {open && (
        <Animated.View entering={FadeInUp.duration(still ? 0 : 260)} exiting={FadeOutUp.duration(still ? 0 : 160)} style={{ position: 'absolute', left: 0, right: 0, top: top + 58, zIndex: 5 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingHorizontal: 12 }}>
            <Chip text="Всё" on={!query.cat && !query.theme} onPress={() => pick(null)} />
            {catsIn(things).map((k) => (
              <Chip key={k.id} text={k.name} on={query.cat === k.id} onPress={() => pick(k.id)}>
                <Face shot={k.face} size={34} />
              </Chip>
            ))}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginTop: 8 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 12 }}>
            {themesIn(things).map((k) => <Chip key={k.id} text={k.name} on={query.theme === k.id} onPress={() => topic(k.id)} />)}
          </ScrollView>
        </Animated.View>
      )}
    </>
  );
}
