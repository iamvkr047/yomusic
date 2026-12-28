import {
  Button,
  Card,
  Checkbox,
  Column,
  HorizontalDivider,
  Icon,
  ListItem,
  ModalBottomSheet,
  type ModalBottomSheetRef,
  Spacer,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  clickable,
  fillMaxWidth,
  height,
  padding,
} from '@expo/ui/jetpack-compose/modifiers';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { VideoType } from '@/api/types_api';
import { useAppDataStore } from '@/zustand/appDataStore';

const PLAYLIST_ICON = require('@/assets/icons/ic_playlist_play.xml');

type AddToPlaylistSheetProps = {
  visible: boolean;
  video: VideoType | null;
  subtitleColor: string;
  onDismiss: () => void;
};

export const AddToPlaylistSheet = memo(function AddToPlaylistSheet({
  visible,
  video,
  subtitleColor,
  onDismiss,
}: AddToPlaylistSheetProps) {
  const playlists = useAppDataStore((s) => s.playlists);
  const addVideoToPlaylists = useAppDataStore((s) => s.addVideoToPlaylists);

  const sheetRef = useRef<ModalBottomSheetRef>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());

  const customPlaylists = useMemo(
    () => playlists.filter((playlist) => playlist.isCustomChannel),
    [playlists],
  );

  // Build an O(1) lookup set of custom playlist IDs that already contain this video.
  const alreadyAddedIds = useMemo(() => {
    const ids = new Set<string>();
    if (!video) return ids;
    for (const playlist of customPlaylists) {
      const videoIds = new Set(playlist.videoItems.items.map((item) => item.videoId));
      if (videoIds.has(video.videoId)) {
        ids.add(playlist.playlistId);
      }
    }
    return ids;
  }, [customPlaylists, video]);

  useEffect(() => {
    if (!visible) {
      setSelectedIds(new Set());
    }
  }, [visible, video?.videoId]);

  const closeSheet = useCallback(async () => {
    if (sheetRef.current) {
      await sheetRef.current.hide();
    }
    setSelectedIds(new Set());
    onDismiss();
  }, [onDismiss]);

  const handleTogglePlaylist = useCallback(
    (playlistId: string) => {
      if (alreadyAddedIds.has(playlistId)) return;
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(playlistId)) {
          next.delete(playlistId);
        } else {
          next.add(playlistId);
        }
        return next;
      });
    },
    [alreadyAddedIds],
  );

  const handleConfirmAdd = useCallback(() => {
    if (!video || selectedIds.size === 0) return;
    addVideoToPlaylists(Array.from(selectedIds), video);
    void closeSheet();
  }, [video, selectedIds, addVideoToPlaylists, closeSheet]);

  if (!visible || !video) {
    return null;
  }

  return (
    <ModalBottomSheet
      ref={sheetRef}
      onDismissRequest={() => {
        setSelectedIds(new Set());
        onDismiss();
      }}>
      <Column modifiers={[fillMaxWidth(), padding(16, 0, 16, 16)]}>
        <Text
          maxLines={1}
          overflow="ellipsis"
          style={{ typography: 'titleMedium', fontWeight: 'bold' }}
          modifiers={[padding(4, 0, 4, 12)]}>
          Add to playlist
        </Text>

        {customPlaylists.length === 0 ? (
          <Column
            modifiers={[fillMaxWidth(), padding(16, 24, 16, 24)]}
            horizontalAlignment="center">
            <Text
              color={subtitleColor}
              style={{ typography: 'bodyMedium', textAlign: 'center' }}>
              No custom playlists yet. Create one in the Playlist tab.
            </Text>
          </Column>
        ) : (
          <>
            <Card modifiers={[fillMaxWidth()]}>
              <Column modifiers={[fillMaxWidth()]}>
                {customPlaylists.map((playlist, index) => {
                  const isAlreadyAdded = alreadyAddedIds.has(playlist.playlistId);
                  const isChecked = isAlreadyAdded || selectedIds.has(playlist.playlistId);

                  return (
                    <Column key={playlist.playlistId} modifiers={[fillMaxWidth()]}>
                      {index > 0 ? <HorizontalDivider /> : null}
                      <ListItem
                        colors={{ containerColor: 'transparent' }}
                        modifiers={[
                          fillMaxWidth(),
                          ...(isAlreadyAdded
                            ? []
                            : [clickable(() => handleTogglePlaylist(playlist.playlistId))]),
                        ]}>
                        <ListItem.LeadingContent>
                          <Icon
                            source={PLAYLIST_ICON}
                            contentDescription={playlist.title}
                          />
                        </ListItem.LeadingContent>
                        <ListItem.HeadlineContent>
                          <Text maxLines={1} overflow="ellipsis" style={{ typography: 'bodyLarge' }}>
                            {playlist.title}
                          </Text>
                        </ListItem.HeadlineContent>
                        {isAlreadyAdded ? (
                          <ListItem.SupportingContent>
                            <Text color={subtitleColor} style={{ typography: 'bodySmall' }}>
                              Already added
                            </Text>
                          </ListItem.SupportingContent>
                        ) : null}
                        <ListItem.TrailingContent>
                          <Checkbox
                            value={isChecked}
                            enabled={!isAlreadyAdded}
                            onCheckedChange={() => handleTogglePlaylist(playlist.playlistId)}
                          />
                        </ListItem.TrailingContent>
                      </ListItem>
                    </Column>
                  );
                })}
              </Column>
            </Card>

            <Spacer modifiers={[height(16)]} />

            <Button
              enabled={selectedIds.size > 0}
              onClick={handleConfirmAdd}
              modifiers={[fillMaxWidth()]}>
              <Text style={{ typography: 'labelLarge', fontWeight: 'bold' }}>
                Add
              </Text>
            </Button>
          </>
        )}
      </Column>
    </ModalBottomSheet>
  );
});
