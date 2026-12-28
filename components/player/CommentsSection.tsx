import {
  CircularProgressIndicator,
  Column,
  LazyColumn,
  LoadingIndicator,
  OutlinedButton,
  Row,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  fillMaxSize,
  fillMaxWidth,
  padding,
  size,
  weight,
} from '@expo/ui/jetpack-compose/modifiers';
import { useCallback, useEffect, useRef, useState } from 'react';

import { Yt } from '@/api';
import type { CommentsType } from '@/api/types_api';
import { CommentItem } from '@/components/player/CommentItem';
import { RepliesBottomSheet } from '@/components/player/RepliesBottomSheet';

type CommentsSectionProps = {
  visible: boolean;
  videoId: string | null;
  subtitleColor: string;
};

export function CommentsSection({
  visible,
  videoId,
  subtitleColor,
}: CommentsSectionProps) {
  const [comments, setComments] = useState<CommentsType[]>([]);
  const [totalComments, setTotalComments] = useState('');
  const [nextPageToken, setNextPageToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedComment, setSelectedComment] = useState<CommentsType | null>(
    null,
  );

  const loadedVideoIdRef = useRef<string | null>(null);
  const activeVideoIdRef = useRef<string | null>(videoId);
  const commentsCtxRef = useRef<{ context: any; apiToken: string } | null>(null);

  useEffect(() => {
    activeVideoIdRef.current = videoId;
    if (loadedVideoIdRef.current !== videoId) {
      setComments([]);
      setTotalComments('');
      setNextPageToken('');
      setError(null);
      setIsLoading(false);
      setIsLoadingMore(false);
      setSelectedComment(null);
      commentsCtxRef.current = null;
      loadedVideoIdRef.current = null;
    }
  }, [videoId]);

  const fetchComments = useCallback(async (targetVideoId: string) => {
    setIsLoading(true);
    setError(null);

    const res = await Yt.getVideoComments(targetVideoId);
    if (activeVideoIdRef.current !== targetVideoId) return;

    if (!res || !res.commentsResult) {
      setError('Failed to load comments.');
      setIsLoading(false);
      return;
    }

    loadedVideoIdRef.current = targetVideoId;
    commentsCtxRef.current = {
      context: res.context,
      apiToken: res.apiToken,
    };
    setTotalComments(res.total || '');
    setComments(res.commentsResult.commentsDataList || []);
    setNextPageToken(res.commentsResult.nextPageToken || '');
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (visible && videoId && loadedVideoIdRef.current !== videoId) {
      void fetchComments(videoId);
    }
  }, [visible, videoId, fetchComments]);

  const handleLoadMore = useCallback(async () => {
    if (!nextPageToken || !commentsCtxRef.current || isLoadingMore || !videoId) {
      return;
    }

    const targetVideoId = videoId;
    setIsLoadingMore(true);

    const res = await Yt.getVideoCommentsNext(
      nextPageToken,
      commentsCtxRef.current.context,
      commentsCtxRef.current.apiToken,
    );
    if (activeVideoIdRef.current !== targetVideoId) return;

    if (res) {
      setComments((prev) => {
        const seen = new Set(prev.map((c) => c.commentId));
        const appended = (res.commentsDataList || []).filter(
          (c) => !seen.has(c.commentId),
        );
        return [...prev, ...appended];
      });
      setNextPageToken(res.nextPageToken || '');
    }

    setIsLoadingMore(false);
  }, [nextPageToken, isLoadingMore, videoId]);

  const handleOpenReplies = useCallback((comment: CommentsType) => {
    setSelectedComment(comment);
  }, []);

  const handleDismissReplies = useCallback(() => {
    setSelectedComment(null);
  }, []);

  const keyExtractor = useCallback((item: CommentsType) => item.commentId, []);

  const renderComment = useCallback(
    ({ item }: { item: CommentsType; index: number }) => (
      <CommentItem
        item={item}
        subtitleColor={subtitleColor}
        onOpenReplies={handleOpenReplies}
      />
    ),
    [subtitleColor, handleOpenReplies],
  );

  if (!visible) {
    return null;
  }

  return (
    <Column modifiers={[fillMaxWidth(), weight(1)]}>
      <Row
        verticalAlignment="center"
        horizontalArrangement="spaceBetween"
        modifiers={[fillMaxWidth(), padding(16, 4, 16, 8)]}>
        <Text style={{ typography: 'titleSmall', fontWeight: 'bold' }}>
          {totalComments ? `Comments (${totalComments})` : 'Comments'}
        </Text>
      </Row>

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
          {videoId ? (
            <OutlinedButton onClick={() => void fetchComments(videoId)}>
              <Text>Retry</Text>
            </OutlinedButton>
          ) : null}
        </Column>
      ) : (
        <LazyColumn
          contentPadding={{ bottom: 16 }}
          modifiers={[fillMaxSize()]}>
          {comments.length === 0 ? (
            <Column
              horizontalAlignment="center"
              modifiers={[fillMaxWidth(), padding(16, 24, 16, 24)]}>
              <Text
                color={subtitleColor}
                style={{ typography: 'bodyMedium', textAlign: 'center' }}>
                No comments found.
              </Text>
            </Column>
          ) : (
            <LazyColumn.Items
              data={comments}
              keyExtractor={keyExtractor}
              estimatedItemSize={88}>
              {renderComment}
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
                  <Text>Load more</Text>
                )}
              </OutlinedButton>
            </Row>
          ) : null}
        </LazyColumn>
      )}

      <RepliesBottomSheet
        comment={selectedComment}
        clientContext={commentsCtxRef.current?.context}
        apiToken={commentsCtxRef.current?.apiToken || ''}
        subtitleColor={subtitleColor}
        onDismiss={handleDismissReplies}
      />
    </Column>
  );
}
