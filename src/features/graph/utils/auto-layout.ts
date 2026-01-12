import { NodeData, EdgeData } from '../types';
import { calculateMindMapLayout } from '../layout/mindmap-algorithm';

const GRID_SNAP = 20;

/**
 * Main Entry Point for Auto-Layout.
 * Forces Mind Map layout.
 */
export const calculateAutoLayout = (
  nodes: NodeData[], 
  edges: EdgeData[], 
  mode: 'mindmap' // Enforce type
): NodeData[] => {
  if (nodes.length === 0) return [];

  const laidOutNodes = calculateMindMapLayout(nodes, edges);

  // Apply grid snapping as a final pass
  return laidOutNodes.map(n => ({
    ...n,
    position: {
      x: Math.round(n.position.x / GRID_SNAP) * GRID_SNAP + 100,
      y: Math.round(n.position.y / GRID_SNAP) * GRID_SNAP + 300 
    }
  }));
};