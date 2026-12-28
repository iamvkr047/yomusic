import {
  Column,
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
} from '@expo/ui/jetpack-compose/modifiers';
import type { RefObject } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PLAYER_BASE_URL } from '@/lib/playerHtml';
import { YoPlayerView, type YoPlayerViewRef } from '@/modules/yo-player-view';

const CHEVRON_DOWN_ICON = require('@/assets/icons/ic_chevron_down.xml');
const BACK_ICON = require('@/assets/icons/ic_arrow_back.xml');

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

  return (
    <Surface modifiers={[fillMaxSize()]}>
      <Column
        modifiers={[
          fillMaxSize(),
          padding(0, insets.top + 8, 0, insets.bottom),
        ]}>
        <Row
          verticalAlignment="center"
          horizontalArrangement="spaceBetween"
          modifiers={[fillMaxWidth(), padding(16, 0, 16, 8)]}>
          <IconButton onClick={onMinimize}>
            <Icon
              source={BACK_ICON}
              contentDescription="Back"
            />
          </IconButton>
          <Text
            maxLines={1}
            overflow="ellipsis"
            style={{ typography: 'titleMedium' }}>
            Video
          </Text>
          <IconButton onClick={onMinimize}>
            <Icon
              source={CHEVRON_DOWN_ICON}
              contentDescription="Minimize player"
            />
          </IconButton>
        </Row>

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

        {/*
          Previous video player controls kept commented out for now:
          - URL/ID TextInput + Load Button
          - Error Box
          - Metadata row (title, author, playerState badge)
          - Seek Slider + time labels
          - -10s / Play-Pause / +10s buttons
          - Playback rate chips (0.75x, 1x, 1.25x, 1.5x, 2x)
        */}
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
