import { Position } from '../../../../shared/types/common';
import { NodeData, HandleSide } from '../../types';

// --- Configuration ---
const BASE_SNAP_THRESHOLD = 25; // pixels at zoom 1.0
const MIN_THRESHOLD = 10;
const MAX_THRESHOLD = 50;

export interface HandleInfo {
  nodeId: string;
  side: HandleSide;
  index: number;
  position: Position;
  connectionCount: number;
}

export interface SnapResult {
  handle: HandleInfo | null;
  distance: number;
  isValid: boolean;
}

/**
 * Calculates the effective snap threshold based on current zoom level.
 * At higher zoom levels, we need a smaller threshold (more precision).
 * At lower zoom levels, we need a larger threshold (easier to snap).
 */
export const getAdaptiveThreshold = (zoom: number): number => {
  // Inverse relationship: threshold decreases as zoom increases
  const threshold = BASE_SNAP_THRESHOLD / zoom;
  return Math.max(MIN_THRESHOLD, Math.min(MAX_THRESHOLD, threshold));
};

/**
 * Calculates euclidean distance between two points.
 */
export const euclideanDistance = (a: Position, b: Position): number => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.sqrt(dx * dx + dy * dy);
};

/**
 * Calculates the angle between two points in radians.
 */
export const getAngle = (from: Position, to: Position): number => {
  return Math.atan2(to.y - from.y, to.x - from.x);
};

/**
 * Finds the closest handle to a given position within the snap threshold.
 */
export const findClosestHandle = (
  cursorPos: Position,
  handles: HandleInfo[],
  zoom: number,
  excludeNodeId?: string
): SnapResult => {
  const threshold = getAdaptiveThreshold(zoom);
  let closest: HandleInfo | null = null;
  let minDistance = threshold;

  for (const handle of handles) {
    // Skip handles from the source node
    if (excludeNodeId && handle.nodeId === excludeNodeId) continue;

    const distance = euclideanDistance(handle.position, cursorPos);

    if (distance < minDistance) {
      minDistance = distance;
      closest = handle;
    }
  }

  return {
    handle: closest,
    distance: minDistance,
    isValid: closest !== null
  };
};

/**
 * Scores and selects the optimal handle when multiple handles are within threshold.
 * Uses weighted scoring based on:
 * - Distance (primary)
 * - Angle alignment (secondary)
 * - Connection occupancy (tertiary - prefer less connected handles)
 */
export const selectOptimalHandle = (
  sourcePos: Position,
  cursorPos: Position,
  handles: HandleInfo[],
  zoom: number,
  excludeNodeId?: string
): HandleInfo | null => {
  const threshold = getAdaptiveThreshold(zoom);

  // Filter handles within threshold
  const validHandles = handles.filter(h => {
    if (excludeNodeId && h.nodeId === excludeNodeId) return false;
    return euclideanDistance(h.position, cursorPos) < threshold;
  });

  if (validHandles.length === 0) return null;
  if (validHandles.length === 1) return validHandles[0];

  // Scoring weights
  const DISTANCE_WEIGHT = 1.0;
  const ANGLE_WEIGHT = 0.3;
  const OCCUPANCY_WEIGHT = 0.2;

  const preferredAngle = getAngle(sourcePos, cursorPos);

  let bestHandle = validHandles[0];
  let bestScore = Infinity;

  for (const handle of validHandles) {
    const distance = euclideanDistance(handle.position, cursorPos);
    const angleDelta = Math.abs(getAngle(sourcePos, handle.position) - preferredAngle);
    const occupancyPenalty = handle.connectionCount * OCCUPANCY_WEIGHT;

    const score =
      (distance / threshold) * DISTANCE_WEIGHT +
      (angleDelta / Math.PI) * ANGLE_WEIGHT +
      occupancyPenalty;

    if (score < bestScore) {
      bestScore = score;
      bestHandle = handle;
    }
  }

  return bestHandle;
};

/**
 * Gets the optimal side for a new connection based on direction.
 */
export const getOptimalTargetSide = (
  sourcePos: Position,
  targetPos: Position
): HandleSide => {
  const dx = targetPos.x - sourcePos.x;
  const dy = targetPos.y - sourcePos.y;
  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);

  // Determine primary axis
  if (absDx > absDy) {
    // Horizontal connection
    return dx > 0 ? 'left' : 'right';
  } else {
    // Vertical connection
    return dy > 0 ? 'top' : 'bottom';
  }
};

/**
 * Gets the opposite side of a handle.
 */
export const getOppositeSide = (side: HandleSide): HandleSide => {
  const opposites: Record<HandleSide, HandleSide> = {
    left: 'right',
    right: 'left',
    top: 'bottom',
    bottom: 'top'
  };
  return opposites[side];
};
