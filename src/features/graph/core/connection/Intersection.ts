import { Position } from '../../../../shared/types/common';
import { NodeData, HandleSide } from '../../types';

export type NodeShape = 'rectangle' | 'rounded' | 'circle' | 'diamond';

interface NodeBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  shape?: NodeShape;
  borderRadius?: number;
}

/**
 * Calculates the intersection point where a line from the node center
 * to a target point crosses the node's boundary.
 * This provides precise edge connection points instead of fixed positions.
 */
export const getNodeIntersection = (
  node: NodeBounds,
  targetPoint: Position,
  padding: number = 0
): Position => {
  const nodeCenter: Position = {
    x: node.x + node.width / 2,
    y: node.y + node.height / 2
  };

  const shape = node.shape || 'rectangle';

  switch (shape) {
    case 'circle':
      return getCircleIntersection(nodeCenter, Math.max(node.width, node.height) / 2 + padding, targetPoint);
    case 'diamond':
      return getDiamondIntersection(node, targetPoint, padding);
    case 'rounded':
    case 'rectangle':
    default:
      return getRectangleIntersection(node, targetPoint, padding);
  }
};

/**
 * Calculates intersection with a rectangular node boundary.
 * Uses parametric approach for O(1) complexity.
 */
export const getRectangleIntersection = (
  node: NodeBounds,
  targetPoint: Position,
  padding: number = 0
): Position => {
  const cx = node.x + node.width / 2;
  const cy = node.y + node.height / 2;

  const dx = targetPoint.x - cx;
  const dy = targetPoint.y - cy;

  // Handle edge case where target is at node center
  if (dx === 0 && dy === 0) {
    return { x: cx + node.width / 2 + padding, y: cy };
  }

  const halfW = node.width / 2 + padding;
  const halfH = node.height / 2 + padding;

  const angle = Math.atan2(dy, dx);
  const tanAngle = Math.tan(angle);

  // Determine which edge the line intersects
  // Using the slope comparison method
  const aspectRatio = halfH / halfW;

  if (Math.abs(dy) <= Math.abs(dx) * aspectRatio) {
    // Intersects left or right edge
    const x = dx > 0 ? halfW : -halfW;
    const y = x * tanAngle;
    return { x: cx + x, y: cy + y };
  } else {
    // Intersects top or bottom edge
    const y = dy > 0 ? halfH : -halfH;
    const x = y / tanAngle;
    return { x: cx + x, y: cy + y };
  }
};

/**
 * Calculates intersection with a circular node boundary.
 */
export const getCircleIntersection = (
  center: Position,
  radius: number,
  targetPoint: Position
): Position => {
  const angle = Math.atan2(targetPoint.y - center.y, targetPoint.x - center.x);
  return {
    x: center.x + radius * Math.cos(angle),
    y: center.y + radius * Math.sin(angle)
  };
};

/**
 * Calculates intersection with a diamond-shaped node boundary.
 */
export const getDiamondIntersection = (
  node: NodeBounds,
  targetPoint: Position,
  padding: number = 0
): Position => {
  const cx = node.x + node.width / 2;
  const cy = node.y + node.height / 2;

  const dx = targetPoint.x - cx;
  const dy = targetPoint.y - cy;

  if (dx === 0 && dy === 0) {
    return { x: cx + node.width / 2 + padding, y: cy };
  }

  const halfW = node.width / 2 + padding;
  const halfH = node.height / 2 + padding;

  // Diamond edges are at 45 degrees
  // The diamond boundary satisfies: |x/halfW| + |y/halfH| = 1
  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);

  // Find scale factor to reach boundary
  const scale = 1 / (absDx / halfW + absDy / halfH);

  return {
    x: cx + dx * scale,
    y: cy + dy * scale
  };
};

/**
 * Calculates the anchor point on a node's edge based on handle side.
 * This is a simpler approach that uses fixed positions per side.
 */
export const getEdgeAnchorPoint = (
  node: NodeData,
  side: HandleSide,
  handleIndex: number = 0,
  handleCount: number = 1,
  handleSpacing: number = 30
): Position => {
  const { x, y } = node.position;
  const { width, height } = node;

  // Calculate stack centering for multiple handles
  const stackSize = (handleCount - 1) * handleSpacing;
  const offset = -stackSize / 2 + handleIndex * handleSpacing;

  switch (side) {
    case 'left':
      return { x, y: y + height / 2 + offset };
    case 'right':
      return { x: x + width, y: y + height / 2 + offset };
    case 'top':
      return { x: x + width / 2 + offset, y };
    case 'bottom':
      return { x: x + width / 2 + offset, y: y + height };
  }
};

/**
 * Gets the direction vector for a given handle side.
 * Useful for calculating control points in curves.
 */
export const getSideDirection = (side: HandleSide): Position => {
  const directions: Record<HandleSide, Position> = {
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
    top: { x: 0, y: -1 },
    bottom: { x: 0, y: 1 }
  };
  return directions[side];
};

/**
 * Determines the best side to connect to a node based on
 * the position of the source point.
 */
export const determineBestSide = (
  node: NodeData,
  sourcePoint: Position
): HandleSide => {
  const cx = node.position.x + node.width / 2;
  const cy = node.position.y + node.height / 2;

  const dx = sourcePoint.x - cx;
  const dy = sourcePoint.y - cy;

  // Normalize by aspect ratio
  const normalizedDx = dx / node.width;
  const normalizedDy = dy / node.height;

  const absDx = Math.abs(normalizedDx);
  const absDy = Math.abs(normalizedDy);

  if (absDx > absDy) {
    return dx > 0 ? 'right' : 'left';
  } else {
    return dy > 0 ? 'bottom' : 'top';
  }
};
