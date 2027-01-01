import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { c } from '@/theme';

/** Размер экрана приложения. На широком вебе это телефон 390×844 по центру. */
type Size = { w: number; h: number; top: number; bottom: number };
const Ctx = createContext<Size>({ w: 390, h: 844, top: 16, bottom: 14 });
export const useFrame = () => useContext(Ctx);

export function Frame({ children }: { children: ReactNode }) {
  const win = useWindowDimensions();
  const inset = useSafeAreaInsets();
  const desk = Platform.OS === 'web' && win.width > 520;
  const w = desk ? 390 : win.width;
  const h = desk ? Math.min(844, win.height - 32) : win.height;
  const size = useMemo(
    () => ({ w, h, top: desk ? 16 : Math.max(inset.top + 4, 16), bottom: desk ? 14 : Math.max(inset.bottom, 14) }),
    [w, h, desk, inset.top, inset.bottom],
  );
  return (
    <View style={{ flex: 1, backgroundColor: desk ? '#1c1d1a' : c.back, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: w, height: h, overflow: 'hidden', borderRadius: desk ? 44 : 0, backgroundColor: c.back }}>
        <Ctx.Provider value={size}>{children}</Ctx.Provider>
      </View>
    </View>
  );
}
