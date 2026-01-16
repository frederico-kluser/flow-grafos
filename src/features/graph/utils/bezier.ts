import { Position } from '../../../shared/types/common';
import { HandleSide } from '../types';
import { getCubicBezierPath, getAutoRoutingSides, EdgeStyle } from '../core/connection';

export type { EdgeStyle };

/**
 * Calculates a path for Mind Maps respecting side directionality.
 * Now uses the improved edge routing system.
 */
export const getMindMapPath = (
  source: Position,
  target: Position,
  sourceSide: HandleSide = 'right',
  targetSide: HandleSide = 'left'
): [string, Position] => {
  const result = getCubicBezierPath(source, target, sourceSide, targetSide, {
    curvature: 0.4,
    minCurvature: 30,
    maxCurvature: 200
  });

  return [result.path, result.center];
};

/**
 * Generates a path with automatic side detection.
 * Uses relative positions to determine optimal connection sides.
 */
export const getAutoPath = (
  sourceCenter: Position,
  targetCenter: Position,
  sourcePoint?: Position,
  targetPoint?: Position
): [string, Position] => {
  const { sourceSide, targetSide } = getAutoRoutingSides(sourceCenter, targetCenter);

  const src = sourcePoint || sourceCenter;
  const tgt = targetPoint || targetCenter;

  return getMindMapPath(src, tgt, sourceSide, targetSide);
};

/**
 * Generates a straight line path.
 * Useful for simple connections or preview mode.
 */
export const getStraightPath = (
  source: Position,
  target: Position
): [string, Position] => {
  const path = `M ${source.x} ${source.y} L ${target.x} ${target.y}`;
  const center = {
    x: (source.x + target.x) / 2,
    y: (source.y + target.y) / 2
  };
  return [path, center];
};

/**
 * Generates a draft connection path (during edge creation).
 * Uses a simpler curve for better performance during interaction.
 */
export const getDraftPath = (
  source: Position,
  cursor: Position,
  sourceSide: HandleSide
): string => {
  const dx = cursor.x - source.x;
  const dy = cursor.y - source.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const factor = Math.min(dist * 0.3, 100);

  let cp1: Position;

  switch (sourceSide) {
    case 'left':
      cp1 = { x: source.x - factor, y: source.y };
      break;
    case 'right':
      cp1 = { x: source.x + factor, y: source.y };
      break;
    case 'top':
      cp1 = { x: source.x, y: source.y - factor };
      break;
    case 'bottom':
      cp1 = { x: source.x, y: source.y + factor };
      break;
    default:
      cp1 = { x: source.x + factor, y: source.y };
  }

  // Use quadratic bezier for draft (simpler)
  return `M ${source.x} ${source.y} Q ${cp1.x} ${cp1.y}, ${cursor.x} ${cursor.y}`;
};
