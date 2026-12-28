import {
  CircularProgressIndicator,
  Column,
  LazyColumn,
  LoadingIndicator,
  ModalBottomSheet,
  type ModalBottomSheetRef,
  OutlinedButton,
  Row,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  fillMaxSize,
  fillMaxWidth,
  height,
  padding,
  size,
} from '@expo/ui/jetpack-compose/modifiers';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Yt } from '@/api';
import type { CommentsType } from '@/api/types_api';
import { CommentItem } from '@/components/player/CommentItem';

type RepliesBottomSheetProps = {
  comment: CommentsType | null;
  clientContext: any;
  apiToken: string;
  subtitleColor: string;
  onDismiss: () => void;
};

export function RepliesBottomSheet({
  comment,
  clientContext,
  apiToken,
  subtitleColor,
  onDismiss,
}: RepliesBottomSheetProps) {
  const sheetRef = useRef<ModalBottomSheetRef>(null);
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const sheetHeight = Math.round(screenHeight * 0.65);

  const [replies, setReplies] = useState<CommentsType[]>([]);
  const [nextPageToken, setNextPageToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeCommentIdRef = useRef<string | null>(null);

  const fetchReplies = useCallback(
    async (targetComment: CommentsType) => {
      if (!targetComment.subThreadToken || !apiToken) {
        setError('Replies are unavailable.');
        return;
      }

      setIsLoading(true);
      setError(null);

      const res = await Yt.getVideoCommentsSubThreads(
        targetComment.subThreadToken,
        clientContext,
        apiToken,
      );
      if (activeCommentIdRef.current !== targetComment.commentId) return;

      if (!res) {
        setError('Failed to load replies.');
        setIsLoading(false);
        return;
      }

      setReplies(res.commentsDataList || []);
      setNextPageToken(res.nextPageToken || '');
      setIsLoading(false);
    },
    [clientContext, apiToken],
  );

  useEffect(() => {
    activeCommentIdRef.current = comment?.commentId ?? null;
    setReplies([]);
    setNextPageToken('');
    setError(null);
    setIsLoading(false);
    setIsLoadingMore(false);

    if (comment) {
      void fetchReplies(comment);
    }
  }, [comment, fetchReplies]);

  const handleLoadMore = useCallback(async () => {
    if (!nextPageToken || !comment || isLoadingMore) return;

    const targetCommentId = comment.commentId;
    setIsLoadingMore(true);

    const res = await Yt.getVideoCommentsSubThreads(
      nextPageToken,
      clientContext,
      apiToken,
    );
    if (activeCommentIdRef.current !== targetCommentId) return;

    if (res) {
      setReplies((prev) => {
        const seen = new Set(prev.map((r) => r.commentId));
        const appended = (res.commentsDataList || []).filter(
          (r) => !seen.has(r.commentId),
        );
        return [...prev, ...appended];
      });
      setNextPageToken(res.nextPageToken || '');
    }

    setIsLoadingMore(false);
  }, [nextPageToken, comment, isLoadingMore, clientContext, apiToken]);

  const keyExtractor = useCallback((item: CommentsType) => item.commentId, []);

  const renderReply = useCallback(
    ({ item }: { item: CommentsType; index: number }) => (
      <CommentItem item={item} subtitleColor={subtitleColor} />
    ),
    [subtitleColor],
  );

  if (!comment) {
    return null;
  }

  return (
    <ModalBottomSheet
      ref={sheetRef}
      showDragHandle={false}
      sheetGesturesEnabled={false}
      skipPartiallyExpanded
      properties={{
        shouldDismissOnBackPress: true,
        shouldDismissOnClickOutside: true,
      }}
      onDismissRequest={onDismiss}>
      <Column
        modifiers={[fillMaxWidth(), height(sheetHeight), padding(0, 12, 0, 0)]}>
        <Row
          verticalAlignment="center"
          horizontalArrangement="spaceBetween"
          modifiers={[fillMaxWidth(), padding(16, 0, 16, 8)]}>
          <Text style={{ typography: 'titleMedium', fontWeight: 'bold' }}>
            Replies
          </Text>
          {comment.replyCount ? (
            <Text color={subtitleColor} style={{ typography: 'bodySmall' }}>
              {comment.replyCount}
            </Text>
          ) : null}
        </Row>

        <CommentItem item={comment} subtitleColor={subtitleColor} />

        {isLoading ? (
          <Column
            verticalArrangement="center"
            horizontalAlignment="center"
            modifiers={[fillMaxSize()]}>
            <LoadingIndicator />
          </Column>
        ) : error ? (
          <Column
            verticalArrangement={{ spacedBy: 12 }}
            horizontalAlignment="center"
            modifiers={[fillMaxWidth(), padding(16, 24, 16, 24)]}>
            <Text
              color={subtitleColor}
              style={{ typography: 'bodyMedium', textAlign: 'center' }}>
              {error}
            </Text>
            <OutlinedButton onClick={() => void fetchReplies(comment)}>
              <Text>Retry</Text>
            </OutlinedButton>
          </Column>
        ) : (
          <LazyColumn
            contentPadding={{ bottom: insets.bottom + 16 }}
            modifiers={[fillMaxSize()]}>
            {replies.length === 0 ? (
              <Column
                horizontalAlignment="center"
                modifiers={[fillMaxWidth(), padding(16, 24, 16, 24)]}>
                <Text
                  color={subtitleColor}
                  style={{ typography: 'bodyMedium', textAlign: 'center' }}>
                  No replies found.
                </Text>
              </Column>
            ) : (
              <LazyColumn.Items
                data={replies}
                keyExtractor={keyExtractor}
                estimatedItemSize={80}>
                {renderReply}
              </LazyColumn.Items>
            )}

            {nextPageToken ? (
              <Row
                horizontalArrangement="center"
                modifiers={[fillMaxWidth(), padding(16, 8, 16, 8)]}>
                <OutlinedButton
                  onClick={() => void handleLoadMore()}
                  enabled={!isLoadingMore}
                  modifiers={[fillMaxWidth()]}>
                  {isLoadingMore ? (
                    <CircularProgressIndicator
                      strokeWidth={2}
                      modifiers={[size(18, 18)]}
                    />
                  ) : (
                    <Text>Load more replies</Text>
                  )}
                </OutlinedButton>
              </Row>
            ) : null}
          </LazyColumn>
        )}
      </Column>
    </ModalBottomSheet>
  );
}
