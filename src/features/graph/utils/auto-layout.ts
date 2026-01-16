import { NodeData, EdgeData } from '../types';
import { calculateLayout, recommendLayout, analyzeGraph } from '../core/layout';

export type LayoutMode = 'mindmap' | 'auto' | 'force' | 'hierarchical';

export interface AutoLayoutOptions {
  mode?: LayoutMode;
  preserveRoot?: boolean;
  centerResult?: boolean;
}

/**
 * Main Entry Point for Auto-Layout.
 * Now uses intelligent algorithm selection based on graph structure.
 *
 * Modes:
 * - 'mindmap': Balanced hierarchical (default for mindmaps)
 * - 'auto': Automatic selection based on graph analysis
 * - 'force': Force-directed layout (Fruchterman-Reingold/ForceAtlas2)
 * - 'hierarchical': Standard hierarchical (left-to-right or top-to-bottom)
 */
export const calculateAutoLayout = (
  nodes: NodeData[],
  edges: EdgeData[],
  mode: LayoutMode = 'mindmap',
  options: AutoLayoutOptions = {}
): NodeData[] => {
  if (nodes.length === 0) return [];

  const {
    preserveRoot = true,
    centerResult = false
  } = options;

  // Map legacy mode to new algorithm
  let algorithm: 'auto' | 'hierarchical' | 'force-directed' | 'grid' | 'radial';
  let direction: 'TB' | 'LR' | 'balanced' = 'balanced';

  switch (mode) {
    case 'auto':
      algorithm = 'auto';
      break;
    case 'force':
      algorithm = 'force-directed';
      break;
    case 'hierarchical':
      algorithm = 'hierarchical';
      direction = 'LR';
      break;
    case 'mindmap':
    default:
      algorithm = 'hierarchical';
      direction = 'balanced';
      break;
  }

  // Run the new layout engine
  const laidOutNodes = calculateLayout(nodes, edges, {
    algorithm,
    hierarchicalDirection: direction,
    preserveRootPosition: preserveRoot,
    centerResult
  });

  // Ensure integer pixel positions
  return laidOutNodes.map(n => ({
    ...n,
    position: {
      x: Math.round(n.position.x),
      y: Math.round(n.position.y)
    }
  }));
};

/**
 * Gets a layout recommendation for the current graph.
 * Useful for UI hints or auto-selection.
 */
export const getLayoutRecommendation = (nodes: NodeData[], edges: EdgeData[]) => {
  return recommendLayout(nodes, edges);
};

/**
 * Gets graph analysis metrics.
 * Useful for debugging or statistics display.
 */
export const getGraphMetrics = (nodes: NodeData[], edges: EdgeData[]) => {
  return analyzeGraph(nodes, edges);
};
