import {
  Card,
  Column,
  getMaterialColors,
  Icon,
  LazyColumn,
  ListItem,
  ModalBottomSheet,
  type ModalBottomSheetRef,
  Spacer,
  Surface,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  clickable,
  fillMaxSize,
  fillMaxWidth,
  padding,
  paddingAll,
} from '@expo/ui/jetpack-compose/modifiers';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';

import { Yt } from '@/api';
import type { PlaylistType } from '@/api/types_api';
import AppBar from '@/components/Appbar';
import { MaterialHost, THEME_SEED_COLOR } from '@/components/MaterialHost';
import { MINI_PLAYER_HEIGHT } from '@/components/MiniPlayer';
import { CreatePlaylistDialog } from '@/components/playlist/CreatePlaylistDialog';
import { PlaylistCard } from '@/components/playlist/PlaylistCard';
import { PlaylistSearchBar } from '@/components/playlist/PlaylistSearchBar';
import { useAppDataStore } from '@/zustand/appDataStore';
import { usePlayerStore } from '@/zustand/playerStore';
import { useThemeStore } from '@/zustand/themeStore';

const DELETE_ICON = require('@/assets/icons/ic_delete.xml');

export default function PlaylistScreen() {
  const router = useRouter();
  const playlists = useAppDataStore((s) => s.playlists);
  const addPlaylist = useAppDataStore((s) => s.addPlaylist);
  const createCustomPlaylist = useAppDataStore((s) => s.createCustomPlaylist);
  const removePlaylist = useAppDataStore((s) => s.removePlaylist);
  const hasMiniPlayer = usePlayerStore((s) => Boolean(s.videoId));
  const colorScheme = useThemeStore((s) => s.colorScheme);

  const [isValidating, setIsValidating] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedPlaylist, setSelectedPlaylist] = useState<PlaylistType | null>(null);

  const sheetRef = useRef<ModalBottomSheetRef>(null);

  const colors = useMemo(
    () =>
      getMaterialColors({
        scheme: colorScheme,
        seedColor: THEME_SEED_COLOR,
      }),
    [colorScheme],
  );

  const handleClearError = useCallback(() => {
    setLinkError(null);
  }, []);

  const handleSubmitLink = useCallback(
    async (url: string): Promise<boolean> => {
      setIsValidating(true);
      setLinkError(null);
      try {
        const playlist = await Yt.validatePlaylistLink(url);
        if (!playlist) {
          setLinkError('Invalid YouTube playlist link.');
          return false;
        }
        const added = addPlaylist(playlist);
        if (!added) {
          setLinkError('This playlist is already saved.');
          return false;
        }
        return true;
      } catch {
        setLinkError('Could not validate playlist link.');
        return false;
      } finally {
        setIsValidating(false);
      }
    },
    [addPlaylist],
  );

  const handleOpenCreateDialog = useCallback(() => {
    setIsCreateDialogOpen(true);
  }, []);

  const handleDismissCreateDialog = useCallback(() => {
    setIsCreateDialogOpen(false);
  }, []);

  const handleCreatePlaylist = useCallback(
    (title: string) => {
      createCustomPlaylist(title);
      setIsCreateDialogOpen(false);
    },
    [createCustomPlaylist],
  );

  const handleSelectPlaylist = useCallback(
    (item: PlaylistType) => {
      router.push(`/playlistview/${item.playlistId}` as any);
    },
    [router],
  );

  const handleLongPressPlaylist = useCallback((item: PlaylistType) => {
    setSelectedPlaylist(item);
  }, []);

  const closeSheet = useCallback(async () => {
    if (sheetRef.current) {
      await sheetRef.current.hide();
    }
    setSelectedPlaylist(null);
  }, []);

  const handleRemovePlaylist = useCallback(() => {
    if (!selectedPlaylist) return;
    removePlaylist(selectedPlaylist.playlistId);
    void closeSheet();
  }, [selectedPlaylist, removePlaylist, closeSheet]);

  const keyExtractor = useCallback((item: PlaylistType) => item.playlistId, []);

  const renderItem = useCallback(
    ({ item }: { item: PlaylistType }) => (
      <PlaylistCard
        item={item}
        primaryColor={colors.primary}
        onPrimaryColor={colors.onPrimary}
        subtitleColor={colors.onSurfaceVariant}
        onPress={() => handleSelectPlaylist(item)}
        onLongPress={() => handleLongPressPlaylist(item)}
      />
    ),
    [
      colors.primary,
      colors.onPrimary,
      colors.onSurfaceVariant,
      handleSelectPlaylist,
      handleLongPressPlaylist,
    ],
  );

  return (
    <MaterialHost style={{ flex: 1 }}>
      <Surface modifiers={[fillMaxSize()]}>
        <Column modifiers={[fillMaxSize()]}>
          <AppBar title="Playlist" />

          <PlaylistSearchBar
            containerColor={colors.surfaceContainerHighest}
            placeholderColor={colors.onSurfaceVariant}
            errorColor={colors.error}
            isValidating={isValidating}
            errorMessage={linkError}
            onClearError={handleClearError}
            onSubmitLink={handleSubmitLink}
            onOpenCreateDialog={handleOpenCreateDialog}
          />

          {/* <Text
            maxLines={1}
            overflow="ellipsis"
            style={{ typography: 'titleLarge', fontWeight: 'bold' }}
            modifiers={[padding(16, 16, 16, 12)]}>
            Playlists
          </Text> */}
          <Spacer modifiers={[padding(16, 16, 16, 12)]} />

          {playlists.length === 0 ? (
            <Column
              modifiers={[fillMaxSize(), paddingAll(24)]}
              verticalArrangement="center"
              horizontalAlignment="center">
              <Text
                color={colors.onSurfaceVariant}
                style={{ typography: 'bodyLarge', textAlign: 'center' }}>
                No playlists yet. Paste a YouTube playlist link above or tap + to create one.
              </Text>
            </Column>
          ) : (
            <LazyColumn
              verticalArrangement={{ spacedBy: 12 }}
              contentPadding={{
                start: 16,
                end: 16,
                bottom: hasMiniPlayer ? MINI_PLAYER_HEIGHT + 24 : 24,
              }}
              modifiers={[fillMaxSize()]}>
              <LazyColumn.Items
                data={playlists}
                keyExtractor={keyExtractor}
                estimatedItemSize={100}>
                {renderItem}
              </LazyColumn.Items>
            </LazyColumn>
          )}
        </Column>

        <CreatePlaylistDialog
          visible={isCreateDialogOpen}
          errorColor={colors.error}
          onDismiss={handleDismissCreateDialog}
          onCreate={handleCreatePlaylist}
        />

        {selectedPlaylist ? (
          <ModalBottomSheet
            ref={sheetRef}
            onDismissRequest={() => setSelectedPlaylist(null)}>
            <Column modifiers={[fillMaxWidth(), padding(16, 0, 16, 16)]}>
              <Text
                maxLines={1}
                overflow="ellipsis"
                style={{ typography: 'titleMedium', fontWeight: 'bold' }}
                modifiers={[padding(4, 0, 4, 12)]}>
                {selectedPlaylist.title}
              </Text>
              <Card modifiers={[fillMaxWidth()]}>
                <ListItem
                  colors={{ containerColor: 'transparent' }}
                  modifiers={[fillMaxWidth(), clickable(handleRemovePlaylist)]}>
                  <ListItem.LeadingContent>
                    <Icon
                      source={DELETE_ICON}
                      tint={colors.error}
                      contentDescription="Remove"
                    />
                  </ListItem.LeadingContent>
                  <ListItem.HeadlineContent>
                    <Text color={colors.error} style={{ typography: 'bodyLarge' }}>
                      Remove
                    </Text>
                  </ListItem.HeadlineContent>
                </ListItem>
              </Card>
            </Column>
          </ModalBottomSheet>
        ) : null}
      </Surface>
    </MaterialHost>
  );
}
