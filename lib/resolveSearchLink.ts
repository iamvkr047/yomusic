import { Yt } from '@/api';
import type { ChannelType, VideoType } from '@/api/types_api';
import type { SearchResultEntry } from '@/components/search/SearchResultRow';
import { extractVideoId } from '@/lib/playerHtml';

const HTTP_URL_REGEX = /^https?:\/\//i;
const CHANNEL_URL_REGEX = /\/channel\/(UC[\w-]{22})/i;

export function isHttpUrl(value: string): boolean {
  return HTTP_URL_REGEX.test(value.trim());
}

export function extractChannelIdFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host !== 'youtube.com' && !host.endsWith('.youtube.com')) {
      return null;
    }
    const match = parsed.pathname.match(CHANNEL_URL_REGEX);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

export function isPlaylistUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host !== 'youtube.com' && !host.endsWith('.youtube.com')) {
      return false;
    }
    return parsed.pathname.startsWith('/playlist') || parsed.searchParams.has('list');
  } catch {
    return false;
  }
}

export type ResolveSearchLinkResult = {
  entry: SearchResultEntry | null;
  error: string | null;
};

/**
 * Resolves a pasted YouTube URL into a single SearchResultEntry.
 * Priority: channel ID URL -> video URL (preferred over list= on watch URLs) -> playlist URL.
 * Handle-based channel URLs (/@...) are not currently supported.
 */
export async function resolveSearchLink(
  input: string,
): Promise<ResolveSearchLinkResult> {
  const trimmed = input.trim();

  // 1. Channel ID URL (/channel/UC...)
  const channelId = extractChannelIdFromUrl(trimmed);
  if (channelId) {
    const uploadsPlaylistId = `UULF${channelId.slice(2)}`;
    const res = await Yt.getPlaylistVideos(uploadsPlaylistId);
    if (!res?.playlist) {
      return { entry: null, error: 'Unable to load channel from link.' };
    }
    const channel: ChannelType = {
      channelId,
      title: res.playlist.channel || 'Channel',
      thumbnail: res.playlist.thumbnail || '',
      videoCountText: res.playlist.total
        ? `${res.playlist.total} ${res.playlist.total === 1 ? 'Video' : 'Videos'}`
        : '',
    };
    return { entry: { type: 'channel', data: channel }, error: null };
  }

  // 2. Video URL (prefer video even if list= is also present, e.g. watch?v=...&list=...)
  const videoId = extractVideoId(trimmed);
  if (videoId) {
    const detailsRes = await Yt.getVideoDetails(videoId);
    const details = detailsRes?.videoDetails;
    if (!details) {
      return { entry: null, error: 'Unable to load video from link.' };
    }
    const video: VideoType = {
      videoId: details.videoId || videoId,
      title: details.title || videoId,
      duration: Number(details.duration) || 0,
      channel: details.channel || '',
    };
    return { entry: { type: 'video', data: video }, error: null };
  }

  // 3. Playlist URL
  if (isPlaylistUrl(trimmed)) {
    const playlist = await Yt.validatePlaylistLink(trimmed);
    if (!playlist) {
      return { entry: null, error: 'Unable to load playlist from link.' };
    }
    return { entry: { type: 'playlist', data: playlist }, error: null };
  }

  return {
    entry: null,
    error: 'Unsupported link. Paste a YouTube video, playlist, or /channel/UC... URL.',
  };
}
