import { Pressable, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { buzz } from '@/lib';
import { ease, font, inkOn, type Tone } from '@/theme';
import { useLook } from '@/theme/look';

import { Glass } from './Glass';
import { T } from './ui';

type Item<K extends string> = { id: K; text: string; n?: number };

/** Переключатель внутри экрана: «Для тебя / Подписки», «Вещи / Истории». Бегунок цвета текста, лайм не трогаем. */
export function Segment<K extends string>({ items, on, onPick, width, tone: asked, flat }: { items: Item<K>[]; on: K; onPick: (k: K) => void; width: number; tone?: Tone; /** Стоит внутри группы. */ flat?: boolean }) {
  const still = useReducedMotion();
  const look = useLook();
  const tone = asked ?? look.tone;
  const w = (width - 10) / items.length;
  const k = items.findIndex((x) => x.id === on);
  return (
    <Glass tone={tone} flat={flat} radius={24} style={{ width, height: 48, padding: 4 }}>
      <Animated.View style={{ position: 'absolute', top: 5, left: 5 + k * w, width: w, height: 38, borderRadius: 19, backgroundColor: look.ink, transitionProperty: 'left', transitionDuration: still ? 0 : 260, transitionTimingFunction: ease }} />
      <View role="tablist" style={{ flex: 1, flexDirection: 'row' }}>
        {items.map((x) => {
          const sel = x.id === on;
          return (
            <Pressable key={x.id} role="tab" aria-selected={sel} aria-label={x.n === undefined ? x.text : `${x.text}, ${x.n}`} onPress={() => { buzz(); onPick(x.id); }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <T lines={1} color={sel ? look.onInk : inkOn(tone)} style={{ fontFamily: font.medium }}>{x.text}</T>
              {x.n !== undefined && <T lines={1} color={sel ? look.onInkQuiet : look.quiet} style={{ fontFamily: font.medium }}>{x.n}</T>}
            </Pressable>
          );
        })}
      </View>
    </Glass>
  );
}
