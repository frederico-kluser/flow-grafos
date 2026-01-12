/**
 * Represents a 2D coordinate in the Cartesian plane.
 */
export interface Position {
  x: number;
  y: number;
}

/**
 * Represents the viewport state (camera).
 */
export interface ViewportTransform {
  x: number;
  y: number;
  zoom: number;
}

export type ThemeMode = 'light' | 'dark';
