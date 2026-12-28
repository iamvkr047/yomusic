import {
  Button,
  CircularProgressIndicator,
  Column,
  getMaterialColors,
  LazyColumn,
  LoadingIndicator,
  OutlinedButton,
  Row,
  Spacer,
  Surface,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  fillMaxSize,
  fillMaxWidth,
  height,
  padding,
  paddingAll,
  size,
} from '@expo/ui/jetpack-compose/modifiers';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Yt } from '@/api';
import type { ChannelType, PlaylistType, VideoType } from '@/api/types_api';
import AppBar from '@/components/Appbar';
import { MaterialHost, THEME_SEED_COLOR } from '@/components/MaterialHost';
import { MINI_PLAYER_HEIGHT } from '@/components/MiniPlayer';
import {
  type SearchResultEntry,
  SearchResultRow,
} from '@/components/search/SearchResultRow';
import { isHttpUrl, resolveSearchLink } from '@/lib/resolveSearchLink';
import { usePlayerStore } from '@/zustand/playerStore';
import { useThemeStore } from '@/zustand/themeStore';

function getSearchEntryId(entry: SearchResultEntry): string {
  if (entry.type === 'playlist') return (entry.data as PlaylistType).playlistId;
  if (entry.type === 'channel') return (entry.data as ChannelType).channelId;
  return (entry.data as VideoType).videoId;
}

export default function SearchViewScreen() {
  const { term } = useLocalSearchParams<{ term: string }>();
  const searchTerm = typeof term === 'string' ? decodeURIComponent(term) : '';
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const colorScheme = useThemeStore((s) => s.colorScheme);
  const loadVideo = usePlayerStore((s) => s.loadVideo);
  const setQueue = usePlayerStore((s) => s.setQueue);
  const hasMiniPlayer = usePlayerStore((s) => Boolean(s.videoId));

  const [items, setItems] = useState<SearchResultEntry[]>([]);
  const [nextPage, setNextPage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const paginationRef = useRef<{ context: any; apiToken: string } | null>(null);

  const colors = useMemo(
    () =>
      getMaterialColors({
        scheme: colorScheme,
        seedColor: THEME_SEED_COLOR,
      }),
    [colorScheme],
  );

  const fetchResults = useCallback(
    async (query: string) => {
      const trimmed = query.trim();
      if (!trimmed) {
        setItems([]);
        setIsLoading(false);
        setError('No search query provided.');
        return;
      }

      setIsLoading(true);
      setError(null);
      try {
        if (isHttpUrl(trimmed)) {
          const linkRes = await resolveSearchLink(trimmed);
          setNextPage('');
          paginationRef.current = null;
          if (!linkRes.entry) {
            setItems([]);
            setError(linkRes.error ?? 'Unable to resolve link.');
            return;
          }
          setItems([linkRes.entry]);
          return;
        }

        const res = await Yt.search(trimmed);
        if (!res?.result) {
          setError('Unable to load search results.');
          setItems([]);
          setNextPage('');
          paginationRef.current = null;
          return;
        }
        setItems(res.result.contents);
        setNextPage(res.result.nextPage ?? '');
        paginationRef.current = { context: res.context, apiToken: res.apiToken };
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to load search results.',
        );
        setItems([]);
        setNextPage('');
        paginationRef.current = null;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    const trimmed = searchTerm.trim();

    if (!trimmed) {
      setItems([]);
      setNextPage('');
      paginationRef.current = null;
      setIsLoading(false);
      setError('No search query provided.');
      return;
    }

    setIsLoading(true);
    setError(null);

    if (isHttpUrl(trimmed)) {
      void resolveSearchLink(trimmed)
        .then((linkRes) => {
          if (cancelled) return;
          setNextPage('');
          paginationRef.current = null;
          if (!linkRes.entry) {
            setItems([]);
            setError(linkRes.error ?? 'Unable to resolve link.');
            return;
          }
          setItems([linkRes.entry]);
        })
        .catch((err) => {
          if (cancelled) return;
          setError(
            err instanceof Error ? err.message : 'Failed to resolve link.',
          );
          setItems([]);
          setNextPage('');
          paginationRef.current = null;
        })
        .finally(() => {
          if (cancelled) return;
          setIsLoading(false);
        });

      return () => {
        cancelled = true;
      };
    }

    void Yt.search(trimmed)
      .then((res) => {
        if (cancelled) return;
        if (!res?.result) {
          setError('Unable to load search results.');
          setItems([]);
          setNextPage('');
          paginationRef.current = null;
          return;
        }
        setItems(res.result.contents);
        setNextPage(res.result.nextPage ?? '');
        paginationRef.current = { context: res.context, apiToken: res.apiToken };
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : 'Failed to load search results.',
        );
        setItems([]);
        setNextPage('');
        paginationRef.current = null;
      })
      .finally(() => {
        if (cancelled) return;
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [searchTerm]);

  const handleLoadMore = useCallback(async () => {
    const paging = paginationRef.current;
    if (isLoadingMore || !nextPage || !paging) return;
    setIsLoadingMore(true);
    try {
      const res = await Yt.getSearchNext(
        nextPage,
        paging.context,
        paging.apiToken,
      );
      if (res) {
        setItems((prev) => {
          const seen = new Set(
            prev.map((entry) => `${entry.type}:${getSearchEntryId(entry)}`),
          );
          const uniqueNext = res.contents.filter((entry) => {
            const key = `${entry.type}:${getSearchEntryId(entry)}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
          return [...prev, ...uniqueNext];
        });
        setNextPage(res.nextPage ?? '');
      }
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoadingMore, nextPage]);

  const handleSelectItem = useCallback(
    (entry: SearchResultEntry) => {
      if (entry.type === 'playlist') {
        const playlist = entry.data as PlaylistType;
        router.push(`/playlistview/${playlist.playlistId}` as any);
        return;
      }

      if (entry.type === 'channel') {
        const channel = entry.data as ChannelType;
        router.push({
          pathname: '/channel/[videoId]' as any,
          params: {
            videoId: channel.channelId,
            name: channel.title,
            thumbnail: channel.thumbnail,
            subText: channel.videoCountText,
          },
        });
        return;
      }
      
      const video = entry.data as VideoType;
      loadVideo(video.videoId, { items: [video], currentIndex: 0 });

      void Yt.getShortRDPlaylistVideos(`RD${video.videoId}`)
        .then((res) => {
          const suggested = res?.playlist.videoItems.items ?? [];
          if (suggested.length === 0) return;
          // Ignore stale response if the user switched to another track.
          if (usePlayerStore.getState().videoId !== video.videoId) return;

          const existingIndex = suggested.findIndex(
            (item) => item.videoId === video.videoId,
          );
          if (existingIndex >= 0) {
            setQueue({ items: suggested, currentIndex: existingIndex });
          } else {
            setQueue({ items: [video, ...suggested], currentIndex: 0 });
          }
        })
        .catch(() => {
          // Keep the single-item queue if fetching suggestions fails.
        });
    },
    [router, loadVideo, setQueue],
  );

  const keyExtractor = useCallback(
    (entry: SearchResultEntry, index: number) =>
      `${entry.type}-${getSearchEntryId(entry)}-${index}`,
    [],
  );

  const renderItem = useCallback(
    ({ item }: { item: SearchResultEntry }) => (
      <SearchResultRow
        item={item}
        subtitleColor={colors.onSurfaceVariant}
        onPress={() => handleSelectItem(item)}
      />
    ),
    [colors.onSurfaceVariant, handleSelectItem],
  );

  const bottomPadding = hasMiniPlayer
    ? MINI_PLAYER_HEIGHT + insets.bottom + 24
    : insets.bottom + 24;

  return (
    <MaterialHost style={{ flex: 1 }}>
      <Surface modifiers={[fillMaxSize()]}>
        <Column modifiers={[fillMaxSize()]}>
          <AppBar
            title={searchTerm || 'Search Results'}
            hasBackBtn
            hasSearch={false}
          />

          {isLoading ? (
            <Column
              modifiers={[fillMaxSize(), paddingAll(16)]}
              verticalArrangement="center"
              horizontalAlignment="center">
              <LoadingIndicator />
            </Column>
          ) : error ? (
            <Column
              modifiers={[fillMaxSize(), paddingAll(24)]}
              verticalArrangement="center"
              horizontalAlignment="center">
              <Text style={{ typography: 'bodyLarge', textAlign: 'center' }}>
                {error}
              </Text>
              <Spacer modifiers={[height(16)]} />
              <Button onClick={() => void fetchResults(searchTerm)}>
                <Text>Retry</Text>
              </Button>
            </Column>
          ) : (
            <>
              <Text
                maxLines={1}
                overflow="ellipsis"
                color={colors.onSurfaceVariant}
                style={{ typography: 'bodyMedium' }}
                modifiers={[fillMaxWidth(), padding(16, 8, 16, 8)]}>
                {`Search results for '${searchTerm}' • ${items.length} ${
                  items.length === 1 ? 'item' : 'items'
                }`}
              </Text>

              {items.length === 0 ? (
                <Column
                  modifiers={[fillMaxSize(), paddingAll(24)]}
                  verticalArrangement="center"
                  horizontalAlignment="center">
                  <Text
                    color={colors.onSurfaceVariant}
                    style={{ typography: 'bodyLarge', textAlign: 'center' }}>
                    No results found.
                  </Text>
                </Column>
              ) : (
                <LazyColumn
                  contentPadding={{ bottom: bottomPadding }}
                  modifiers={[fillMaxSize()]}>
                  <LazyColumn.Items
                    data={items}
                    keyExtractor={keyExtractor}
                    estimatedItemSize={80}>
                    {renderItem}
                  </LazyColumn.Items>

                  {nextPage ? (
                    <Row
                      horizontalArrangement="center"
                      modifiers={[fillMaxWidth(), padding(16, 12, 16, 12)]}>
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
            </>
          )}
        </Column>
      </Surface>
    </MaterialHost>
  );
}
