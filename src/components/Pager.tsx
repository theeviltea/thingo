import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

type Props = {
  count: number;
  index: number;
  onIndex: (i: number) => void;
  /** Горизонтальный свайп: соседнее фото. */
  onSide?: (d: 1 | -1) => void;
  enabled: boolean;
  h: number;
  render: (i: number) => ReactNode;
};

/** Вертикальное листание вещей. Карточка идёт за пальцем и дотягивается сама. */
export function Pager({ count, index, onIndex, onSide, enabled, h, render }: Props) {
  const still = useReducedMotion();
  const [from] = useState(index);
  const at = useSharedValue(from);
  const y = useSharedValue(-from * h);

  const pan = Gesture.Pan()
    .enabled(enabled)
    .activeOffsetY([-10, 10])
    .failOffsetX([-24, 24])
    .onUpdate((e) => {
      const edge = (at.get() === 0 && e.translationY > 0) || (at.get() === count - 1 && e.translationY < 0);
      y.set(-at.get() * h + e.translationY * (edge ? 0.25 : 1));
    })
    .onEnd((e) => {
      const push = e.translationY + e.velocityY * 0.18;
      const step = push < -h * 0.2 ? 1 : push > h * 0.2 ? -1 : 0;
      const next = Math.min(count - 1, Math.max(0, at.get() + step));
      if (next !== at.get()) {
        at.set(next);
        scheduleOnRN(onIndex, next);
      }
      y.set(withTiming(-next * h, { duration: still ? 0 : 420, easing: Easing.bezier(0.2, 0.8, 0.2, 1) }));
    });

  const side = Gesture.Pan()
    .enabled(enabled && !!onSide)
    .activeOffsetX([-18, 18])
    .failOffsetY([-14, 14])
    .onEnd((e) => {
      if (onSide && Math.abs(e.translationX) > 30) scheduleOnRN(onSide, e.translationX < 0 ? 1 : -1);
    });

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));

  return (
    <GestureDetector gesture={Gesture.Race(pan, side)} touchAction="none">
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: h * count }, style]}>
        {Array.from({ length: count }, (_, k) =>
          Math.abs(k - index) < 2 ? (
            <View key={k} style={{ position: 'absolute', left: 0, right: 0, top: k * h, height: h, overflow: 'hidden' }}>{render(k)}</View>
          ) : null,
        )}
      </Animated.View>
    </GestureDetector>
  );
}
