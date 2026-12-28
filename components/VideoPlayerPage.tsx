import {
  Column,
  getMaterialColors,
  Icon,
  IconButton,
  RNHostView,
  Row,
  Surface,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  fillMaxSize,
  fillMaxWidth,
  height,
  padding,
  weight,
} from '@expo/ui/jetpack-compose/modifiers';
import { type RefObject, useCallback, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { THEME_SEED_COLOR } from '@/components/MaterialHost';
import { CommentsSection } from '@/components/player/CommentsSection';
import { PLAYER_BASE_URL } from '@/lib/playerHtml';
import { YoPlayerView, type YoPlayerViewRef } from '@/modules/yo-player-view';
import { usePlayerStore } from '@/zustand/playerStore';
import { useThemeStore } from '@/zustand/themeStore';

const COMMENT_ICON = require('@/assets/icons/ic_comment.xml');

type VideoPlayerPageProps = {
  playerRef: RefObject<YoPlayerViewRef | null>;
  html: string;
  onMessage: (event: { nativeEvent: { payload: string } }) => void;
  onMinimize: () => void;
};

export default function VideoPlayerPage({
  playerRef,
  html,
  onMessage,
  onMinimize,
}: VideoPlayerPageProps) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const videoHeight = Math.round((screenWidth * 9) / 16);

  const colorScheme = useThemeStore((s) => s.colorScheme);
  const videoId = usePlayerStore((s) => s.videoId);
  const title = usePlayerStore((s) => s.title);
  const author = usePlayerStore((s) => s.author);

  const colors = useMemo(
    () =>
      getMaterialColors({
        scheme: colorScheme,
        seedColor: THEME_SEED_COLOR,
      }),
    [colorScheme],
  );

  const [showComments, setShowComments] = useState(false);

  const handleToggleComments = useCallback(() => {
    setShowComments((prev) => !prev);
  }, []);

  return (
    <Surface modifiers={[fillMaxSize()]}>
      <Column
        modifiers={[
          fillMaxSize(),
          padding(0, insets.top + 8, 0, insets.bottom),
        ]}>
        <RNHostView modifiers={[fillMaxWidth(), height(videoHeight)]}>
          <View style={styles.playerWrap}>
            <YoPlayerView
              ref={playerRef}
              style={styles.player}
              html={html}
              baseUrl={PLAYER_BASE_URL}
              onMessage={onMessage}
            />
          </View>
        </RNHostView>

        <Row
          verticalAlignment="center"
          horizontalArrangement="spaceBetween"
          modifiers={[fillMaxWidth(), padding(16, 12, 8, 12)]}>
          <Column
            verticalArrangement={{ spacedBy: 4 }}
            modifiers={[weight(1)]}>
            <Text
              maxLines={2}
              overflow="ellipsis"
              style={{ typography: 'titleMedium', fontWeight: 'bold' }}>
              {title || 'Untitled'}
            </Text>
            {author ? (
              <Text
                maxLines={1}
                overflow="ellipsis"
                color={colors.onSurfaceVariant}
                style={{ typography: 'bodyMedium' }}>
                {author}
              </Text>
            ) : null}
          </Column>

          <IconButton onClick={handleToggleComments}>
            <Icon
              source={COMMENT_ICON}
              tint={showComments ? colors.primary : undefined}
              contentDescription="Toggle comments"
            />
          </IconButton>
        </Row>

        <CommentsSection
          visible={showComments}
          videoId={videoId}
          subtitleColor={colors.onSurfaceVariant}
        />
      </Column>
    </Surface>
  );
}

const styles = StyleSheet.create({
  playerWrap: {
    flex: 1,
    width: '100%',
    backgroundColor: '#000',
  },
  player: {
    flex: 1,
  },
});
