import { NodeData, EdgeData, EditorMode } from '../types';
import { calculateMindMapLayout } from '../layout/mindmap-algorithm';
import { calculateFlowLayout } from '../layout/flow-algorithm';

const GRID_SNAP = 20;

/**
 * Main Entry Point for Auto-Layout.
 * Switches algorithm based on the active Editor Mode.
 * 
 * @param nodes - Current graph nodes.
 * @param edges - Current graph edges.
 * @param mode - 'flow' or 'mindmap'.
 * @returns New array of nodes with updated positions.
 */
export const calculateAutoLayout = (
  nodes: NodeData[], 
  edges: EdgeData[], 
  mode: EditorMode
): NodeData[] => {
  if (nodes.length === 0) return [];

  let laidOutNodes: NodeData[];

  if (mode === 'mindmap') {
    laidOutNodes = calculateMindMapLayout(nodes, edges);
  } else {
    laidOutNodes = calculateFlowLayout(nodes, edges);
  }

  // Apply grid snapping as a final pass
  return laidOutNodes.map(n => ({
    ...n,
    position: {
      x: Math.round(n.position.x / GRID_SNAP) * GRID_SNAP + 100,
      y: Math.round(n.position.y / GRID_SNAP) * GRID_SNAP + 300 
    }
  }));
};