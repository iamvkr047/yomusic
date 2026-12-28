import {
  Card,
  Column,
  Image,
  Row,
  Spacer,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  clip,
  combinedClickable,
  fillMaxWidth,
  padding,
  Shapes,
  size,
  weight,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { memo } from 'react';

import type { VideoType } from '@/api/types_api';

const THUMB_SHAPE = Shapes.RoundedCorner(8);

type PlaylistVideoItemProps = {
  item: VideoType;
  channelColor: string;
  onPress: () => void;
  onLongPress: () => void;
};

export const PlaylistVideoItem = memo(function PlaylistVideoItem({
  item,
  channelColor,
  onPress,
  onLongPress,
}: PlaylistVideoItemProps) {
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
            uri: `https://i.ytimg.com/vi/${item.videoId}/mqdefault.jpg`,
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
});
