import React from 'react';
import { ViewportTransform } from '../types';

interface BackgroundGridProps {
  transform: ViewportTransform;
  isDark: boolean;
}

export const BackgroundGrid: React.FC<BackgroundGridProps> = ({ transform, isDark }) => {
  const gridSize = 20 * transform.zoom;
  const offsetX = transform.x % gridSize;
  const offsetY = transform.y % gridSize;

  // Colors
  const bgColor = isDark ? '#030712' : '#f9fafb'; // gray-950 vs gray-50
  const dotColor = isDark ? '#374151' : '#cbd5e1'; // gray-700 vs slate-300

  return (
    <div
      className="absolute inset-0 pointer-events-none z-0 transition-colors duration-300"
      style={{
        backgroundColor: bgColor,
        opacity: 0.6,
        backgroundSize: `${gridSize}px ${gridSize}px`,
        backgroundPosition: `${offsetX}px ${offsetY}px`,
        backgroundImage: `radial-gradient(${dotColor} 1.5px, transparent 1.5px)`,
      }}
    />
  );
};