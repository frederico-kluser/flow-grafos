import { useState, useCallback } from 'react';
import { ViewportTransform } from '../types';

/**
 * Custom hook to manage the infinite canvas viewport transformation.
 *
 * @returns {Object} Viewport state and manipulation functions.
 */
export const useViewport = () => {
  const [transform, setTransform] = useState<ViewportTransform>({ x: 0, y: 0, zoom: 1 });

  /**
   * Updates the pan position.
   */
  const pan = useCallback((deltaX: number, deltaY: number) => {
    setTransform((prev) => ({
      ...prev,
      x: prev.x + deltaX,
      y: prev.y + deltaY,
    }));
  }, []);

  /**
   * Updates the zoom level, keeping a specific point (center) fixed relative to the screen.
   * If center is not provided, defaults to the center of the window.
   * 
   * @param delta - The amount to change zoom by.
   * @param center - The screen coordinates {x, y} to zoom towards.
   */
  const zoom = useCallback((delta: number, center?: { x: number, y: number }) => {
    setTransform((prev) => {
      const newZoom = Math.min(Math.max(prev.zoom + delta, 0.1), 3);
      
      // If zoom didn't change (hit limits), don't update anything
      if (newZoom === prev.zoom) return prev;

      // Use provided center or fallback to screen center
      const zoomCenter = center || { 
        x: window.innerWidth / 2, 
        y: window.innerHeight / 2 
      };

      // Calculate where the zoom center is in the "world" before zooming
      // World = (Screen - Pan) / Zoom
      const worldX = (zoomCenter.x - prev.x) / prev.zoom;
      const worldY = (zoomCenter.y - prev.y) / prev.zoom;

      // Calculate the new Pan to keep the world point at the same screen position
      // NewPan = Screen - (World * NewZoom)
      const newX = zoomCenter.x - (worldX * newZoom);
      const newY = zoomCenter.y - (worldY * newZoom);

      return {
        x: newX,
        y: newY,
        zoom: newZoom,
      };
    });
  }, []);

  /**
   * Resets the viewport to default.
   */
  const reset = useCallback(() => {
    setTransform({ x: 0, y: 0, zoom: 1 });
  }, []);

  return { transform, pan, zoom, reset, setTransform };
};