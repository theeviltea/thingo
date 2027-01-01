import { Platform, View } from 'react-native';
import { Onest_400Regular, Onest_500Medium, Onest_600SemiBold, Onest_700Bold, Onest_800ExtraBold, useFonts } from '@expo-google-fonts/onest';
import { Stack } from 'expo-router';

import { Say, SheetHost } from '@/b/Sheet';
import { Viewer } from '@/b/Pic';
import { BProvider } from '@/b/state';
import { usePaint } from '@/b/theme';
import { StoreProvider } from '@/data/store';

/** Danik 1.0 Beta. Свой вход, свои лайки и переписки: с соседней версией общие только люди, вещи и фото. */
export default function DanikLayout() {
  const b = usePaint();
  const [ready, failed] = useFonts({ Onest_400Regular, Onest_500Medium, Onest_600SemiBold, Onest_700Bold, Onest_800ExtraBold });
  if (!ready && !failed) return <View style={{ flex: 1, backgroundColor: b.bg }} />;
  return (
    <StoreProvider>
      <BProvider>
        <View style={{ flex: 1, backgroundColor: b.bg }}>
          <Stack screenOptions={{ headerShown: false, animation: Platform.OS === 'web' ? 'none' : 'default', contentStyle: { backgroundColor: b.bg } }} />
          <SheetHost />
          <Viewer />
          <Say />
        </View>
      </BProvider>
    </StoreProvider>
  );
}
