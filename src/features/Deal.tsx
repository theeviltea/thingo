import { View } from 'react-native';
import { router } from 'expo-router';

import { Glass } from '@/components/Glass';
import { Photo } from '@/components/Photo';
import { useSheets } from '@/components/Sheets';
import { Icon, T, Tap } from '@/components/ui';
import { personOf, useStore, type Deal } from '@/data/store';
import { cover } from '@/data/things';
import { buzz } from '@/lib';
import { c, font } from '@/theme';
import { useLook } from '@/theme/look';

/** Что сейчас с обменом, коротко. */
export const stateOf = (d: Deal) => ({ wait: d.from === 'me' ? 'Ждём ответа' : 'Ждёт тебя', yes: 'По рукам', done: 'Обменялись', no: 'Не сложилось', off: 'Уже неактуально' })[d.state];

const W = 264;

/** Обмен внутри переписки: что на что, где сейчас и что можно сделать. Меняется на месте, новых сообщений не плодит. */
export function DealCard({ deal }: { deal: Deal }) {
  const look = useLook();
  const store = useStore();
  const { sure } = useSheets();
  const mine = store.things.find((t) => t.id === deal.mine);
  const theirs = store.things.find((t) => t.id === deal.theirs);
  const who = personOf(deal.who);
  if (!mine || !theirs) return <View style={{ borderRadius: 22, padding: 16, backgroundColor: look.bubble }}><T color={look.quiet}>Вещи уже нет</T></View>;
  const over = deal.state === 'no' || deal.state === 'off';
  const ask = deal.state === 'wait' && deal.from !== 'me';
  const title = ask ? `${who.name} предлагает обмен` : stateOf(deal);
  const note = deal.state === 'yes' ? 'Встретитесь, отметь здесь. Вещи переедут вместе с историями' : deal.state === 'done' ? `Теперь у тебя «${theirs.name}»` : `«${theirs.name}» за «${mine.name}»`;
  const half = (W - 12 - 4) / 2;
  const open = (id: string) => router.push({ pathname: '/t/[id]', params: { id } });
  return (
    <View style={{ width: W, borderRadius: 28, backgroundColor: look.cell, padding: 6, gap: 4 }}>
      <View style={{ flexDirection: 'row', gap: 4, opacity: over ? 0.45 : 1 }}>
        {[mine, theirs].map((t, k) => (
          <Tap key={t.id} label={`${k ? 'Получаешь' : 'Отдаёшь'}: ${t.name}`} onPress={() => open(t.id)} style={{ width: half, height: 148, borderRadius: 22, overflow: 'hidden', backgroundColor: cover(t).bg }}>
            <Photo shot={cover(t)} w={half} h={148} mode="tile" />
          </Tap>
        ))}
        <View pointerEvents="none" style={{ position: 'absolute', left: half + 2 - 22, top: 52 }}>
          <Glass tone="mid" radius={22} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name={deal.state === 'done' ? 'tick' : 'swapH'} size={22} color={c.paper} /></Glass>
        </View>
      </View>
      <View style={{ paddingHorizontal: 10, paddingTop: 8, paddingBottom: 10, gap: 3 }}>
        <T style={{ fontFamily: font.medium, fontSize: 16, lineHeight: 21 }}>{title}</T>
        <T kind="note" color={look.quiet}>{note}</T>
      </View>
      {(deal.state === 'wait' || deal.state === 'yes') && (
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {ask && <Act text="Давай" main onPress={() => { buzz(true); store.answer(deal.id, true); }} />}
          {ask && <Act text="Нет" onPress={() => store.answer(deal.id, false)} />}
          {deal.state === 'yes' && <Act text="Обменялись" main onPress={() => sure({ title: 'Уже обменялись?', note: `«${mine.name}» уедет к новому хозяину вместе с историями`, yes: 'Да, вещь у меня', go: () => { buzz(true); store.finish(deal.id); store.say('Поздравляем с обновкой'); } })} />}
          {!ask && <Act text="Отменить" onPress={() => store.recall(deal.id)} />}
        </View>
      )}
    </View>
  );
}

function Act({ text, main, onPress }: { text: string; main?: boolean; onPress: () => void }) {
  const look = useLook();
  return (
    <View style={{ flex: 1 }}>
      <Tap label={text} onPress={onPress} style={{ height: 44, borderRadius: 22, backgroundColor: main ? look.ink : look.press, alignItems: 'center', justifyContent: 'center' }}>
        <T lines={1} color={main ? look.onInk : look.ink} style={{ fontFamily: font.medium }}>{text}</T>
      </Tap>
    </View>
  );
}

/** Все живые обмены одной лентой над переписками: сразу видно, где ждут тебя. */
export function DealStrip({ deals }: { deals: Deal[] }) {
  const look = useLook();
  const store = useStore();
  return deals.map((d) => {
    const pair = [d.mine, d.theirs].flatMap((id) => store.things.find((t) => t.id === id) ?? []);
    if (pair.length < 2) return null;
    const hot = d.state === 'yes' || d.from !== 'me';
    return (
      <Tap key={d.id} label={`Обмен, ${personOf(d.who).name}: ${stateOf(d)}`} onPress={() => router.push({ pathname: '/chat/[who]', params: { who: d.who } })} style={{ width: 148, borderRadius: 28, backgroundColor: look.cell, padding: 6, gap: 2 }}>
        <View style={{ flexDirection: 'row', gap: 3 }}>
          {pair.map((t) => <View key={t.id} style={{ width: 66.5, height: 84, borderRadius: 22, overflow: 'hidden', backgroundColor: cover(t).bg }}><Photo shot={cover(t)} w={66.5} h={84} mode="tile" /></View>)}
        </View>
        <View style={{ paddingHorizontal: 8, paddingTop: 7, paddingBottom: 6, gap: 1 }}>
          <T lines={1} color={hot ? look.ink : look.quiet} style={{ fontFamily: font.medium }}>{stateOf(d)}</T>
          <T kind="note" color={look.quiet} lines={1}>{personOf(d.who).name}</T>
        </View>
      </Tap>
    );
  });
}
