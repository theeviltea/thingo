import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';

import { spot, type Place } from '@/b/go';
import { usePaint } from '@/b/theme';

const ids: Record<string, Place> = { index: 'home', explore: 'explore', chats: 'chats', me: 'me' };

/** Четыре раздела живут одновременно: вернулся, и лента на том же месте. Панель рисует каждый экран сам. */
export default function DanikTabs() {
  const b = usePaint();
  useFocusEffect(useCallback(() => { spot.tabs = true; return () => { spot.tabs = false; }; }, []));
  return (
    <Tabs screenListeners={({ route }) => ({ focus: () => { spot.at = ids[route.name]; } })} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: b.bg }, animation: 'none' }} tabBar={() => null}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="explore" />
      <Tabs.Screen name="chats" />
      <Tabs.Screen name="me" />
    </Tabs>
  );
}
