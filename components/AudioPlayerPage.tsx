import {
  Box,
  Column,
  FilledIconButton,
  getMaterialColors,
  Icon,
  IconButton,
  Image,
  Row,
  Shape,
  Slider,
  Spacer,
  Surface,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  clickable,
  clip,
  fillMaxSize,
  fillMaxWidth,
  height,
  padding,
  Shapes,
  size,
  weight,
} from '@expo/ui/jetpack-compose/modifiers';
import { router } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { THEME_SEED_COLOR } from '@/components/MaterialHost';
import { QueueBottomSheet } from '@/components/player/QueueBottomSheet';
import { AddToPlaylistSheet } from '@/components/playlist/AddToPlaylistSheet';
import { formatTime } from '@/lib/playerHtml';
import { useAppDataStore } from '@/zustand/appDataStore';
import { usePlayerStore } from '@/zustand/playerStore';
import { useThemeStore } from '@/zustand/themeStore';

const QUEUE_ICON = require('@/assets/icons/ic_queue_music.xml');
const VIDEOCAM_ICON = require('@/assets/icons/ic_video.xml');
const MUSIC_NOTE_ICON = require('@/assets/icons/ic_music_note.xml');
const PLAY_ICON = require('@/assets/icons/ic_play.xml');
const PAUSE_ICON = require('@/assets/icons/ic_pause.xml');
const ADD_ICON = require('@/assets/icons/ic_add.xml');
const SKIP_PREVIOUS_ICON = require('@/assets/icons/ic_skip_previous.xml');
const SKIP_NEXT_ICON = require('@/assets/icons/ic_skip_next.xml');
const FAVORITE_ICON = require('@/assets/icons/ic_favorite.xml');
const FAVORITE_BORDER_ICON = require('@/assets/icons/ic_favorite_border.xml');

const PLAY_BUTTON_SHAPE = Shape.RoundedCorner({
  cornerRadii: { topStart: 20, topEnd: 20, bottomEnd: 20, bottomStart: 20 },
});

type AudioPlayerPageProps = {
  onMinimize: () => void;
  onOpenVideoPage: () => void;
};

export default function AudioPlayerPage({
  onMinimize,
  onOpenVideoPage,
}: AudioPlayerPageProps) {
  const isScrubbingRef = useRef(false);
  const scrubTimeRef = useRef<number | null>(null);

  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const colorScheme = useThemeStore((s) => s.colorScheme);

  const [scrubTime, setScrubTime] = useState<number | null>(null);
  const [isPlaylistSheetOpen, setIsPlaylistSheetOpen] = useState(false);
  const [isQueueSheetOpen, setIsQueueSheetOpen] = useState(false);

  const videoId = usePlayerStore((s) => s.videoId);
  const title = usePlayerStore((s) => s.title);
  const author = usePlayerStore((s) => s.author);
  const thumbnail = usePlayerStore((s) => s.thumbnail);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const errorMessage = usePlayerStore((s) => s.errorMessage);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const seekTo = usePlayerStore((s) => s.seekTo);
  const playNext = usePlayerStore((s) => s.playNext);
  const playPrevious = usePlayerStore((s) => s.playPrevious);
  const hasMultipleQueueItems = usePlayerStore((s) => s.queue.items.length > 1);

  const favorites = useAppDataStore((s) => s.favorites);
  const toggleFavorite = useAppDataStore((s) => s.toggleFavorite);

  const colors = useMemo(
    () =>
      getMaterialColors({
        scheme: colorScheme,
        seedColor: THEME_SEED_COLOR,
      }),
    [colorScheme],
  );

  const favoriteIds = useMemo(
    () => new Set(favorites.map((item) => item.videoId)),
    [favorites],
  );

  const isFavorite = videoId ? favoriteIds.has(videoId) : false;

  const currentVideo = useMemo(
    () =>
      videoId
        ? {
            videoId,
            title,
            duration,
            channel: author,
          }
        : null,
    [videoId, title, duration, author],
  );

  const handleOpenPlaylistSheet = useCallback(() => {
    if (!videoId) return;
    setIsPlaylistSheetOpen(true);
  }, [videoId]);

  const handleDismissPlaylistSheet = useCallback(() => {
    setIsPlaylistSheetOpen(false);
  }, []);

  const handleOpenQueueSheet = useCallback(() => {
    setIsQueueSheetOpen(true);
  }, []);

  const handleDismissQueueSheet = useCallback(() => {
    setIsQueueSheetOpen(false);
  }, []);

  const handleToggleFavorite = useCallback(() => {
    if (!currentVideo) return;
    toggleFavorite(currentVideo);
  }, [currentVideo, toggleFavorite]);

  const handleSeekChange = useCallback((value: number) => {
    isScrubbingRef.current = true;
    scrubTimeRef.current = value;
    setScrubTime(value);
  }, []);

  const handleSeekFinished = useCallback(() => {
    const target = scrubTimeRef.current;
    isScrubbingRef.current = false;
    scrubTimeRef.current = null;
    setScrubTime(null);
    if (target !== null) {
      seekTo(target);
    }
  }, [seekTo]);

  const handlePrevious = useCallback(() => {
    playPrevious();
  }, [playPrevious]);

  const handleNext = useCallback(() => {
    playNext();
  }, [playNext]);

  const handleOpenChannel = useCallback(() => {
    if (!videoId) return;
    onMinimize();    
    router.push(`/channel/${videoId}` as any);
  }, [videoId, onMinimize]);

  const displayedTime = scrubTime !== null ? scrubTime : currentTime;
  const artworkUri = useMemo(
    () =>
      thumbnail ||
      (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : ''),
    [thumbnail, videoId],
  );
  const artworkSize = useMemo(() => {
    const byWidth = screenWidth - 72;
    const byHeight = screenHeight - insets.top - insets.bottom - 390;
    return Math.min(Math.max(Math.min(byWidth, byHeight), 180), 300);
  }, [screenWidth, screenHeight, insets.top, insets.bottom]);

  return (
    <Column
      horizontalAlignment="center"
      modifiers={[
        fillMaxSize(),
        padding(16, 12, 16, insets.bottom + 16),
      ]}>
      {/* Top Bar */}
      <Row
        verticalAlignment="center"
        horizontalArrangement="spaceBetween"
        modifiers={[fillMaxWidth()]}>
        <IconButton onClick={handleOpenQueueSheet}>
          <Icon
            source={QUEUE_ICON}
            contentDescription="Open queue"
          />
        </IconButton>
        <Text
          maxLines={1}
          overflow="ellipsis"
          style={{ typography: 'titleMedium' }}>
          Playing from YouTube
        </Text>
        <IconButton onClick={onOpenVideoPage}>
          <Icon
            source={VIDEOCAM_ICON}
            contentDescription="Switch to video"
          />
        </IconButton>
      </Row>

      <Spacer modifiers={[weight(1)]} />

      {/* Artwork */}
      {artworkUri ? (
        <Image
          source={{ uri: artworkUri }}
          contentScale="crop"
          contentDescription={title}
          modifiers={[
            size(artworkSize, artworkSize),
            clip(Shapes.RoundedCorner(20)),
          ]}
        />
      ) : (
        <Surface
          color={colors.surfaceContainerHighest}
          modifiers={[
            size(artworkSize, artworkSize),
            clip(Shapes.RoundedCorner(20)),
          ]}>
          <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
            <Icon
              source={MUSIC_NOTE_ICON}
              tint={colors.onSurfaceVariant}
              size={64}
            />
          </Box>
        </Surface>
      )}

      <Spacer modifiers={[height(20)]} />

      {/* Track Title & Author */}
      <Text
        maxLines={2}
        overflow="ellipsis"
        style={{
          typography: 'headlineSmall',
          fontWeight: 'bold',
          textAlign: 'center',
        }}
        modifiers={[fillMaxWidth(), padding(8, 0, 8, 0)]}>
        {title}
      </Text>
      <Spacer modifiers={[height(6)]} />
      <Text
        maxLines={1}
        overflow="ellipsis"
        color={colors.onSurfaceVariant}
        style={{
          typography: 'bodyMedium',
          textAlign: 'center',
          textDecoration: videoId ? 'underline' : 'none',
        }}
        modifiers={
          videoId
            ? [clickable(handleOpenChannel), padding(8, 4, 8, 4)]
            : [fillMaxWidth()]
        }>
        {author || (videoId ? videoId : 'Select a song to play')}
      </Text>

      {errorMessage ? (
        <>
          <Spacer modifiers={[height(8)]} />
          <Text
            color={colors.error}
            style={{ typography: 'bodySmall', textAlign: 'center' }}
            modifiers={[fillMaxWidth()]}>
            {errorMessage}
          </Text>
        </>
      ) : null}

      <Spacer modifiers={[height(20)]} />

      {/* Seek Slider */}
      <Column modifiers={[fillMaxWidth(), padding(4, 0, 4, 0)]}>
        <Slider
          min={0}
          max={duration > 0 ? duration : 1}
          value={Math.min(displayedTime, duration > 0 ? duration : 1)}
          enabled={duration > 0}
          onValueChange={handleSeekChange}
          onValueChangeFinished={handleSeekFinished}
          modifiers={[fillMaxWidth()]}
        />
        <Row
          horizontalArrangement="spaceBetween"
          modifiers={[fillMaxWidth(), padding(4, 0, 4, 0)]}>
          <Text
            color={colors.onSurfaceVariant}
            style={{ typography: 'bodySmall' }}>
            {formatTime(displayedTime)}
          </Text>
          <Text
            color={colors.onSurfaceVariant}
            style={{ typography: 'bodySmall' }}>
            {formatTime(duration)}
          </Text>
        </Row>
      </Column>

      <Spacer modifiers={[height(16)]} />

      {/* Playback Controls */}
      <Row
        verticalAlignment="center"
        horizontalArrangement="spaceEvenly"
        modifiers={[fillMaxWidth(), height(72)]}>
        <IconButton enabled={Boolean(videoId)} onClick={handleOpenPlaylistSheet}>
          <Icon source={ADD_ICON} contentDescription="Add to playlist" />
        </IconButton>

        <IconButton enabled={hasMultipleQueueItems} onClick={handlePrevious}>
          <Icon
            source={SKIP_PREVIOUS_ICON}
            contentDescription="Previous"
            size={28}
          />
        </IconButton>

        <FilledIconButton
          enabled={Boolean(videoId)}
          onClick={togglePlay}
          shape={PLAY_BUTTON_SHAPE}
          modifiers={[size(72, 72)]}>
          <Icon
            source={isPlaying ? PAUSE_ICON : PLAY_ICON}
            contentDescription={isPlaying ? 'Pause' : 'Play'}
            size={32}
          />
        </FilledIconButton>

        <IconButton enabled={hasMultipleQueueItems} onClick={handleNext}>
          <Icon
            source={SKIP_NEXT_ICON}
            contentDescription="Next"
            size={28}
          />
        </IconButton>

        <IconButton enabled={Boolean(videoId)} onClick={handleToggleFavorite}>
          <Icon
            source={isFavorite ? FAVORITE_ICON : FAVORITE_BORDER_ICON}
            tint={isFavorite ? colors.primary : undefined}
            contentDescription={
              isFavorite ? 'Remove from favorites' : 'Add to favorites'
            }
          />
        </IconButton>
      </Row>

      <Spacer modifiers={[weight(1)]} />

      <AddToPlaylistSheet
        visible={isPlaylistSheetOpen}
        video={currentVideo}
        subtitleColor={colors.onSurfaceVariant}
        onDismiss={handleDismissPlaylistSheet}
      />

      <QueueBottomSheet
        visible={isQueueSheetOpen}
        activeBackgroundColor={colors.primaryContainer}
        activeTextColor={colors.onPrimaryContainer}
        subtitleColor={colors.onSurfaceVariant}
        onDismiss={handleDismissQueueSheet}
      />
    </Column>
  );
}
