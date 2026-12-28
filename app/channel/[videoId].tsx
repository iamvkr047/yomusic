import {
  Button,
  Card,
  CircularProgressIndicator,
  Column,
  getMaterialColors,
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
import { ChannelHeader } from '@/components/channel/ChannelHeader';
import { MaterialHost, THEME_SEED_COLOR } from '@/components/MaterialHost';
import { MINI_PLAYER_HEIGHT } from '@/components/MiniPlayer';
import { PlaylistVideoItem } from '@/components/playlist/PlaylistVideoItem';
import { useAppDataStore } from '@/zustand/appDataStore';
import { useChannelCacheStore } from '@/zustand/channelCacheStore';
import { usePlayerStore } from '@/zustand/playerStore';
import { usePlaylistCacheStore } from '@/zustand/playlistCacheStore';
import { useThemeStore } from '@/zustand/themeStore';

const PLAY_NEXT_ICON = require('@/assets/icons/ic_queue_music.xml');
const CHANNEL_ID_REGEX = /^UC[\w-]{22}$/;

export default function ChannelScreen() {
  const { videoId, name, thumbnail, subText } = useLocalSearchParams<{
    videoId: string;
    name?: string;
    thumbnail?: string;
    subText?: string;
  }>();
  const id = typeof videoId === 'string' ? videoId : '';
  const isChannelId = CHANNEL_ID_REGEX.test(id);
  const paramName = typeof name === 'string' ? name : '';
  const paramThumbnail = typeof thumbnail === 'string' ? thumbnail : '';
  const paramSubText = typeof subText === 'string' ? subText : '';
  const insets = useSafeAreaInsets();

  const playlists = useAppDataStore((s) => s.playlists);
  const addPlaylist = useAppDataStore((s) => s.addPlaylist);
  const removePlaylist = useAppDataStore((s) => s.removePlaylist);
  const loadVideo = usePlayerStore((s) => s.loadVideo);
  const addToPlayNext = usePlayerStore((s) => s.addToPlayNext);
  const hasMiniPlayer = usePlayerStore((s) => Boolean(s.videoId));
  const colorScheme = useThemeStore((s) => s.colorScheme);

  const channelInfo = useChannelCacheStore((s) => s.videoToChannel[id]);
  const setChannelForVideo = useChannelCacheStore((s) => s.setChannelForVideo);

  const uploadsPlaylistId = channelInfo?.uploadsPlaylistId ?? '';
  const cachedPlaylist = usePlaylistCacheStore((s) =>
    uploadsPlaylistId ? s.cache[uploadsPlaylistId] : undefined,
  );
  const setPlaylistCache = usePlaylistCacheStore((s) => s.setPlaylistCache);
  const appendPlaylistVideos = usePlaylistCacheStore((s) => s.appendPlaylistVideos);

  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sheetRef = useRef<ModalBottomSheetRef>(null);
  const [selectedVideo, setSelectedVideo] = useState<VideoType | null>(null);

  const videos = cachedPlaylist?.videos ?? [];
  const nextPage = cachedPlaylist?.nextPage ?? '';
  const displayVideoCount = cachedPlaylist?.playlist.total ?? videos.length;
  const isSaved = useMemo(
    () =>
      Boolean(
        uploadsPlaylistId &&
          playlists.some((p) => p.playlistId === uploadsPlaylistId),
      ),
    [playlists, uploadsPlaylistId],
  );

  const colors = useMemo(
    () =>
      getMaterialColors({
        scheme: colorScheme,
        seedColor: THEME_SEED_COLOR,
      }),
    [colorScheme],
  );

  const fetchChannel = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      let info = useChannelCacheStore.getState().videoToChannel[id];

      if (!info) {
        if (isChannelId) {
          info = {
            channelId: id,
            channel: paramName || 'Channel',
            channelThumbnails: paramThumbnail ? [paramThumbnail] : [],
            subscriberCountText: paramSubText,
            uploadsPlaylistId: `UULF${id.slice(2)}`,
          };
          setChannelForVideo(id, info);
        } else {
          const detailsRes = await Yt.getVideoDetails(id);
          const details = detailsRes?.videoDetails;
          if (!details?.channelId) {
            setError('Unable to load channel details.');
            return;
          }
          const derivedUploadsId = details.channelId.startsWith('UC')
            ? `UULF${details.channelId.slice(2)}`
            : '';
          info = {
            channelId: details.channelId,
            channel: details.channel || 'Channel',
            channelThumbnails: Array.isArray(details.channelThumbnail)
              ? details.channelThumbnail.filter(Boolean)
              : [],
            subscriberCountText: details.subscriberCountText || '',
            uploadsPlaylistId: derivedUploadsId,
          };
          setChannelForVideo(id, info);
        }
      }

      if (!info.uploadsPlaylistId) {
        return;
      }

      // Skip refetching if this channel's UULF uploads playlist is already cached.
      if (usePlaylistCacheStore.getState().cache[info.uploadsPlaylistId]) {
        return;
      }

      const playlistRes = await Yt.getPlaylistVideos(info.uploadsPlaylistId);
      if (!playlistRes?.playlist) {
        setError('Unable to load channel videos.');
        return;
      }

      // Backfill channel metadata from playlist response when navigated by channelId without params.
      if (
        isChannelId &&
        (!paramName && playlistRes.playlist.channel ||
          info.channelThumbnails.length === 0 && playlistRes.playlist.thumbnail)
      ) {
        setChannelForVideo(id, {
          ...info,
          channel: info.channel === 'Channel' && playlistRes.playlist.channel
            ? playlistRes.playlist.channel
            : info.channel,
          channelThumbnails:
            info.channelThumbnails.length > 0
              ? info.channelThumbnails
              : playlistRes.playlist.thumbnail
                ? [playlistRes.playlist.thumbnail]
                : [],
        });
      }

      setPlaylistCache(info.uploadsPlaylistId, {
        playlist: playlistRes.playlist,
        videos: playlistRes.playlist.videoItems.items,
        nextPage: playlistRes.playlist.videoItems.nextPage ?? '',
        context: playlistRes.context,
        apiToken: playlistRes.apiToken,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load channel.');
    } finally {
      setIsLoading(false);
    }
  }, [
    id,
    isChannelId,
    paramName,
    paramThumbnail,
    paramSubText,
    setChannelForVideo,
    setPlaylistCache,
  ]);

  useEffect(() => {
    if (!id) return;
    const cachedInfo = useChannelCacheStore.getState().videoToChannel[id];
    if (
      cachedInfo &&
      (!cachedInfo.uploadsPlaylistId ||
        usePlaylistCacheStore.getState().cache[cachedInfo.uploadsPlaylistId])
    ) {
      return;
    }
    void fetchChannel();
  }, [id, fetchChannel]);

  const handleLoadMore = useCallback(async () => {
    if (isLoadingMore || !nextPage || !uploadsPlaylistId || !cachedPlaylist) {
      return;
    }
    setIsLoadingMore(true);
    try {
      const res = await Yt.getPlaylistVideosNext(
        nextPage,
        cachedPlaylist.context,
        cachedPlaylist.apiToken,
      );
      if (res) {
        appendPlaylistVideos(uploadsPlaylistId, res.items, res.nextPage ?? '');
      }
    } finally {
      setIsLoadingMore(false);
    }
  }, [
    isLoadingMore,
    nextPage,
    uploadsPlaylistId,
    cachedPlaylist,
    appendPlaylistVideos,
  ]);

  const handlePlayAll = useCallback(() => {
    const first = videos[0];
    if (!first) return;
    loadVideo(first.videoId, { items: videos, currentIndex: 0 });
  }, [videos, loadVideo]);

  const handleToggleSave = useCallback(() => {
    if (!channelInfo || !uploadsPlaylistId) return;
    if (isSaved) {
      removePlaylist(uploadsPlaylistId);
      return;
    }
    addPlaylist({
      playlistId: uploadsPlaylistId,
      title: channelInfo.channel,
      channel: channelInfo.channel,
      thumbnail:
        channelInfo.channelThumbnails[0] ||
        cachedPlaylist?.playlist.thumbnail ||
        '',
      total: displayVideoCount,
      isCustomChannel: false,
      videoItems: { items: [], nextPage: '' },
    });
  }, [
    channelInfo,
    uploadsPlaylistId,
    isSaved,
    cachedPlaylist,
    displayVideoCount,
    addPlaylist,
    removePlaylist,
  ]);

  const handleShare = useCallback(async () => {
    if (!channelInfo?.channelId) return;
    try {
      await Share.share({
        message: `https://www.youtube.com/channel/${channelInfo.channelId}`,
      });
    } catch {
      // User cancelled or share sheet failed; ignore.
    }
  }, [channelInfo]);

  const handleSelectVideo = useCallback(
    (selectedId: string, index: number) => {
      loadVideo(selectedId, { items: videos, currentIndex: index });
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
            title={channelInfo?.channel || 'Channel'}
            hasBackBtn
          />

          {isLoading && !channelInfo ? (
            <Column
              modifiers={[fillMaxSize(), paddingAll(16)]}
              verticalArrangement="center"
              horizontalAlignment="center">
              <LoadingIndicator />
            </Column>
          ) : error && !channelInfo ? (
            <Column
              modifiers={[fillMaxSize(), paddingAll(24)]}
              verticalArrangement="center"
              horizontalAlignment="center">
              <Text style={{ typography: 'bodyLarge', textAlign: 'center' }}>
                {error}
              </Text>
              <Spacer modifiers={[height(16)]} />
              <Button onClick={() => void fetchChannel()}>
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
              <ChannelHeader
                channelName={channelInfo?.channel || 'Channel'}
                channelThumbnails={channelInfo?.channelThumbnails ?? []}
                subscriberCountText={channelInfo?.subscriberCountText}
                videoCount={displayVideoCount}
                isSaved={isSaved}
                primaryContainerColor={colors.primaryContainer}
                onPrimaryContainerColor={colors.onPrimaryContainer}
                subtitleColor={colors.onSurfaceVariant}
                ringColor={colors.surface}
                onPlay={handlePlayAll}
                onToggleSave={handleToggleSave}
                onShare={() => void handleShare()}
              />

              {isLoading && videos.length === 0 ? (
                <Column
                  modifiers={[fillMaxWidth(), padding(24, 48, 24, 48)]}
                  horizontalAlignment="center">
                  <LoadingIndicator />
                </Column>
              ) : error && videos.length === 0 ? (
                <Column
                  modifiers={[fillMaxWidth(), padding(24, 32, 24, 32)]}
                  horizontalAlignment="center">
                  <Text
                    color={colors.onSurfaceVariant}
                    style={{ typography: 'bodyLarge', textAlign: 'center' }}>
                    {error}
                  </Text>
                  <Spacer modifiers={[height(16)]} />
                  <Button onClick={() => void fetchChannel()}>
                    <Text>Retry</Text>
                  </Button>
                </Column>
              ) : videos.length === 0 ? (
                <Column
                  modifiers={[fillMaxWidth(), padding(24, 48, 24, 48)]}
                  horizontalAlignment="center">
                  <Text
                    color={colors.onSurfaceVariant}
                    style={{ typography: 'bodyLarge', textAlign: 'center' }}>
                    No videos found for this channel.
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

              {nextPage ? (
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
                </Column>
              </Card>
            </Column>
          </ModalBottomSheet>
        ) : null}
      </Surface>
    </MaterialHost>
  );
}
