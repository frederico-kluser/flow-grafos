import { Position } from '../types';

/**
 * Calculates a smooth cubic bezier path string.
 * Adapts control points based on the relative position of source and target to create nice curves
 * even for vertical connections (common in Mind Maps).
 */
export const getBezierPath = (
  source: Position,
  target: Position,
  controlOffset: number = 100
): [string, Position] => {
  
  // Calculate distances
  const deltaX = target.x - source.x;
  const deltaY = target.y - source.y;
  const absDeltaX = Math.abs(deltaX);
  const absDeltaY = Math.abs(deltaY);

  let cp1: Position, cp2: Position;

  // Heuristic: If vertical distance is significantly larger than horizontal, 
  // or if we are likely connecting Top/Bottom, curve vertically.
  // Otherwise default to horizontal flow (standard graph).
  
  const isVertical = absDeltaY > absDeltaX && absDeltaY > 50;

  if (isVertical) {
    // Vertical Curve Strategy
    // If target is below source, curve down then to target. 
    const verticalControl = Math.min(absDeltaY * 0.5, 150);
    
    // Bias control points based on direction
    const signY = deltaY > 0 ? 1 : -1;
    
    cp1 = { x: source.x, y: source.y + (verticalControl * signY) };
    cp2 = { x: target.x, y: target.y - (verticalControl * signY) };
    
  } else {
    // Horizontal Curve Strategy (Default Flow)
    // Curvature proportional to distance
    const horizontalControl = Math.max(absDeltaX * 0.5, controlOffset);
    
    // If target is to the left of source (backwards connection), increase curve height
    if (deltaX < 0) {
        // Loop back curve
        const loopHeight = Math.max(absDeltaY, 100);
        cp1 = { x: source.x - horizontalControl, y: source.y + (loopHeight * 0.1) };
        cp2 = { x: target.x + horizontalControl, y: target.y - (loopHeight * 0.1) };
    } else {
        // Standard forward curve
        cp1 = { x: source.x + horizontalControl, y: source.y };
        cp2 = { x: target.x - horizontalControl, y: target.y };
    }
  }

  const path = `M ${source.x} ${source.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${target.x} ${target.y}`;

  // Calculate center (t=0.5)
  const t = 0.5;
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;

  const centerX = mt * mt2 * source.x + 3 * mt2 * t * cp1.x + 3 * mt * t2 * cp2.x + t * t2 * target.x;
  const centerY = mt * mt2 * source.y + 3 * mt2 * t * cp1.y + 3 * mt * t2 * cp2.y + t * t2 * target.y;

  return [path, { x: centerX, y: centerY }];
};