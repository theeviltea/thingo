import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Onest_400Regular, Onest_500Medium, Onest_600SemiBold, useFonts } from '@expo-google-fonts/onest';
import { router, Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Frame } from '@/components/Frame';
import { Sheets } from '@/components/Sheets';
import { Toast } from '@/components/Toast';
import { StoreProvider } from '@/data/store';
import { versionAt } from '@/hub/versions';
import { LookProvider, useLook } from '@/theme/look';

SplashScreen.preventAutoHideAsync();

export default function Root() {
  return <LookProvider><Layout /></LookProvider>;
}

function Layout() {
  const look = useLook();
  const [ready, failed] = useFonts({ Onest_400Regular, Onest_500Medium, Onest_600SemiBold });
  const path = usePathname();
  useEffect(() => {
    if (ready || failed) SplashScreen.hideAsync();
  }, [ready, failed]);
  if (!ready && !failed) return <View style={{ flex: 1, backgroundColor: look.back }} />;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StoreProvider>
          <Frame free={path === '/'} title={versionAt(path)} onOut={() => router.dismissTo('/')}>
            <Sheets>
              <StatusBar style={look.light ? 'dark' : 'light'} />
              <Stack screenOptions={{ headerShown: false, animation: Platform.OS === 'web' ? 'none' : 'fade', contentStyle: { backgroundColor: look.back } }} />
            </Sheets>
            <Toast />
          </Frame>
        </StoreProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
