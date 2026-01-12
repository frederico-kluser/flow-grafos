import { useState, useCallback } from 'react';
import { ViewportTransform } from '../shared/types/common';

export const useViewport = () => {
  const [transform, setTransform] = useState<ViewportTransform>({ x: 0, y: 0, zoom: 1 });

  const pan = useCallback((deltaX: number, deltaY: number) => {
    setTransform((prev) => ({
      ...prev,
      x: prev.x + deltaX,
      y: prev.y + deltaY,
    }));
  }, []);

  const zoom = useCallback((delta: number, center?: { x: number, y: number }) => {
    setTransform((prev) => {
      const newZoom = Math.min(Math.max(prev.zoom + delta, 0.1), 3);
      if (newZoom === prev.zoom) return prev;

      const zoomCenter = center || { 
        x: window.innerWidth / 2, 
        y: window.innerHeight / 2 
      };

      const worldX = (zoomCenter.x - prev.x) / prev.zoom;
      const worldY = (zoomCenter.y - prev.y) / prev.zoom;

      const newX = zoomCenter.x - (worldX * newZoom);
      const newY = zoomCenter.y - (worldY * newZoom);

      return { x: newX, y: newY, zoom: newZoom };
    });
  }, []);

  const reset = useCallback(() => {
    setTransform({ x: 0, y: 0, zoom: 1 });
  }, []);

  return { transform, pan, zoom, reset, setTransform };
};