import type { PlaylistType, VideoType } from '../types_api';
import { durationToSeconds } from '../utils';

// ─── Types ────────────────────────────────────────────────────────────────────

export type RadioPlaylistNextResult = {
  items: VideoType[];
  nextPage: string;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Parses a single playlistPanelVideoRenderer item into a VideoType.
 */
function parsePanelVideoItem(renderer: any): VideoType | null {
  try {
    const vId: string = renderer?.videoId ?? '';
    if (!vId) return null;

    // Title: simpleText or runs[0].text
    let vTitle = '';
    const titleObj = renderer?.title;
    if (titleObj) {
      if (typeof titleObj === 'string') {
        vTitle = titleObj;
      } else if (titleObj.simpleText) {
        vTitle = titleObj.simpleText;
      } else if (titleObj.runs?.length) {
        vTitle = titleObj.runs[0]?.text ?? '';
      }
    }

    // Duration: lengthText.simpleText | lengthText.runs | lengthSeconds
    let duration = 0;
    if (renderer.lengthText) {
      const lt = renderer.lengthText;
      const durStr: string =
        lt.simpleText ?? lt.runs?.[0]?.text ?? '';
      duration = durationToSeconds(durStr);
    } else if (renderer.lengthSeconds != null) {
      duration = parseInt(renderer.lengthSeconds, 10) || 0;
    }

    // Channel: shortBylineText.runs[0].text | shortBylineText.simpleText
    let vChannel = 'YouTube';
    const bylineObj = renderer?.shortBylineText;
    if (bylineObj) {
      if (bylineObj.runs?.length) {
        vChannel = bylineObj.runs[0]?.text ?? 'YouTube';
      } else if (bylineObj.simpleText) {
        vChannel = bylineObj.simpleText;
      }
    }

    return { videoId: vId, title: vTitle, channel: vChannel, duration };
  } catch {
    return null;
  }
}

/**
 * Builds a Short-RD next-page token JSON string from a renderer's navigationEndpoint.
 */
function extractNextToken(
  renderer: any,
  fallbackPlaylistId: string,
  defaultIndex: number
): string {
  try {
    const watch = renderer?.navigationEndpoint?.watchEndpoint;
    if (watch) {
      const params: string = watch.params ?? '';
      const index: number = watch.index ?? defaultIndex;
      const videoId: string = watch.videoId ?? renderer?.videoId ?? '';
      const plId: string = watch.playlistId ?? fallbackPlaylistId;
      return JSON.stringify({ params, playlistId: plId, playlistIndex: index, videoId });
    }
  } catch {}
  return '';
}

// ─── Exports ──────────────────────────────────────────────────────────────────

/**
 * Parses initial ytInitialData for a Short-RD Radio playlist.
 * Mirrors RadioPlaylistDataParser.parseRadioPlaylistVideos() in Java.
 */
export function parseRadioPlaylistVideos(
  initData: any,
  playlistId: string
): PlaylistType | null {
  if (!initData) return null;
  try {
    const playlistInfo =
      initData?.contents?.twoColumnWatchNextResults?.playlist?.playlist;
    if (!playlistInfo) return null;

    // Title: string | simpleText | runs[0].text
    let title = 'Radio';
    const titleObj = playlistInfo.title;
    if (typeof titleObj === 'string') {
      title = titleObj;
    } else if (titleObj?.simpleText) {
      title = titleObj.simpleText;
    } else if (titleObj?.runs?.length) {
      title = titleObj.runs[0]?.text ?? 'Radio';
    }

    const kContents: any[] = playlistInfo.contents ?? [];
    const itemsResult: VideoType[] = [];
    let nextPage = '';

    // Parse video items
    for (const element of kContents) {
      if (element?.playlistPanelVideoRenderer) {
        const item = parsePanelVideoItem(element.playlistPanelVideoRenderer);
        if (item) itemsResult.push(item);
      }
    }

    // Extract next-page token from the last valid panel item (reverse scan)
    for (let i = kContents.length - 1; i >= 0; i--) {
      if (kContents[i]?.playlistPanelVideoRenderer) {
        const token = extractNextToken(kContents[i].playlistPanelVideoRenderer, playlistId, i);
        if (token) { nextPage = token; break; }
      }
    }

    return {
      playlistId,
      title,
      thumbnail: '',
      channel: 'YouTube',
      isCustomChannel: false,
      videoItems: { items: itemsResult, nextPage },
    };
  } catch (error) {
    console.log('parseRadioPlaylistVideos Error :: ', (error as Error).message);
    return null;
  }
}

/**
 * Parses the next-page POST response from /get_watch for a Short-RD Radio playlist.
 * Mirrors RadioPlaylistDataParser.parseRadioPlaylistNext() in Java.
 *
 * @param responseText  Raw JSON string from the /get_watch endpoint.
 * @param tokenJson     The token JSON string that was used to request this page
 *                      (contains videoId & playlistId for deduplication).
 */
export function parseRadioPlaylistNext(
  responseText: string,
  tokenJson: string
): RadioPlaylistNextResult | null {
  if (!responseText?.trim()) return null;
  try {
    const trimmed = responseText.trim();
    let playlistInfo: any = null;

    // Response can be a JSON array or object
    if (trimmed.startsWith('[')) {
      const arr = JSON.parse(trimmed);
      const first = arr?.[0];
      if (first?.watchNextResponse) {
        playlistInfo =
          first.watchNextResponse?.contents?.twoColumnWatchNextResults?.playlist?.playlist;
      } else if (first?.contents) {
        playlistInfo =
          first.contents?.twoColumnWatchNextResults?.playlist?.playlist;
      }
    } else {
      const obj = JSON.parse(trimmed);
      if (obj?.watchNextResponse) {
        playlistInfo =
          obj.watchNextResponse?.contents?.twoColumnWatchNextResults?.playlist?.playlist;
      } else if (obj?.contents?.twoColumnWatchNextResults) {
        playlistInfo =
          obj.contents.twoColumnWatchNextResults?.playlist?.playlist;
      }
    }

    if (!playlistInfo) {
      console.log('parseRadioPlaylistNext: Failed to find playlistInfo in response');
      return null;
    }

    // Extract targetVideoId & playlistId from the token used to fetch this page
    let targetVideoId = '';
    let playlistId = '';
    if (tokenJson) {
      try {
        const tokenObj = JSON.parse(tokenJson);
        targetVideoId = tokenObj.videoId ?? '';
        playlistId = tokenObj.playlistId ?? '';
      } catch {}
    }

    const allContents: any[] = playlistInfo.contents ?? [];
    if (!allContents.length) return { items: [], nextPage: '' };

    // Deduplicate: find the target video that ended the previous page
    let targetIndex = -1;
    if (targetVideoId) {
      for (let i = 0; i < allContents.length; i++) {
        const renderer = allContents[i]?.playlistPanelVideoRenderer;
        if (renderer?.videoId === targetVideoId) {
          targetIndex = i;
          break;
        }
      }
    }

    // Slice to only new items (after the last-seen video)
    const startIdx = targetIndex !== -1 ? targetIndex + 1 : 0;
    const itemsResult: VideoType[] = [];

    for (let i = startIdx; i < allContents.length; i++) {
      if (allContents[i]?.playlistPanelVideoRenderer) {
        const item = parsePanelVideoItem(allContents[i].playlistPanelVideoRenderer);
        if (item) itemsResult.push(item);
      }
    }

    // Build new token from the last valid panel item in the sliced range
    let newToken = '';
    for (let i = allContents.length - 1; i >= startIdx; i--) {
      if (allContents[i]?.playlistPanelVideoRenderer) {
        const token = extractNextToken(allContents[i].playlistPanelVideoRenderer, playlistId, i);
        if (token) { newToken = token; break; }
      }
    }

    return { items: itemsResult, nextPage: newToken };
  } catch (error) {
    console.log('parseRadioPlaylistNext Error :: ', (error as Error).message);
    return null;
  }
}
