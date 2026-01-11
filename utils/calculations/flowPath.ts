import { Position } from '../../types';

/**
 * Calculates a smooth cubic bezier path for Flow charts (Left-to-Right bias).
 */
export const getFlowPath = (
  source: Position,
  target: Position
): [string, Position] => {
  const deltaX = target.x - source.x;
  const deltaY = target.y - source.y;
  const absDeltaX = Math.abs(deltaX);
  const absDeltaY = Math.abs(deltaY);

  let cp1: Position, cp2: Position;
  
  // Standard Flow Control Offset
  const controlOffset = Math.max(absDeltaX * 0.5, 100);

  // If target is behind source (loopback), curve vertically
  if (deltaX < 0) {
      const loopHeight = Math.max(absDeltaY, 100);
      cp1 = { x: source.x - controlOffset, y: source.y + (loopHeight * 0.1) };
      cp2 = { x: target.x + controlOffset, y: target.y - (loopHeight * 0.1) };
  } else {
      // Standard forward curve
      cp1 = { x: source.x + controlOffset, y: source.y };
      cp2 = { x: target.x - controlOffset, y: target.y };
  }

  const path = `M ${source.x} ${source.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${target.x} ${target.y}`;

  // Calculate center for controls/text
  const t = 0.5;
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  const centerX = mt * mt2 * source.x + 3 * mt2 * t * cp1.x + 3 * mt * t2 * cp2.x + t * t2 * target.x;
  const centerY = mt * mt2 * source.y + 3 * mt2 * t * cp1.y + 3 * mt * t2 * cp2.y + t * t2 * target.y;

  return [path, { x: centerX, y: centerY }];
};