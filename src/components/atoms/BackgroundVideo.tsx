import React, { useEffect, useRef } from 'react';

interface BackgroundVideoProps {
  sourceType: 'youtube' | 'local';
  videoId: string | null;
  localUrl: string | null;
  volume: number; // 0 to 100
  isPlaying: boolean;
}

export const BackgroundVideo: React.FC<BackgroundVideoProps> = ({ 
  sourceType, videoId, localUrl, volume, isPlaying 
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // --- YOUTUBE LOGIC ---
  const sendYoutubeMessage = (func: string, args: any[] = []) => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        '*'
      );
    }
  };

  useEffect(() => {
    if (sourceType === 'youtube') {
      sendYoutubeMessage('setVolume', [volume]);
      if (volume > 0) sendYoutubeMessage('unMute');
      else sendYoutubeMessage('mute');
    } else if (sourceType === 'local' && videoRef.current) {
        videoRef.current.volume = volume / 100;
        videoRef.current.muted = volume === 0;
    }
  }, [volume, sourceType]);

  useEffect(() => {
      if (sourceType === 'local' && videoRef.current) {
          if (isPlaying) videoRef.current.play().catch(e => console.warn("Auto-play prevented", e));
          else videoRef.current.pause();
      }
  }, [isPlaying, sourceType]);

  const handleYoutubeLoad = () => {
    sendYoutubeMessage('setVolume', [volume]);
    if (volume > 0) sendYoutubeMessage('unMute');
    sendYoutubeMessage('playVideo');
  };

  if (!isPlaying) return null;

  // Origin must be encoded for YouTube API
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const encodedOrigin = encodeURIComponent(origin);
  const embedUrl = videoId ? `https://www.youtube.com/embed/${videoId}?autoplay=1&controls=0&disablekb=1&fs=0&modestbranding=1&showinfo=0&iv_load_policy=3&enablejsapi=1&mute=1&origin=${encodedOrigin}` : '';

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none bg-black">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 min-w-full min-h-full w-[120vw] h-[120vh]">
        
        {sourceType === 'youtube' && videoId && (
            <iframe
            ref={iframeRef}
            onLoad={handleYoutubeLoad}
            className="w-full h-full pointer-events-none object-cover"
            src={embedUrl}
            title="Lo-Fi Background"
            allow="autoplay; encrypted-media; gyroscope; picture-in-picture"
            referrerPolicy="no-referrer"
            allowFullScreen
            />
        )}

        {sourceType === 'local' && localUrl && (
            <video
                ref={videoRef}
                src={localUrl}
                autoPlay
                loop
                playsInline
                muted={volume === 0}
                className="w-full h-full object-cover pointer-events-none"
            />
        )}

      </div>
      {/* Overlay to prevent interaction */}
      <div className="absolute inset-0 bg-transparent" />
    </div>
  );
};