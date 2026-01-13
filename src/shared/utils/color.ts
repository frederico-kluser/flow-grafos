/**
 * Calculates the luminance of a hex color and returns 'black' or 'white'
 * to ensure maximum text readability.
 */
export const getContrastColor = (hexColor: string): 'black' | 'white' => {
  // Remove hash if present
  const hex = hexColor.replace('#', '');
  
  // Parse r, g, b
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  
  // Calculate YIQ ratio
  const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  
  // Return black for bright colors, white for dark colors
  return yiq >= 128 ? 'black' : 'white';
};

/**
 * Converts a hex color to an RGBA string with the given opacity.
 */
export const hexToRgba = (hex: string, alpha: number): string => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/**
 * A curated palette of vibrant colors for the editor.
 * Updated to match Dracula Theme (Zeno Rocha).
 */
export const COLOR_PALETTE = [
  '#bd93f9', // Purple (Primary)
  '#ff79c6', // Pink
  '#8be9fd', // Cyan
  '#50fa7b', // Green
  '#ffb86c', // Orange
  '#ff5555', // Red
  '#f1fa8c', // Yellow
  '#6272a4', // Comment (Blueish Gray)
  '#44475a', // Current Line (Dark Gray)
  '#282a36', // Background (Very Dark)
  '#06B6D4', // Legacy Cyan
  '#3B82F6', // Legacy Blue
  '#D946EF', // Legacy Fuchsia
  '#EC4899', // Legacy Pink
];
