import {
  Box,
  Column,
  FilledTonalButton,
  Icon,
  IconButton,
  Image,
  Row,
  Spacer,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  background,
  clip,
  fillMaxWidth,
  height,
  padding,
  Shapes,
  size,
  weight,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { memo } from 'react';

const THUMB_SHAPE = Shapes.RoundedCorner(12);
const PLAYLIST_ICON = require('@/assets/icons/ic_playlist_play.xml');
const PLAY_ICON = require('@/assets/icons/ic_play.xml');
const FAVORITE_FILLED_ICON = require('@/assets/icons/ic_favorite.xml');
const FAVORITE_BORDER_ICON = require('@/assets/icons/ic_favorite_border.xml');
const SHARE_ICON = require('@/assets/icons/ic_share.xml');

type PlaylistHeaderProps = {
  title: string;
  thumbnail: string;
  isCustom: boolean;
  videoCount: number;
  isSaved: boolean;
  primaryColor: string;
  primaryContainerColor: string;
  onPrimaryContainerColor: string;
  subtitleColor: string;
  onPlay: () => void;
  onToggleSave?: () => void;
  onShare?: () => void;
};

export const PlaylistHeader = memo(function PlaylistHeader({
  title,
  thumbnail,
  isCustom,
  videoCount,
  isSaved,
  primaryColor,
  primaryContainerColor,
  onPrimaryContainerColor,
  subtitleColor,
  onPlay,
  onToggleSave,
  onShare,
}: PlaylistHeaderProps) {
  const showFallbackIcon = isCustom || !thumbnail;
  const countLabel = videoCount === 1 ? '1 Video' : `${videoCount} Videos`;
  const subtitle = isCustom
    ? `Custom Playlist • ${countLabel}`
    : `playlist • ${countLabel}`;

  return (
    <Row
      verticalAlignment="center"
      modifiers={[fillMaxWidth(), padding(0, 8, 0, 12)]}>
      {showFallbackIcon ? (
        <Box
          contentAlignment="center"
          modifiers={[
            size(96, 96),
            clip(THUMB_SHAPE),
            background(onPrimaryContainerColor),
          ]}>
          <Icon
            source={PLAYLIST_ICON}
            tint={primaryContainerColor}
            contentDescription={title}
            modifiers={[size(42, 42)]}
          />
        </Box>
      ) : (
        <Image
          source={{ uri: thumbnail }}
          contentScale="crop"
          contentDescription={title}
          modifiers={[size(96, 96), clip(THUMB_SHAPE)]}
        />
      )}

      <Spacer modifiers={[width(14)]} />

      <Column modifiers={[weight(1)]}>
        <Text
          maxLines={2}
          overflow="ellipsis"
          style={{
            typography: 'titleMedium',
            fontWeight: 'bold',
            lineHeight: 22,
          }}>
          {title}
        </Text>

        <Spacer modifiers={[height(4)]} />

        <Text
          maxLines={1}
          overflow="ellipsis"
          color={subtitleColor}
          style={{ typography: 'bodySmall' }}>
          {subtitle}
        </Text>

        <Spacer modifiers={[height(10)]} />

        <Row verticalAlignment="center" modifiers={[fillMaxWidth()]}>
          <FilledTonalButton
            onClick={onPlay}
            enabled={videoCount > 0}
            modifiers={[weight(1)]}>
            <Row verticalAlignment="center">
              <Icon
                source={PLAY_ICON}
                contentDescription="Play"
                modifiers={[size(18, 18)]}
              />
              <Spacer modifiers={[width(6)]} />
              <Text style={{ typography: 'labelLarge', fontWeight: 'bold' }}>
                Play
              </Text>
            </Row>
          </FilledTonalButton>

          {!isCustom ? (
            <>
              <Spacer modifiers={[width(4)]} />
              <IconButton onClick={onToggleSave}>
                <Icon
                  source={isSaved ? FAVORITE_FILLED_ICON : FAVORITE_BORDER_ICON}
                  tint={isSaved ? onPrimaryContainerColor : subtitleColor}
                  contentDescription={isSaved ? 'Remove playlist' : 'Save playlist'}
                />
              </IconButton>

              <IconButton onClick={onShare}>
                <Icon
                  source={SHARE_ICON}
                  contentDescription="Share playlist"
                />
              </IconButton>

            </>
          ) : null}
        </Row>
      </Column>
    </Row>
  );
});
