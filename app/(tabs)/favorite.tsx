import {
  Card,
  Column,
  getMaterialColors,
  HorizontalDivider,
  Icon,
  Image,
  LazyColumn,
  ListItem,
  ModalBottomSheet,
  type ModalBottomSheetRef,
  Row,
  Spacer,
  Surface,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  clickable,
  clip,
  combinedClickable,
  fillMaxSize,
  fillMaxWidth,
  padding,
  paddingAll,
  Shapes,
  size,
  weight,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { useCallback, useMemo, useRef, useState } from 'react';

import type { VideoType } from '@/api/types_api';
import AppBar from '@/components/Appbar';
import { MaterialHost, THEME_SEED_COLOR } from '@/components/MaterialHost';
import { MINI_PLAYER_HEIGHT } from '@/components/MiniPlayer';
import { useAppDataStore } from '@/zustand/appDataStore';
import { usePlayerStore } from '@/zustand/playerStore';
import { useThemeStore } from '@/zustand/themeStore';

const THUMB_SHAPE = Shapes.RoundedCorner(8);
const PLAY_NEXT_ICON = require('@/assets/icons/ic_queue_music.xml');
const DELETE_ICON = require('@/assets/icons/ic_delete.xml');

function FavoriteItemCard({
  item,
  channelColor,
  onPress,
  onLongPress,
}: {
  item: VideoType;
  channelColor: string;
  onPress: () => void;
  onLongPress: () => void;
}) {
  return (
    <Card modifiers={[fillMaxWidth()]}>
      <Row
        verticalAlignment="center"
        modifiers={[
          fillMaxWidth(),
          combinedClickable({ onClick: onPress, onLongClick: onLongPress }),
          padding(10, 10, 12, 10),
        ]}>
        <Image
          source={{
            uri: `https://i.ytimg.com/vi/${item.videoId}/sddefault.jpg`,
          }}
          contentScale="crop"
          contentDescription={item.title}
          modifiers={[size(96, 56), clip(THUMB_SHAPE)]}
        />
        <Spacer modifiers={[width(12)]} />
        <Column modifiers={[weight(1)]}>
          <Text
            maxLines={2}
            overflow="ellipsis"
            style={{
              typography: 'titleSmall',
              fontWeight: 'bold',
              lineHeight: 18,
            }}>
            {item.title}
          </Text>
          {item.channel ? (
            <Text
              maxLines={1}
              overflow="ellipsis"
              color={channelColor}
              style={{ typography: 'bodySmall' }}>
              {item.channel}
            </Text>
          ) : null}
        </Column>
      </Row>
    </Card>
  );
}

export default function FavoriteScreen() {
  const favorites = useAppDataStore((s) => s.favorites);
  const toggleFavorite = useAppDataStore((s) => s.toggleFavorite);
  const loadVideo = usePlayerStore((s) => s.loadVideo);
  const addToPlayNext = usePlayerStore((s) => s.addToPlayNext);
  const hasMiniPlayer = usePlayerStore((s) => Boolean(s.videoId));
  const colorScheme = useThemeStore((s) => s.colorScheme);

  const sheetRef = useRef<ModalBottomSheetRef>(null);
  const [selectedItem, setSelectedItem] = useState<VideoType | null>(null);

  const colors = useMemo(
    () =>
      getMaterialColors({
        scheme: colorScheme,
        seedColor: THEME_SEED_COLOR,
      }),
    [colorScheme],
  );

  const handleSelectVideo = useCallback(
    (videoId: string, index: number) => {
      loadVideo(videoId, { items: favorites, currentIndex: index });
    },
    [loadVideo, favorites],
  );

  const handleLongPressItem = useCallback((item: VideoType) => {
    setSelectedItem(item);
  }, []);

  const closeSheet = useCallback(async () => {
    if (sheetRef.current) {
      await sheetRef.current.hide();
    }
    setSelectedItem(null);
  }, []);

  const handlePlayNext = useCallback(() => {
    if (!selectedItem) return;
    addToPlayNext(selectedItem);
    void closeSheet();
  }, [selectedItem, addToPlayNext, closeSheet]);

  const handleRemove = useCallback(() => {
    if (!selectedItem) return;
    toggleFavorite(selectedItem);
    void closeSheet();
  }, [selectedItem, toggleFavorite, closeSheet]);

  const keyExtractor = useCallback((item: VideoType) => item.videoId, []);

  const renderItem = useCallback(
    ({ item, index }: { item: VideoType; index: number }) => (
      <FavoriteItemCard
        item={item}
        channelColor={colors.onSurfaceVariant}
        onPress={() => handleSelectVideo(item.videoId, index)}
        onLongPress={() => handleLongPressItem(item)}
      />
    ),
    [colors.onSurfaceVariant, handleSelectVideo, handleLongPressItem],
  );

  return (
    <MaterialHost style={{ flex: 1 }}>
      <Surface modifiers={[fillMaxSize()]}>
        <Column modifiers={[fillMaxSize()]}>
          <AppBar title="Favorite" />

          {/* <Text
            maxLines={1}
            overflow="ellipsis"
            style={{ typography: 'titleLarge', fontWeight: 'bold' }}
            modifiers={[padding(16, 16, 16, 12)]}>
            Favorites
          </Text> */}
          <Spacer modifiers={[padding(8, 8, 8, 8)]} />

          {favorites.length === 0 ? (
            <Column
              modifiers={[fillMaxSize(), paddingAll(24)]}
              verticalArrangement="center"
              horizontalAlignment="center">
              <Text
                color={colors.onSurfaceVariant}
                style={{ typography: 'bodyLarge', textAlign: 'center' }}>
                No favorites yet. Tap the heart icon in the player to save songs.
              </Text>
            </Column>
          ) : (
            <LazyColumn
              verticalArrangement={{ spacedBy: 10 }}
              contentPadding={{
                start: 16,
                end: 16,
                bottom: hasMiniPlayer ? MINI_PLAYER_HEIGHT + 24 : 24,
              }}
              modifiers={[fillMaxSize()]}>
              <LazyColumn.Items
                data={favorites}
                keyExtractor={keyExtractor}
                estimatedItemSize={76}>
                {renderItem}
              </LazyColumn.Items>
            </LazyColumn>
          )}
        </Column>

        {selectedItem ? (
          <ModalBottomSheet
            ref={sheetRef}
            onDismissRequest={() => setSelectedItem(null)}>
            <Column
              modifiers={[fillMaxWidth(), padding(16, 0, 16, 16)]}>
              <Text
                maxLines={1}
                overflow="ellipsis"
                style={{ typography: 'titleMedium', fontWeight: 'bold' }}
                modifiers={[padding(4, 0, 4, 12)]}>
                {selectedItem.title}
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

                  <HorizontalDivider />

                  <ListItem
                    colors={{ containerColor: 'transparent' }}
                    modifiers={[fillMaxWidth(), clickable(handleRemove)]}>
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
                </Column>
              </Card>
            </Column>
          </ModalBottomSheet>
        ) : null}
      </Surface>
    </MaterialHost>
  );
}
