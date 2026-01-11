import { Position } from '../../types';

/**
 * Calculates a path for Mind Maps.
 * Uses the specific side (Top/Bottom/Left/Right) to determine control points,
 * ensuring lines come out straight from the handle before curving.
 */
export const getMindMapPath = (
  source: Position,
  target: Position,
  sourceSide: 'top' | 'bottom' | 'left' | 'right' = 'right',
  targetSide: 'top' | 'bottom' | 'left' | 'right' = 'left'
): [string, Position] => {
  
  const getControlPoint = (pos: Position, side: string, distance: number): Position => {
    switch (side) {
      case 'left': return { x: pos.x - distance, y: pos.y };
      case 'right': return { x: pos.x + distance, y: pos.y };
      case 'top': return { x: pos.x, y: pos.y - distance };
      case 'bottom': return { x: pos.x, y: pos.y + distance };
      default: return { x: pos.x, y: pos.y };
    }
  };

  // Distance between points
  const dist = Math.hypot(target.x - source.x, target.y - source.y);
  
  // Control point extension factor (dynamic based on distance)
  const factor = Math.min(dist * 0.5, 150);

  const cp1 = getControlPoint(source, sourceSide, factor);
  const cp2 = getControlPoint(target, targetSide, factor);

  const path = `M ${source.x} ${source.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${target.x} ${target.y}`;

  // Simple midpoint approximation for label placement
  const centerX = (source.x + target.x) / 2;
  const centerY = (source.y + target.y) / 2;

  return [path, { x: centerX, y: centerY }];
};