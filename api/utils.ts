// ─── helpers ─────────────────────────────────────────────────────────────────

import type { ChannelType, PlaylistType, VideoType } from "./types_api";

/** "11:15:54" | "32:12" | "3:14"  →  seconds */
export function durationToSeconds(text: string): number {
  try {
    const parts = text.trim().split(":").map(Number);
    if (parts.some(isNaN)) return 0;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return 0;
  } catch {
    return 0;
  }
}

// ─── videoRenderer ────────────────────────────────────────────────────────────

export function parseVideoRenderer(v: any): VideoType {
  return {
    videoId: v.videoId ?? "",
    title: v.title?.runs?.[0]?.text ?? "",
    channel:
      v.ownerText?.runs?.[0]?.text ?? v.longBylineText?.runs?.[0]?.text ?? "",
    duration: durationToSeconds(v.lengthText?.simpleText ?? ""),
  };
}

// ─── lockupViewModel (it can be video or playlist) ───────────────────────────────────────────────

export function parseLockupViewModel(lock: any): PlaylistType | VideoType {
  const contentId: string = lock.contentId ?? "";

  const title: string =
    lock.metadata?.lockupMetadataViewModel?.title?.content ?? "";

  // Channel probably is in the first non-spacer metadataRow, first part but some items return views at that position
  //   need to handle quirk:
  let channel = "";
  try {
    const rows: any[] =
      lock.metadata.lockupMetadataViewModel.metadata.contentMetadataViewModel
        .metadataRows;
    for (const row of rows) {
      const parts: any[] | undefined = row.metadataParts;
      if (parts?.length) {
        channel = parts[0].text?.content ?? "";
        break;
      }
    }

    if (channel.includes(" views")) {
      // probably a view value is returned so reset channel:
      channel = "";
    }
  } catch { }

  if (lock.contentType.toLowerCase().includes("video")) {
    // is a video:
    return {
      videoId: contentId,
      title,
      duration: 0,
      channel,
    };
  }
  // else is a playlist:

  // Thumbnail: last source = highest resolution
  let thumbnail = "";
  try {
    const sources: any[] =
      lock.contentImage.collectionThumbnailViewModel.primaryThumbnail
        .thumbnailViewModel.image.sources;
    thumbnail = sources[sources.length - 1]?.url ?? "";
  } catch { }

  return {
    playlistId: contentId,
    thumbnail,
    title,
    channel,
    isCustomChannel: false,
    videoItems: { items: [], nextPage: "" },
  };
}

// ─── channelRenderer ───────────────────────────────────────────────
export function parseChannelRenderer(renderer: any): ChannelType {
  const channelId: string = renderer.channelId ?? "";
  let thumbnail: string = renderer.thumbnail?.thumbnails ? renderer.thumbnail.thumbnails[0].url : "";
  if (!thumbnail.startsWith('https://')) {
    thumbnail = `https://${thumbnail}`;
  }
  const title = renderer.title?.simpleText ?? "";
  const videoCountText = renderer.videoCountText?.simpleText ?? "";
  return {
    channelId,
    thumbnail,
    title,
    videoCountText,
  }
}

// ─── isShortRDPlaylist (check for radio pl) ───────────────────────────────────────────────

export const isShortRDPlaylist = (playlistId: string) => {
  return (
    playlistId != null && playlistId.startsWith("RD") && playlistId.length <= 15
  );
};
// ─── isShortRDPlaylist (check for radio pl) ───────────────────────────────────────────────

export const isShortRDToken = (token: string) => {
  return token != null && token.trim().startsWith("{") && token.includes("\"playlistIndex\"");
}

// ─── pre made music client specially for music search sugession:
export const getmClient = (country?:string) => {
  return {
    "context": {
      "client": {
        "hl": "en-GB",
        "gl": country || "IN",
        "deviceMake": "",
        "deviceModel": "",
        "visitorData": "CgszbUtGTWJNT3lmZyjxp8LZBjIKCgJJThIEGgAgSEgBYqoCCqcCQ3RvQkNBVVNqQUVCcmRwT0NjeC1fT3N6ZjctMG8zeUVOWFVGY1ctdU9kYm1NTHVlZW80bmJFRTdpa2NISW03Z2c5b284VGJqTUwzaWx2XzZPQUhlVnVXdEpkaGU4OU9GTTIwRTJ6UHZkb1B3RzF4dVRBWjdmR3NWSjhlSDB2R3hST00xVnR0Y1A2bFNFbElYZ1RlUUl6OHRNVkVqUU1MVU02QUpmWWc3ZEYtMGV2T1hsQlA2X1R2cXJwc3BTSkhGMUc1TVRDZ0ZNa1VCeng4dzZpT3pjT0RkOHItNjdtY2pCdm1ZSDY4Y2FBV2NIek1hSjNqTk1YXzgzbTRTNDYtWkZjUUJCMy1rMFBQaEc2N3RmSkpVRjlteFp3Q0xLRjU1amh3Qk93MA%3D%3D",
        "userAgent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36,gzip(gfe)",
        "clientName": "WEB_REMIX",
        "clientVersion": "1.20261213.16.00",
        "osName": "X11",
        "osVersion": "",
        "originalUrl": "https://music.youtube.com/",
        "platform": "DESKTOP",
        "clientFormFactor": "UNKNOWN_FORM_FACTOR",
        "browserName": "Chrome",
        "browserVersion": "159.0.0.0",
        "acceptHeader": "text/html,application/xhtml+xml,application/xml;q=0.9,image/jxl,image/avif,image/webp,image/apng,*/*;q=0.8",
        "screenWidthPoints": 1042,
        "screenHeightPoints": 776,
        "screenPixelDensity": 1,
        "screenDensityFloat": 1.203125,
        "utcOffsetMinutes": 330,
        "userInterfaceTheme": "USER_INTERFACE_THEME_LIGHT",
        "applicationState": "ACTIVE",
        "timeZone": "Asia/Calcutta",
        "musicAppInfo": {
          "pwaInstallabilityStatus": "PWA_INSTALLABILITY_STATUS_UNKNOWN",
          "webDisplayMode": "WEB_DISPLAY_MODE_BROWSER",
          "storeDigitalGoodsApiSupportStatus": {
            "playStoreDigitalGoodsApiSupportStatus": "DIGITAL_GOODS_API_SUPPORT_STATUS_UNSUPPORTED"
          }
        }
      },
      "user": {
        "lockedSafetyMode": false
      },
      "request": {
        "useSsl": true,
        "internalExperimentFlags": [],
        "consistencyTokenJars": []
      },
    }
  }
}