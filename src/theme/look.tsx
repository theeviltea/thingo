import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';

import { looks, type Look } from './index';

/** Как выбрано в настройках. `auto`: как на телефоне. */
export type Mode = 'dark' | 'light' | 'auto';
export const modes: { id: Mode; text: string }[] = [
  { id: 'dark', text: 'Тёмная' },
  { id: 'light', text: 'Светлая' },
  { id: 'auto', text: 'Системная' },
];

type Theme = { mode: Mode; setMode: (m: Mode) => void; light: boolean };
const Ctx = createContext<Theme>({ mode: 'dark', setMode: () => {}, light: false });

/** Одна тема на обе версии: переключил в одной, вторая откроется такой же. */
export function LookProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>('dark');
  const phone = useColorScheme();
  // Клавиатура, меню и окна телефона должны совпадать с приложением.
  useEffect(() => {
    if (Platform.OS !== 'web') Appearance.setColorScheme(mode === 'auto' ? 'unspecified' : mode);
  }, [mode]);
  const light = mode === 'light' || (mode === 'auto' && phone === 'light');
  const value = useMemo(() => ({ mode, setMode, light }), [mode, light]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useMode = () => useContext(Ctx);
export const useLook = (): Look => looks[useContext(Ctx).light ? 'light' : 'dark'];
