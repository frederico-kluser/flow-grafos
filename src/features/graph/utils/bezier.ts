import { Position } from '../../../shared/types/common';
import { HandleSide } from '../types';

/**
 * Calculates a smooth cubic bezier path for Flow charts (Left-to-Right bias).
 */
export const getFlowPath = (source: Position, target: Position): [string, Position] => {
  const deltaX = target.x - source.x;
  const deltaY = target.y - source.y;
  
  // Standard Flow Control Offset
  const controlOffset = Math.max(Math.abs(deltaX) * 0.5, 100);

  let cp1: Position, cp2: Position;

  // Logic: If loopback (target is behind source), curve vertically
  if (deltaX < 0) {
      const loopHeight = Math.max(Math.abs(deltaY), 100);
      cp1 = { x: source.x - controlOffset, y: source.y + (loopHeight * 0.1) };
      cp2 = { x: target.x + controlOffset, y: target.y - (loopHeight * 0.1) };
  } else {
      cp1 = { x: source.x + controlOffset, y: source.y };
      cp2 = { x: target.x - controlOffset, y: target.y };
  }

  const path = `M ${source.x} ${source.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${target.x} ${target.y}`;
  const center = calculateBezierCenter(source, cp1, cp2, target);

  return [path, center];
};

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
  const factor = Math.min(dist * 0.5, 150);

  const cp1 = getControlPoint(source, sourceSide, factor);
  const cp2 = getControlPoint(target, targetSide, factor);

  const path = `M ${source.x} ${source.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${target.x} ${target.y}`;
  
  // Simple midpoint for MindMap usually suffices
  const center = { x: (source.x + target.x) / 2, y: (source.y + target.y) / 2 };

  return [path, center];
};

/**
 * Helper to find the t=0.5 point on a cubic bezier.
 */
const calculateBezierCenter = (p0: Position, p1: Position, p2: Position, p3: Position): Position => {
  const t = 0.5;
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  const x = mt * mt2 * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t * t2 * p3.x;
  const y = mt * mt2 * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t * t2 * p3.y;
  return { x, y };
};
