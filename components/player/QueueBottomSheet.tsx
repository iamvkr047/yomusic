import {
  Column,
  Image,
  LazyColumn,
  ModalBottomSheet,
  type ModalBottomSheetRef,
  Row,
  Spacer,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  background,
  clickable,
  clip,
  fillMaxSize,
  fillMaxWidth,
  height,
  padding,
  Shapes,
  size,
  weight,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { memo, useCallback, useMemo, useRef } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { VideoType } from '@/api/types_api';
import { usePlayerStore } from '@/zustand/playerStore';

const THUMB_SHAPE = Shapes.RoundedCorner(6);
const ACTIVE_ROW_SHAPE = Shapes.RoundedCorner(10);

const QueueItemRow = memo(function QueueItemRow({
  item,
  isCurrent,
  activeBackgroundColor,
  activeTextColor,
  onPress,
}: {
  item: VideoType;
  isCurrent: boolean;
  activeBackgroundColor: string;
  activeTextColor: string;
  onPress: () => void;
}) {
  return (
    <Row
      verticalAlignment="center"
      modifiers={[
        fillMaxWidth(),
        clip(ACTIVE_ROW_SHAPE),
        ...(isCurrent ? [background(activeBackgroundColor)] : []),
        clickable(onPress),
        padding(8, 6, 10, 6),
      ]}>
      <Image
        source={{
          uri: `https://i.ytimg.com/vi/${item.videoId}/mqdefault.jpg`,
        }}
        contentScale="crop"
        contentDescription={item.title}
        modifiers={[size(56, 36), clip(THUMB_SHAPE)]}
      />
      <Spacer modifiers={[width(12)]} />
      <Text
        maxLines={1}
        overflow="ellipsis"
        color={isCurrent ? activeTextColor : undefined}
        style={{
          typography: 'bodyMedium',
          fontWeight: isCurrent ? 'bold' : 'normal',
        }}
        modifiers={[weight(1)]}>
        {item.title}
      </Text>
    </Row>
  );
});

type QueueBottomSheetProps = {
  visible: boolean;
  activeBackgroundColor: string;
  activeTextColor: string;
  subtitleColor: string;
  onDismiss: () => void;
};

export const QueueBottomSheet = memo(function QueueBottomSheet({
  visible,
  activeBackgroundColor,
  activeTextColor,
  subtitleColor,
  onDismiss,
}: QueueBottomSheetProps) {
  const { height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sheetRef = useRef<ModalBottomSheetRef>(null);

  const queue = usePlayerStore((s) => s.queue);
  const loadVideo = usePlayerStore((s) => s.loadVideo);

  const sheetHeight = useMemo(
    () => Math.round(screenHeight * 0.7),
    [screenHeight],
  );

  const handleSelectItem = useCallback(
    (item: VideoType, index: number) => {
      loadVideo(item.videoId, {
        items: queue.items,
        currentIndex: index,
      });
    },
    [loadVideo, queue.items],
  );

  const keyExtractor = useCallback(
    (item: VideoType, index: number) => `${item.videoId}-${index}`,
    [],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: VideoType; index: number }) => (
      <QueueItemRow
        item={item}
        isCurrent={index === queue.currentIndex}
        activeBackgroundColor={activeBackgroundColor}
        activeTextColor={activeTextColor}
        onPress={() => handleSelectItem(item, index)}
      />
    ),
    [
      queue.currentIndex,
      activeBackgroundColor,
      activeTextColor,
      handleSelectItem,
    ],
  );

  if (!visible) {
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
        modifiers={[fillMaxWidth(), height(sheetHeight), padding(12, 12, 12, 0)]}>
        <Row
          verticalAlignment="center"
          horizontalArrangement="spaceBetween"
          modifiers={[fillMaxWidth(), padding(4, 0, 4, 10)]}>
          <Text style={{ typography: 'titleMedium', fontWeight: 'bold' }}>
            Queue
          </Text>
          <Text color={subtitleColor} style={{ typography: 'bodySmall' }}>
            {`${queue.items.length} ${queue.items.length === 1 ? 'song' : 'songs'}`}
          </Text>
        </Row>

        {queue.items.length === 0 ? (
          <Column
            modifiers={[fillMaxSize(), padding(16, 24, 16, 24)]}
            verticalArrangement="center"
            horizontalAlignment="center">
            <Text
              color={subtitleColor}
              style={{ typography: 'bodyMedium', textAlign: 'center' }}>
              Queue is empty.
            </Text>
          </Column>
        ) : (
          <LazyColumn
            verticalArrangement={{ spacedBy: 4 }}
            contentPadding={{ bottom: insets.bottom + 12 }}
            modifiers={[fillMaxSize()]}>
            <LazyColumn.Items
              data={queue.items}
              keyExtractor={keyExtractor}
              estimatedItemSize={48}>
              {renderItem}
            </LazyColumn.Items>
          </LazyColumn>
        )}
      </Column>
    </ModalBottomSheet>
  );
});
