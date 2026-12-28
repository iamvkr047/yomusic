import {
  Box,
  Card,
  Column,
  Icon,
  Image,
  Row,
  Spacer,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  background,
  clip,
  combinedClickable,
  fillMaxWidth,
  paddingAll,
  Shapes,
  size,
  weight,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { memo } from 'react';

import type { PlaylistType } from '@/api/types_api';

const THUMB_SHAPE = Shapes.RoundedCorner(12);
const PLAYLIST_ICON = require('@/assets/icons/ic_playlist_play.xml');

type PlaylistCardProps = {
  item: PlaylistType;
  primaryColor: string;
  onPrimaryColor: string;
  subtitleColor: string;
  onPress: () => void;
  onLongPress: () => void;
};

export const PlaylistCard = memo(function PlaylistCard({
  item,
  primaryColor,
  onPrimaryColor,
  subtitleColor,
  onPress,
  onLongPress,
}: PlaylistCardProps) {
  const isCustom = item.isCustomChannel || !item.thumbnail;
  const subtitle = item.channel || (isCustom ? 'Custom list' : '');

  return (
    <Card modifiers={[fillMaxWidth()]}>
      <Row
        verticalAlignment="center"
        modifiers={[
          fillMaxWidth(),
          combinedClickable({ onClick: onPress, onLongClick: onLongPress }),
          paddingAll(12),
        ]}>
        {isCustom ? (
          <Box
            contentAlignment="center"
            modifiers={[size(76, 76), clip(THUMB_SHAPE), background(primaryColor)]}>
            <Icon
              source={PLAYLIST_ICON}
              tint={onPrimaryColor}
              contentDescription={item.title}
              modifiers={[size(36, 36)]}
            />
          </Box>
        ) : (
          <Image
            source={{ uri: item.thumbnail }}
            contentScale="crop"
            contentDescription={item.title}
            modifiers={[size(76, 76), clip(THUMB_SHAPE)]}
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
              lineHeight: 20,
            }}>
            {item.title}
          </Text>
          {subtitle ? (
            <Text
              maxLines={1}
              overflow="ellipsis"
              color={subtitleColor}
              style={{ typography: 'bodySmall' }}>
              {subtitle}
            </Text>
          ) : null}
        </Column>
      </Row>
    </Card>
  );
});
