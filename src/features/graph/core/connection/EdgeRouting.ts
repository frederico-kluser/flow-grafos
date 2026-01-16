import { Position } from '../../../../shared/types/common';
import { HandleSide } from '../../types';
import { getSideDirection } from './Intersection';

export type EdgeStyle = 'bezier' | 'smoothstep' | 'straight';

export interface EdgePath {
  path: string;
  center: Position;
  labelPosition: Position;
}

export interface EdgeRoutingConfig {
  curvature: number;       // 0.0 - 1.0, controls curve intensity
  minCurvature: number;    // Minimum control point distance
  maxCurvature: number;    // Maximum control point distance
  style: EdgeStyle;
}

const DEFAULT_CONFIG: EdgeRoutingConfig = {
  curvature: 0.4,
  minCurvature: 30,
  maxCurvature: 250,
  style: 'bezier'
};

/**
 * Calculates the control point distance based on the connection distance.
 * Uses adaptive curvature that increases with distance but caps at a maximum.
 */
export const getControlPointDistance = (
  distance: number,
  config: EdgeRoutingConfig = DEFAULT_CONFIG
): number => {
  const rawDistance = distance * config.curvature;
  return Math.max(config.minCurvature, Math.min(config.maxCurvature, rawDistance));
};

/**
 * Generates a cubic Bezier path between two points with direction-aware control points.
 * This is the primary edge routing algorithm.
 */
export const getCubicBezierPath = (
  source: Position,
  target: Position,
  sourceSide: HandleSide,
  targetSide: HandleSide,
  config: Partial<EdgeRoutingConfig> = {}
): EdgePath => {
  const cfg = { ...DEFAULT_CONFIG, ...config };

  // Calculate distance for adaptive curvature
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const distance = Math.sqrt(dx * dx + dy * dy);

  // Get control point distance
  const cpDistance = getControlPointDistance(distance, cfg);

  // Get direction vectors for each side
  const sourceDir = getSideDirection(sourceSide);
  const targetDir = getSideDirection(targetSide);

  // Calculate control points
  const cp1: Position = {
    x: source.x + sourceDir.x * cpDistance,
    y: source.y + sourceDir.y * cpDistance
  };

  const cp2: Position = {
    x: target.x + targetDir.x * cpDistance,
    y: target.y + targetDir.y * cpDistance
  };

  // Generate SVG path
  const path = `M ${source.x} ${source.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${target.x} ${target.y}`;

  // Calculate center point on the curve (at t=0.5)
  const center = getBezierPoint(source, cp1, cp2, target, 0.5);

  // Label position slightly offset from center
  const labelPosition = {
    x: center.x,
    y: center.y - 10
  };

  return { path, center, labelPosition };
};

/**
 * Generates a SmoothStep path (step function with rounded corners).
 * Good for flowcharts and technical diagrams.
 */
export const getSmoothStepPath = (
  source: Position,
  target: Position,
  sourceSide: HandleSide,
  targetSide: HandleSide,
  borderRadius: number = 10
): EdgePath => {
  const sourceDir = getSideDirection(sourceSide);
  const targetDir = getSideDirection(targetSide);

  // Calculate midpoints
  const midX = (source.x + target.x) / 2;
  const midY = (source.y + target.y) / 2;

  // Generate path based on orientations
  let path: string;
  let center: Position;

  const isHorizontalSource = sourceSide === 'left' || sourceSide === 'right';
  const isHorizontalTarget = targetSide === 'left' || targetSide === 'right';

  if (isHorizontalSource && isHorizontalTarget) {
    // Both horizontal: create S-curve
    const controlX = midX;
    path = `M ${source.x} ${source.y}
            L ${controlX - borderRadius * Math.sign(target.x - source.x)} ${source.y}
            Q ${controlX} ${source.y} ${controlX} ${source.y + borderRadius * Math.sign(target.y - source.y)}
            L ${controlX} ${target.y - borderRadius * Math.sign(target.y - source.y)}
            Q ${controlX} ${target.y} ${controlX + borderRadius * Math.sign(target.x - source.x)} ${target.y}
            L ${target.x} ${target.y}`;
    center = { x: controlX, y: midY };
  } else if (!isHorizontalSource && !isHorizontalTarget) {
    // Both vertical: create S-curve
    const controlY = midY;
    path = `M ${source.x} ${source.y}
            L ${source.x} ${controlY - borderRadius * Math.sign(target.y - source.y)}
            Q ${source.x} ${controlY} ${source.x + borderRadius * Math.sign(target.x - source.x)} ${controlY}
            L ${target.x - borderRadius * Math.sign(target.x - source.x)} ${controlY}
            Q ${target.x} ${controlY} ${target.x} ${controlY + borderRadius * Math.sign(target.y - source.y)}
            L ${target.x} ${target.y}`;
    center = { x: midX, y: controlY };
  } else {
    // Mixed orientation: L-shape
    if (isHorizontalSource) {
      path = `M ${source.x} ${source.y}
              L ${target.x - borderRadius * Math.sign(target.x - source.x)} ${source.y}
              Q ${target.x} ${source.y} ${target.x} ${source.y + borderRadius * Math.sign(target.y - source.y)}
              L ${target.x} ${target.y}`;
      center = { x: target.x, y: source.y };
    } else {
      path = `M ${source.x} ${source.y}
              L ${source.x} ${target.y - borderRadius * Math.sign(target.y - source.y)}
              Q ${source.x} ${target.y} ${source.x + borderRadius * Math.sign(target.x - source.x)} ${target.y}
              L ${target.x} ${target.y}`;
      center = { x: source.x, y: target.y };
    }
  }

  return {
    path: path.replace(/\s+/g, ' ').trim(),
    center,
    labelPosition: { x: center.x, y: center.y - 10 }
  };
};

/**
 * Generates a simple straight line path.
 */
export const getStraightPath = (
  source: Position,
  target: Position
): EdgePath => {
  const path = `M ${source.x} ${source.y} L ${target.x} ${target.y}`;
  const center: Position = {
    x: (source.x + target.x) / 2,
    y: (source.y + target.y) / 2
  };

  return {
    path,
    center,
    labelPosition: { x: center.x, y: center.y - 10 }
  };
};

/**
 * Calculates a point on a cubic Bezier curve at parameter t (0-1).
 */
export const getBezierPoint = (
  p0: Position,
  p1: Position,
  p2: Position,
  p3: Position,
  t: number
): Position => {
  const t2 = t * t;
  const t3 = t2 * t;
  const mt = 1 - t;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;

  return {
    x: mt3 * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t3 * p3.x,
    y: mt3 * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t3 * p3.y
  };
};

/**
 * Main routing function that selects the appropriate algorithm.
 */
export const getEdgePath = (
  source: Position,
  target: Position,
  sourceSide: HandleSide,
  targetSide: HandleSide,
  style: EdgeStyle = 'bezier',
  config?: Partial<EdgeRoutingConfig>
): EdgePath => {
  switch (style) {
    case 'smoothstep':
      return getSmoothStepPath(source, target, sourceSide, targetSide);
    case 'straight':
      return getStraightPath(source, target);
    case 'bezier':
    default:
      return getCubicBezierPath(source, target, sourceSide, targetSide, config);
  }
};

/**
 * Calculates auto-routing sides based on relative positions.
 * Useful when sides aren't explicitly specified.
 */
export const getAutoRoutingSides = (
  sourceCenter: Position,
  targetCenter: Position
): { sourceSide: HandleSide; targetSide: HandleSide } => {
  const dx = targetCenter.x - sourceCenter.x;
  const dy = targetCenter.y - sourceCenter.y;
  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);

  // Primarily horizontal connection
  if (absDx > absDy * 0.5) {
    return {
      sourceSide: dx > 0 ? 'right' : 'left',
      targetSide: dx > 0 ? 'left' : 'right'
    };
  }
  // Primarily vertical connection
  else if (absDy > absDx * 0.5) {
    return {
      sourceSide: dy > 0 ? 'bottom' : 'top',
      targetSide: dy > 0 ? 'top' : 'bottom'
    };
  }
  // Diagonal - prefer horizontal
  else {
    return {
      sourceSide: dx > 0 ? 'right' : 'left',
      targetSide: dx > 0 ? 'left' : 'right'
    };
  }
};
