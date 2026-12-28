// Here we have all app core data state like home music, playlists, favorites.

import { Yt } from '@/api';
import { homeSongsType, PlaylistType, VideoType } from '@/api/types_api';
import type { UpdateInfo } from '@/lib/checkUpdate';
import { recordLikeBonus, recordPlaylistBonus } from '@/lib/keepListening';
import showToast from '@/lib/showToast';
import { mmkvStorage } from '@/lib/storage';
import { usePlaylistCacheStore } from '@/zustand/playlistCacheStore';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

const HOME_SONGS_CACHE_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours

export interface AppDataState {
  homeSongs: homeSongsType;
  homeSongsExpiresAt: number | null;
  country: string;
  hasHydrated: boolean;
  isLoadingHomeSongs: boolean;
  homeSongsError: string | null;
  updateInfo: UpdateInfo | null;
  setUpdateInfo: (info: UpdateInfo | null) => void;
  setHasHydrated: (hydrated: boolean) => void;
  setCountry: (code: string) => void;
  getHomeSongs: () => Promise<void>;
  favorites: VideoType[];
  toggleFavorite: (video: VideoType) => void;
  history: VideoType[];
  addToHistory: (video: VideoType) => void;
  removeFromHistory: (videoId: string) => void;
  clearHistory: () => void;
  playlists: PlaylistType[];
  addPlaylist: (playlist: PlaylistType) => boolean;
  createCustomPlaylist: (title: string) => PlaylistType;
  removePlaylist: (playlistId: string) => void;
  removeVideoFromPlaylist: (playlistId: string, videoId: string) => void;
  addVideoToPlaylists: (playlistIds: string[], video: VideoType) => void;
  importData: (playlists: PlaylistType[], favorites: VideoType[]) => void;
  recentSearches: string[];
  addRecentSearch: (query: string) => void;
  removeRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
}

export const useAppDataStore = create<AppDataState>()(
  persist(
    (set) => ({
      
      homeSongs: { music: [], albums: [] },
      homeSongsExpiresAt: null,
      country: 'IN',
      hasHydrated: false,
      isLoadingHomeSongs: false,
      homeSongsError: null,
      updateInfo: null,
      favorites: [],
      history: [],
      playlists: [],
      recentSearches: [],
      setUpdateInfo: (info) => set({ updateInfo: info }),
      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),
      setCountry: (code) => {
        const normalized = code.toUpperCase();
        Yt.setCountry(normalized);
        usePlaylistCacheStore.getState().clearPlaylistCache();
        set({ country: normalized, homeSongsExpiresAt: null });
        showToast(`Country changed to ${normalized}`);
        void useAppDataStore.getState().getHomeSongs();
      },
      toggleFavorite: (video) =>
        set((state) => {
          const favoriteIds = new Set(state.favorites.map((item) => item.videoId));
          if (favoriteIds.has(video.videoId)) {
            showToast('Removed from favorites');
            return {
              favorites: state.favorites.filter((item) => item.videoId !== video.videoId),
            };
          }
          showToast('Added to favorites');
          recordLikeBonus(video);
          return {
            favorites: [video, ...state.favorites],
          };
        }),
      addToHistory: (video) =>
        set((state) => {
          if (!video.videoId) return state;
          const existingIndex = state.history.findIndex(
            (item) => item.videoId === video.videoId,
          );
          if (existingIndex === 0) {
            return state;
          }
          if (existingIndex > 0) {
            const nextHistory = state.history.slice();
            const [existing] = nextHistory.splice(existingIndex, 1);
            nextHistory.unshift({
              ...existing,
              title: video.title || existing.title,
              channel: video.channel || existing.channel,
              duration: video.duration > 0 ? video.duration : existing.duration,
            });
            return { history: nextHistory };
          }
          return {
            history: [video, ...state.history],
          };
        }),
      removeFromHistory: (videoId) =>
        set((state) => {
          const index = state.history.findIndex((item) => item.videoId === videoId);
          if (index === -1) return state;
          const nextHistory = state.history.slice();
          nextHistory.splice(index, 1);
          showToast('Removed from history');
          return { history: nextHistory };
        }),
      clearHistory: () => {
        set({ history: [] });
        showToast('History cleared');
      },
      addPlaylist: (playlist) => {
        let added = false;
        set((state) => {
          const existingIds = new Set(state.playlists.map((item) => item.playlistId));
          if (existingIds.has(playlist.playlistId)) {
            return state;
          }
          added = true;
          return {
            playlists: [playlist, ...state.playlists],
          };
        });
        showToast(added ? 'Playlist saved' : 'Playlist already saved');
        return added;
      },
      createCustomPlaylist: (title) => {
        const newPlaylist: PlaylistType = {
          playlistId: `custom_${Date.now()}`,
          thumbnail: '',
          title: title.trim(),
          channel: 'Custom playlist',
          isCustomChannel: true,
          videoItems: { items: [], nextPage: '' },
        };
        set((state) => ({
          playlists: [newPlaylist, ...state.playlists],
        }));
        showToast('Playlist created');
        return newPlaylist;
      },
      removePlaylist: (playlistId) => {
        set((state) => ({
          playlists: state.playlists.filter((item) => item.playlistId !== playlistId),
        }));
        showToast('Playlist removed');
      },
      removeVideoFromPlaylist: (playlistId, videoId) => {
        set((state) => ({
          playlists: state.playlists.map((playlist) =>
            playlist.playlistId === playlistId
              ? {
                  ...playlist,
                  videoItems: {
                    ...playlist.videoItems,
                    items: playlist.videoItems.items.filter((item) => item.videoId !== videoId),
                  },
                }
              : playlist,
          ),
        }));
        showToast('Removed from playlist');
      },
      addVideoToPlaylists: (playlistIds, video) => {
        if (playlistIds.length === 0) return;
        const targetIds = new Set(playlistIds);
        let addedCount = 0;
        set((state) => ({
          playlists: state.playlists.map((playlist) => {
            if (!targetIds.has(playlist.playlistId) || !playlist.isCustomChannel) {
              return playlist;
            }
            const existingVideoIds = new Set(
              playlist.videoItems.items.map((item) => item.videoId),
            );
            if (existingVideoIds.has(video.videoId)) {
              return playlist;
            }
            addedCount += 1;
            return {
              ...playlist,
              videoItems: {
                ...playlist.videoItems,
                items: [video, ...playlist.videoItems.items],
              },
            };
          }),
        }));
        if (addedCount > 0) {
          recordPlaylistBonus(video);
          showToast(
            addedCount === 1
              ? 'Added to playlist'
              : `Added to ${addedCount} playlists`,
          );
        } else {
          showToast('Already in selected playlist');
        }
      },
      importData: (playlists, favorites) => {
        set({ playlists, favorites });
        showToast('Data imported successfully');
      },
      addRecentSearch: (query) => {
        const trimmed = query.trim();
        if (!trimmed) return;
        const normalized = trimmed.toLowerCase();
        set((state) => ({
          recentSearches: [
            trimmed,
            ...state.recentSearches.filter(
              (item) => item.toLowerCase() !== normalized,
            ),
          ],
        }));
      },
      removeRecentSearch: (query) =>
        set((state) => ({
          recentSearches: state.recentSearches.filter((item) => item !== query),
        })),
      clearRecentSearches: () => {
        set({ recentSearches: [] });
        showToast('Search history cleared');
      },
      getHomeSongs: async () => {
        set({ isLoadingHomeSongs: true, homeSongsError: null });
        try {
          const res = await Yt.getMusicHomeFeed();
          if (res) {
            set({
              homeSongs: res,
              homeSongsExpiresAt: Date.now() + HOME_SONGS_CACHE_TTL_MS,
              isLoadingHomeSongs: false,
            });
          } else {
            set({
              homeSongsError: 'Unable to load music feed right now.',
              isLoadingHomeSongs: false,
            });
            showToast('Unable to load music feed');
          }
        } catch (error) {
          const message =
            error instanceof Error ? error.message : 'Failed to load music feed.';
          set({
            homeSongsError: message,
            isLoadingHomeSongs: false,
          });
          showToast('Failed to load music feed');
        }
      },
    }),
    {
      name: 'app-data-store',
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state) => ({
        homeSongs: state.homeSongs,
        homeSongsExpiresAt: state.homeSongsExpiresAt,
        country: state.country,
        favorites: state.favorites,
        history: state.history,
        playlists: state.playlists,
        recentSearches: state.recentSearches,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.country) {
          Yt.setCountry(state.country);
        }
        state?.setHasHydrated(true);
      },
    },
  ),
);
