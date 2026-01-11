import React from 'react';
import { ViewportTransform } from '../types';

interface BackgroundGridProps {
  transform: ViewportTransform;
  isDark: boolean;
  customColor?: string | null;
}

export const BackgroundGrid: React.FC<BackgroundGridProps> = ({ transform, isDark, customColor }) => {
  const gridSize = 20 * transform.zoom;
  const offsetX = transform.x % gridSize;
  const offsetY = transform.y % gridSize;

  // Colors logic: Use custom if provided, otherwise fallback to theme defaults
  const defaultBg = isDark ? '#030712' : '#f9fafb'; // gray-950 vs gray-50
  const bgColor = customColor || defaultBg;
  
  const dotColor = isDark ? '#374151' : '#cbd5e1'; // gray-700 vs slate-300

  return (
    <div
      className="absolute inset-0 pointer-events-none z-0 transition-colors duration-300"
      style={{
        backgroundColor: bgColor,
        backgroundSize: `${gridSize}px ${gridSize}px`,
        backgroundPosition: `${offsetX}px ${offsetY}px`,
        backgroundImage: `radial-gradient(${dotColor} 1.5px, transparent 1.5px)`,
      }}
    />
  );
};