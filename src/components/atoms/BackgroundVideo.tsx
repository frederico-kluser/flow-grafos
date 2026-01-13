import React, { useEffect, useRef } from 'react';

interface BackgroundVideoProps {
  videoId: string | null;
  volume: number; // 0 to 100
  isPlaying: boolean;
}

export const BackgroundVideo: React.FC<BackgroundVideoProps> = ({ videoId, volume, isPlaying }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const sendMessage = (func: string, args: any[] = []) => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        '*'
      );
    }
  };

  // Update volume dynamically
  useEffect(() => {
    sendMessage('setVolume', [volume]);
    
    if (volume > 0) {
      sendMessage('unMute');
    } else {
      sendMessage('mute');
    }
  }, [volume]);

  const handleLoad = () => {
    // Initial sync once iframe is ready
    sendMessage('setVolume', [volume]);
    if (volume > 0) sendMessage('unMute');
    // Ensure it plays
    sendMessage('playVideo');
  };

  if (!videoId || !isPlaying) return null;

  // Origin must be encoded for YouTube API to accept it
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const encodedOrigin = encodeURIComponent(origin);

  // NOTE: Removed 'loop=1' and 'playlist={id}' because they cause Configuration Errors (Err 150/153)
  // specifically on Live Streams like Lofi Girl. Live streams don't need looping.
  const embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&controls=0&disablekb=1&fs=0&modestbranding=1&showinfo=0&iv_load_policy=3&enablejsapi=1&mute=1&origin=${encodedOrigin}`;

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none bg-black">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 min-w-full min-h-full w-[120vw] h-[120vh]">
        <iframe
          ref={iframeRef}
          onLoad={handleLoad}
          className="w-full h-full pointer-events-none"
          src={embedUrl}
          title="Lo-Fi Background"
          allow="autoplay; encrypted-media; gyroscope; picture-in-picture"
          // 'no-referrer' helps bypass some domain-level embed blocks
          referrerPolicy="no-referrer"
          allowFullScreen
        />
      </div>
      {/* Overlay to prevent interaction */}
      <div className="absolute inset-0 bg-transparent" />
    </div>
  );
};