import { Position } from '../../../shared/types/common';
import { HandleSide } from '../types';

/**
 * Calculates a path for Mind Maps respecting side directionality.
 */
export const getMindMapPath = (
  source: Position,
  target: Position,
  sourceSide: HandleSide = 'right',
  targetSide: HandleSide = 'left'
): [string, Position] => {
  
  const getControlPoint = (pos: Position, side: string, dist: number): Position => {
    switch (side) {
      case 'left': return { x: pos.x - dist, y: pos.y };
      case 'right': return { x: pos.x + dist, y: pos.y };
      case 'top': return { x: pos.x, y: pos.y - dist };
      case 'bottom': return { x: pos.x, y: pos.y + dist };
      default: return { x: pos.x, y: pos.y };
    }
  };

  const dist = Math.hypot(target.x - source.x, target.y - source.y);
  // Cap the control point distance to avoid super wide curves on long connections
  const factor = Math.min(dist * 0.5, 200); 

  const cp1 = getControlPoint(source, sourceSide, factor);
  const cp2 = getControlPoint(target, targetSide, factor);

  const path = `M ${source.x} ${source.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${target.x} ${target.y}`;
  
  const center = { x: (source.x + target.x) / 2, y: (source.y + target.y) / 2 };

  return [path, center];
};