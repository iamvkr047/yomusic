import {
  Box,
  Column,
  Image,
  Row,
  Spacer,
  SuggestionChip,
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
import { memo } from 'react';

import type {
  ChannelType,
  PlaylistType,
  SearchType,
  VideoType,
} from '@/api/types_api';

const THUMB_SHAPE = Shapes.RoundedCorner(8);

export type SearchResultEntry = SearchType['contents'][number];

type SearchResultRowProps = {
  item: SearchResultEntry;
  subtitleColor: string;
  onPress: () => void;
};

export const SearchResultRow = memo(function SearchResultRow({
  item,
  subtitleColor,
  onPress,
}: SearchResultRowProps) {
  const isPlaylist = item.type === 'playlist';
  const isChannel = item.type === 'channel';
  const data = item.data;

  const thumbnailUrl = isChannel
    ? (data as ChannelType).thumbnail
    : isPlaylist
      ? (data as PlaylistType).thumbnail
      : `https://i.ytimg.com/vi/${(data as VideoType).videoId}/sddefault.jpg`;

  const subtitle = isChannel
    ? (data as ChannelType).videoCountText
    : (data as VideoType | PlaylistType).channel;

  const chipLabel = isChannel ? 'Channel' : isPlaylist ? 'Playlist' : 'Song';

  return (
    <Row
      verticalAlignment="center"
      modifiers={[fillMaxWidth(), clickable(onPress), padding(16, 10, 16, 10)]}>
      {isChannel ? (
        <Box contentAlignment="center" modifiers={[size(88, 60)]}>
          <Image
            source={{ uri: thumbnailUrl }}
            contentScale="crop"
            contentDescription={data.title}
            modifiers={[size(60, 60), clip(Shapes.Circle)]}
          />
        </Box>
      ) : (
        <Image
          source={{ uri: thumbnailUrl }}
          contentScale="crop"
          contentDescription={data.title}
          modifiers={[size(88, 60), clip(THUMB_SHAPE)]}
        />
      )}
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
          {data.title}
        </Text>
        {subtitle ? (
          <>
            <Spacer modifiers={[height(2)]} />
            <Text
              maxLines={1}
              overflow="ellipsis"
              color={subtitleColor}
              style={{ typography: 'bodySmall' }}>
              {subtitle}
            </Text>
          </>
        ) : null}
      </Column>
      <Spacer modifiers={[width(12)]} />
      <SuggestionChip onClick={onPress}>
        <SuggestionChip.Label>
          <Text>{chipLabel}</Text>
        </SuggestionChip.Label>
      </SuggestionChip>
    </Row>
  );
});
