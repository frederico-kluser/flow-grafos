import { NodeData, HandleSide } from '../types';
import { Position } from '../../../shared/types/common';
import {
  getEdgeAnchorPoint,
  determineBestSide,
  getNodeIntersection
} from '../core/connection';

const HANDLE_SPACING = 30;

/**
 * Calculates the exact absolute world coordinates of a specific handle.
 * Pure function relying only on node geometry.
 */
export const getHandlePosition = (
  node: NodeData,
  side: HandleSide,
  index: number,
  handleCount: number
): Position => {
  return getEdgeAnchorPoint(node, side, index, handleCount, HANDLE_SPACING);
};

/**
 * Gets the precise intersection point on the node border.
 * Useful for dynamic edge endpoints that follow the target.
 */
export const getNodeBorderPoint = (
  node: NodeData,
  targetPoint: Position
): Position => {
  return getNodeIntersection(
    {
      x: node.position.x,
      y: node.position.y,
      width: node.width,
      height: node.height
    },
    targetPoint
  );
};

/**
 * Determines the best handle side for a connection based on source position.
 */
export const getBestHandleSide = (
  node: NodeData,
  sourcePoint: Position
): HandleSide => {
  return determineBestSide(node, sourcePoint);
};

/**
 * Gets the center position of a node.
 */
export const getNodeCenter = (node: NodeData): Position => {
  return {
    x: node.position.x + node.width / 2,
    y: node.position.y + node.height / 2
  };
};

/**
 * Gets all handle positions for a node.
 */
export const getAllHandlePositions = (
  node: NodeData,
  handleCounts: { top: number; bottom: number; left: number; right: number }
): Map<string, Position> => {
  const positions = new Map<string, Position>();
  const sides: HandleSide[] = ['top', 'bottom', 'left', 'right'];

  for (const side of sides) {
    const count = handleCounts[side];
    for (let i = 0; i < count; i++) {
      const key = `${side}-${i}`;
      positions.set(key, getHandlePosition(node, side, i, count));
    }
  }

  return positions;
};
