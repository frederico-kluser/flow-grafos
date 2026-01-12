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
 * A curated palette of vibrant colors for the editor.
 */
export const COLOR_PALETTE = [
  '#64748B', // Slate (Default)
  '#EF4444', // Red
  '#F97316', // Orange
  '#F59E0B', // Amber
  '#84CC16', // Lime
  '#22C55E', // Green
  '#10B981', // Emerald
  '#14B8A6', // Teal
  '#06B6D4', // Cyan
  '#0EA5E9', // Sky
  '#3B82F6', // Blue
  '#6366F1', // Indigo
  '#8B5CF6', // Violet
  '#A855F7', // Purple
  '#D946EF', // Fuchsia
  '#EC4899', // Pink
  '#F43F5E', // Rose
];