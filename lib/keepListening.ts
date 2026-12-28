import type { VideoType } from '@/api/types_api';
import { mmkv } from '@/lib/storage';

const KEEP_LISTENING_KEY = 'keep-listening-data';
const MAX_ITEMS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const RECENCY_DECAY_PER_DAY = 0.1;

export const LISTEN_30S_POINTS = 0.5;
export const LISTEN_60S_POINTS = 0.5;
export const LIKE_BONUS_POINTS = 2;
export const PLAYLIST_BONUS_POINTS = 1.5;

export interface KeepListeningItem extends VideoType {
  score: number;
  lastPlayedAt: number;
  likedBonus?: boolean;
  playlistBonus?: boolean;
}

// In-memory mirror to avoid parsing MMKV on every background update.
let cachedItems: KeepListeningItem[] | null = null;

function loadItems(): KeepListeningItem[] {
  if (cachedItems !== null) {
    return cachedItems;
  }

  try {
    const raw = mmkv.getString(KEEP_LISTENING_KEY);
    if (!raw) {
      cachedItems = [];
      return cachedItems;
    }
    const parsed = JSON.parse(raw);
    cachedItems = Array.isArray(parsed) ? (parsed as KeepListeningItem[]) : [];
  } catch {
    cachedItems = [];
  }

  return cachedItems;
}

function persistItems(items: KeepListeningItem[]): void {
  cachedItems = items;
  try {
    mmkv.setString(KEEP_LISTENING_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage write errors in background tracking.
  }
}

function computeRank(item: KeepListeningItem, now: number): number {
  const daysSince = Math.max(0, (now - item.lastPlayedAt) / DAY_MS);
  return item.score / (1 + daysSince * RECENCY_DECAY_PER_DAY);
}

function sortByRank(items: KeepListeningItem[]): KeepListeningItem[] {
  const now = Date.now();
  return [...items].sort((a, b) => {
    const diff = computeRank(b, now) - computeRank(a, now);
    if (diff !== 0) return diff;
    return b.lastPlayedAt - a.lastPlayedAt;
  });
}

function evictOverflow(items: KeepListeningItem[]): KeepListeningItem[] {
  if (items.length <= MAX_ITEMS) {
    return items;
  }
  const ranked = sortByRank(items);
  return ranked.slice(0, MAX_ITEMS);
}

function upsertItem(
  video: VideoType,
  updater: (existing: KeepListeningItem | undefined) => KeepListeningItem | null,
): void {
  if (!video.videoId) return;

  const items = loadItems();
  const index = items.findIndex((item) => item.videoId === video.videoId);
  const existing = index >= 0 ? items[index] : undefined;
  const nextItem = updater(existing);

  if (!nextItem) return;

  const nextItems = items.slice();
  if (index >= 0) {
    nextItems[index] = nextItem;
  } else {
    nextItems.push(nextItem);
  }

  persistItems(evictOverflow(nextItems));
}

export function getAllKeepListening(): KeepListeningItem[] {
  return sortByRank(loadItems());
}

export function getTopKeepListening(limit = 10): KeepListeningItem[] {
  return sortByRank(loadItems()).slice(0, limit);
}

export function recordListenPoints(video: VideoType, points: number): void {
  if (points <= 0 || !video.videoId) return;

  const now = Date.now();
  upsertItem(video, (existing) => {
    if (existing) {
      return {
        ...existing,
        title: video.title || existing.title,
        channel: video.channel || existing.channel,
        duration: video.duration > 0 ? video.duration : existing.duration,
        score: existing.score + points,
        lastPlayedAt: now,
      };
    }

    return {
      videoId: video.videoId,
      title: video.title || 'Unknown track',
      channel: video.channel || '',
      duration: video.duration > 0 ? video.duration : 0,
      score: points,
      lastPlayedAt: now,
    };
  });
}

export function recordLikeBonus(video: VideoType): void {
  if (!video.videoId) return;

  const now = Date.now();
  upsertItem(video, (existing) => {
    if (existing?.likedBonus) {
      return null;
    }

    if (existing) {
      return {
        ...existing,
        title: video.title || existing.title,
        channel: video.channel || existing.channel,
        duration: video.duration > 0 ? video.duration : existing.duration,
        score: existing.score + LIKE_BONUS_POINTS,
        lastPlayedAt: now,
        likedBonus: true,
      };
    }

    return {
      videoId: video.videoId,
      title: video.title || 'Unknown track',
      channel: video.channel || '',
      duration: video.duration > 0 ? video.duration : 0,
      score: LIKE_BONUS_POINTS,
      lastPlayedAt: now,
      likedBonus: true,
    };
  });
}

export function recordPlaylistBonus(video: VideoType): void {
  if (!video.videoId) return;

  const now = Date.now();
  upsertItem(video, (existing) => {
    if (existing?.playlistBonus) {
      return null;
    }

    if (existing) {
      return {
        ...existing,
        title: video.title || existing.title,
        channel: video.channel || existing.channel,
        duration: video.duration > 0 ? video.duration : existing.duration,
        score: existing.score + PLAYLIST_BONUS_POINTS,
        lastPlayedAt: now,
        playlistBonus: true,
      };
    }

    return {
      videoId: video.videoId,
      title: video.title || 'Unknown track',
      channel: video.channel || '',
      duration: video.duration > 0 ? video.duration : 0,
      score: PLAYLIST_BONUS_POINTS,
      lastPlayedAt: now,
      playlistBonus: true,
    };
  });
}

export function removeKeepListening(videoId: string): void {
  const items = loadItems();
  const nextItems = items.filter((item) => item.videoId !== videoId);
  if (nextItems.length === items.length) return;
  persistItems(nextItems);
}

export function clearKeepListening(): void {
  persistItems([]);
}
