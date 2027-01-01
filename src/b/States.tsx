import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { catalog, type Thing } from '@/data/things';

import { Post } from './cards';

import { goBack } from './go';
import { ThingBody } from './ThingPage';
import { PAD, usePaint } from './theme';
import { Bar, Head, Line, T, Tabs } from './ui';

type Kind = 'min' | 'tale' | 'live';

const base = catalog.find((t) => t.id === 'jimgreen')!;
const [fresh, first] = base.stories;
/** Одна и та же вещь в три момента. Форма добавления во всех случаях одна. */
const stages: Record<Kind, { text: string; note: string; t: Thing }> = {
  min: {
    text: 'Минимум',
    note: 'Одно фото, название, категория и подпись. Ничего не просим дописать.',
    t: { ...base, id: 'demo-min', name: 'Мои Jim Green', ago: 'сейчас', likes: 0, comments: [], open: false, talk: [], stories: [{ id: 'demo-min-1', by: 'danik', year: 2027, title: 'Любимые ботинки', shots: [fresh.shots[0]] }] },
  },
  tale: {
    text: 'С историей',
    note: 'Хозяин добавил снимки и рассказал, что было. Пошли вопросы.',
    t: { ...base, id: 'demo-tale', likes: 31, comments: base.comments?.slice(0, 1), talk: [], stories: [{ ...fresh, id: 'demo-tale-1' }] },
  },
  live: {
    text: 'Живёт дальше',
    note: 'Та же вещь позже: истории разных лет складываются в хронологию.',
    t: { ...base, id: 'demo-live', talk: [], stories: [{ ...fresh, id: 'demo-live-2' }, { ...first, id: 'demo-live-1' }] },
  },
};

/** Для показа: как одна карточка растёт вместе с вещью. */
export function States() {
  const b = usePaint();
  const [at, setAt] = useState<Kind>('min');
  const { t, note } = stages[at];
  return (
    <View style={{ flex: 1, backgroundColor: b.bg }}>
      <Bar title="Три состояния вещи" onBack={goBack()} />
      <Tabs items={(Object.keys(stages) as Kind[]).map((id) => ({ id, text: stages[id].text }))} at={at} onPick={setAt} />
      <ScrollView key={at} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}>
        <T color={b.soft} style={{ paddingHorizontal: PAD, paddingVertical: 14 }}>{note} Демо-данные</T>
        <Line />
        <View pointerEvents="none"><Head text="В ленте" /><Post t={t} flat /></View>
        <Line />
        <View style={{ pointerEvents: 'none' }}><Head text="На своей странице" /><ThingBody t={t} demo /></View>
      </ScrollView>
    </View>
  );
}
