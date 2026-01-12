import { Position, ViewportTransform } from '../types/common';

/**
 * Snaps a value to the nearest grid line.
 */
export const snapToGrid = (value: number, gridSize: number = 20): number => {
  return Math.round(value / gridSize) * gridSize;
};

/**
 * Converts screen/mouse coordinates to graph world coordinates based on viewport.
 */
export const screenToWorld = (
  screenPos: Position,
  transform: ViewportTransform
): Position => {
  return {
    x: (screenPos.x - transform.x) / transform.zoom,
    y: (screenPos.y - transform.y) / transform.zoom,
  };
};

/**
 * Determines the best handle side (top/bottom/left/right) for the source node
 * to connect to the target node, based on the angle between them.
 */
export const getRelativeHandleSide = (
  source: Position,
  target: Position,
  sourceSize: { width: number; height: number } = { width: 0, height: 0 }
): 'top' | 'bottom' | 'left' | 'right' => {
  // Center points
  const cx1 = source.x + sourceSize.width / 2;
  const cy1 = source.y + sourceSize.height / 2;
  const cx2 = target.x; // Target center is approximated or passed
  const cy2 = target.y;

  const dx = cx2 - cx1;
  const dy = cy2 - cy1;
  
  // Angle in degrees
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);

  // 45 degree sectors
  if (angle >= -45 && angle <= 45) return 'right';
  if (angle > 45 && angle < 135) return 'bottom';
  if (angle >= 135 || angle <= -135) return 'left';
  return 'top';
};
