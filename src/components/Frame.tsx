import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { c, font } from '@/theme';
import { useLook } from '@/theme/look';

/** Размер экрана приложения. На широком вебе это телефон 390×844 по центру. */
type Size = { w: number; h: number; top: number; bottom: number };
const Ctx = createContext<Size>({ w: 390, h: 844, top: 16, bottom: 14 });
export const useFrame = () => useContext(Ctx);

/** `free`: экран во всё окно, без телефона. Так открывается выбор версий. */
export function Frame({ free, title, onOut, children }: { free?: boolean; /** Какая версия открыта. */ title?: string; onOut?: () => void; children: ReactNode }) {
  const look = useLook();
  const win = useWindowDimensions();
  const inset = useSafeAreaInsets();
  const desk = Platform.OS === 'web' && win.width > 520 && !free;
  const w = desk ? 390 : win.width;
  const h = desk ? Math.min(844, win.height - 32) : win.height;
  const size = useMemo(
    () => ({ w, h, top: desk ? 16 : Math.max(inset.top + 4, 16), bottom: desk ? 14 : Math.max(inset.bottom, 14) }),
    [w, h, desk, inset.top, inset.bottom],
  );
  return (
    <View style={{ flex: 1, backgroundColor: desk ? '#1c1d1a' : look.back, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: w, height: h, overflow: 'hidden', borderRadius: desk ? 44 : 0, backgroundColor: look.back, boxShadow: desk ? '0 0 0 1px #33352f' : undefined }}>
        <Ctx.Provider value={size}>{children}</Ctx.Provider>
      </View>
      {desk && win.width > 860 && onOut && (
        <Pressable role="link" aria-label="Все версии" onPress={onOut} style={{ position: 'absolute', left: 28, top: 24, paddingVertical: 10 }}>
          <Text style={{ fontFamily: font.medium, fontSize: 15, lineHeight: 20, color: c.paper }}>Все версии</Text>
          <Text style={{ fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: c.quiet }}>Сейчас открыта {title}</Text>
        </Pressable>
      )}
    </View>
  );
}
