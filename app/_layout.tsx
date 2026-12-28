import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useMemo } from 'react';
import 'react-native-reanimated';

import { THEME_SEED_COLOR } from '@/components/MaterialHost';
import MiniPlayer from '@/components/MiniPlayer';
import YTplayer from '@/components/YTplayer';
import { usePlayerStore } from '@/zustand/playerStore';
import { useThemeStore } from '@/zustand/themeStore';
import { getMaterialColors } from '@expo/ui/jetpack-compose';
import { StatusBar } from 'expo-status-bar';
import { BackHandler, View } from 'react-native';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary
} from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const colorScheme = useThemeStore((state) => state.colorScheme);
  const isPlayerVisible = usePlayerStore((state) => state.isPlayerVisible);
  const setIsPlayerVisible = usePlayerStore((state) => state.setIsPlayerVisible);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (usePlayerStore.getState().isPlayerVisible) {
        setIsPlayerVisible(false);
        return true;
      }
      return false;
    });

    return () => subscription.remove();
  }, [setIsPlayerVisible]);

  const navigationTheme = useMemo(() => {
    const colors = getMaterialColors({
      scheme: colorScheme,
      seedColor: THEME_SEED_COLOR,
    });
    const baseTheme = colorScheme === 'dark' ? DarkTheme : DefaultTheme;

    return {
      ...baseTheme,
      colors: {
        ...baseTheme.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.surfaceContainer,
        text: colors.onSurface,
        border: colors.outlineVariant,
        notification: colors.error,
      },
    };
  }, [colorScheme]);

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      
      <View style={{ position: "absolute", height: "100%", width: "100%" }}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="search" options={{ headerShown: false }} />
          <Stack.Screen name="searchview/[term]" options={{ headerShown: false }} />
          <Stack.Screen name="playlistview/[playlistId]" options={{ headerShown: false }} />
          <Stack.Screen name="channel/[videoId]" options={{ headerShown: false }} />
          <Stack.Screen name="history" options={{ headerShown: false }} />
          <Stack.Screen name="suggestions" options={{ headerShown: false }} />
        </Stack>
        <MiniPlayer />
      </View>
      <View style={{ position: "absolute", height: "100%", width: "100%", zIndex: isPlayerVisible ? 1 : -1 }}>
        <YTplayer />
      </View>
      

    </ThemeProvider>
  );
}
