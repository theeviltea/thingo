import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';

import { useStore } from '@/data/store';
import { useLook } from '@/theme/look';

import { useFrame } from './Frame';
import { Glass } from './Glass';
import { T } from './ui';

/** Сверху, под кругами: внизу плашка и слова, их не закрываем. */
export function Toast() {
  const { toast } = useStore();
  const { top } = useFrame();
  const look = useLook();
  if (!toast) return null;
  return (
    <Animated.View pointerEvents="none" role="status" entering={FadeInUp.duration(220)} exiting={FadeOutUp.duration(180)} style={{ position: 'absolute', left: 24, right: 24, top: top + 60, zIndex: 20, alignItems: 'center' }}>
      <Glass tone={look.tone} radius={24} style={{ minHeight: 48, paddingHorizontal: 20, justifyContent: 'center' }}>
        <T>{toast}</T>
      </Glass>
    </Animated.View>
  );
}
