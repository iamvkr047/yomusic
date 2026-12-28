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
  fillMaxSize,
  fillMaxWidth,
  height,
  offset,
  padding,
  paddingAll,
  Shapes,
  size,
  weight,
  width,
  zIndex,
} from '@expo/ui/jetpack-compose/modifiers';
import { memo } from 'react';

const MUSIC_NOTE_ICON = require('@/assets/icons/ic_music_note.xml');
const PLAY_ICON = require('@/assets/icons/ic_play.xml');
const FAVORITE_FILLED_ICON = require('@/assets/icons/ic_favorite.xml');
const FAVORITE_BORDER_ICON = require('@/assets/icons/ic_favorite_border.xml');
const SHARE_ICON = require('@/assets/icons/ic_share.xml');

type ChannelHeaderProps = {
  channelName: string;
  channelThumbnails: string[];
  subscriberCountText?: string;
  videoCount: number;
  isSaved: boolean;
  primaryContainerColor: string;
  onPrimaryContainerColor: string;
  subtitleColor: string;
  ringColor: string;
  onPlay: () => void;
  onToggleSave: () => void;
  onShare: () => void;
};

type StackedAvatarProps = {
  uri: string;
  avatarSize: number;
  x: number;
  y: number;
  layer: number;
  ringColor: string;
  contentDescription: string;
};

function StackedAvatar({
  uri,
  avatarSize,
  x,
  y,
  layer,
  ringColor,
  contentDescription,
}: StackedAvatarProps) {
  return (
    <Box
      contentAlignment="center"
      modifiers={[
        offset(x, y),
        zIndex(layer),
        size(avatarSize, avatarSize),
        clip(Shapes.Circle),
        background(ringColor),
        paddingAll(2),
      ]}>
      <Image
        source={{ uri }}
        contentScale="crop"
        contentDescription={contentDescription}
        modifiers={[fillMaxSize(), clip(Shapes.Circle)]}
      />
    </Box>
  );
}

export const ChannelHeader = memo(function ChannelHeader({
  channelName,
  channelThumbnails,
  subscriberCountText,
  videoCount,
  isSaved,
  primaryContainerColor,
  onPrimaryContainerColor,
  subtitleColor,
  ringColor,
  onPlay,
  onToggleSave,
  onShare,
}: ChannelHeaderProps) {
  const countLabel = videoCount === 1 ? '1 Video' : `${videoCount} Videos`;
  const subtitle = subscriberCountText
    ? `${subscriberCountText} • ${countLabel}`
    : `Channel • ${countLabel}`;
  const visibleAvatars = channelThumbnails.filter(Boolean).slice(0, 3);

  const renderAvatar = () => {
    if (visibleAvatars.length === 0) {
      return (
        <Box
          contentAlignment="center"
          modifiers={[
            size(96, 96),
            clip(Shapes.Circle),
            background(onPrimaryContainerColor),
          ]}>
          <Icon
            source={MUSIC_NOTE_ICON}
            tint={primaryContainerColor}
            contentDescription={channelName}
            modifiers={[size(42, 42)]}
          />
        </Box>
      );
    }

    if (visibleAvatars.length === 1) {
      return (
        <Image
          source={{ uri: visibleAvatars[0] }}
          contentScale="crop"
          contentDescription={channelName}
          modifiers={[size(96, 96), clip(Shapes.Circle)]}
        />
      );
    }

    if (visibleAvatars.length === 2) {
      return (
        <Box modifiers={[size(96, 96)]}>
          <StackedAvatar
            uri={visibleAvatars[0]}
            avatarSize={64}
            x={0}
            y={0}
            layer={2}
            ringColor={ringColor}
            contentDescription={channelName}
          />
          <StackedAvatar
            uri={visibleAvatars[1]}
            avatarSize={64}
            x={32}
            y={32}
            layer={1}
            ringColor={ringColor}
            contentDescription={channelName}
          />
        </Box>
      );
    }

    return (
      <Box modifiers={[size(96, 96)]}>
        <StackedAvatar
          uri={visibleAvatars[0]}
          avatarSize={52}
          x={22}
          y={4}
          layer={3}
          ringColor={ringColor}
          contentDescription={channelName}
        />
        <StackedAvatar
          uri={visibleAvatars[1]}
          avatarSize={52}
          x={0}
          y={40}
          layer={2}
          ringColor={ringColor}
          contentDescription={channelName}
        />
        <StackedAvatar
          uri={visibleAvatars[2]}
          avatarSize={52}
          x={44}
          y={40}
          layer={1}
          ringColor={ringColor}
          contentDescription={channelName}
        />
      </Box>
    );
  };

  return (
    <Row
      verticalAlignment="center"
      modifiers={[fillMaxWidth(), padding(0, 8, 0, 12)]}>
      {renderAvatar()}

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
          {channelName}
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

          <Spacer modifiers={[width(4)]} />

          <IconButton onClick={onToggleSave}>
            <Icon
              source={isSaved ? FAVORITE_FILLED_ICON : FAVORITE_BORDER_ICON}
              tint={isSaved ? onPrimaryContainerColor : subtitleColor}
              contentDescription={
                isSaved ? 'Remove channel playlist' : 'Save channel playlist'
              }
            />
          </IconButton>

          <IconButton onClick={onShare}>
            <Icon source={SHARE_ICON} contentDescription="Share channel" />
          </IconButton>
        </Row>
      </Column>
    </Row>
  );
});
