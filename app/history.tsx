import {
  Card,
  Column,
  getMaterialColors,
  Icon,
  IconButton,
  Image,
  LazyColumn,
  Row,
  Spacer,
  Surface,
  Text,
  TextButton,
} from '@expo/ui/jetpack-compose';
import {
  clickable,
  clip,
  fillMaxSize,
  fillMaxWidth,
  padding,
  paddingAll,
  Shapes,
  size,
  weight,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { VideoType } from '@/api/types_api';
import AppBar from '@/components/Appbar';
import { MaterialHost, THEME_SEED_COLOR } from '@/components/MaterialHost';
import { MINI_PLAYER_HEIGHT } from '@/components/MiniPlayer';
import { useAppDataStore } from '@/zustand/appDataStore';
import { usePlayerStore } from '@/zustand/playerStore';
import { useThemeStore } from '@/zustand/themeStore';

const THUMB_SHAPE = Shapes.RoundedCorner(8);
const CLOSE_ICON = require('@/assets/icons/ic_close.xml');

function HistoryItemCard({
  item,
  channelColor,
  iconColor,
  onPress,
  onRemove,
}: {
  item: VideoType;
  channelColor: string;
  iconColor: string;
  onPress: () => void;
  onRemove: () => void;
}) {
  return (
    <Card modifiers={[fillMaxWidth()]}>
      <Row
        verticalAlignment="center"
        modifiers={[
          fillMaxWidth(),
          clickable(onPress),
          padding(10, 10, 4, 10),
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
        <IconButton onClick={onRemove}>
          <Icon
            source={CLOSE_ICON}
            tint={iconColor}
            contentDescription="Remove from history"
          />
        </IconButton>
      </Row>
    </Card>
  );
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const history = useAppDataStore((s) => s.history);
  const removeFromHistory = useAppDataStore((s) => s.removeFromHistory);
  const clearHistory = useAppDataStore((s) => s.clearHistory);
  const loadVideo = usePlayerStore((s) => s.loadVideo);
  const hasMiniPlayer = usePlayerStore((s) => Boolean(s.videoId));
  const colorScheme = useThemeStore((s) => s.colorScheme);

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
      loadVideo(videoId, { items: history, currentIndex: index });
    },
    [loadVideo, history],
  );

  const handleRemoveItem = useCallback(
    (videoId: string) => {
      removeFromHistory(videoId);
    },
    [removeFromHistory],
  );

  const handleClearHistory = useCallback(() => {
    Alert.alert(
      'Clear History',
      'Are you sure you want to clear your listening history?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => clearHistory(),
        },
      ],
    );
  }, [clearHistory]);

  const keyExtractor = useCallback((item: VideoType) => item.videoId, []);

  const renderItem = useCallback(
    ({ item, index }: { item: VideoType; index: number }) => (
      <HistoryItemCard
        item={item}
        channelColor={colors.onSurfaceVariant}
        iconColor={colors.onSurfaceVariant}
        onPress={() => handleSelectVideo(item.videoId, index)}
        onRemove={() => handleRemoveItem(item.videoId)}
      />
    ),
    [colors.onSurfaceVariant, handleSelectVideo, handleRemoveItem],
  );

  return (
    <MaterialHost style={{ flex: 1 }}>
      <Surface modifiers={[fillMaxSize()]}>
        <Column modifiers={[fillMaxSize()]}>
          <AppBar title="History" hasBackBtn hasSearch={false} />

          {history.length === 0 ? (
            <Column
              modifiers={[fillMaxSize(), paddingAll(24)]}
              verticalArrangement="center"
              horizontalAlignment="center">
              <Text
                color={colors.onSurfaceVariant}
                style={{ typography: 'bodyLarge', textAlign: 'center' }}>
                No listening history yet. Songs you play will appear here.
              </Text>
            </Column>
          ) : (
            <>
              <Row
                verticalAlignment="center"
                modifiers={[fillMaxWidth(), padding(16, 4, 8, 8)]}>
                <Text
                  color={colors.onSurfaceVariant}
                  modifiers={[weight(1)]}
                  style={{ typography: 'bodyMedium' }}>
                  {history.length} {history.length === 1 ? 'song' : 'songs'}
                </Text>
                <TextButton onClick={handleClearHistory}>
                  <Text color={colors.error}>Clear History</Text>
                </TextButton>
              </Row>

              <LazyColumn
                verticalArrangement={{ spacedBy: 10 }}
                contentPadding={{
                  start: 16,
                  end: 16,
                  bottom: (hasMiniPlayer ? MINI_PLAYER_HEIGHT + 24 : 24) + insets.bottom,
                }}
                modifiers={[fillMaxSize()]}>
                <LazyColumn.Items
                  data={history}
                  keyExtractor={keyExtractor}
                  estimatedItemSize={76}>
                  {renderItem}
                </LazyColumn.Items>
              </LazyColumn>
            </>
          )}
        </Column>
      </Surface>
    </MaterialHost>
  );
}
