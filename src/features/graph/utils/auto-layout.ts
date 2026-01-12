import { NodeData, EdgeData } from '../types';
import { calculateMindMapLayout } from '../layout/mindmap-algorithm';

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

  // Run the Balanced Tree Algorithm
  const laidOutNodes = calculateMindMapLayout(nodes, edges);

  // We do NOT apply coarse grid snapping here (e.g. 20px) to the result 
  // because the tree layout algorithm calculates precise center-alignments.
  // Snapping post-calculation can cause 1px misalignments that make lines look jagged.
  // The layout algorithm itself ensures integer pixels if needed, or we leave sub-pixels for smooth rendering.
  
  return laidOutNodes.map(n => ({
      ...n,
      position: {
          x: Math.round(n.position.x),
          y: Math.round(n.position.y)
      }
  }));
};
