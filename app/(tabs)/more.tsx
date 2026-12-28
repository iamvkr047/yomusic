import {
  Column,
  getMaterialColors,
  LazyColumn,
  Surface,
} from '@expo/ui/jetpack-compose';
import { fillMaxSize } from '@expo/ui/jetpack-compose/modifiers';
import Constants from 'expo-constants';
import { type Href, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { type ImageSourcePropType, Alert, Share } from 'react-native';

import AppBar from '@/components/Appbar';
import { MaterialHost, THEME_SEED_COLOR } from '@/components/MaterialHost';
import { MINI_PLAYER_HEIGHT } from '@/components/MiniPlayer';
import { AboutDialog } from '@/components/more/AboutDialog';
import { exportBackupFile, importBackupFile } from '@/components/more/backup';
import { formatCountryLabel } from '@/components/more/countries';
import { MoreListItem } from '@/components/more/MoreListItem';
import { PrivacyPolicyDialog } from '@/components/more/PrivacyPolicyDialog';
import { RegionPickerDialog } from '@/components/more/RegionPickerDialog';
import { ThemePickerDialog } from '@/components/more/ThemePickerDialog';
import { YourDataDialog } from '@/components/more/YourDataDialog';
import { UpdateDialog } from '@/components/UpdateDialog';
import { checkForAppUpdate, type UpdateInfo } from '@/lib/checkUpdate';
import { useAppDataStore } from '@/zustand/appDataStore';
import { usePlayerStore } from '@/zustand/playerStore';
import { useThemeStore } from '@/zustand/themeStore';

const LANGUAGE_ICON = require('@/assets/icons/ic_language.xml');
const DARK_MODE_ICON = require('@/assets/icons/ic_dark_mode.xml');
const LIGHT_MODE_ICON = require('@/assets/icons/ic_light_mode.xml');
const ARCHIVE_ICON = require('@/assets/icons/ic_archive.xml');
const HISTORY_ICON = require('@/assets/icons/ic_history.xml');
const MUSIC_NOTE_ICON = require('@/assets/icons/ic_music_note.xml');
const SHARE_ICON = require('@/assets/icons/ic_share.xml');
const UPDATE_ICON = require('@/assets/icons/ic_update.xml');
const POLICY_ICON = require('@/assets/icons/ic_policy.xml');
const LOGO_ICON = require('@/assets/icons/logo.xml');

const SHARE_MESSAGE =
  'Download YoMusic - The Youtube Music player Client for android! - https://yomusic.vercel.app';

type MoreMenuItem = {
  id: string;
  title: string;
  subtitle: string;
  icon: ImageSourcePropType;
  onPress: () => void;
};

export default function MoreScreen() {
  const router = useRouter();
  const country = useAppDataStore((s) => s.country);
  const setCountry = useAppDataStore((s) => s.setCountry);
  const colorScheme = useThemeStore((s) => s.colorScheme);
  const setColorScheme = useThemeStore((s) => s.setColorScheme);
  const hasMiniPlayer = usePlayerStore((s) => Boolean(s.videoId));

  const [isRegionDialogOpen, setIsRegionDialogOpen] = useState(false);
  const [isThemeDialogOpen, setIsThemeDialogOpen] = useState(false);
  const [isYourDataDialogOpen, setIsYourDataDialogOpen] = useState(false);
  const [isPrivacyDialogOpen, setIsPrivacyDialogOpen] = useState(false);
  const [isAboutDialogOpen, setIsAboutDialogOpen] = useState(false);
  const [isUpdateDialogOpen, setIsUpdateDialogOpen] = useState(false);
  const [checkedUpdateInfo, setCheckedUpdateInfo] = useState<UpdateInfo | null>(null);
  const setUpdateInfo = useAppDataStore((s) => s.setUpdateInfo);

  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const isDark = colorScheme === 'dark';

  const colors = useMemo(
    () =>
      getMaterialColors({
        scheme: colorScheme,
        seedColor: THEME_SEED_COLOR,
      }),
    [colorScheme],
  );

  const handleShareApp = useCallback(async () => {
    try {
      await Share.share({
        title: 'Share YoMusic',
        message: SHARE_MESSAGE,
      });
    } catch (error) {
      console.log('[More] Share App failed:', error);
    }
  }, []);

  const handleExportData = useCallback(async () => {
    const { playlists, favorites } = useAppDataStore.getState();
    const result = await exportBackupFile(playlists, favorites);

    if (result.status === 'exported') {
      Alert.alert(
        'Backup Exported',
        `Saved ${result.fileName} with ${playlists.length} playlist(s) and ${favorites.length} favorite(s).`,
      );
    } else if (result.status === 'error') {
      Alert.alert('Export Failed', result.error);
    }
  }, []);

  const handleImportData = useCallback(async () => {
    const result = await importBackupFile();

    if (result.status === 'success') {
      useAppDataStore
        .getState()
        .importData(result.data.playlists, result.data.favourites);
      Alert.alert(
        'Backup Imported',
        `Restored ${result.data.playlists.length} playlist(s) and ${result.data.favourites.length} favorite(s).`,
      );
    } else if (result.status === 'error') {
      Alert.alert('Import Failed', result.error);
    }
  }, []);

  const handleCheckForUpdates = useCallback(async () => {
    try {
      const info = await checkForAppUpdate();
      setUpdateInfo(info);
      setCheckedUpdateInfo(info);
      setIsUpdateDialogOpen(true);
    } catch (error) {
      Alert.alert(
        'Update Check Failed',
        error instanceof Error
          ? error.message
          : 'Could not check for updates right now.',
      );
    }
  }, [setUpdateInfo]);

  const menuItems = useMemo<MoreMenuItem[]>(
    () => [
      {
        id: 'region',
        title: 'Region',
        subtitle: formatCountryLabel(country),
        icon: LANGUAGE_ICON,
        onPress: () => setIsRegionDialogOpen(true),
      },
      {
        id: 'theme',
        title: 'App Theme',
        subtitle: isDark ? 'Dark' : 'Light',
        icon: isDark ? DARK_MODE_ICON : LIGHT_MODE_ICON,
        onPress: () => setIsThemeDialogOpen(true),
      },
      {
        id: 'your_data',
        title: 'Your Data',
        subtitle: 'Import or export playlists and favorites',
        icon: ARCHIVE_ICON,
        onPress: () => setIsYourDataDialogOpen(true),
      },
      {
        id: 'history',
        title: 'History',
        subtitle: 'View recently played songs',
        icon: HISTORY_ICON,
        onPress: () => router.push('/history' as Href),
      },
      {
        id: 'manage_suggestions',
        title: 'Manage Suggestions',
        subtitle: 'View keep listening songs',
        icon: MUSIC_NOTE_ICON,
        onPress: () => router.push('/suggestions' as Href),
      },
      {
        id: 'share_app',
        title: 'Share App',
        subtitle: 'Share YoMusic with friends',
        icon: SHARE_ICON,
        onPress: () => void handleShareApp(),
      },
      {
        id: 'check_updates',
        title: 'Check for Updates',
        subtitle: 'Check for a newer version of YoMusic',
        icon: UPDATE_ICON,
        onPress: () => void handleCheckForUpdates(),
      },
      {
        id: 'privacy_policy',
        title: 'Privacy Policy',
        subtitle: 'Read our privacy policy',
        icon: POLICY_ICON,
        onPress: () => setIsPrivacyDialogOpen(true),
      },
      {
        id: 'about',
        title: 'About',
        subtitle: `YoMusic v${appVersion}`,
        icon: LOGO_ICON,
        onPress: () => setIsAboutDialogOpen(true),
      },
    ],
    [country, isDark, appVersion, handleShareApp, handleCheckForUpdates, router],
  );

  const keyExtractor = useCallback((item: MoreMenuItem) => item.id, []);

  const renderItem = useCallback(
    ({ item, index }: { item: MoreMenuItem; index: number }) => (
      <MoreListItem
        title={item.title}
        subtitle={item.subtitle}
        icon={item.icon}
        iconTint={colors.primary}
        subtitleColor={colors.onSurfaceVariant}
        dividerColor={colors.outlineVariant}
        onPress={item.onPress}
        showDivider={index < menuItems.length - 1}
      />
    ),
    [colors.primary, colors.onSurfaceVariant, colors.outlineVariant, menuItems.length],
  );

  return (
    <MaterialHost style={{ flex: 1 }}>
      <Surface modifiers={[fillMaxSize()]}>
        <Column modifiers={[fillMaxSize()]}>
          <AppBar title="More" />

          <LazyColumn
            contentPadding={{
              bottom: hasMiniPlayer ? MINI_PLAYER_HEIGHT + 24 : 24,
            }}
            modifiers={[fillMaxSize()]}>
            <LazyColumn.Items
              data={menuItems}
              keyExtractor={keyExtractor}
              estimatedItemSize={72}>
              {renderItem}
            </LazyColumn.Items>
          </LazyColumn>
        </Column>

        <RegionPickerDialog
          visible={isRegionDialogOpen}
          selectedCode={country}
          onSelect={setCountry}
          onDismiss={() => setIsRegionDialogOpen(false)}
        />

        <ThemePickerDialog
          visible={isThemeDialogOpen}
          selectedTheme={colorScheme}
          onSelect={setColorScheme}
          onDismiss={() => setIsThemeDialogOpen(false)}
        />

        <YourDataDialog
          visible={isYourDataDialogOpen}
          subtitleColor={colors.onSurfaceVariant}
          onImport={() => void handleImportData()}
          onExport={() => void handleExportData()}
          onDismiss={() => setIsYourDataDialogOpen(false)}
        />

        <PrivacyPolicyDialog
          visible={isPrivacyDialogOpen}
          textColor={colors.onSurfaceVariant}
          onDismiss={() => setIsPrivacyDialogOpen(false)}
        />

        <AboutDialog
          visible={isAboutDialogOpen}
          version={appVersion}
          subtitleColor={colors.onSurfaceVariant}
          onDismiss={() => setIsAboutDialogOpen(false)}
        />

        <UpdateDialog
          visible={isUpdateDialogOpen}
          updateInfo={checkedUpdateInfo}
          isUpToDate={!checkedUpdateInfo?.isUpdateAvailable}
          textColor={colors.onSurfaceVariant}
          onDismiss={() => setIsUpdateDialogOpen(false)}
        />
      </Surface>
    </MaterialHost>
  );
}
