import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { useFrame } from '@/components/Frame';
import { useStore } from '@/data/store';

import { useB } from './state';
import { r, usePaint } from './theme';
import { Btn, Ico, Icon, Row, T } from './ui';

/** Лист снизу: плотный, с ясным заголовком. Один на экран. */
export function SheetHost() {
  const b = usePaint();
  const { sheet, close, open, cols, toggleIn, enterAs } = useB();
  if (!sheet) return null;
  if (sheet.kind === 'gate') return (
    <Rise title="Сначала войди" note={sheet.note} onClose={close}>
      <Btn kind="main" icon="telegram" text="Войти через Telegram" onPress={() => { const { run } = sheet; close(); enterAs('home'); run(); }} />
      <T kind="small" color={b.quiet} style={{ textAlign: 'center' }}>В прототипе вход ненастоящий: ты окажешься в демо-аккаунте Марка</T>
    </Rise>
  );
  if (sheet.kind === 'menu') return (
    <Rise title={sheet.title} onClose={close}>
      <View>{sheet.items.map((x, k) => <Row key={x.text} icon={x.icon} title={x.text} last={k === sheet.items.length - 1} onPress={() => { close(); x.go(); }} />)}</View>
    </Rise>
  );
  if (sheet.kind === 'sure') return (
    <Rise title={sheet.title} note={sheet.note} onClose={close}>
      <View style={{ flexDirection: 'row', gap: 10 }}><Btn grow kind="line" text="Оставить" onPress={close} /><Btn grow text={sheet.yes} onPress={() => { const { go } = sheet; close(); go(); }} /></View>
    </Rise>
  );
  const own = cols.filter((c) => c.owner === 'me');
  return (
    <Rise title="В коллекцию" note={own.length ? undefined : 'Коллекций пока нет. Соберёшь первую?'} onClose={close}>
      <View>
        {own.map((c) => {
          const on = c.things.includes(sheet.thing);
          return <Row key={c.id} icon="stack" title={c.name} note={c.secret ? 'Видишь только ты' : undefined} onPress={() => { toggleIn(c.id, sheet.thing); open(sheet); }} right={<View style={{ width: 28, height: 28, borderRadius: r.s, borderWidth: 1.5, borderColor: on ? b.hot : b.line, backgroundColor: on ? b.lime : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on && <Icon name="tick" size={18} color={b.dark} />}</View>} />;
        })}
        <Row icon="add" title="Новая коллекция" last onPress={() => { close(); router.push({ pathname: '/b/col', params: { thing: sheet.thing } }); }} />
      </View>
    </Rise>
  );
}

function Rise({ title, note, onClose, children }: { title: string; note?: string; onClose: () => void; children: ReactNode }) {
  const b = usePaint();
  const { h, bottom } = useFrame();
  const still = useReducedMotion();
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 50, justifyContent: 'flex-end' }]}>
      <Animated.View entering={still ? undefined : FadeIn.duration(140)} style={StyleSheet.absoluteFill}><Pressable aria-label="Закрыть" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(8,8,7,.72)' }} /></Animated.View>
      <Animated.View entering={still ? undefined : FadeInDown.duration(200)} role="dialog" aria-label={title} style={{ maxHeight: h * 0.86, backgroundColor: b.up, borderTopLeftRadius: r.l, borderTopRightRadius: r.l, borderTopWidth: 1, borderColor: b.line, paddingBottom: bottom + 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', paddingLeft: 20, paddingRight: 8, paddingTop: 10 }}>
          <View style={{ flex: 1, gap: 4, paddingTop: 9 }}><T kind="head" head>{title}</T>{!!note && <T color={b.soft}>{note}</T>}</View>
          <Ico name="close" label="Закрыть" onPress={onClose} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 8, gap: 12 }}>{children}</ScrollView>
      </Animated.View>
    </View>
  );
}

/** Короткое сообщение внизу. */
export function Say() {
  const b = usePaint();
  const { toast } = useStore();
  const { bottom } = useFrame();
  if (!toast) return null;
  return (
    <View pointerEvents="none" role="status" style={{ position: 'absolute', left: 16, right: 16, bottom: bottom + 66, alignItems: 'center', zIndex: 55 }}>
      <Animated.View entering={FadeInDown.duration(180)} style={{ borderRadius: r.m, backgroundColor: b.ink, paddingHorizontal: 16, paddingVertical: 12 }}><T kind="strong" color={b.onInk} style={{ textAlign: 'center' }}>{toast}</T></Animated.View>
    </View>
  );
}
