import { useMemo, useCallback } from 'react';
import { Position } from '../../../shared/types/common';
import { NodeData, HandleSide, EdgeData } from '../types';
import {
  getAdaptiveThreshold,
  selectOptimalHandle,
  getOptimalTargetSide,
  HandleInfo
} from '../core/connection';
import { getHandlePosition } from '../utils/layout';

interface UseAdaptiveSnapProps {
  nodes: NodeData[];
  edges: EdgeData[];
  zoom: number;
}

interface SnapTarget {
  nodeId: string;
  side: HandleSide;
  index: number;
  position: Position;
}

/**
 * Hook for adaptive snap system that adjusts based on zoom level.
 * Provides intelligent handle detection and selection.
 */
export const useAdaptiveSnap = ({ nodes, edges, zoom }: UseAdaptiveSnapProps) => {
  // Build handle info for all nodes
  const allHandles = useMemo((): HandleInfo[] => {
    const handles: HandleInfo[] = [];
    const connectionCounts = new Map<string, number>();

    // Count existing connections per handle
    edges.forEach(e => {
      const sourceKey = `${e.source}-${e.sourceHandleSide || 'right'}-${e.sourceHandle}`;
      const targetKey = `${e.target}-${e.targetHandleSide || 'left'}-${e.targetHandle}`;
      connectionCounts.set(sourceKey, (connectionCounts.get(sourceKey) || 0) + 1);
      connectionCounts.set(targetKey, (connectionCounts.get(targetKey) || 0) + 1);
    });

    nodes.forEach(node => {
      const sides: HandleSide[] = ['top', 'bottom', 'left', 'right'];
      const handleCounts = node.handles || { top: 1, bottom: 1, left: 1, right: 1 };

      sides.forEach(side => {
        const count = handleCounts[side] || 1;
        for (let i = 0; i < count; i++) {
          const key = `${node.id}-${side}-${i}`;
          handles.push({
            nodeId: node.id,
            side,
            index: i,
            position: getHandlePosition(node, side, i, count),
            connectionCount: connectionCounts.get(key) || 0
          });
        }
      });
    });

    return handles;
  }, [nodes, edges]);

  // Get current adaptive threshold
  const threshold = useMemo(() => getAdaptiveThreshold(zoom), [zoom]);

  // Find snap target for a cursor position
  const findSnapTarget = useCallback((
    cursorPos: Position,
    sourceNodeId?: string,
    sourcePos?: Position
  ): SnapTarget | null => {
    // Filter out handles from source node
    const validHandles = allHandles.filter(h => h.nodeId !== sourceNodeId);

    if (validHandles.length === 0) return null;

    const source = sourcePos || cursorPos;
    const optimal = selectOptimalHandle(source, cursorPos, validHandles, zoom, sourceNodeId);

    if (!optimal) return null;

    return {
      nodeId: optimal.nodeId,
      side: optimal.side,
      index: optimal.index,
      position: optimal.position
    };
  }, [allHandles, zoom]);

  // Get optimal target side for a new node based on source position
  const getTargetSide = useCallback((
    sourcePos: Position,
    targetPos: Position
  ): HandleSide => {
    return getOptimalTargetSide(sourcePos, targetPos);
  }, []);

  // Check if a position is within snap range of any handle
  const isNearHandle = useCallback((
    cursorPos: Position,
    excludeNodeId?: string
  ): boolean => {
    const validHandles = excludeNodeId
      ? allHandles.filter(h => h.nodeId !== excludeNodeId)
      : allHandles;

    return validHandles.some(handle => {
      const dx = handle.position.x - cursorPos.x;
      const dy = handle.position.y - cursorPos.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      return distance < threshold;
    });
  }, [allHandles, threshold]);

  // Get all handles within snap range
  const getHandlesInRange = useCallback((
    cursorPos: Position,
    excludeNodeId?: string
  ): HandleInfo[] => {
    const validHandles = excludeNodeId
      ? allHandles.filter(h => h.nodeId !== excludeNodeId)
      : allHandles;

    return validHandles.filter(handle => {
      const dx = handle.position.x - cursorPos.x;
      const dy = handle.position.y - cursorPos.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      return distance < threshold;
    });
  }, [allHandles, threshold]);

  return {
    threshold,
    allHandles,
    findSnapTarget,
    getTargetSide,
    isNearHandle,
    getHandlesInRange
  };
};
