import {
  getMaterialColors,
  Icon,
  NavigationBar,
  NavigationBarItem,
  Text,
} from '@expo/ui/jetpack-compose';
import { useMemo } from 'react';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLayoutStore } from '@/zustand/layoutStore';
import { useThemeStore } from '@/zustand/themeStore';
import { MaterialHost, THEME_SEED_COLOR } from './MaterialHost';

type BottomNavProps = {
  state: {
    index: number;
    routes: Array<{ key: string; name: string }>;
  };
  navigateToTab: (routeKey: string) => void;
};

const TAB_CONFIG: Record<string, { label: string; icon: number }> = {
  index: { label: 'Home', icon: require('@/assets/icons/ic_home.xml') },
  playlist: { label: 'Playlist', icon: require('@/assets/icons/ic_playlist_play.xml') },
  favorite: { label: 'Favorite', icon: require('@/assets/icons/ic_favorite.xml') },
  more: { label: 'More', icon: require('@/assets/icons/ic_more.xml') },
};

export default function BottomNav({ state, navigateToTab }: BottomNavProps) {
  const activeRoute = state.routes[state.index]?.name;
  const setTabBarHeight = useLayoutStore((s) => s.setTabBarHeight);
  const insets = useSafeAreaInsets();
  const bottomPadding =
    Platform.OS === 'android' && Number(Platform.Version) < 35
      ? insets.bottom
      : 0;
  const colorScheme = useThemeStore((s) => s.colorScheme);

  const colors = useMemo(
    () =>
      getMaterialColors({
        scheme: colorScheme,
        seedColor: THEME_SEED_COLOR,
      }),
    [colorScheme],
  );

  return (
    <View
      style={{
        width: '100%',
        paddingBottom: bottomPadding,
        backgroundColor: colors.surfaceContainer,
      }}
      onLayout={(event) => {
        setTabBarHeight(event.nativeEvent.layout.height);
      }}>
      <MaterialHost matchContents={{ vertical: true }} style={{ width: '100%' }}>
        <NavigationBar>
          {state.routes.map((route) => {
            const config = TAB_CONFIG[route.name];
            if (!config) return null;

            return (
              <NavigationBarItem
                key={route.key}
                selected={activeRoute === route.name}
                onClick={() => navigateToTab(route.key)}>
                {/* // onClick={() => navigateToTab(route.name)}> */}
                <NavigationBarItem.Icon>
                  <Icon source={config.icon} />
                </NavigationBarItem.Icon>
                <NavigationBarItem.Label>
                  <Text>{config.label}</Text>
                </NavigationBarItem.Label>
              </NavigationBarItem>
            );
          })}
        </NavigationBar>
      </MaterialHost>
    </View>
  );
}
