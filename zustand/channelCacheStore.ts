import { create } from 'zustand';

export interface CachedChannelInfo {
  channelId: string;
  channel: string;
  channelThumbnails: string[];
  subscriberCountText: string;
  uploadsPlaylistId: string;
}

interface ChannelCacheState {
  videoToChannel: Record<string, CachedChannelInfo>;
  setChannelForVideo: (videoId: string, info: CachedChannelInfo) => void;
  clearChannelCache: () => void;
}

// In-memory only (no persist middleware) so videoId -> channel lookups stay cached while the app runs.
// Channel upload videos reuse usePlaylistCacheStore keyed by uploadsPlaylistId (UULF...).
export const useChannelCacheStore = create<ChannelCacheState>()((set) => ({
  videoToChannel: {},
  setChannelForVideo: (videoId, info) =>
    set((state) => ({
      videoToChannel: {
        ...state.videoToChannel,
        [videoId]: info,
      },
    })),
  clearChannelCache: () => set({ videoToChannel: {} }),
}));
