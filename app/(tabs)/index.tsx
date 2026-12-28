import {
  Button,
  Column,
  ElevatedCard,
  getMaterialColors,
  Image,
  LazyRow,
  LoadingIndicator,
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
  paddingAll,
  Shapes,
  verticalScroll,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { VideoType } from '@/api/types_api';
import AppBar from '@/components/Appbar';
import { MaterialHost, THEME_SEED_COLOR } from '@/components/MaterialHost';
import { MINI_PLAYER_HEIGHT } from '@/components/MiniPlayer';
import { UpdateDialog } from '@/components/UpdateDialog';
import { checkForAppUpdate } from '@/lib/checkUpdate';
import { seededShuffle, SESSION_SEED } from '@/lib/shuffle';
import { useAppDataStore } from '@/zustand/appDataStore';
import { usePlayerStore } from '@/zustand/playerStore';
import { useSuggestionsStore } from '@/zustand/suggestionsStore';
import { useThemeStore } from '@/zustand/themeStore';

type MusicItem = {
  videoId: string;
  title: string;
};

type AlbumItem = {
  playlistId: string;
  title: string;
  thumbnail: string;
};

const CARD_WIDTH = 152;
const THUMB_HEIGHT = 132;
const THUMB_SHAPE = Shapes.RoundedCorner(12);

function MediaCard({
  title,
  thumbnailUrl,
  onPress,
}: {
  title: string;
  thumbnailUrl: string;
  onPress: () => void;
}) {
  return (
    <ElevatedCard elevation={2} modifiers={[width(CARD_WIDTH)]}>
      <Column
        modifiers={[
          fillMaxWidth(),
          clickable(onPress),
          padding(10, 10, 10, 12),
        ]}>
        <Image
          source={{ uri: thumbnailUrl }}
          contentScale="crop"
          contentDescription={title}
          modifiers={[fillMaxWidth(), height(THUMB_HEIGHT), clip(THUMB_SHAPE)]}
        />
        <Spacer modifiers={[height(10)]} />
        <Text
          maxLines={2}
          minLines={2}
          overflow="ellipsis"
          style={{
            typography: 'titleSmall',
            fontWeight: 'bold',
            lineHeight: 18,
          }}>
          {title}
        </Text>
      </Column>
    </ElevatedCard>
  );
}

function MusicSection({
  title,
  items,
  onSelectVideo,
}: {
  title: string;
  items: MusicItem[];
  onSelectVideo: (videoId: string, queueItems: VideoType[], index: number) => void;
}) {
  const queueItems = useMemo<VideoType[]>(
    () =>
      items.map((item) => ({
        videoId: item.videoId,
        title: item.title,
        duration: 0,
        channel: '',
      })),
    [items],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: MusicItem; index: number }) => (
      <MediaCard
        title={item.title}
        thumbnailUrl={`https://i.ytimg.com/vi/${item.videoId}/sddefault.jpg`}
        onPress={() => onSelectVideo(item.videoId, queueItems, index)}
      />
    ),
    [onSelectVideo, queueItems],
  );

  return (
    <Column modifiers={[fillMaxWidth()]}>
      <Text
        maxLines={1}
        overflow="ellipsis"
        style={{ typography: 'titleLarge', fontWeight: 'bold' }}
        modifiers={[padding(16, 20, 16, 12)]}>
        {title}
      </Text>
      <LazyRow
        contentPadding={{ start: 16, end: 16 }}
        horizontalArrangement={{ spacedBy: 12 }}
        modifiers={[fillMaxWidth()]}>
        <LazyRow.Items
          data={items}
          keyExtractor={(item, index) => `${item.videoId}-${index}`}
          estimatedItemSize={CARD_WIDTH}>
          {renderItem}
        </LazyRow.Items>
      </LazyRow>
    </Column>
  );
}

function AlbumSection({
  title,
  items,
  onSelectAlbum,
}: {
  title: string;
  items: AlbumItem[];
  onSelectAlbum: (album: AlbumItem) => void;
}) {
  const renderItem = useCallback(
    ({ item }: { item: AlbumItem }) => (
      <MediaCard
        title={item.title}
        thumbnailUrl={item.thumbnail}
        onPress={() => onSelectAlbum(item)}
      />
    ),
    [onSelectAlbum],
  );

  return (
    <Column modifiers={[fillMaxWidth()]}>
      <Text
        maxLines={1}
        overflow="ellipsis"
        style={{ typography: 'titleLarge', fontWeight: 'bold' }}
        modifiers={[padding(16, 20, 16, 12)]}>
        {title}
      </Text>
      <LazyRow
        contentPadding={{ start: 16, end: 16 }}
        horizontalArrangement={{ spacedBy: 12 }}
        modifiers={[fillMaxWidth()]}>
        <LazyRow.Items
          data={items}
          keyExtractor={(item, index) => `${item.playlistId}-${index}`}
          estimatedItemSize={CARD_WIDTH}>
          {renderItem}
        </LazyRow.Items>
      </LazyRow>
    </Column>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const homeSongs = useAppDataStore((state) => state.homeSongs);
  const homeSongsExpiresAt = useAppDataStore((state) => state.homeSongsExpiresAt);
  const hasHydrated = useAppDataStore((state) => state.hasHydrated);
  const isLoading = useAppDataStore((state) => state.isLoadingHomeSongs);
  const error = useAppDataStore((state) => state.homeSongsError);
  const getHomeSongs = useAppDataStore((state) => state.getHomeSongs);
  const updateInfo = useAppDataStore((state) => state.updateInfo);
  const setUpdateInfo = useAppDataStore((state) => state.setUpdateInfo);
  const colorScheme = useThemeStore((state) => state.colorScheme);
  const [isUpdateDialogOpen, setIsUpdateDialogOpen] = useState(false);
  const hasCheckedUpdateRef = useRef(false);

  const colors = useMemo(
    () =>
      getMaterialColors({
        scheme: colorScheme,
        seedColor: THEME_SEED_COLOR,
      }),
    [colorScheme],
  );

  const loadVideo = usePlayerStore((state) => state.loadVideo);
  const hasMiniPlayer = usePlayerStore((state) => Boolean(state.videoId));
  const homeSuggestions = useSuggestionsStore((state) => state.homeSuggestions);

  const musicSections = useMemo(
    () =>
      (homeSongs.music ?? []).map((section, i) => ({
        ...section,
        content: seededShuffle(section.content, SESSION_SEED + i + 1),
      })),
    [homeSongs.music],
  );
  const albumSections = useMemo(
    () =>
      (homeSongs.albums ?? []).map((section, i) => ({
        ...section,
        content: seededShuffle(section.content, SESSION_SEED + 101 + i),
      })),
    [homeSongs.albums],
  );
  const hasData = musicSections.length > 0 || albumSections.length > 0;

  useEffect(() => {
    if (!hasHydrated) return;

    const isCacheExpired = !homeSongsExpiresAt || Date.now() >= homeSongsExpiresAt;
    if (!hasData || isCacheExpired) {
      void getHomeSongs();
      // if (!hasCheckedUpdateRef.current) {
      // hasCheckedUpdateRef.current = true;
      void checkForAppUpdate()
        .then((info) => setUpdateInfo(info))
        .catch(() => {
          // Ignore background update check failures on Home screen.
        });
    // }
    }

    
  }, [hasHydrated, hasData, homeSongsExpiresAt, getHomeSongs, setUpdateInfo]);

  const handleSelectVideo = useCallback(
    (videoId: string, queueItems: VideoType[], index: number) => {
      loadVideo(videoId, { items: queueItems, currentIndex: index });
    },
    [loadVideo],
  );

  const handleSelectAlbum = useCallback(
    (album: AlbumItem) => {
      router.push(`/playlistview/${album.playlistId}` as any);
    },
    [router],
  );

  return (
    <MaterialHost style={{ flex: 1 }}>
      <Surface modifiers={[fillMaxSize()]}>
        <Column modifiers={[fillMaxSize()]}>
          <AppBar
            canShowUpdate
            onUpdatePress={() => setIsUpdateDialogOpen(true)}
          />

          {!hasHydrated || (!hasData && isLoading) ? (
            <Column
              modifiers={[fillMaxSize(), paddingAll(16)]}
              verticalArrangement="center"
              horizontalAlignment="center">
              <LoadingIndicator />
            </Column>
          ) : !hasData && error ? (
            <Column
              modifiers={[fillMaxSize(), paddingAll(24)]}
              verticalArrangement="center"
              horizontalAlignment="center">
              <Text style={{ typography: 'bodyLarge', textAlign: 'center' }}>
                {error}
              </Text>
              <Spacer modifiers={[height(16)]} />
              <Button onClick={() => void getHomeSongs()}>
                <Text>Retry</Text>
              </Button>
            </Column>
          ) : (
            <Column
              modifiers={[
                fillMaxSize(),
                verticalScroll(),
                padding(0, 4, 0, hasMiniPlayer ? MINI_PLAYER_HEIGHT + 24 : 24),
              ]}>
              {musicSections.map((section, index) => (
                <MusicSection
                  key={`music-${section.title}-${index}`}
                  title={section.title}
                  items={section.content}
                  onSelectVideo={handleSelectVideo}
                />
              ))}
              {homeSuggestions.length > 0 ? (
                <MusicSection
                  title="Keep Listening"
                  items={homeSuggestions}
                  onSelectVideo={handleSelectVideo}
                />
              ) : null}
              {albumSections.map((section, index) => (
                <AlbumSection
                  key={`album-${section.title}-${index}`}
                  title={section.title}
                  items={section.content}
                  onSelectAlbum={handleSelectAlbum}
                />
              ))}
            </Column>
          )}
        </Column>

        <UpdateDialog
          visible={isUpdateDialogOpen}
          updateInfo={updateInfo}
          textColor={colors.onSurfaceVariant}
          onDismiss={() => setIsUpdateDialogOpen(false)}
        />
      </Surface>
    </MaterialHost>
  );
}
