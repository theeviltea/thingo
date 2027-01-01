import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { useStore } from '@/data/store';

import { useFrame } from './Frame';
import { Glass } from './Glass';
import { T } from './ui';

export function Toast() {
  const { toast } = useStore();
  const { bottom } = useFrame();
  if (!toast) return null;
  return (
    <Animated.View pointerEvents="none" role="status" entering={FadeInDown.duration(220)} exiting={FadeOutDown.duration(180)} style={{ position: 'absolute', left: 24, right: 24, bottom: bottom + 92, zIndex: 20, alignItems: 'center' }}>
      <Glass tone="mid" radius={24} style={{ minHeight: 48, paddingHorizontal: 20, justifyContent: 'center' }}>
        <T>{toast}</T>
      </Glass>
    </Animated.View>
  );
}
