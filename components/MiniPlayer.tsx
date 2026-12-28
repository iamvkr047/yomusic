import {
  Column,
  ElevatedCard,
  getMaterialColors,
  Icon,
  IconButton,
  Image,
  LinearProgressIndicator,
  ModalBottomSheet,
  Row,
  Spacer,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  clickable,
  clip,
  fillMaxWidth,
  height,
  padding,
  Shapes,
  size,
  weight,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { useSegments } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AudioPlayerPage from '@/components/AudioPlayerPage';
import { MaterialHost, THEME_SEED_COLOR } from '@/components/MaterialHost';
import { useLayoutStore } from '@/zustand/layoutStore';
import { usePlayerStore } from '@/zustand/playerStore';
import { useThemeStore } from '@/zustand/themeStore';

const PLAY_ICON = require('@/assets/icons/ic_play.xml');
const PAUSE_ICON = require('@/assets/icons/ic_pause.xml');

export const MINI_PLAYER_HEIGHT = 72;

export default function MiniPlayer() {
  const segments = useSegments();
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const tabBarHeight = useLayoutStore((state) => state.tabBarHeight);
  const colorScheme = useThemeStore((state) => state.colorScheme);

  const [isAudioSheetOpen, setIsAudioSheetOpen] = useState(false);

  const videoId = usePlayerStore((state) => state.videoId);
  const isPlayerVisible = usePlayerStore((state) => state.isPlayerVisible);
  const title = usePlayerStore((state) => state.title);
  const author = usePlayerStore((state) => state.author);
  const thumbnail = usePlayerStore((state) => state.thumbnail);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const currentTime = usePlayerStore((state) => state.currentTime);
  const duration = usePlayerStore((state) => state.duration);
  const togglePlay = usePlayerStore((state) => state.togglePlay);
  const setIsPlayerVisible = usePlayerStore((state) => state.setIsPlayerVisible);

  const colors = useMemo(
    () =>
      getMaterialColors({
        scheme: colorScheme,
        seedColor: THEME_SEED_COLOR,
      }),
    [colorScheme],
  );

  const handleDismissAudioSheet = useCallback(() => {
    setIsAudioSheetOpen(false);
  }, []);

  const handleOpenVideoPage = useCallback(() => {
    setIsAudioSheetOpen(false);
    setIsPlayerVisible(true);
  }, [setIsPlayerVisible]);

  if (!videoId || isPlayerVisible) {
    return null;
  }

  const isInTabs = segments[0] === '(tabs)';
  const bottomOffset = isInTabs ? tabBarHeight : insets.bottom;
  const artworkUri = thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  const progress =
    duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: bottomOffset,
        paddingHorizontal: 8,
        paddingBottom: 6,
      }}>
      <MaterialHost matchContents={{ vertical: true }} style={{ width: '100%' }}>
        <ElevatedCard elevation={4} modifiers={[fillMaxWidth()]} colors={{containerColor:colors.surfaceContainerHigh}}>
          <Column modifiers={[fillMaxWidth()]}>
            <LinearProgressIndicator
              progress={progress}
              strokeCap="butt"
              gapSize={0}
              drawStopIndicator={{ stopSize: 0 }}
              modifiers={[fillMaxWidth(), height(3)]}
            />
            <Row
              verticalAlignment="center"
              modifiers={[
                fillMaxWidth(),
                clickable(() => setIsAudioSheetOpen(true)),
                padding(8, 8, 4, 8),
              ]}>
              <Image
                source={{ uri: artworkUri }}
                contentScale="crop"
                contentDescription={title}
                modifiers={[size(48, 48), clip(Shapes.RoundedCorner(8))]}
              />
              <Spacer modifiers={[width(12)]} />
              <Column modifiers={[weight(1)]}>
                <Text
                  maxLines={1}
                  overflow="ellipsis"
                  style={{ typography: 'titleSmall', fontWeight: 'bold' }}>
                  {title}
                </Text>
                {author ? (
                  <Text
                    maxLines={1}
                    overflow="ellipsis"
                    color={colors.onSurfaceVariant}
                    style={{ typography: 'bodySmall' }}>
                    {author}
                  </Text>
                ) : null}
              </Column>
              <IconButton onClick={togglePlay}>
                <Icon
                  source={isPlaying ? PAUSE_ICON : PLAY_ICON}
                  contentDescription={isPlaying ? 'Pause' : 'Play'}
                />
              </IconButton>
            </Row>
          </Column>
        </ElevatedCard>

        {isAudioSheetOpen ? (
          <ModalBottomSheet
            showDragHandle={false}
            skipPartiallyExpanded
            properties={{
              shouldDismissOnBackPress: true,
              shouldDismissOnClickOutside: true,
            }}
            onDismissRequest={handleDismissAudioSheet}>
            <Column modifiers={[fillMaxWidth(), height(Math.max(screenHeight - insets.top, 0))]}>
              <AudioPlayerPage
                onMinimize={handleDismissAudioSheet}
                onOpenVideoPage={handleOpenVideoPage}
              />
            </Column>
          </ModalBottomSheet>
        ) : null}
      </MaterialHost>
    </View>
  );
}
