import { create } from 'zustand';

import type { VideoType } from '@/api/types_api';
import {
  LISTEN_30S_POINTS,
  LISTEN_60S_POINTS,
  recordListenPoints,
} from '@/lib/keepListening';
import {
  extractVideoId,
  formatPlayerError,
  type PlayerEventMessage,
  type PlayerStateName,
} from '@/lib/playerHtml';
import showToast from '@/lib/showToast';
import { useAppDataStore } from '@/zustand/appDataStore';

type ScriptExecutor = (script: string) => Promise<string | null>;

export interface PlayerQueue {
  items: VideoType[];
  currentIndex: number;
}

export interface PlayerStoreState {
  isPlayerVisible: boolean;
  videoId: string | null;
  title: string;
  author: string;
  thumbnail: string;
  playerState: PlayerStateName;
  isPlaying: boolean;
  isReady: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  errorMessage: string | null;
  queue: PlayerQueue;
  _executor: ScriptExecutor | null;

  setIsPlayerVisible: (visible: boolean) => void;
  registerExecutor: (executor: ScriptExecutor) => void;
  unregisterExecutor: () => void;
  setQueue: (queue: PlayerQueue) => void;
  addToPlayNext: (video: VideoType) => void;
  loadVideo: (inputOrId: string, queue?: PlayerQueue) => boolean;
  playNext: () => boolean;
  playPrevious: () => boolean;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  seekTo: (seconds: number) => void;
  seekBy: (delta: number) => void;
  setPlaybackRate: (rate: number) => void;
  clearError: () => void;
  handlePlayerMessage: (payload: string) => void;
}

function runInPlayer(executor: ScriptExecutor | null, script: string) {
  if (!executor) return;
  void executor(script).catch(() => {
    // Ignore transient eval errors while WebView is mounting/unmounting.
  });
}

// In-memory playback tracker for Keep Listening scoring (zero React/MMKV overhead per tick).
let trackedVideoId: string | null = null;
let lastProgressTime = 0;
let listenedSeconds = 0;
let hit30s = false;
let hit60s = false;

function resetListenTracker(videoId: string | null) {
  if (trackedVideoId === videoId) return;
  trackedVideoId = videoId;
  lastProgressTime = 0;
  listenedSeconds = 0;
  hit30s = false;
  hit60s = false;
}

export const usePlayerStore = create<PlayerStoreState>()((set, get) => ({
  isPlayerVisible: false,
  videoId: null,
  title: 'No track loaded',
  author: '',
  thumbnail: '',
  playerState: 'UNSTARTED',
  isPlaying: false,
  isReady: false,
  currentTime: 0,
  duration: 0,
  playbackRate: 1,
  errorMessage: null,
  queue: {
    items: [],
    currentIndex: -1,
  },
  _executor: null,

  setIsPlayerVisible: (visible) => set({ isPlayerVisible: visible }),

  registerExecutor: (executor) => set({ _executor: executor }),

  unregisterExecutor: () => set({ _executor: null, isReady: false }),

  setQueue: (queue) =>
    set({
      queue: {
        items: queue.items,
        currentIndex:
          queue.items.length === 0
            ? -1
            : Math.min(Math.max(queue.currentIndex, 0), queue.items.length - 1),
      },
    }),

  addToPlayNext: (video) =>
    set((state) => {
      const { items, currentIndex } = state.queue;

      if (items.length === 0 || currentIndex < 0) {
        showToast('Added to Play Next');
        return {
          queue: {
            items: [video],
            currentIndex: 0,
          },
        };
      }

      if (items[currentIndex]?.videoId === video.videoId) {
        showToast('Already playing');
        return state;
      }

      const nextItems = [...items];
      let nextCurrentIndex = currentIndex;
      const existingIndex = nextItems.findIndex(
        (item) => item.videoId === video.videoId,
      );

      if (existingIndex !== -1) {
        nextItems.splice(existingIndex, 1);
        if (existingIndex < nextCurrentIndex) {
          nextCurrentIndex -= 1;
        }
      }

      nextItems.splice(nextCurrentIndex + 1, 0, video);
      showToast('Added to Play Next');

      return {
        queue: {
          items: nextItems,
          currentIndex: nextCurrentIndex,
        },
      };
    }),

  loadVideo: (inputOrId, queue) => {
    const id = extractVideoId(inputOrId);
    if (!id) {
      const message = 'Enter a valid YouTube video ID or URL.';
      set({ errorMessage: message });
      showToast(message);
      return false;
    }

    const nextQueue = queue
      ? {
        items: queue.items,
        currentIndex:
          queue.items.length === 0
            ? -1
            : Math.min(Math.max(queue.currentIndex, 0), queue.items.length - 1),
      }
      : get().queue;

    set({
      videoId: id,
      title: 'Loading…',
      author: '',
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      currentTime: 0,
      duration: 0,
      errorMessage: null,
      queue: nextQueue,
    });
    resetListenTracker(id);

    runInPlayer(
      get()._executor,
      `window.YoPlayer && window.YoPlayer.loadVideo(${JSON.stringify(id)});`,
    );
    return true;
  },

  playNext: () => {
    const { queue, loadVideo } = get();
    if (queue.items.length === 0) return false;

    const nextIndex = (queue.currentIndex + 1) % queue.items.length;
    const nextItem = queue.items[nextIndex];
    if (!nextItem) return false;

    return loadVideo(nextItem.videoId, {
      items: queue.items,
      currentIndex: nextIndex,
    });
  },

  playPrevious: () => {
    const { queue, loadVideo } = get();
    if (queue.items.length === 0) return false;

    const prevIndex =
      (queue.currentIndex - 1 + queue.items.length) % queue.items.length;
    const prevItem = queue.items[prevIndex];
    if (!prevItem) return false;

    return loadVideo(prevItem.videoId, {
      items: queue.items,
      currentIndex: prevIndex,
    });
  },

  play: () => {
    runInPlayer(get()._executor, 'window.YoPlayer && window.YoPlayer.play();');
  },

  pause: () => {
    runInPlayer(get()._executor, 'window.YoPlayer && window.YoPlayer.pause();');
  },

  togglePlay: () => {
    const { isPlaying, play, pause } = get();
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  },

  seekTo: (seconds) => {
    const { duration, _executor } = get();
    const clamped = Math.max(0, duration > 0 ? Math.min(duration, seconds) : seconds);
    set({ currentTime: clamped });
    runInPlayer(_executor, `window.YoPlayer && window.YoPlayer.seekTo(${clamped});`);
  },

  seekBy: (delta) => {
    runInPlayer(get()._executor, `window.YoPlayer && window.YoPlayer.seekBy(${delta});`);
  },

  setPlaybackRate: (rate) => {
    set({ playbackRate: rate });
    runInPlayer(
      get()._executor,
      `window.YoPlayer && window.YoPlayer.setPlaybackRate(${rate});`,
    );
  },

  clearError: () => set({ errorMessage: null }),

  handlePlayerMessage: (payload) => {
    let msg: PlayerEventMessage;
    try {
      msg = JSON.parse(payload) as PlayerEventMessage;
    } catch {
      return;
    }

    switch (msg.type) {
      case 'ready':
        set((state) => ({
          isReady: true,
          videoId: msg.videoId || state.videoId,
          title: msg.title || (msg.videoId ? state.title : 'No track loaded'),
          author: msg.author || (msg.videoId ? state.author : ''),
          thumbnail: msg.thumbnail || state.thumbnail,
          duration: msg.duration > 0 ? msg.duration : state.duration,
        }));
        break;
      case 'metadata':
        set((state) => ({
          videoId: msg.videoId || state.videoId,
          title: msg.title || state.title,
          author: msg.author || '',
          thumbnail: msg.thumbnail || state.thumbnail,
          duration: msg.duration > 0 ? msg.duration : state.duration,
        }));
        if (msg.videoId && msg.title) {
          resetListenTracker(msg.videoId);
          useAppDataStore.getState().addToHistory({
            videoId: msg.videoId,
            title: msg.title,
            channel: msg.author || '',
            duration: msg.duration > 0 ? msg.duration : 0,
          });
        }
        break;
      case 'state':
        set((state) => ({
          playerState: msg.state,
          isPlaying: msg.playing,
          errorMessage: msg.playing ? null : state.errorMessage,
        }));
        if (msg.state === 'ENDED') {
          const { queue, playNext } = get();
          if (queue.items.length > 0 && queue.currentIndex + 1 < queue.items.length) {
            playNext();
          }
        }
        break;
      case 'progress': {
        const state = get();
        const activeVideoId = state.videoId;
        if (activeVideoId && msg.playing) {
          if (trackedVideoId !== activeVideoId) {
            resetListenTracker(activeVideoId);
          }
          const delta = msg.currentTime - lastProgressTime;
          lastProgressTime = msg.currentTime;
          if (delta > 0 && delta <= 5) {
            listenedSeconds += delta;
            if (!hit30s && listenedSeconds >= 30) {
              hit30s = true;
              recordListenPoints(
                {
                  videoId: activeVideoId,
                  title: state.title,
                  channel: state.author,
                  duration: msg.duration > 0 ? msg.duration : state.duration,
                },
                LISTEN_30S_POINTS,
              );
            } else if (!hit60s && listenedSeconds >= 60) {
              hit60s = true;
              recordListenPoints(
                {
                  videoId: activeVideoId,
                  title: state.title,
                  channel: state.author,
                  duration: msg.duration > 0 ? msg.duration : state.duration,
                },
                LISTEN_60S_POINTS,
              );
            }
          }
        } else {
          lastProgressTime = msg.currentTime;
        }
        set((prev) => ({
          duration: msg.duration > 0 ? msg.duration : prev.duration,
          currentTime: msg.currentTime,
          isPlaying: msg.playing,
        }));
        break;
      }
      case 'error': {
        const message = formatPlayerError(msg.code);
        set({
          errorMessage: message,
          isPlaying: false,
        });
        showToast(message);
        break;
      }
      case 'media-next':
        get().playNext();
        break;
      case 'media-prev':
        get().playPrevious();
        break;
      case 'audio-noisy-pause':
        set({ isPlaying: false });
        break;
    }
  },
}));
