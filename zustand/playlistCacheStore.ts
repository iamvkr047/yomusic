import { create } from 'zustand';

import type { PlaylistType, VideoType } from '@/api/types_api';

export interface CachedPlaylist {
  playlist: PlaylistType;
  videos: VideoType[];
  nextPage: string;
  context: any;
  apiToken: string;
}

interface PlaylistCacheState {
  cache: Record<string, CachedPlaylist>;
  setPlaylistCache: (playlistId: string, entry: CachedPlaylist) => void;
  appendPlaylistVideos: (
    playlistId: string,
    newItems: VideoType[],
    nextPage: string,
  ) => void;
  clearPlaylistCache: (playlistId?: string) => void;
}

// In-memory only (no persist middleware) so fetched YT playlists stay cached while the app runs.
export const usePlaylistCacheStore = create<PlaylistCacheState>()((set) => ({
  cache: {},
  setPlaylistCache: (playlistId, entry) =>
    set((state) => ({
      cache: {
        ...state.cache,
        [playlistId]: entry,
      },
    })),
  appendPlaylistVideos: (playlistId, newItems, nextPage) =>
    set((state) => {
      const existing = state.cache[playlistId];
      if (!existing) return state;

      const existingIds = new Set(existing.videos.map((v) => v.videoId));
      const uniqueNew = newItems.filter((v) => !existingIds.has(v.videoId));

      return {
        cache: {
          ...state.cache,
          [playlistId]: {
            ...existing,
            videos: [...existing.videos, ...uniqueNew],
            nextPage,
          },
        },
      };
    }),
  clearPlaylistCache: (playlistId) =>
    set((state) => {
      if (!playlistId) {
        return { cache: {} };
      }
      const next = { ...state.cache };
      delete next[playlistId];
      return { cache: next };
    }),
}));
