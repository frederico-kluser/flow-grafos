import { Position } from '../types';

/**
 * Calculates a cubic bezier path string for an SVG element.
 * Creates a smooth curve from left to right, adjusting control points based on distance.
 *
 * @param {Position} source - The starting coordinates.
 * @param {Position} target - The ending coordinates.
 * @param {number} [controlOffset=150] - The base curvature intensity.
 * @returns {[string, Position]} A tuple containing the SVG path string and the center point coordinates.
 */
export const getBezierPath = (
  source: Position,
  target: Position,
  controlOffset: number = 150
): [string, Position] => {
  const dist = Math.abs(target.x - source.x);
  const calculatedOffset = Math.max(dist * 0.4, controlOffset);

  const cp1 = { x: source.x + calculatedOffset, y: source.y };
  const cp2 = { x: target.x - calculatedOffset, y: target.y };

  const path = `M ${source.x} ${source.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${target.x} ${target.y}`;

  // Calculate approximate center point of cubic bezier (t = 0.5)
  // formula: (1-t)³P0 + 3(1-t)²tP1 + 3(1-t)t²P2 + t³P3
  const t = 0.5;
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;

  const centerX = mt * mt2 * source.x + 3 * mt2 * t * cp1.x + 3 * mt * t2 * cp2.x + t * t2 * target.x;
  const centerY = mt * mt2 * source.y + 3 * mt2 * t * cp1.y + 3 * mt * t2 * cp2.y + t * t2 * target.y;

  return [path, { x: centerX, y: centerY }];
};