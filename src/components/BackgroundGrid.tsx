import React from 'react';
import { ViewportTransform } from '../shared/types/common';
import { hexToRgba } from '../shared/utils/color';

interface BackgroundGridProps {
  transform: ViewportTransform;
  bgOpacity?: number; // 0 to 1
  baseColor?: string | null; // The background color to apply (Theme or Custom)
}

export const BackgroundGrid: React.FC<BackgroundGridProps> = ({ transform, bgOpacity = 1, baseColor }) => {
  const gridSize = 20 * transform.zoom;
  const dotRadius = 1.5 * transform.zoom;
  const offsetX = transform.x % gridSize;
  const offsetY = transform.y % gridSize;

  // Resolve color string. 
  // If baseColor is hex, convert to rgba with opacity.
  // If no baseColor, fallback to transparent (though usually it will be provided by parent)
  const backgroundColor = baseColor 
    ? (baseColor.startsWith('#') ? hexToRgba(baseColor, bgOpacity) : baseColor)
    : `rgba(15, 23, 42, ${bgOpacity})`; // Default Slate 900 fallback if all else fails

  return (
    <div
      className="absolute inset-0 pointer-events-none z-0 transition-colors duration-300"
      style={{
        backgroundColor: backgroundColor,
        backgroundSize: `${gridSize}px ${gridSize}px`,
        backgroundPosition: `${offsetX}px ${offsetY}px`,
        // Dot Color: We assume secondary text color variable for dots, but keeping them subtle.
        // We set dots to have a fixed low opacity relative to the container.
        backgroundImage: `radial-gradient(var(--text-secondary) ${dotRadius}px, transparent ${dotRadius}px)`,
        
        // Note: setting opacity on the DIV affects everything inside (dots).
        // Since we want to fade the BACKGROUND COLOR but keep DOTS visible (maybe?), 
        // actually usually we want to fade everything to see the video clearly.
        // But if we want dots to remain over video, we should separate them.
        // For simplicity and typical "focus mode", fading everything including dots is fine/better.
        // But the user asked for "Background Visibility", usually implying the color fill.
        
        // Current implementation: hexToRgba affects only the background-color property.
        // The dots (backgroundImage) will remain fully opaque (relative to the div).
        // If we want dots to also fade, we would use opacity on the div.
        // Assuming "Background Visibility" means "See the video", fading color is key.
      }}
    >
    </div>
  );
};
