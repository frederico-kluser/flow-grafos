import React from 'react';
import { ViewportTransform } from '../shared/types/common';

interface BackgroundGridProps {
  transform: ViewportTransform;
  isDark: boolean;
  customColor?: string | null;
  bgOpacity?: number; // New prop: 0 to 1
}

export const BackgroundGrid: React.FC<BackgroundGridProps> = ({ transform, isDark, customColor, bgOpacity = 1 }) => {
  // Scale grid spacing
  const gridSize = 20 * transform.zoom;
  
  // Scale dot size (Radius)
  const dotRadius = 1.5 * transform.zoom;

  const offsetX = transform.x % gridSize;
  const offsetY = transform.y % gridSize;

  // HEX Color to RGB Helper to apply opacity
  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : { r: 0, g: 0, b: 0 };
  };

  // Dracula Background: #282a36
  // Light Mode Background: #f8f8f2 (Dracula Foreground/Off-white)
  const defaultBgHex = isDark ? '#282a36' : '#f8f8f2'; 
  
  const colorHex = customColor || defaultBgHex;
  const rgb = hexToRgb(colorHex);
  
  // Construct RGBA
  const rgbaBg = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${bgOpacity})`;
  
  // Dracula Comment for dots (#6272a4) vs Slate-300
  const dotColor = isDark ? '#6272a4' : '#cbd5e1'; 

  return (
    <div
      className="absolute inset-0 pointer-events-none z-0 transition-colors duration-300"
      style={{
        backgroundColor: rgbaBg,
        backgroundSize: `${gridSize}px ${gridSize}px`,
        backgroundPosition: `${offsetX}px ${offsetY}px`,
        // Dynamic dot size based on zoom
        backgroundImage: `radial-gradient(${dotColor} ${dotRadius}px, transparent ${dotRadius}px)`,
        // Important: If bgOpacity < 1, this div is transparent, revealing the video behind it.
      }}
    />
  );
};