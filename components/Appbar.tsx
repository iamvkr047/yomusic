import {
  getMaterialColors,
  Icon,
  IconButton,
  Text,
  TopAppBar,
} from '@expo/ui/jetpack-compose';
import { fillMaxWidth } from '@expo/ui/jetpack-compose/modifiers';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { THEME_SEED_COLOR } from '@/components/MaterialHost';
import { useAppDataStore } from '@/zustand/appDataStore';
import { useThemeStore } from '@/zustand/themeStore';

const LOGO_ICON = require('@/assets/icons/logo.xml');
const BACK_ICON = require('@/assets/icons/ic_arrow_back.xml');
const SEARCH_ICON = require('@/assets/icons/ic_search.xml');
const UPDATE_ICON = require('@/assets/icons/ic_update.xml');

type AppBarProps = {
  title?: string;
  hasBackBtn?: boolean;
  hasSearch?: boolean;
  canShowUpdate?: boolean;
  onUpdatePress?: () => void;
};

export default function AppBar({
  title = 'YoMusic',
  hasBackBtn = false,
  hasSearch = true,
  canShowUpdate = false,
  onUpdatePress,
}: AppBarProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const updateInfo = useAppDataStore((s) => s.updateInfo);
  const colorScheme = useThemeStore((s) => s.colorScheme);

  const colors = useMemo(
    () =>
      getMaterialColors({
        scheme: colorScheme,
        seedColor: THEME_SEED_COLOR,
      }),
    [colorScheme],
  );

  const showUpdateIcon = canShowUpdate && Boolean(updateInfo?.isUpdateAvailable);

  return (
    <TopAppBar
      windowInsets={{ top: insets.top, start: insets.left, end: insets.right }}
      modifiers={[fillMaxWidth()]}>
      <TopAppBar.NavigationIcon>
        {hasBackBtn ? (
          <IconButton onClick={() => router.back()}>
            <Icon source={BACK_ICON} contentDescription="Back" />
          </IconButton>
        ) : (
          <IconButton onClick={() => console.log('Home')}>
            <Icon source={LOGO_ICON} contentDescription="Home" />
          </IconButton>
        )}
      </TopAppBar.NavigationIcon>
      <TopAppBar.Title>
        <Text maxLines={1} overflow="ellipsis" style={{ typography: 'titleLarge' }}>
          {title}
        </Text>
      </TopAppBar.Title>
      {showUpdateIcon || hasSearch ? (
        <TopAppBar.Actions>
          {showUpdateIcon ? (
            <IconButton onClick={() => onUpdatePress?.()}>
              <Icon
                source={UPDATE_ICON}
                tint={colors.primary}
                contentDescription="Update available"
              />
            </IconButton>
          ) : null}
          {hasSearch ? (
            <IconButton onClick={() => router.navigate('/search')}>
              <Icon source={SEARCH_ICON} contentDescription="Search" />
            </IconButton>
          ) : null}
        </TopAppBar.Actions>
      ) : null}
    </TopAppBar>
  );
}
