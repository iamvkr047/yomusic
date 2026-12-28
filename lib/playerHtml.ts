export const PLAYER_BASE_URL = 'https://com.yomusic.app';

export type PlayerStateName =
  | 'UNSTARTED'
  | 'ENDED'
  | 'PLAYING'
  | 'PAUSED'
  | 'BUFFERING'
  | 'CUED';

export type PlayerMetadataPayload = {
  videoId: string;
  title: string;
  author: string;
  duration: number;
  thumbnail: string;
};

export type PlayerEventMessage =
  | ({ type: 'ready' } & PlayerMetadataPayload)
  | ({ type: 'metadata' } & PlayerMetadataPayload)
  | {
      type: 'state';
      state: PlayerStateName;
      stateCode: number;
      playing: boolean;
    }
  | {
      type: 'progress';
      currentTime: number;
      duration: number;
      playing: boolean;
    }
  | {
      type: 'error';
      code: number;
    }
  | {
      type: 'media-next' | 'media-prev' | 'audio-noisy-pause';
    };

export function formatPlayerError(code: number): string {
  switch (code) {
    case 2:
      return 'Error 2: Invalid video ID or parameter.';
    case 5:
      return 'Error 5: HTML5 player error.';
    case 100:
      return 'Error 100: Video not found or private.';
    case 101:
    case 150:
      return `Error ${code}: Video owner does not allow embedded playback.`;
    case 153:
      return 'Error 153: Missing or invalid player referrer/configuration.';
    default:
      return `YouTube player error (${code}).`;
  }
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const paddedSecs = secs < 10 ? `0${secs}` : `${secs}`;
  if (hrs > 0) {
    const paddedMins = mins < 10 ? `0${mins}` : `${mins}`;
    return `${hrs}:${paddedMins}:${paddedSecs}`;
  }
  return `${mins}:${paddedSecs}`;
}

export function extractVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = url.pathname.replace(/^\//, '').split('/')[0];
      return /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
    }

    if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
      const v = url.searchParams.get('v');
      if (v && /^[A-Za-z0-9_-]{6,20}$/.test(v)) return v;

      const match = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([A-Za-z0-9_-]{6,20})/);
      if (match?.[1]) return match[1];
    }
  } catch {
    // Not a full URL; fall through to null.
  }

  return null;
}

export function buildPlayerHtml(
  initialVideoId: string | null = null,
  baseUrl: string = PLAYER_BASE_URL,
): string {
  const safeVideoId = JSON.stringify(initialVideoId || '');
  const safeOrigin = JSON.stringify(baseUrl);

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
    <meta name="referrer" content="strict-origin-when-cross-origin" />
    <style>
      html, body, #player {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        background: #000;
        overflow: hidden;
      }
      iframe {
        width: 100%;
        height: 100%;
        border: 0;
      }
    </style>
  </head>
  <body>
    <div id="player"></div>
    <script src="https://www.youtube.com/iframe_api"></script>
    <script>
      (function () {
        var player = null;
        var isReady = false;
        var pendingVideoId = ${safeVideoId} || null;
        var progressTimer = null;
        var lastMetaKey = '';
        var currentStateCode = -1;

        var STATE_NAMES = {
          '-1': 'UNSTARTED',
          '0': 'ENDED',
          '1': 'PLAYING',
          '2': 'PAUSED',
          '3': 'BUFFERING',
          '5': 'CUED'
        };

        function send(payload) {
          try {
            if (window.YoPlayerBridge && typeof window.YoPlayerBridge.onMessage === 'function') {
              window.YoPlayerBridge.onMessage(JSON.stringify(payload));
            }
          } catch (e) {}
        }

        function readMetadata() {
          if (!player || !isReady) return null;
          var data = {};
          try { data = player.getVideoData() || {}; } catch (e) {}
          var duration = 0;
          try { duration = Number(player.getDuration()) || 0; } catch (e) {}
          var videoId = data.video_id || '';
          var title = data.title || '';
          var author = data.author || '';
          var thumbnail = videoId ? ('https://i.ytimg.com/vi/' + videoId + '/hqdefault.jpg') : '';
          return {
            videoId: videoId,
            title: title,
            author: author,
            duration: duration,
            thumbnail: thumbnail
          };
        }

        function notifyNativeMetadata(meta) {
          try {
            if (window.YoPlayerBridge && typeof window.YoPlayerBridge.notifyMetadata === 'function') {
              window.YoPlayerBridge.notifyMetadata(
                meta.title || 'YoMusic',
                meta.author || '',
                Math.round((Number(meta.duration) || 0) * 1000),
                meta.thumbnail || ''
              );
            }
          } catch (e) {}
        }

        function notifyNativeProgress(playing, currentTime) {
          try {
            if (window.YoPlayerBridge && typeof window.YoPlayerBridge.notifyProgress === 'function') {
              window.YoPlayerBridge.notifyProgress(
                !!playing,
                Math.round((Number(currentTime) || 0) * 1000)
              );
            }
          } catch (e) {}
        }

        function emitMetadata(forceType) {
          var meta = readMetadata();
          if (!meta || !meta.videoId) return;
          var key = [meta.videoId, meta.title, meta.author, Math.round(meta.duration)].join('|');
          if (!forceType && key === lastMetaKey) return;
          lastMetaKey = key;
          send({
            type: forceType || 'metadata',
            videoId: meta.videoId,
            title: meta.title,
            author: meta.author,
            duration: meta.duration,
            thumbnail: meta.thumbnail
          });
          notifyNativeMetadata(meta);
        }

        function emitProgress() {
          if (!player || !isReady) return;
          var meta = readMetadata();
          if (!meta || !meta.videoId) return;
          var currentTime = 0;
          var duration = 0;
          try { currentTime = Number(player.getCurrentTime()) || 0; } catch (e) {}
          try { duration = Number(player.getDuration()) || 0; } catch (e) {}
          var playing = currentStateCode === 1;
          send({
            type: 'progress',
            currentTime: currentTime,
            duration: duration,
            playing: playing
          });
          notifyNativeProgress(playing, currentTime);
        }

        function startProgressLoop() {
          stopProgressLoop();
          progressTimer = setInterval(function () {
            emitProgress();
            emitMetadata();
          }, 1000);
        }

        function stopProgressLoop() {
          if (progressTimer !== null) {
            clearInterval(progressTimer);
            progressTimer = null;
          }
        }

        window.YoPlayer = {
          play: function () {
            if (player && isReady) player.playVideo();
          },
          pause: function () {
            if (player && isReady) player.pauseVideo();
          },
          togglePlay: function () {
            if (!player || !isReady) return;
            if (currentStateCode === 1) {
              player.pauseVideo();
            } else {
              player.playVideo();
            }
          },
          seekTo: function (seconds) {
            if (!player || !isReady) return;
            var target = Math.max(0, Number(seconds) || 0);
            player.seekTo(target, true);
            emitProgress();
          },
          seekBy: function (delta) {
            if (!player || !isReady) return;
            var current = Number(player.getCurrentTime()) || 0;
            var duration = Number(player.getDuration()) || 0;
            var target = Math.max(0, current + (Number(delta) || 0));
            if (duration > 0) target = Math.min(duration, target);
            player.seekTo(target, true);
            emitProgress();
          },
          loadVideo: function (videoId) {
            if (!videoId) return;
            if (!player || !isReady) {
              pendingVideoId = videoId;
              return;
            }
            pendingVideoId = null;
            lastMetaKey = '';
            player.loadVideoById(videoId);
          },
          setPlaybackRate: function (rate) {
            if (!player || !isReady) return;
            player.setPlaybackRate(Number(rate) || 1);
          },
          getState: function () {
            var meta = readMetadata();
            var currentTime = 0;
            try { currentTime = player && isReady ? (Number(player.getCurrentTime()) || 0) : 0; } catch (e) {}
            return {
              ready: isReady,
              state: STATE_NAMES[String(currentStateCode)] || 'UNSTARTED',
              stateCode: currentStateCode,
              playing: currentStateCode === 1,
              currentTime: currentTime,
              metadata: meta
            };
          }
        };

        window.onYouTubeIframeAPIReady = function () {
          var config = {
            width: '100%',
            height: '100%',
            host: 'https://www.youtube.com',
            playerVars: {
              playsinline: 1,
              autoplay: 1,
              controls: 1,
              enablejsapi: 1,
              rel: 0,
              modestbranding: 1,
              origin: ${safeOrigin}
            },
            events: {
              onReady: function () {
                isReady = true;
                if (pendingVideoId) {
                  var idToLoad = pendingVideoId;
                  pendingVideoId = null;
                  player.loadVideoById(idToLoad);
                } else {
                  send({
                    type: 'ready',
                    videoId: '',
                    title: '',
                    author: '',
                    duration: 0,
                    thumbnail: ''
                  });
                }
              },
              onStateChange: function (event) {
                var code = typeof event.data === 'number' ? event.data : -1;
                currentStateCode = code;
                var playing = code === 1;
                send({
                  type: 'state',
                  state: STATE_NAMES[String(code)] || 'UNSTARTED',
                  stateCode: code,
                  playing: playing
                });
                emitMetadata();
                emitProgress();
                if (playing) {
                  startProgressLoop();
                } else {
                  stopProgressLoop();
                }
              },
              onError: function (event) {
                stopProgressLoop();
                send({
                  type: 'error',
                  code: typeof event.data === 'number' ? event.data : -1
                });
              }
            }
          };
          if (pendingVideoId) {
            config.videoId = pendingVideoId;
            pendingVideoId = null;
          }
          player = new YT.Player('player', config);
        };
      })();
    </script>
  </body>
</html>`;
}
