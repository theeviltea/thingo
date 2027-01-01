import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Redirect, useLocalSearchParams } from 'expo-router';

import { useStore } from '@/data/store';
import { cover } from '@/data/things';

import { nameOf, toThing } from './cards';
import { Composer } from './Composer';
import { goBack } from './go';
import { Pic } from './Pic';
import { useB } from './state';
import { Remark } from './ThingPage';
import { PAD, r, usePaint } from './theme';
import { Bar, Chip, Empty, Icon, Strip, T, Tap } from './ui';

/** Комментарии к вещи. Ветка одна, откуда бы ни пришёл. */
export function Talk() {
  const b = usePaint();
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const { need } = useB();
  const [text, setText] = useState('');
  const list = useRef<ScrollView>(null);
  const t = store.things.find((x) => x.id === id);
  if (!t) return <Redirect href="/b" />;
  const all = t.comments ?? [];
  const asked = new Set(all.map((m) => m.text));
  const ready = t.owner === 'me' ? [] : (t.talk ?? []).filter((q) => !asked.has(q.q));
  const say = (words: string) => need(`${nameOf(t.owner)} увидит твой комментарий`, () => { store.comment(t.id, words); setText(''); });
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: b.bg }}>
      <Bar title={all.length ? `Комментарии, ${all.length}` : 'Комментарии'} onBack={goBack()} />
      <Tap label={`Вещь: ${t.name}`} onPress={toThing(t.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: PAD, paddingVertical: 10, borderBottomWidth: 1, borderColor: b.line }}>
        <Pic shot={cover(t)} still radius={r.s} style={{ width: 44, height: 44 }} /><View style={{ flex: 1 }}><T kind="strong" lines={1}>{t.name}</T><T kind="small" color={b.quiet} lines={1}>{nameOf(t.owner, store.me.name)}</T></View><Icon name="chevron" size={20} color={b.quiet} />
      </Tap>
      <ScrollView ref={list} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingVertical: 10 }} onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}>
        {all.length ? all.map((m) => <Remark key={m.id} by={m.by} text={m.text} ago={m.ago} owner={m.by === t.owner} />) : <Empty title="Пока никто не спросил" text="Начни с простого: откуда она взялась?" />}
      </ScrollView>
      {ready.length > 0 && <Strip style={{ paddingBottom: 10 }}>{ready.map((q) => <Chip key={q.q} text={q.q} onPress={() => say(q.q)} />)}</Strip>}
      <Composer value={text} onChange={setText} onSend={() => text.trim() && say(text.trim())} hint="Спросить или ответить" />
    </KeyboardAvoidingView>
  );
}
