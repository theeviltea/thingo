import { useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View, type TextStyle } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { enterWith } from '@/b/go';
import { Tap, Wordmark } from '@/components/ui';
import { useStore } from '@/data/store';
import { c, font } from '@/theme';
import { useLook } from '@/theme/look';

import { screens, versions, type Screen, type Version } from './versions';

const words = (size: number, height: number, family: string, color: string): TextStyle => ({ fontFamily: family, fontSize: size, lineHeight: height, color });

/** Первый экран превью: один и тот же экран в разных версиях рядом. Нажал, и он живой. */
export function Hub() {
  const look = useLook();
  const line = look.light ? '#d3d1c6' : '#3a3b36';
  const win = useWindowDimensions();
  const inset = useSafeAreaInsets();
  const store = useStore();
  const [at, setAt] = useState<Screen>('home');
  const wide = win.width >= 860;
  const pad = wide ? 48 : 16;
  const gap = wide ? 40 : 12;
  const room = Math.min(win.width, 1240) - pad * 2;
  const side = wide ? 340 : 0;
  // Телефоны по высоте окна: на большом экране всё видно без прокрутки.
  const fit = (win.height - 250) * (390 / 844);
  const pw = Math.floor(Math.min((room - side - gap * (versions.length - (wide ? 0 : 1))) / versions.length, wide ? Math.max(200, Math.min(300, fit)) : 300));

  const go = (v: Version, s: Screen) => {
    const inside = v.mark.includes(s);
    if (v.id === 'anton') {
      if (s === 'start') store.logout();
      else { store.finishStart(); if (inside) store.login(); }
      router.push(v.to[s]);
      return;
    }
    enterWith(s === 'start' ? undefined : inside ? 'mark' : 'guest');
    router.push(v.to[s]);
  };
  const name = screens.find((s) => s.id === at)?.text ?? '';

  const tabs = screens.map((s) => {
    const on = s.id === at;
    return (
      <Tap key={s.id} label={s.text} aria-pressed={on} onPress={() => setAt(s.id)} style={{ height: 44, paddingHorizontal: 14, borderRadius: 10, justifyContent: 'center', backgroundColor: on ? look.ink : 'transparent', borderWidth: 1, borderColor: on ? look.ink : line }}>
        <Text style={words(15, 20, font.medium, on ? look.onInk : look.ink)}>{s.text}</Text>
      </Tap>
    );
  });

  const phones = (
    <View style={{ flexDirection: 'row', gap }}>
      {versions.map((v) => (
        <View key={v.id} style={{ width: pw, gap: 14 }}>
          <Tap label={`${v.name}: открыть «${name}»`} onPress={() => go(v, at)}>
            <View style={{ width: pw, height: Math.round((pw * 844) / 390), borderRadius: pw * 0.11, overflow: 'hidden', backgroundColor: look.cell, borderWidth: 1, borderColor: line }}>
              <Image source={(look.light ? v.light : v.shots)[at]} alt={`${v.name}, ${name}`} contentFit="cover" transition={120} style={{ width: '100%', height: '100%' }} />
            </View>
          </Tap>
          <View style={{ gap: 4, flex: 1 }}>
            <Text role="heading" style={words(wide ? 20 : 17, wide ? 25 : 22, font.semi, look.ink)}>{v.name}</Text>
            <Text style={words(wide ? 15 : 14, wide ? 21 : 19, font.regular, look.quiet)}>{v.line}</Text>
          </View>
          <Tap label={`Пройти ${v.name} с начала`} onPress={() => go(v, 'start')} style={{ height: 48, borderRadius: 10, borderWidth: 1.5, borderColor: look.light ? look.ink : c.lime, alignItems: 'center', justifyContent: 'center' }}><Text style={words(15, 20, font.semi, look.ink)}>С начала</Text></Tap>
        </View>
      ))}
    </View>
  );

  const intro = (
    <View style={{ gap: wide ? 20 : 12 }}>
      <Wordmark width={wide ? 150 : 104} />
      <View style={{ gap: 8 }}>
        <Text role="heading" style={[words(wide ? 40 : 28, wide ? 44 : 33, font.semi, look.ink), { letterSpacing: wide ? -1 : -0.6 }]}>Две версии одного приложения</Text>
        <Text style={[words(16, 23, font.regular, look.quiet), { maxWidth: 420 }]}>Люди, вещи и истории в них одинаковые, разные структура и стиль. Выбери экран и нажми на телефон, он откроется вживую</Text>
      </View>
    </View>
  );
  const note = <Text style={words(13, 18, font.regular, look.quiet)}>Это прототип. Люди, события и цифры придуманы, состояние сбрасывается при перезагрузке. Вернуться сюда можно из настроек профиля, группа «Для показа»</Text>;

  return (
    <ScrollView style={{ flex: 1, width: win.width, backgroundColor: look.light ? look.back : c.ink }} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: wide ? 'center' : undefined, paddingTop: Math.max(inset.top, 0) + (wide ? 32 : 20), paddingBottom: inset.bottom + 28 }}>
      {wide ? (
        <View style={{ width: room, flexDirection: 'row', gap, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: side, gap: 28 }}>{intro}<View role="group" aria-label="Экран" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{tabs}</View>{note}</View>
          {phones}
        </View>
      ) : (
        <View style={{ width: win.width, gap: 18 }}>
          <View style={{ paddingHorizontal: pad }}>{intro}</View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: pad, gap: 8 }}>{tabs}</ScrollView>
          <View style={{ paddingHorizontal: pad, alignItems: 'center' }}>{phones}</View>
          <View style={{ paddingHorizontal: pad, paddingTop: 6 }}>{note}</View>
        </View>
      )}
    </ScrollView>
  );
}
