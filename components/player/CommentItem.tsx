import {
  Column,
  Icon,
  Image,
  Row,
  Text,
  TextButton,
} from '@expo/ui/jetpack-compose';
import {
  clip,
  fillMaxWidth,
  padding,
  Shapes,
  size,
  weight,
} from '@expo/ui/jetpack-compose/modifiers';

import type { CommentsType } from '@/api/types_api';

const HEART_ICON = require('@/assets/icons/ic_favorite_border.xml');

type CommentItemProps = {
  item: CommentsType;
  subtitleColor: string;
  onOpenReplies?: (comment: CommentsType) => void;
};

export function CommentItem({
  item,
  subtitleColor,
  onOpenReplies,
}: CommentItemProps) {
  const hasReplies =
    Boolean(onOpenReplies) &&
    Boolean(item.subThreadToken) &&
    Boolean(item.replyCount) &&
    item.replyCount !== '0';

  return (
    <Row
      verticalAlignment="top"
      horizontalArrangement={{ spacedBy: 12 }}
      modifiers={[fillMaxWidth(), padding(16, 10, 16, 10)]}>
      {item.avatar ? (
        <Image
          source={{ uri: item.avatar }}
          contentDescription={item.author}
          contentScale="crop"
          modifiers={[size(32, 32), clip(Shapes.Circle)]}
        />
      ) : null}
      <Column
        verticalArrangement={{ spacedBy: 4 }}
        modifiers={[weight(1)]}>
        <Row
          verticalAlignment="center"
          horizontalArrangement={{ spacedBy: 8 }}
          modifiers={[fillMaxWidth()]}>
          <Text
            maxLines={1}
            overflow="ellipsis"
            style={{ typography: 'labelMedium', fontWeight: 'bold' }}>
            {item.author}
          </Text>
          {item.publishedTime ? (
            <Text
              maxLines={1}
              color={subtitleColor}
              style={{ typography: 'labelSmall' }}>
              {item.publishedTime}
            </Text>
          ) : null}
        </Row>

        <Text style={{ typography: 'bodyMedium' }}>
          {item.content}
        </Text>

        <Row
          verticalAlignment="center"
          horizontalArrangement="spaceBetween"
          modifiers={[fillMaxWidth()]}>
          <Row
            verticalAlignment="center"
            horizontalArrangement={{ spacedBy: 4 }}>
            <Icon
              source={HEART_ICON}
              tint={subtitleColor}
              size={14}
              contentDescription="Likes"
            />
            <Text
              color={subtitleColor}
              style={{ typography: 'labelSmall' }}>
              {item.likesCount || '0'}
            </Text>
          </Row>

          {hasReplies ? (
            <TextButton onClick={() => onOpenReplies?.(item)}>
              <Text style={{ typography: 'labelSmall' }}>
                {`${item.replyCount} ${item.replyCount === '1' ? 'reply' : 'replies'}`}
              </Text>
            </TextButton>
          ) : null}
        </Row>
      </Column>
    </Row>
  );
}
