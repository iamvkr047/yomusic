import {
  Box,
  Column,
  getMaterialColors,
  Icon,
  IconButton,
  LazyColumn,
  LinearProgressIndicator,
  OutlinedTextField,
  Row,
  Spacer,
  Surface,
  Text,
  type TextFieldRef,
  useNativeState,
} from '@expo/ui/jetpack-compose';
import {
  clickable,
  fillMaxSize,
  fillMaxWidth,
  height,
  padding,
  paddingAll,
  weight,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { useRouter } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Yt } from '@/api';
import AppBar from '@/components/Appbar';
import { MaterialHost, THEME_SEED_COLOR } from '@/components/MaterialHost';
import { MINI_PLAYER_HEIGHT } from '@/components/MiniPlayer';
import { isHttpUrl } from '@/lib/resolveSearchLink';
import { useAppDataStore } from '@/zustand/appDataStore';
import { usePlayerStore } from '@/zustand/playerStore';
import { useThemeStore } from '@/zustand/themeStore';

const SEARCH_ICON = require('@/assets/icons/ic_search.xml');
const HISTORY_ICON = require('@/assets/icons/ic_history.xml');
const CLOSE_ICON = require('@/assets/icons/ic_close.xml');
const ARROW_UP_LEFT_ICON = require('@/assets/icons/ic_arrow_up_left.xml');

const SUGGESTION_DEBOUNCE_MS = 1000;

const RecentSearchRow = memo(function RecentSearchRow({
  query,
  iconColor,
  onPress,
  onRemove,
}: {
  query: string;
  iconColor: string;
  onPress: () => void;
  onRemove: () => void;
}) {
  return (
    <Row
      verticalAlignment="center"
      modifiers={[
        fillMaxWidth(),
        clickable(onPress),
        padding(16, 4, 8, 4),
      ]}>
      <Icon
        source={HISTORY_ICON}
        tint={iconColor}
        contentDescription="Recent search"
        size={22}
      />
      <Spacer modifiers={[width(16)]} />
      <Text
        maxLines={1}
        overflow="ellipsis"
        style={{ typography: 'bodyLarge' }}
        modifiers={[weight(1)]}>
        {query}
      </Text>
      <IconButton onClick={onRemove}>
        <Icon
          source={CLOSE_ICON}
          tint={iconColor}
          contentDescription={`Remove ${query}`}
          size={20}
        />
      </IconButton>
    </Row>
  );
});

const SuggestionRow = memo(function SuggestionRow({
  suggestion,
  iconColor,
  onPress,
  onFill,
}: {
  suggestion: string;
  iconColor: string;
  onPress: () => void;
  onFill: () => void;
}) {
  return (
    <Row
      verticalAlignment="center"
      modifiers={[
        fillMaxWidth(),
        clickable(onPress),
        padding(16, 4, 8, 4),
      ]}>
      <Icon
        source={SEARCH_ICON}
        tint={iconColor}
        contentDescription="Suggestion"
        size={22}
      />
      <Spacer modifiers={[width(16)]} />
      <Text
        maxLines={1}
        overflow="ellipsis"
        style={{ typography: 'bodyLarge' }}
        modifiers={[weight(1)]}>
        {suggestion}
      </Text>
      <IconButton onClick={onFill}>
        <Icon
          source={ARROW_UP_LEFT_ICON}
          tint={iconColor}
          contentDescription={`Fill ${suggestion}`}
          size={20}
        />
      </IconButton>
    </Row>
  );
});

export default function SearchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const inputRef = useRef<TextFieldRef>(null);
  const queryState = useNativeState('');

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false);

  const colorScheme = useThemeStore((s) => s.colorScheme);
  const recentSearches = useAppDataStore((s) => s.recentSearches);
  const addRecentSearch = useAppDataStore((s) => s.addRecentSearch);
  const removeRecentSearch = useAppDataStore((s) => s.removeRecentSearch);
  const clearRecentSearches = useAppDataStore((s) => s.clearRecentSearches);
  const hasMiniPlayer = usePlayerStore((s) => Boolean(s.videoId));

  const colors = useMemo(
    () =>
      getMaterialColors({
        scheme: colorScheme,
        seedColor: THEME_SEED_COLOR,
      }),
    [colorScheme],
  );

  const trimmedQuery = query.trim();
  const isUrlQuery = isHttpUrl(trimmedQuery);
  const isShowingSuggestions = trimmedQuery.length > 0 && !isUrlQuery;

  useEffect(() => {
    if (!trimmedQuery || isUrlQuery) {
      setSuggestions([]);
      setIsFetchingSuggestions(false);
      return;
    }

    let cancelled = false;
    const timeoutId = setTimeout(() => {
      setIsFetchingSuggestions(true);
      void Yt.getAutoCompleteMusicSearch(trimmedQuery)
        .then((results) => {
          if (cancelled) return;
          setSuggestions(results ?? []);
        })
        .finally(() => {
          if (cancelled) return;
          setIsFetchingSuggestions(false);
        });
    }, SUGGESTION_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [trimmedQuery]);

  const handleQueryChange = useCallback((value: string) => {
    setQuery(value);
  }, []);

  const handleSubmit = useCallback(
    (value: string) => {
      const trimmed = value.trim();
      if (!trimmed) return;
      addRecentSearch(trimmed);
      router.push(`/searchview/${encodeURIComponent(trimmed)}` as any);
    },
    [addRecentSearch, router],
  );

  const handleSelectRecent = useCallback(
    (item: string) => {
      handleSubmit(item);
    },
    [handleSubmit],
  );

  const handleRemoveRecent = useCallback(
    (item: string) => {
      removeRecentSearch(item);
    },
    [removeRecentSearch],
  );

  const handleSelectSuggestion = useCallback(
    (suggestion: string) => {
      handleSubmit(suggestion);
    },
    [handleSubmit],
  );

  const handleFillSuggestion = useCallback((suggestion: string) => {
    setQuery(suggestion);
    const ref = inputRef.current;
    if (!ref) return;
    void ref.setText(suggestion).then(() =>
      ref.setSelection(suggestion.length, suggestion.length),
    );
  }, []);

  const recentKeyExtractor = useCallback((item: string) => item, []);
  const suggestionKeyExtractor = useCallback(
    (item: string, index: number) => `${item}-${index}`,
    [],
  );

  const renderRecentItem = useCallback(
    ({ item }: { item: string }) => (
      <RecentSearchRow
        query={item}
        iconColor={colors.onSurfaceVariant}
        onPress={() => handleSelectRecent(item)}
        onRemove={() => handleRemoveRecent(item)}
      />
    ),
    [colors.onSurfaceVariant, handleSelectRecent, handleRemoveRecent],
  );

  const renderSuggestionItem = useCallback(
    ({ item }: { item: string }) => (
      <SuggestionRow
        suggestion={item}
        iconColor={colors.onSurfaceVariant}
        onPress={() => handleSelectSuggestion(item)}
        onFill={() => handleFillSuggestion(item)}
      />
    ),
    [colors.onSurfaceVariant, handleSelectSuggestion, handleFillSuggestion],
  );

  const bottomPadding = hasMiniPlayer
    ? MINI_PLAYER_HEIGHT + insets.bottom + 24
    : insets.bottom + 24;

  return (
    <MaterialHost style={{ flex: 1 }}>
      <Surface modifiers={[fillMaxSize()]}>
        <Column modifiers={[fillMaxSize()]}>
          <AppBar
            title="Search"
            hasBackBtn
            hasSearch={false}
          />

          <OutlinedTextField
            ref={inputRef}
            value={queryState}
            singleLine
            autoFocus
            keyboardOptions={{
              imeAction: 'search',
              autoCorrectEnabled: false,
            }}
            keyboardActions={{
              onSearch: handleSubmit,
              onDone: handleSubmit,
            }}
            onValueChange={handleQueryChange}
            modifiers={[fillMaxWidth(), padding(16, 8, 16, 12)]}>
            <OutlinedTextField.Label>
              <Text>Search songs, playlists...</Text>
            </OutlinedTextField.Label>
            <OutlinedTextField.LeadingIcon>
              <Icon source={SEARCH_ICON} contentDescription="Search" />
            </OutlinedTextField.LeadingIcon>
          </OutlinedTextField>

          <Box
            modifiers={[fillMaxWidth(), height(4), padding(16, 0, 16, 0)]}>
            {isFetchingSuggestions ? (
              <LinearProgressIndicator modifiers={[fillMaxWidth()]} />
            ) : null}
          </Box>

          {isShowingSuggestions ? (
            <Column key="suggestions" modifiers={[fillMaxWidth(), weight(1)]}>
              <Row
                verticalAlignment="center"
                modifiers={[fillMaxWidth(), padding(16, 4, 16, 8)]}>
                <Text style={{ typography: 'titleMedium', fontWeight: 'bold' }}>
                  Suggestions
                </Text>
              </Row>

              {suggestions.length === 0 && !isFetchingSuggestions ? (
                <Column
                  modifiers={[fillMaxSize(), paddingAll(24)]}
                  verticalArrangement="center"
                  horizontalAlignment="center">
                  <Text
                    color={colors.onSurfaceVariant}
                    style={{ typography: 'bodyLarge', textAlign: 'center' }}>
                    No suggestions found.
                  </Text>
                </Column>
              ) : (
                <LazyColumn
                  contentPadding={{ bottom: bottomPadding }}
                  modifiers={[fillMaxSize()]}>
                  <LazyColumn.Items
                    data={suggestions}
                    keyExtractor={suggestionKeyExtractor}
                    estimatedItemSize={52}>
                    {renderSuggestionItem}
                  </LazyColumn.Items>
                </LazyColumn>
              )}
            </Column>
          ) : (
            <Column key="recent" modifiers={[fillMaxWidth(), weight(1)]}>
              <Row
                verticalAlignment="center"
                horizontalArrangement="spaceBetween"
                modifiers={[fillMaxWidth(), padding(16, 4, 8, 4)]}>
                <Text
                  style={{ typography: 'titleMedium', fontWeight: 'bold' }}
                  modifiers={[weight(1)]}>
                  Recent Searches
                </Text>
                {recentSearches.length > 0 ? (
                  <IconButton onClick={clearRecentSearches}>
                    <Icon
                      source={CLOSE_ICON}
                      contentDescription="Clear all recent searches"
                    />
                  </IconButton>
                ) : null}
              </Row>

              {recentSearches.length === 0 ? (
                <Column
                  modifiers={[fillMaxSize(), paddingAll(24)]}
                  verticalArrangement="center"
                  horizontalAlignment="center">
                  <Text
                    color={colors.onSurfaceVariant}
                    style={{ typography: 'bodyLarge', textAlign: 'center' }}>
                    No recent searches yet.
                  </Text>
                </Column>
              ) : (
                <LazyColumn
                  contentPadding={{ bottom: bottomPadding }}
                  modifiers={[fillMaxSize()]}>
                  <LazyColumn.Items
                    data={recentSearches}
                    keyExtractor={recentKeyExtractor}
                    estimatedItemSize={52}>
                    {renderRecentItem}
                  </LazyColumn.Items>
                </LazyColumn>
              )}
            </Column>
          )}
        </Column>
      </Surface>
    </MaterialHost>
  );
}
