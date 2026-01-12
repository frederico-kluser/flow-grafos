import React from 'react';
import { ViewportTransform } from '../shared/types/common';

interface BackgroundGridProps {
  transform: ViewportTransform;
  isDark: boolean;
  customColor?: string | null;
}

export const BackgroundGrid: React.FC<BackgroundGridProps> = ({ transform, isDark, customColor }) => {
  // Scale grid spacing
  const gridSize = 20 * transform.zoom;
  
  // Scale dot size (Radius)
  const dotRadius = 1.5 * transform.zoom;

  const offsetX = transform.x % gridSize;
  const offsetY = transform.y % gridSize;

  // PCB Styles
  // Dark substrate: #111827 (gray-900) or a very deep green #064e3b
  // Let's stick to a high-contrast Technical Dark Mode
  
  const defaultBg = isDark ? '#0f172a' : '#f0f9ff'; // Slate-900 vs Sky-50
  const bgColor = customColor || defaultBg;
  
  // Grid dots look like via drill holes or grid references
  const dotColor = isDark ? '#334155' : '#cbd5e1'; // Slate-700

  return (
    <div
      className="absolute inset-0 pointer-events-none z-0 transition-colors duration-300"
      style={{
        backgroundColor: bgColor,
        backgroundSize: `${gridSize}px ${gridSize}px`,
        backgroundPosition: `${offsetX}px ${offsetY}px`,
        // Dynamic dot size based on zoom
        backgroundImage: `radial-gradient(${dotColor} ${dotRadius}px, transparent ${dotRadius}px)`,
      }}
    />
  );
};