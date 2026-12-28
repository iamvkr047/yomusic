import { useCallback, useEffect, useMemo, useRef } from 'react';

import { MaterialHost } from '@/components/MaterialHost';
import VideoPlayerPage from '@/components/VideoPlayerPage';
import { buildPlayerHtml, PLAYER_BASE_URL } from '@/lib/playerHtml';
import type { YoPlayerViewRef } from '@/modules/yo-player-view';
import { usePlayerStore } from '@/zustand/playerStore';

export default function YTplayer() {
  const playerRef = useRef<YoPlayerViewRef>(null);

  const registerExecutor = usePlayerStore((s) => s.registerExecutor);
  const unregisterExecutor = usePlayerStore((s) => s.unregisterExecutor);
  const setIsPlayerVisible = usePlayerStore((s) => s.setIsPlayerVisible);
  const handlePlayerMessage = usePlayerStore((s) => s.handlePlayerMessage);

  // Initialize with no videoId so nothing plays or notifies until loadVideo is triggered.
  const html = useMemo(() => buildPlayerHtml(null, PLAYER_BASE_URL), []);

  useEffect(() => {
    registerExecutor(async (script) => {
      if (!playerRef.current) return null;
      return playerRef.current.executeJavaScript(script);
    });
    return () => {
      unregisterExecutor();
    };
  }, [registerExecutor, unregisterExecutor]);

  const handleMessage = useCallback(
    (event: { nativeEvent: { payload: string } }) => {
      handlePlayerMessage(event.nativeEvent.payload);
    },
    [handlePlayerMessage],
  );

  const handleMinimize = useCallback(() => {
    setIsPlayerVisible(false);
  }, [setIsPlayerVisible]);

  return (
    <MaterialHost style={{ flex: 1 }}>
      <VideoPlayerPage
        playerRef={playerRef}
        html={html}
        onMessage={handleMessage}
        onMinimize={handleMinimize}
      />
    </MaterialHost>
  );
}
