import {
  Button,
  Card,
  CircularProgressIndicator,
  Column,
  getMaterialColors,
  HorizontalDivider,
  Icon,
  LazyColumn,
  ListItem,
  LoadingIndicator,
  ModalBottomSheet,
  type ModalBottomSheetRef,
  OutlinedButton,
  Row,
  Spacer,
  Surface,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  clickable,
  fillMaxSize,
  fillMaxWidth,
  height,
  padding,
  paddingAll,
  size,
} from '@expo/ui/jetpack-compose/modifiers';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Share } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Yt } from '@/api';
import type { VideoType } from '@/api/types_api';
import AppBar from '@/components/Appbar';
import { MaterialHost, THEME_SEED_COLOR } from '@/components/MaterialHost';
import { MINI_PLAYER_HEIGHT } from '@/components/MiniPlayer';
import { PlaylistHeader } from '@/components/playlist/PlaylistHeader';
import { PlaylistVideoItem } from '@/components/playlist/PlaylistVideoItem';
import { useAppDataStore } from '@/zustand/appDataStore';
import { usePlayerStore } from '@/zustand/playerStore';
import { usePlaylistCacheStore } from '@/zustand/playlistCacheStore';
import { useThemeStore } from '@/zustand/themeStore';

const PLAY_NEXT_ICON = require('@/assets/icons/ic_queue_music.xml');
const DELETE_ICON = require('@/assets/icons/ic_delete.xml');

export default function PlaylistViewScreen() {
  const { playlistId } = useLocalSearchParams<{ playlistId: string }>();
  const id = typeof playlistId === 'string' ? playlistId : '';
  const insets = useSafeAreaInsets();

  const playlists = useAppDataStore((s) => s.playlists);
  const addPlaylist = useAppDataStore((s) => s.addPlaylist);
  const removePlaylist = useAppDataStore((s) => s.removePlaylist);
  const removeVideoFromPlaylist = useAppDataStore((s) => s.removeVideoFromPlaylist);
  const loadVideo = usePlayerStore((s) => s.loadVideo);
  const addToPlayNext = usePlayerStore((s) => s.addToPlayNext);
  const hasMiniPlayer = usePlayerStore((s) => Boolean(s.videoId));
  const colorScheme = useThemeStore((s) => s.colorScheme);

  const savedPlaylist = useMemo(
    () => playlists.find((p) => p.playlistId === id),
    [playlists, id],
  );
  const isCustom = Boolean(savedPlaylist?.isCustomChannel);
  const isSaved = Boolean(savedPlaylist);

  const cachedEntry = usePlaylistCacheStore((s) => s.cache[id]);
  const setPlaylistCache = usePlaylistCacheStore((s) => s.setPlaylistCache);
  const appendPlaylistVideos = usePlaylistCacheStore((s) => s.appendPlaylistVideos);

  // Remote YouTube playlist loading/error state (data lives in usePlaylistCacheStore)
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sheetRef = useRef<ModalBottomSheetRef>(null);
  const [selectedVideo, setSelectedVideo] = useState<VideoType | null>(null);

  const remotePlaylist = cachedEntry?.playlist ?? null;
  const remoteVideos = cachedEntry?.videos ?? [];
  const nextPage = cachedEntry?.nextPage ?? '';

  const colors = useMemo(
    () =>
      getMaterialColors({
        scheme: colorScheme,
        seedColor: THEME_SEED_COLOR,
      }),
    [colorScheme],
  );

  const fetchYtPlaylist = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await Yt.getPlaylistVideos(id);
      if (!res?.playlist) {
        setError('Unable to load playlist videos.');
        return;
      }
      setPlaylistCache(id, {
        playlist: res.playlist,
        videos: res.playlist.videoItems.items,
        nextPage: res.playlist.videoItems.nextPage ?? '',
        context: res.context,
        apiToken: res.apiToken,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load playlist.');
    } finally {
      setIsLoading(false);
    }
  }, [id, setPlaylistCache]);

  useEffect(() => {
    if (isCustom || !id) return;
    // Skip refetching when this playlist is already cached in memory.
    if (usePlaylistCacheStore.getState().cache[id]) return;
    void fetchYtPlaylist();
  }, [id, isCustom, fetchYtPlaylist]);

  const handleLoadMore = useCallback(async () => {
    if (isLoadingMore || !nextPage || !cachedEntry) return;
    setIsLoadingMore(true);
    try {
      const res = await Yt.getPlaylistVideosNext(
        nextPage,
        cachedEntry.context,
        cachedEntry.apiToken,
      );
      if (res) {
        appendPlaylistVideos(id, res.items, res.nextPage ?? '');
      }
    } finally {
      setIsLoadingMore(false);
    }
  }, [id, isLoadingMore, nextPage, cachedEntry, appendPlaylistVideos]);

  const videos = isCustom
    ? savedPlaylist?.videoItems.items ?? []
    : remoteVideos;

  const displayTitle = savedPlaylist?.title || remotePlaylist?.title || 'Playlist';
  const displayThumbnail = savedPlaylist?.thumbnail || remotePlaylist?.thumbnail || '';
  const displayVideoCount = isCustom
    ? videos.length
    : remotePlaylist?.total ?? videos.length;

  const handlePlayAll = useCallback(() => {
    const first = videos[0];
    if (!first) return;
    loadVideo(first.videoId, { items: videos, currentIndex: 0 });
  }, [videos, loadVideo]);

  const handleToggleSave = useCallback(() => {
    if (isCustom) return;
    if (isSaved) {
      removePlaylist(id);
      return;
    }
    if (!remotePlaylist) return;
    // Persist playlist metadata only; fetched videos stay in screen state.
    addPlaylist({
      ...remotePlaylist,
      playlistId: remotePlaylist.playlistId || id,
      isCustomChannel: false,
      videoItems: { items: [], nextPage: '' },
    });
  }, [isCustom, isSaved, id, remotePlaylist, addPlaylist, removePlaylist]);

  const handleShare = useCallback(async () => {
    if (!id) return;
    try {
      await Share.share({
        message: `https://www.youtube.com/playlist?list=${id}`,
      });
    } catch {
      // User cancelled or share sheet failed; ignore.
    }
  }, [id]);

  const handleSelectVideo = useCallback(
    (videoId: string, index: number) => {
      loadVideo(videoId, { items: videos, currentIndex: index });
    },
    [loadVideo, videos],
  );

  const handleLongPressVideo = useCallback((video: VideoType) => {
    setSelectedVideo(video);
  }, []);

  const closeSheet = useCallback(async () => {
    if (sheetRef.current) {
      await sheetRef.current.hide();
    }
    setSelectedVideo(null);
  }, []);

  const handlePlayNext = useCallback(() => {
    if (!selectedVideo) return;
    addToPlayNext(selectedVideo);
    void closeSheet();
  }, [selectedVideo, addToPlayNext, closeSheet]);

  const handleRemoveVideo = useCallback(() => {
    if (!isCustom || !selectedVideo) return;
    removeVideoFromPlaylist(id, selectedVideo.videoId);
    void closeSheet();
  }, [isCustom, selectedVideo, id, removeVideoFromPlaylist, closeSheet]);

  const keyExtractor = useCallback(
    (item: VideoType, index: number) => `${item.videoId}-${index}`,
    [],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: VideoType; index: number }) => (
      <PlaylistVideoItem
        item={item}
        channelColor={colors.onSurfaceVariant}
        onPress={() => handleSelectVideo(item.videoId, index)}
        onLongPress={() => handleLongPressVideo(item)}
      />
    ),
    [colors.onSurfaceVariant, handleSelectVideo, handleLongPressVideo],
  );

  const bottomPadding = hasMiniPlayer
    ? MINI_PLAYER_HEIGHT + insets.bottom + 24
    : insets.bottom + 24;

  return (
    <MaterialHost style={{ flex: 1 }}>
      <Surface modifiers={[fillMaxSize()]}>
        <Column modifiers={[fillMaxSize()]}>
          <AppBar
            title={isCustom ? 'Custom Playlist' : 'Playlist'}
            hasBackBtn
          />

          {!isCustom && isLoading && videos.length === 0 ? (
            <Column
              modifiers={[fillMaxSize(), paddingAll(16)]}
              verticalArrangement="center"
              horizontalAlignment="center">
              <LoadingIndicator />
            </Column>
          ) : !isCustom && error && videos.length === 0 ? (
            <Column
              modifiers={[fillMaxSize(), paddingAll(24)]}
              verticalArrangement="center"
              horizontalAlignment="center">
              <Text style={{ typography: 'bodyLarge', textAlign: 'center' }}>
                {error}
              </Text>
              <Spacer modifiers={[height(16)]} />
              <Button onClick={() => void fetchYtPlaylist()}>
                <Text>Retry</Text>
              </Button>
            </Column>
          ) : (
            <LazyColumn
              verticalArrangement={{ spacedBy: 10 }}
              contentPadding={{
                start: 16,
                end: 16,
                bottom: bottomPadding,
              }}
              modifiers={[fillMaxSize()]}>
              <PlaylistHeader
                title={displayTitle}
                thumbnail={displayThumbnail}
                isCustom={isCustom}
                videoCount={displayVideoCount}
                isSaved={isSaved}
                primaryColor={colors.onPrimary}
                primaryContainerColor={colors.primaryContainer}
                onPrimaryContainerColor={colors.onPrimaryContainer}
                subtitleColor={colors.onSurfaceVariant}
                onPlay={handlePlayAll}
                onToggleSave={handleToggleSave}
                onShare={() => void handleShare()}
              />

              {videos.length === 0 ? (
                <Column
                  modifiers={[fillMaxWidth(), padding(24, 48, 24, 48)]}
                  horizontalAlignment="center">
                  <Text
                    color={colors.onSurfaceVariant}
                    style={{ typography: 'bodyLarge', textAlign: 'center' }}>
                    {isCustom
                      ? 'No videos in this custom playlist yet.'
                      : 'No videos found in this playlist.'}
                  </Text>
                </Column>
              ) : (
                <LazyColumn.Items
                  data={videos}
                  keyExtractor={keyExtractor}
                  estimatedItemSize={76}>
                  {renderItem}
                </LazyColumn.Items>
              )}

              {!isCustom && nextPage ? (
                <Row
                  horizontalArrangement="center"
                  modifiers={[fillMaxWidth(), padding(0, 8, 0, 8)]}>
                  <OutlinedButton
                    onClick={() => void handleLoadMore()}
                    enabled={!isLoadingMore}
                    modifiers={[fillMaxWidth()]}>
                    {isLoadingMore ? (
                      <CircularProgressIndicator
                        strokeWidth={2}
                        modifiers={[size(18, 18)]}
                      />
                    ) : (
                      <Text>Load more</Text>
                    )}
                  </OutlinedButton>
                </Row>
              ) : null}
            </LazyColumn>
          )}
        </Column>

        {selectedVideo ? (
          <ModalBottomSheet
            ref={sheetRef}
            onDismissRequest={() => setSelectedVideo(null)}>
            <Column modifiers={[fillMaxWidth(), padding(16, 0, 16, 16)]}>
              <Text
                maxLines={1}
                overflow="ellipsis"
                style={{ typography: 'titleMedium', fontWeight: 'bold' }}
                modifiers={[padding(4, 0, 4, 12)]}>
                {selectedVideo.title}
              </Text>
              <Card modifiers={[fillMaxWidth()]}>
                <Column modifiers={[fillMaxWidth()]}>
                  <ListItem
                    colors={{ containerColor: 'transparent' }}
                    modifiers={[fillMaxWidth(), clickable(handlePlayNext)]}>
                    <ListItem.LeadingContent>
                      <Icon
                        source={PLAY_NEXT_ICON}
                        contentDescription="Play next"
                      />
                    </ListItem.LeadingContent>
                    <ListItem.HeadlineContent>
                      <Text style={{ typography: 'bodyLarge' }}>Play next</Text>
                    </ListItem.HeadlineContent>
                  </ListItem>

                  {isCustom ? (
                    <>
                      <HorizontalDivider />
                      <ListItem
                        colors={{ containerColor: 'transparent' }}
                        modifiers={[fillMaxWidth(), clickable(handleRemoveVideo)]}>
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
                    </>
                  ) : null}
                </Column>
              </Card>
            </Column>
          </ModalBottomSheet>
        ) : null}
      </Surface>
    </MaterialHost>
  );
}
